/* مزوّد Groq — مفتاحه من سره هو بس. */
import { cors, json, parseMsgs, userClient, callProvider, limitProvider, PROVIDER_PER_HOUR } from '../_shared/guard.ts';

const BASE = Deno.env.get('GROQ_BASE_URL') || 'https://api.groq.com/openai/v1';
const MODEL = Deno.env.get('GROQ_MODEL') || 'llama-3.1-8b-instant';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const who = await userClient(req);
  if ('error' in who) return json({ error: who.error }, 401);

  /* b100: حد المزوّد لكل مستخدم — كان ناقص خالص هنا */
  const lim = await limitProvider(who.supa, 'provider-groq');
  if (!lim.ok) return json({ error: 'provider_limit', limit: PROVIDER_PER_HOUR, count: lim.count }, 429);

  let body: unknown = {};
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const parsed = parseMsgs(body);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  const key = Deno.env.get('GROQ_API_KEY');
  if (!key) return json({ error: 'not_configured' }, 503);

  const b = body as { max_tokens?: number; temperature?: number };
  const out = await callProvider(BASE, key, MODEL, parsed.msgs, { maxTokens: b.max_tokens, temperature: b.temperature });
  if (!out.ok) return json({ error: out.reason, provider: 'groq' }, out.status === 429 ? 429 : 502);
  return json({ content: out.content, provider: 'groq', model: MODEL });
});
