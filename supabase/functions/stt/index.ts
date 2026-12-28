/* STT — تحويل الكلام لإنجليزي مكتوب عن طريق Gemini (صوت inline).
   POST { audio: "<base64>", mime: "audio/webm;codecs=opus", lang: "en" } → { text: "..." }
   حد ١٥ ثانية صوت: السيرفر بيرفض أي حمولة أكبر من الحد الآمن لـ١٥ ثانية.
   مفيش أي مفتاح هنا — المفتاح من أسرار المشروع (GEMINI_API_KEY أو AI_API_KEY). */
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

const BASE = Deno.env.get('GEMINI_BASE_URL_NATIVE') || 'https://generativelanguage.googleapis.com/v1beta';
const MODEL = Deno.env.get('GEMINI_STT_MODEL') || Deno.env.get('GEMINI_MODEL') || 'gemini-2.0-flash';

/* ١٥ ثانية أوبوس ≈ ٤٠–٦٠KB؛ بنسمح ٤٠٠KB base64 (≈٣٠٠KB صوت) وبعدها نرفض */
const MAX_B64 = 400 * 1024;
const ALLOWED_MIME = /^audio\/(webm|ogg|mp4|mpeg|wav|aac|x-m4a)(;\s*codecs=[a-z0-9.,"-]+)?$/i;

/* نفس منطق looksSane: النص لازم يبقى إنجليزي منطقي، مش شرح ولا JSON ولا كلام موديل */
function looksSane(raw: string): string {
  let t = String(raw || '').replace(/```/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  t = t.replace(/^["'«»]+|["'«»]+$/g, '').trim();
  t = t.replace(/^(transcript|text|answer|transcription)\s*[:\-]\s*/i, '').trim();
  if (!t) return '';
  if (t.length > 400) t = t.slice(0, 400);
  /* لازم يكون فيه حروف إنجليزي، وممنوع أغلب النص عربي أو رموز */
  const letters = (t.match(/[A-Za-z]/g) || []).length;
  if (letters < 2) return '';
  const arabic = (t.match(/[\u0600-\u06FF]/g) || []).length;
  if (arabic > letters) return '';
  /* ممنوع يرد بشرح عن نفسه */
  if (/^(i (can't|cannot)|sorry|as an ai|i'm not able)/i.test(t)) return '';
  return t;
}

async function callGemini(key: string, mime: string, b64: string, lang: string) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  const prompt = 'Transcribe the speech in this audio clip. The speaker is an Arabic learner practising '
    + (lang === 'ar' ? 'Arabic' : 'English') + '. Return ONLY the transcript as plain text, no quotes, no labels, no comments. '
    + 'Keep the words exactly as spoken, including mistakes. If there is no speech, return an empty string.';
  try {
    const r = await fetch(BASE.replace(/\/$/, '') + '/models/' + MODEL + ':generateContent?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }, { inlineData: { mimeType: mime, data: b64 } }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 200 }
      }),
      signal: ctl.signal
    });
    clearTimeout(timer);
    if (!r.ok) return { ok: false as const, status: r.status, reason: 'provider_' + r.status };
    const j = await r.json();
    const parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
    const text = Array.isArray(parts) ? parts.map((p: { text?: string }) => String(p && p.text || '')).join(' ') : '';
    if (!text) return { ok: false as const, status: 502, reason: 'empty' };
    return { ok: true as const, text };
  } catch (e) {
    clearTimeout(timer);
    return { ok: false as const, status: 504, reason: (e as Error).name === 'AbortError' ? 'timeout' : 'network' };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors() });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const who = await userClient(req);
  if ('error' in who) return json({ error: 'unauthorized' }, 401);

  let body: { audio?: unknown; mime?: unknown; lang?: unknown } = {};
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }

  const b64 = String(body.audio || '').replace(/^data:[^;]+;base64,/, '').trim();
  const mime = String(body.mime || 'audio/webm;codecs=opus').trim();
  const lang = String(body.lang || 'en').slice(0, 2);
  if (!b64) return json({ error: 'bad_audio' }, 400);
  if (b64.length > MAX_B64) return json({ error: 'audio_too_long', max_bytes: MAX_B64 }, 413);
  if (!ALLOWED_MIME.test(mime)) return json({ error: 'bad_mime' }, 415);
  if (!/^[a-z]{2}$/.test(lang)) return json({ error: 'bad_lang' }, 400);

  const key = Deno.env.get('GEMINI_API_KEY') || Deno.env.get('AI_API_KEY');
  if (!key) return json({ error: 'not_configured' }, 503);

  const out = await callGemini(key, mime, b64, lang);
  if (!out.ok) return json({ error: out.reason, provider: 'gemini', model: MODEL }, out.status === 429 ? 429 : 502);

  const text = looksSane(out.text);
  if (!text) return json({ text: '', empty: true, provider: 'gemini', model: MODEL });
  return json({ text, provider: 'gemini', model: MODEL });
});
