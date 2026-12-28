/* المدرب — الراوتر الوحيد: تحقق مستخدم + حد ٤٠/ساعة + تحويل بين المزوّدين + busy بهدوء. بدون مكتبات. */
/* أدوات مشتركة بدون أي مكتبات خارجية: CORS، تحقق من توكن المستخدم، ونداء مزوّد متوافق OpenAI. */
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SUPABASE_ANON = Deno.env.get('SUPABASE_ANON_KEY') || '';
const ALLOW_ORIGIN = Deno.env.get('ALLOW_ORIGIN') || 'https://zero123-wep.github.io';
const MAX_MSGS = 8;
const MAX_CHARS = 1200;

function cors(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': ALLOW_ORIGIN,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(), 'Content-Type': 'application/json' } });
}
type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

function parseMsgs(body: unknown): { msgs: Msg[] } | { error: string } {
  const b = (body || {}) as { messages?: unknown };
  const arr = Array.isArray(b.messages) ? b.messages : [];
  if (!arr.length || arr.length > MAX_MSGS) return { error: 'bad_messages' };
  const out: Msg[] = [];
  for (const m of arr as Msg[]) {
    if (!m || typeof m.content !== 'string' || typeof m.role !== 'string') return { error: 'bad_messages' };
    if (m.content.length > MAX_CHARS) return { error: 'message_too_long' };
    if (m.role !== 'system' && m.role !== 'user' && m.role !== 'assistant') return { error: 'bad_role' };
    out.push({ role: m.role, content: m.content });
  }
  return { msgs: out };
}

/* تحقق من التوكن عن طريق GoTrue مباشرة — بدون مكتبات */
async function userFromToken(token: string): Promise<{ id: string } | null> {
  if (!token) return null;
  try {
    const r = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/user', {
      headers: { Authorization: 'Bearer ' + token, apikey: SUPABASE_ANON }
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? { id: String(u.id) } : null;
  } catch { return null; }
}

async function callProvider(
  baseUrl: string, apiKey: string, model: string, msgs: Msg[],
  opts: { maxTokens?: number; temperature?: number; timeoutMs?: number } = {}
): Promise<{ ok: true; content: string } | { ok: false; status: number; reason: string }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs || 8000);
  try {
    const r = await fetch(baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      body: JSON.stringify({
        model,
        messages: msgs,
        temperature: typeof opts.temperature === 'number' ? Math.min(1, Math.max(0, opts.temperature)) : 0.3,
        max_tokens: Math.min(800, Math.max(40, opts.maxTokens || 260))
      }),
      signal: ctl.signal
    });
    clearTimeout(timer);
    if (r.status === 429) return { ok: false, status: 429, reason: 'quota' };
    if (!r.ok) return { ok: false, status: r.status, reason: 'provider_' + r.status };
    const j = await r.json();
    const c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    if (!c) return { ok: false, status: 502, reason: 'empty' };
    return { ok: true, content: String(c) };
  } catch (e) {
    clearTimeout(timer);
    return { ok: false, status: 504, reason: (e as Error).name === 'AbortError' ? 'timeout' : 'network' };
  }
}

/* b100: السقف رجع — ٤٠ رسالة/ساعة للمستخدم. نداء التصحيح (tag=fixpass) بيتسجل 'fix' ومبيتحسبش
   من الـ٤٠ عشان المحادثة بقت نداءين لكل رسالة. */
const COACH_PER_HOUR = 40;
/* b70: ٢٥٠٠ms لكل مزوّد + ميزانية كلية ~٧ ث للطلب */
const PROVIDER_TIMEOUT_MS = 2500;
const TOTAL_BUDGET_MS = 7000;
const COOLDOWN_MS = 5 * 60 * 1000;
const coolUntil: Record<string, number> = {};

function providerList(): string[] {
  /* كل المزوّدين المتاحين بالترتيب — مش اتنين بس. PROVIDERS في البيئة بيغلب لو موجود. */
  const raw = Deno.env.get('PROVIDERS') || 'gemini,freeai,apisfreellm';
  /* b58: groq مالوش مفتاح على السيرفر — بيتشال حتى لو PROVIDERS لسه فيه */
  return raw.split(',').map((s) => s.trim()).filter(Boolean).filter((n) => n !== 'groq');
}

async function countCalls(token: string): Promise<{ n: number; oldest: number } | null> {
  try {
    const since = new Date(Date.now() - 3600e3).toISOString();
    const url = SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/coach_calls?select=id,created_at&kind=eq.coach&created_at=gte.' + encodeURIComponent(since) + '&order=created_at.asc&limit=1';
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token, apikey: SUPABASE_ANON, Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok) return null;
    const cr = r.headers.get('content-range') || '';
    const total = cr.split('/')[1];
    const n = total ? Number(total) : 0;
    let oldest = 0;
    try { const j = await r.json(); if (Array.isArray(j) && j[0] && j[0].created_at) oldest = Date.parse(j[0].created_at) || 0; } catch { /* مش حرج */ }
    return { n: n, oldest: oldest };
  } catch { return null; }
}

async function logCall(token: string, userId: string, kind = 'coach'): Promise<void> {
  try {
    await fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/coach_calls', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, apikey: SUPABASE_ANON, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: userId, kind })
    });
  } catch { /* السجل مش حرج */ }
}

async function callProviderFn(name: string, body: string, authHeader: string) {
  const url = SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/provider-' + name;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': authHeader, 'apikey': SUPABASE_ANON },
      body,
      signal: ctl.signal
    });
    clearTimeout(timer);
    const text = await r.text();
    let j: { content?: string; error?: string } = {};
    try { j = JSON.parse(text); } catch { /* مش JSON = فشل */ }
    return { status: r.status, ok: r.ok, body: j };
  } catch (e) {
    clearTimeout(timer);
    return { status: 504, ok: false, body: { error: (e as Error).name === 'AbortError' ? 'timeout' : 'network' } };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const user = await userFromToken(token);
  if (!user) return json({ error: 'unauthorized' }, 401);

  const raw = await req.text();
  let parsedBody: unknown = {};
  try { parsedBody = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400); }
  const parsed = parseMsgs(parsedBody);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  /* b100: السقف رجع. فشل العدّ مش سبب لرفض النداء (fail-open) — لكن لو العدّ شغال الحد بيتطبق. */
  const tag = String((parsedBody as { tag?: string }).tag || '');
  const isFix = tag === 'fixpass';
  const lim = await countCalls(token);
  if (lim && lim.n >= COACH_PER_HOUR) {
    const wait = lim.oldest ? Math.max(1, Math.ceil((lim.oldest + 3600e3 - Date.now()) / 1000)) : 600;
    return json({ error: 'rate_limited', limit: COACH_PER_HOUR, retry_after: wait }, 429);
  }

  await logCall(token, user.id, isFix ? 'fix' : 'coach');

  const authHeader = req.headers.get('Authorization') || '';
  const body = JSON.stringify({
    messages: parsed.msgs,
    max_tokens: (parsedBody as { max_tokens?: number }).max_tokens,
    temperature: (parsedBody as { temperature?: number }).temperature
  });

  const tried: string[] = [];
  const t0 = Date.now();
  for (const name of providerList()) {
    /* b70: ميزانية كلية — بعد ٧ ث بنرد بأسرع حاجة، مفيش انتظار لسلسلة مزوّدين */
    if (Date.now() - t0 > TOTAL_BUDGET_MS) { tried.push('budget'); break; }
    if ((coolUntil[name] || 0) > Date.now()) { tried.push(name + ':cooling'); continue; }
    let res = await callProviderFn(name, body, authHeader);
    /* b58: ٤٢٩/٥٠٣ = ضغط مؤقت — محاولة واحدة كمان بنفس المزوّد بعد وقفة قصيرة */
    if (!res.ok && (res.status === 429 || res.status === 503)) {
      await new Promise((r) => setTimeout(r, 600));
      res = await callProviderFn(name, body, authHeader);
    }
    if (res.ok && res.body && typeof res.body.content === 'string') {
      /* سجل مين رد — عشان نعرف لو مزوّد بيرجّع ردود غلط أو بيختفي */
      await logCall(token, user.id, 'ok:' + name);
      return json({ content: res.body.content, provider: name, remaining: null });
    }
    if (res.status === 429) coolUntil[name] = Date.now() + COOLDOWN_MS;
    tried.push(name + ':' + ((res.body && res.body.error) || res.status));
  }

  return json({ error: 'busy', message: 'المدرب مش متاح دلوقتي', tried }, 503);
});
