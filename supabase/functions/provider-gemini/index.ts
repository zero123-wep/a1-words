/* مزوّد Gemini (Google) — مفتاحه من سره هو بس. متوافق OpenAI عن طريق endpoint جوجل. */
import { cors, json, parseMsgs, userClient, callProvider, limitProvider, PROVIDER_PER_HOUR } from '../_shared/guard.ts';

const BASE = Deno.env.get('GEMINI_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta/openai';
const MODEL = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const who = await userClient(req);
  if ('error' in who) return json({ error: who.error }, 401);

  /* b100: حد المزوّد لكل مستخدم — كان ناقص خالص هنا */
  const lim = await limitProvider(who.supa, 'provider-gemini');
  if (!lim.ok) return json({ error: 'provider_limit', limit: PROVIDER_PER_HOUR, count: lim.count }, 429);

  let body: unknown = {};
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const parsed = parseMsgs(body);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  const key = Deno.env.get('GEMINI_API_KEY') || Deno.env.get('AI_API_KEY');
  if (!key) return json({ error: 'not_configured' }, 503);

  const b = body as { max_tokens?: number; temperature?: number };
  const out = await callProvider(BASE, key, MODEL, parsed.msgs, { maxTokens: b.max_tokens, temperature: b.temperature });
  if (!out.ok) return json({ error: out.reason, provider: 'gemini' }, out.status === 429 ? 429 : 502);
  return json({ content: out.content, provider: 'gemini', model: MODEL });
});
