/* مزوّد Gemini (Google) — دالة مستقلة بالكامل، بدون مكتبات. مفتاحها من سرها هي بس. */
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
        max_tokens: Math.min(400, Math.max(40, opts.maxTokens || 260))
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

const UPSTREAM = 'https://api.apisfreellm.com/v1/chat/completions';
const UPSTREAM_MODEL = 'free-ai';

/* بوابة مجانية بدون أي مفتاح — بنبعت نص التمرين بس.
   ممنوع نمرّر توكن المستخدم أو إيميله أو أي معرّف: الطلب بيطلع نضيف. */
function looksSane(text: string): boolean {
  if (typeof text !== 'string') return false;
  const t = text.trim();
  if (t.length < 8) return false;
  if (/<\s*(html|body|script)/i.test(t)) return false;
  if (/^(error|rate limit|quota|unauthorized|forbidden|internal)/i.test(t)) return false;
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const user = await userFromToken(token);
  if (!user) return json({ error: 'unauthorized' }, 401);
  /* حد المزوّد بيتحسب هنا جوه الدالة نفسها (معاملة واحدة: insert + count) */
  try {
    const lim = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/bump_provider_calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, apikey: SUPABASE_ANON },
      body: JSON.stringify({ p_provider: 'apisfreellm' })
    });
    if (lim.ok) {
      const n = Number(await lim.text());
      if (isFinite(n) && n > 40) return json({ error: 'busy', message: 'المدرّب مش متاح دلوقتي', per_hour: 40 }, 429);
    }
  } catch { /* فشل العدّ ما يوقفش الخدمة */ }

  let body: unknown = {};
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const parsed = parseMsgs(body);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  const b = body as { max_tokens?: number; temperature?: number };
  const out = await callProvider(UPSTREAM, '', UPSTREAM_MODEL, parsed.msgs,
    { maxTokens: b.max_tokens, temperature: b.temperature, timeoutMs: 5000 });
  if (!out.ok) return json({ error: out.reason, provider: 'apisfreellm' }, out.status === 429 ? 429 : 502);
  if (!looksSane(out.content)) return json({ error: 'bad_reply', provider: 'apisfreellm' }, 502);
  return json({ content: out.content, provider: 'apisfreellm', model: UPSTREAM_MODEL });
});
