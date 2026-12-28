/* STT — تحويل الكلام لإنجليزي مكتوب. السلسلة: gemini → groq whisper (b112).
   POST { audio: "<base64>", mime: "audio/webm;codecs=opus", lang: "en" } → { text: "...", provider: "gemini"|"groq" }
   حد ١٥ ثانية صوت: السيرفر بيرفض أي حمولة أكبر من الحد الآمن لـ١٥ ثانية.
   مفيش أي مفتاح هنا — المفاتيح من أسرار المشروع (GEMINI_API_KEY/AI_API_KEY و GROQ_API_KEY). */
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

/* b100: عدّاد stt — ١٠/ساعة للمستخدم، وبيرجع ٤٢٩ مع retry_after */
const STT_PER_HOUR = 10;
function restUrl(path: string): string {
  return (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '') + '/rest/v1/' + path;
}
async function countStt(token: string): Promise<{ n: number; oldest: number } | null> {
  try {
    const since = new Date(Date.now() - 3600e3).toISOString();
    const r = await fetch(restUrl('coach_calls?select=id,created_at&kind=eq.stt&created_at=gte.' + encodeURIComponent(since) + '&order=created_at.asc&limit=1'), {
      headers: { Authorization: 'Bearer ' + token, apikey: Deno.env.get('SUPABASE_ANON_KEY') || '', Prefer: 'count=exact', Range: '0-0' }
    });
    if (!r.ok) return null;
    const total = (r.headers.get('content-range') || '').split('/')[1];
    const n = total ? Number(total) : 0;
    let oldest = 0;
    try { const j = await r.json(); if (Array.isArray(j) && j[0] && j[0].created_at) oldest = Date.parse(j[0].created_at) || 0; } catch { /* مش حرج */ }
    return { n: n, oldest: oldest };
  } catch { return null; }
}
async function logStt(token: string, userId: string): Promise<void> {
  try {
    await fetch(restUrl('coach_calls'), {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, apikey: Deno.env.get('SUPABASE_ANON_KEY') || '', 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ user_id: userId, kind: 'stt' })
    });
  } catch { /* السجل مش حرج */ }
}

const BASE = Deno.env.get('GEMINI_BASE_URL_NATIVE') || 'https://generativelanguage.googleapis.com/v1beta';
/* b110: gemini-2.0-flash بيرجع 404 من الـendpoint ده — الاسم القديم مش متاح.
   الأولوية: سر الدالة الخاص بالـSTT، وبعده موديل المحادثة، وبعده موديل معروف شغال. */
const MODEL = Deno.env.get('GEMINI_STT_MODEL') || Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';
/* b112: بديل مجاني على نفس مفتاح GROQ_API_KEY — بيشتغل لما حصة جوجل تخلص (429) أو الموديل يتشال (404) */
const GROQ_STT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GROQ_STT_MODEL = Deno.env.get('GROQ_STT_MODEL') || 'whisper-large-v3-turbo';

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

/* b112: groq whisper — نفس مدخل العميل بالظبط، بيرجع نص خام ونفس الشكل { text } */
async function callGroq(key: string, mime: string, b64: string, lang: string) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ext = /ogg/.test(mime) ? 'ogg' : /mp4|m4a|aac/.test(mime) ? 'm4a' : /wav/.test(mime) ? 'wav' : /mpeg|mp3/.test(mime) ? 'mp3' : 'webm';
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: mime }), 'clip.' + ext);
    form.append('model', GROQ_STT_MODEL);
    form.append('response_format', 'json');
    form.append('temperature', '0');
    if (lang === 'en') form.append('language', 'en');
    const r = await fetch(GROQ_STT_URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: form,
      signal: ctl.signal
    });
    clearTimeout(timer);
    if (!r.ok) return { ok: false as const, status: r.status, reason: 'provider_' + r.status };
    const j = await r.json();
    const text = String((j && (j.text || (j.transcription as string))) || '').trim();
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

  /* b100: السقف — ١٠ تحويلات/ساعة لكل مستخدم */
  const lim = await countStt(who.token);
  if (lim && lim.n >= STT_PER_HOUR) {
    const wait = lim.oldest ? Math.max(1, Math.ceil((lim.oldest + 3600e3 - Date.now()) / 1000)) : 600;
    return json({ error: 'rate_limited', limit: STT_PER_HOUR, retry_after: wait }, 429);
  }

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
  const gkey = Deno.env.get('GROQ_API_KEY') || '';
  if (!key && !gkey) return json({ error: 'not_configured' }, 503);

  /* b112: gemini الأول — ولو 429 (حصة) أو 404 (موديل مش متاح) أو مفيش مفتاح، groq whisper بدل ما نرجّع خطأ */
  let first: { ok: boolean; status?: number; reason?: string; text?: string } | null = null;
  if (key) first = await callGemini(key, mime, b64, lang);
  if (first && first.ok) {
    const t = looksSane(String(first.text || ''));
    await logStt(who.token, who.userId);
    if (!t) return json({ text: '', empty: true, provider: 'gemini', model: MODEL });
    return json({ text: t, provider: 'gemini', model: MODEL });
  }

  const retryOnGroq = !key || !first || first.status === 429 || first.status === 404 || first.reason === 'network' || first.reason === 'timeout';
  if (retryOnGroq && gkey) {
    const g = await callGroq(gkey, mime, b64, lang);
    if (g.ok) {
      const t = looksSane(String(g.text || ''));
      await logStt(who.token, who.userId);
      if (!t) return json({ text: '', empty: true, provider: 'groq', model: GROQ_STT_MODEL });
      return json({ text: t, provider: 'groq', model: GROQ_STT_MODEL });
    }
    /* الاتنين وقعوا — بنرجّع آخر سبب، وبنقول إن جربنا الاتنين */
    return json({ error: g.reason, provider: 'groq', model: GROQ_STT_MODEL, fallback_from: 'gemini', gemini_error: first ? first.reason : 'no_key' }, g.status === 429 ? 429 : 502);
  }

  return json({ error: (first && first.reason) || 'provider_error', provider: 'gemini', model: MODEL }, first && first.status === 429 ? 429 : 502);
});
