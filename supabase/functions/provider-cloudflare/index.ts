/* مزوّد provider-cloudflare — ملف واحد بدون أي import نسبي. (b116: سقف ٩٠٠ توكن ومهلة ٢٠ ثانية — موديل reasoning كان بيرجع content فاضي)
   نفس منطق provider-groq بالحرف: تحقق توكن → حد الساعة → بناء الرسايل → نداء → رد {content, provider, model}.
   رد فاضي = 502 + empty:true عشان السلسلة تكمّل. */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

/* ---------- الحارس متضمّن جوه الملف (الـeditor بينشر ملف واحد) ---------- */
const ALLOW_ORIGIN = Deno.env.get('ALLOW_ORIGIN') || 'https://zero123-wep.github.io';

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

const MAX_MSGS = 24;
const MAX_CHARS = 1200;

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

async function userClient(req: Request) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return { error: 'unauthorized' as const };
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const supa = createClient(url, anon, { global: { headers: { Authorization: 'Bearer ' + token } } });
  const { data, error } = await supa.auth.getUser();
  if (error || !data || !data.user) return { error: 'unauthorized' as const };
  return { supa, userId: data.user.id, token };
}

/* حد نداءات المزوّد لكل مستخدم — العدّاد جوه دالة المزوّد نفسها */
const PROVIDER_PER_HOUR = 40;
async function limitProvider(supa: any, provider: string): Promise<{ ok: boolean; count: number }> {
  try {
    const { data, error } = await supa.rpc('bump_provider_calls', { p_provider: provider });
    if (error) return { ok: true, count: -1 };
    const n = Number(data);
    if (!isFinite(n) || n < 0) return { ok: false, count: 0 };
    return { ok: n <= PROVIDER_PER_HOUR, count: n };
  } catch { return { ok: true, count: -1 }; }
}

/* نداء متوافق مع OpenAI — بمهلة صارمة، ورد فاضي = فشل عادي */
async function callProvider(
  baseUrl: string,
  apiKey: string,
  model: string,
  msgs: Msg[],
  opts: { maxTokens?: number; temperature?: number; timeoutMs?: number; extraHeaders?: Record<string, string> } = {}
): Promise<{ ok: true; content: string } | { ok: false; status: number; reason: string; empty?: boolean }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs || 20000);
  try {
    const r = await fetch(baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey, ...(opts.extraHeaders || {}) },
      body: JSON.stringify({
        model,
        messages: msgs,
        temperature: typeof opts.temperature === 'number' ? Math.min(1, Math.max(0, opts.temperature)) : 0.3,
        max_tokens: Math.min(900, Math.max(40, opts.maxTokens || 260))
      }),
      signal: ctl.signal
    });
    clearTimeout(timer);
    if (r.status === 429) return { ok: false, status: 429, reason: 'quota' };
    if (!r.ok) return { ok: false, status: r.status, reason: 'provider_' + r.status };
    const j = await r.json();
    const c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    /* b80: رد فاضي = فشل عادي (٥٠٢ + empty) عشان السلسلة تكمّل على اللي بعده */
    if (!c || !String(c).trim()) return { ok: false, status: 502, reason: 'empty', empty: true };
    return { ok: true, content: String(c) };
  } catch (e) {
    clearTimeout(timer);
    return { ok: false, status: 504, reason: (e as Error).name === 'AbortError' ? 'timeout' : 'network' };
  }
}

/* الحساب من السر — لو غايب الدالة بترفض بـ503 جوه الـhandler */
const ACCT = Deno.env.get('CF_ACCOUNT_ID') || '';
const BASE = Deno.env.get('CLOUDFLARE_BASE_URL') || ('https://api.cloudflare.com/client/v4/accounts/' + ACCT + '/ai/v1');
const MODEL = Deno.env.get('CF_MODEL') || '@cf/openai/gpt-oss-20b';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const who = await userClient(req);
  if ('error' in who) return json({ error: who.error }, 401);
  if (!ACCT) return json({ error: 'not_configured', missing: 'CF_ACCOUNT_ID' }, 503);

  const lim = await limitProvider(who.supa, 'provider-cloudflare');
  if (!lim.ok) return json({ error: 'provider_limit', limit: PROVIDER_PER_HOUR, count: lim.count }, 429);

  let body: unknown = {};
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const parsed = parseMsgs(body);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  const key = Deno.env.get('CF_AI_TOKEN');
  if (!key) return json({ error: 'not_configured' }, 503);

  const b = body as { max_tokens?: number; temperature?: number };
  const out = await callProvider(BASE, key, MODEL, parsed.msgs, { maxTokens: b.max_tokens, temperature: b.temperature });
  if (!out.ok) {
    const st = out.status === 429 ? 429 : 502;
    return json({ error: out.reason, provider: 'provider-cloudflare', model: MODEL, empty: !!(out as any).empty }, st);
  }
  return json({ content: out.content, provider: 'provider-cloudflare', model: MODEL });
});
