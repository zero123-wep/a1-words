/* المدرب الذكي — Supabase Edge Function
   المفتاح بيقعد هنا في أسرار المشروع (Deno.env) وعمره ما بيوصل للمتصفح.
   المصادقة: توكن المستخدم من Supabase Auth. الحد: ٤٠ طلب في الساعة لكل مستخدم.
   مفيش أي مفتاح إداري في الكود: الطلبات بتتسجل بجلسة المستخدم نفسه تحت RLS. */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const ALLOW_ORIGIN = Deno.env.get('ALLOW_ORIGIN') || 'https://zero123-wep.github.io';
const CORS = {
  'Access-Control-Allow-Origin': ALLOW_ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin'
};
const PER_HOUR = 40;
const MAX_MSGS = 8;
const MAX_CHARS = 1200;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return json({ error: 'unauthorized' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const supa = createClient(url, anon, { global: { headers: { Authorization: 'Bearer ' + token } } });

  const { data: userRes, error: userErr } = await supa.auth.getUser();
  if (userErr || !userRes || !userRes.user) return json({ error: 'unauthorized' }, 401);
  const userId = userRes.user.id;

  let body: { messages?: { role: string; content: string }[]; max_tokens?: number; temperature?: number };
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  if (!msgs.length || msgs.length > MAX_MSGS) return json({ error: 'bad_messages' }, 400);
  for (const m of msgs) {
    if (!m || typeof m.content !== 'string' || typeof m.role !== 'string') return json({ error: 'bad_messages' }, 400);
    if (m.content.length > MAX_CHARS) return json({ error: 'message_too_long' }, 400);
    if (['system', 'user', 'assistant'].indexOf(m.role) < 0) return json({ error: 'bad_role' }, 400);
  }

  /* حد الاستخدام: بنعدّ صفوف المستخدم نفسه في آخر ساعة (RLS بيخليها صفوفه بس) */
  const since = new Date(Date.now() - 3600e3).toISOString();
  const { count, error: cntErr } = await supa.from('coach_calls').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if (cntErr) return json({ error: 'rate_check_failed' }, 500);
  if ((count || 0) >= PER_HOUR) return json({ error: 'rate_limited', per_hour: PER_HOUR }, 429);

  const key = Deno.env.get('AI_API_KEY');
  const base = Deno.env.get('AI_BASE_URL') || 'https://api.openai.com/v1';
  const model = Deno.env.get('AI_MODEL') || 'gemini-2.5-flash-lite';
  if (!key) return json({ error: 'not_configured' }, 503);

  await supa.from('coach_calls').insert({ user_id: userId, kind: 'coach' });

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(base.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model,
        messages: msgs,
        temperature: typeof body.temperature === 'number' ? Math.min(1, Math.max(0, body.temperature)) : 0.3,
        max_tokens: Math.min(400, Math.max(40, body.max_tokens || 260))
      }),
      signal: ctl.signal
    });
    clearTimeout(timer);
    if (r.status === 429) return json({ error: 'busy', message: 'المدرّب مش متاح دلوقتي' }, 429);
    if (r.status === 503 || r.status === 502) return json({ error: 'busy', message: 'المدرّب مش متاح دلوقتي' }, 503);
    if (!r.ok) return json({ error: 'provider_error', status: r.status }, 502);
    const j = await r.json();
    const content = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    if (!content) return json({ error: 'empty' }, 502);
    return json({ content: String(content), model, remaining: Math.max(0, PER_HOUR - (count || 0) - 1) });
  } catch (e) {
    clearTimeout(timer);
    return json({ error: (e as Error).name === 'AbortError' ? 'timeout' : 'provider_error' }, 504);
  }
});
