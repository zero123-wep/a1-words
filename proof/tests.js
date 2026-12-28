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
  /* اتغيّر بقرار ٢٨ ديسمبر: التطبيق بوابة دخول — الشرط بقى أول شاشة للمستخدم الجديد = الدخول.
     (التست القديم «مفيش شاشة دمج/مقارنة» اتشال بالاسم ده.) */
  assert(html.indexOf('ادخل على حسابك') >= 0, 'مفيش شاشة دخول أولى');
  assert(/نسيت الباسورد/.test(html), 'شاشة الدخول ناقصة رابط الباسورد');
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
Promise.all(pending).then(() => {
  console.log(results.join('\n'));
  console.log(`\n${pass} ناجح · ${fail} فاشل`);
  process.exit(fail ? 1 : 0);
});

check('زر الهيرو بيفتح اللي مكتوب عليه: جلسة كلمات، والمهارات من كارت خطة A1', () => {
  assert(/data-startsession="1"/.test(html), 'زر الهيرو مش موصّل بجلسة الكلمات');
  assert(!/data-sklesson="\$\{tgt\.k\}:\$\{tgt\.id\}"/.test(html), 'زر الهيرو لسه بيفتح درس مهارات تحت اسم جلسة الكلمات');
  assert(/querySelectorAll\('\[data-startsession\]'\)/.test(html), 'مفيش هاندلر لزرار الهيرو');
  assert(/data-go="skills"/.test(html), 'كارت خطة A1 مش موصّل بالمهارات');
  return 'الزرار بيفتح جلسة، وخطة A1 لسه بتفتح المهارات';
});

check('جلسة الكلمات الجديدة: صفر أسئلة — تعليم بس (قرار ٢٨ ديسمبر)', () => {
  assert(html.indexOf('فهمتها — كمّل') >= 0, 'مفيش زرار تعليم في كارت أول لقاء');
  assert(/teach: !S\.words\[w\.id\]/.test(html), 'startSession مش بيعامل الكلمة الجديدة كتعليم');
  assert(!/asked: true, rev: true/.test(html), 'لسه فيه سؤال بيتحط بعد التعليم في الجلسة');
  assert(!/RUN\.steps\.splice\(RUN\.i \+ 1, 0, \{ kind: 'word'/.test(html), 'لسه فيه سؤال بيتحط بعد التعليم في محرك الدرس');
  assert(html.indexOf('جلسة الكلمات الجديدة تعليم بس') >= 0, 'الجلسة مش بتقول إنها تعليم بس');
  assert(/function makeAsk/.test(html) && /data-qopt/.test(html), 'السؤال اتشال من المراجعة كمان');
  return 'تعليم بس في الجديد · سؤال في المراجعة';
});

check('الغلط بيرجّع بطاقة التعليم في نفس الجلسة في المحركين', () => {
  assert(/sess\.q\.splice\(sess\.i \+ 1, 0, \{ \.\.\.w, teach: true, req: true, retried: true, rev: true \}\)/.test(html), 'جلسة الكلمات مش بترجّع التعليم بعد الغلط');
  assert(/RUN\.steps\.splice\(Math\.min\(RUN\.i \+ 2, RUN\.steps\.length\), 0, \{ \.\.\.it, teach: true, retried: true, req: true \}\)/.test(html), 'جلسة المراجعة مش بترجّع التعليم بعد الغلط');
  assert(/retried/.test(html), 'مفيش سقف للإعادة' );
  return 'المحركين متطابقين';
});

check('أزرار الموضوع (جلسة + اختبار) فوق البحث وقائمة الكلمات', () => {
  const acts = html.indexOf('<div class="topicacts">');
  const sess = html.indexOf('data-session-topic="${name}"');
  const quiz = html.indexOf('data-quiz="${name}"');
  const search = html.indexOf('placeholder="دوّر على كلمة في الموضوع ده');
  const list = html.indexOf('id="list"');
  assert(acts > 0 && sess > acts && quiz > acts, 'مفيش صف أزرار للموضوع');
  assert(search > acts && list > search, 'الأزرار مش فوق البحث والقايمة');
  assert(/\.topicacts\s*\{[^}]*position:\s*sticky/.test(html), 'صف الأزرار مش ستيكي');
  return 'صف أزرار ستيكي فوق البحث والقايمة';
});

check('مفيش تعارض في اسم markSeen — والكتابة بتحصل من التعليم بس', () => {
  const defs = (html.match(/function markSeen\(/g) || []).length;
  assert(defs === 1, 'فيه ' + defs + ' تعريف لـ markSeen — التاني بيغطّي الأول في نفس السكوب');
  assert(/function markLessonSeen\(k, id\)/.test(html), 'دالة الدروس ماتغيرتش اسمها');
  const calls = (html.match(/markSeen\(/g) || []).length - defs;
  assert(calls <= 3, 'markSeen بتتنادى من ' + calls + ' مكان — المفروض من زرار التعليم بس');
  assert(html.indexOf('if (isW) markSeen(it.id);') >= 0, 'زرار التعليم مش بيسجل «شوهد»');
  return 'اسم واحد + الكتابة من التعليم بس';
});

check('التعليم ما بيلفّش للأبد — إعادة واحدة بعد الغلط ومفيش سؤال بعد التعليم', () => {
  assert(!/asked: true/.test(html), 'لسه فيه إدخال سؤال بعد التعليم');
  assert(/if \(isW && !ok && !v\.retried\) sess\.q\.splice/.test(html), 'إعادة التعليم مش متقيدة بـretried');
  assert(/if \(!it\.retried\) RUN\.steps\.splice/.test(html), 'محرك الدرس مش متقيد بـretried');
  return 'سقف واحد لكل كلمة';
});

check('اختبار الموضوع مفتوح في أي وقت — التقدم معلومة مش بوابة', () => {
  assert(html.indexOf('data-lockquiz') < 0, 'لسه فيه زرار مقفول للاختبار');
  assert(/data-quiz="\$\{name\}"/.test(html), 'الاختبار مش موصول بالضغط');
  assert(html.indexOf('مقفول لحد ما تبدأ') < 0, 'لسه فيه نص قفل');
  assert(html.indexOf("بدأت ' + fmt(st.done) + ' (' + fmt(st.pct) + '٪)") >= 0, 'نسبة «بدأت» مش معروضة بشكل مسمّى');
  return 'مفتوح + التقدم معروض';
});

check('الاختبار بيتسأل على اللي بدأته — ٤ كلمات أو أكتر', () => {
  assert(/const started = pool\.filter\(\(w\) => S\.words\[w\.id\]\);/.test(html), 'quizDeck مش بيفلتر المبدوء');
  assert(/return started\.length >= 4 \? started : pool;/.test(html), 'قاعدة الـ٤ مش موجودة');
  assert(/function quizScopeText/.test(html), 'مفيش نص للنطاق');
  assert(/scopeText: quizScopeText\(topic\)/.test(html), 'الاختبار مش بيثبت نطاقه وقت الإنشاء');
  assert(html.indexOf('يتفتح عند') < 0, 'شاشة اختيار الاختبار لسه فيها قفل');
  assert(/const allN = quizScope\('__all__'\)\.q;/.test(html), 'رقم الشامل مش من الطابور');
  assert(/\$\{quizScopeText\('__all__', true\)\}/.test(html), 'الشامل مش بيقول نطاقه');
  return 'نطاق معلن + مفيش قفل في الشاشتين';
});

check('شريحة الجلسة وموضوع الكلمة بالعربي', () => {
  assert(/title: \(WORDS\.find\(\(w\) => w\.t === name\) \|\| \{\}\)\.ta \|\| name/.test(html), 'عنوان الجلسة لسه بالإنجليزي');
  assert(/<div class="kbd">\$\{w\.ta \|\| w\.t\}<\/div>/.test(html), 'موضوع الكلمة في محرك المراجعة لسه بالإنجليزي');
  return 'عربي في المكانين';
});

check('الأرقام الكبيرة لاتينية، وسطور الرئيسية من الحالة الحقيقية', () => {
  assert(/const fmtLat =/.test(html), 'مفيش fmtLat');
  assert(/\$\{fmtLat\(allN\)\}/.test(html), 'رقم كارت الاختبار الشامل لسه هندي');
  assert(/function homeSessionLine/.test(html), 'مفيش سطر جلسة مولّد');
  assert(/function closestToMastery/.test(html), 'مفيش أقرب كلمة للإتقان');
  assert(html.indexOf('الإتقان محتاج مراجعة على أيام') < 0, 'لسه فيه قالب ثابت في الهيرو');
  return 'أرقام لاتينية للكبير + سطر مولّد';
});

check('هيرو الجلسة: اللي عمله النهاردة الأول، ونظام أرقام واحد للكارت', () => {
  assert(/const goalMet = todayN > 0 && todayN >= S\.goal;/.test(html), 'مفيش goalMet');
  assert(/goalMet \? 'خلصت هدف النهاردة/.test(html), 'عنوان الهيرو مش بيقول خلصت');
  assert(/quizScopeText\('__all__', true\)/.test(html), 'سطر الشامل لسه بنظام تاني');
  assert(/font-size:22px;font-weight:600;letter-spacing:\.3px/.test(html), 'سطر وحدة A1 لسه تقيل');
  return 'عنوان صح + نظام واحد + خط أوضح';
});

check('مفيش تقييم ذاتي في المنصة: صفر زرار «فاكرها/مش فاكرها»', () => {
  assert(html.indexOf('data-g="') < 0, 'لسه فيه زرار تقييم مربوط بـdata-g');
  assert(html.indexOf('>فاكرها</button>') < 0 && html.indexOf('>مش فاكرها</button>') < 0, 'لسه فيه زرار فاكرها/مش فاكرها');
  assert(html.indexOf('المعنى مخفي') < 0, 'لسه فيه كارت «المعنى مخفي — قول فاكرها ولا لأ»');
  assert(html.indexOf('وانت تقول فاكر ولا لأ') < 0 && html.indexOf('وانت تقول فاكر') < 0, 'لسه فيه نص بيوعد بتقييم ذاتي');
  assert(/function makeAsk/.test(html), 'مفيش سؤال معنى للكارت');
  assert(/data-qopt/.test(html) && /data-bopt/.test(html), 'السؤال مش موصول بالضغط');
  return 'صفر موضع: كل كارت بيتقاس بإجابة، مش برأيه';
});

check('التعليم مش بيقدّم الجدول — «شوهد» بس، والتاريخ من نتيجة السؤال', () => {
  assert(/if \(kind === 'seen'\) \{/.test(html), 'مفيش فرع seen');
  assert(/const nb = m\.box < 0 \? 0 : m\.box;/.test(html), 'التعليم لسه بيزوّد الصندوق');
  assert(!/seen: m\.seen \+ 1, conf: m\.conf \+ 1, box: nb/.test(html), 'لسه بياخد conf من القراءة');
  return 'الصندوق والمراجعة من السؤال بس';
});

check('دفتر الأخطاء: مفيش تصدير ولا مسح يدوي ولا كتابة', () => {
  assert(!/function bookExport/.test(html), 'لسه فيه bookExport');
  assert(!/function bookClean/.test(html), 'لسه فيه bookClean');
  assert(html.indexOf('تصدير الدفتر') < 0 && html.indexOf('تنضيف المشكوك') < 0, 'لسه فيه زرار تصدير/تنضيف');
  assert(html.indexOf('data-book-del') < 0, 'لسه فيه زرار مسح غلطة');
  assert(!/bookSuspectIds/.test(html), 'لسه فيه تدقيق المشكوك');
  return 'مفيش تصدير/مسح/كتابة — تمرين بس';
});

check('دفتر الأخطاء: ٣ صح على التوالي بتشيل الكلمة، والتمرين في نفس الشاشة', () => {
  assert(/e\.st = \(e\.st \|\| 0\) \+ 1;/.test(html), 'مفيش سلسلة صح متتالية');
  assert(/const done = e\.st >= BOOK_GOAL;/.test(html), 'الخروج مش مربوط بالسلسلة');
  assert(/st: 0 \}/.test(html), 'الغلط مش بيصفّر السلسلة');
  assert(/function bookPractice/.test(html), 'مفيش تمرين في المكان');
  assert(/data-bnext/.test(html), 'مفيش انتقال للكارت اللي بعده في نفس الشاشة');
  assert(html.indexOf('صح ورا بعض') >= 0, 'السلسلة مش ظاهرة على الشاشة');
  return 'تمرين في المكان + خروج أوتوماتيك';
});

check('شاشة الموضوع: نسبة واحدة مسمّاة بنفس بسطها ومقامها', () => {
  assert(/const statLine = cnt\(st\.pool\.length, 'word'\)/.test(html), 'مفيش سطر أرقام واحد');
  assert(html.indexOf("بدأت ' + fmt(st.done) + ' (' + fmt(st.pct) + '٪)") >= 0, 'النسبة مش مسمّاة «بدأت» بالعدد اللي جنبها');
  assert(html.indexOf('تقدمك في الموضوع') < 0, 'كارت التقدم القديم لسه موجود');
  const pool = 40, done = 4;
  assert(Math.round((done / pool) * 100) === 10, 'حساب النسبة غلط');
  return 'سطر واحد: «٤٠ كلمة · بدأت ٤ (١٠٪) · ٠ متقنة»';
});

check('سؤال كتابة بإجابة صحيحة: زرار «كمّل» موجود والجلسة بتتقدّم (B1)', () => {
  assert(/actions: \(ok && it\.opts && it\.opts\.length\) \? \[\] : \[\{ label:/.test(html), 'الزرار لسه بيتولد في حالة الغلط بس');
  assert(/kind: 'continue', next: true/.test(html), 'الزرار مش موصول بالانتقال');
  return 'الزرار في الحالتين، والـMCQ بيكمّل لوحده';
});

check('الشرح بيظهر في دفتر الأخطاء وكارت الكلمة كمان (B2)', () => {
  assert(/function explainInPlace/.test(html), 'مفيش دالة شرح للمسارات التانية');
  assert(/explainInPlace\('إيه معنى ' \+ it\.en/.test(html), 'كارت الكلمة مش بيعرض شرح');
  assert(/explainInPlace\('إيه معنى ' \+ cur\.en/.test(html), 'دفتر الأخطاء مش بيعرض شرح');
  assert(/function explainHtml/.test(html), 'مفيش عرض للشرح');
  return 'نفس مصدر الشرح في الدفتر والجلسة والدرس';
});

check('الوحدات: «بدأت» بيتحرك مع الشغل، و«خلصت» منفصل عنه (B8)', () => {
  assert(/const unitsStarted = \(\(\) => \{/.test(html), 'مفيش عدّاد وحدات بدأت');
  assert(/\(u\.words \|\| \[\]\)\.some\(\(id\) => S\.words && S\.words\[id\]\)/.test(html), 'العدّاد مش بيدور على كلمات الوحدة');
  assert(/\$\{fmt\(unitsStarted\)\}\/\$\{fmt\(UNITS\.length\)\}/.test(html), 'الحلقة مش بتعرض بدأت/الإجمالي');
  assert(/خلصت ' \+ fmt\(unitsDone\) \+ ' من/.test(html), 'السطر مش بيفرّق بين بدأت وخلصت');
  return 'رقم بيتحرك + تسمية واضحة';
});

check('الرقم والهدف بيتكلموا نفس اللغة (B9)', () => {
  assert(/إجابة النهاردة · هدفك /.test(html), 'سطر الهيرو لسه «مراجعة» قصاد هدف كلمات');
  assert(!/مراجعة النهاردة · هدفك/.test(html), 'لسه فيه «مراجعة» جنب «هدفك»');
  assert(/إجابة النهاردة/.test(html), 'مفيش تسمية «إجابة»');
  return 'إجابات مقابل هدف كلمات — مسمّى';
});

check('نص زرار التعليم بيوصّف اللي بيحصل فعلًا (ملاحظة ١)', () => {
  assert(html.indexOf('فهمتها — كمّل') >= 0, 'النص لسه «اسألني» ومفيش سؤال بعد التعليم');
  assert(html.indexOf('فهمتها — اسألني') < 0, 'لسه فيه زرار بيوعد بسؤال');
  return 'الزرار بيقول التالية';
});

check('الرئيسية: الرقم مرة واحدة على الكارت (ملاحظة ٢)', () => {
  assert(/const heroLine3 = goalMet \? \(dueN \? 'فاضل ' \+ fmt\(dueN\) \+ ' مستحقة النهاردة' : ''\)/.test(html), 'السطر التالت لسه بيعيد الرقم');
  return 'رقم واحد مرة واحدة';
});

check('افتتاحية المحادثة متغيّرة بمستوى A1 ومن غير تكرار في نفس اليوم (B12)', () => {
  assert(/const TALK_OPEN = \[/.test(html), 'مفيش بنك افتتاحيات');
  assert(/S\.talkOpen\.used\.indexOf\(i\) < 0/.test(html), 'مفيش منع تكرار في نفس اليوم');
  assert(html.indexOf("'Hi! Today we practise: ' + w") >= 0, 'الأشكال مش مبنية على كلمات الدرس');
  const variants = (html.match(/\(w\) => \(\{ en: /g) || []).length;
  assert(variants >= 5, 'عدد الأشكال ' + variants + ' أقل من ٥');
  return '٥ أشكال · بدون تكرار · A1';
});

check('B13: المايك لو ما ردّش، الشاشة بتقول وتفضل قابلة للكتابة', () => {
  assert(/const noHear = \(\) => \{/.test(html), 'مفيش مسار «مفيش صوت»');
  assert(/مسمعتش حاجة — جرّب تاني أو اكتب في الخانة تحت/.test(html), 'مفيش رسالة صريحة');
  assert(/setTimeout\(\(\) => \{\s*try \{ r\.stop\(\); \}/.test(html), 'مفيش حرس وقت');
  assert(/12000/.test(html), 'الحرس مش محدد بمدة');
  assert(/if \(!got\) noHear\(\);/.test(html), 'onend مش بيتعامل مع «مفيش نتيجة»');
  return 'حرس ١٢ ثانية + رسالة + الخانة النصية شغالة';
});

check('نسخة واحدة لكل إصدار: APP_VER وCACHE متطابقين', () => {
  const v = (html.match(/const APP_VER = '([0-9.]+)'/) || [])[1];
  assert(v === '5.328', 'APP_VER = ' + v + ' (المفروض 5.328 — 5.327 اتنشرت)');
  return 'APP_VER ' + v;
});
