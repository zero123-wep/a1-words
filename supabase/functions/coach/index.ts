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

/* b105: نسخة callProvider المكرّرة (سقف مختلف) اتشالت — كانت دالة ميتة، مفيش نداء ليها في الملف.
   النداء الفعلي بيمرّ على provider-* (callProviderFn) والنسخة المشتركة في _shared/guard.ts. */

/* b100: السقف رجع — ٤٠ رسالة/ساعة للمستخدم. نداء التصحيح (tag=fixpass) بيتسجل 'fix' ومبيتحسبش
   من الـ٤٠ عشان المحادثة بقت نداءين لكل رسالة. */
const COACH_PER_HOUR = 40;
/* b118: مهلة لكل مزوّد حسب سرعته + ميزانية كلية بتغطي السلسلة كلها.
   قبل كده كانت ٢٥٠٠ms للكل و٧ ث إجمالي — المزوّدين البطيئين (reasoning) كانوا بيقعوا تايم أوت دايمًا. */
const PROVIDER_TIMEOUTS: Record<string, number> = {
  gemini: 10000,
  groq: 12000,
  cloudflare: 20000,
  requesty: 25000,
  zai: 20000,
  freeai: 12000,
  apisfreellm: 12000
};
const DEFAULT_PROVIDER_TIMEOUT_MS = 12000;
/* b278: ١٢ ثانية بدل ٤٥ — العميل بيسيب النداء بعد ٨–١٢ ث، فالسيرفر مايفضلش يلف */
const TOTAL_BUDGET_MS = 12000;
const COOLDOWN_MS = 5 * 60 * 1000;
const coolUntil: Record<string, number> = {};

const ALL_PROVIDERS = ['gemini', 'groq', 'cloudflare', 'requesty', 'zai', 'freeai', 'apisfreellm'];
function providerList(): string[] {
  /* b118: كل السبعة بالترتيب — groq بقى شغال (كان بيتشال بالقوة من b58 لما كان مالوش مفتاح). */
  const raw = Deno.env.get('PROVIDERS') || ALL_PROVIDERS.join(',');
  const list = raw.split(',').map((s) => s.trim()).filter(Boolean);
  /* لو PROVIDERS في البيئة ناقص، بنكمّل بالباقي بدل ما السلسلة تبقى قصيرة */
  ALL_PROVIDERS.forEach((n) => { if (list.indexOf(n) < 0) list.push(n); });
  return list;
}

async function countCalls(token: string): Promise<{ n: number; oldest: number } | null> {
  try {
    const since = new Date(Date.now() - 3600e3).toISOString();
    const url = SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/coach_calls?select=id,created_at&kind=eq.coach&created_at=gte.' + encodeURIComponent(since) + '&order=created_at.asc&limit=1';
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token, apikey: SUPABASE_ANON, Prefer: 'count=exact', Range: '0-0' } });
    if (!r.ok) return null;
    const cr = r.headers.get('content-range') || '';
    const total = cr.split('/')[1];
    if (!total || !isFinite(Number(total))) return null;   /* مفيش عدد في الرد = فشل العدّ (fail-closed) */
    const n = Number(total);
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

async function callProviderFn(name: string, body: string, authHeader: string, budgetLeft: number) {
  const url = SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/provider-' + name;
  const ctl = new AbortController();
  /* b118: مهلة المزوّد محدودة بالباقي من الميزانية الكلية */
  const ms = Math.max(1500, Math.min(PROVIDER_TIMEOUTS[name] || DEFAULT_PROVIDER_TIMEOUT_MS, budgetLeft));
  const timer = setTimeout(() => ctl.abort(), ms);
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

  /* b100: السقف رجع. فشل العدّ = رفض النداء (fail-closed، زي _shared/guard.ts) — مش فتح الباب من غير ما نعرف العدد. */
  const tag = String((parsedBody as { tag?: string }).tag || '');
  const isFix = tag === 'fixpass';
  const lim = await countCalls(token);
  if (!lim) return json({ error: 'busy', message: 'المدرب مش متاح دلوقتي' }, 503);
  if (lim.n >= COACH_PER_HOUR) {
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
    const left = TOTAL_BUDGET_MS - (Date.now() - t0);
    /* b118: الميزانية بتقفل بعد ٤٥ ث — بس بعد ما كل واحد خد مهلته المناسبة */
    if (left < 1500) { tried.push('budget'); break; }
    if ((coolUntil[name] || 0) > Date.now()) { tried.push(name + ':cooling'); continue; }
    /* b105: محاولة واحدة لكل مزوّد — الكولداون في الذاكرة مش مشترك بين النسخ، فالتكرار بيضاعف الحمل */
    const res = await callProviderFn(name, body, authHeader, left);
    /* b118: الرد الفاضي (content فاضي أو مسافات) = فشل للمزوّد، والسلسلة تكمّل */
    if (res.ok && res.body && typeof res.body.content === 'string' && res.body.content.trim()) {
      /* سجل مين رد — عشان نعرف لو مزوّد بيرجّع ردود غلط أو بيختفي */
      await logCall(token, user.id, 'ok:' + name);
      return json({ content: res.body.content, provider: name, remaining: null });
    }
    if (res.status === 429) coolUntil[name] = Date.now() + COOLDOWN_MS;
    tried.push(name + ':' + ((res.body && res.body.error) || (res.ok ? 'empty' : res.status)));
  }

  return json({ error: 'busy', message: 'المدرب مش متاح دلوقتي', tried }, 503);
});
