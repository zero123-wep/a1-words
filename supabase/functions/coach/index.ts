/* المدرب — الراوتر الوحيد اللي التطبيق بيكلمه.
   - بيتحقق من توكن المستخدم
   - بيعدّ الحد: ٤٠ طلب في الساعة لكل مستخدم (من جدول coach_calls تحت RLS بجلسة المستخدم)
   - بيحاول المزوّدين بالترتيب، وبيحوّل تلقائي لو واحد رفض أو خلصت حصته أو اتأخر
   - لو الكل فشل: busy بهدوء (والتطبيق بيرجع للشرح المكتوب)
   مفيش أي مفتاح هنا: كل مزوّد في دالته ومفتاحه في أسراره. */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { cors, json, parseMsgs, userClient } from '../_shared/guard.ts';

const PER_HOUR = 40;
const PROVIDER_TIMEOUT_MS = 8000;
const COOLDOWN_MS = 5 * 60 * 1000;

/* ذاكرة تهدئة لكل مزوّد داخل نسخة الدالة (بترجع صفر بعد cold start — كفاية للحماية من الحرق) */
const coolUntil: Record<string, number> = {};

function providerList(): string[] {
  const raw = Deno.env.get('PROVIDERS') || 'gemini,groq';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

async function callProviderFn(name: string, req: Request, body: string, authHeader: string) {
  const url = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '') + '/functions/v1/provider-' + name;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
        'apikey': Deno.env.get('SUPABASE_ANON_KEY') || ''
      },
      body,
      signal: ctl.signal
    });
    clearTimeout(timer);
    const text = await r.text();
    let j: { content?: string; provider?: string; error?: string } = {};
    try { j = JSON.parse(text); } catch { /* رد مش JSON = فشل */ }
    return { status: r.status, ok: r.ok, body: j };
  } catch (e) {
    clearTimeout(timer);
    return { status: 504, ok: false, body: { error: (e as Error).name === 'AbortError' ? 'timeout' : 'network' } };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const who = await userClient(req);
  if ('error' in who) return json({ error: who.error }, 401);
  const { supa, userId } = who;

  const raw = await req.text();
  let parsedBody: unknown = {};
  try { parsedBody = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400); }
  const parsed = parseMsgs(parsedBody);
  if ('error' in parsed) return json({ error: parsed.error }, 400);

  /* حد الاستخدام — صفوف المستخدم نفسه بس (RLS) */
  const since = new Date(Date.now() - 3600e3).toISOString();
  const { count, error: cntErr } = await supa.from('coach_calls').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if (cntErr) return json({ error: 'rate_check_failed' }, 500);
  if ((count || 0) >= PER_HOUR) return json({ error: 'busy', message: 'المدرّب مش متاح دلوقتي', per_hour: PER_HOUR }, 429);

  await supa.from('coach_calls').insert({ user_id: userId, kind: 'coach' });

  const authHeader = req.headers.get('Authorization') || '';
  const body = JSON.stringify({
    messages: parsed.msgs,
    max_tokens: (parsedBody as { max_tokens?: number }).max_tokens,
    temperature: (parsedBody as { temperature?: number }).temperature
  });

  const tried: string[] = [];
  for (const name of providerList()) {
    if ((coolUntil[name] || 0) > Date.now()) { tried.push(name + ':cooling'); continue; }
    const res = await callProviderFn(name, req, body, authHeader);
    if (res.ok && res.body && typeof res.body.content === 'string') {
      return json({ content: res.body.content, provider: name, remaining: Math.max(0, PER_HOUR - (count || 0) - 1) });
    }
    if (res.status === 429) coolUntil[name] = Date.now() + COOLDOWN_MS;
    if (res.status === 503 && res.body && res.body.error === 'not_configured') { tried.push(name + ':not_configured'); continue; }
    tried.push(name + ':' + ((res.body && res.body.error) || res.status));
  }

  return json({ error: 'busy', message: 'المدرّب مش متاح دلوقتي', tried }, 503);
});
