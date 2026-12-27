/* مشترك بين كل دوال المزوّدين: CORS، قراءة آمنة، تحقق من المدخلات، وتوقيت.
   مفيش أي مفتاح هنا — كل مزوّد بيقرأ مفتاحه من أسراره. */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

export const ALLOW_ORIGIN = Deno.env.get('ALLOW_ORIGIN') || 'https://zero123-wep.github.io';

export function cors(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': ALLOW_ORIGIN,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(), 'Content-Type': 'application/json' } });
}

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

export const MAX_MSGS = 8;
export const MAX_CHARS = 1200;

export function parseMsgs(body: unknown): { msgs: Msg[] } | { error: string } {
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

/* تحقق من توكن المستخدم — بيرجع الـclient لو سليم */
export async function userClient(req: Request) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return { error: 'unauthorized' as const };
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const supa = createClient(url, anon, { global: { headers: { Authorization: 'Bearer ' + token } } });
  const { data, error } = await supa.auth.getUser();
  if (error || !data || !data.user) return { error: 'unauthorized' as const };
  return { supa, userId: data.user.id, token };
}

/* نداء مزوّد متوافق مع OpenAI — بمهلة صارمة */
export async function callProvider(
  baseUrl: string,
  apiKey: string,
  model: string,
  msgs: Msg[],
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

/* حد نداءات المزوّد لكل مستخدم — العدّاد بيتحرّك جوه دالة المزوّد نفسها،
   في معاملة واحدة (insert + count) عشان التوازي ما يعدّيش الحد. */
export const PROVIDER_PER_HOUR = 40;
export async function limitProvider(supa: any, provider: string): Promise<{ ok: boolean; count: number }> {
  try {
    const { data, error } = await supa.rpc('bump_provider_calls', { p_provider: provider });
    if (error) return { ok: true, count: -1 };     /* فشل العدّ ما يوقفش الخدمة */
    const n = Number(data);
    if (!isFinite(n) || n < 0) return { ok: false, count: 0 };
    return { ok: n <= PROVIDER_PER_HOUR, count: n };
  } catch { return { ok: true, count: -1 }; }
}
