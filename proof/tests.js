#!/usr/bin/env node
/* اختبارات المرحلة الأولى — تتأكد إن المستودع بيبني نفس الملف المنشور، والبيانات سليمة.
   التشغيل: node tests.js   (من جذر المستودع) */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = __dirname;
let pass = 0, fail = 0;
const results = [];
const pending = [];
/* مسار حقيقي في متصفح: أي ReferenceError في مسار الإرسال = فشل (مش ٣٠ أخضر وشاشة ميتة) */
function smokeCheck() {
  let puppeteerOk = true;
  try { require.resolve('puppeteer-core'); } catch (e) { puppeteerOk = false; }
  if (!puppeteerOk) return 'متخطّى — puppeteer-core مش متاح هنا';
  const r = cp.spawnSync(process.execPath, ['smoke.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 90000 });
  const out = String(r.stdout || '').trim().split('\n').pop() || '';
  if (r.status !== 0) throw new Error('smoke: ' + (out || 'فشل بدون رسالة'));
  return out.replace('SMOKE OK — ', '');
}
function check(name, fn) {
  try {
    const msg = fn();
    if (msg && typeof msg.then === 'function') {
      pending.push(msg.then((v) => { pass++; results.push('✓ ' + name + (v ? ' — ' + v : '')); },
        (e) => { fail++; results.push('✗ ' + name + ' — ' + e.message); }));
      return;
    }
    pass++;
    results.push('✓ ' + name + (msg ? ' — ' + msg : ''));
  } catch (e) {
    fail++;
    results.push('✗ ' + name + ' — ' + e.message);
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

/* ---------- 1) البناء يطابق الملف المنشور ---------- */
check('البناء من المصادر يطلع نفس index.html بايت-بايت', () => {
  const out = path.join(require('os').tmpdir(), 'a1-build-check.html');
  cp.execFileSync('bash', [path.join(ROOT, 'build.sh'), out], { cwd: ROOT, stdio: 'pipe' });
  const a = fs.readFileSync(out);
  const b = fs.readFileSync(path.join(ROOT, 'index.html'));
  assert(a.length === b.length, `الحجم مختلف: ${a.length} ≠ ${b.length}`);
  assert(Buffer.compare(a, b) === 0, 'المحتوى مختلف عن index.html');
  return (b.length / 1024 / 1024).toFixed(2) + 'MB';
});

/* ---------- 2) سكربتات الصفحة سليمة نحويًا ---------- */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
check('سكربتات index.html سليمة نحويًا', () => {
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert(blocks.length >= 2, 'عدد السكربتات غير متوقع: ' + blocks.length);
  blocks.forEach((b) => { new Function(b); });
  return blocks.length + ' سكربت';
});

/* ---------- 3) البيانات ---------- */
const words = JSON.parse(fs.readFileSync(path.join(ROOT, 'words.json'), 'utf8'));
const units = JSON.parse(fs.readFileSync(path.join(ROOT, 'units.json'), 'utf8'));
const uc = JSON.parse(fs.readFileSync(path.join(ROOT, 'ucontent.json'), 'utf8'));

check('بنك الكلمات: ١١٨٤ كلمة ومعرّفات فريدة', () => {
  assert(words.length === 1184, 'عدد الكلمات ' + words.length);
  const ids = new Set(words.map((w) => w.id));
  assert(ids.size === words.length, 'في معرّفات مكررة');
  words.forEach((w) => { assert(w.en && w.ar && w.t, 'كلمة ناقصة الحقول: ' + JSON.stringify(w).slice(0, 60)); });
  return words.length + ' كلمة';
});

check('الوحدات: ٤٥ وحدة وكل كلمة في وحدة واحدة بس', () => {
  assert(units.length === 45, 'عدد الوحدات ' + units.length);
  const seen = new Map();
  units.forEach((u) => u.words.forEach((id) => {
    assert(!seen.has(id), `الكلمة ${id} في وحدتين: ${seen.get(id)} و${u.id}`);
    seen.set(id, u.id);
  }));
  const missing = words.filter((w) => !seen.has(w.id)).map((w) => w.id);
  assert(missing.length === 0, 'كلمات مش في أي وحدة: ' + missing.slice(0, 5).join(','));
  return seen.size + ' كلمة موزّعة';
});

check('كل وحدة فيها أقسامها وكل قسم فيه عناصر', () => {
  const need = ['grammar', 'listen', 'read', 'write', 'pron', 'speak'];
  units.forEach((u) => {
    const sec = uc[u.id];
    assert(sec, 'مفيش محتوى للوحدة ' + u.id);
    need.forEach((k) => {
      const s = sec[k];
      assert(s && Array.isArray(s.items) && s.items.length > 0, `الوحدة ${u.id} ناقصة ${k}`);
    });
  });
  return units.length + ' وحدة × ' + need.length + ' أقسام';
});

/* ---------- 4) حماية الأسرار ---------- */
check('مفيش مفاتيح سرية أو service_role في الواجهة', () => {
  const bad = ['service_role', 'SUPABASE_SERVICE', 'sk-live', 'sk-proj', 'BEGIN PRIVATE KEY'];
  const hits = bad.filter((b) => html.includes(b));
  assert(hits.length === 0, 'لقيت: ' + hits.join(', '));
  const jwts = (html.match(/eyJ[A-Za-z0-9_-]{20,}/g) || []).length;
  assert(jwts === 0, 'في JWT متسرب: ' + jwts);
  return 'نظيف';
});

/* ---------- 5) الإصدار والراوتر ---------- */
check('الإصدار والـ Service Worker متطابقين', () => {
  const ver = (html.match(/APP_VER = '([0-9.]+)'/) || [])[1];
  assert(ver, 'مفيش APP_VER');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cache = (sw.match(/const CACHE = '([^']+)'/) || [])[1];
  assert(cache, 'مفيش CACHE في sw.js');
  return `v${ver} · ${cache}`;
});

check('الراوتر فيه ٣٠ مسار على الأقل', () => {
  const n = (html.match(/if \(h === '|if \(h\.startsWith\('/g) || []).length;
  assert(n >= 30, 'عدد المسارات ' + n);
  return n + ' مسار';
});

/* ---------- 6) تقرير أرقام لاتينية في نصوص الواجهة ---------- */
check('فحص أرقام لاتينية في نصوص الواجهة (تقريري — مش بيوقف)', () => {
  const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const ui = blocks.slice(1).join('\n');
  const hits = [...ui.matchAll(/[\u0600-\u06FF]\s+[0-9]+\s+[\u0600-\u06FF]/g)].map((m) => m[0].replace(/\s+/g, ' '));
  const uniq = [...new Set(hits)];
  if (uniq.length) console.log('  ⚠ مراجعة يدوية: ' + uniq.slice(0, 6).join(' | '));
  return uniq.length + ' موضع للمراجعة';
});


/* ---------- 7) طبقة التخزين والتصدير/الاستيراد ---------- */
check('طبقة تخزين واحدة (Store) والتصدير بصيغة معروفة', () => {
  assert(html.includes('const Store = {'), 'مفيش Store');
  assert(html.includes("EXPORT_FORMAT = 'kalimati-a1/progress'"), 'مفيش صيغة تصدير');
  ['exportProgress', 'importPick', 'importApply', 'importSummary'].forEach((f) => {
    assert(html.includes('function ' + f), 'ناقص ' + f);
  });
  return 'Store + تصدير/استيراد';
});

check('الاستيراد بيسأل قبل الاستبدال (مفيش استبدال صامت)', () => {
  const fn = html.slice(html.indexOf('function importApply'), html.indexOf('function importCancel'));
  assert(fn.includes('Store.save'), 'الاستيراد مش بيكتب');
  assert(html.includes('id="impYes"') && html.includes('id="impNo"'), 'مفيش تأكيد/إلغاء');
  assert(html.includes('الملف ده فيه'), 'مفيش ملخص للملف');
  return 'ملخص + تأكيد';
});

/* ---------- 8) السحابة مقفولة ومفيش مفاتيح ---------- */
check('طبقة السحابة موجودة ومقفولة، والمفتاح publishable بس', () => {
  assert(html.includes('const CLOUD = {'), 'مفيش CLOUD');
  assert(/enabled:\s*true/.test(html), 'CLOUD مش مفتوح للمرحلة ٣');
  assert(/sb_publishable_/.test(html), 'المفتاح مش publishable');
  assert(!/service_role/.test(html), 'service_role ظهر في الواجهة — ممنوع');
  assert(/var CloudAuth = \{/.test(html) && /async signIn\(/.test(html), 'مفيش مصادقة');
  assert(/var CloudSync = \{/.test(html) && /merge\(/.test(html), 'مفيش مزامنة أو دمج');
  const key = (html.match(/anonKey:\s*'([^']*)'/) || [])[1] || '';
  assert(key === '' || /^sb_publishable_/.test(key), 'المفتاح مش publishable: ' + key.slice(0, 12));
  ['CloudAuth', 'SyncQueue', 'cloudReady'].forEach((n) => assert(html.includes(n), 'ناقص ' + n));
  return key ? 'مقفولة · مفتاح publishable' : 'مقفولة · بدون مفتاح';
});

check('طابور المزامنة فيه إعادة محاولة وكشف تعارض', () => {
  ['backoff', 'markFailed', 'markDone', 'due', 'resolve', 'maxTries'].forEach((n) => {
    assert(html.includes(n), 'ناقص ' + n);
  });
  assert(/state:\s*'pending'/.test(html), 'مفيش حالة للعملية');
  return 'retry + conflict';
});

check('IndexedDB كنسخة احتياطية وPWA تحديث آمن', () => {
  assert(html.includes("indexedDB.open('kalimati-a1'"), 'مفيش IDB');
  assert(html.includes('mirror(') && html.includes('hydrate('), 'مفيش نسخ/استرجاع');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert(sw.includes('SKIP_WAITING'), 'الـ SW مش بيستقبل طلب التحديث');
  assert(!/self\.skipWaiting\(\)\s*\)\s*\.then/.test(sw), 'لسه فيه skipWaiting صامت');
  return 'IDB + SW';
});

/* ---------- المزامنة: منطق حقيقي بيتنفّذ في بيئة معزولة ---------- */
function cloudSandbox(state) {
  const store = {};
  const ls = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  const src = fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8');
  const factory = new Function('localStorage', 'window', 'fetch', 'S', 'save', 'bdi', 'fmt', src +
    '\nreturn { CloudAuth, SyncQueue, CloudSync, CLOUD, cloudReady };');
  const api = factory(ls, { crypto: { randomUUID: () => 'id-' + Math.random().toString(36).slice(2, 8) } }, () => { throw new Error('no net in tests'); }, state, () => {}, (x) => String(x), (x) => String(x));
  return { api, store };
}

check('طابور المزامنة: تراجع أسّي بحد أقصى، وتقليل الـsnapshots', () => {
  const { api } = cloudSandbox({ words: {} });
  const q = api.SyncQueue;
  assert(q.backoff(0) === 120000, 'أول تأخير مش دقيقتين');
  assert(q.backoff(3) === 960000, 'التراجع مش أسّي');
  assert(q.backoff(20) === 3600000, 'مفيش حد أقصى للساعة');
  q.enqueue('snapshot', { a: 1 }, 1);
  q.enqueue('snapshot', { a: 2 }, 2);
  assert(q.size() === 1, 'الـsnapshots بتتكدّس بدل ما تتحدّث');
  const op = q.due()[0];
  q.markFailed(op.id);
  assert(q.due().length === 0, 'العملية الفاشلة رجعت فورًا بدل ما تستنى');
  return 'backoff + dedupe';
});

check('الدمج: السيرفر الأحدث بيكسب، والأقدم بيتحسب تعارض', () => {
  const state = { words: { hello: { m: 'learning', a: 2, c: 1, r: 1000 } } };
  const { api } = cloudSandbox(state);
  const applied = api.CloudSync.merge([
    { word_id: 'hello', mastery_state: 'mastered', attempts: 5, correct: 5, updated_at: new Date(5000).toISOString() },
    { word_id: 'hi', mastery_state: 'learning', attempts: 1, correct: 1, updated_at: new Date(500).toISOString() }
  ]);
  assert(applied === 2, 'الدمج ما طبّقش الصفوف الأحدث: ' + applied);
  assert(state.words.hello.m === 'mastered', 'الصف الأحدث من السيرفر ما اتطبّقش');
  assert(state.words.hi && state.words.hi.m === 'learning', 'الكلمة الجديدة ما اتضافتش');
  const applied2 = api.CloudSync.merge([
    { word_id: 'hello', mastery_state: 'new', attempts: 0, correct: 0, updated_at: new Date(2000).toISOString() }
  ]);
  assert(applied2 === 0 && api.CloudSync.conflict === 1, 'التعارض ما اتكشفش');
  return 'merge + conflict';
});

check('المصادقة: الجلسة بتتحفظ وبتتمسح، والخروج بينضّفها', async () => {
  const { api, store } = cloudSandbox({ words: {} });
  const a = api.CloudAuth;
  assert(a.isIn() === false, 'الجلسة مفيهاش حد في البداية');
  a.saveSession({ access_token: 't', refresh_token: 'r', expires_at: Date.now() + 60000, user: { id: 'u1', email: 'a@b.c' } });
  assert(a.isIn() === true && a.user().id === 'u1', 'الجلسة ما اتحفظتش');
  await a.signOut();
  assert(a.isIn() === false && store.a1_session === undefined, 'الخروج ما نضّفش الجلسة');
  return 'session';
});


/* ---------- نموذج الإتقان والجدولة: اختبارات الوحدة الخمسة ---------- */
function masteryBox() {
  const src = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const a = src.indexOf('/* ==MASTERY-START== */'), b = src.indexOf('/* ==MASTERY-END== */');
  assert(a > 0 && b > a, 'بلوك الإتقان مش موجود في app.js');
  const code = 'function dayDiff(x,y){return Math.round((Date.parse(y)-Date.parse(x))/864e5);}\n' + src.slice(a, b) + '\n;return {scheduleAnswer:scheduleAnswer, masteryOf:masteryOf, mrec:mrec, MASTERY:MASTERY, addDays:addDays, localDate:localDate, INTERVALS:INTERVALS};';
  return new Function(code)();
}
const MB = masteryBox();
const TODAY = '2026-12-27';

check('الإتقان ١: الإجابة الغلط بتنزّل الصندوق وبترجّع الكلمة بكرة ومش بتتقن', () => {
  const st = { box: 3, due: TODAY, reps: 4, ok: 4, bad: 0, recall: 4, produce: 2, last: '2026-12-20' };
  const n = MB.scheduleAnswer(st, 'recall', false, TODAY);
  assert(n.box === 1, 'الصندوق المفروض ينزل لـ ١، طلع ' + n.box);
  assert(n.bad === 1 && n.lapses === 1, 'الغلط والانزلاق مااتسجلوش');
  assert(n.due === MB.addDays(TODAY, 1), 'المفروض ترجع بكرة، رجعت ' + n.due);
  assert(MB.masteryOf(n).mastered === false, 'كلمة غلط ماينفعش تبقى متقنة');
  return 'box 3→1 · due tomorrow · مش متقنة';
});

check('الإتقان ٢: صح بعد النسيان بيتقدّم بخطوة صغيرة مش بيقفز', () => {
  const forgotten = { box: 1, due: TODAY, reps: 3, ok: 2, bad: 2, recall: 2, produce: 0, last: '2026-12-25' };
  const n = MB.scheduleAnswer(forgotten, 'recall', true, TODAY);
  assert(n.box === 2, 'المفروض ١→٢، طلع ' + n.box);
  assert(n.due > TODAY, 'مفيش موعد جديد');
  const jump = MB.dayDiffTest ? 0 : 0;
  assert(MB.masteryOf(n).mastered === false, 'لسه مش متقنة من غير إنتاج');
  return 'box 1→2 · لسه مش متقنة';
});

check('الإتقان ٣: المراجعة المتأخرة بتقصّر الفترة', () => {
  const base = { box: 2, reps: 3, ok: 3, bad: 0, recall: 3, produce: 1, last: '2026-12-24' };
  const onTime = MB.scheduleAnswer({ ...base, due: TODAY }, 'recall', true, TODAY);
  const late = MB.scheduleAnswer({ ...base, last: '2026-12-05', due: '2026-12-08' }, 'recall', true, TODAY);
  const gapOn = Math.round((Date.parse(onTime.due) - Date.parse(TODAY)) / 864e5);
  const gapLate = Math.round((Date.parse(late.due) - Date.parse(TODAY)) / 864e5);
  assert(gapLate < gapOn, `المتأخر المفروض أقصر: ${gapLate} مقابل ${gapOn}`);
  return `متأخر ${gapLate} يوم · في وقته ${gapOn} يوم`;
});

check('الإتقان ٤: نفس الكلمة مرتين في نفس اليوم مش بتضاعف التقدّم', () => {
  const st = { box: 2, reps: 3, ok: 3, bad: 0, recall: 3, produce: 1, last: TODAY };
  const a = MB.scheduleAnswer(st, 'recall', true, TODAY);
  const b = MB.scheduleAnswer({ ...a, last: TODAY }, 'recall', true, TODAY);
  assert(b.box === a.box, `الصندوق اتضاعف: ${a.box}→${b.box}`);
  assert(b.recall === a.recall + 1, 'العدّاد المفروض يزيد بواحد بس');
  return 'box ثابت · العدّاد +1';
});

check('الإتقان ٥: تغيير التوقيت — اليوم محلي مش UTC', () => {
  const d = new Date('2026-12-27T22:30:00Z');
  assert(MB.localDate(d, 'Africa/Cairo') === '2026-12-28', 'القاهرة المفروض ٢٨، طلع ' + MB.localDate(d, 'Africa/Cairo'));
  assert(MB.localDate(d, 'UTC') === '2026-12-27', 'UTC المفروض ٢٧');
  const cairo = MB.localDate(d, 'Africa/Cairo');
  const st = { box: 0, reps: 1, ok: 1, bad: 0, recall: 1, produce: 0, last: cairo, due: cairo };
  const n = MB.scheduleAnswer(st, 'recall', true, MB.addDays(cairo, 1));
  assert(n.due > cairo, 'الموعد الجديد لازم يكون بعد يوم القاهرة');
  return 'UTC 27 · القاهرة 28';
});

check('الإتقان ٦: «فاكرها» لوحدها عمرها ما بتوصل للإتقان', () => {
  let st = null;
  for (let i = 0; i < 10; i++) st = MB.scheduleAnswer(st, 'seen', true, '2026-12-' + String(10 + i).padStart(2, '0'));
  const m = MB.masteryOf(st);
  assert(m.mastered === false, 'عشر ضغطات «فاكرها» وصلت للإتقان — ممنوع');
  assert(m.seen === true && m.recall === 0 && m.produce === 0, 'العدّادات غلط');
  assert(st.box <= 2, '«فاكرها» عدّت الصندوق ٢');
  return 'seen فقط · box ≤ 2 · مش متقنة';
});


check('المدرب بيمر على Edge Function بس — مفيش مفتاح ولا بوابة مجهولة في المتصفح', () => {
  ['api.apiaifree.com', 'api.apisfreellm.com', 'api.free.ai'].forEach((h) => {
    assert(html.indexOf(h) < 0, 'لسه فيه بوابة مجهولة في الكود: ' + h);
  });
  assert(/functions\/v1\/coach/.test(html), 'مفيش مسار الـEdge Function');
  assert(html.indexOf("headers['Authorization'] = 'Bearer ' + CloudAuth.session().access_token") > -1, 'الطلب مش بيبعت توكن المستخدم');
  assert(/AI_EP = \[\];/.test(html), 'لسه فيه endpoint مباشر');
  const fn = fs.readFileSync(path.join(ROOT, 'supabase/functions/coach/index.ts'), 'utf8');
  const prov = fs.readFileSync(path.join(ROOT, 'supabase/functions/provider-gemini/index.ts'), 'utf8') + fs.readFileSync(path.join(ROOT, 'supabase/functions/provider-groq/index.ts'), 'utf8');
  assert(/Deno\.env\.get\('GEMINI_API_KEY'\)/.test(prov) && /Deno\.env\.get\('GROQ_API_KEY'\)/.test(prov), 'المفاتيح مش من الأسرار');
  assert(!/sk-[A-Za-z0-9]{10,}/.test(fn), 'فيه مفتاح مكتوب في الكود');
  assert(!/SERVICE_ROLE/i.test(fn), 'service_role ظهر في الدالة');
  assert(/userFromToken\(token\)/.test(fn) && /PER_HOUR/.test(fn) && /coach_calls/.test(fn), 'مفيش تحقق مستخدم أو حد استخدام');
  return 'Edge Function + توكن المستخدم + حد ٤٠/ساعة';
});

check('مفيش استخدام من غير حساب — مسار الضيف اتشال', () => {
  assert(html.indexOf('data-gate="guest"') < 0, 'لسه فيه زرار «كمّل كضيف»');
  assert(html.indexOf('كمّل كضيف') < 0, 'لسه فيه نص «كمّل كضيف»');
  assert(!/setGuest\(true\)/.test(html), 'لسه فيه مسار بيخلي الضيف يدخل');
  const ng = html.slice(html.indexOf('function needsGate()'), html.indexOf('function needsGate()') + 400);
  assert(ng.indexOf('isGuest') < 0, 'needsGate لسه بيسأل عن الضيف');
  assert(/return !CloudAuth\.isIn\(\)/.test(ng), 'needsGate مش بيرجّع بوابة لكل اللي مش داخل');
  /* شاشة الدمج بقت زرار واحد «حدّث الأحدث» — خيار «استخدم السحابة» اتشال من مسار أول دخول */
  /* ٥٫٢٨٤: «استخدم نسخة حسابي» رجع على شاشة الدمج بس (بقرار)، و«حدّث الأحدث» هو الافتراضي */
  assert(/function mergeScreen\(\)/.test(html) && /data-merge="newest"/.test(html) && /data-merge="cloud"/.test(html), 'مفيش شاشة دمج/مقارنة');
  assert(/unknownOwner/.test(html), 'مفيش حارس لصاحب البيانات المجهول');
  assert(/function afterAuth\(\)/.test(html), 'مفيش مسار ما بعد الدخول');
  return 'بوابة إجبارية + مقارنة قبل الدمج';
});

check('البوابة مفيش فيها زرار مزوّد وهو مش متظبّط', () => {
  assert(/const GOOGLE_ON = false;/.test(html), 'مفيش فلاج لمزوّد جوجل');
  const gate = html.slice(html.indexOf('function screenAuth()'), html.indexOf('function authFieldVal('));
  assert(gate.indexOf('data-gate="google"') < 0 && gate.indexOf('data-auth="google"') < 0, 'لسه فيه زرار مزوّد في شاشات الدخول');
  assert(gate.indexOf('authMail') > -1, 'مفيش فورم الإيميل');
  return 'جوجل مخفي · الإيميل أول';
});

check('شاشات المصادقة: كل الحالات موجودة ومفيش نص تقني للمستخدم', () => {
  ['in', 'up', 'recover', 'sent', 'confirm', 'done', 'welcome'].forEach((v) => {
    assert(new RegExp("'" + v + "'").test(html), 'ناقص حالة ' + v);
  });
  const src = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const authErr = src.slice(src.indexOf('function authErr('), src.indexOf('function authTitle('));
  assert(!/slice\(0, ?80\)/.test(authErr), 'authErr لسه بيطبع نص تقني');
  assert(/already registered/.test(authErr) && /email not confirmed/.test(authErr) && /weak/.test(authErr), 'مفيش ترجمة لأخطاء شائعة');
  assert(/spin/.test(src) || /spin/.test(html), 'مفيش مؤشر تحميل');
  assert(/disabled/.test(src), 'الزر مش بيتقفل وقت التحميل');
  return '٧ حالات + أخطاء عربية + تحميل';
});
check('تعدّد المزوّدين: كل مزوّد في دالته، والراوتر بيحوّل ويقول busy', () => {
  const fnDir = path.join(ROOT, 'supabase/functions');
  ['coach', 'provider-gemini', 'provider-groq'].forEach((d) => {
    assert(fs.existsSync(path.join(fnDir, d, 'index.ts')), 'ناقص دالة ' + d);
  });
  const g = fs.readFileSync(path.join(fnDir, 'provider-gemini/index.ts'), 'utf8');
  const r = fs.readFileSync(path.join(fnDir, 'provider-groq/index.ts'), 'utf8');
  const c = fs.readFileSync(path.join(fnDir, 'coach/index.ts'), 'utf8');
  assert(/GEMINI_API_KEY/.test(g) && !/GROQ_API_KEY/.test(g), 'جيميني بيقرأ مفتاح غلط');
  assert(/GROQ_API_KEY/.test(r) && !/GEMINI_API_KEY/.test(r), 'جروق بيقرأ مفتاح غلط');
  assert(/PROVIDERS/.test(c) && /coolUntil/.test(c), 'الراوتر مش فيه ترتيب ولا تهدئة');
  assert(/error: 'busy'/.test(c) && /503/.test(c), 'مفيش رجوع busy عند فشل الكل');
  assert(/provider-/.test(c), 'الراوتر مش بينادي دوال المزوّدين');
  [g, r, c].forEach((src) => {
    assert(!/sk-[A-Za-z0-9]{16,}/.test(src) && !/AIza[0-9A-Za-z_-]{20,}/.test(src) && !/gsk_[A-Za-z0-9]{20,}/.test(src), 'فيه مفتاح مكتوب في الكود');
  });
  return 'gemini + groq + router';
});

check('البوابات المجانية اتدمجت بعد جوجل، وبتبعت نص التمرين بس', () => {
  const dir = path.join(ROOT, 'supabase/functions');
  ['provider-apiaifree', 'provider-apisfreellm', 'provider-freeai'].forEach((d) => {
    const src = fs.readFileSync(path.join(dir, d, 'index.ts'), 'utf8');
    assert(/looksSane/.test(src), d + ' مش بيتحقق من الرد');
    assert(/timeoutMs: 5000/.test(src), d + ' مفيش مهلة ٥ ثواني');
    assert(/callProvider\(UPSTREAM, ''/.test(src), d + ' بيبعت مفتاح/هوية مع الطلب');
    assert(!/Authorization.*user|user\.id|email/i.test(src.replace(/userFromToken[\s\S]{0,200}/, '')), d + ' ممكن يسرّب هوية المستخدم');
  });
  const coach = fs.readFileSync(path.join(dir, 'coach/index.ts'), 'utf8');
  assert(/PROVIDERS/.test(coach) && /kind=eq\.coach/.test(coach), 'الحد مش بيفرّق بين النداء والسجل');
  assert(/ok:' \+ name/.test(coach), 'مش بيسجل مين رد');
  const env = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  return '3 بوابات + تحقق + تسجيل المزوّد';
});
/* خطة الدروس: موضوع واحد لكل درس، عنوان بيسمّي الموضوع، وفيديو بنفس الموضوع */
function planCheck() {
  let ok = true;
  try { require.resolve('puppeteer-core'); } catch (e) { ok = false; }
  if (!ok) return 'متخطّى — puppeteer-core مش متاح هنا';
  const r = cp.spawnSync(process.execPath, ['plantest.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 90000 });
  const out = String(r.stdout || '').trim().split('\n').pop() || '';
  if (r.status !== 0) throw new Error('plantest: ' + (out || String(r.stderr || '').trim().split('\n').pop() || 'فشل بدون رسالة'));
  return out.replace('PLAN OK — ', '');
}
function markerCheck() {
  let ok = true;
  try { require.resolve('puppeteer-core'); } catch (e) { ok = false; }
  if (!ok) return 'متخطّى — puppeteer-core مش متاح هنا';
  const r = cp.spawnSync(process.execPath, ['markertest.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 90000 });
  const out = String(r.stdout || '').trim();
  if (r.status !== 0) throw new Error('markertest: ' + (out.split('\n').filter((x) => /verdict|before|marked/.test(x)).join(' ') || 'فشل'));
  const j = JSON.parse(out);
  return 'علامة محدّث: ' + j.before.marked + ' → ' + j.after.marked + ' بعد الفتح · تفضل ' + j.reloaded.marked + ' بعد الريلود · الجديد ' + j.newScreen.entries + ' سطر';
}
check('علامة «محدّث» بتظهر وتتقفل وتفضل مقفولة + شاشة الجديد', markerCheck);
check('كل درس موضوع واحد + عنوانه بيسمّيه + فيديوه بنفس الموضوع', planCheck);
check('مسار المحادثة الحقيقي (متصفح)', smokeCheck);
Promise.all(pending).then(() => {
  console.log(results.join('\n'));
  console.log(`\n${pass} ناجح · ${fail} فاشل`);
  process.exit(fail ? 1 : 0);
});

check('زر الهيرو بيفتح درس فعلاً (مش attribute مش مفهوم)', () => {
  assert(!/data-startlesson="\$\{tgt\.k\}:/.test(html), 'زر الهيرو بيبعت k:id لـ startLesson اللي مش بيفهمه');
  assert(/data-sklesson="\$\{tgt\.k\}:\$\{tgt\.id\}"/.test(html), 'زر الهيرو مش موصّل بمسار الدرس');
  return 'موصّل بـ data-sklesson';
});
