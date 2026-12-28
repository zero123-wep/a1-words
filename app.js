/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
/* قاعدة الأرقام: الجُمل العربية بأرقام عربي-هندي، لكن الصفر يتكتب لاتيني '0'
   لأن «٠» في خط Cairo بيترسم نقطة صغيرة وتقرأ كعطل مش كرقم (قرار المستخدم ٢٨/١٢).
   متغيّرهاش لـ«٠» من غير موافقته. */
/* قاعدة المستخدم: الصفر لاتيني في أي رقم — «٠» في خط Cairo بتتقري شرطة.
   فـ109 تطلع «١0٩» مش «١٠٩». */
/* التنسيق الوحيد للأرقام في الواجهة: عربي-هندي بالكامل، والصفر «٠» زي باقي الأرقام */
/* نظام واحد: كل الأرقام لاتينية (قرار المفكر ٢٨ ديسمبر) — fmtLat بقت اسمها القديم بس */
const fmt = (n) => { const v = Number(n) || 0; return v.toLocaleString('en-US'); };
/* أرقام لاتينية للأرقام الكبيرة على الشاشة — ٥ و٠ الهنديين بيتلخبطوا في خط Cairo */
const fmtLat = fmt;   /* اسم قديم — نفس الدالة، مفيش نظامين */
/* أي نسبة في الواجهة: رقم، أو «—» لو القيمة مش معروفة — عمرها ما تطلع فاضية قبل علامة النسبة */
const pctv = (n) => (n == null || n === '' || !isFinite(Number(n))) ? '—' : fmt(Math.round(Number(n)));
/* ===== B3: أي رقم جوه نص إنجليزي LTR بيبقى لاتيني =====
   المستخدم شاف رقم هندي جوه جملة إنجليزية عن شهر يوليو وقروا الـ٥ صفر. القاعدة: الرقم في سياق
   إنجليزي لاتيني بيتكتب لاتيني، والرقم في سياق عربي بيفضل عربي-هندي. الدالة دي هي المرجع
   الوحيد للقاعدة، والمسحة تحت بتطبّقها على كل شاشة قبل ما تتعرض. */
const AR_DIGIT = /[\u0660-\u0669]/;
/* حروف عربي — من غير نطاق الأرقام ٠-٩ (U+0660–U+0669) */
const AR_LETTER = /[\u0600-\u065F\u066A-\u06FF]/;
const LAT_LETTER = /[A-Za-z]/;
const latDigits = (x) => String(x).replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660));
function ltrDigits(x, force) {
  const str = String(x == null ? '' : x);
  if (!AR_DIGIT.test(str)) return str;
  const latin = LAT_LETTER.test(str), arabic = AR_LETTER.test(str);
  if ((latin && !arabic) || (force && !arabic)) return latDigits(str);
  if (!latin) return str;
  /* نص مختلط: الرقم بيتحوّل بس لو هو جوه توكن فيه حروف لاتينية (زي «7:30» في جملة عربية) */
  return str.replace(/[^\s\u0600-\u06FF]+/g, (tok) => (LAT_LETTER.test(tok) ? latDigits(tok) : tok));
}
/* المسحة الكاملة: كل عقدة نص فيها رقم هندي، والقاعدة تحكم إذا كانت جوه سياق إنجليزي */
function fixLtrDigits(root) {
  try {
    if (!root || typeof document === 'undefined') return 0;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let t, n = 0;
    while ((t = w.nextNode())) {
      const v = t.nodeValue;
      if (!v || !AR_DIGIT.test(v)) continue;
      const pe = t.parentElement;
      let ltr = false;
      try {
        ltr = !!(pe && pe.closest && pe.closest('[dir="ltr"],.en,.enw,.prw'));
      } catch (e) { ltr = false; }
      const out = ltrDigits(v, ltr);
      if (out !== v) { t.nodeValue = out; n++; }
    }
    return n;
  } catch (e) { return 0; }
}

/* ===== إصلاح الخط نفسه: الأرقام الهندية على الخط الصغير =====
   شكوى المفكر: «أي رقم فيه ٥ على خط صغير هيتقرا ٠، زي ٥٠٪ أو ٢٥ كلمة». الحل هنا مرة واحدة
   على مستوى الخط مش شاشة شاشة: كل رقم هندي بيتلف في span.adg، والقاعدة في CSS بتدي
   مسافة بين الأرقام وأرضية حجم (font-size:max(1em,12px)) — فالـ٥ مش بتتحول لنقطة. */
/* ===== أرضية خط النص العربي: ١٢٫٥px في مكان واحد =====
   المراجع أثبت إن ٣ عيوب النهاردة (٤٥→٤٠ · ٣٣→٣ · «أسئال» بدل «أسئلة») كلهم من مقاس ١١–١١٫٥px،
   مش من الأرقام ولا من الإملاء. القاعدة هنا مرة واحدة: أي عنصر نصه عربي وماينزلش تحت ١٢٫٥px. */

/* ===== قرار المفكر (٢٨ ديسمبر): كل أرقام الواجهة لاتينية =====
   العلة في الخط نفسه (٥ و٠ بيتقروا نقطة، ٣٣ بتتقري ٣) مش في المقاس، فالحل نظام واحد لاتيني
   في كل واجهة. الأرقام العربية الهندية في النصوص بتتحوّل هنا مرة واحدة بعد كل رسم. */
const AR_NUM_RUN = /[\u0660-\u0669\u06F0-\u06F9]+/g;
const AR_NUM_ANY = /[\u0660-\u0669\u06F0-\u06F9]/;   /* بلا g: .test() على regex بـg بيحرّك lastIndex ويخطّي عُقد */
function toLatDigits(str) {
  return String(str || '')
    .replace(AR_NUM_RUN, (d) => d.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
      .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0)))
    /* الفواصل والنسبة العربية بتفضل عربية بعد تحويل الأرقام → «75٪» و«1٬184» مختلط */
    .replace(/\u066C/g, ',').replace(/\u066B/g, '.').replace(/\u066A/g, '%');
}
/* المسحة النصية بتوصل عقد النص بس — placeholder وaria-label وtitle خصائص، فلازم مسحة تانية. */
const AR_ATTRS = ['placeholder', 'aria-label', 'title'];
function attrsLatin(root) {
  try {
    if (!root || !root.querySelectorAll) return 0;
    const els = root.querySelectorAll('[placeholder],[aria-label],[title]');
    let n = 0;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      for (let j = 0; j < AR_ATTRS.length; j++) {
        const v = el.getAttribute(AR_ATTRS[j]);
        if (!v || !AR_NUM_ANY.test(v)) continue;
        const out = toLatDigits(v);
        if (out !== v) { el.setAttribute(AR_ATTRS[j], out); n++; }
      }
    }
    return n;
  } catch (e) { return 0; }
}
function zeroSlots(root) {
  try {
    if (!root || !root.querySelectorAll) return 0;
    const els = root.querySelectorAll('*');
    let n = 0;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (el.children && el.children.length) continue;
      const t = (el.textContent || '').trim();
      if (t === '0' || t === '\u0660') { el.textContent = '\u2014'; n++; }   /* «—» في الخانة الرقمية */
    }
    return n;
  } catch (e) { return 0; }
}
function allDigitsLatin(root) {
  try {
    if (!root || !root.ownerDocument || !root.ownerDocument.createTreeWalker) return 0;
    const doc = root.ownerDocument;
    const w = doc.createTreeWalker(root, 4 /* SHOW_TEXT */, null);
    const hits = [];
    let t;
    while ((t = w.nextNode())) { if (t.nodeValue && AR_NUM_ANY.test(t.nodeValue)) hits.push(t); }
    let n = 0;
    hits.forEach((node) => {
      const v = node.nodeValue;
      const out = toLatDigits(v);
      if (out !== v) { node.nodeValue = out; n++; }
    });
    return n;
  } catch (e) { return 0; }
}

/* ===== (ملغي) نظام أرقام واحد: العربي هندي، واللاتيني للإنجليزي بس =====
   عيب على اللايف: «متقنة 0 · بتراجع 40 · لسه ١٬١٤٤» و«بدقة ٩٠٪ في 20 تدريب» — نظامين في جملة واحدة.
   القاعدة هنا مرة واحدة: أي عنصر نصه عربي و فيه رقم لاتيني، الرقم بيتحوّل هندي.
   الإنجليزي (‎.en و[dir=ltr]‎) بيتساب لاتيني زي ما هو. */
/* رقم لاتيني مش جزء من توكن إنجليزي (A1 · A1.2 · MP3) — دي تتساب لاتيني */
/* رقم لاتيني مش جزء من توكن إنجليزي (A1 · A1.2 · MP3) ولا إصدار (5.329) — دي تتساب لاتيني */
function latToArDigits(str) {
  /* مسحة واحدة: التوكن الإنجليزي والإصدار بيتسابوا زي ما هما، وأي رقم لوحده بيتحوّل هندي */
  return String(str || '').replace(/[A-Za-z][A-Za-z0-9]*(?:[.\-][0-9A-Za-z]+)*|[0-9]+(?:\.[0-9]+)+|[0-9]+/g, (m) =>
    (/^[0-9]+$/.test(m) ? m.replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[+c]) : m));
}


/* ================= لوحة تغذية راجعة موحّدة ================= */
/* fbPanel({tone:'ok'|'warn'|'neutral', title, lines:[string | {text, kind:'mine'|'right'|'rule'|'model'}], tip, actions:[{label, kind:'continue'|'replay'|'close'}]}) */
function fbPanel(o) {
  o = o || {};
  const tone = (o.tone === 'ok' || o.tone === 'warn') ? o.tone : 'neutral';
  const acts = (o.actions || []).filter((a) => a && a.label);
  const ic = tone === 'ok' ? 'check' : tone === 'warn' ? 'bolt' : 'brain';
  const lines = (o.lines || []).map((l) => {
    if (l == null) return '';
    const text = typeof l === 'string' ? l : (l.text || '');
    if (!String(text).trim()) return '';
    const kind = typeof l === 'string' ? '' : (l.kind || '');
    const cls = kind ? ' fbp-line-' + kind : '';
    const raw = kind === 'model' ? text : bdi(text);
    return '<span class="fbp-line' + cls + '">' + raw + '</span>';
  }).join('');
  return '<div class="fbp fbp-' + tone + '" role="status" aria-live="polite">' +
    '<div class="fbp-body">' +
    '<div class="fbp-head"><span class="fbp-ico">' + ico(ic, 16) + '</span><b class="fbp-title">' + bdi(o.title || '') + '</b></div>' +
    (lines ? '<div class="fbp-lines">' + lines + '</div>' : '') +
    (o.tip ? '<p class="fbp-tip">' + bdi(o.tip) + '</p>' : '') +
    '</div>' +
    (acts.length ? '<div class="fbp-acts">' + acts.map((a) => '<button class="btn ' + (a.kind === 'continue' ? 'primary' : 'ghost') + ' fbp-act fbp-act-' + (a.kind || 'close') + '" data-fbact="' + (a.kind || 'close') + '"' + (a.next ? ' data-next' : '') + '>' + bdi(a.label) + '</button>').join('') + '</div>' : '') +
  '</div>';
}
function cnt(n, kind) {
  const N = Math.abs(Math.round(+n || 0));
  const F = {
    word: ['كلمة واحدة', 'كلمتين', 'كلمات', 'كلمة'],
    lesson: ['درس واحد', 'درسين', 'دروس', 'درس'],
    q: ['سؤال واحد', 'سؤالين', 'أسئلة', 'سؤال'],
    day: ['يوم واحد', 'يومين', 'أيام', 'يوم'],
    min: ['دقيقة واحدة', 'دقيقتين', 'دقايق', 'دقيقة'],
    note: ['ملاحظة واحدة', 'ملاحظتين', 'ملاحظات', 'ملاحظة'],
    topic: ['موضوع واحد', 'موضوعين', 'مواضيع', 'موضوع'],
    unit: ['وحدة واحدة', 'وحدتين', 'وحدات', 'وحدة'],
    mistake: ['غلطة واحدة', 'غلطتين', 'غلطات', 'غلطة']
  }[kind];
  if (!F) return fmt(n);
  if (N === 0) return fmt(0) + ' ' + F[3];   /* b32: الصفر زي باقي الأرقام — مفيش صفر هندي */
  if (N === 1) return F[0];
  if (N === 2) return F[1];
  if (N <= 10) return fmt(N) + ' ' + F[2];
  return fmt(N) + ' ' + F[3];
}
const arDigits = (t) => String(t == null ? '' : t).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
try { if (typeof UNITS !== 'undefined') UNITS.forEach((u) => { if (u && typeof u.title === 'string') u.title = arDigits(u.title).replace(/ \+ /g, ' و'); }); } catch (e) {}
/* stable word ids: keep whatever the data ships, otherwise derive from the pair */
WORDS.forEach((w, i) => { if (w.id === undefined || w.id === null) w.id = w.t + '|' + w.en; });
const dayDiff = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));


/* ---------- sound + haptics ---------- */
let AC = null;
function tone(freq, dur, type = 'sine', gain = .045) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    o.connect(g); g.connect(AC.destination);
    g.gain.setValueAtTime(0, AC.currentTime);
    g.gain.linearRampToValueAtTime(gain, AC.currentTime + .012);
    g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + dur);
    o.start(); o.stop(AC.currentTime + dur);
  } catch (e) {}
}
function sfx(kind) {
  if (kind === 'ok') { tone(680, .11); setTimeout(() => tone(920, .13), 85); }
  else if (kind === 'no') { tone(190, .2, 'sawtooth', .035); }
  else if (kind === 'level') { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .2), i * 95)); }
  else if (kind === 'tap') { tone(420, .06, 'triangle', .025); }
}
function haptic(ms = 12) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

/* ---------- storage ---------- */
const KEY = 'a1_words_v1';
const DEFAULT = () => ({
  xp: 0, streak: 0, lastDay: null, days: {}, goal: 20, sound: true, theme: 'light', plan: { days: 60, min: 20 },
  words: {}, seen: {}, mistakes: {}, created: todayKey(),
});
/* إصدار شكل البيانات: كل تغيير في الشكل لازم يزوّد الرقم وياخد خطوة في migrate */
const S_VER = 2;
function migrate(st) {
  const o = st && typeof st === 'object' ? st : {};
  const from = Number(o.v || 1);
  /* v1 → v2: الحقول اللي اتضافت بعد أول إصدار (مواقف الكلام + الترجمة المخزّنة) */
  if (from < 2) {
    o.talkGen = (o.talkGen && typeof o.talkGen === 'object') ? o.talkGen : {};
    o.talkTr = (o.talkTr && typeof o.talkTr === 'object') ? o.talkTr : {};
    o.talkUsed = (o.talkUsed && typeof o.talkUsed === 'object') ? o.talkUsed : {};
    if (!o.talkDay || typeof o.talkDay !== 'object') o.talkDay = null;
    o.v = 2;
  }
  o.v = S_VER;
  return o;
}
/* ⚠️ S ميتقراش هنا: `Store` لسه مش متعرّف (const في TDZ)، فـload() كانت بترمي
   ReferenceError ويتخان وياخد DEFAULT — يعني التقدّم المحلي كان بيتقرا فاضي كل إقلاع
   وبيرجع من IndexedDB بس. التحميل بقى بعد تعريف Store تحت. */
let S = DEFAULT();
/* بيتفعّل بعد التحميل والاسترجاع — قبله ممنوع أي كتابة على تقدّم المستخدم */
let BOOTED = false;
/* ---------- مراقبة محلية: آخر الأخطاء وزمن الفتح (مفيش خدمة خارجية ومفيش بيانات بتطلع) ---------- */
function noteErr(kind, msg, where) {
  try {
    if (typeof S === 'undefined' || !S) return;
    S.errs = Array.isArray(S.errs) ? S.errs : [];
    const m = String(msg == null ? '' : msg).slice(0, 220);
    const last = S.errs[S.errs.length - 1];
    if (last && last.m === m && Date.now() - last.t < 5000) return; // نفس الخطأ في حلقة → مرة واحدة
    S.errs.push({ t: Date.now(), v: (typeof APP_VER !== 'undefined' ? APP_VER : ''), k: kind, m: m, w: String(where || '').slice(0, 120) });
    if (S.errs.length > 10) S.errs = S.errs.slice(-10);
    save();
    /* نفس الخطأ بيتبعت للسيرفر كمان (مرة واحدة كل ٥ ثواني) — عشان يتشاف من أي جهاز */
    try { if (typeof cloudTelemetry === 'function') cloudTelemetry('error', { msg: m, where_: String(where || '').slice(0, 160) }); } catch (e) {}
  } catch (e) {}
}
const THEME_COLOR = { light: '#F5F7FC', white: '#FFFFFF', dark: '#080B18' };
function applyTheme() {
  const t = THEME_COLOR[S.theme] ? S.theme : 'light';
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', THEME_COLOR[t]);
}
/* ================= طبقة التخزين الوحيدة ================= */
/* كل قراءة/كتابة للتقدم تعدّي من هنا. دلوقتي localStorage، وبعد كده IndexedDB أو السحابة
   بنفس الواجهة من غير ما الشاشات تتغير. */
/* كاش الذكاء الاصطناعي ليه سقف — من غير سقف بيملأ localStorage (٥ ميجا) وكل حفظ بعده بيفشل */
const AI_CACHE_MAX = 200;
const AI_CACHE_PREFIXES = ['a1ask:', 'a1bx:', 'a1ex:'];
function aiCacheSet(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch (e) {
    /* المساحة مليانة: امسح أقدم نص من كاش الذكاء الاصطناعي وحاول تاني */
    aiCacheTrim(true);
    try { localStorage.setItem(key, val); } catch (e2) { return false; }
  }
  aiCacheTrim(false);
  return true;
}
function aiCacheTrim(force) {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && AI_CACHE_PREFIXES.some((p) => k.indexOf(p) === 0)) keys.push(k);
    }
    if (!force && keys.length <= AI_CACHE_MAX) return keys.length;
    /* مفيش وقت لكل مفتاح: بنمسح الأقدم على دفعات */
    const extra = force ? Math.max(1, Math.ceil(keys.length / 4)) : (keys.length - AI_CACHE_MAX);
    for (let i = 0; i < extra && i < keys.length; i++) { try { localStorage.removeItem(keys[i]); } catch (e) {} }
    return keys.length - Math.min(extra, keys.length);
  } catch (e) { return 0; }
}
const Store = {
  adapter: 'local',
  read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  },
  write(raw, force) {
    if (!BOOTED && !force) { try { console.warn('blocked write before boot'); } catch (e) {} return false; }
    try { localStorage.setItem(KEY, raw); } catch (e) { return false; }
    /* كل كتابة بتتمرّر على IDB كمان — مفيش مسار بيكتب في localStorage لوحده */
    this.mirror(raw);
    return true;
  },
  clear() {
    try { localStorage.removeItem(KEY); return true; } catch (e) { return false; }
  },
  load() {
    const raw = this.read();
    if (!raw) return DEFAULT();
    const st = { ...DEFAULT(), ...JSON.parse(raw) };
    /* v1.x wrote progress under a single "undefined" key before ids were kept; drop that junk once */
    if (st.words && Object.prototype.hasOwnProperty.call(st.words, 'undefined')) {
      delete st.words['undefined'];
      this.write(JSON.stringify(st));
    }
    return st;
  },
  save(state) { return this.write(JSON.stringify(state)); },

  /* ---------- نسخة IndexedDB (كتابة موازية للقرص) ----------
     localStorage هي المسار السريع المتزامن، وIndexedDB نسخة متينة:
     لو المتصفح مسح localStorage، بنرجّع من IDB عند الإقلاع. */
  idb: null,
  idbOpen() {
    if (this.idb) return Promise.resolve(this.idb);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open('kalimati-a1', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('state')) db.createObjectStore('state');
          if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'id' });
        };
        req.onsuccess = () => { this.idb = req.result; resolve(this.idb); };
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  },
  idbPut(store, value, key) {
    return this.idbOpen().then((db) => new Promise((resolve) => {
      if (!db) return resolve(false);
      try {
        const tx = db.transaction(store, 'readwrite');
        const os = tx.objectStore(store);
        if (key === undefined) os.put(value); else os.put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    }));
  },
  idbGet(store, key) {
    return this.idbOpen().then((db) => new Promise((resolve) => {
      if (!db) return resolve(null);
      try {
        const tx = db.transaction(store, 'readonly');
        const r = tx.objectStore(store).get(key);
        r.onsuccess = () => resolve(r.result == null ? null : r.result);
        r.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    }));
  },
  /* بنكتب في IDB بعد localStorage — بترتيب مضمون: آخر كتابة هي اللي بتفوز */
  _mq: null,
  _ready: false,
  mirror(raw, key) {
    /* قبل ما نعرف نسخة IDB، ممنوع نكتب فوقها — الحفظ في localStorage شغال عادي */
    const k = key || 'current';
    if (!this._ready) return this._mq || Promise.resolve(false);
    try {
      this._mq = (this._mq || Promise.resolve())
        .then(() => this.idbPut('state', raw, k))
        .catch(() => false);
      return this._mq;
    } catch (e) { return Promise.resolve(false); }
  },
  /* مفتاح مستقل (جلسة/تشغيل): localStorage أولًا، وIDB مرآة، ورجوع من IDB لو المحلي ضاع */
  kvSave(key, raw) {
    try { localStorage.setItem(key, raw); } catch (e) { return false; }
    this.mirror(raw, key);
    return true;
  },
  kvLoad(key) {
    try { const raw = localStorage.getItem(key); if (raw) return raw; } catch (e) {}
    return null;
  },
  kvRestore(key) {
    return this.idbGet('state', key).then((raw) => {
      if (!raw) return false;
      try { localStorage.setItem(key, raw); return true; } catch (e) { return false; }
    }).catch(() => false);
  },
  /* نضمن إن آخر كتابة وصلت قبل ما الصفحة تتقفل */
  flush() {
    try { if (typeof S !== 'undefined') this.write(JSON.stringify(S)); } catch (e) {}
    /* المربوط بـpagehide/visibilitychange: لازم يشمل الجلسة والتشغيل كمان،
       وإلا خطوة في أول ٢٦٠ م.ث من المؤقت بتضيع */
    try { if (typeof saveRun === 'function') saveRun(); } catch (e) {}
    try { if (typeof saveSess === 'function') saveSess(); } catch (e) {}
    return this._mq || Promise.resolve(true);
  },
  /* عند الإقلاع: لو localStorage فاضي، نرجّع من IDB */
  hydrate() {
    /* بنقارن النسختين: ممنوع نسخة فاضية (أو حالة افتراضية اتكتبت في أول تحميل)
       تغلب نسخة IDB اللي فيها كلمات أكتر. */
    return this.idbGet('state', 'current').then((raw) => {
      this._ready = true;
      if (!raw) return false;
      /* كتابة مباشرة: الـguard بتاع BOOTED بيمنع Store.write قبل الإقلاع،
         فكان hydrate بترجّع true والنسخة ما اتكتبتش أصلًا. */
      const restore = (data) => {
        try { localStorage.setItem(KEY, data); } catch (e) { return false; }
        try { this.mirror(data); } catch (e) {}
        return true;
      };
      const cur = this.read();
      /* قاعدة: حِمل موجود وسليم ميتكتبش فوقه من النسخة الاحتياطية.
         الرجوع من IDB مسموح بس لما localStorage فاضي أو مش JSON صالح. */
      if (!cur) { return restore(raw); }
      let a = null, b = null;
      try { a = JSON.parse(cur); } catch (e) { a = null; }
      try { b = JSON.parse(raw); } catch (e) { b = null; }
      if (!a || typeof a !== 'object') { return restore(raw); }   /* محلي تالف → IDB */
      if (!b || typeof b !== 'object') return false;
      /* الأحدث بوقت الحفظ، مش بالطول ولا بعدد الكلمات */
      const ta = Number(a.savedAt || 0), tb = Number(b.savedAt || 0);
      if (tb > ta) { return restore(raw); }
      return false;
    }).catch(() => { this._ready = true; return false; });
  }
};
let SAVE_FAILED = false;
let PENDING_SAVE = false;
/* نقطة واحدة للإقلاع: أول ما الكتابة تتفتح، أي حفظ كان مستني بيتنفّذ */
function markBooted() {
  BOOTED = true;
  try { bookMigrate(); } catch (e) { failNote('ترحيل الدفتر', e); }
  if (PENDING_SAVE) { PENDING_SAVE = false; try { save(); } catch (e) {} }
}
function save() {
  /* قبل الإقلاع: ممنوع نكتب فوق تقدّم المستخدم، بس ممنوع كمان نضيّع الكتابة —
     بنسجّلها وننفّذها أول ما الإقلاع يخلص. */
  if (!BOOTED) { PENDING_SAVE = true; return false; }
  let ok = true;
  try { S.savedAt = Date.now(); Store.save(S); } catch (e) { ok = false; }
  if (!ok && !SAVE_FAILED) {
    SAVE_FAILED = true;
    try { toast('مش قادر أحفظ دلوقتي — التقدّم لسه في الشاشة، جرّب تفتح التطبيق تاني أو فضّي مساحة.'); } catch (e) { saveFailBar(e); }
  }
  if (ok) SAVE_FAILED = false;
  try { saveSess(); } catch (e) { saveFailBar(e); }
  try { if (typeof CloudSync !== 'undefined') CloudSync.markDirty(); } catch (e) { saveFailBar(e); }
  return ok;
}
let LOAD_FAILED = false;
function load() {
  try { return Store.load(); } catch (e) { LOAD_FAILED = true; return DEFAULT(); }
}
/* التحميل الحقيقي — بعد ما Store اتعرّف */
S = migrate(load());
if (LOAD_FAILED) setTimeout(() => { try { toast('مش قادر أقرا تقدّمك من الجهاز — متكملش قبل ما نحل ده.'); } catch (e) {} }, 1200);


/* ---------- تصدير واستيراد التقدم (ملف حقيقي، مش مخزن في المتصفح) ---------- */
const EXPORT_FORMAT = 'kalimati-a1/progress';
const EXPORT_VERSION = 1;
function progressSnapshot() {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    appVersion: (typeof APP_VER !== 'undefined' ? APP_VER : ''),
    exportedAt: new Date().toISOString(),
    state: S,
    session: (() => { try { const raw = localStorage.getItem('a1_sess_v1'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } })(),
    run: (() => { try { const raw = localStorage.getItem('a1_run_v2'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } })()
  };
}
function exportProgress() {
  try {
    const snap = progressSnapshot();
    const text = JSON.stringify(snap, null, 2);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kalimati-a1-progress-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} a.remove(); }, 1500);
    toast('التقدم اتصدّر في ملف');
    return snap;
  } catch (e) { toast('التصدير مش ناجح'); return null; }
}
/* ملخص الاستيراد قبل أي استبدال — أرقام من الملف نفسه */
function importSummary(snap) {
  const st = snap && snap.state ? snap.state : null;
  if (!st) return null;
  const wordsN = st.words ? Object.keys(st.words).length : 0;
  const misN = st.mistakes ? Object.keys(st.mistakes).length : 0;
  const daysN = st.days ? Object.keys(st.days).length : 0;
  const skN = st.sk ? Object.keys(st.sk).length : 0;
  return {
    words: wordsN, mistakes: misN, days: daysN, skills: skN,
    xp: Number(st.xp || 0), goal: Number(st.goal || 0),
    exportedAt: snap.exportedAt || '', appVersion: snap.appVersion || '',
    valid: (snap.format === EXPORT_FORMAT)
  };
}
/* استيراد: بيقرا الملف، يعرض الملخص، ويسأل قبل ما يلمس أي حاجة */
let IMP = null;
function importPick(file) {
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    let snap = null;
    try { snap = JSON.parse(String(fr.result)); } catch (e) { toast('الملف مش JSON صالح'); return; }
    const sum = importSummary(snap);
    if (!sum) { toast('الملف مش فيه تقدم'); return; }
    IMP = { snap: snap, sum: sum };
    render();
  };
  fr.onerror = () => toast('مش قادر أقرا الملف');
  fr.readAsText(file);
}
function importApply() {
  if (!IMP || !IMP.snap || !IMP.snap.state) { toast('مفيش ملف مستورد'); return; }
  const before = { words: Object.keys(S.words || {}).length, xp: S.xp || 0 };
  Store.save({ ...DEFAULT(), ...IMP.snap.state });
  S = load();
  IMP = null;
  save();
  render();
  toast('اتستورد: ' + cnt(Object.keys(S.words || {}).length, 'word') + ' (كان ' + fmt(before.words) + ')');
}
function importCancel() { IMP = null; render(); }

/* عزل الكلمات الإنجليزية جوّه الجملة العربية — عشان الحروف اللاتينية ما تتقلبش */
/* escape للنص اللي بيتحط في HTML: بيمنع الحقن وبيسيب & تظهر صح */
/* عزل اتجاهي: النص المختلط عربي+لاتيني بيتقسم لأجزاء معزولة — العنوان مايتقلبش */
function bidiMix(t) {
  const s = String(t == null ? '' : t);
  const out = [];
  const re = /([\u0600-\u06FF][\u0600-\u06FF\s،؛؟«»]*)|([^\u0600-\u06FF]+)/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    if (m[1]) out.push('<bdi dir="rtl">' + escH(m[1]) + '</bdi>');
    else if (m[2]) out.push(/[A-Za-z0-9]/.test(m[2]) ? '<bdi dir="ltr">' + escH(m[2]) + '</bdi>' : escH(m[2]));
  }
  return out.join('');
}
function escH(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
/* نص عربي جواه كلمات إنجليزي: اتجاه صريح + عزل الكلمة. ممنوع dir="auto" على نص إحنا عارفينه عربي */
function arText(t) {
  const s = String(t == null ? '' : t);
  if (!/[\u0600-\u06FF]/.test(s)) return `<span dir="ltr" style="display:inline-block">${s}</span>`;
  return `<span dir="rtl">${bdi(s)}</span>`;
}

/* ===== نص عربي فيه إنجليزي: قاعدة واحدة لكل الكود =====
   - الكلمة/الجملة الإنجليزية بتتعزل <bdi dir="ltr"> والنص العربي بره dir="rtl"
   - ممنوع «» حوالين إنجليزي
   - أي جملة إنجليزية في آخر سطر عربي بتطلع سطر لوحدها LTR محاذاة يمين
*/
function arEn(s) {
  const raw = String(s == null ? '' : s);
  const parts = raw.split(/([A-Za-z][A-Za-z0-9'’.,!?;:\/\- ]*[A-Za-z0-9.!?]|[A-Za-z])/g);
  return parts.map((p2, i) => {
    if (!p2) return '';
    if (i % 2 === 1) return '<bdi dir="ltr">' + escH(p2.replace(/^[\s]+|[\s]+$/g, '') ? p2 : p2) + '</bdi>';
    return escH(p2);
  }).join('').replace(/«\s*(<bdi dir="ltr">[\s\S]*?<\/bdi>)\s*»/g, '$1').replace(/«\s*»/g, '');
}
function arEnBlock(s) {
  const raw = String(s == null ? '' : s).trim();
  const m = raw.match(/^([\s\S]*?[:：])\s*([A-Za-z][^\u0600-\u06FF]{6,})$/);
  if (m && /[\u0600-\u06FF]/.test(m[1]) && (m[2].match(/[A-Za-z]{2,}/g) || []).length >= 2) {
    return '<p class="sub" style="margin-top:10px;line-height:1.9" dir="rtl">' + arEn(m[1]) + '</p>'
      + '<p class="sub" style="margin-top:6px;line-height:1.8;text-align:right" dir="ltr">' + escH(m[2].trim()) + '</p>';
  }
  return '<p class="sub" style="margin-top:10px;line-height:1.9" dir="rtl">' + arEn(raw) + '</p>';
}
function bdi(t, plain) {
  const s = String(t == null ? '' : t);
  if (!/[A-Za-z]/.test(s)) return s;
  const ar = !plain && /[\u0600-\u06FF]/.test(s);
  const iso = (x) => `<bdi dir="ltr" style="display:inline-block">${x}</bdi>`;
  /* الأجزاء اللي بين «» بتتعزل زي ما هي — من غير أي تنصيص زيادة ومن غير تقطيع */
  return s.split(/(«[^»]*»)/).map((seg) => {
    if (/^«[^»]*»$/.test(seg)) return /[A-Za-z]/.test(seg) ? iso(seg.slice(1, -1)) : seg;
    return seg.replace(/(?<![A-Za-z0-9'’\-\/.])[A-Za-z][A-Za-z0-9'’\-\/.]*(?: [A-Za-z0-9'’\-\/.]+)*[.!?،؛]?(?![A-Za-z])/g, (m) => iso(m));
  }).join('');
}

/* ---------- دفتر الأخطاء ---------- */
/* عمود النطق العربي مخفي من العرض بقرار المفكر — البيانات (pr) باقية في words.json زي ما هي */
const PRON_VISIBLE = false;
const BOOK_GOAL = 3;
/* الصف الحقيقي: كلمة من البنك، أو صف عنده «اللي كتبه» أو «الصح».
   صف الاتنين فيه «غير معروف» مفيش فيه فايدة تعليمية — بيتشال من العرض والعدّاد. */
function bookRealKey(k) {
  try {
    if (BYID[k]) return true;
    const e = (S.mistakes && S.mistakes[k]) || {};
    const unknown = (v) => { const t = String(v || '').trim(); return !t || t === 'غير معروف'; };
    return !(unknown(e.said) && unknown(e.right));
  } catch (e) { return true; }
}
function bookCount() { return S.mistakes ? Object.keys(S.mistakes).filter(bookRealKey).length : 0; }
/* نص الاختيار: ممكن يكون سلسلة أو كائن {id,en,ar} */
function optText(o) { return (o && typeof o === 'object') ? String(o.en || o.ar || o.id || '') : String(o == null ? '' : o); }
/* «اللي كتبه» في خطوة درس: المكتوب، أو الاختيار اللي اتعلم عليه */
function lfSaid(s) {
  try {
    if (!s) return '';
    if (s.said) return String(s.said).slice(0, 300);
    const it = s.item || {};
    if (s.picked != null && it.opts) return optText(it.opts[s.picked]).slice(0, 300);
    if (s.picked != null && it.a) return optText(it.a).slice(0, 300);
    return '';
  } catch (e) { return ''; }
}
function bookHas(id) { return !!(S.mistakes && S.mistakes[id]); }
const BOOK_UNKNOWN = 'غير معروف';
/* الصف بيمسك الغلطة كاملة: السؤال · اللي كتبه · الصح · النوع · السبب.
   أي حقل مش موجود بيتكتب «غير معروف» صريح — ممنوع صف ناقص يتظاهر إنه كامل. */
function bookFields(info, cur) {
  const o = (info && typeof info === 'object') ? info : { q: (info == null ? '' : String(info)) };
  const pick = (k, max) => {
    const v = String((o[k] == null ? '' : o[k]) || '').trim();
    if (v) return v.slice(0, max);
    const old = String((cur && cur[k]) || '').trim();
    return old ? old.slice(0, max) : BOOK_UNKNOWN;
  };
  return { q: pick('q', 300), said: pick('said', 300), right: pick('right', 300), kind: pick('kind', 24), reason: pick('reason', 300) };
}
/* مفتاح الجملة: نفس الجملة = نفس الصف، ولو اتكتبت تاني بتتجمّع عليه */
function bookSentKey(s) {
  return 's|' + String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 100);
}
function bookIsSent(k) { return String(k || '').indexOf('s|') === 0; }
function bookAdd(id, info) {
  if (!S.mistakes) S.mistakes = {};
  /* الغلطة في جملة → مفتاحها الجملة نفسها؛ في كلمة → مفتاحها الكلمة */
  const key = (info && typeof info === 'object' && info.key) ? String(info.key).slice(0, 110) : String(id);
  const cur = S.mistakes[key];
  const f = bookFields(info, cur);
  /* العدد بيزيد مع كل غلطة — كان بيتصفّر في كل مرة فالمزامنة كانت بتبعت 1 دايمًا */
  S.mistakes[key] = { ...(cur || {}), ...f, s: f.q, c: (cur ? (cur.c || 0) : 0) + 1, t: Date.now(), st: 0 };
  /* رجعت للدفتر بعد مسح → شاهد الحذف بيتشال */
  try { if (S.bookDeleted && S.bookDeleted[key]) delete S.bookDeleted[key]; } catch (e) {}
  save();
}
/* الصفوف القديمة بتتحول للشكل الجديد بـ«غير معروف» — ممنوع تتمسح */
function bookMigrate() {
  try {
    if (!S.mistakes) return 0;
    let n = 0;
    Object.keys(S.mistakes).forEach((id) => {
      const e = S.mistakes[id]; if (!e) return;
      let touched = false;
      ['q', 'said', 'right', 'kind', 'reason'].forEach((k) => {
        if (!String(e[k] || '').trim()) { e[k] = (k === 'q' ? String(e.s || '').trim() : '') || BOOK_UNKNOWN; touched = true; }
      });
      if (touched) n++;
    });
    if (n) save();
    return n;
  } catch (e) { return 0; }
}
function bookRight(id) {
  const e = S.mistakes && S.mistakes[id];
  if (!e) return false;
  e.ok = (e.ok || 0) + 1;   /* الصح غير الغلط: c للغلطات و ok للإجابات الصح */
  e.st = (e.st || 0) + 1;   /* سلسلة الصح المتتالية — الغلطة بتصفّرها من bookAdd */
  /* الكلمة تخرج من الدفتر لوحدها بعد ٣ إجابات صح ورا بعض */
  const done = e.st >= BOOK_GOAL;
  if (done) delete S.mistakes[id];
  save();
  return done;
}
/* المسح لازم يسافر مع الحساب: حذف محلي + شاهد حذف (tombstone) بيتزامن،
   وإلا جهاز تاني بيرفع نسخته القديمة فالكلمة ترجع. */
function bookDrop(id) {
  if (!S.mistakes || !S.mistakes[id]) return;
  const ts = Date.now();
  delete S.mistakes[id];
  if (!S.bookDeleted) S.bookDeleted = {};
  S.bookDeleted[id] = ts;
  save();
  try { if (typeof CloudSync !== 'undefined' && CloudSync.bookDropRemote) CloudSync.bookDropRemote(id, ts); } catch (e) {}
}
function bookWords() { return WORDS.filter((w) => bookHas(w.id)); }

/* ---------- SRS + نموذج الإتقان: شوهد / اتذكر / اتنتج ---------- */
/* ==MASTERY-START== */
const INTERVALS = [1, 3, 7, 14, 30, 60];
/* عتبة الإتقان الموثّقة: ٣ استدعاءات صح + ٢ إنتاج صح + صندوق ٣ على الأقل.
   مفيش تقييم ذاتي في المنصة: «شوهد» بيتسجل من بطاقة التعليم بس، والتقدّم من نتيجة السؤال. */
const MASTERY = { recall: 3, produce: 2, box: 3 };
function pad2(n) { return (n < 10 ? '0' : '') + n; }
/* التاريخ المحلي (مش UTC) — القاهرة UTC+2، فبعد ١٠ مساءً UTC اليوم بيتغيّر */
function localDate(d, tz) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  } catch (e) { return d.toISOString().slice(0, 10); }
}
function todayKey() { return localDate(new Date()); }
function mrec(st) {
  st = st || {};
  return { box: (st.box == null ? -1 : st.box), due: st.due || todayKey(), reps: st.reps || 0, lapses: st.lapses || 0,
    ok: st.ok || 0, bad: st.bad || 0, last: st.last || null, seen: st.seen || 0, recall: st.recall || 0,
    produce: st.produce || 0, conf: st.conf || 0, rev: Number(st.rev || st.r || 0), dirty: st.dirty ? 1 : 0 };
}
function wstate(id) { return mrec(S.words[id]); }
function masteryOf(st) {
  const m = mrec(st);
  const mastered = m.recall >= MASTERY.recall && m.produce >= MASTERY.produce && m.box >= MASTERY.box;
  const label = mastered ? 'متقنة' : m.produce > 0 ? 'بتنتج' : m.recall > 0 ? 'بتتذكر' : m.seen > 0 ? 'شوفتها' : 'جديدة';
  return { seen: m.seen > 0, recall: m.recall, produce: m.produce, box: m.box, mastered: mastered, label: label };
}
function addDays(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
/* قرار الجدولة: الغلط + التأخير + عدد النجاحات + الثقة، مش جدول ثابت */
function scheduleAnswer(st, kind, ok, today) {
  const m = mrec(st), t = today || todayKey();
  const lateBy = m.last ? Math.max(0, dayDiff(m.last, t) - (m.box >= 0 ? INTERVALS[Math.min(INTERVALS.length - 1, m.box)] : 0)) : 0;
  /* التعليم = «شوهد» بس: مفيش تقدّم في الصندوق، ومفيش تاريخ مراجعة من قراءة البطاقة.
     الجدول بيتحرك من نتيجة السؤال الحقيقي بس — مفيش تقييم ذاتي. */
  if (kind === 'seen') {
    const nb = m.box < 0 ? 0 : m.box;
    return { ...m, seen: m.seen + 1, box: nb, due: m.box < 0 ? addDays(t, 1) : m.due, rev: Date.now(), dirty: 1 };
  }
  if (!ok) {
    const nb = m.box < 0 ? 0 : m.box >= 3 ? 1 : Math.max(0, m.box - 1);
    return { ...m, box: nb, bad: m.bad + 1, lapses: m.lapses + (m.box >= 0 ? 1 : 0), reps: m.reps + 1, due: addDays(t, 1), last: t, rev: Date.now(), dirty: 1 };
  }
  const sameDay = m.last === t;
  let nb = m.box < 0 ? 0 : Math.min(INTERVALS.length - 1, m.box + 1);
  if (m.lapses > 0 && nb > 2) nb = 2;                      // بعد النسيان يتقدّم خطوة صغيرة (لحد ٢) وبعدها طبيعي
  if (sameDay) nb = Math.max(0, m.box);                    // نجاح تاني في نفس اليوم مايضاعفش
  let gap = INTERVALS[Math.max(0, Math.min(INTERVALS.length - 1, nb))];
  if (lateBy >= 7) gap = Math.max(1, Math.round(gap * 0.5));       // رجعت متأخر كتير → قصّر
  else if (lateBy >= 2) gap = Math.max(1, Math.round(gap * 0.75));
  const inc = kind === 'produce' ? { produce: m.produce + 1 } : { recall: m.recall + 1 };
  return { ...m, ...inc, box: nb, ok: m.ok + 1, reps: m.reps + 1, due: addDays(t, gap), last: t, rev: Date.now(), dirty: 1 };
}
/* ==MASTERY-END== */
function applyWord(id, kind, ok, today) {
  const st = scheduleAnswer(S.words[id], kind, ok, today);
  S.words[id] = st;
  /* كل كتابة على تقدّم كلمة بتتحفظ فورًا — قبل كده التقدّم كان بيضيع على الريلود */
  try { save(); } catch (e) {}
  return st;
}
function markSeen(id) { return applyWord(id, 'seen', true); }
/* كلمة اتشافت بس ماتسألتش عليها ولا مرة — لازم تتسأل في أول لقاء بعد كده، مش بعد لقاءين */
function seenUntested(id) {
  const m = mrec(S.words[id]);
  return m.seen > 0 && m.recall === 0 && m.produce === 0;
}
/* g>=2 = إجابة صح · req = بطاقة راجعة في نفس الجلسة · kind: recall | produce */
function grade(id, g, req, kind, said, q, extra) {
  const k = kind || 'recall';
  if (g >= 2) return applyWord(id, req ? 'recall' : k, true);
  /* أي غلطة على كلمة بتتسجل في دفتر الأخطاء من هنا — مكان واحد لكل المسارات
     (الدرس كان بيعدّي من غير ما يسجّل، فالوعد في شاشة النتيجة مكانش بيتنفّذ). */
  try {
    const w = WORDS.filter((x) => String(x.id) === String(id))[0];
    if (w) {
      bookAdd(id, extra || { q: q || ('إيه معنى «' + (w.en || '') + '»؟'), said: said || '', right: w.en || '', kind: 'كلمة', reason: '' });
    }
  } catch (e) {}
  return applyWord(id, k, false);
}
function studiedWordIds() {
  const nu = nextUnit(), maxN = nu ? nu.n : UNITS.length, ok = {};
  UNITS.forEach((u) => { if (u.n <= maxN || unitPassed(u.id)) unitWords(u).forEach((w) => { ok[w.id] = 1; }); });
  return ok;
}
/* وزن الكلمة من سجل أخطائه: اللي بيغلط فيها أكتر بترجع الأول */
function wWeak(w) {
  const s = (S.words && S.words[w.id]) || {};
  const bad = (s.bad || 0), ok = (s.ok || 0), lap = (s.lapses || 0);
  const book = (S.mistakes && S.mistakes[w.id]) ? 1 : 0;
  return bad * 3 + lap * 2 + book * 2 - ok;
}
function dueWords() {
  const t = todayKey(), okIds = studiedWordIds();
  const list = WORDS.filter((w) => {
    const s = S.words[w.id];
    return s && s.reps > 0 && s.due <= t && okIds[w.id];
  });
  return list.sort((a, b) => wWeak(b) - wWeak(a));
}
function newWords(limit) {
  const out = [];
  for (const w of WORDS) { if (!S.words[w.id]) out.push(w); if (out.length >= limit) break; }
  return out;
}
/* الغلطة المتكررة بتتوصّل بالتدريب اللي بيصلّحها */
function drillForWord(id) {
  const st = mrec(S.words[id]);
  const w = BYID[id];
  const sent = (S.mistakes && S.mistakes[id] && S.mistakes[id].s) || '';
  if (st.bad >= 3) return 'word';
  if (sent && /[_]{2,}/.test(sent)) return 'write';
  if (w && /[^a-zA-Z\s]/.test(w.en)) return 'word';
  return st.produce === 0 ? 'pron' : 'write';
}
/* ---------- xp / level ---------- */
const levelOf = (xp) => Math.floor(Math.sqrt(xp / 60)) + 1;
const levelStart = (lv) => (lv - 1) * (lv - 1) * 60;
const levelEnd = (lv) => lv * lv * 60;

function addXp(n) {
  const before = levelOf(S.xp);
  S.xp += n;
  const after = levelOf(S.xp);
  if (after > before) { burst(); sfx('level'); haptic(30); toast('مستوى جديد: ' + after); }
  save();
}
function touchDay() {
  const t = todayKey();
  if (S.lastDay === t) return;
  if (S.lastDay && dayDiff(S.lastDay, t) === 1) S.streak++;
  else if (!S.lastDay) S.streak = 1;
  else if (dayDiff(S.lastDay, t) > 1) S.streak = 1;
  S.lastDay = t;
  S.days[t] = (S.days[t] || 0);
  save();
}
/* عدد شغل النهاردة = أحداث مراجعة حقيقية النهاردة (S.days[اليوم])، مصدر واحد.
   قبل 5.326 كان بياخد max بين العدّاد وعدد الكلمات اللي تاريخها النهاردة،
   والحدّين مش بيتعدّوا عدد كلمات الحساب — فالرقم كان بيتجمد على ٨٤ مهما اشتغلت. */
/* الهدف بالكلمات، وstudiedToday بيرجّع إجابات — دول مقياسين مختلفين.
   العدّاد ده بيعدّ الكلمات اللي اتلمست النهاردة، وده اللي بيتقارن بالهدف. */
function wordsToday() {
  try {
    const t = todayKey();
    const st = S.words || {};
    let n = 0;
    Object.keys(st).forEach((id) => { const w = st[id]; if (w && w.last === t) n++; });
    return n;
  } catch (e) { return 0; }
}

function studiedToday() {
  const t = todayKey();
  return (S.days && S.days[t]) || 0;
}
function addStudy(n) {
  touchDay();
  const t = todayKey();
  S.days[t] = (S.days[t] || 0) + n;
  save();
}


/* ---------- فشل مش صامت (5.326) ----------
   كل catch في المسارات اللي بتهم المستخدم بيقول السبب بالعربي بدل ما يبلع الخطأ.
   سبب مختصر: رسالة الخطأ نفسها، ولو كانت إنجليزي تقنية بنسميها بالعربي اللي نعرفه. */
let LAST_FAIL = null;
function failReason(e) {
  try {
    if (!e) return 'سبب غير معروف';
    const m = String((e && e.message) || e || '').trim();
    if (!m) return 'سبب غير معروف';
    if (/quota|exceeded/i.test(m)) return 'مساحة التخزين على الجهاز اتملّت';
    if (/NetworkError|Failed to fetch|network|offline/i.test(m)) return 'النت قطع';
    if (/NotAllowed|denied|permission/i.test(m)) return 'الإذن مرفوض';
    if (/JSON|parse|Unexpected token/i.test(m)) return 'الملف مش صالح';
    if (/undefined|null/i.test(m)) return 'فيه بيانات ناقصة';
    return m.slice(0, 90);
  } catch (_) { return 'سبب غير معروف'; }
}
function failNote(scope, e) {
  const why = failReason(e);
  LAST_FAIL = { scope: scope, why: why, at: Date.now() };
  try { console.warn('[فشل] ' + scope + ' — ' + why, e); } catch (_) {}
  try { toast('مش عارف أكمل: ' + scope + ' — ' + why); } catch (_) {}
  return LAST_FAIL;
}
/* الحفظ لو فشل: شريط ثابت مش توست — الفشل هنا معناه إن التقدم مش محفوظ */
function saveFailBar(e) {
  const why = failReason(e);
  LAST_FAIL = { scope: 'حفظ تقدمك', why: why, at: Date.now() };
  try { console.warn('[فشل] حفظ — ' + why, e); } catch (_) {}
  try {
    if (document.getElementById('savefail')) return;
    const d = document.createElement('div');
    d.id = 'savefail';
    d.setAttribute('role', 'alert');
    d.innerHTML = '<b>تقدمك مش محفوظ على الجهاز</b><span>السبب: ' + why + ' — جرّب تقفل تطبيقات تانية أو تفضّي مساحة، وبعدها اعمل تصدير من الإعدادات.</span>';
    document.body.appendChild(d);
  } catch (_) {}
}

/* ---------- fx ---------- */
function toast(msg) {
  const t = el(`<div class="toast">${msg}</div>`);
  document.body.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; }, 1500);
  setTimeout(() => t.remove(), 2000);
}
function burst() {
  for (let i = 0; i < 14; i++) {
    const p = el(`<div style="position:fixed;z-index:40;left:50%;top:42%;width:9px;height:9px;border-radius:3px;
      background:hsl(${Math.random() * 360},85%,60%);pointer-events:none"></div>`);
    document.body.appendChild(p);
    const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 120;
    p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(.2) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
      { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
  }
}
function xpfly(e, n) { /* النقاط بتتحسب في الخلفية من غير ما تظهر في الواجهة */ }
let ENVOICE = null;
function pickEnVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices() || [];
  const en = vs.filter((v) => /^en/i.test(v.lang));
  if (!en.length) return null;
  const pref = ['Google US English', 'Samantha', 'Microsoft Aria', 'Microsoft Jenny', 'Alex'];
  for (const p of pref) { const f = en.filter((v) => v.name.indexOf(p) > -1)[0]; if (f) return f; }
  const us = en.filter((v) => /en-US/i.test(v.lang))[0];
  return us || en[0];
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try { speechSynthesis.onvoiceschanged = () => { ENVOICE = pickEnVoice(); }; ENVOICE = pickEnVoice(); } catch (e) {}
}
/* نص النطق: `say` لو موجود — ٢٣ كلمة `en` بتاعها فيه الرقم ملزوق بالكلمة («0 zero»)
   فالمحرك كان بيقراها «zero zero». العرض بيفضل `en`، والصوت بياخد `say`. */
function sayOf(w) { return (w && (w.say || w.en)) || ''; }
/* مثال الكلمة: بيتعرض بس لو الداتا فيها مثال حقيقي (w.ex + w.exAr).
   ممنوع توليد مثال من عندنا — المثال محتوى بيتعلّم منه، فبييجي من الداتا أو مفيش. */
/* الصفر كقيمة مش رقم: «٠» في الأرقام الهندية نقطة على الخط الصغير، فبيتقري أثر rendering.
   في الخانات الرقمية بنكتب «—»، وفي الجمل بنكتب «مفيش». */
function zeroDash(v) { return (Number(v) || 0) ? fmt(v) : '—'; }

function wEx(w) {
  if (!w || !w.ex) return '';
  const esc = String(w.en || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let line = String(w.ex);
  try { line = line.replace(new RegExp('\\b(' + esc + ')\\b', 'i'), '<b style="color:var(--violet);font-weight:800">$1</b>'); } catch (e) { line = String(w.ex); }
  return `<div class="wex" dir="ltr">${line}</div>${w.exAr ? `<div class="kbd" style="text-align:center;margin-top:2px">${bdi(w.exAr)}</div>` : ''}`;
}
/* B10: التلميح («2nd» / «21» / «1,000») بيتعرض لوحده جنب الكلمة، مش ملزوق فيها */
function wHint(w) { return (w && w.hint) ? ` <span class="whint" dir="ltr">${w.hint}</span>` : ''; }
function speak(text, rate) {
  if (!S.sound || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = rate || .9;
    if (!ENVOICE) ENVOICE = pickEnVoice();
    if (ENVOICE) u.voice = ENVOICE;
    speechSynthesis.speak(u);
  } catch (e) {}
}
/* يقرا سلسلة جمل واحدة ورا التانية */
function speakSeq(lines, rate, gap) {
  if (!S.sound || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const r = rate || .88;
    lines.forEach((ln, i) => {
      const u = new SpeechSynthesisUtterance(ln);
      u.lang = 'en-US'; u.rate = r;
      if (!ENVOICE) ENVOICE = pickEnVoice();
      if (ENVOICE) u.voice = ENVOICE;
      if (i === 0) speechSynthesis.speak(u);
      else setTimeout(() => { try { speechSynthesis.speak(u); } catch (e) {} }, i * (gap || 2600));
    });
  } catch (e) {}
}
/* ---------- icons ---------- */
const IC = {
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.3V12l3.1 1.9"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.6C10.4 5.3 8.4 4.7 5.6 4.7H4v13.1h1.6c2.8 0 4.8.6 6.4 1.9 1.6-1.3 3.6-1.9 6.4-1.9H20V4.7h-1.6c-2.8 0-4.8.6-6.4 1.9z"/><path d="M12 6.6v13.1"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M18.5 7H21M4 17h3.5M13 17h8"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="10.2" cy="17" r="2.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9.2 7V5.4A1.4 1.4 0 0 1 10.6 4h2.8a1.4 1.4 0 0 1 1.4 1.4V7"/><path d="M6.6 7l.8 12.2A1.9 1.9 0 0 0 9.3 21h5.4a1.9 1.9 0 0 0 1.9-1.8L17.4 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 12.6l4.6 4.6L19.4 7"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V21h14V9.8"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.6A2.6 2.6 0 0 1 6.6 4h7.8A2.6 2.6 0 0 1 17 6.6v4.8A2.6 2.6 0 0 1 14.4 14H9.6L5.8 16.9V14h.8A2.6 2.6 0 0 1 4 11.4z"/><path d="M17 9.6h.4A2.6 2.6 0 0 1 20 12.2v4.4a2.6 2.6 0 0 1-2.6 2.6H17v2.6l-3.4-2.6H12"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2 19 6v5.6c0 4.2-2.9 7.7-7 9.2-4.1-1.5-7-5-7-9.2V6z"/><path d="m9.2 12 2 2 3.6-3.8"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
};


/* ---------- icon paths (stroke set) ---------- */
const P = {
  gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 6 3-6M12 9v12"/>',
  fire: '<path d="M12 3c1.6 3.2 4.2 4.7 4.2 8a4.2 4.2 0 0 1-8.4 0c0-1.3.4-2.1 1-2.9.4 1.3 1.1 1.9 2.1 2.3C10 8.2 11 5.8 12 3z"/><path d="M8.5 15.5A4.5 4.5 0 0 0 12 21a5 5 0 0 0 5-5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  sprout: '<path d="M12 21v-7"/><path d="M12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3.4-2.4-5.4-6-5.4 0 3.4 2.4 5.4 6 5.4z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 21h6M10 17h4"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M9 10 7 3h10l-2 7"/><path d="M12 13v4"/>',
  rocket: '<path d="M13 3c3.5 0 6 2.5 6 6 0 4-3.5 7.5-7 9l-3-3c1.5-3.5 5-7 4-12z"/><path d="M9 15l-3 3"/><circle cx="15" cy="8" r="1.4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  star: '<path d="M12 3.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z"/>',
  bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5 9-12h-6.5z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8V16a3 3 0 0 0 3 3h1a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8V16a3 3 0 0 1-3 3h-1a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7"/><path d="M2.5 20h19"/>',
  vol: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
  volOff: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M16 9.5l4 5M20 9.5l-4 5"/>',
  chat: '<path d="M4 6.6A2.6 2.6 0 0 1 6.6 4h7.8A2.6 2.6 0 0 1 17 6.6v4.8A2.6 2.6 0 0 1 14.4 14H9.6L5.8 16.9V14h.8A2.6 2.6 0 0 1 4 11.4z"/><path d="M17 9.6h.4A2.6 2.6 0 0 1 20 12.2v4.4a2.6 2.6 0 0 1-2.6 2.6H17v2.6l-3.4-2.6H12"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  micoff: '<path d="M9 5.2A3 3 0 0 1 15 6v5"/><path d="M15 13.2A3 3 0 0 1 9.4 15"/><path d="M5.5 11a6.5 6.5 0 0 0 9.7 5.7"/><path d="M18.5 11a6.5 6.5 0 0 1-.5 2.4"/><path d="M12 17.5V21"/><path d="M3 3l18 18"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3 11v2h6v-2a6 6 0 0 0-3-11z"/>',
  check: '<path d="M4 12.5 9 17.5 20 6.5"/>',
  trash: '<path d="M4 7h16"/><path d="M9.2 7V5.4A1.4 1.4 0 0 1 10.6 4h2.8a1.4 1.4 0 0 1 1.4 1.4V7"/><path d="M6.6 7l.8 12.2A1.9 1.9 0 0 0 9.3 21h5.4a1.9 1.9 0 0 0 1.9-1.8L17.4 7"/>',
  gear: '<path d="M4 7h9M18.5 7H21M4 17h3.5M13 17h8"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="10.2" cy="17" r="2.2"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.3V12l3.1 1.9"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="M15 6l-6 6 6 6"/>',
  book: '<path d="M12 6.6C10.4 5.3 8.4 4.7 5.6 4.7H4v13.1h1.6c2.8 0 4.8.6 6.4 1.9 1.6-1.3 3.6-1.9 6.4-1.9H20V4.7h-1.6c-2.8 0-4.8.6-6.4 1.9z"/><path d="M12 6.6v13.1"/>',
};
/* نسخة عربية-هندية حرف بحرف — نفس قاعدة fmt: الصفر «٠» */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function verTxt(v) {
  return String(v == null ? '' : v).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]).replace(/\./g, '٫');
}
const _icoCache = new Map();
function ico(n, s = 18, extra = '') {
  const ck = n + '|' + s + '|' + extra;
  const hit = _icoCache.get(ck);
  if (hit) return hit;
  const out = _icoBuild(n, s, extra);
  if (_icoCache.size < 400) _icoCache.set(ck, out);
  return out;
}
function _icoBuild(n, s = 18, extra = '') {
  return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:-.15em;${extra}">${P[n] || ''}</svg>`;
}

/* ---------- nav ---------- */
const NAV = [['home', 'الرئيسية', IC.home], ['words', 'الكلمات', IC.grid], ['sent', 'الجمل', IC.chat], ['skills', 'المهارات', IC.shield], ['talk', 'محادثة', IC.chat], ['book', 'مراجعة', IC.book], ['progress', 'تقدمي', IC.chart]];
let route = { name: 'home' };
function go(name, params = {}) { route = { name, ...params }; render(); }
function renderNav() {
  const n = $('#nav');
  const cur = route.name === 'topic' ? 'words' : (route.name === 'tsay' || route.name === 'talk') ? 'talk' : route.name;
  n.innerHTML = NAV.map(([k, label, ic]) => `<button class="${cur === k ? 'on' : ''}" data-go="${k}">${ic}<span>${label}</span></button>`).join('');
}
document.addEventListener('click', (e) => {
  const mg = e.target.closest('[data-micgrant]');
  if (mg) {
    mg.disabled = true;
    const ask = (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) ? navigator.mediaDevices.getUserMedia({ audio: true }) : Promise.reject(new Error('unsupported'));
    ask.then((st) => { try { st.getTracks().forEach((t) => t.stop()); } catch (e2) {} SRES = null; if (SND) SND.res = null; render(); })
       .catch(() => { micPermState().then((s2) => { SRES = { state: 'error', code: s2 === 'denied' ? 'not-allowed' : 'need-permission' }; render(); }).catch(() => {}); });
    return;
  }
  const cb1 = e.target.closest('[data-convgo]'); if (cb1) { CONV = { n: +cb1.dataset.convgo, hide: false }; go('conv', { n: +cb1.dataset.convgo }); return; }
  const cb2 = e.target.closest('[data-convhide]'); if (cb2) { const n2 = +cb2.dataset.convhide; CONV = { n: n2, hide: !(CONV && CONV.n === n2 && CONV.hide) }; render(); return; }
  const cb3 = e.target.closest('[data-convsay]');
  if (cb3) {
    const c2 = convOf(+cb3.dataset.convsay);
    if (c2) { try { speakSeq((c2.lines || []).map((l) => l.en), .9); } catch (e2) {} }
    return;
  }
  const g = e.target.closest('[data-go]');
  if (g) { if (g.dataset.fresh) clearRun(); go(g.dataset.go); return; }
  let b;
  if ((b = e.target.closest('[data-udrill]'))) { const p = b.dataset.udrill.split(':'); startUnitDrill(p[0], +p[1]); return; }
  if ((b = e.target.closest('[data-unit]'))) { go('unit', { n: +b.dataset.unit }); return; }
  if ((b = e.target.closest('[data-test]'))) { startTest(+b.dataset.test); return; }
  if ((b = e.target.closest('[data-drill]'))) { startDrill(b.dataset.drill); return; }
  if ((b = e.target.closest('[data-skillgo]'))) { go('skill', { k: b.dataset.skillgo }); return; }
  if ((b = e.target.closest('[data-skill]'))) { go('skill', { k: b.dataset.skill }); return; }
  if ((b = e.target.closest('[data-lesson]'))) { go('lesson', { id: b.dataset.lesson }); return; }
  if ((b = e.target.closest('[data-startlesson]'))) { startLesson(b.dataset.startlesson); return; }
  if ((b = e.target.closest('[data-skgo]'))) { go('skilllessons', { k: b.dataset.skgo }); return; }
  if ((b = e.target.closest('[data-sklesson]'))) { const p = b.dataset.sklesson.split(':'); go('skilllesson', { k: p[0], id: p[1] }); return; }
  if ((b = e.target.closest('[data-explain]'))) { const p = b.dataset.explain.split(':'); go('explain', { k: p[0], id: p[1] }); return; }
  if ((b = e.target.closest('[data-testme]'))) { const p = b.dataset.testme.split(':'); startSkillTest(p[0], p[1]); return; }
  if ((b = e.target.closest('[data-lfstart]'))) { const p = b.dataset.lfstart.split(':'); lfStart(p[0], p[1]); return; }
  if ((b = e.target.closest('#resumeBtn'))) {
    if (RUN && !RUN.done && RUN.steps && RUN.steps.length) { runGo(RUN); return; }
    if (sess) { go('session'); return; }
    return;
  }
  if ((b = e.target.closest('[data-gstep]'))) {
    const d = b.dataset.gstep;
    if (d === 'next') { GSTEP.i++; }
    else if (d === 'prev') { GSTEP.i = Math.max(0, GSTEP.i - 1); }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if ((b = e.target.closest('[data-mcheck]'))) {
    const card = b.closest('[data-mcard]');
    if (!card || card.dataset.done) return;
    card.dataset.done = '1';
    const ok = b.dataset.mok === '1';
    let right = '';
    card.querySelectorAll('[data-mcheck]').forEach((x) => {
      x.disabled = true;
      if (x.dataset.mok === '1') { x.classList.add('gok'); right = x.textContent; }
    });
    if (!ok) { b.classList.add('gno', 'gsel'); }
    if (card.dataset.mgate === '1') { const nx = document.getElementById('gNext'); if (nx) { nx.disabled = false; nx.classList.remove('dim'); } }
    const res = card.querySelector('.gres');
    if (res) {
      res.hidden = false;
      const why = card.dataset.mwhy || '';
      res.innerHTML = ok
        ? `<b class="ok">✓ صح.</b> ${why}`
        : `<b class="no">✗ مش دي.</b> الصح: <b class="en" dir="ltr">${right}</b>. ${why}`;
    }
    return;
  }
});

/* ---------- كارت الاستكمال على الرئيسية ---------- */
function runLabel(r) {
  if (!r) return '';
  if (r.kind === 'test') return 'اختبار وحدة ' + fmt(r.u ? r.u.n : 1);
  if (r.kind === 'lesson') { const L = gLesson(r.lesson); return L ? 'اختبار: ' + L.title : 'اختبار قواعد'; }
  if (r.kind === 'drill') { const m = SKMETA[r.sk]; return m ? 'تمرين ' + m.name : 'تمرين مهارة'; }
  if (r.kind === 'review') return r.src === 'new' ? 'كلمات جديدة' : r.src === 'book' ? 'دفتر الأخطاء' : 'مراجعة';
  return 'اختبار';
}
function runGo(r) {
  if (!r) return;
  if (r.kind === 'test') return go('test', { n: r.u ? r.u.n : 1 });
  if (r.kind === 'lesson') return go('lessonrun', { id: r.lesson });
  if (r.kind === 'drill') return go('drill', { k: r.sk, lvl: r.lvl });
  if (r.kind === 'daily') return go('daily');
  return go('home');
}
function runResumeCard() {
  if (!RUN || RUN.done || !RUN.steps || !RUN.steps.length) return '';
  if (RUN.kind === 'daily') return '';
  const at = Math.min(RUN.i + 1, RUN.steps.length);
  return `<button id="resumeBtn" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding:14px 16px;border-radius:22px;border:1px solid var(--tint-violet-line);background:var(--tint-violet);color:var(--on-violet);font-family:inherit;cursor:pointer;text-align:right">
    <span class="row" style="gap:10px;align-items:center">
      <span style="display:inline-flex;width:34px;height:34px;border-radius:12px;align-items:center;justify-content:center;background:var(--surface2);border:1px solid var(--tint-violet-line)">${ico('play', 15)}</span>
      <span><b style="font-size:13.5px;display:block">افتح ${runLabel(RUN)}</b>
      <span style="font-size:11px;font-weight:700;opacity:.85">واقف عند ${fmt(at)} من ${fmt(RUN.steps.length)}</span></span>
    </span>
    <span style="display:inline-flex;opacity:.75">${ico('chev', 16)}</span>
  </button>`;
}

/* كارت التوصية: بيبان دايمًا — حتى لو هدف النهاردة خلص ومفيش كلمات مستحقة (B7) */
/* ===== b32: التوصية من الموديل، مش من نسبة =====
   الموديل بياخد آخر ٥٠ غلطة من دفتر الأخطاء + تغطية المهارات وآخر فتح + الوحدة الحالية،
   ويرجّع درس واحد بالاسم وسطر واحد بالعامية يقول ضعفه بالدليل. الدقة مش داخلة في الاختيار
   ولا بتظهر في الكارت. الكارت المحسوب بيظهر فورًا، ولما الرد يوصل بيتبدّل بهدوء. */
/* ===== b33: قاعدة كل درس — عشان الموديل يختار بالمعنى مش بالاسم ===== */
const LESSON_RULE = {
  'be': 'تكوين الجملة بفعل be: am / is / are مع الضمائر، والنفي والسؤال',
  'there-is-are': 'وجود شيء: there is / there are والفرق بينهم في العدد',
  'demonstratives': 'الإشارة: this / that / these / those حسب القرب والعدد',
  'possessives': 'الملكية: my / your / his / her / our / their، و \'s للإضافة (Omar\'s book)',
  'have-got': 'الامتلاك بـ have got / has got والنفي والسؤال',
  'some-any': 'some في الإثبات و any في النفي والسؤال',
  'was-were': 'ماضي فعل be: was / were مع الضمائر',
  'prepositions-place': 'حروف الجر للمكان: in / on / under / next to / between',
  'imperatives': 'الأمر: الفعل في أول الجملة، والنفي بـ Don\'t',
  'object-pronouns': 'ضمائر المفعول: me / you / him / her / us / them',
  'present-simple': 'المضارع البسيط: إضافة -s مع he/she/it، والنفي بـ don\'t/doesn\'t، والسؤال بـ Do/Does',
  'present-continuous': 'المضارع المستمر: am / is / are + الفعل + ing',
  'past-simple': 'الماضي البسيط: الفعل المنتظم بـ -ed والشاذ، والنفي بـ didn\'t',
  'future-will': 'المستقبل بـ will + الفعل المجرد',
  'future-going-to': 'المستقبل بـ am / is / are going to + الفعل',
  'comparatives': 'المقارنة بين اتنين: -er أو more + than',
  'modals': 'الأفعال المساعدة can / must / should + الفعل المجرد',
  'questions': 'تكوين السؤال: ترتيب الفعل المساعد قبل الفاعل',
  'articles': 'a / an / the والفرق بينهم ومتى نستخدم كل واحد',
  'prepositions-time': 'حروف الجر للوقت: in / on / at',
  'countable': 'المعدود وغير المعدود: much / many / a lot of',
  'frequency': 'ظروف التكرار: always / usually / sometimes / never ومكانها في الجملة',
  'past-continuous': 'الماضي المستمر: was / were + الفعل + ing',
  'present-perfect': 'المضارع التام: have / has + التصريف الثالث',
  'superlatives': 'التفضيل: the -est أو the most',
  'relative': 'جمل الوصل: who / which / that',
  'adverbs': 'الصفة تصف الاسم، والظرف يصف الفعل (quick / quickly)',
  'past-perfect': 'الماضي التام: had + التصريف الثالث',
  'conditionals': 'الشرط: if + مضارع والنتيجة، والأنواع المختلفة',
  'passive': 'المبني للمجهول: be + التصريف الثالث',
  'reported-speech': 'الكلام المنقول: تغيير الزمن والضمائر',
  'pron-1': 'صوت /θ/ في think: طرف اللسان بين الأسنان',
  'pron-2': 'صوت /ð/ المجهور في this',
  'pron-3': 'صوت /p/ مقابل /b/',
  'pron-4': 'صوت /v/ مقابل /f/',
  'pron-5': 'الفرق بين /iː/ الطويلة و /ɪ/ القصيرة (sheep / ship)',
  'pron-6': 'صوت /ŋ/ في sing',
  'pron-7': 'صوت /tʃ/ في chair مقابل /ʃ/',
  'pron-8': 'الحروف الساكنة المتتابعة في stay / speak / skip'
};
function lessonRule(skill, l) {
  const id = String(l.id || '');
  if (LESSON_RULE[id]) return LESSON_RULE[id];
  const title = String(l.title || '');
  const parts = title.split('·');
  const topic = parts.length > 1 ? parts.slice(1).join('·').trim() : title.trim();
  const kind = parts[0].trim();
  if (skill === 'word') return 'مفردات وعبارات في موضوع «' + topic + '» — مفيش قاعدة نحو هنا';
  return 'تدريب ' + kind + ' في موضوع «' + topic + '» — مش قاعدة نحو';
}
function recoCatalog() {
  const out = [];
  SKILL_ORDER.forEach((k) => {
    let ls = [];
    try { ls = skillLessonList(k) || []; } catch (e) { ls = []; }
    out.push({ k: k, name: (SKMETA[k] || {}).name || k, lessons: ls.map((l) => ({ id: String(l.id), title: String(l.title || ''), done: !!l.done, rule: lessonRule(k, l) })) });
  });
  return out;
}
function recoMistakes(limit) {
  const out = [];
  try {
    const keys = Object.keys(S.mistakes || {});
    keys.sort((x, y) => (Number((S.mistakes[y] || {}).t || 0) - Number((S.mistakes[x] || {}).t || 0)));
    keys.slice(0, limit || 50).forEach((id) => {
      const m = S.mistakes[id] || {};
      const w = BYID[id];
      out.push({ word: w ? w.en : id, wrote: String(m.s || '').slice(0, 80), right: String(m.c || (w ? w.en : '')).slice(0, 80) });
    });
  } catch (e) {}
  return out;
}
function recoFacts() {
  const cat = recoCatalog();
  const cov = cat.map((s) => ({ skill: s.name, lessonsDone: s.lessons.filter((l) => l.done).length, lessonsTotal: s.lessons.length,
    daysSinceLastOpen: (function () { const st = (S.sk && S.sk[s.k]) || {}; return st.last ? Math.floor((Date.now() - st.last) / 86400000) : null; })() }));
  let unitNow = 0;
  try { const u = UNITS.find((x) => !unitPassed(x.id)); unitNow = u ? (UNITS.findIndex((x) => x.id === u.id) + 1) : UNITS.length; } catch (e) { unitNow = 0; }
  return { cat: cat, cov: cov, mistakes: recoMistakes(50), unitNow: unitNow, seen: (S.recoSeen || []).slice(-2) };
}
function recoParse(raw) {
  const s = String(raw || '').replace(/```/g, ' ').trim();
  const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j <= i) return null;
  try {
    const o = JSON.parse(s.slice(i, j + 1));
    if (!o || typeof o !== 'object') return null;
    return { skill: String(o.skill || '').trim(), lesson: String(o.lesson || '').trim(), rule: String(o.rule || '').replace(/\s+/g, ' ').trim(), line: String(o.line || '').replace(/\s+/g, ' ').trim() };
  } catch (e) { return null; }
}
/* مطابقة الدرس: بالعنوان أو بالمعرّف — ولا حاجة، الرد بيترفض */
function recoFind(o) {
  const cat = recoCatalog();
  const want = String(o.lesson || '').toLowerCase().trim();
  if (!want) return null;
  for (const s of cat) {
    for (const l of s.lessons) {
      const t = l.title.toLowerCase().trim();
      if (t === want || l.id === want) return { k: s.k, id: l.id, title: l.title, skill: s.name };
    }
  }
  for (const s of cat) {
    for (const l of s.lessons) {
      const t = l.title.toLowerCase().trim();
      if (t && (t.indexOf(want) > -1 || want.indexOf(t) > -1)) return { k: s.k, id: l.id, title: l.title, skill: s.name };
    }
  }
  return null;
}
function recoLineOk(line) {
  const t = String(line || '');
  if (!t || t.length < 8 || t.length > 170) return false;
  if (!/[؀-ۿ]/.test(t)) return false;          /* لازم عامية عربية */
  if (/[%٪]/.test(t)) return false;                      /* ممنوع نسبة */
  if (/دقت|نسبة|accuracy/i.test(t)) return false;        /* ممنوع كلام عن الدقة */
  if (/مش متاح|جرّب تاني|جرّب بعدين|وصلت الحد|بكرة/.test(t)) return false;
  return true;
}
function recoSig() {
  try {
    let done = 0;
    recoCatalog().forEach((s) => { done += s.lessons.filter((l) => l.done).length; });
    return [done, bookCount(), studiedToday(), Object.keys(S.words || {}).length].join(':');
  } catch (e) { return '0'; }
}
let RECO_BUSY = 0, RECO_LAST_TRY = 0;
function recoFresh() {
  const r = S.reco;
  if (!r || r.d !== todayKey() || !r.line) return null;
  if (r.sig !== recoSig()) return null;   /* التقدم اتغيّر = توصية جديدة */
  if (!recoLineOk(r.line)) return null;
  const hit = recoFind({ lesson: r.title });
  if (!hit) return null;
  return { k: hit.k, id: hit.id, title: hit.title, skill: hit.skill, line: r.line };
}
function recoKick() {
  try {
    if (typeof aiOnline !== 'function' || !aiOnline()) return;
    const sig = recoSig();
    if (recoFresh()) return;
    if (RECO_BUSY) return;
    if (Date.now() - RECO_LAST_TRY < 45000) return;
    RECO_BUSY = 1; RECO_LAST_TRY = Date.now();
    const f = recoFacts();
    const catTxt = f.cat.map((s) => s.name + ':\n' + s.lessons.map((l) => '  - ' + l.title + (l.done ? ' (خلصه)' : '') + ' → القاعدة: ' + l.rule).join('\n')).join('\n');
    const covTxt = f.cov.map((c) => c.skill + ' ' + c.lessonsDone + '/' + c.lessonsTotal + (c.daysSinceLastOpen == null ? ' (ما اتفتحش)' : ' (آخر فتح قبل ' + c.daysSinceLastOpen + ' يوم)')).join(' · ');
    const misTxt = f.mistakes.length
      ? f.mistakes.map((m) => '- ' + m.word + ' | كتب: ' + m.wrote + ' | الصح: ' + m.right).join('\n')
      : '(مفيش غلطات محفوظة)';
    const msg = 'TASK: pick ONE lesson for this A1 Egyptian learner and explain the real weakness with evidence.\n'
      + 'Return ONLY JSON: {"skill":"<اسم المهارة>","lesson":"<عنوان الدرس بالحرف من القايمة>","rule":"<قاعدة الدرس منسوخة بالحرف زي ما هي في القايمة>","line":"<سطر واحد بالعامية المصرية>"}\n'
      + 'HOW TO CHOOSE (this is the whole point): every lesson below teaches a specific RULE. Pick the lesson whose RULE is the thing that fixes his mistake — not the lesson whose TITLE shares a word with it. '
      + 'Example: he wrote «he go to school» → the mistake is the third-person -s → the lesson is the one whose rule says «إضافة -s مع he/she/it» (المضارع البسيط), NOT the lesson about possession just because both contain «s».\n'
      + 'IF NO LESSON RULE FIXES THE MISTAKE: return {"skill":"","lesson":"none","rule":"","line":"<سطر واحد بالعامية يشرح الغلطة>"}. Do not pick a near-miss lesson.\n'
      + 'RULES: (1) lesson must be copied exactly from the catalog and must NOT be marked (خلصه) unless nothing else fits. '
      + '(2) rule must be copied exactly from that same lesson line in the catalog. '
      + '(3) line: one sentence, Egyptian colloquial, max 18 words, names the concrete mistake with its evidence (a word he wrote or a structure), and says what to do. '
      + '(4) NEVER mention percentages, accuracy, scores or numbers of correct answers. '
      + '(5) No greeting, no praise, no emoji. '
      + '(6) If the mistake log is empty, say that in one short sentence and pick the next lesson in his current unit. '
      + '(7) Do not suggest: ' + (f.seen.length ? f.seen.join(' , ') : '(none)') + '.\n'
      + 'CATALOG:\n' + catTxt + '\n'
      + 'SKILL COVERAGE: ' + covTxt + '\n'
      + 'CURRENT UNIT: ' + f.unitNow + '\n'
      + 'LAST MISTAKES (newest first):\n' + misTxt;
    aiQueue(() => aiCall(coachMsgs(msg), { timeout: 16000, maxTokens: 260 }), 0).then((raw) => {
      RECO_BUSY = 0;
      const o = recoParse(raw);
      if (!o) return;
      /* b33: «مفيش درس مطابق» = الكارت يفضل محسوب، مفيش توجيه لدرس غلط */
      if (!o.lesson || /^(none|لا|لا يوجد|-)$/i.test(o.lesson.trim())) return;
      if (/مش مطابق|مفيش درس|أقرب درس|اقرب درس/.test(o.line || '')) return;
      if (!recoLineOk(o.line)) return;
      const hit = recoFind(o);
      if (!hit) return;
      /* حارس القاعدة: الموديل لازم ينسخ قاعدة الدرس اللي اختاره — لو مش مطابقة، الرد مرفوض */
      const cat = recoCatalog();
      let rule = '';
      cat.forEach((s) => s.lessons.forEach((l) => { if (String(l.id) === String(hit.id) && s.k === hit.k) rule = l.rule; }));
      const norm = (t) => String(t || '').replace(/[\u064B-\u0652\u0670]/g, '').replace(/[«»"'’‘،؛:.,!?()\-]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!rule || norm(o.rule) !== norm(rule)) return;
      const seen = Array.isArray(S.recoSeen) ? S.recoSeen : [];
      if (seen.indexOf(hit.title) > -1) return;   /* مش هنكرر نفس التوصية */
      S.reco = { d: todayKey(), sig: recoSig(), title: hit.title, k: hit.k, id: hit.id, line: o.line, at: Date.now() };
      S.recoSeen = seen.concat([hit.title]).slice(-4);
      save();
      try { if (route && route.name === 'home') render(); } catch (e) {}
    }).catch(() => { RECO_BUSY = 0; });
  } catch (e) { RECO_BUSY = 0; }
}
function homeRecoCard() {
  const m = (function () { try { return recoFresh(); } catch (e) { return null; } })();
  if (m) {
    return `<div class="card" style="margin-top:12px;padding:14px 15px">
      <div class="between"><b style="font-size:13px">التوصية</b><span class="kbd">من اللي بتغلط فيه</span></div>
      <div class="row" style="gap:9px;align-items:flex-start;margin-top:8px">
        <span class="lead" style="width:34px;height:34px;border-radius:11px;background:${mdSkillBg(m.k)};color:${mdSkillColor(m.k)};flex:none">${ico((SKMETA[m.k] || {}).ic || 'bolt', 17)}</span>
        <span class="grow" style="min-width:0"><b style="font-size:14px;display:block">${bdi(m.title)}</b><span class="kbd" style="display:block;line-height:1.8">${bdi(m.line)}</span></span>
      </div>
      <button class="btn primary full" style="margin-top:11px;padding:13px" data-sklesson="${m.k}:${m.id}">${ico('play', 16)} افتح الدرس</button>
    </div>`;
  }
  let t = null;
  try { t = nextTarget(); } catch (e) { return ''; }
  if (!t) return '';
  const w = skillWeakest();
  const done = (t.k === 'word' && wordsFinished());
  const name = done ? 'جلسة قراءة' : t.title;
  const action = done ? 'data-skgo="read"' : (t.id !== '' ? `data-sklesson="${t.k}:${t.id}"` : `data-skgo="${t.k}"`);
  return `<div class="card" style="margin-top:12px;padding:14px 15px">
    <div class="between"><b style="font-size:13px">التوصية</b><span class="kbd">${done ? 'الخطوة الجاية' : 'أقل مهارة اتشغلت'}</span></div>
    <div class="row" style="gap:9px;align-items:center;margin-top:8px">
      <span class="lead" style="width:34px;height:34px;border-radius:11px;background:${mdSkillBg(t.k)};color:${mdSkillColor(t.k)};flex:none">${ico((SKMETA[t.k] || {}).ic || 'bolt', 17)}</span>
      <span class="grow" style="min-width:0"><b style="font-size:14px;display:block">${bdi(done ? name : (SKMETA[t.k] || {}).name || name)}</b><span class="kbd" style="display:block;line-height:1.7">${bdi(done ? skillWhy(w) : (t.title ? 'الدرس: ' + t.title + ' — ' : '') + skillWhy(w))}</span></span>
    </div>
    <button class="btn primary full" style="margin-top:11px;padding:13px" ${action}>${ico('play', 16)} ${done ? 'افتح دروس القراءة' : 'افتح الدرس'}</button>
  </div>`;
}
/* ---------- home ---------- */
/* ===== B7: التوصية من السبع مهارات على أضعف مهارة — وعمرها ما تقول «مفيش حاجة» =====
   شكوى المستخدم: الرئيسية بتقول «مفيش حاجة مستحقة» وهو لسه عنده مهارات. الحساب هنا من
   أرقامه الحقيقية: تغطية دروس المهارة + دقتها + بقالها قد إيه ما اتشغلتش. */
const SKILL_ORDER = ['word', 'grammar', 'listen', 'read', 'write', 'pron', 'speak'];
function skillAccPct(k) { const st = (S.sk && S.sk[k]) || {}; return st.n ? Math.round(((st.ok || 0) / st.n) * 100) : null; }
function skillNeed(k) {
  /* b32: الدقة خرجت من المعادلة نهائي — الاختيار من التغطية والإهمال بس،
     واللي بيقترح الدرس بالاسم هو الموديل (recoKick). */
  let cov = 0;
  try {
    const l = skillLessonList(k);
    const d = l.filter((x) => x.done).length;
    cov = l.length ? Math.round((d / l.length) * 100) : 0;
  } catch (e) { cov = 0; }
  const acc = skillAccPct(k);   /* للعرض الداخلي بس — مش داخل الاختيار */
  const st = (S.sk && S.sk[k]) || {};
  const last = st.last || 0;
  const days = last ? Math.max(0, Math.floor((Date.now() - last) / 86400000)) : 99;
  const neglect = Math.min(30, days * 3);
  return { k: k, need: Math.round((100 - cov) * 0.8 + neglect * 0.2), cov: cov, acc: acc, days: days };
}
function skillWeakest() {
  const all = SKILL_ORDER.map(skillNeed).sort((a, b) => (b.need - a.need) || (SKILL_ORDER.indexOf(a.k) - SKILL_ORDER.indexOf(b.k)));
  const top = all[0];
  if (!top) return null;
  let list = [];
  try { list = skillLessonList(top.k) || []; } catch (e) { list = []; }
  const nx = list.filter((l) => !l.done)[0] || list[0] || null;
  const wordsLeft = WORDS.filter((w) => !S.words[w.id]).length;
  return { k: top.k, name: (SKMETA[top.k] || {}).name || top.k, id: nx ? nx.id : '', title: nx ? nx.title : '',
    need: top.need, cov: top.cov, acc: top.acc, days: top.days, wordsLeft: wordsLeft };
}
/* خلصت الكلمات = مفيش كلمة جديدة فاضلة أو دروس المفردات كلها خلصت */
function wordsFinished() {
  try { return WORDS.filter((w) => !S.words[w.id]).length === 0; } catch (e) { return false; }
}
function skillWhy(w) {
  if (!w) return '';
  if (w.k === 'word' && wordsFinished()) return 'خلصت الكلمات، الأفضل دلوقتي جلسة قراءة';
  const bits = [];
  if (w.cov > 0) bits.push('شغّلت ' + fmt(w.cov) + '٪ من دروسها');
  if (!w.cov) bits.push('لسه ما فتحتش دروسها');
  if (w.cov > 0 && w.days >= 7) bits.push('بقالها فترة محتاجة شغل');
  if (w.days >= 99) bits.push('أول مرة تفتحها');
  else if (w.days > 6) bits.push('بقالك ' + fmt(w.days) + ' يوم بعيد عنها');
  return bits.join(' · ');
}
function nextTarget() {
  const w = skillWeakest();
  if (!w) return null;
  return { k: w.k, id: w.id, title: w.title, skill: w.name, why: skillWhy(w) };
}

function mdn(n) { return String(n).replace(/\u066C/g, '').replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)); }
function mdRing(pct, size, stroke, color, track) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex:none">`
    + `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track || 'rgba(255,255,255,.25)'}" stroke-width="${stroke}"/>`
    + `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color || '#fff'}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct / 100)).toFixed(1)}"/></svg>`;
}
const MD_SK = [['word', '#5B34E8', 'var(--primary-soft)'], ['grammar', '#2B7FE0', 'var(--info-soft)'], ['listen', '#0E7C7C', '#E2F2F2'], ['read', '#0E9F6E', '#E7F3EA'], ['write', '#8A5800', '#F8EFDC'], ['pron', '#D93B5C', '#FBE9F0'], ['speak', '#8A5800', '#FBEDE6']];
function mdSkillColor(k) { const f = MD_SK.find((x) => x[0] === k); return f ? f[1] : 'var(--primary)'; }
function mdSkillBg(k) { const f = MD_SK.find((x) => x[0] === k); return f ? f[2] : 'var(--primary-soft)'; }

/* أقرب كلمة للإتقان — عشان السطر يقول رقم حقيقي بدل وعد ثابت */
function closestToMastery() {
  let best = null;
  for (const w of WORDS) {
    const st = S.words[w.id]; if (!st) continue;
    const m = mrec(st);
    if (m.recall >= MASTERY.recall && m.produce >= MASTERY.produce && m.box >= MASTERY.box) continue;
    const score = Math.min(m.recall, MASTERY.recall) / MASTERY.recall + Math.min(m.produce, MASTERY.produce) / MASTERY.produce;
    if (!best || score > best.score) best = { w: w, m: m, score: score };
  }
  return best;
}
/* سطر جلسة النهاردة: كل كلمة فيه بتتحسب من الحالة الحقيقية */
function homeSessionLine(todayN, dueN, leftN, answersN) {
  const ans = (answersN == null) ? todayN : answersN;
  if (!todayN) return dueN
    ? 'عندك ' + fmt(dueN) + ' كلمة مستحقة من قبل، وهدف النهاردة ' + fmt(S.goal) + ' كلمة'
    : 'لسه مابدأتش النهاردة — هدفك ' + fmt(S.goal) + ' كلمة';
  if (todayN >= S.goal) {
    /* B7: ممنوع «مفيش حاجة» — لازم يقول الخطوة الجاية من السبع مهارات */
    const rec = (typeof skillWeakest === 'function') ? skillWeakest() : null;
    const tail = rec ? (rec.k === 'word' && wordsFinished()
      ? ' · خلصت الكلمات، الأفضل دلوقتي جلسة قراءة'
      : ' · أضعف مهارة عندك ' + rec.name + ' — درس واحد النهاردة') : '';
    return 'خلصت هدف النهاردة · عملت ' + fmt(ans) + ' إجابة' + (dueN ? ' · فاضل ' + fmt(dueN) + ' مستحقة' : '') + tail;
  }
  return 'فاضل ' + fmt(leftN) + ' كلمة على هدف النهاردة · عملت ' + fmt(ans) + ' إجابة' + (dueN ? ' · و' + fmt(dueN) + ' مستحقة' : '');
}
/* ===== سطر جلسة النهاردة =====
   بيتصاغ من أرقام الجلسة الحقيقية: الموديل بيصيغه لو متاح، ومن غير موديل بيتجمّع من نفس
   الأرقام بجملة واحدة صادقة — مفيش جملة ثابتة بتتعرض كأنها قراءة لحالتك. */
/* ===== b32: خطة النهاردة من اللي مستحق فعلًا =====
   مش رقم ثابت: المستحق + الجديد اللي يناسبه، ومعه عدد اللي في دفتر الأخطاء واللي على وشك تنسى. */
function wordsTouchedToday() {
  try {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const t0 = d.getTime();
    let n = 0;
    Object.keys(S.words || {}).forEach((id) => { const s = S.words[id]; if (s && Number(s.last || 0) >= t0) n++; });
    return n;
  } catch (e) { return 0; }
}
function staleWords() {
  let n = 0;
  try {
    const now = Date.now(), t = todayKey();
    Object.keys(S.words || {}).forEach((id) => {
      const s = S.words[id]; if (!s) return;
      const m = mrec(s);
      if (m.reps > 0 && m.last && (now - Number(m.last)) > 7 * 86400000 && !(m.due <= t)) n++;
    });
  } catch (e) {}
  return n;
}
function todayPlan() {
  const due = dueWords().length;
  const mistakes = (typeof bookCount === 'function') ? bookCount() : 0;
  const stale = staleWords();
  const cap = Math.max(1, Number(S.goal) || 20);
  const fresh = Math.max(0, Math.min(12, cap - due));
  return { due: due, mistakes: mistakes, stale: stale, fresh: fresh, cap: cap, target: due + fresh };
}
function homeLineNums() {
  const todayN = studiedToday();
  return {
    today: todayN, words: wordsToday(), goal: S.goal, left: Math.max(0, S.goal - wordsToday()), over: Math.max(0, wordsToday() - S.goal),
    mastered: (typeof masteredCount === 'function') ? masteredCount() : 0,
    started: Object.keys(S.words || {}).length,
    due: (typeof dueWords === 'function') ? dueWords().length : 0,
    streak: S.streak || 0
  };
}
function homeLineLocal() {
  const n = homeLineNums();
  /* نفس الحساب اللي 5.324 نشره (homeSessionLine) — الأساس لما الموديل مش متاح */
  try { if (typeof homeSessionLine === 'function') return homeSessionLine(n.words, n.due, n.left, n.today); } catch (e) {}
  return n.today ? 'عملت ' + fmt(n.today) + ' إجابة النهاردة وهدفك ' + cnt(n.goal, 'word') + ' جديدة.' : 'لسه مابدأتش النهاردة — هدفك ' + cnt(n.goal, 'word') + '.';
}
let HOME_LINE_BUSY = 0;
/* ===== B4: السطر مايقولش «خلصت» والهدف لسه ما اتحققش =====
   عيب على اللايف: السطر قال «خلصت كلمات النهاردة كله وزيادة» و studiedToday = ١٠ والهدف ٢٠.
   الحرس بيقارن كلام السطر بالأرقام نفسها: ادعاء إتمام والهدف لسه فاضل = مرفوض، والبديل
   هو السطر المحلي اللي بيتولّد من الأرقام. */
/* حرس المقياس: الرقم اللي جنب كلمة «كلمة» لازم يكون عدد كلمات، مش عدد إجابات.
   لو الهدف 20 والإجابات 40 والسطر قال «40 من 20 كلمة» — رقم مستحيل، والسطر يترفض. */
function lineWordsOk(txt, n) {
  const t = String(txt || '');
  const m = t.match(/([0-9]+)\s*(?:من|\/)\s*([0-9]+)\s*كلمة/);
  if (m) {
    const a = +m[1], b = +m[2];
    if (b === +n.goal && a === +n.today && +n.words !== +n.today) return false;   /* إجابات مقارنة بهدف كلمات */
    if (a > b) return false;                                                        /* مستحيل */
  }
  return true;
}

function homeLineOk(txt, n) {
  const t = String(txt || '');
  if (!t.trim()) return false;
  const claimsDone = /(خلصت|كملت|أنهيت|انهيت|ختمت)/.test(t);
  const claimsOver = /(وزيادة|وزياده|أكتر من الهدف|اكتر من الهدف)/.test(t);
  if (n.left > 0 && (claimsDone || claimsOver)) return false;
  if (n.left === 0 && /(فاضل|لسه م|لسه ما)/.test(t)) return false;
  /* «مفيش كلمات» وفيه كلمات اتعلمت النهاردة = تناقض صريح */
  if (+n.words > 0 && /مفيش/.test(t) && /كلم/.test(t)) return false;
  if (!lineWordsOk(t, n)) return false;
  return true;
}

/* نسخة سطر الهيرو المخزّن: أي سطر بنسخة أقدم بيتشال ويتولّد من جديد */
const HOME_LINE_V = 2;
function homeLineKick() {
  const t = todayKey();
  if (S.homeLine && S.homeLine.d === t) return;
  if (HOME_LINE_BUSY) return;
  if (typeof aiOnline !== 'function' || !aiOnline()) return;
  HOME_LINE_BUSY = 1;
  const n = homeLineNums();
  const msg = 'TASK: one line for the learner home screen, Egyptian colloquial Arabic, max 14 words. '
    + 'Facts (use ONLY these numbers, invent nothing): today ' + n.today + ' words, daily goal ' + n.goal + ' words, left ' + n.left + ', over ' + n.over + ', mastered ' + n.mastered + ', started ' + n.started + ', due for review ' + n.due + ', streak days ' + n.streak + '. '
    + 'Say what today actually looks like and one next step. No greeting, no praise, no emoji, no numbers that are not above.';
  aiQueue(() => aiCall(coachMsgs(msg), { timeout: 12000, maxTokens: 90 }), 0).then((raw) => {
    HOME_LINE_BUSY = 0;
    const clean = String(raw || '').replace(/```/g, '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length > 160) return;
    const allowed = [n.today, n.goal, n.left, n.over, n.mastered, n.started, n.due, n.streak].map((x) => String(x));
    const nums = clean.match(/[0-9٠-٩]+/g) || [];
    if (nums.some((x) => allowed.indexOf(mdn(x)) < 0)) return;   /* رقم مش في المعطيات = مرفوض */
    if (!homeLineOk(clean, n)) return;   /* B4: كلام يخالف الأرقام = مرفوض، والسطر المحلي بياخد مكانه */
    if (!lineWordsOk(clean, n)) return;  /* رقم إجابات جنب «كلمة» = مرفوض */
    S.homeLine = { d: t, txt: clean, v: HOME_LINE_V };
    save();
    try { if (route && route.name === 'home') render(); } catch (e) {}
  }).catch(() => { HOME_LINE_BUSY = 0; });
}
/* اسم مختلف عن homeLine المحلي في screenHome (5.324) — كان بيحصل تعارض اسم */
function homeLineGen() {
  const t = todayKey();
  const c = S.homeLine;
  if (c && c.d === t && c.txt) {
    /* الحرس عند العرض مش عند التخزين بس: الكتابة بتحصل مرة، والعرض كل مرة.
       سطر قديم وحش متخزّن عند المستخدم لازم يتشال من هنا، مش يفضل معروض للأبد. */
    let okLine = false;
    let nn = null;
    try { nn = homeLineNums(); okLine = (c.v === HOME_LINE_V) && homeLineOk(c.txt, nn) && lineWordsOk(c.txt, nn); } catch (e) { okLine = false; }
    if (okLine) return bdi(c.txt);
    try { delete S.homeLine; save(); } catch (e) {}
    homeLineKick();
    return bdi(homeLineLocal());
  }
  homeLineKick();
  return bdi(homeLineLocal());
}

/* حالات الهيرو التلاتة — دالة نقية عشان تتست بالسلوك مش بالنص */
function heroLines(s) {
  const wordsN = +s.wordsN || 0, goal = +s.goal || 0, todayN = +s.todayN || 0;
  const nearM = s.nearM;
  const nearOk = !!(nearM && (nearM.m.recall || 0) >= 1);
  if (!wordsN) return { big: 'هدفك النهاردة ' + fmt(goal) + ' كلمة', sub: '' };
  if (s.goalMet) return { big: 'خلصت هدف النهاردة ✓', sub: 'عملت ' + fmt(todayN) + ' إجابة · هدفك ' + fmt(goal) + ' كلمة' };
  return { big: fmt(wordsN) + ' من ' + fmt(goal) + ' كلمة', sub: nearOk ? ('أقرب كلمة للاتقان: ' + nearM.w.en) : '' };
}
function screenHome() {
  const todayN = studiedToday();
  const wordsN = wordsToday();   /* لازم قبل أي استخدام — كان معرّف بعد leftN وده كان بيكسر الرسم (شاشة بيضا) */
  /* الرقم الكبير = اللي وصل للإتقان، مش عدد اللي شافه */
  const dueN = dueWords().length;
  const leftN = Math.max(0, S.goal - wordsN);
  const nearM = closestToMastery();
  const masteredN = (typeof masteredCount === 'function') ? masteredCount() : 0;
  /* b32: الخطة من المستحق فعلًا، والتقدم محسوب على الخطة نفسها */
  const plan = (function () { try { return todayPlan(); } catch (e) { return { due: dueN, mistakes: 0, stale: 0, fresh: Math.max(0, S.goal - dueN), cap: S.goal, target: Math.max(1, S.goal) }; } })();
  const planDone = wordsTouchedToday();
  const goalPct = clamp(Math.round((planDone / Math.max(1, plan.target)) * 100), 0, 100);
  const learned = Object.keys(S.words).length;
  const goalMet = planDone > 0 && planDone >= plan.target;
  const heroBig = plan.due
    ? fmt(plan.due) + ' كلمة مستحقة'
    : (plan.fresh ? fmt(plan.fresh) + ' كلمة جديدة النهاردة' : 'كمّل من حيث وقفت');
  /* الأرقام كلها في الشرائح فوق — السطر هنا بيقول الخطوة الجاية بس، مفيش تكرار */
  const heroSub = plan.due
    ? (plan.fresh ? 'وبعدها ' + fmt(plan.fresh) + ' كلمة جديدة' : 'مراجعة النهاردة كلها')
    : (plan.fresh ? 'من كلمات جديدة لسه ما شفتهاش' : 'من اللي خلصته قبل كده');

  /* ممنوع نعرض جزء من الإيميل — لو مفيش اسم بنقوله «صاحب الحساب» */
  const shown = name || 'صاحب الحساب';
  const live = RUN && !RUN.done && RUN.steps && RUN.steps.length;
  /* جلسة النهاردة بقت بتتعاش بعد الريلود — فالزرار لازم يعرف إن فيه جلسة مفتوحة */
  const liveSess = !!(sess && sess.q && sess.q.length && sess.i < sess.q.length);
  const tgt = live ? null : nextTarget();
  const unitsDone = passedCount();
  /* B8: «٠ من ٤٠» كان بيقف على صفر لأن اللي بيتقاس هو «الوحدة عدّت بالكامل».
     الوحدة بتتحسب «بدأت» أول ما أي كلمة فيها تتدرس — فالرقم بيتحرك مع شغله فعلًا. */
  const unitsStarted = (() => {
    let k = 0;
    try {
      UNITS.forEach((u) => { if (unitPassed(u.id) || (u.words || []).some((id) => S.words && S.words[id])) k++; });
    } catch (e) {}
    return k;
  })();
  /* الوحدة اللي المستخدم بدأها ولسه مخلّصهاش — الزرار يكمّلها مش يبدأ من الأول */
  /* B17: الوحدة اللي فيها شغل (بأقسامها أو بكلماتها) هي «كمّلها» — مش «ابدأ وحدة ١» وهو بدأ ٢ */
  const nextUnitInfo = (() => {
    const started = UNITS.find((u) => {
      const st = uState(u.id);
      if (st.passed) return false;
      if (unitSections(u).some((k) => st[k])) return true;
      return (u.words || []).some((id) => S.words && S.words[id]);
    });
    if (started) return { u: started, started: true };
    const fresh = UNITS.find((u) => !unitPassed(u.id)) || null;
    return fresh ? { u: fresh, started: false } : null;
  })();
  const nextUnit = nextUnitInfo ? nextUnitInfo.u : null;
  const nextUnitN = nextUnit ? (UNITS.findIndex((u) => u.id === nextUnit.id) + 1) : 0;
  const dq = dueWords().length;
  const dw = dailyWord();
  const today = new Date().toLocaleDateString('ar-EG-u-nu-arab', { weekday: 'long', day: 'numeric', month: 'long' }).replace('،', '');
  const stepNow = live ? Math.min(RUN.i + 1, RUN.steps.length) : 0;
  const stepAll = live ? RUN.steps.length : 0;
  const planPct = Math.round((unitsDone / UNITS.length) * 100);

  return `<div class="screen">
    <div class="md">
    <div class="head">
      <div class="l">
        <div class="avatar">${name ? name.slice(0, 1) : ico('user', 20)}</div>
        <div style="min-width:0">
          <div class="h3">أهلاً، ${shown}</div>
          <div class="sub">${today}</div>
        </div>
      </div>
      <div class="row" style="gap:8px">
        <span class="chip amber">${ico('fire', 15)} ${S.streak ? fmt(S.streak) + ' يوم' : 'لسه'}</span>
        <button class="iconbtn solid" aria-label="الإعدادات" data-go="settings">${ico('gear', 19)}</button>
      </div>
    </div>

    <div class="homehero" style="background:linear-gradient(165deg,#6A45F0,#5B34E8 55%,#4A22D0);border-radius:var(--r);padding:16px;color:#fff;box-shadow:0 20px 34px -24px rgba(91,52,232,.95)">
      <div class="row" style="justify-content:space-between;gap:10px">
        <span style="font-size:12px;font-weight:600;color:rgba(255,255,255,.85)">جلسة النهاردة${live ? ' · جولة أولى ' + fmt(stepNow) + ' / ' + fmt(stepAll) : ''}</span>
        <span class="chip" style="height:26px;background:rgba(255,255,255,.18);border:0;color:#fff;font-size:11.5px;padding:0 10px">${ico('clock', 13)} ${cnt(Math.max(3, Math.round(plan.target / 2.5)), 'min')}</span>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">
        <span class="chip" style="height:25px;background:rgba(255,255,255,.16);border:0;color:#fff;font-size:11px;padding:0 9px">مستحقة ${fmt(plan.due)}</span>
        ${plan.mistakes ? `<span class="chip" style="height:25px;background:rgba(255,255,255,.16);border:0;color:#fff;font-size:11px;padding:0 9px">دفتر الأخطاء ${fmt(plan.mistakes)}</span>` : ''}
        ${plan.stale ? `<span class="chip" style="height:25px;background:rgba(255,255,255,.16);border:0;color:#fff;font-size:11px;padding:0 9px">هتنساها ${fmt(plan.stale)}</span>` : ''}
      </div>
      <div class="row" style="gap:12px;margin-top:6px;align-items:center">
        <div class="grow">
          <div style="font-size:20px;font-weight:700;line-height:1.36">${heroBig}</div>
          <div style="font-size:12.5px;color:rgba(255,255,255,.85);margin-top:2px">${heroSub}</div>
        </div>
        <div style="text-align:center"><div style="position:relative;width:72px;height:72px;margin:0 auto">
          ${mdRing(goalPct, 72, 7, '#fff', 'rgba(255,255,255,.24)')}
          <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Cairo';font-size:13px;font-weight:700"><span>${fmt(goalPct)}%</span></div>
        </div><div class="kbd" style="color:rgba(255,255,255,.9);margin-top:6px;font-size:11px">${fmt(planDone)} من ${fmt(plan.target)} النهاردة</div></div>
      </div>
      <div class="bar on-dark" style="margin:12px 0"><i style="width:${goalPct}%"></i></div>
      <button class="btn white" style="height:50px;border-radius:15px;font-size:15.5px;width:100%" ${(live || liveSess) ? 'id="resumeBtn"' : 'data-startsession="1"'}>${(live || liveSess) ? 'كمّل جلستك' : 'ابدأ جلسة النهاردة'} ${ico('arrow', 19)}</button>
    </div>

    ${homeRecoCard()}

    <div class="grid2" style="margin-top:12px">
      <button class="card" data-go="skills" style="padding:14px 16px;text-align:right;font-family:inherit;color:inherit;cursor:pointer;grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%">
        <div style="min-width:0;flex:1">
          <div class="row" style="gap:8px;align-items:center"><span class="lbl">خطة A1</span><span class="chip" style="height:24px;font-size:11px;padding:0 9px">${fmtLat(UNITS.length)} وحدة</span></div>
          <div style="font-size:22px;font-weight:600;letter-spacing:.3px;margin-top:6px;line-height:1.45">${(unitsDone || nextUnitN > 1) ? 'خلصت ' + fmtLat(unitsDone) + ' من ' + fmtLat(UNITS.length) + ' وحدة' : (nextUnitN ? ((nextUnitInfo && nextUnitInfo.started) ? 'افتح وحدة ' : 'ابدأ وحدة ') + fmt(nextUnitN) : 'خلصت كل الوحدات')}<br><span class="sub" style="font-size:12.5px;margin:0;font-weight:400;letter-spacing:0">${unitsDone ? 'فاضل ' + fmtLat(UNITS.length - unitsDone) + ' وحدة على الخطة كاملة' : (nextUnitN ? 'وحدة ' + fmt(nextUnitN) + ' وخطة A1' : 'خطة A1 خلصت')}</span></div>
        </div>
        <div style="position:relative;width:64px;height:64px;flex:none">
          ${mdRing(planPct, 64, 7, 'var(--violet)', 'var(--track)')}
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Cairo';line-height:1.05;text-align:center">
            <b style="font-size:10.5px;font-weight:800;line-height:1.25">${fmtLat(unitsStarted)} من ${fmtLat(UNITS.length)}</b>
            <span style="font-size:9.5px;font-weight:700;opacity:.75">بدأت</span>
          </div>
        </div>
      </button>
    </div>

    <div class="sect" style="margin:16px 0 8px"><span class="st">المهارات</span><button class="sl" style="border:0;background:none;font-family:inherit;cursor:pointer;font-size:12.5px;font-weight:600;color:var(--primary);min-height:44px;padding:0 8px;display:inline-flex;align-items:center;gap:4px" data-go="skills">كل المهارات ${ico('chev', 13)}</button></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${Object.keys(SKMETA).map((k) => `<button class="chip" style="font-size:12.5px;font-family:inherit;cursor:pointer" data-skgo="${k}"><span class="dot" style="background:${mdSkillColor(k)}"></span>${SKMETA[k].name}</button>`).join('')}
    </div>



    <div class="card" style="margin-top:12px;padding:13px 14px">
      <div class="row" style="justify-content:space-between">
        <div class="lbl">كلمة النهاردة${dw.ta ? ' · ' + dw.ta : ''}</div>
        <button class="iconbtn" style="width:32px;height:32px;border-radius:10px;background:var(--sunken);color:var(--ink2)" aria-label="اسمع الكلمة" data-say="${dw.en}">${ico('vol', 17)}</button>
      </div>
      <div class="en" style="font-size:26px;font-weight:700;letter-spacing:-.3px;margin-top:2px">${dw.en}</div>
      <div style="font-size:15px;font-weight:600">${dw.ar}</div>
      ${(PRON_VISIBLE && dw.pr) ? `<div class="sub">${dw.pr}</div>` : ''}
    </div>

    ${bookCount() ? `<button class="card" style="margin-top:10px;padding:12px 14px;width:100%;display:flex;align-items:center;gap:10px;text-align:right;font-family:inherit;color:inherit;cursor:pointer" data-go="book">
      <span class="lead" style="width:34px;height:34px;border-radius:11px;background:var(--danger-soft);color:var(--danger)">${ico('book', 17)}</span>
      <span class="grow"><b style="font-size:14px">دفتر الأخطاء</b><span class="sub" style="display:block">${cnt(bookCount(), 'mistake')} محفوظة</span></span>
      ${ico('chev', 16)}
    </button>` : ''}

    <p class="sub" style="text-align:center;margin:14px 0 6px;font-size:11.5px">التقدم محفوظ على جهازك وبيتزامن مع حسابك · يشتغل أوفلاين<br><span class="en">Learn English</span> · النسخة <span class="en" dir="ltr">${APP_VER}</span></p>
  </div></div>`;
}

/* ---------- تقدمي (merged into home) ---------- */
function progressCard() {
  const boxes = [0, 0, 0, 0, 0, 0];
  Object.values(S.words).forEach((w) => { boxes[clamp(w.box, 0, 5)]++; });
  const started = Object.keys(S.words).length;
  const mastered = boxes[4] + boxes[5];
  const working = boxes[1] + boxes[2] + boxes[3];
  const fresh = boxes[0];
  const pctOf = (n) => (started ? Math.round((n / started) * 100) : 0);
  const heat = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    const n = S.days[k] || 0;
    heat.push(`<i class="${n >= 10 ? 'on' : n > 0 ? 'mid' : ''}" title="${k}"></i>`);
  }
  const earned = BADGES.filter((b) => b.test());
  const chips = earned.length
    ? earned.slice(0, 5).map((b) => `<span class="bchip on" title="${b.desc}">${ico(b.icon, 13)}<b>${b.name}</b></span>`).join('')
      + (earned.length > 5 ? `<span class="bchip">+${fmt(earned.length - 5)}</span>` : '')
    : `<span class="kbd">لسه مفيش إنجازات — خلّص أول جلسة وهيتفتح أول واحد</span>`;
  return `<div class="card" style="padding:16px;margin-top:12px">
    <div class="between"><b style="font-size:13.5px">تقدمي</b><span class="kbd">${fmt(started)} بدأتها <i class="csep">|</i> ${fmt(mastered)} متقنة</span></div>

    <div class="between" style="margin-top:14px;font-size:11.5px;font-weight:800;color:var(--ink2)"><span>آخر 28 يوم</span><span>${fmt(S.days[todayKey()] || 0)} إجابة النهاردة</span></div>
    <div class="heat" style="margin-top:8px">${heat.join('')}</div>

    <div class="between" style="margin-top:16px;font-size:11.5px;font-weight:800;color:var(--ink2)"><span>توزيع الحفظ</span><span>${cnt(started, 'word')}</span></div>
    <div class="stack" style="margin-top:8px">
      <i style="width:${pctOf(mastered)}%;background:linear-gradient(90deg,var(--mint),var(--mint2))"></i>
      <i style="width:${pctOf(working)}%;background:var(--sky)"></i>
      <i style="width:${pctOf(fresh)}%;background:var(--track2)"></i>
    </div>
    <div class="row" style="gap:12px;margin-top:9px;flex-wrap:wrap">
      <span class="kbd"><i class="lg" style="background:var(--mint)"></i> متقنة ${zeroDash(mastered)}</span>
      <span class="kbd"><i class="lg" style="background:var(--sky)"></i> بتراجع ${fmt(working)}</span>
      <span class="kbd"><i class="lg" style="background:var(--track2)"></i> جديدة ${fmt(fresh)}</span>
    </div>

    <div class="between" style="margin-top:16px;font-size:11.5px;font-weight:800;color:var(--ink2)"><span>الإنجازات</span><span>${fmt(earned.length)} من ${fmt(BADGES.length)}</span></div>
    <div class="brow">${chips}</div>
  </div>`;
}
function dailyWord() {
  const d = new Date();
  const seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  return WORDS[seed % WORDS.length];
}
function masteredCount() { return Object.values(S.words).filter((w) => masteryOf(w).mastered).length; }
/* ---------- session ---------- */
let sess = null;
const SESSKEY = 'a1_sess_v1';
function saveSess() {
  try {
    if (!sess) { localStorage.removeItem(SESSKEY); return; }
    const o = { ...sess };
    o.day = todayKey();
    o.qIds = (sess.q || []).map((w) => (w && w.id != null ? String(w.id) : null)).filter(Boolean);
    delete o.q;
    const raw = JSON.stringify(o);
    if (typeof Store !== 'undefined' && Store.kvSave) Store.kvSave(SESSKEY, raw); else localStorage.setItem(SESSKEY, raw);
  } catch (e) {}
}
function loadSess() {
  try {
    const raw = localStorage.getItem(SESSKEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || o.day !== todayKey()) return null;
    const q = (o.qIds || []).map((id) => BYID[id]).filter(Boolean);
    if (!q.length) return null;
    const out = { ...o, q };
    delete out.day; delete out.qIds;
    return out;
  } catch (e) { return null; }
}
function clearSess() { sess = null; try { localStorage.removeItem(SESSKEY); } catch (e) {} }
/* جلسة موضوع: محبوسة في الموضوع من أول كلمة لآخر كلمة (B16) */
function startTopicSession(name) {
  const d = topicSessionItems(name);
  if (!d.items.length) { toast('خلصت كلمات الموضوع ده'); return; }
  startSession({ mode: 'word', title: (WORDS.find((w) => w.t === name) || {}).ta || name, items: d.items, total: d.all.length, topic: name });
}
function startSession(deck) {
  let d = deck;
  if (!d) {
    const due = dueWords();
    const fresh = newWords(Math.max(6, S.goal - due.length));
    d = { mode: 'word', title: '', items: [...due.map((w) => ({ ...w, rev: true })), ...fresh.map((w) => ({ ...w, rev: false }))].slice(0, Math.max(10, S.goal)) };
  }
  if (!d.items.length) { toast('مفيش كلمات جديدة، خلصت كل الكلمات'); return; }
  /* rev = كلمة مستحقة للمراجعة. teach = أول لقاء. الجلسة بتعرف نوعها من الاتنين. */
  const items = (d.mode === 'word' || d.mode === 'book') ? d.items.map((w) => ({ ...w, teach: !S.words[w.id], rev: !!w.rev })) : d.items;
  const revN = items.filter((x) => x.rev).length;
  const newN = items.filter((x) => x.teach).length;
  const kind = revN && newN ? 'mixed' : (revN ? 'review' : 'learn');
  sess = { mode: d.mode, title: d.title || '', topic: d.topic || '', q: items, i: 0, combo: 0, xp: 0, right: 0, wrong: 0, verify: null, start: Date.now(), kind: kind, newN: newN, revN: revN, total: d.total || 0 };
  go('session');
  setTimeout(() => speak(sayOf(sess.q[0])), 320);
}

/* ===== مكان واحد لتوليد المشتتات =====
   القاعدة: استبعد نفس الكلمة، ونفس المعنى بالحرف، وأي معنى بيشارك كلمات دالة مع معنى الإجابة
   (زي «مساء الخير» و«مساء الخير بعد الظهر»). كل مسارات الاختيار بتستخدم الدالة دي. */
function arKeyWords(x) {
  return String(x == null ? '' : x).toLowerCase()
    .replace(/[()[\]{}\u060C,.:;!?«»"'\/\-–—]/g, ' ')
    .split(/\s+/).filter((t) => t && t.length > 1);
}

function pickDistractors(w, n, pool) {
  const take = (base) => {
    const out = [];
    const cand = shuffleIn(base.filter((x) => x && x.id !== w.id && x.en !== w.en && !sameMeaning(x.ar, w.ar)));
    for (const x of cand) {
      if (out.length >= n) break;
      /* مفيش تكرار معنا بين المشتتات نفسها (كلمتين معناها واحد = خيارين متطابقين) */
      if (out.some((o) => sameMeaning(o.ar, x.ar))) continue;
      out.push(x);
    }
    return out;
  };
  const local = take((pool && pool.length) ? pool : WORDS);
  if (local.length >= n) return local;
  const wide = take(WORDS);
  const seen = local.map((x) => x.id);
  return local.concat(wide.filter((x) => seen.indexOf(x.id) < 0)).slice(0, n);
}
/* سؤال المعنى الحقيقي — نتيجته هي اللي بتحرك الجدول. مفيش تقييم ذاتي في المنصة. */
function makeVerify(w) {
  /* مشتتات عشوائية من نفس الموضوع — مش أول كلمتين فيه */
  const pool = WORDS.filter((x) => x.t === w.t);
  const distract = pickDistractors(w, 2, pool);
  const opts = shuffleIn([w.ar].concat(distract.map((x) => x.ar)));
  return { w: w, opts: opts, a: opts.indexOf(w.ar), picked: null };
}
/* سؤال كارت الجلسة: كلمة → ٣ معاني من نفس الموضوع · مرجع → ٣ معاني من نفس القائمة.
   السؤال هو اللي بيحدد صح/غلط — مفيش زرار «فاكرها». */
function makeAsk(it, s, isWord) {
  if (isWord) { const v = makeVerify(it); return { key: String(it.id), w: it, opts: v.opts, a: v.a, picked: null }; }
  const pool = shuffleIn(((s && s.q) || []).filter((x) => x && x.ar && x.ar !== it.ar));
  const opts = shuffleIn([it.ar].concat(pool.slice(0, 2).map((x) => x.ar)));
  return { key: String(it.en), w: it, opts: opts, a: opts.indexOf(it.ar), picked: null };
}
function advanceSession(w, g, e) {
  const gain = [2, 5, 8, 12][g];
  if (g >= 2) {
    sess.combo++; sess.right++;
    if (bookHas(w.id) && bookRight(w.id)) { sess.graduated = (sess.graduated || 0) + 1; toast('خرجت من دفتر الأخطاء: ' + w.en); }
  } else {
    sess.combo = 0; sess.wrong++; sess.wrongList = sess.wrongList || []; sess.wrongList.push(w);
    try {
      const v = sess.verify || null;
      const said = v && v.picked != null ? optText(v.opts[v.picked]) : String((sess.typed) || '');
      bookAdd(w.id, { q: 'إيه معنى «' + (w.en || '') + '»؟', said: said, right: w.ar || w.en || '', kind: 'كلمة', reason: '' });
    } catch (e) { failNote('دفتر الأخطاء: اللي كتبه', e); }
  }
  const bonus = Math.min(sess.combo, 5);
  sess.xp += gain + bonus;
  addXp(gain + bonus);
  if (g >= 2) { sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
  addStudy(1);
  if (e) xpfly(e, gain + bonus);
  sess.verify = null;
  sess.i++;
  render();
  if (sess.i < sess.q.length) setTimeout(() => speak(sayOf(sess.q[sess.i])), 260);
}
function screenSession() {
  if (!sess) {
    const due = dueWords().length, fresh = Math.max(0, S.goal - due);
    return `<div class="screen">
      <p class="h1">جلسة جديدة</p>
      <p class="sub">كلمات مستحقة من مراجعتك + كلمات جديدة</p>
      <div class="hero" style="margin-top:16px;padding:22px;text-align:center">
        <div class="glow"></div>
        <div style="position:relative">
          <div style="display:inline-grid;place-items:center;width:64px;height:64px;border-radius:22px;background:var(--tint-mint);border:1px solid var(--tint-mint-line);color:var(--mint)">${ico('target',30)}</div>
          <p style="font-family:Manrope;font-size:40px;font-weight:800;letter-spacing:1.5px;margin:12px 0 2px">${fmtLat(Math.max(10, S.goal))}</p>
          <p class="sub" style="margin:0">كلمة جديدة في هدف النهاردة</p>
        </div>
        <div class="mini" style="margin-top:18px">
          <div class="m"><b>${fmt(due)}</b><span>مستحقة</span></div>
          <div class="m"><b>${fmt(fresh)}</b><span>جديدة</span></div>
          <div class="m"><b>${fmt(S.streak)}</b><span>ستريك</span></div>
        </div>
        <button class="btn primary full" id="startBtn" style="margin-top:18px">يلا نبدأ</button>
      </div>
      <div class="card" style="padding:16px;margin-top:12px">
        <b style="font-size:13px">إزاي الجلسة بتشتغل</b>
        <div class="steps" style="margin-top:10px">
          <div class="step"><i>١</i><span>أول مرة تشوف الكلمة، بنعرضها بالمعنى والنطق، والنطق بيشتغل لوحده</span></div>
          <div class="step"><i>٢</i><span>جلسة الكلمات الجديدة تعليم بس — مفيش أسئلة فيها. الأسئلة في المراجعة بعد ما الكلمة تعدّي عليها فترة</span></div>
          <div class="step"><i>٣</i><span>وفي المراجعة لو غلطت، بطاقة التعليم ترجع لك في نفس الجلسة، وبعدها السؤال تاني</span></div>
        </div>
      </div>
      <div class="card" style="padding:16px;margin-top:12px">
        <div class="between"><b style="font-size:13px">محتاج مراجعة سريعة؟</b></div>
        <div class="row" style="gap:9px;margin-top:11px">
          <button class="btn ghost" data-go="words" style="flex:1;font-size:12.5px">المواضيع</button>
          <button class="btn ghost" data-go="refs" style="flex:1;font-size:12.5px">المراجع</button>
        </div>
      </div>
    </div>`;
  }
  if (sess.i >= sess.q.length) return screenSummary();
  const it = sess.q[sess.i];
  const isWord = sess.mode === 'word' || sess.mode === 'book';
  const st = isWord ? wstate(it.id) : null;
  const label = sess.mode === 'book' ? 'دفتر الأخطاء' : sess.kind === 'review' ? 'مراجعة تذكر' : sess.kind === 'mixed' ? 'تعليم + مراجعة' : 'تعليم جديد';
  /* كل كارت غير التعليم بيسأل سؤال حقيقي — السؤال هو المقياس الوحيد */
  const askKey = isWord ? String(it.id) : String(it.en);
  if (!it.teach && !(isWord && sess.mode === 'book' && bookNeedsProduce(it)) && (!sess.ask || sess.ask.key !== askKey)) sess.ask = makeAsk(it, sess, isWord);
  return `<div class="screen" style="min-height:calc(100dvh - 96px);padding-bottom:8px;display:flex;flex-direction:column">
    <div class="between" style="margin-bottom:10px">
      <span class="chip">${sess.kind === 'learn' ? 'كلمة' : 'كارت'} ${fmt(sess.i + 1)} من ${fmt(sess.q.length)}</span>
      <span class="chip ${it.teach ? 'pill-grad' : ''}">${it.teach ? 'كلمة جديدة' : label}</span>
      <span class="chip" style="background:var(--tint-amber);color:var(--on-amber);border-color:var(--tint-amber-line)">${ico('fire',12)} ${fmt(sess.combo)}</span>
    </div>
    <div style="height:6px;border-radius:999px;background:var(--track);overflow:hidden;margin-bottom:14px">
      <i style="display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--violet),var(--mint));width:${(sess.i / sess.q.length) * 100}%;transition:width .4s"></i>
    </div>
    <div style="flex:1;display:flex;flex-direction:column;min-height:0;padding-bottom:4px">
      ${it.teach ? `<div class="wcard" id="card" style="flex:0 0 auto;margin:auto 0;display:flex;flex-direction:column;justify-content:center;gap:10px">
        <div class="kbd" style="margin-bottom:2px;font-weight:800">اتعلمها الأول</div>
        <div class="enw en">${it.en}${wHint(it)}</div>
        <div class="arw">${it.ar}</div>
        ${it.pr ? `<div class="prw">${it.pr}</div>` : ''}
        ${it.note ? `<div class="hint">${it.note}</div>` : ''}
        ${wEx(it)}
        <button class="btn primary full" data-teachdone="1" style="margin-top:8px;padding:15px">فهمتها — كمّل</button>
      </div>` : (isWord && sess.mode === 'book' && bookNeedsProduce(it) ? `<div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:16px">
        <div class="enw en" style="text-align:center;margin-bottom:12px">${it.en}</div>
        <div class="lbl" style="margin-bottom:8px">تعرفها كويس — اكتبها بالإنجليزي من غير ما تبص</div>
        <input id="sprodIn" class="dictin en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the word…" style="width:100%">
        <button class="btn primary full" style="margin-top:10px;padding:13px" data-sprodcheck="1">تحقق</button>
      </div>` : `<div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:18px">
        <p class="kbd" style="text-align:center">${isWord ? 'إيه معنى الكلمة دي؟' : 'اختار الإجابة الصح'}</p>
        <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:8px 0 10px">${it.en}${wHint(it)}</div>
        <button class="spk" style="margin:0 auto 12px" aria-label="اسمع" data-say="${sayOf(it)}">${ico('vol', 18)}</button>
        <div class="col" style="gap:9px">
          ${(sess.ask ? sess.ask.opts : []).map((o, i) => `<button class="qopt" data-qopt="${i}" ${sess.ask && sess.ask.picked !== null ? 'disabled' : ''} style="width:100%;${sess.ask && sess.ask.picked !== null && i === sess.ask.a ? 'border-color:var(--mint);background:var(--tint-mint)' : (sess.ask && sess.ask.picked === i ? 'border-color:var(--rose);background:var(--tint-rose)' : '')}"><span class="lt">${fmt(i + 1)}</span><span>${o}</span></button>`).join('')}
        </div>
        ${sess.ask && sess.ask.picked !== null && sess.ask.picked !== sess.ask.a ? explainHtml(explainInPlace('إيه معنى ' + it.en + '؟', sess.ask.opts, sess.ask.opts[sess.ask.picked], it.why || '', 'sess')) : ''}
        ${sess.ask && sess.ask.picked !== null ? `<button class="btn primary full" style="margin-top:14px" data-qnext="1">${sess.ask.picked === sess.ask.a ? 'صح ✓ التالي' : 'شفت الصح — التالي'}</button>` : ''}
      </div>`)}
    </div>
  </div>`;
}
function screenSummary() {
  const mins = Math.max(1, Math.round((Date.now() - sess.start) / 60000));
  const total = sess.q.length || 1;
  const answered = (sess.right || 0) + (sess.wrong || 0);
  /* جلسة تعليم صافية: مفيش أسئلة، فمفيش دقة — الرقم اللي يهم هو اللي اتعلمه */
  const taught = (sess.q || []).filter((x) => x.teach).length;
  const pureLearn = answered === 0 && taught > 0;
  const acc = answered ? Math.round((sess.right / answered) * 100) : 0;
  const C = 2 * Math.PI * 54;
  return `<div class="screen" style="text-align:center">
    <div class="ring" style="margin:14px auto 0;width:150px;height:150px">
      <svg width="150" height="150">
        <defs><linearGradient id="gs" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--violet)"/><stop offset="1" stop-color="var(--mint)"/></linearGradient></defs>
        <circle cx="75" cy="75" r="54" stroke="var(--track)" stroke-width="12" fill="none"/>
        <circle cx="75" cy="75" r="54" stroke="url(#gs)" stroke-width="12" fill="none" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C - (C * acc) / 100}"
          style="transition:stroke-dashoffset 1s cubic-bezier(.2,.9,.3,1);filter:drop-shadow(0 6px 18px rgba(45,225,168,.5))"/>
      </svg>
      <div class="val"><b>${pureLearn ? fmt(taught) : fmt(acc) + '٪'}</b><span>${pureLearn ? 'كلمة جديدة' : 'دقة الجلسة'}</span></div>
    </div>
    <p class="h1" style="margin-top:14px">${pureLearn ? 'جلسة تعليم خلصت ✓' : (acc >= 80 ? 'جلسة نار' : acc >= 50 ? 'شغل حلو' : 'بداية كويسة')}</p>
    <p class="sub">${pureLearn ? fmt(taught) + ' كلمة جديدة اتعلمتها في ' + fmt(mins) + ' دقيقة' : fmt(answered) + ' سؤال في ' + fmt(mins) + ' دقيقة'}</p>
    <div class="stats" style="margin-top:16px">
      ${pureLearn ? `<div class="stat"><b style="color:var(--violet)">${fmt(taught)}</b><span>كلمة جديدة</span></div><div class="stat"><b style="color:var(--amber)">${fmt(S.streak)}</b><span>ستريك</span></div><div class="stat"><b style="color:var(--mint)">${fmt(dueWords().length)}</b><span>مستحقة بكرة</span></div>` : `<div class="stat"><b style="color:var(--mint)">${fmt(sess.right)}</b><span>صح</span></div><div class="stat"><b style="color:var(--rose)">${fmt(sess.wrong)}</b><span>غلط</span></div><div class="stat"><b style="color:var(--amber)">${fmt(S.streak)}</b><span>ستريك</span></div>`}
    </div>
    ${(sess.wrongList || []).length ? `<div class="card" style="margin-top:12px;padding:0;overflow:hidden;text-align:right">
      <div style="padding:12px 14px;font-weight:800;font-size:12.5px;border-bottom:1px solid var(--line)">كلمات تراجعها تاني</div>
      ${sess.wrongList.slice(0, 8).map((w) => `<div class="wrow"><div class="l"><div class="en">${w.en}</div><div class="ar">${w.ar}</div></div></div>`).join('')}
    </div>` : ''}
    ${sess.topic ? (() => {
      const left = WORDS.filter((w) => w.t === sess.topic && !S.words[w.id]).length;
      return `<div class="card" style="margin-top:12px;padding:13px 14px;text-align:right">
        <b style="font-size:13px">${left ? 'فاضل ' + fmt(left) + ' كلمة في الموضوع ده' : 'خلصت كلمات الموضوع'}</b>
        <p class="kbd" style="margin-top:5px;line-height:1.8">${left ? 'فاضل ' + fmt(left) + ' كلمة في «' + bdi(sess.title || '') + '» — كمّل جلسة تانية على طول، أو غيّر الموضوع من «المواضيع».' : 'مفيش كلمة جديدة فاضلة في «' + bdi(sess.title || '') + '».'}</p>
      </div>`;
    })() : ''}
    <button class="btn primary full" id="againBtn" style="margin-top:16px">${sess.topic ? 'جلسة تانية في نفس الموضوع' : 'جلسة تانية'}</button>
    <button class="btn ghost full" data-go="words" style="margin-top:9px">المواضيع</button>
  </div>`;
}

/* ---------- words ---------- */
function topics() {
  const m = new Map();
  for (const w of WORDS) {
    if (!m.has(w.t)) m.set(w.t, { t: w.t, ta: w.ta, n: 0, done: 0 });
    const o = m.get(w.t); o.n++; if (S.words[w.id]) o.done++;
  }
  return [...m.values()];
}

function screenNotFound(path) {
  return `<div class="screen center">
    <div class="card" style="padding:22px;text-align:center">
      <div style="font-family:Manrope;font-size:44px;font-weight:800;letter-spacing:-1px">٤٠٤</div>
      <p class="h1" style="margin-top:6px">الصفحة دي مش موجودة</p>
      <p class="sub" style="margin-top:8px">يمكن اللينك قديم أو فيه حرف غلط${path ? ' — <span class="kbd" dir="ltr">' + bdi(String(path).slice(0, 60)) + '</span>' : ''}.</p>
      <button class="btn primary full" style="margin-top:16px;padding:15px" data-go="home">روح للرئيسية</button>
    </div>
  </div>`;
}
function screenWords() {
  return `<div class="screen">
    <p class="h1">الكلمات</p>
    <p class="sub">${cnt(WORDS.length, 'word')} وتعبير في ${fmt(topics().length)} موضوع</p>
    <button class="btn primary full" data-go="quiz" style="margin-top:14px">
      ${ico('brain',17)} اختبار شامل · ${fmt(Math.min(quizPool('__all__').length, QUIZ_ALL_CAP))} سؤال
    </button>
    <button class="tile wcard2 wide" data-deck="irregular" style="margin-top:12px;width:100%;text-align:right;font-family:inherit;color:var(--ink);border:0">
      <b class="wname" style="display:flex;align-items:center;gap:7px"><span style="color:var(--violet);display:inline-flex">${ico('bolt', 15)}</span>مراجعة الأفعال الشاذة</b>
      <div class="wprog"><span class="kbd wnum">${fmt(REF.irregular.length)} فعل · الماضي والتصريف التالت</span><span class="wgo">${ico('chev', 15)}</span></div>
    </button>
    <div style="margin-top:14px" class="grid2 wgrid">
      ${topics().map((o) => {
        const p = Math.round((o.done / o.n) * 100);
        const full = p >= 100;
        return `<div class="tile wcard2" data-topic="${o.t}">
          <b class="wname">${o.ta || o.t}</b>
          <div class="wprog">
            <span class="kbd wnum">${full ? 'خلص ✓' : (fmt(o.done) + ' من ' + fmt(o.n))}</span>
            <span class="wbar"><i style="width:${p}%;background:${full ? 'var(--mint)' : 'var(--violet)'}"></i></span>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function rowHtml(w) {
  const st = S.words[w.id];
  const cls = st ? 'b' + clamp(st.box, 1, 5) : '';
  return `<div class="wrow" data-en="${w.en}" data-ar="${w.ar}">
    <div class="l"><div class="en">${w.en}</div><div class="ar">${w.ar}</div>${(PRON_VISIBLE && w.pr) ? `<div class="pr">${w.pr}</div>` : ''}</div>
    <div class="row" style="gap:8px"><span class="dot ${cls}"></span>
      <button class="spk" data-say="${sayOf(w)}">${ico('vol',18)}</button></div>
  </div>`;
}
/* ---------- achievements ---------- */
const BADGES = [
  { id: 'first', icon: 'sprout', name: 'أول خطوة', desc: 'أول كلمة تحفظها', test: () => Object.keys(S.words).length >= 1 },
  { id: 'ten', icon: 'fire', name: 'عشرة على عشرة', desc: fmt(10) + ' كلمات', test: () => Object.keys(S.words).length >= 10 },
  { id: 'fifty', icon: 'bolt', name: 'خمسين', desc: '٥٠ كلمة', test: () => Object.keys(S.words).length >= 50 },
  { id: 'hundred', icon: 'medal', name: 'المية', desc: '١٠٠ كلمة', test: () => Object.keys(S.words).length >= 100 },
  { id: 'half', icon: 'rocket', name: 'نص الطريق', desc: '٦٠٠ كلمة', test: () => Object.keys(S.words).length >= 600 },
  { id: 'streak3', icon: 'cal', name: '٣ أيام ورا بعض', desc: 'ستريك ٣ أيام', test: () => S.streak >= 3 },
  { id: 'streak7', icon: 'cal', name: 'أسبوع كامل', desc: 'ستريك ٧ أيام', test: () => S.streak >= 7 },
  { id: 'level5', icon: 'star', name: 'مستوى ٥', desc: 'اوصل للمستوى ٥', test: () => levelOf(S.xp) >= 5 },
  { id: 'master20', icon: 'gem', name: 'بيتثبت', desc: '٢٠ كلمة متقنة', test: () => masteredCount() >= 20 },
  { id: 'goal', icon: 'target', name: 'هدف اليوم', desc: 'تخلص هدفك اليومي مرة', test: () => (S.days[todayKey()] || 0) >= S.goal },
];
function badgesHtml() {
  return `<div class="grid2" style="gap:10px">
    ${BADGES.map((b) => {
      const on = b.test();
      return `<div class="tile" style="opacity:${on ? 1 : .55};text-align:center;padding:14px 8px">
        <div style="color:${on ? 'var(--mint)' : 'var(--muted)'}">${ico(b.icon,26)}</div>
        <b style="font-size:12.5px;display:block;margin-top:6px">${b.name}</b>
        <div class="kbd" style="margin-top:2px">${b.desc}</div>
      </div>`;
    }).join('')}
  </div>`;
}

/* ---------- references ---------- */
function screenRefs() {
  return `<div class="screen">
    <p class="h1">مراجع من الكتاب</p>
    <p class="sub">الفعل أو حرف الجر يظهر، وانت تختار التصريف أو المعنى الصح — النتيجة هي اللي بتحسب</p>
    <div style="display:grid;gap:12px;margin-top:16px">
      <div class="tile" data-deck="irregular" style="padding:18px">
        <div class="row" style="gap:12px"><div class="ico">${ico('bolt',18)}</div>
          <div style="flex:1"><b style="font-size:15px">الأفعال الشاذة</b>
            <div class="kbd">${fmt(REF.irregular.length)} فعل · الماضي والتصريف التالت</div></div>
          <div style="color:var(--muted)">${ico('chev',18)}</div></div>
      </div>
      <div class="tile" data-deck="preps" style="padding:18px">
        <div class="row" style="gap:12px"><div class="ico">${ico('link',18)}</div>
          <div style="flex:1"><b style="font-size:15px">حروف الجر</b>
            <div class="kbd">${fmt(REF.preps.length)} حرف · مع مثال وترجمته</div></div>
          <div style="color:var(--muted)">${ico('chev',18)}</div></div>
      </div>
    </div>
    <div class="card" style="padding:14px;margin-top:14px">
      <p class="kbd" style="margin:0;line-height:1.9">كل جلسة بتلف على العناصر بالترتيب وتشغّل النطق لوحده. الجلسات دي للتدريب السريع ومش بتتحسب في تقدم الكلمات.</p>
    </div>
  </div>`;
}
/* ---------- topic hub + quiz ---------- */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function topicStats(name) {
  const pool = WORDS.filter((w) => w.t === name);
  const done = pool.filter((w) => S.words[w.id]).length;
  const master = pool.filter((w) => masteryOf(S.words[w.id]).mastered).length;
  return { pool, done, master, pct: pool.length ? Math.round((done / pool.length) * 100) : 0 };
}
function screenTopic(name) {
  const st = topicStats(name);
  /* مفيش قفل على الاختبار: التقدم معلومة، مش بوابة */
  const best = (S.quizBest || {})[name];
  const scope = quizScope(name);
  const scopeLine = quizScopeText(name);
  /* سطر واحد للأرقام: نفس الحساب، ونسبة واحدة مسمّاة بأساسها (بند ٤) */
  const statLine = cnt(st.pool.length, 'word') + ' <i class="csep">|</i> بدأت ' + fmt(st.done) + ' (' + fmt(st.pct) + '٪) <i class="csep">|</i> ' + fmt(st.master) + ' متقنة';
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <div><p class="h1">${st.pool[0]?.ta || ((WORDS.find((w) => w.t === name) || {}).ta) || 'الموضوع'}</p>
        <p class="sub">${statLine}</p></div>
      <button class="btn ghost" data-go="words" aria-label="رجوع" style="width:42px;height:42px;padding:0;border-radius:14px">${ico('chev',18,'transform:scaleX(-1)')}</button>
    </div>
    <div class="topicacts">
      <button class="btn primary" data-session-topic="${name}">${ico('target',17)} ابدأ جلسة مراجعة</button>
      <button class="btn ghost" data-quiz="${name}">${ico('brain',17)} اختبار الموضوع</button>
    </div>
    <p class="kbd topicq">${cnt(scope.q, 'q')} · ${scopeLine}${best ? ' · أحسن نتيجة ' + fmt(best) + '٪' : ''}</p>
    <input class="search" id="q" placeholder="دوّر على كلمة في الموضوع ده…" style="margin-top:12px" />
    <div class="card topiclist" style="margin-top:12px" id="list">
      ${st.pool.map(rowHtml).join('')}
    </div>
  </div>`;
}

/* ===== B16: جلسة الموضوع محبوسة في الموضوع =====
   شكوى المستخدم (صوت): «ببدأ جلسة في موضوع، ولما بخلص كلماته بيخش على موضوع تاني في نفس
   الجلسة». الدالة دي هي المصدر الوحيد لِdeck جلسة الموضوع: بتاخد كلمات الموضوع بس، وبسقف
   الهدف، وما بتملاش من موضوع تاني أبدًا. */
/* B16 topicSessionItems */
function topicSessionItems(name) {
  const all = WORDS.filter((w) => w.t === name);
  const t0 = todayKey();
  const goal = Math.max(1, S.goal || 20);
  const due = all.filter((w) => { const st = S.words[w.id]; return st && (st.reps || 0) > 0 && st.due <= t0; });
  const fresh = all.filter((w) => !S.words[w.id]).slice(0, goal);
  const items = [...due.map((w) => ({ ...w, say: w.en, rev: true })), ...fresh.map((w) => ({ ...w, say: w.en, rev: false }))];
  return { all: all, items: items };
}
/* نهاية topicSessionItems */

let quiz = null;
let qTimer = null;
const QUIZ_ALL_CAP = 50;
const ROUND_INFO = { 1: ['سهل', 'كلمة ← معناها'], 2: ['متوسط', 'معنى ← الكلمة'], 3: ['صعب', 'سماع ← معنى'] };

function quizPool(topic) {
  if (topic === '__all__') {
    const started = WORDS.filter((w) => S.words[w.id]);
    return started.length >= 8 ? started : WORDS;
  }
  return WORDS.filter((w) => w.t === topic);
}
function quizDeck(topic) {
  const pool = quizPool(topic);
  if (topic !== '__all__') {
    /* اللي بدأه هو اللي بيتسأل عليه: ٤ كلمات مبدوءة أو أكتر = الاختبار منهم، وإلا كل الموضوع */
    const started = pool.filter((w) => S.words[w.id]);
    return started.length >= 4 ? started : pool;
  }
  const book = pool.filter((w) => bookHas(w.id));
  const rest = shuffle(pool.filter((w) => !bookHas(w.id)));
  const keep = book.slice(0, QUIZ_ALL_CAP);
  return shuffle([...keep, ...rest.slice(0, Math.max(0, QUIZ_ALL_CAP - keep.length))]);
}
function pickOthers(w, pool) {
  return pickDistractors(w, 3, pool);
}
/* اللي الاختبار بيسأل عليه فعلًا. الرقم بياخده من quizDeck نفسه عشان مايختلفوش أبدًا،
   والنص بيوصف الطابور: لو الطابور رجع لكل الكلمات، النص يقول كل الكلمات مش «٠ بدأت». */
function quizScope(topic) {
  const q = quizDeck(topic).length;
  if (topic === '__all__') {
    const started = WORDS.filter((w) => S.words[w.id]);
    const on = started.length >= 8 ? 'started' : 'all';
    return { on: on, n: on === 'started' ? started.length : WORDS.length, q: q };
  }
  const all = WORDS.filter((w) => w.t === topic);
  const started = all.filter((w) => S.words[w.id]);
  const on = started.length >= 4 ? 'started' : 'all';
  return { on: on, n: on === 'started' ? started.length : all.length, q: q };
}
function quizScopeText(topic, lat) {
  const f = lat ? fmtLat : fmt;
  const sc = quizScope(topic);
  const base = sc.on === 'started' ? 'اللي بدأته' : (topic === '__all__' ? 'كل الكلمات' : 'كل كلمات الموضوع');
  /* الرقم في مكانه لوحده — السطر ده يقول النطاق، إلا لما الطابور يتقصر عن الكل */
  if (sc.q < sc.n) return 'على ' + f(sc.q) + ' سؤال من ' + base + ' (' + f(sc.n) + ')' ;
  return 'على ' + base;
}
function startQuiz(topic) {
  const pool = quizPool(topic);
  if (pool.length < 4) { toast('محتاج ٤ كلمات على الأقل في الموضوع ده'); return; }
  const deck = quizDeck(topic);
  const n = deck.length, a = Math.ceil(n / 3), b = Math.ceil((2 * n) / 3);
  const build = (list, kind, round) => list.map((w) => ({ w, kind, round, opts: shuffle([w, ...pickOthers(w, pool)]) }));
  const qs = [
    ...build(deck.slice(0, a), 'en2ar', 1),
    ...build(deck.slice(a, b), 'ar2en', 2),
    ...build(deck.slice(b), 'listen', 3),
  ];
  quiz = { topic, qs, i: 0, correct: 0, wrong: [], picked: null, start: Date.now(), end: 0, spokeFor: -1, scopeText: quizScopeText(topic) };
  go('quiz');
}
function quizLabel(topic) { return topic === '__all__' ? 'اختبار شامل' : (WORDS.find((w) => w.t === topic) || {}).ta || topic; }
function fmtTime(secs) { const m = Math.floor(secs / 60), s = secs % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
function quizElapsed() { return Math.max(0, Math.round(((quiz.end || Date.now()) - quiz.start) / 1000)); }
function startQuizTimer() {
  clearInterval(qTimer);
  qTimer = setInterval(() => {
    const e = $('#qtime');
    if (!e || !quiz || quiz.end) { clearInterval(qTimer); return; }
    e.textContent = fmtTime(quizElapsed());
  }, 1000);
}

/* ---------- hub ---------- */
function screenQuizPicker() {
  const allPool = quizPool('__all__');
  const allN = quizScope('__all__').q;
  const allBest = (S.quizBest || {}).__all__;
  const bc = bookCount();
  const rows = topics().map((o) => {
    const best = (S.quizBest || {})[o.t];
    const sc = quizScope(o.t);
    return `<button class="qrow" data-quiz="${o.t}">
      <span class="ic" style="color:var(--violet)">${ico('brain', 18)}</span>
      <span class="tx"><b>${o.ta || o.t}</b><i>${quizScopeText(o.t)}${best ? ' · أحسن نتيجة ' + fmt(best) + '٪' : ''}</i></span>
      <span class="kbd" style="font-family:Cairo;font-size:12px;font-weight:700">${cnt(sc.q, 'word')}</span>
    </button>`;
  }).join('');
  return `<div class="screen">
    <p class="h1">الاختبار</p>
    <p class="sub">٣ جولات بتصعب واحدة واحدة · ٣ أنواع أسئلة</p>

    <div class="qarena" style="margin-top:14px">
      <div class="glow"></div>
      <div class="between" style="position:relative">
        <div style="text-align:right">
          <div class="kbd" style="font-weight:800">اختبار شامل</div>
          <div style="font-family:Manrope;font-size:34px;font-weight:800;letter-spacing:1.5px;margin-top:2px">${fmtLat(allN)} <span style="font-size:13px;color:var(--violet);font-family:Cairo;letter-spacing:0">سؤال</span></div>
          <div class="kbd" style="margin-top:4px">${quizScopeText('__all__', true)}</div>
        </div>
        <div class="qbadge">${allBest ? fmt(allBest) + '٪' : 'جديد'}</div>
      </div>
      ${bc ? `<div class="qnote" style="margin-top:12px">${ico('book',14)} بيركز على ${cnt(bc, 'mistake')} من دفتر الأخطاء</div>` : ''}
      <div class="row" style="gap:6px;margin-top:12px;justify-content:center;flex-wrap:wrap">
        ${[1, 2, 3].map((r) => `<span class="rtag">${ROUND_INFO[r][0]}</span>`).join('')}
      </div>
      <button class="btn primary full" data-quiz="__all__" style="margin-top:14px;padding:17px">ابدأ الاختبار الشامل</button>
    </div>

    <p class="h1" style="font-size:15px;margin-top:20px">اختبار موضوع</p>
    <div class="qlist" style="margin-top:10px">${rows}</div>
  </div>`;
}

/* ---------- arena ---------- */
function screenQuiz() {
  if (!quiz) return screenQuizPicker();
  if (quiz.i >= quiz.qs.length) return screenQuizResult();
  const q = quiz.qs[quiz.i];
  const isListen = q.kind === 'listen';
  const info = ROUND_INFO[q.round];
  const hint = isListen ? 'اسمع الكلمة واختار معناها' : q.kind === 'en2ar' ? 'إيه معناها؟' : 'إيه الكلمة الإنجليزية؟';
  const prompt = isListen ? '' : q.kind === 'en2ar' ? q.w.en : q.w.ar;
  return `<div class="screen quiz" style="min-height:calc(100vh - 200px);display:flex;flex-direction:column">
    <div class="qhead">
      <span class="chip" style="background:var(--tint-violet);color:var(--on-violet);border-color:var(--tint-violet-line)">${fmt(quiz.i + 1)} من ${fmt(quiz.qs.length)}</span>
      <span class="rtag on">${info[0]} · ${info[1]}</span>
      <span class="chip qclock">${ico('clock', 13)} <b id="qtime">${fmtTime(quizElapsed())}</b></span>
    </div>
    <div class="qbar"><i style="width:${(quiz.i / quiz.qs.length) * 100}%"></i></div>
    <p class="kbd" style="margin-top:8px;text-align:center">${quiz.scopeText || quizScopeText(quiz.topic)}</p>

    <div style="flex:1;display:grid;place-items:center;margin-top:10px">
    <div class="qarena" style="width:100%;min-height:${isListen ? 200 : 168}px;display:grid;place-content:center">
      <div class="glow"></div>
      <div style="position:relative">
        ${isListen
          ? `<button id="hearBtn" class="qhear">${ico('vol', 38)}</button>
             <div class="kbd" style="margin-top:12px;font-weight:800">اضغط تسمعها تاني</div>`
          : `<div class="${q.kind === 'en2ar' ? 'enw en' : 'arw'}" style="${q.kind === 'en2ar' ? '' : 'font-size:27px'}">${prompt}</div>
             <div class="kbd" style="margin-top:10px;font-weight:800">${hint}</div>`}
      </div>
    </div>
    </div>

    <div class="qopts">
      ${q.opts.map((o, idx) => {
        const txt = q.kind === 'ar2en' ? o.en : o.ar;
        let cls = 'qopt';
        if (quiz.picked !== null) {
          if (o.id === q.w.id) cls += ' good';
          else if (idx === quiz.picked) cls += ' bad';
        }
        const letter = ['A', 'B', 'C', 'D'][idx] || '';
        return `<button class="${cls}" data-opt="${idx}" ${quiz.picked !== null ? 'disabled' : ''}>
          <span class="lt">${letter}</span>
          <span class="tx">${q.kind === 'ar2en' ? `<span class="en">${txt}</span>` : txt}</span>
        </button>`;
      }).join('')}
    </div>

    <p class="kbd" style="text-align:center;margin-top:14px">${quiz.correct ? fmt(quiz.correct) + ' صح' : 'يلا، أول سؤال'} · باقي ${cnt(quiz.qs.length - quiz.i - 1, 'q')}</p>
  </div>`;
}

/* ---------- result ---------- */
function screenQuizResult() {
  const total = quiz.qs.length;
  const pct = Math.round((quiz.correct / total) * 100);
  const best = (S.quizBest || {})[quiz.topic] || 0;
  const secs = Math.max(1, quizElapsed());
  const perQ = Math.round((secs / total) * 10) / 10;
  const C = 2 * Math.PI * 54;
  const rounds = [1, 2, 3].map((r) => {
    const list = quiz.qs.filter((q) => q.round === r);
    const right = list.filter((q) => q.ok).length;
    return { r, n: list.length, right, pct: list.length ? Math.round((right / list.length) * 100) : 0 };
  }).filter((x) => x.n);
  return `<div class="screen quiz" style="text-align:center">
    <div class="ring" style="margin:6px auto 0;width:156px;height:156px">
      <svg width="156" height="156">
        <defs><linearGradient id="gq" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--violet)"/><stop offset="1" stop-color="var(--mint)"/></linearGradient></defs>
        <circle cx="78" cy="78" r="54" stroke="var(--track)" stroke-width="12" fill="none"/>
        <circle cx="78" cy="78" r="54" stroke="url(#gq)" stroke-width="12" fill="none" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C - (C * pct) / 100}" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.9,.3,1)"/>
      </svg>
      <div class="val"><b>${fmt(pct)}٪</b><span>النتيجة</span></div>
    </div>
    <p class="h1" style="margin-top:12px">${pct >= 80 ? 'اختبار نار' : pct >= 50 ? 'كويس، كمّل' : 'محتاج مراجعة'}</p>
    <p class="sub">${fmt(quiz.correct)} صح من ${fmt(total)} · ${quizLabel(quiz.topic)}</p>
    <p class="kbd" style="margin-top:6px">${pct === best ? 'ده أحسن نتيجة ليك في ' + quizLabel(quiz.topic) : (pct < best ? 'أقل من أحسن نتيجة (' + fmt(best) + '٪) بـ' + fmt(best - pct) + '٪' : 'أحسن من اللي قبلها بـ' + fmt(pct - best) + '٪')}${quiz.wrong.length ? ' · ' + fmt(quiz.wrong.length) + ' كلمة دخلت دفتر الأخطاء' : ''}</p>

    <div class="stats" style="margin-top:14px">
      <div class="stat"><b>${fmtTime(secs)}</b><span>الوقت الكلي</span></div>
      <div class="stat"><b>${perQ.toFixed(1)}ث</b><span>لكل سؤال</span></div>
      <div class="stat"><b style="color:var(--rose)">${fmt(quiz.wrong.length)}</b><span>غلط</span></div>
      <div class="stat"><b style="color:var(--amber)">${fmt(best)}٪</b><span>أحسن نتيجة</span></div>
    </div>

    <div class="card" style="margin-top:12px;padding:16px;text-align:right">
      <b style="font-size:13px">الأداء في كل جولة</b>
      ${rounds.map((r) => `<div style="margin-top:11px">
        <div class="between" style="font-size:11.5px;font-weight:800;color:var(--ink2)"><span>${ROUND_INFO[r.r][0]} · ${ROUND_INFO[r.r][1]}</span><span>${fmt(r.right)} من ${fmt(r.n)}</span></div>
        <div class="qbar" style="margin-top:6px"><i style="width:${r.pct}%"></i></div></div>`).join('')}
    </div>

    ${quiz.wrong.length ? `<div class="card" style="margin-top:12px;text-align:right;overflow:hidden">
      <div class="between" style="padding:12px 14px;border-bottom:1px solid var(--line)"><b style="font-size:12.5px">كلمات غلطت فيها</b><span class="kbd">اتضافت لدفتر الأخطاء</span></div>
      ${quiz.wrong.map((w) => `<div class="wrow"><div class="l"><div class="en">${w.en}</div><div class="ar">${w.ar}</div></div></div>`).join('')}
    </div>` : `<div class="card" style="margin-top:12px;padding:18px"><b>كل الإجابات صح</b></div>`}

    <button class="btn primary full" id="quizAgain" style="margin-top:16px">اختبار تاني على نفس الموضوع</button>
    ${bookCount() ? `<button class="btn ghost full" data-go="book" style="margin-top:8px">دفتر الأخطاء · ${fmt(bookCount())}</button>` : ''}
    <button class="btn ghost full" data-go="quiz" id="quizBack" style="margin-top:8px">اختبار على موضوع تاني</button>
  </div>`;
}
/* ---------- دفتر الأخطاء ---------- */
function startBookSession() {
  if (!bookWords().length) { toast('دفتر الأخطاء فاضي، تمام كده'); return; }
  clearRun(); go('bookrun');
}

/* ---------- دفتر الأخطاء: تمرين في المكان ----------
   الغلطة عنصر واحد. التمرين بيفضل في نفس الشاشة (مفيش خروج ودخول)، والكلمة تتشال لوحدها
   بعد ٣ إجابات صح ورا بعض. مفيش تصدير، مفيش مسح يدوي، مفيش تقييم ذاتي. */
let BOOKP = null;
function bookPractice() {
  const items = bookWords().slice().sort((a, b) => wWeak(b) - wWeak(a));
  BOOKP = { q: items.map((w) => w.id), i: 0, ask: null, res: null, done: 0, right: 0, wrong: 0, start: items.length };
  return BOOKP;
}
function bookAskFor(id) {
  const w = BYID[id];
  if (!w) return null;
  const v = makeVerify(w);
  return { key: String(id), w: w, opts: v.opts, a: v.a, picked: null };
}
function bookStreak(id) { const e = S.mistakes && S.mistakes[id]; return e ? Math.min(BOOK_GOAL, e.st || 0) : 0; }

function screenBook() {
  const items = bookWords();                 /* الكلمات اللي داخلة التمرين */
  const allKeys = (S.mistakes ? Object.keys(S.mistakes) : []).filter(bookRealKey);   /* صفوف الغلطات الحقيقية */
  const n = items.length;
  const total = allKeys.length;
  if (!total) {
    BOOKP = null;
    return `<div class="screen"><div class="md">
      <div class="head"><div><div class="h1">دفتر الأخطاء</div><div class="sub">الكلمات اللي بتنساها بتتسجل هنا لوحدها</div></div>
        <span class="chip green">${ico('check', 14)} فاضي</span></div>
      <div class="card" style="margin-top:6px;padding:28px 18px;text-align:center">
        <div style="display:inline-grid;place-items:center;width:64px;height:64px;border-radius:20px;background:var(--success-soft);color:var(--success)">${ico('check', 28)}</div>
        <p style="font-weight:700;margin-top:12px;font-size:16px">الدفتر فاضي</p>
        <p class="sub" style="margin-top:6px">كل مرة تغلط في كلمة — في الجلسة أو في أي درس أو اختبار — الكلمة تيجي هنا أوتوماتيك، وتخرج لوحدها بعد ${fmt(BOOK_GOAL)} إجابات صح ورا بعض.</p>
        <button class="btn" data-go="words" style="margin-top:14px;width:100%">روح للكلمات وابدأ ${ico('arrow', 18)}</button>
      </div>
    </div></div>`;
  }
  if (!BOOKP) bookPractice();
  let curId = BOOKP.q[BOOKP.i];
  /* كلمة خرجت من الدفتر (خلصت ٣ صح) وهي في الطابور: نعديها — الطابور مش مصدر الحقيقة، الدفتر هو */
  while (curId != null && !bookHas(curId) && BOOKP.i < BOOKP.q.length - 1) { BOOKP.i++; curId = BOOKP.q[BOOKP.i]; }
  const cur = curId != null ? BYID[curId] : null;
  if (cur && (!BOOKP.ask || BOOKP.ask.key !== String(cur.id))) BOOKP.ask = bookAskFor(cur.id);
  const totalStart = Math.max(1, Math.max(BOOKP.start, BOOKP.done + n));
  const pct = Math.min(100, Math.round((BOOKP.done / totalStart) * 100));
  const optCls = (i) => {
    const a = BOOKP.ask;
    if (!a || a.picked === null) return '';
    if (i === a.a) return 'border-color:var(--mint);background:var(--tint-mint)';
    if (a.picked === i) return 'border-color:var(--rose);background:var(--tint-rose)';
    return '';
  };
  return `<div class="screen"><div class="md">
    <div class="head">
      <div><div class="h1">دفتر الأخطاء</div><div class="sub">${cnt(total, 'mistake')} محتاجة تكرار</div></div>
    </div>

    ${n ? `<div class="card" style="padding:15px 16px">
      <div class="between">
        <div>
          <div class="lbl">فاضل في التمرين</div>
          <div class="num" style="font-size:34px;font-weight:700;line-height:1.15;margin-top:2px"><span>${fmt(n)}</span></div>
        </div>
        <div style="text-align:left">
          <div class="lbl">خلصت اللعبة دي</div>
          <div class="num" style="font-size:34px;font-weight:700;line-height:1.15;margin-top:2px;color:var(--success)"><span>${fmt(BOOKP.done)}</span></div>
        </div>
      </div>
      <div class="bar" style="margin-top:12px"><i style="width:${pct}%;background:var(--success)"></i></div>
      <div class="kbd" style="margin-top:8px">${fmt(BOOK_GOAL)} إجابات صح ورا بعض</div>
      <div class="kbd" style="margin-top:2px">والكلمة تتشال من الدفتر لوحدها</div>
    </div>` : ''}

    ${cur ? `<div class="card" style="margin-top:10px;padding:16px">
      <div class="between">
        <span class="chip">التكرار ${fmt(Math.min(BOOKP.i + 1, n))} من ${fmt(n)}</span>
        <span class="chip" style="background:var(--tint-mint);color:var(--on-mint);border-color:var(--tint-mint-line)">${fmt(bookStreak(cur.id))} من ${fmt(BOOK_GOAL)} إجابات صح ورا بعض</span>
      </div>
      <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:14px 0 6px">${cur.en}${wHint(cur)}</div>
      <button class="spk" style="margin:0 auto 12px" aria-label="اسمع" data-say="${sayOf(cur)}">${ico('vol', 18)}</button>
      <p class="kbd" style="text-align:center;margin-bottom:10px">إيه معناها؟</p>
      <div class="col" style="gap:9px">
        ${(BOOKP.ask ? BOOKP.ask.opts : []).map((o, i) => `<button class="qopt" data-bopt="${i}" ${BOOKP.ask && BOOKP.ask.picked !== null ? 'disabled' : ''} style="width:100%;${optCls(i)}"><span class="lt">${fmt(i + 1)}</span><span>${o}</span></button>`).join('')}
      </div>
      ${BOOKP.ask && BOOKP.ask.picked !== null && BOOKP.ask.picked !== BOOKP.ask.a ? explainHtml(explainInPlace('إيه معنى ' + cur.en + '؟', BOOKP.ask.opts, BOOKP.ask.opts[BOOKP.ask.picked], cur.why || '', 'book')) : ''}
      ${BOOKP.ask && BOOKP.ask.picked !== null ? `<button class="btn primary full" style="margin-top:12px" data-bnext="1">${BOOKP.ask.picked === BOOKP.ask.a ? 'صح ✓ التالي' : 'شفت الصح — التالي'}</button>` : ''}
    </div>` : `<div class="card" style="margin-top:10px;padding:24px 18px;text-align:center">
      <div style="display:inline-grid;place-items:center;width:60px;height:60px;border-radius:20px;background:var(--success-soft);color:var(--success)">${ico('check', 26)}</div>
      <p style="font-weight:700;margin-top:12px;font-size:16px">خلصت اللعبة دي ✓</p>
      <p class="sub" style="margin-top:6px">${fmt(BOOKP.done)} كلمة خرجت من الدفتر النهاردة.${total ? ' ' + cnt(total, 'mistake') + ' لسه محتاجة تكرار.' : ' الدفتر فضي تمامًا.'}</p>
      ${(n || total) ? `<button class="btn" id="bookAgain" style="margin-top:14px;width:100%">لعبة تانية على الباقي</button>` : ''}
    </div>`}

    <div class="sect"><span class="st">اللي لسه محتاج تكرار</span><span class="sl">${cnt(total, 'mistake')}</span></div>
    <div class="card" style="padding:2px 14px">
      ${allKeys.map((k) => {
        const e = S.mistakes[k] || {};
        const w = BYID[k] || null;                 /* صف الجملة مالوش كلمة في البنك */
        const isSent = bookIsSent(k);
        const st = w ? bookStreak(w.id) : 0;
        const dots = w ? Array.from({ length: BOOK_GOAL }).map((_, d) => `<i style="display:block;width:8px;height:8px;border-radius:99px;background:${d < st ? 'var(--success)' : 'var(--track)'}"></i>`).join('') : '';
        /* الخمسة بيظهروا كلهم — اللي مش معروف بيقول «غير معروف» بدل ما يتخبى.
           كل قيمة في عنصر لوحدها معزولة (unicode-bidi:isolate) عشان الإنجليزي مايقفزش قدّام العربي */
        const raw = (v) => String(v || '').trim() || BOOK_UNKNOWN;
        const val = (v) => escH(raw(v));
        const line = (label, v, color) => `<div style="display:flex;gap:6px;align-items:baseline;min-width:0">
            <span style="flex:none;${color ? 'color:' + color : ''}">${label}</span>
            <span dir="auto" style="unicode-bidi:isolate;flex:1;min-width:0;overflow-wrap:anywhere;text-align:start">${val(v)}</span>
          </div>`;
        const det = [];
        if (!isSent) det.push(line('كتبت:', e.said, 'var(--rose)'));
        det.push(line('الصح:', e.right, 'var(--success)'));
        det.push(line('السؤال:', e.q, 'var(--ink-3)'));
        if (raw(e.reason) !== BOOK_UNKNOWN) det.push(line('السبب:', e.reason, ''));
        det.push(`<div><span class="chip" style="padding:1px 7px;font-size:11px">${val(e.kind)}</span></div>`);
        return `<div class="row" style="justify-content:space-between;gap:10px;padding:11px 0;border-top:1px solid var(--line)">
          <div style="min-width:0">
            <div class="${w ? 'en' : ''}" dir="auto" style="font-size:15.5px;font-weight:700;text-align:start;unicode-bidi:isolate">${w ? w.en : val(raw(e.said) !== BOOK_UNKNOWN ? e.said : e.q)}</div>
            <div class="sub" style="font-size:12.5px">${w ? w.ar : 'غلطة في جملة'}${(Number(e.c || 0) > 1) ? ' · غلطت ' + fmt(e.c) + ' مرات' : ''}</div>
            <div class="sub" style="font-size:12px;margin-top:4px;line-height:1.7;display:flex;flex-direction:column;gap:2px">${det.join('')}</div>
          </div>
          ${w ? `<div class="row" style="gap:5px;flex:0 0 auto">${dots}</div>` : ''}
        </div>`;
      }).join('')}
    </div>
  </div></div>`;
}

/* ---------- الإعدادات ---------- */
const MODES = [
  ['light', 'فاتح', 'مائل للأزرق'],
  ['white', 'أبيض', 'أبيض نضيف'],
  ['dark', 'غامق', 'لليل'],
];
/* ================= لوحة إضافة فيديو (الإعدادات) ================= */
function vidPanelCard() {
  const list = (S && S.vids) ? S.vids : [];
  const opts = [];
  try {
    skillLessonList('grammar').forEach((l) => opts.push({ v: 'grammar:' + l.id, t: 'قواعد · ' + l.title }));
  } catch (e) {}
  ['read', 'listen', 'speak', 'pron'].forEach((k) => {
    try { skillLessonList(k).forEach((l) => opts.push({ v: k + ':' + l.id, t: (SKMETA[k] ? SKMETA[k].name : k) + ' · ' + l.title })); } catch (e) {}
  });
  const rows = list.map((x, i) => `<div class="between" style="margin-top:8px">
      <span class="kbd" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${bdi((x.title || x.videoId) + ' · ' + x.source)}</span>
      <button class="btn ghost" style="padding:6px 10px" data-vidrm="${i}">شيل</button>
    </div>`).join('');
  return `<div class="card" style="padding:14px;margin-top:12px">
    <b style="font-size:13px">فيديوهات الشرح</b>
    <p class="kbd" style="margin-top:5px;line-height:1.8">ضيف فيديو للدرس: الاسم، المصدر، واللينك. المنصة بتختار المشغّل لوحدها.</p>
    <input id="vidTitle" class="dictin" placeholder="عنوان الفيديو" style="margin-top:8px">
    <select id="vidLesson" class="dictin" style="margin-top:8px">${opts.map((o) => `<option value="${o.v}">${bdi(o.t)}</option>`).join('')}</select>
    <input id="vidUrl" class="dictin en" dir="ltr" placeholder="https://youtu.be/... أو https://...b-cdn.net/<id>/..." style="margin-top:8px">
    <button class="btn primary full" style="margin-top:10px;padding:12px" data-vidadd="1">ضيف الفيديو</button>
    ${rows}
    <p class="kbd" style="margin-top:10px;line-height:1.8">Bunny ${bunnyReady() ? 'متظبط ✓' : 'مش متظبط — محتاج Library ID واسم المضيف، والفيديوهات بتشتغل من يوتيوب لحد ساعتها.'}</p>
  </div>`;
}
function vidAdd() {
  const t = (document.getElementById('vidTitle') || {}).value || '';
  const k = (document.getElementById('vidLesson') || {}).value || '';
  const u = (document.getElementById('vidUrl') || {}).value || '';
  const yt = ytIdFrom(u), bn = bunnyIdFrom(u);
  if (!k) { toast('اختار الدرس الأول'); return; }
  if (!yt && !bn) { toast('اللينك مش يوتيوب ولا Bunny'); return; }
  if (!S.vids) S.vids = [];
  S.vids = S.vids.filter((x) => x.key !== k);
  S.vids.push({ key: k, title: t.trim(), source: yt ? 'youtube' : 'bunny', videoId: yt || bn, url: u.trim() });
  save(); render(); toast('الفيديو اتضاف');
}
function vidRemove(i) {
  if (!S.vids) return;
  S.vids.splice(+i, 1); save(); render();
}

/* ---------- بوابة الحساب: شاشة كاملة قبل التطبيق ---------- */
/* وضع الضيف اتشال نهائيًا — التطبيق مفتوح بحساب بس */
/* قاعدة المستخدم: مفيش استخدام من غير حساب. مسار الضيف اتشال نهائي — ممنوع يترجع. */
function needsGate() {
  try {
    if (typeof CloudAuth === 'undefined' || typeof cloudReady !== 'function' || !cloudReady()) return true;
    return !CloudAuth.isIn();
  } catch (e) { return true; }
}
/* مزوّد جوجل مش متفعّل في Supabase — الزرار بيختفي لحد ما يظبط، عشان مايبقاش طريق مسدود */
const GOOGLE_ON = false;
/* ================= المصادقة: شاشات كاملة بحالات واضحة ================= */
/* الحالات: in | up | recover | sent | confirm | done | welcome */
let AUTH = { view: 'in', busy: false, err: '', mail: '', name: '', done: null };

function authErr(r) {
  const b = (r && r.body) || {};
  const m = String((b && (b.msg || b.error_description || b.message)) || (r && r.reason) || '');
  const code = String(b.error_code || b.code || '');
  if (/already registered|user_already_exists/i.test(m + code)) return 'الإيميل ده معمول له حساب قبل كده — تقدر تدخل بيه.';
  if (/invalid login credentials/i.test(m)) return 'الإيميل أو الباسورد مش صح. راجع الباسورد أو دوس «استرجع الباسورد».';
  if (/email not confirmed/i.test(m + code)) return 'لازم تأكد إيميلك الأول. اضغط «ابعتلي لينك التأكيد تاني».';
  if (/over_email_send_rate_limit|rate limit/i.test(m + code)) return 'استخدم آخر إيميل وصلك — الكود اللي فيه شغال.';
  if (/weak.?password|password.*(short|least)/i.test(m)) return 'الباسورد ضعيف — 6 حروف على الأقل.';
  if (/invalid.*email|email.*invalid/i.test(m + code)) return 'الإيميل ده مش شكله صح — راجع الكتابة.';
  if (/network|fetch|timeout/i.test(m)) return 'مفيش اتصال بالنت — افتح الواي فاي أو الداتا وارجع.';
  if (/signup.*disabled/i.test(m)) return 'التسجيل مقفول دلوقتي.';
  return 'حصلت مشكلة مش متوقعة — اقفل الصفحة وافتحها من جديد.';
}
function authTitle() {
  return AUTH.view === 'up' ? 'اعمل حسابك' : AUTH.view === 'recover' ? 'استرجع الباسورد' : 'ادخل على حسابك';
}
function authSub() {
  return AUTH.view === 'up' ? 'دقيقة واحدة وتكون جوّه — تقدمك بيتحفظ على حسابك.'
    : AUTH.view === 'recover' ? 'اكتب إيميلك وهنبعتلك لينك تغيّر بيه الباسورد.'
    : 'تقدمك وكلماتك محفوظة على حسابك — ترجع لها من أي جهاز.';
}
function authBrand() {
  return `<div class="gate-brand">
    <div class="gate-logo" aria-label="Learn English"><svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"><path d="M20 16v32h14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 16h12M38 32h10M38 48h12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg></div>
    <p class="h1" style="margin-top:12px">Learn English</p>
    <p class="sub" style="margin-top:4px">1184 كلمة · 7 مهارات · خطة يومية على مقاسك</p>
  </div>`;
}
function authMsgBlock() {
  return AUTH.err ? `<div class="auth-msg bad">${AUTH.err}</div>` : '';
}
function authField(id, type, ph, ac) {
  return `<input id="${id}" class="inp" type="${type}" ${type === 'email' ? 'inputmode="email"' : ''} autocomplete="${ac}" placeholder="${ph}" ${AUTH.busy ? 'disabled' : ''}>`;
}
function authBtn(label, kind, primary) {
  return `<button class="btn ${primary ? 'primary' : ''} full" data-auth="${kind}" ${AUTH.busy ? 'disabled' : ''} style="margin-top:10px;padding:14px;font-size:15px">
    ${AUTH.busy ? '<span class="spin"></span> لحظة…' : label}
  </button>`;
}
function screenAuth() {
  const v = AUTH.view;
  let body = '';
  if (v === 'in') {
    body = `${authField('authMail', 'email', 'الإيميل', 'email')}
      ${authField('authPass', 'password', 'الباسورد', 'current-password')}
      ${authMsgBlock()}
      ${authBtn('دخول', 'in', true)}
      <div class="auth-links">
        <button class="alink" data-auth="go-up">حساب جديد</button>
        <span>·</span>
        <button class="alink" data-auth="go-recover">نسيت الباسورد؟</button>
      </div>`;
  } else if (v === 'up') {
    body = `${authField('authName', 'text', 'اسمك (اختياري)', 'name')}
      ${authField('authMail', 'email', 'الإيميل', 'email')}
      ${authField('authPass', 'password', 'الباسورد (6 حروف على الأقل)', 'new-password')}
      ${authMsgBlock()}
      ${authBtn('اعمل حسابي', 'up', true)}
      <div class="auth-links"><button class="alink" data-auth="go-in">عندي حساب — ادخل</button></div>`;
  } else if (v === 'recover') {
    body = `${authField('authMail', 'email', 'الإيميل اللي سجلت بيه', 'email')}
      ${authMsgBlock()}
      ${authBtn('ابعتلي لينك التغيير', 'recover', true)}
      <div class="auth-links"><button class="alink" data-auth="go-in">رجوع للدخول</button></div>`;
  } else if (v === 'sent') {
    body = `<div class="auth-big">${ico('check', 26)}</div>
      <p class="auth-title">بعتنالك لينك</p>
      <p class="auth-note">افتح إيميل <b>${AUTH.mail || ''}</b> واضغط على اللينك عشان تغيّر الباسورد. لو مش لقيته، شوف الـSpam.</p>
      ${authBtn('رجعت للدخول', 'go-in', true)}`;
  } else if (v === 'confirm') {
    body = `<div class="auth-big amber">${ico('vol', 24)}</div>
      <p class="auth-title">فاضل تأكيد الإيميل</p>
      <p class="auth-note">بعتنالك لينك تأكيد على <b>${AUTH.mail || ''}</b>. افتحه وبعدها ادخل. لو اللينك مجاش، ابعت تاني.</p>
      ${authBtn('ابعتلي لينك التأكيد تاني', 'resend', true)}
      ${authBtn('رجعت للدخول', 'go-in', false)}`;
  } else if (v === 'done') {
    body = `<div class="auth-big">${ico('check', 28)}</div>
      <p class="auth-title">اتعمل حسابك ✓</p>
      <p class="auth-note">أهلاً ${AUTH.name || AUTH.mail || ''} — كل حاجة جاهزة. تقدمك بقى محفوظ على حسابك.</p>
      ${authBtn('يلا نبدأ', 'start', true)}`;
  } else if (v === 'welcome') {
    body = `<div class="auth-big">${ico('check', 28)}</div>
      <p class="auth-title">أهلاً بيك ${AUTH.name || ''}</p>
      <p class="auth-note">حسابك متوصل — تقدمك هيتزامن تلقائي مع أي جهاز تفتح منه.</p>
      ${authBtn('يلا نبدأ', 'start', true)}`;
  }
  const withBrand = (v === 'in' || v === 'up' || v === 'recover');
  return `<div class="gate">
    <div class="gate-in">
      ${authBrand()}
      ${withBrand ? `<p class="auth-head">${authTitle()}</p><p class="auth-sub">${authSub()}</p>` : ''}
      ${body}
    </div>
  </div>`;
}
function authFieldVal(id) { const e = document.getElementById(id); return e ? e.value.trim() : ''; }
function authReset(view) { AUTH = { view: view, busy: false, err: '', mail: AUTH.mail, name: AUTH.name, done: null }; render(); }
function authDo(kind) {
  if (AUTH.busy && kind !== 'start') return;
  if (kind === 'go-in') return authReset('in');
  if (kind === 'go-up') return authReset('up');
  if (kind === 'go-recover') return authReset('recover');
  if (kind === 'start') { AUTH = { view: 'in', busy: false, err: '', mail: '', name: '', done: null }; afterAuth(); return; }
  if (kind === 'resend') {
    AUTH.busy = true; AUTH.err = ''; render();
    CloudAuth.resend(AUTH.mail).then((r) => {
      AUTH.busy = false;
      AUTH.err = r && r.ok ? '' : authErr(r);
      if (r && r.ok) AUTH.view = 'confirm';
      render();
    }).catch(() => { AUTH.busy = false; AUTH.err = 'مفيش اتصال بالنت — افتح الواي فاي أو الداتا وارجع.'; render(); });
    return;
  }
  const mail = authFieldVal('authMail');
  const pass = document.getElementById('authPass') ? document.getElementById('authPass').value : '';
  if (kind === 'recover') {
    if (!mail || mail.indexOf('@') < 1) { AUTH.err = 'اكتب إيميلك الأول.'; render(); return; }
    AUTH.busy = true; AUTH.err = ''; AUTH.mail = mail; render();
    CloudAuth.recover(mail).then((r) => {
      AUTH.busy = false;
      if (r && r.ok) { AUTH.view = 'sent'; AUTH.err = ''; }
      else AUTH.err = authErr(r);
      render();
    }).catch(() => { AUTH.busy = false; AUTH.err = 'مفيش اتصال بالنت — افتح الواي فاي أو الداتا وارجع.'; render(); });
    return;
  }
  if (!mail || mail.indexOf('@') < 1) { AUTH.err = 'اكتب إيميل صح (فيه @).'; render(); return; }
  if (pass.length < 6) { AUTH.err = 'الباسورد 6 حروف على الأقل.'; render(); return; }
  AUTH.busy = true; AUTH.err = ''; AUTH.mail = mail; render();
  const call = kind === 'up' ? CloudAuth.signUp(mail, pass) : CloudAuth.signIn(mail, pass);
  call.then((r) => {
    AUTH.busy = false;
    if (r && r.ok && CloudAuth.isIn()) {
      AUTH.name = (CloudAuth.user() && CloudAuth.user().email) ? String(CloudAuth.user().email).split('@')[0] : '';
      AUTH.view = kind === 'up' ? 'done' : (seenWelcome() ? 'done' : 'welcome');
      if (kind === 'up') {
        markWelcome(); resetForNewAccount();
        const nm = (document.getElementById('authName') || {}).value || '';
        if (String(nm).trim()) { try { CloudAuth.setName(nm).then(() => { try { syncName(); } catch (e) { failNote('تسجيل الدخول', e); } }).catch(() => {}); } catch (e) { failNote('تسجيل الدخول', e); } }
      }
      try { syncName(); } catch (e) { failNote('تسجيل الدخول', e); }
      AUTH.err = '';
      /* بعد الدخول: اسحب تقديم السحابة على طول (جهاز جديد) + شاشة المقارنة لو فيه تقدّم محلي */
      try { afterAuth(); } catch (e) { render(); }
      return;
    }
    if (r && r.ok && kind === 'up') { AUTH.view = 'confirm'; AUTH.err = ''; render(); return; }
    AUTH.err = authErr(r); render();
  }).catch(() => { AUTH.busy = false; AUTH.err = 'مفيش اتصال بالنت — افتح الواي فاي أو الداتا وارجع.'; render(); });
}
/* ---------- اسم المستخدم: من metadata الحساب أو من الإيميل ---------- */
function identityName() {
  try {
    const u = (typeof CloudAuth !== 'undefined' && CloudAuth.user) ? CloudAuth.user() : null;
    if (!u) return '';
    const m = u.user_metadata || {};
    const n = String(m.full_name || m.name || m.display_name || '').trim();
    /* مفيش تخمين من الإيميل: «ba» مش اسم */
    return n.slice(0, 24);
  } catch (e) { return ''; }
}
/* حفظ الاسم من الإعدادات — بيشتغل للحسابات القديمة كمان */
function nameSave() {
  const el = document.getElementById('myName');
  const v = el ? String(el.value || '').trim() : '';
  if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) { toast('ادخل بحسابك الأول'); return; }
  if (CloudAuth.setName) {
    CloudAuth.setName(v).then((r) => {
      if (r && r.ok) {
        /* الجلسة المخزّنة اتحدّثت جوه setName — نعيد القراءة منها ومن السيرفر */
        try { syncName(); } catch (e) { failNote('حفظ اسمك', e); }
        toast(v ? 'الاسم اتحفظ' : 'الاسم اتشال');
        render();
        if (CloudAuth.getUser) CloudAuth.getUser().then(() => { try { syncName(); } catch (e) { failNote('حفظ اسمك', e); } render(); }).catch(() => {});
      } else toast('الاسم محفوظ على الجهاز — هيتزامن لما النت يرجع');
    }).catch(() => toast('الاسم محفوظ على الجهاز — هيتزامن لما النت يرجع'));
  }
}

function syncName() {
  try {
    const n = identityName();
    if (!n) return false;
    if (S.name === n) return false;
    S.name = n;
    save();
    return true;
  } catch (e) { return false; }
}

function seenWelcome() { try { const u = CloudAuth.user(); return !!(u && localStorage.getItem('a1_welc_' + u.id)); } catch (e) { return false; } }
function markWelcome() { try { const u = CloudAuth.user(); if (u) localStorage.setItem('a1_welc_' + u.id, '1'); } catch (e) {} }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-auth]');
  if (b) { e.preventDefault(); authDo(b.getAttribute('data-auth')); }
});
/* ---------- أول دخول على جهاز فيه تقدم: مقارنة واختيار، مفيش دمج صامت ---------- */
let MERGE = null;
/* حساب جديد على جهاز مستعمل: لازم يبدأ نضيف. مفيش حاجة تتدمج — الحساب لسه اتعمل،
   فأي بيانات على الجهاز بتاعة صاحبه مش بتاعته (كانت بتترفع معاه للسحابة). */
function currentUid() { try { const x = (typeof CloudAuth !== 'undefined' && CloudAuth.session) ? CloudAuth.session() : null; return (x && x.user && x.user.id) || ''; } catch (e) { return ''; } }
function resetForNewAccount() {
  try {
    S._backupWords = Object.assign({}, S.words || {});
    S._backupBook = Object.assign({}, S.mistakes || {});
    S._backupStats = { xp: S.xp, streak: S.streak, days: S.days, lastDay: S.lastDay };
    S._backupAt = Date.now();
    S.words = {}; S.mistakes = {}; S.xp = 0; S.streak = 0; S.days = {}; S.lastDay = null;
    S.lessons = {}; S.lp = {}; S.sk = {}; S.units = {}; S.resetAt = 0; S.skBackfilled = 0;
    try { clearSess(); } catch (e) { failNote('تصفير الحساب', e); }
    try { clearRun(); } catch (e) { failNote('تصفير الحساب', e); }
    try { S.owner = currentUid() || ''; } catch (e) { failNote('تصفير الحساب', e); }
    save();
    return true;
  } catch (e) { return false; }
}
function afterAuth() {
  const uid = currentUid();
  /* بيانات الجهاز بتاعة حساب تاني: ممنوع تتدمج أو تترفع مع الحساب الجديد */
  if (uid && S && S.owner && S.owner !== uid && Object.keys(S.words || {}).length) {
    const other = Object.keys(S.words || {}).length;
    resetForNewAccount();
    try { S.owner = uid; save(); } catch (e) { failNote('تسجيل الدخول', e); }
    CloudSync.syncNow().then(() => CloudSync.pull(CloudAuth.session())).then(() => { render(); toast('الجهاز كان فيه بيانات حساب تاني (' + fmt(other) + ' كلمة) — محفوظة كنسخة احتياطية، وحسابك جاي من السحابة'); }).catch(() => render());
    return;
  }
  /* صاحب البيانات مجهول (كل اللي كتبوا قبل ٥٫٢٨٣) وفيه بيانات على الجهاز:
     الشاشة بتظهر دايمًا — عشان البيانات دي ممكن تكون مش بتاعة الحساب اللي داخل. */
  const localN = Object.keys((S && S.words) || {}).length;
  /* «فيه بيانات على الجهاز» مش الكلمات بس: دفتر أخطاء أو XP كفاية إن الشاشة تظهر.
     كان الشرط على الكلمات لوحدها — جهاز فيه دفتر وXP من غير كلمات كان بيتبنى بصمت. */
  const localBookN = (typeof bookCount === 'function') ? bookCount() : 0;
  const hasLocal = localN > 0 || localBookN > 0 || Number((S && S.xp) || 0) > 0;
  /* تشخيص: بنسجّل مدخلات القرار عشان لو الشاشة مظهرتش نعرف ليه بالظبط */
  const dbg = { uid: !!uid, owner: (S && S.owner) || null, words: localN, book: localBookN, xp: Number((S && S.xp) || 0), hasLocal: hasLocal, savedAt: Number((S && S.savedAt) || 0) };
  try { if (S) S._mergeDbg = dbg; } catch (e) { failNote('تسجيل الدخول', e); }
  try { console.info('[merge-check]', dbg); } catch (e) { failNote('تسجيل الدخول', e); }
  /* صاحب البيانات مجهول + الجهاز مستخدم قبل كده (أو فيه بيانات) → نسأل */
  const unknownOwner = !!(uid && S && !S.owner && (hasLocal || Number((S && S.savedAt) || 0) > 0));
  if (!hasLocal) { if (uid && S) { S.owner = uid; try { save(); } catch (e) { failNote('تسجيل الدخول', e); } } CloudSync.syncNow().then(() => render()); return; }
  CloudAuth.ensureFresh().then((session) => {
    if (!session) { render(); return; }
    return CloudSync.peek(session).then((res) => {
      const rows = (res && res.rows) || [];
      if (!rows.length) {
        if (unknownOwner) { MERGE = { localN: localN, localXp: S.xp || 0, localBook: localBookN, cloudN: 0, cloudBook: 0, rows: [], unknownOwner: true }; render(); return; }
        CloudSync.syncNow().then(() => render()); return;
      }
      const differ = rows.length !== localN || rows.some((r) => !S.words[r.word_id]);
      if (!differ && !unknownOwner) { CloudSync.syncNow().then(() => render()); return; }
      MERGE = { localN: localN, localXp: S.xp || 0, localBook: bookCount(), cloudN: rows.length, cloudBook: (res && res.book) || 0, rows: rows, unknownOwner: unknownOwner };
      render();
    });
  }).catch(() => { render(); });
}
/* ===== b33: الرفع المتعثر بيتصلّح لوحده في الخلفية — من غير بانل ولا زرار ولا أحمر ===== */
let PUSH_RETRY_AT = 0;
function pushRetrySilent() {
  try {
    if (!Number(S._pushStuck || 0)) return;
    if (Date.now() - PUSH_RETRY_AT < 60000) return;
    if (typeof CloudSync === 'undefined' || !CloudSync || !CloudSync.push) return;
    let ses = null;
    try { ses = CloudAuth.session(); } catch (e) { ses = null; }
    if (!ses) return;
    PUSH_RETRY_AT = Date.now();
    Object.keys(S.words || {}).forEach((id) => { S.words[id].dirty = 1; });
    S._lastPush = 0;
    save();
    try { CloudSync.markDirty(); } catch (e) {}
    CloudSync.push(ses).then((r) => { if (r && r.ok) { S._pushStuck = 0; save(); } }).catch(() => {});
  } catch (e) {}
}
function mergeScreen() {
  const m = MERGE;
  return `<div class="gate"><div class="gate-in">
    <div class="gate-brand">
      <div class="gate-logo" aria-label="Learn English"><svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true"><path d="M20 16v32h14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 16h12M38 32h10M38 48h12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg></div>
      <p class="h1" style="margin-top:12px">${m.unknownOwner ? 'فيه تقدّم على الجهاز ده' : 'فيه تقدّم لحساب تاني على الجهاز ده'}</p>
      <p class="sub" style="margin-top:4px">قبل ما نكمّل — مفيش دمج من غير موافقتك</p>
    </div>
    <div class="card" style="padding:15px;text-align:right">
      <div class="between" style="gap:10px"><span class="kbd" style="font-size:12px;font-weight:600">${m.unknownOwner ? 'على الجهاز' : 'على الجهاز (حساب تاني)'}</span><span class="mval">${fmt(m.localN)} كلمة</span></div>
      <div class="between" style="margin-top:4px"><span class="kbd" style="font-size:12px;font-weight:600">دفتر الأخطاء على الجهاز</span><span class="mval">${cnt(m.localBook, 'mistake')}</span></div>
      <div class="between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line);gap:10px"><span class="kbd" style="font-size:12px;font-weight:600">حسابك على السحابة</span><span class="mval">${fmt(m.cloudN)} كلمة</span></div>
      <div class="between" style="margin-top:4px"><span class="kbd" style="font-size:12px;font-weight:600">دفتر الأخطاء على السحابة</span><span class="mval">${cnt(m.cloudBook, 'mistake')}</span></div>
    </div>
    <button class="btn primary full" data-merge="cloud" style="margin-top:14px">استخدم نسخة حسابي</button>
    <p class="mnote">التقدّم اللي على السحابة هو اللي هيفضل على كل أجهزتك، ونسخة الجهاز بتتحفظ كنسخة احتياطية جوه التطبيق قبل الاستبدال.</p>
    <button class="btn ghost full" data-merge="newest" style="margin-top:12px">حدّث الأحدث</button>
    <p class="mnote">كل جزء لوحده (كلمات · دروس · دفتر · إحصاءات) الأحدث فيه بيفوز — مفيش حاجة بتضيع.</p>
  </div></div>`;
}
function mergeDo(kind) {
  if (!MERGE) return;
  try { const u = currentUid(); if (u) { S.owner = u; } } catch (e) { failNote('دمج الحساب', e); }
  const rows = MERGE.rows;
  if (kind === 'newest' || kind === 'both') {
    const applied = CloudSync.merge(rows);
    MERGE = null;
    save();
    CloudSync.syncNow().then(() => CloudSync.pull(CloudAuth.session())).then(() => { render(); toast(applied ? 'اتدمجوا — ' + cnt(applied, 'word') + ' اتحدّثت من السحابة' : 'الجهاز كان أحدث — اترفع للسحابة'); });
    return;
  }
  try {
    S._backupWords = Object.assign({}, S.words || {});
    S._backupBook = Object.assign({}, S.mistakes || {});
    S._backupStats = { xp: S.xp, streak: S.streak, days: S.days, lastDay: S.lastDay };
    S._backupAt = Date.now();
  } catch (e) { failNote('دمج الحساب', e); }
  /* الحساب هو المرجع: كل حاجة خاصة بالحساب تتمسح، مش الكلمات بس */
  S.words = {};
  S.mistakes = {};
  S.xp = 0; S.streak = 0; S.days = {}; S.lastDay = null;
  S.lessons = {}; S.lp = {}; S.sk = {}; S.units = {}; S.resetAt = 0;
  CloudSync.merge(rows);
  MERGE = null;
  save();
  render();
  /* وبعدها نسحب الدفتر والإحصاءات من الحساب — مش نسيب بتاعة الحساب القديم */
  try { CloudSync.pull(CloudAuth.session()).then(() => render()).catch(() => { toast('مقدرتش أسحب بيانات الحساب دلوقتي — هحاول تاني لما النت يرجع'); }); } catch (e) { failNote('دمج الحساب', e); }
  toast('الحساب هو المرجع — نسخة الجهاز محفوظة في النسخة الاحتياطية');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-merge]');
  if (b) { e.preventDefault(); mergeDo(b.getAttribute('data-merge')); }
});



/* ---------- الحساب: تسجيل ودخول ومزامنة (Supabase Auth) ---------- */
/* نسخة احتياطية اتحفظت وقت مسح/استبدال: لازم يبقى فيه طريق يرجّعها.
   قبل كده كانت بتتحفظ وتقعد من غير أي واجهة — فقدان بيانات من وجهة نظر المستخدم. */
function backupCard() {
  try {
    const bw = (S && S._backupWords) || null;
    const bb = (S && S._backupBook) || null;
    const n = Object.keys(bw || {}).length + Object.keys(bb || {}).length;
    if (!n) return '';
    const when = S._backupAt ? new Date(S._backupAt).toLocaleDateString('ar-EG-u-nu-arab', { day: 'numeric', month: 'long' }) : '';
    return `<div class="card" style="margin-top:14px;padding:16px;border-color:rgba(139,124,255,.4)">
      <div class="between"><b style="font-size:13.5px">في تقدّم محفوظ على الجهاز</b><span class="kbd">${when}</span></div>
      <p class="kbd" style="margin-top:8px;line-height:1.9">${fmt(Object.keys(bw || {}).length)} كلمة · ${fmt(Object.keys(bb || {}).length)} في الدفتر — محفوظة من قبل مسح أو استبدال.</p>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="btn primary" data-bk="restore" style="flex:1;padding:11px">رجّعها</button>
        <button class="btn ghost" data-bk="drop" style="flex:1;padding:11px">امسحها</button>
      </div>
      <p class="kbd" id="bkMsg" style="margin-top:9px;min-height:16px"></p>
    </div>`;
  } catch (e) { return ''; }
}
function backupDo(kind) {
  try {
    if (kind === 'restore') {
      const bw = S._backupWords || {}, bb = S._backupBook || {};
      Object.keys(bw).forEach((id) => {
        const cur = S.words[id], old = bw[id] || {};
        if (!cur) S.words[id] = old;
        else S.words[id] = Object.assign({}, old, { rev: Math.max(Number(cur.rev || 0), Number(old.rev || 0)) + 1 });
      });
      Object.keys(bb).forEach((id) => { if (!S.mistakes[id]) S.mistakes[id] = bb[id]; });
      if (S._backupStats && !S.xp) { S.xp = Number(S._backupStats.xp || 0); }
      delete S._backupWords; delete S._backupBook; delete S._backupStats; delete S._backupAt;
      save(); render();
      try { if (typeof CloudSync !== 'undefined') CloudSync.syncNow(); } catch (e) { failNote('النسخة الاحتياطية', e); }
      toast('رجعت النسخة المحفوظة');
      return;
    }
    delete S._backupWords; delete S._backupBook; delete S._backupStats; delete S._backupAt;
    save(); render(); toast('اتمسحت النسخة المحفوظة');
  } catch (e) { failNote('النسخة الاحتياطية', e); }
}
function accountCard() {
  const on = (typeof CloudAuth !== 'undefined') && CloudAuth.isIn();
  const u = on ? CloudAuth.user() : null;
  const mail = (u && u.email) ? u.email : '';
  const last = (typeof CloudSync !== 'undefined' && CloudSync.lastSync) ? new Date(CloudSync.lastSync).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
  if (!on) {
    return `<div class="card" style="margin-top:14px;padding:16px">
      <div class="between"><b style="font-size:13.5px">الحساب</b><span class="kbd">ضيف</span></div>
      <p class="kbd" style="margin-top:8px;line-height:1.8">سجّل دخولك عشان تقدمك يتحفظ على حسابك ويرجع لك على أي جهاز.</p>
      <input id="accMail" class="inp" type="email" inputmode="email" autocomplete="email" placeholder="الإيميل" style="margin-top:10px;width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);font-family:inherit">
      <input id="accPass" class="inp" type="password" autocomplete="current-password" placeholder="الباسورد (6 حروف على الأقل)" style="margin-top:8px;width:100%;padding:11px;border-radius:12px;border:1px solid var(--line);font-family:inherit">
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="btn primary" data-acc="in" style="flex:1;padding:11px">دخول</button>
        <button class="btn ghost" data-acc="up" style="flex:1;padding:11px">حساب جديد</button>
      </div>
      <p class="kbd" id="accMsg" style="margin-top:9px;min-height:16px"></p>
    </div>`;
  }
  return `<div class="card" style="margin-top:14px;padding:16px">
    <div class="between"><b style="font-size:13.5px">الحساب</b><span class="kbd">${bdi(mail)}</span></div>
    <p class="kbd" style="margin-top:8px">آخر مزامنة: ${last || 'لسه'}${(typeof SyncQueue !== 'undefined' && SyncQueue.size()) ? ' · فيه ' + cnt(SyncQueue.size(), 'تغيير') + ' لسه ما اتزامنش' : ' · كله متزامن ✓'}</p>
    <div style="margin-top:12px">
      <p class="kbd" style="margin-bottom:6px">اسمك (بيستخدمه المدرّب في المحادثة)</p>
      <div style="display:flex;gap:8px">
        <input id="myName" class="inp" type="text" autocomplete="name" placeholder="اكتب اسمك" value="${escH(identityName() || '')}" style="flex:1;padding:11px">
        <button class="btn primary" data-namesave="1" style="padding:11px 16px">حفظ</button>
      </div>
    </div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn primary" data-acc="sync" style="flex:1;padding:11px">زامن دلوقتي</button>
      <button class="btn" data-acc="out" style="flex:1;padding:11px">خروج</button>
    </div>
    <p class="kbd" style="margin-top:10px;line-height:1.9">عايز تبدأ من نسخة السحابة؟ ده بيمسح اللي على الجهاز.</p>
    <button class="btn ghost full" data-acc="fromcloud" style="margin-top:6px;padding:11px">ابدأ من نسخة السحابة</button>
    <p class="kbd" id="accMsg" style="margin-top:9px;min-height:16px"></p>
  </div>`;
}
function accMsg(t, bad) {
  const el = document.getElementById('accMsg');
  if (!el) return;
  el.textContent = t;
  el.style.color = bad ? '#b42318' : '';
}
function accErr(r) { return authErr(r); }
function accDo(kind) {
  const mailEl = document.getElementById('accMail');
  const passEl = document.getElementById('accPass');
  const mail = mailEl ? mailEl.value.trim() : '';
  const pass = passEl ? passEl.value : '';
  if (kind === 'fromcloud') {
    const ok = (typeof window !== 'undefined' && window.confirm) ? window.confirm('هيتمسح تقدّم الجهاز ويتبدّل بنسخة حسابك على السحابة. نسخة احتياطية بتتحفظ جوه التطبيق. تكمّل؟') : false;
    if (!ok) { accMsg('اتلغى — مفيش حاجة اتغيّرت'); return; }
    try {
      S._backupWords = Object.assign({}, S.words || {});
      S._backupBook = Object.assign({}, S.mistakes || {});
      S._backupAt = Date.now();
      S.words = {}; S.mistakes = {}; S.xp = 0; S.streak = 0; S.days = {}; S.lastDay = null;
      S.lessons = {}; S.lp = {}; S.sk = {}; S.units = {}; S.bookDeleted = {}; S.skBackfilled = 0;
      try { clearSess(); } catch (e) { failNote('بيانات الحساب', e); }
      try { clearRun(); } catch (e) { failNote('بيانات الحساب', e); }
      save();
    } catch (e) { failNote('بيانات الحساب', e); }
    accMsg('بجيب نسخة السحابة…');
    CloudSync.syncNow().then(() => CloudSync.pull(CloudAuth.session())).then(() => { render(); toast('بقت نسخة السحابة'); }).catch(() => { render(); accMsg('نسخة السحابة مش جاية دلوقتي — شغلك محفوظ على الجهاز.', true); });
    return;
  }
  if (kind === 'out') {
    CloudAuth.signOut().then(() => { AUTH = { view: 'in', busy: false, err: '', mail: '', name: '', done: null }; accMsg('خرجت. تقدمك على الجهاز زي ما هو.'); render(); });
    return;
  }
  if (kind === 'sync') {
    accMsg('بزامن…');
    CloudSync.syncNow().then((r) => { accMsg(r && r.ok ? 'اتزامن ✓' : 'المزامنة ما تمتش'); render(); });
    return;
  }
  if (!mail || !pass) { accMsg('اكتب الإيميل والباسورد.', true); return; }
  if (pass.length < 6) { accMsg('الباسورد ٦ حروف على الأقل.', true); return; }
  accMsg(kind === 'up' ? 'بعمل الحساب…' : 'بدخل…');
  const call = kind === 'up' ? CloudAuth.signUp(mail, pass) : CloudAuth.signIn(mail, pass);
  call.then((r) => {
    if (r && r.ok && CloudAuth.isIn()) { if (kind === 'up') resetForNewAccount(); afterAuth(); return; }
    if (r && r.ok && kind === 'up') { accMsg('الحساب اتعمل — افتح الإيميل وأكّد الحساب وبعدها ادخل.'); return; }
    accMsg(accErr(r), true);
  }).catch((e) => accMsg('مشكلة في الشبكة', true));
}
document.addEventListener('click', (e) => {
  const fs = e.target.closest && e.target.closest('[data-fixstuck]');
  if (fs) {
    e.preventDefault();
    try {
      Object.keys(S.words || {}).forEach((id) => { S.words[id].dirty = 1; });
      S._pushStuck = 0; S._lastPush = 0; save();
      try { CloudSync.markDirty(); } catch (e) {}
      const ses = CloudAuth.session();
      const go = ses ? CloudSync.push(ses).then((r) => ({ ok: !!(r && r.ok) })) : Promise.resolve({ ok: false });
      go.then((r) => { render(); toast(r.ok ? 'اترفعوا ✓' : 'شغلك محفوظ على الجهاز — هيتزامن لما النت يرجع'); });
    } catch (err) { toast('شغلك محفوظ على الجهاز — هيتزامن لما النت يرجع'); }
    return;
  }
  const bk = e.target.closest && e.target.closest('[data-bk]');
  if (bk) { e.preventDefault(); backupDo(bk.getAttribute('data-bk')); return; }
  const b = e.target.closest && e.target.closest('[data-acc]');
  if (b) { e.preventDefault(); accDo(b.getAttribute('data-acc')); return; }
  if (e.target.closest && e.target.closest('[data-namesave]')) { e.preventDefault(); nameSave(); return; }
});

function screenNew() {
  const seen = clSeen();
  if (!seen) clMarkSeen();   /* فتح السجل = قراءته، فالنقطة بتطفي */
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="settings">${ico('chev', 15)} رجوع</button>
      <span class="kbd">${fmt(CHANGELOG.length)} تغيير</span>
    </div>
    <p class="h1" style="font-size:20px">الجديد في المنصة</p>
    <p class="sub" style="margin-top:4px">كل سطر اتغيّر فعلًا في يومه — مش خطة ولا وعد.</p>
    ${CHANGELOG.map((x) => `<div class="card" style="padding:13px 15px;margin-top:8px">
      <div class="between" style="align-items:flex-start;gap:8px">
        <span style="flex:1;font-size:13.5px;font-weight:700;line-height:1.8">${bdi(x.t)}</span>
        <span class="kbd" style="flex:none">${bdi(x.d)}</span>
      </div>
      ${x.go ? `<button class="alink" data-go="${x.go.replace('#/', '')}" style="margin-top:6px;font-family:inherit;font-size:12px;background:none;border:0;color:var(--violet);font-weight:800;padding:0">افتح المكان ←</button>` : ''}
    </div>`).join('')}
    ${seen ? '' : `<button class="btn ghost full" style="margin-top:14px" data-newseen="1">تمام، شفت الجديد</button>`}
  </div>`;
}
function screenSettings() {
  const cur = S.theme || 'light';
  const curLabel = cur === 'white' ? 'أبيض' : cur === 'dark' ? 'غامق' : 'فاتح';
  return `<div class="screen"><div class="md">
    <p class="h1">الإعدادات</p>
    <p class="sub">شكل التطبيق والصوت وبياناتك</p>


    <div class="card" style="margin-top:12px;padding:16px">
      <div class="between"><b style="font-size:13.5px">النطق والأصوات</b>
        <button class="btn ghost" id="soundBtn" style="padding:8px 14px;font-size:12px">${S.sound ? ico('vol', 14) + ' شغال' : ico('volOff', 14) + ' مقفول'}</button></div>
      <div class="between" style="margin-top:18px"><b style="font-size:13.5px">أقصى كلمات جديدة في اليوم</b><span class="chip">${fmt(S.goal)} جديدة</span></div>
      <p class="kbd" style="margin-top:6px;line-height:1.8">ده سقف الجديد بس — المستحق للمراجعة بيتحسب لوحده كل يوم من اللي محتاجك فعلًا.</p>
      <input type="range" id="goal" min="5" max="60" step="5" value="${S.goal}" style="width:100%;margin-top:14px;accent-color:var(--violet)" />
      <div class="between" style="margin-top:6px;font-size:11.5px;color:var(--ink3);font-weight:700"><span>${fmt(5)}</span><span>${fmt(60)}</span></div>
    </div>

    <p class="kbd" style="margin-top:10px;line-height:1.8">مواقف الكلام المتولّدة محفوظة على الجهاز ده — لو دخلت من جهاز تاني بتتولّد من جديد.</p>

    <div class="card" style="margin-top:14px;padding:16px">
      <div class="between"><b style="font-size:13.5px">الوضع</b><span class="kbd">${curLabel}</span></div>
      <div class="modes" style="margin-top:12px">
        ${MODES.map(([k, label, desc]) => `<button class="mode ${cur === k ? 'on' : ''}" data-theme-set="${k}">
          <span class="sw ${k}"><i></i><i></i><i></i></span>
          <b>${label}</b><span>${desc}</span>
        </button>`).join('')}
      </div>
    </div>

    <div class="card" style="margin-top:12px;padding:16px">
      <div class="between"><b style="font-size:13.5px">أخلص A1 في</b><span class="kbd">${planStats().finishLabel}</span></div>
      <div class="seg" style="margin-top:10px">
        ${PLAN_DAYS.map((d) => `<button class="${plan().days === d ? 'on' : ''}" data-plan-days="${d}">${fmt(d)} يوم</button>`).join('')}
      </div>
      <p class="kbd" style="margin-top:10px">هدفك اليومي ${fmt(S.goal)} كلمة. على الوتيرة دي تخلص ${planStats().finishLabel} — باقي ${fmt(planStats().unitsLeft)} وحدة و${fmt(planStats().wordsLeft)} كلمة.</p>
    </div>

    <div class="card" style="margin-top:12px;padding:16px">
      <div class="between"><b style="font-size:13.5px">طول الجلسة اليومية</b><span class="kbd">${plan().min === 0 ? 'الكل' : fmt(plan().min) + ' دقيقة'}</span></div>
      <div class="seg" style="margin-top:10px">
        ${SESSION_MIN.map((m) => `<button class="${plan().min === m ? 'on' : ''}" data-session-min="${m}">${m === 0 ? 'الكل' : fmt(m) + ' د'}</button>`).join('')}
      </div>
      <p class="kbd" style="margin-top:10px">الجلسة هتبقى حوالي ${fmt(sessionCap())} كلمة + ${fmt(skillCap())} سؤال لكل مهارة. المهارات السبعة موجودة في كل الأحوال.</p>
    </div>

    <button class="card" data-go="book" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:15px;margin-top:12px;font-family:inherit;color:var(--ink);cursor:pointer">
      <span class="row" style="gap:10px;align-items:center"><span style="display:inline-flex;color:var(--rose)">${ico('book',18)}</span>
        <b style="font-size:13.5px">دفتر الأخطاء</b></span>
      <span class="kbd" style="font-size:11.5px">${fmt(bookCount())} غلطة</span>
    </button>

    ${typeof vidPanelCard === 'function' ? vidPanelCard() : ''}
    <div class="card" style="margin-top:12px;padding:16px">
      <b style="font-size:13.5px">بياناتك</b>
      <p class="kbd" style="margin-top:6px;line-height:1.9">تقدّمك محفوظ على جهازك، وبيتزامن مع حسابك لما يكون فيه نت. يشتغل أوفلاين عادي. تقدر تصدّر نسخة تحتفظ بها في أي وقت، أو تستوردها على جهاز تاني.</p>
      <button class="btn primary full" style="margin-top:12px;padding:12px" id="expBtn">${ico('check', 15)} صدّر تقدمي في ملف</button>
      <label class="btn ghost full" style="margin-top:8px;padding:12px;display:block;text-align:center;cursor:pointer">استورد ملف تقدم<input id="impFile" type="file" accept="application/json,.json" style="display:none"></label>
      ${IMP ? `<div class="card" style="margin-top:12px;padding:12px;background:var(--surface2)">
        <b style="font-size:12.5px">الملف ده فيه</b>
        <p class="kbd" style="margin-top:6px;line-height:1.9">${bdi(cnt(IMP.sum.words, 'word') + ' · ' + cnt(IMP.sum.mistakes, 'word') + ' في دفتر الأخطاء · ' + fmt(IMP.sum.days) + ' يوم مسجّل')}${IMP.sum.exportedAt ? `<br>اتصدّر: ${bdi(IMP.sum.exportedAt.slice(0, 10))}` : ''}${IMP.sum.valid ? '' : '<br>⚠ صيغة الملف مش معروفة'}</p>
        <p class="kbd" style="margin-top:6px">تقدمك الحالي: ${bdi(cnt(Object.keys(S.words || {}).length, 'word'))}</p>
        <button class="btn primary full" style="margin-top:10px;padding:12px" id="impYes">استبدل بتقدم الملف</button>
        <button class="btn ghost full" style="margin-top:8px;padding:11px" id="impNo">إلغاء</button>
      </div>` : ''}
      <button class="btn ghost full" id="resetBtn" style="margin-top:12px;color:var(--rose)">مسح التقدم والبدء من جديد</button>
    </div>

    ${accountCard()}
    ${backupCard()}

    <div class="card" style="margin-top:12px;padding:16px">
      <div class="between"><b style="font-size:13.5px">صحة التطبيق</b><span class="kbd">النسخة <span class="en" dir="ltr">${APP_VER}</span></span></div>
      <p class="kbd" style="margin-top:8px">${(() => {
        const b = Number((S.perf && S.perf.boot) || 0);
        if (!b) return 'فتح التطبيق: تمام';
        if (b < 1000) return 'فتح التطبيق: أقل من ثانية';
        return 'فتح التطبيق في ' + String(Math.round((b / 1000) * 10) / 10).replace('.', '٫') + ' ثانية';
      })()}</p>
      ${Number(S.talkGenFail || 0) > 0 ? `<p class="kbd" style="margin-top:4px">جهّزنا مواقف الكلام محليًا ${fmt(S.talkGenFail)} ${Number(S.talkGenFail) === 1 ? 'مرة' : 'مرات'} — مفيش حاجة وقفت.</p>` : ''}
      ${Number(S._pushStuck || 0) > 0 ? `<p class="kbd" style="margin-top:4px">التقدّم محفوظ على جهازك، وهيترفع لوحده أول ما الشبكة ترجع.</p>` : ''}
      ${(S.errs || []).length ? `<p class="kbd" style="margin-top:6px">النظام عدّى ${(S.errs || []).length === 1 ? 'عقبة تقنية واحدة' : fmt((S.errs || []).length) + ' عقبات تقنية'} لوحده — كل حاجة شغالة.</p>
      <button class="btn ghost full" style="margin-top:10px;padding:10px;font-size:12px" id="errClear">امسح السجل</button>` : '<p class="kbd" style="margin-top:6px">كله تمام ✓</p>'}
    </div>
    ${typeof scCoachCard === 'function' ? scCoachCard() : ''}

    <p class="kbd" style="text-align:center;margin-top:14px"><span class="en">Learn English</span> · ${cnt(WORDS.length, 'word')}<br>النسخة <span class="en" dir="ltr">${APP_VER}</span></p>
  </div></div>`;
}
/* ================= نظام الوحدات والجلسة اليومية ================= */
const BYID = {};
WORDS.forEach((w) => { BYID[w.id] = w; });
const UNITS_N = {};
UNITS.forEach((u) => { UNITS_N[u.n] = u; });
const SKILLS = [
  ['word', 'مفردات', 'layers'],
  ['grammar', 'قواعد', 'brain'],
  ['listen', 'استماع', 'vol'],
  ['read', 'قراءة', 'book'],
  ['write', 'كتابة', 'check'],
  ['pron', 'نطق', 'bolt'],
  ['speak', 'تحدث', 'play']
];

function uState(id) { if (!S.units) S.units = {}; if (!S.units[id]) S.units[id] = {}; return S.units[id]; }
function unitPassed(id) { return !!uState(id).passed; }
function unitUnlocked(n) { if (n <= 1) return true; const p = UNITS_N[n - 1]; return p ? unitPassed(p.id) : true; }
function unitWords(u) { return u.words.map((id) => BYID[id]).filter(Boolean); }
function contentOf(u) { return (typeof UCONTENT !== 'undefined' && UCONTENT[u.id]) || null; }
/* الوحدة «بتعدّي» لما كل الأقسام اللي ليها محتوى فيها تخلص */
function unitSections(u) {
  const c = contentOf(u); if (!c) return [];
  return ['read', 'listen', 'write', 'speak', 'pron'].filter((k) => c[k] && Array.isArray(c[k].items) && c[k].items.length);
}
function unitMarkIfDone(id) {
  try {
    const u = UNITS_N[id] || UNITS.find((x) => x.id === id); if (!u) return false;
    const need = unitSections(u); if (!need.length) return false;
    const st = uState(u.id);
    if (need.every((k) => st[k])) { if (!st.passed) { st.passed = 1; st.passedAt = Date.now(); save(); } return true; }
  } catch (e) {}
  return false;
}
function passedCount() { return UNITS.filter((u) => unitPassed(u.id)).length; }
function nextUnit() { for (const u of UNITS) if (!unitPassed(u.id)) return u; return UNITS[UNITS.length - 1]; }
function unitStudied(u) { const ws = unitWords(u); return ws.filter((w) => S.words[w.id]).length; }
function unitReady(u) { return unitStudied(u) >= Math.ceil(unitWords(u).length * 0.8); }
const PLAN_DAYS = [30, 60, 90, 120];
const SESSION_MIN = [10, 20, 30, 0];
function plan() { if (!S.plan) S.plan = { days: 60, min: 20 }; return S.plan; }
function planStats() {
  const p = plan(), total = WORDS.length, studied = Object.keys(S.words).length;
  const created = new Date((S.created || todayKey()) + 'T00:00:00');
  const elapsed = Math.max(1, Math.round((Date.now() - created.getTime()) / 864e5) + 1);
  const daysLeft = Math.max(1, p.days - elapsed + 1);
  const wordsLeft = Math.max(0, total - studied);
  const perDay = Math.ceil(wordsLeft / daysLeft);
  const expected = Math.min(total, Math.round((total * Math.min(1, elapsed / p.days))));
  const delta = studied - expected;
  const finish = new Date(); finish.setDate(finish.getDate() + daysLeft - 1);
  const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return { p, total, studied, unitsLeft: UNITS.length - passedCount(), elapsed, daysLeft, wordsLeft, perDay, expected, delta, finishLabel: `${fmt(finish.getDate())} ${MONTHS[finish.getMonth()]}` };
}
function sessionCap() { const p = plan(); return p.min === 0 ? 14 : Math.max(4, Math.round(p.min / 2)); }
function skillCap() { const p = plan(); return p.min === 0 ? 5 : p.min <= 10 ? 2 : p.min <= 20 ? 3 : 4; }
function daySeed() { const d = new Date(); return d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); }

/* ---------- كارت خطة A1 ---------- */
function unitPathCard() {
  const cur = nextUnit(), done = passedCount();
  const pct = Math.round((done / UNITS.length) * 100);
  return `<div class="card" style="padding:15px;margin-top:12px">
    <div class="between"><b style="font-size:13.5px">خطة A1</b><span class="kbd">${fmtLat(done)} من ${fmtLat(UNITS.length)} وحدة</span></div>
    <div class="stack" style="margin-top:10px;height:9px"><i style="width:${pct}%;background:linear-gradient(90deg,var(--violet),var(--mint))"></i></div>
    <button class="urow" data-unit="${cur ? cur.n : UNITS.length}">
      <span class="unum">${cur ? fmt(cur.n) : fmt(UNITS.length)}</span>
      <span class="utx"><b>${cur ? cur.title : 'خلصت كل الوحدات'}</b>
        <i>${cur ? `${fmt(unitStudied(cur))} من ${cnt(cur.size, 'word')} اتدربت · ${fmt(unitLessons(cur).length)} درس` : 'مبروك 🎉'}</i>
        ${cur ? `<span class="ubar"><i style="width:${Math.round((unitStudied(cur) / cur.size) * 100)}%"></i></span>` : ''}</span>
      <span class="uside">${ico('chev', 16)}</span>
    </button>
    <button class="btn full" style="margin-top:8px" data-go="map">خريطة الوحدات</button>
  </div>`;
}

/* ---------- خريطة الوحدات ---------- */
function screenMap() {
  const cur = nextUnit();
  return `<div class="screen">
    <div class="between"><button class="backbtn" data-go="home">${ico('chev', 15)} رجوع</button><span class="kbd">${fmtLat(passedCount())} من ${fmtLat(UNITS.length)}</span></div>
    <p class="h1" style="margin-top:12px">خريطة الوحدات</p>
    <p class="sub">${fmtLat(UNITS.length)} وحدة. كل وحدة بتفتح لما تنجح في اللي قبلها بـ٨٠٪.</p>
    <div class="card" style="padding:14px;margin-top:14px">
      <div class="mgrid">${UNITS.map((u) => {
        const ok = unitPassed(u.id), open = unitUnlocked(u.n), isCur = cur && cur.id === u.id && !ok;
        return `<button class="mnode ${ok ? 'done' : ''} ${isCur ? 'cur' : ''} ${open ? '' : 'off'}" ${open ? `data-unit="${u.n}"` : 'disabled'} title="وحدة ${fmt(u.n)} · ${u.title}">${ok ? ico('check', 14) : fmt(u.n)}</button>`;
      }).join('')}</div>
      <div class="legend">
        <span><i class="lg" style="background:var(--mint)"></i> خلصتها</span>
        <span><i class="lg" style="background:var(--violet)"></i> الحالية</span>
        <span><i class="lg" style="background:var(--track2)"></i> مقفولة</span>
      </div>
    </div>
    ${cur ? `<button class="urow" data-unit="${cur.n}" style="margin-top:12px">
      <span class="unum">${fmt(cur.n)}</span>
      <span class="utx"><b>${cur.title}</b><i>${fmt(unitStudied(cur))} من ${cnt(cur.size, 'word')} اتدربت</i></span>
      <span class="uside">${ico('chev', 16)}</span></button>` : ''}
  </div>`;
}

/* ---------- دروس الوحدة ---------- */
const LESSON_META = {
  word: ['layers', 'كلمات الوحدة'],
  grammar: ['brain', 'القواعد'],
  listen: ['vol', 'الاستماع'],
  read: ['book', 'القراءة'],
  write: ['check', 'الكتابة'],
  pron: ['bolt', 'النطق'],
  speak: ['play', 'التحدث']
};
function unitLessons(u) {
  const c = contentOf(u), ws = unitWords(u), out = [];
  const mins = (n) => Math.max(2, Math.round(Math.min(n, 8) * 0.7));
  if (ws.length >= 4) out.push({ k: 'word', title: 'كلمات الوحدة', sub: `${cnt(ws.length, 'word')} · ${u.topics.slice(0, 2).join(' · ')}`, n: ws.length });
  if (c && c.grammar && c.grammar.items && c.grammar.items.length)
    out.push({ k: 'grammar', title: 'قواعد · ' + (c.grammar.title || 'الوحدة'), sub: 'شرح + تمارين على القاعدة', n: c.grammar.items.length });
  if (c && c.listen && c.listen.items && c.listen.items.length)
    out.push({ k: 'listen', title: 'استماع', sub: 'تسمع جملة وتختار المعنى', n: c.listen.items.length });
  if (c && c.read && c.read.items && c.read.items.length)
    out.push({ k: 'read', title: 'قراءة · ' + (c.read.title || 'نص قصير'), sub: 'نص قصير وأسئلة فهم', n: c.read.items.length });
  if (c && c.write && c.write.items && c.write.items.length)
    out.push({ k: 'write', title: 'كتابة', sub: 'ترتيب كلمات وإكمال جمل', n: c.write.items.length });
  if (c && c.pron && c.pron.items && c.pron.items.length)
    out.push({ k: 'pron', title: 'نطق', sub: 'تمييز الأصوات المتشابهة', n: c.pron.items.length });
  if (c && c.speak && c.speak.items && c.speak.items.length)
    out.push({ k: 'speak', title: 'تحدث', sub: 'تتكلم وتقارن بجملة نموذجية', n: c.speak.items.length });
  out.forEach((l) => { l.min = mins(l.n); });
  return out;
}
function unitLessonsBlock(u) {
  const list = unitLessons(u);
  if (!list.length) return `<div class="card" style="padding:14px;margin-top:12px"><b style="font-size:14px">دروس الوحدة</b><p class="sub" style="margin-top:6px">دروس الوحدة دي لسه بتتكتب. الكلمات والجلسة اليومية شغالين.</p></div>`;
  return `<div class="card" style="padding:6px 14px;margin-top:12px;position:relative">
    <div style="position:absolute;right:31px;top:28px;bottom:28px;width:2px;background:var(--line)"></div>
    ${list.map((l, i) => {
      const first = i === 0;
      const node = `<span style="width:34px;height:34px;border-radius:12px;background:${first ? 'var(--primary)' : mdSkillBg(l.k)};color:${first ? '#fff' : mdSkillColor(l.k)};display:flex;align-items:center;justify-content:center;flex:0 0 auto;position:relative;z-index:1;${first ? 'box-shadow:0 6px 14px -8px rgba(91,52,232,.9)' : ''}">${ico(first ? 'play' : (LESSON_META[l.k] || ['bolt'])[0], first ? 16 : 17)}</span>`;
      return `<button class="rowitem" data-udrill="${l.k}:${u.n}" style="border:0;background:none;font-family:inherit;color:inherit;text-align:right;cursor:pointer">
        ${node}
        <span class="grow"><b style="font-size:14px">${bdi(l.title)}</b><span class="sub" style="display:block;font-size:12px">${bdi(l.sub)} · ${fmt(l.min)} دقايق</span></span>
        <span class="btn ${first ? '' : 'ghost'}" style="height:34px;min-height:34px;padding:0 14px;font-size:12.5px">${first ? 'ابدأ' : ''}${first ? '' : ico('chev', 15)}</span>
      </button>`;
    }).join('')}
  </div>`;
}

/* ---------- شاشة الوحدة ---------- */
/* فيديو الشرح العربي بتاع الوحدة — ظاهر في شاشتها على طول (مش فيديو استماع) */
function unitVideoCard(n) {
  const v = UAR[String(n)];
  if (!v || !v.videoId) return '';
  const item = { source: 'yt', videoId: v.videoId, title: v.title || '', channel: v.channel || '', durationSec: v.durationSec || 0 };
  return `<div class="card" style="padding:14px;margin-top:12px" id="unitVid">
    <div class="between" style="margin-bottom:6px">
      <span class="kbd" style="font-weight:800;color:var(--ink2)">${escH(v.cardLabel || 'شرح عربي للوحدة')}</span>
      <span class="kbd">${bdi('وحدة ' + fmt(n))}</span>
    </div>
    <p style="margin:0;font-size:13.5px;font-weight:700;line-height:1.6" dir="rtl">${escH(v.title || '')}</p>
    <p class="kbd" style="margin:6px 0 0" dir="rtl"><bdi>${escH(v.channel || '')}</bdi>${v.durationSec ? ' · ' + vmmss(v.durationSec) : ''}</p>
    <div style="margin-top:12px">${videoPlayer(item)}</div>
  </div>`;
}
/* ================= قسم «الجمل»: ٤٥ وحدة × ١٠ جمل ================= */
function sentUnits() {
  try { return (typeof USENT !== 'undefined' && USENT && USENT.units) ? USENT.units : []; } catch (e) { return []; }
}
function sentOfUnit(n) {
  const u = sentUnits().filter((x) => Number(x.unit) === Number(n))[0];
  if (!u) return [];
  /* الطول بيتدرج: الأقصر الأول — ترتيب حتمي بالمفتاح عند التساوي */
  return (u.sentences || []).slice().sort((x, y) => (Number(x.len || 0) - Number(y.len || 0)) || String(x.id).localeCompare(String(y.id)));
}
function sentDone() { try { if (!S.sentDone) S.sentDone = {}; return S.sentDone; } catch (e) { return {}; } }
function sentIsDone(id) { const d = sentDone(); return !!d[String(id)]; }
function sentDoneInUnit(n) { return sentOfUnit(n).filter((x) => sentIsDone(x.id)).length; }
/* «خلصتها»: الجملة اتقالت صح في المحادثة أو التمرين — مطابقة نصية + صفر ملاحظات قواعد.
   حقل جديد جنب التقدم القديم: مفيش أي تغيير في تخزين التقدم الموجود. */
function sentNorm(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function sentFind(t) {
  const n = sentNorm(t);
  if (n.length < 3) return null;
  const all = sentUnits();
  for (let i = 0; i < all.length; i++) {
    const ss = all[i].sentences || [];
    for (let j = 0; j < ss.length; j++) if (sentNorm(ss[j].en) === n) return ss[j];
  }
  return null;
}
function sentMark(t) {
  try {
    const hit = sentFind(t);
    if (!hit) return false;
    const d = sentDone();
    if (d[hit.id]) return false;
    try { if (typeof LFG !== 'undefined' && LFG && LFG.M && LFG.M.lfAgreeHits && LFG.M.lfAgreeHits(String(t).toLowerCase()).length) return false; } catch (e) {}
    d[hit.id] = Date.now();
    save();
    return true;
  } catch (e) { return false; }
}
function screenSent() {
  const units = sentUnits();
  const total = units.reduce((s, u) => s + (u.sentences || []).length, 0);
  const done = units.reduce((s, u) => s + sentDoneInUnit(u.unit), 0);
  return `<div class="screen">
    <p class="h1" style="margin-top:6px">الجمل</p>
    <p class="sub">${fmt(units.length)} وحدة · ${fmt(total)} جملة — كل جملة من كلمات الوحدات اللي قبلها.</p>
    <div class="card" style="padding:12px 14px;margin-top:10px">
      <div class="row" style="justify-content:space-between;margin-bottom:7px"><span class="lbl">اللي خلصته</span><span class="sub mono" style="font-size:12px"><span class="en">${fmt(done)} / ${fmt(total)}</span></span></div>
      <div class="bar"><i style="width:${total ? Math.round((done / total) * 100) : 0}%"></i></div>
    </div>
    ${units.map((u) => {
      const n = Number(u.unit);
      const open = (typeof unitUnlocked === 'function') ? unitUnlocked(n) : true;
      const c = sentDoneInUnit(n);
      const cnt = (u.sentences || []).length;
      const ttl = (typeof UNITS_N !== 'undefined' && UNITS_N[n] && UNITS_N[n].title) ? String(UNITS_N[n].title).split('·')[0].trim() : '';
      return `<button class="qrow" ${open ? `data-sentunit="${n}"` : 'disabled'} style="${open ? '' : 'opacity:.55'}">
        <span class="ic" style="color:${open ? 'var(--violet)' : 'var(--muted)'}">${ico(open ? 'chat' : 'lock', 18)}</span>
        <span class="tx"><b>وحدة ${fmt(n)}${ttl ? ' · ' + bdi(ttl) : ''}</b><i>${cnt ? fmt(cnt) + ' جملة' : 'لسه فاضية'}${c ? ' · خلصت ' + fmt(c) : ''}</i></span></button>`;
    }).join('')}
  </div>`;
}
function screenSentUnit(n) {
  const list = sentOfUnit(n);
  if (!list.length) return screenSent();
  const c = sentDoneInUnit(n);
  return `<div class="screen">
    <button class="backbtn" data-go="sent">${ico('chev', 15)} رجوع</button>
    <p class="h1" style="margin-top:12px">جمل وحدة ${fmt(n)}</p>
    <p class="sub">${fmt(list.length)} جملة · خلصت ${fmt(c)} — مرتبة من الأقصر للأطول.</p>
    <div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">
      ${list.map((s) => {
        const done = sentIsDone(s.id);
        return `<div class="sbub${done ? ' done' : ''}" data-sent="${escH(s.id)}" data-len="${Number(s.len || 0)}">
          <button class="sspk" data-say="${String(s.en).replace(/"/g, '&quot;')}" aria-label="اسمع">${ico('vol', 18)}</button>
          <div class="stx">
            <b class="sen" dir="ltr">${escH(s.en)}</b>
            <span class="sar" dir="rtl">${escH(s.ar)}</span>
            ${done ? `<span class="sdone">خلصتها ✓</span>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function screenUnit(n) {
  const u = UNITS_N[n];
  if (!u) return screenHome();
  if (!unitUnlocked(n)) {
    const prev = UNITS_N[n - 1];
    return `<div class="screen">
      <button class="backbtn" data-go="home">${ico('chev', 15)} رجوع</button>
      <div class="card" style="padding:26px;margin-top:16px;text-align:center">
        <div style="display:inline-flex;color:var(--muted)">${ico('lock', 30)}</div>
        <p class="h1" style="margin-top:12px">الوحدة ${fmt(n)} مقفولة</p>
        <p class="sub">تفتح لما تنجح في اختبار الوحدة ${fmt(n - 1)}${prev ? ` · ${prev.title}` : ''}</p>
        <button class="btn primary full" style="margin-top:16px" data-unit="${n - 1}">ارجع للوحدة ${fmt(n - 1)}</button>
      </div>
    </div>`;
  }
  const c = contentOf(u);
  const ws = unitWords(u), st = uState(u.id);
  const studied = unitStudied(u), pct = Math.round((studied / ws.length) * 100);
  const ready = unitReady(u), passed = unitPassed(u.id);
  const best = st.test;
  return `<div class="screen">
    <div class="between"><button class="backbtn" data-go="home">${ico('chev', 15)} رجوع</button><span class="kbd">وحدة ${fmtLat(n)} من ${fmtLat(UNITS.length)}</span></div>
    ${(() => { const m = u.title.match(/^(.*?) · جزء ([٠-٩0-9])\/([٠-٩0-9])$/); return `<p class="h1" style="margin-top:12px">${m ? m[1] : u.title}</p>
    ${m ? `<span class="chip" style="margin-top:8px;display:inline-block">جزء ${fmt(+m[2])} من ${fmt(+m[3])}</span>` : ''}`; })()}
    <p class="sub">${c && c.mission ? c.mission : `اتقن ${cnt(u.size, 'word')} واستخدمها في جمل`}</p>
    ${unitVideoCard(n)}
    ${convHtml(n)}

    <div class="card" style="padding:12px 14px;margin-top:12px">
      <div class="row" style="justify-content:space-between;margin-bottom:7px">
        <span class="lbl">تقدمك في خطة A1</span><span class="sub mono" style="font-size:12px"><span class="en">${fmt(passedCount())} من ${fmt(UNITS.length)}</span></span>
      </div>
      <div class="bar"><i style="width:${Math.round((passedCount() / UNITS.length) * 100)}%"></i></div>
    </div>

    ${unitLessonsBlock(u)}

    <div class="card" style="padding:15px;margin-top:14px">
      <div class="between"><b style="font-size:13px">كلمات الوحدة</b><span class="kbd">${fmt(studied)} من ${fmt(ws.length)} اتدربت</span></div>
      <div class="stack" style="margin-top:9px;height:9px"><i style="width:${pct}%;background:linear-gradient(90deg,var(--violet),var(--mint))"></i></div>
      <div class="skills">${SKILLS.map(([k, nm, ic]) => {
        const on = c ? (k === 'word' ? studied > 0 : !!(st[k] || st.sessions)) : k === 'word' && studied > 0;
        return `<span class="sk ${on ? 'on' : ''}">${ico(ic, 13)}${nm}</span>`;
      }).join('')}</div>
      ${c ? '' : '<div class="kbd" style="margin-top:10px">مهارات الوحدة دي لسه بتتضاف.</div>'}
    </div>

    <button class="btn primary full" style="margin-top:12px;padding:17px" data-udrill="word:${n}">${ico('bolt', 17)} ابدأ كلمات الوحدة · ${cnt(ws.length, 'word')}</button>

    <div class="card" style="padding:15px;margin-top:12px">
      <div class="between"><b style="font-size:13px">اختبار الوحدة</b><span class="kbd">${passed ? `أحسن نتيجة ${fmt(best || 0)}٪` : ready ? 'جاهز' : 'محتاج ٨٠٪ من الكلمات'}</span></div>
      <p class="sub" style="margin-top:6px">${passed ? 'الوحدة اللي بعدها مفتوحة. تقدر تعيد الاختبار في أي وقت.' : ready ? '٢٦ سؤال على كل مهارات الوحدة: كلمات وقواعد واستماع وقراءة وكتابة ونطق، وسؤالين تحدث بتتقيّم من صوتك. النجاح ٨٠٪.' : `لازم تتدرب على ${fmt(Math.ceil(ws.length * 0.8))} كلمة من ${fmt(ws.length)} الأول.`}</p>
      <button class="btn full" style="margin-top:10px" data-test="${n}" ${ready ? '' : 'disabled'}>${passed ? 'أعد الاختبار' : 'ابدأ اختبار الوحدة'}</button>
    </div>

    ${passed && UNITS_N[n + 1] ? `<button class="btn full" style="margin-top:10px" data-unit="${n + 1}">الوحدة ${fmt(n + 1)} · ${UNITS_N[n + 1].title}</button>` : ''}
    <p class="kbd" style="text-align:center;margin-top:14px">${u.topics.join(' · ')}</p>
  </div>`;
}

/* ---------- بناء الجلسة اليومية ---------- */
function pickRotate(arr, n, seed) {
  if (!arr || !arr.length) return [];
  const out = [], start = (seed * 7) % arr.length;
  for (let k = 0; k < Math.min(n, arr.length); k++) out.push(arr[(start + k) % arr.length]);
  return out;
}
function varyItem(it) {
  if (!it || !it.opts || it.opts.length < 2) return it;
  const correct = it.opts[it.a];
  const o = shuffleIn(it.opts.slice());
  return { ...it, opts: o, a: o.indexOf(correct) };
}
function buildDaily() {
  const u = nextUnit(), c = contentOf(u), seed = daySeed();
  const cap = sessionCap(), n = skillCap();
  const due = dueWords().slice(0, Math.min(6, cap - 4));
  const fresh = unitWords(u).filter((w) => !S.words[w.id] && !S.seen[w.id]).slice(0, Math.max(4, cap - due.length));
  const words = [...due, ...fresh];
  const wSteps = words.map((w) => ({ kind: 'word', sec: 'word', w }));
  const sSteps = [];
  const steps = [];
  if (c) {
    pickRotate(c.grammar.items, n, seed).forEach((x) => sSteps.push(varyItem({ kind: 'mcq', sec: 'grammar', ...x })));
    pickRotate(c.listen.items, n, seed + 1).forEach((x) => sSteps.push({ kind: 'listen', sec: 'listen', ...x }));
    if (c.read) pickRotate(c.read.items, Math.min(2, n), seed + 2).forEach((x) => sSteps.push({ kind: 'read', sec: 'read', passage: c.read, ...x }));
    pickRotate(c.write.items, Math.min(2, n), seed + 3).forEach((x) => sSteps.push({ ...x, kind: x.kind === 'order' ? 'order' : x.kind === 'type' ? 'type' : 'fill', sec: 'write' }));
    pickRotate(c.pron.items, n, seed + 4).forEach((x) => sSteps.push({ kind: 'pron', sec: 'pron', q: 'سمعت أنهي كلمة؟', why: x.tip, ...x }));
    pickRotate(c.speak.items, 1, seed + 5).forEach((x) => sSteps.push({ kind: 'speak', sec: 'speak', ...x }));
  }
  /* توزيع: مجموعة كلمات ← جرعة مهارات ← مجموعة كلمات ← جرعة مهارات */
  const CH = 3;
  const chunks = (arr, k) => {
    const out = [], size = Math.ceil(arr.length / k);
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
  };
  const wc = chunks(wSteps, CH), sc = chunks(sSteps, CH);
  for (let i = 0; i < Math.max(wc.length, sc.length); i++) {
    if (wc[i]) steps.push(...wc[i]);
    if (sc[i]) steps.push(...sc[i]);
  }
  return { kind: 'daily', u, c, steps, i: 0, ok: 0, picked: null, built: [], done: false };
}

/* ---------- اختبار الوحدة ---------- */
function shuffleIn(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
function vocabItem(w, pool, dir) {
  const distract = pickDistractors(w, 3, pool);
  if (distract.length < 3) return null;
  const list = shuffleIn([w, ...distract]);
  return {
    kind: 'mcq', sec: 'word', w,
    q: dir === 'en2ar' ? `إيه معنى «${w.en}»؟` : `إيه الكلمة اللي معناها «${w.ar}»؟`,
    opts: list.map((x) => (dir === 'en2ar' ? x.ar : x.en)),
    a: list.findIndex((x) => x.id === w.id)
  };
}
function buildTest(u) {
  const words = unitWords(u), c = contentOf(u), items = [];
  shuffleIn(words).slice(0, 8).forEach((w) => { const it = vocabItem(w, words, 'en2ar'); if (it) items.push(it); });
  shuffleIn(words).slice(0, 4).forEach((w) => { const it = vocabItem(w, words, 'ar2en'); if (it) items.push(it); });
  if (c) {
    if (c.grammar) shuffleIn(c.grammar.items).slice(0, 4).forEach((x) => items.push(varyItem({ ...x, kind: 'mcq', sec: 'grammar' })));
    if (c.listen) shuffleIn(c.listen.items).slice(0, 2).forEach((x) => items.push({ ...x, kind: 'listen', sec: 'listen' }));
    if (c.read) shuffleIn(c.read.items).slice(0, 2).forEach((x) => items.push({ ...x, kind: 'read', sec: 'read', passage: c.read }));
    if (c.write) shuffleIn(c.write.items).slice(0, 2).forEach((x) => items.push({ ...x, kind: x.kind === 'order' ? 'order' : x.kind === 'type' ? 'type' : 'fill', sec: 'write' }));
    if (c.pron) shuffleIn(c.pron.items).slice(0, 2).forEach((x) => items.push({ kind: 'pron', sec: 'pron', q: 'سمعت أنهي كلمة؟', why: x.tip, ...x }));
    /* التحدث بيتقاس بالصوت — بنحطه بس لو المتصفح بيدعم التسجيل */
    if (c.speak && typeof SR !== 'undefined' && SR) shuffleIn(c.speak.items).slice(0, 2).forEach((x) => items.push({ ...x, kind: 'speak', sec: 'speak' }));
  }
  return { kind: 'test', u, c, steps: shuffleIn(items), i: 0, ok: 0, picked: null, built: [], done: false };
}

function startDaily() {
  const saved = (!RUN || RUN.kind !== 'daily' || RUN.done) ? loadRun() : null;
  RUN = (saved && saved.kind === 'daily') ? saved : buildDaily();
  go('daily');
}
function startTest(n) { const u = UNITS_N[n]; if (!u) return; RUN = buildTest(u); go('test', { n }); }

/* ---------- شاشة الجلسة ---------- */
let RUN = null;
/* ---------- حفظ الجلسة (استكمال بعد قفل التطبيق) ---------- */
const RUNKEY = 'a1_run_v2';
function runRouteName(r) {
  if (!r) return 'home';
  return r.kind === 'daily' ? 'daily' : r.kind === 'test' ? 'test' : r.kind === 'drill' ? 'drill' : 'lessonrun';
}
let RUN_SAVE_T = 0;
function saveRunSoon() {
  clearTimeout(RUN_SAVE_T);
  RUN_SAVE_T = setTimeout(() => { try { saveRun(); } catch (e) {} }, 260);
}
let RUN_FAILED = false;
function saveRun() {
  try {
    if (!RUN) { localStorage.removeItem(RUNKEY); return; }
    const o = { ...RUN };
    delete o.c;
    o.uN = o.u ? o.u.n : null;
    o.savedDay = todayKey();
    o.savedAt = Date.now();
    delete o.u;
    const raw = JSON.stringify(o);
    /* نفس مسار Store: localStorage + مرآة IDB + بلاغ لو الحفظ فشل */
    if (typeof Store !== 'undefined' && Store.kvSave) Store.kvSave(RUNKEY, raw); else localStorage.setItem(RUNKEY, raw);
    RUN_FAILED = false;
  } catch (e) {
    if (!RUN_FAILED) { RUN_FAILED = true; try { toast('مش قادر أحفظ الجلسة دلوقتي — كمّل وافتح التطبيق تاني.'); } catch (e2) {} }
  }
}
function loadRun() {
  try {
    const raw = localStorage.getItem(RUNKEY);
    if (!raw) return null;
    const r = JSON.parse(raw);
    if (!r || !Array.isArray(r.steps) || !r.steps.length) return null;
    if (r.uN) { r.u = UNITS_N[r.uN]; if (!r.u) return null; r.c = contentOf(r.u); }
    if (r.done && r.doneDay !== todayKey()) return null;
    /* جلسة النهاردة تترجع لو من نفس اليوم — قبل كده كانت بتترمي فبتتبني من الأول */
    if (r.kind === 'daily' && r.savedDay && r.savedDay !== todayKey()) return null;
    return r;
  } catch (e) { return null; }
}
function clearRun() { RUN = null; try { localStorage.removeItem(RUNKEY); } catch (e) {} }

/* ---------- مراجعة النهاردة / كلمات جديدة ---------- */
function buildReview(limit, src) {
  const pool = src === 'new' ? newWords(limit || 5)
    : src === 'book' ? shuffleIn(bookWords()).slice(0, limit || 20)
    : shuffleIn(dueWords()).slice(0, limit || 20);
  if (!pool.length) return null;
  const steps = pool.map((w) => ({ kind: 'word', sec: 'word', w: w, req: false, teach: !S.words[w.id] }));
  return { kind: 'review', src: src || 'due', u: nextUnit(), lvl: 1, steps: steps, i: 0, ok: 0, picked: null, built: [], done: false };
}

function secIndex(k) { return SKILLS.findIndex((s) => s[0] === k); }
/* المرحلة: تعلّم (كلمة أول مرة) → استدعاء (فهم واسترجاع) → تثبيت (إنتاج وتصحيح) */
function stageOf(it) {
  if (!it) return 'recall';
  if (it.stage) return it.stage;
  if (it.kind === 'teach') return 'teach';
  if (it.kind === 'speak' || it.kind === 'pron') return 'fix';
  if (it.kind === 'word') {
    const st = it.w ? S.words[it.w.id] : null;
    if (!st) return 'teach';
    if ((st.bad || 0) > 0 || (st.lapses || 0) > 0) return 'fix';
    return 'recall';
  }
  return 'recall';
}
const STAGES = [['teach', 'تعلّم'], ['recall', 'استدعاء'], ['fix', 'تثبيت']];
function stageStrip() {
  const r = RUN;
  if (!r || !r.steps || !r.steps.length) return '';
  const cur = stageOf(r.steps[r.i]);
  const label = (STAGES.filter(([k]) => k === cur)[0] || ['', ''])[1];
  /* سطر حالة، مش أزرار: مفيش حاجة شكلها قابلة للضغط ومش بتعمل حاجة */
  return `<span class="kbd" data-stage="${cur}" style="font-weight:700;color:var(--ink2)">${label}</span>`;
}
function runTop() {
  const r = RUN, cur = r.steps[r.i] ? r.steps[r.i].sec : null;
  const skills = SKILLS.filter(([k]) => r.steps.some((s) => s.sec === k));
  const due = r.kind === 'review' && r.src === 'due' ? dueWords().length : 0;
  return `<div class="between"><button class="spk" data-quit>${ico('x', 17)}</button>
      <span class="kbd">${r.kind === 'test' ? 'اختبار الوحدة' : r.kind === 'lesson' ? (gLesson(r.lesson) ? gLesson(r.lesson).title : 'درس قواعد') : r.kind === 'drill' ? (SKMETA[r.sk] ? SKMETA[r.sk].name : 'تمرين') : r.kind === 'review' ? (r.src === 'new' ? 'كلمات جديدة' : r.src === 'book' ? 'دفتر الأخطاء' : 'مراجعة') : 'تمرين'} · ${fmt(r.i + 1)} من ${fmt(r.steps.length)}</span></div>
    <div class="row" style="gap:8px;margin-top:10px;align-items:center">
      ${stageStrip()}
      ${due ? `<span class="duechip">${cnt(due, 'word')} مستحقة</span>` : ''}
    </div>
    <div class="qbar" style="margin-top:10px"><i style="width:${(r.i / r.steps.length) * 100}%"></i></div>
    <div class="kbd" style="margin-top:8px;font-weight:700;color:var(--ink2)">${skills.map(([k, nm]) => nm).join(' · ')}${skills.length > 1 && cur ? ' · ' + (SKMETA[cur] ? SKMETA[cur].name : '') : ''}</div>`;
}
const AUTO_NEXT = { ms: 820 }; // إجابة صح = بيعدّي لوحده بعد المدة دي. إجابة غلط = بيستنى، مفيش تخطي (عشان يقرأ الشرح). لو خليتها 0 بيرجع لزرار «كمّل» بس.
function autoAdvance(ok) {
  if (!ok || !(AUTO_NEXT.ms > 0)) return;
  const r = RUN, at = r.i;
  setTimeout(() => { if (RUN === r && !RUN.done && RUN.i === at) nextStep(); }, AUTO_NEXT.ms);
}
function nextStep() {
  if (!RUN) return;
  RUN.i++; RUN.picked = null; RUN.typed = ''; RUN.built = []; RECURL = null; SRES = null;
  if (RUN.i >= RUN.steps.length) finishRun(); else render();
}

/* ===== شرح الخطأ بالموديل: المفتاح هو مصدر الحقيقة، والموديل ما بيغيّروش ===== */
const AI_EXPLAIN = {};
const AI_EXPLAIN_SYS = 'You explain ONE wrong answer to an Egyptian A1 beginner. Arabic only: Egyptian colloquial, words a beginner already knows, no English explanation of an English mistake. The correct answer is GIVEN to you and is not yours to decide. Never invent or change it. If you think the given answer is wrong, do not correct it and do not explain: return {"disagree":true,"why":"","right":"","rule":""}. Otherwise return JSON only: {"disagree":false,"why":"سبب واحد قصير بالعامية المصرية (٦ كلمات أو أقل) ليه اختياره غلط","right":"الإجابة الصح زي ما اتعطتلك بالحرف","rule":"قاعدة واحدة في جملة واحدة بالعامية المصرية"} Never praise, never greet, never write a paragraph, no markdown.';
function aiExplainParse(raw) {
  try {
    const t = String(raw || '').replace(/```json/gi, '').replace(/```/g, '').trim();
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    const o = JSON.parse(t.slice(a, b + 1));
    return (o && typeof o === 'object') ? o : null;
  } catch (e) { return null; }
}
function aiExplainLog(it, picked, key) {
  try {
    if (!S.aiDis) S.aiDis = [];
    S.aiDis.push({ q: String(it.q || '').slice(0, 120), picked: String(picked || '').slice(0, 60), key: String(key || '').slice(0, 60), at: Date.now() });
    if (S.aiDis.length > 50) S.aiDis = S.aiDis.slice(-50);
    save();
  } catch (e) {}
}
/* بترجّع {why, rule} — وفي كل فشل بترجّع نص it.why */
/* مطابقة مرنة للصح: المفتاح هو اللي بيتعرض على الشاشة، والموديل مسموح يزوّد فاعل أو نقطة.
   قبل كده كانت المقارنة بالحرف، فأي إضافة من الموديل كانت بترمي الشرح كله وترجع للنص الجاهز. */
function aiRightOk(right, key) {
  const a = lfNorm(String(right || '')), b = lfNorm(String(key || ''));
  if (!b) return true;
  if (!a) return false;
  if (a === b || a.indexOf(b) > -1) return true;
  const bw = b.split(' ').filter(Boolean), aw = a.split(' ').filter(Boolean);
  if (!bw.length) return true;
  return (bw.filter((w) => aw.indexOf(w) > -1).length / bw.length) >= 0.8;
}
function aiExplainWrong(q, opts, picked, key, why) {
  const fallback = { why: String(why || ''), rule: '' };
  if (typeof aiCall !== 'function') return Promise.resolve(fallback);
  /* السطر «اللي اختاره» ميتعرضش فاضي — سؤال مفتوح مفيش فيه اختيار، فبنبعت اللي كتبه */
  const chose = String(picked || '').trim();
  const user = 'السؤال: ' + String(q || '') + '\nالاختيارات: ' + ((opts || []).join('، ') || 'سؤال مفتوح — مفيش اختيارات')
    + (chose ? '\nاللي اختاره: ' + chose : '')
    + '\nالإجابة الصح (معطاة، ممنوع تغييرها): ' + String(key || '');
  let p;
  try {
    p = aiCall([{ role: 'system', content: AI_EXPLAIN_SYS }, { role: 'user', content: user }], { timeout: 12000, maxTokens: 200, expect: 'json', temperature: 0.2 });
  } catch (e) { return Promise.resolve(fallback); }
  return Promise.resolve(p).then((raw) => {
    const j = aiExplainParse(raw);
    if (!j) return fallback;
    if (j.disagree === true) { aiExplainLog({ q }, picked, key); return fallback; }
    let outWhy = String(j.why || '').trim() || fallback.why;
    /* الحرس: الموديل بيكرر معنى السطر اللي فوقه → سطر الداتا بس */
    if (fallback && fallback.why && outWhy !== fallback.why && sameMeaning(outWhy, fallback.why)) outWhy = fallback.why;
    const out = { why: outWhy, rule: String(j.rule || '').trim() };
    /* right لازم يطابق المفتاح بالحرف — لو اختلف، المفتاح هو اللي بيتعرض (والسطر «الصح: …» أصلًا بيعرضه) */
    /* لو الموديل شايف إن الصح حاجة تانية، كلامه مش آمن يتعرض — بنرجع لنص it.why */
    if (!aiRightOk(j.right, key)) { aiExplainLog({ q }, picked, key); return fallback; }
    return out;
  }).catch(() => fallback);
}
/* ===== حرس التكرار: سطر شرح بيقول نفس معنى السطر اللي فوقه =====
   عيب على اللايف في دفتر الأخطاء: «second مش معناه الأول» + «كلمة second معناها الثاني مش الأول».
   نفس المعنى مرتين. القاعدة: لو تشابه كلمات المعنى عالي (٥٠٪+)، سطر الموديل بيتشال وسطر
   الداتا هو اللي بيفضل — الداتا أصدق وأقصر. */
const AR_STOP_WORDS = ['كلمة','معناها','معناه','معنى','مش','اللي','ده','دي','في','من','على','إن','ان','هو','هي','و','أو','او','لا','بس','زي','زى','يعني','يعنى','ال'];
function meanTokens(txt) {
  const t = String(txt || '').toLowerCase()
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[\u060C\u061B\u061F.,!?؟«»"'()\[\]{}:;\-–—]/g, ' ')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  return t.split(/\s+/).filter((x) => x && AR_STOP_WORDS.indexOf(x) < 0 && x.length > 1);
}
function sameMeaning(a, b) {
  const A = meanTokens(a), B = meanTokens(b);
  if (!A.length || !B.length) return false;
  const setB = {};
  B.forEach((x) => { setB[x] = 1; });
  let hit = 0;
  A.forEach((x) => { if (setB[x]) hit++; });
  return hit / Math.min(A.length, B.length) >= 0.5;
}

function aiExplainLines(it, key) {
  const picked = (RUN && RUN.picked != null && it.opts && it.opts.length) ? it.opts[RUN.picked] : String((RUN && RUN.typed) || '');
  const k = String(it.q || '') + '|' + String(picked);
  const c = AI_EXPLAIN[k];
  if (c && c.why) return c;
  if (c && (c.failed || c.pending)) return { why: String(it.why || ''), rule: '' };
  if (!String(picked || '').trim() && !String(it.q || '').trim()) return { why: String(it.why || ''), rule: '' };
  AI_EXPLAIN[k] = { pending: 1 };
  /* هوية الشاشة وقت الطلب: لو اتنقل لخطوة تانية، الرد ميتلكش الشاشة دي وميعملش render */
  const ownerI = (RUN && RUN.i != null) ? RUN.i : null;
  const ownerRoute = (typeof route !== 'undefined' && route) ? route.name : null;
  aiExplainWrong(it.q || '', it.opts || [], picked, key, it.why || '').then((r) => {
    AI_EXPLAIN[k] = r;
    const sameStep = (RUN && RUN.i != null) ? RUN.i === ownerI : ownerI === null;
    const sameRoute = ((typeof route !== 'undefined' && route) ? route.name : null) === ownerRoute;
    if (!sameStep || !sameRoute) return;
    try { render(); } catch (e) {}
  }).catch(() => { AI_EXPLAIN[k] = { failed: 1 }; });
  return { why: String(it.why || ''), rule: '' };
}
/* B2: الشرح الذكي في كل مسار غلط — الدفتر وكارت الكلمة كانوا بيعرضوا الصح بس من غير سبب.
   نفس aiExplainWrong بتاعة محرك الدرس، ومفتاح كاش مستقل لكل شاشة عشان مايتلخبطش مع الدرس. */
function explainInPlace(qText, opts, pickedText, why, tag) {
  const key = 'X|' + String(tag || '') + '|' + String(qText || '') + '|' + String(pickedText || '');
  const c = AI_EXPLAIN[key];
  if (c && (c.why || c.rule)) return c;
  if (c && (c.failed || c.pending)) return { why: String(why || ''), rule: '' };
  AI_EXPLAIN[key] = { pending: 1 };
  try {
    aiExplainWrong(String(qText || ''), opts || [], pickedText || '', '', String(why || '')).then((r) => {
      AI_EXPLAIN[key] = r;
      try { render(); } catch (e) { failNote('رسم الشرح', e); }
    }).catch((e) => { AI_EXPLAIN[key] = { failed: 1 }; failNote('الشرح الذكي', e); });
  } catch (e) { AI_EXPLAIN[key] = { failed: 1 }; failNote('الشرح الذكي', e); }
  return { why: String(why || ''), rule: '' };
}
/* حرس الشرح: بيرجّع سطور الشرح بعد ما يشيل المكرر — وبيفضل سطر واحد على الأقل
   (لو شال الاتنين، الطالب بيشوف «غلط» لوحدها، وده أسوأ من التكرار). */
function explainLines(why, rule) {
  const w = String(why || '').trim(), r = String(rule || '').trim();
  if (!w) return r ? [r] : [];
  if (!r) return [w];
  if (sameMeaning(w, r)) return [w];
  return [w, r];
}

function explainHtml(ex) {
  if (!ex) return '';
  const lines = explainLines(ex.why, ex.rule);
  if (!lines.length) return '';
  return `<div class="fb" style="margin-top:10px;background:var(--surface2);border:1px solid var(--line);color:var(--ink)">${lines.map((x) => `<span class="fbline" style="display:block;line-height:1.85">${bdi(x)}</span>`).join('')}</div>`;
}
function feedbackHtml(it) {
  const r = RUN, ok = r.picked === it.a, right = it.opts ? it.opts[it.a] : it.a;
  const lines = [];
  if (r.typed) lines.push({ text: 'إجابتك: ' + r.typed, kind: 'mine' });
  if (!ok) lines.push({ text: 'الصح: ' + right, kind: 'right' });
  if (!ok) {
    const ex = aiExplainLines(it, right);   /* الشرح القصير + القاعدة، والنص الحالي احتياطي */
    explainLines(ex.why, ex.rule).forEach((x) => lines.push({ text: x, kind: 'rule' }));
  } else if (it.why) lines.push({ text: it.why, kind: 'rule' });
  return fbPanel({
    tone: ok ? 'ok' : 'warn',
    title: ok ? 'صح ✓' : 'الإجابة دي محتاجة تعديل',
    lines: lines,
    tip: ok ? '' : 'شوف الصح فوق وقارنه بإجابتك، وبعدها كمّل.',
    /* B1: كارت الكتابة مالوش autoAdvance — من غير الزرار ده الإجابة الصح بتعمل طريق مسدود.
       الاختيار (MCQ) بيكمّل لوحده، فبياخد الزرار في حالة الغلط بس عشان مايتقدّمش مرتين. */
    actions: (ok && it.opts && it.opts.length) ? [] : [{ label: (r.i + 1 >= r.steps.length ? 'شوف النتيجة' : 'التالي'), kind: 'continue', next: true }]
  }) + (ok ? '' : aiOffNote());
}
/* كلمة في دفتر الأخطاء وصلت لحد الاستدعاء: الخطوة بتبقى إنتاج عشان الإتقان يبقى قابل للوصول
   من السطح اللي المستخدم بيلاقي فيه الكلمة (جلسة الدفتر كانت recall بس، فproduce كان بيقف على صفر للأبد). */
function bookNeedsProduce(w) {
  try {
    if (!w) return false;
    const m = mrec(S.words[w.id]);
    return m.recall >= MASTERY.recall && m.produce < MASTERY.produce;
  } catch (e) { return false; }
}
function normTyped(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function wordBody(it) {
  const w = it.w;
  const needProd = !!(RUN && RUN.src === 'book' && !RUN.prod && bookNeedsProduce(w));
  const isQ = it.kind === 'word' && !it.teach;
  /* كل كارت غير التعليم بيسأل سؤال حقيقي — مفيش «فاكرها/مش فاكرها» ولا معنى مخفي بزرار تقييم */
  if (isQ && !needProd && !(RUN && RUN.prod && RUN.prod.w.id === w.id) && (!RUN.verify || RUN.verify.w.id !== w.id)) RUN.verify = makeVerify(w);
  const hideAr = isQ;
  return `<div class="run wordrun">
    <div class="kbd">${w.ta || w.t}</div>
    <div class="enw" dir="ltr">${w.en}</div>
    ${hideAr ? '' : `<div class="arw">${w.ar}</div>`}
    ${(!hideAr && PRON_VISIBLE && w.pr) ? `<div class="pr">${w.pr}</div>` : ''}
    <button class="spk big" aria-label="اسمع" data-say="${sayOf(w)}">${ico('vol', 22)}</button>
    ${needProd ? `<div class="card" style="margin-top:16px;width:100%;padding:14px">
      <div class="lbl" style="margin-bottom:8px">تعرفها كويس — اكتبها بالإنجليزي من غير ما تبص</div>
      <input id="prodIn" class="dictin en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the word…" style="width:100%">
      <button class="btn primary full" style="margin-top:10px;padding:13px" data-prodcheck="1">تحقق</button>
    </div>` : (RUN && RUN.prod && RUN.prod.w.id === w.id) ? `<div class="card" style="margin-top:16px;width:100%;padding:14px">
      <div class="fb ${RUN.prod.ok ? 'ok' : 'bad'}"><b>${RUN.prod.ok ? 'كتبتها صح ✓' : 'مش هي'}</b><span class="fbline">${RUN.prod.ok ? '' : 'الصح: '}</span>${RUN.prod.ok ? '' : `<b class="en" dir="ltr">${w.en}</b>`}</div>
      <button class="btn primary full" style="margin-top:10px;padding:13px" data-prodnext="1">التالي</button>
    </div>` : (RUN && RUN.verify && RUN.verify.w.id === w.id) ? `<div class="card" style="margin-top:16px;width:100%;padding:14px">
      <div class="lbl" style="margin-bottom:10px">إيه معنى الكلمة دي؟</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${RUN.verify.opts.map((o, i) => `<button class="qopt" data-vopt="${i}" style="width:100%"><span class="lt">${fmt(i + 1)}</span><span>${o}</span></button>`).join('')}
      </div>
    </div>` : it.teach ? `<div class="row" style="gap:8px;margin-top:18px;width:100%">
      <button class="btn primary full" data-teachdone="1">فهمتها — كمّل</button>
    </div>` : ''}
  </div>`;
}
function mcqBody(it) {
  const r = RUN;
  return `<div class="run">
    <p class="q" dir="auto">${it.q}</p>
    ${it.say ? `<button class="spk big" aria-label="اسمع" data-say="${it.say}">${ico('vol', 22)}</button>` : ''}
    <div class="opts">${it.opts.map((o, i) => {
      const cls = r.picked === null ? '' : i === it.a ? 'ok' : i === r.picked ? 'bad' : '';
      return `<button class="opt ${cls}" data-ans="${i}" dir="auto" ${r.picked !== null ? 'disabled' : ''}>${o}</button>`;
    }).join('')}</div>
    ${r.picked !== null ? feedbackHtml(it) : ''}
  </div>`;
}
function listenBody(it) {
  const r = RUN;
  return `<div class="run">
    <p class="q" style="font-size:13px;color:var(--muted)">اسمع واختار</p>
    <button class="spk big" aria-label="اسمع" data-say="${it.say}">${ico('vol', 22)}</button>
    <p class="q" dir="auto" style="margin-top:12px">${it.q}</p>
    <div class="opts">${it.opts.map((o, i) => {
      const cls = r.picked === null ? '' : i === it.a ? 'ok' : i === r.picked ? 'bad' : '';
      return `<button class="opt ${cls}" data-ans="${i}" dir="auto" ${r.picked !== null ? 'disabled' : ''}>${o}</button>`;
    }).join('')}</div>
    ${r.picked !== null ? feedbackHtml(it) : ''}
  </div>`;
}
function readBody(it) {
  const r = RUN, p = it.passage;
  return `<div class="run">
    <div class="passage">
      <b style="font-size:13.5px;display:block;direction:ltr;text-align:left">${p.title}</b>
      <p class="ptext" style="white-space:pre-line">${p.text}</p>
      <div class="gloss">${(p.gloss || []).map(([en, ar]) => `<span class="g"><b dir="ltr">${en}</b> ${ar}</span>`).join('')}</div>
    </div>
    <p class="q" dir="auto" style="margin-top:14px">${it.q}</p>
    <div class="opts">${it.opts.map((o, i) => {
      const cls = r.picked === null ? '' : i === it.a ? 'ok' : i === r.picked ? 'bad' : '';
      return `<button class="opt ${cls}" data-ans="${i}" dir="auto" ${r.picked !== null ? 'disabled' : ''}>${o}</button>`;
    }).join('')}</div>
    ${r.picked !== null ? feedbackHtml(it) : ''}
  </div>`;
}
function fillBody(it) {
  const r = RUN;
  return `<div class="run">
    <p class="q">كمّل الجملة</p>
    <p class="sentence">${it.before || ''}<span class="blank">____</span>${it.after || ''}</p>
    ${it.ar ? `<p class="kbd" style="text-align:center">${it.ar}</p>` : ''}
    <div class="opts">${it.opts.map((o, i) => {
      const cls = r.picked === null ? '' : i === it.a ? 'ok' : i === r.picked ? 'bad' : '';
      return `<button class="opt ${cls}" data-ans="${i}" dir="auto" ${r.picked !== null ? 'disabled' : ''}>${o}</button>`;
    }).join('')}</div>
    ${r.picked !== null ? feedbackHtml(it) : ''}
  </div>`;
}
function typeBody(it) {
  const r = RUN, done = r.picked !== null, okNow = done && r.picked === it.a;
  const val = (r.typed || '').replace(/"/g, '&quot;');
  return `<div class="run">
    <p class="q">اكتب الإجابة بنفسك</p>
    <p class="sentence">${it.before || ''}${done ? `<b class="en" style="color:var(--violet);border-bottom:2px dashed var(--line)">${((okNow ? (r.typed || it.a) : it.a) || '').replace(/</g,'&lt;')}</b>` : '<span class="blank">____</span>'}${it.after || ''}</p>
    ${it.ar ? `<p class="kbd" style="text-align:center">${it.ar}</p>` : ''}
    <input id="typeIn" class="typein" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" oninput="try{RUN.typed=this.value}catch(e){}" value="${done ? val : ((typeof RUN !== 'undefined' && RUN && RUN.typed) ? RUN.typed : '')}" ${done ? 'disabled' : ''} placeholder="اكتب هنا بالإنجليزي" style="width:100%;margin-top:14px;padding:15px 16px;border-radius:16px;border:1.5px solid var(--line);background:var(--card);font-size:17px;font-weight:700;text-align:center;font-family:inherit" />
    ${done ? '' : `<button class="btn full" data-typecheck style="margin-top:12px">تحقّق</button>`}
    ${done ? feedbackHtml(it) : ''}
  </div>`;
}
/* ملاحظة مقصودة: عناصر «order» (ترتيب جملة) مالهاش حقل why في ucontent — السؤال نفسه
   هو الترجمة العربية (it.ar) والتصحيح بيوري الجملة الصح. مفيش شرح ناقص هنا، وممنوع
   حد يضيف why مولّد أو يمسح العنصر بحجة «مالوش شرح». الحارس بيتطلب why من read/listen/
   grammar/write-type بس، وtip من pron/speak. */
function orderBody(it) {
  const r = RUN, used = r.built.map((b) => b.idx);
  const pool = it.words.map((w, i) => ({ w, i })).filter((x) => !used.includes(x.i));
  return `<div class="run">
    <p class="q">كوّن الجملة</p>
    <p class="arline">${it.ar}</p>
    <div class="orderbar">${r.built.map((b, k) => `<button class="wchip on" dir="ltr" data-unorder="${k}">${it.words[b.idx]}</button>`).join('') || '<span class="ph">دوس على الكلمات بالترتيب</span>'}</div>
    <div class="pool">${pool.map((x) => `<button class="wchip" dir="ltr" data-order="${x.i}">${x.w}</button>`).join('')}</div>
    ${r.picked !== null ? feedbackHtml({ ...it, opts: [it.a], a: 0 }) : `<button class="btn full" style="margin-top:12px" data-check ${r.built.length < it.words.length ? 'disabled' : ''}>تحقق</button>`}
  </div>`;
}
function speakBody(it) {
  const r = RUN;
  const isTest = r && r.kind === 'test';
  const done = !!(SRES && SRES.state === 'done');
  const showModel = done || (r && r.showModel);
  return `<div class="run">
    <p class="q" dir="auto">${it.q}</p>
    ${it.tip ? `<p class="tip" dir="rtl">${bdi(it.tip)}</p>` : ''}
    <button class="rec ${SRES && SRES.state === 'listening' ? 'on' : ''}" data-scheck>${SRES && SRES.state === 'listening' ? 'بسمعك… اتكلم' : (done ? 'جرّب تاني' : 'سجّل وقولها بصوتك')}</button>
    ${speakResultHtml(it)}
    ${`<div class="model">
      <div class="between"><span class="kbd">الجملة اللي هتقولها</span><button class="spk sm" data-say="${it.model}">${ico('vol', 15)}</button></div>
      <b class="en" dir="ltr" style="font-size:16px;display:block;margin-top:6px">${it.model}</b>
      ${it.ar ? `<div class="kbd" style="margin-top:4px">${it.ar}</div>` : ''}
    </div>`}
    ${(SRES && (SRES.state === 'error' || SRES.state === 'unsupported')) ? `<button class="btn ghost full" style="margin-top:8px;padding:11px" data-speakpass>عدّيها من غير احتساب</button>` : ''}
    <button class="btn full" style="margin-top:10px" data-next>${r.i + 1 >= r.steps.length ? 'شوف النتيجة' : 'التالي'}</button>
  </div>`;
}
function grammarRuleCard(g) {
  if (!g || !g.explain || !g.explain.length) return '';
  return `<div class="card" style="padding:14px;margin-bottom:12px">
    <div class="between"><b style="font-size:13.5px" dir="rtl">${arEn(g.title || 'القاعدة')}</b><span class="kbd">اقرا القاعدة الأول</span></div>
    ${g.explain.map((l, i) => arEnBlock(l).replace('margin-top:10px', 'margin-top:' + (i ? 8 : 10) + 'px')).join('')}
    ${g.table ? `<div style="margin-top:10px">${gGuideTable(g.table)}</div>` : ''}
  </div>`;
}
function screenRun() {
  const r = RUN;
  if (!r) return screenHome();
  if (r.done) return runResult();
  const it = r.steps[r.i];
  const stepAnim = r.animI !== r.i;
  r.animI = r.i;
  let body = '';
  if (it.kind === 'word') body = wordBody(it);
  else if (it.kind === 'order') body = orderBody(it);
  else if (it.kind === 'fill') body = fillBody(it);
  else if (it.kind === 'type') body = typeBody(it);
  else if (it.kind === 'read') body = readBody(it);
  else if (it.kind === 'listen' || it.kind === 'pron') body = listenBody(it);
  else if (it.kind === 'speak') body = speakBody(it);
  else body = mcqBody(it);
  if (r.i === 0 && it.sec === 'grammar' && it.kind === 'mcq') {
    const cc = it.card || (r.c || (r.u ? contentOf(r.u) : null));
    if (cc && cc.grammar) body = grammarRuleCard(cc.grammar) + body;
  }
  return `<div class="screen run${stepAnim ? ' stepin' : ''}">${runTop()}${body}</div>`;
}
function runResult() {
  const r = RUN, total = r.steps.length, pct = total ? Math.round((r.ok / total) * 100) : 0;
  const skills = SKILLS.filter(([k]) => r.steps.some((s) => s.sec === k));
  return `<div class="screen center">
    <div class="body-center">
    <div class="card" style="padding:26px;text-align:center">
      <div class="score ${r.kind === 'test' ? (r.pct >= 80 ? 'ok' : 'bad') : 'ok'}"><b>${fmt(r.kind === 'test' ? r.pct : pct)}٪</b></div>
      <p class="h1" style="margin-top:14px">${r.kind === 'test' ? (r.pct >= 80 ? 'عدّيت الوحدة ✓' : 'محتاج ٨٠٪') : r.kind === 'lesson' ? 'خلصت درس ' + (gLesson(r.lesson) ? gLesson(r.lesson).title : '') : r.kind === 'drill' ? (r.levelResult && r.levelResult.up ? 'طلعت للمستوى ' + fmt(r.levelResult.lv + 1) + ' في ' + SKMETA[r.sk].name : (r.pct >= 70 ? 'جولة ناجحة في ' + SKMETA[r.sk].name : 'محتاج ٧٠٪ في ' + SKMETA[r.sk].name)) : r.kind === 'review' ? (r.src === 'new' ? 'خلصت الكلمات الجديدة' : r.src === 'book' ? 'خلصت تدريب الأخطاء' : 'خلصت مراجعة النهاردة') : 'خلصت التمرين'}</p>
      <p class="sub">${fmt(r.ok)} صح من ${fmt(total)}${r.kind === 'test' && r.pct < 80 ? ' · جرّب تاني من غير عقاب' : ''}</p>
      <div class="skills" style="justify-content:center;margin-top:12px">${skills.map(([k, nm, ic]) => `<span class="sk on">${ico(ic, 13)}${nm}</span>`).join('')}</div>
      ${r.kind === 'drill' || r.kind === 'lesson' || r.kind === 'review' ? '' : `<button class="btn primary full" style="margin-top:16px" data-unit="${r.u.n}">شوف الوحدة</button>`}
      ${r.kind === 'daily' && unitReady(r.u) && !unitPassed(r.u.id) ? `<button class="btn full" style="margin-top:8px" data-test="${r.u.n}">اختبار الوحدة</button>` : ''}
      ${r.kind === 'lesson' ? `<button class="btn full" style="margin-top:8px" data-startlesson="${r.lesson}">تمرين تاني بنفس الدرس</button><button class="btn full" style="margin-top:8px" data-go="grammar">كل الدروس</button>` : r.kind === 'test' ? `<button class="btn full" style="margin-top:8px" data-test="${r.u.n}">أعد الاختبار</button>` : r.kind === 'drill' ? `<button class="btn full" style="margin-top:8px" data-drill="${r.sk}">تمرين تاني</button><button class="btn full" style="margin-top:8px" data-go="skills">كل المهارات</button>` : r.kind === 'review' ? `${dueWords().length ? `<button class="btn primary full" style="margin-top:8px" data-go="review" data-fresh="1">افتح المراجعة · ${fmt(dueWords().length)} كلمة</button>` : ''}<button class="btn full" style="margin-top:8px" data-go="home">الرئيسية</button>` : `<button class="btn full" style="margin-top:8px" data-go="skills">كل المهارات</button>`}
    </div>
    </div>
  </div>`;
}

/* ---------- تسجيل الصوت ---------- */
let REC = null, CHUNKS = [], RECURL = null;
async function toggleRec() {
  if (REC && REC.state === 'recording') { REC.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('المتصفح ده مش بيسجل صوت'); return; }
  if (!window.MediaRecorder) { toast('التسجيل مش مدعوم في المتصفح ده'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mt = recMime();
    REC = mt ? new MediaRecorder(stream, { mimeType: mt }) : new MediaRecorder(stream); CHUNKS = [];
    REC.ondataavailable = (e) => { if (e.data && e.data.size) CHUNKS.push(e.data); };
    REC.onstop = () => {
      const blob = new Blob(CHUNKS, { type: (REC && REC.mimeType) || mt || 'audio/webm' });
      RECURL = URL.createObjectURL(blob);
      stream.getTracks().forEach((t) => t.stop());
      render();
    };
    REC.start(); render();
  } catch (e) {
    const n = (e && e.name) || '';
    toast(n === 'NotAllowedError' ? 'المايك مقفول للسايت — القفل جنب اللينك → الأذونات → الميكروفون → سماح' : n === 'NotFoundError' ? 'مفيش مايك متاح' : 'التسجيل فشل (' + (n || 'unknown') + ')');
  }
}

/* ---------- إنهاء الجلسة ---------- */
function finishRun() {
  const r = RUN, total = r.steps.length;
  const pct = total ? Math.round((r.ok / total) * 100) : 0;
  const st = uState(r.u.id);
  if (r.kind === 'test') {
    st.test = Math.max(st.test || 0, pct);
    if (pct >= 80) st.passed = true;
  } else if (r.kind === 'lesson') {
    const gs = gStat(r.lesson); gs.n += total; gs.ok += r.ok; gs.best = Math.max(gs.best || 0, pct); gs.done = (gs.done || 0) + 1;
  } else if (r.kind === 'drill') {
    r.levelResult = finishLevelDrill(r, pct);
  } else if (r.kind === 'review') {
    st.sessions = (st.sessions || 0) + 1;
    S.reviews = (S.reviews || 0) + 1;
  } else {
    st.sessions = (st.sessions || 0) + 1;
    SKILLS.forEach(([k]) => { if (r.steps.some((s) => s.sec === k)) st[k] = Math.max(st[k] || 0, pct); });
    st.lastDaily = todayKey();
  }

  /* سجل الأحداث: كل حدث مهم بيتسجل — ده اللي المدرّب وشاشات التقدم بيقروا منه */
  try {
    let kind = 'session', ref = null, label = null;
    if (r.kind === 'test') { kind = 'unit'; ref = 'u' + r.u.n; label = 'اختبار وحدة ' + fmt(r.u.n); }
    else if (r.kind === 'lesson') { kind = 'lesson'; ref = r.lesson; label = (typeof gLesson === 'function' && gLesson(r.lesson)) ? gLesson(r.lesson).title : 'درس قواعد'; }
    else if (r.kind === 'drill') { kind = 'drill'; ref = r.sk; label = 'تدريب ' + (SKMETA[r.sk] ? SKMETA[r.sk].name : r.sk); }
    else if (r.kind === 'review') { kind = 'session'; ref = 'review'; label = 'مراجعة كلمات'; }
    else { kind = 'session'; ref = 'daily'; label = 'جلسة يومية'; }
    if (typeof actLog === 'function') actLog(kind, { ref: ref, label: label, score: pct });
    /* دروس المفردات/الوحدات بتتكتب في نفس جدول تقدّم الدروس اللي الشاشات بتقرا منه */
    if ((r.kind === 'test' || (r.kind === 'drill' && r.sk === 'word')) && r.u) {
      if (!S.lp) S.lp = {};
      const key = 'word:' + r.u.n;   /* نفس شكل المفتاح اللي skillLessonList/lfProg بيقراه */
      const prev = S.lp[key];
      const prevPct = prev && prev.total ? Math.round((prev.best / prev.total) * 100) : 0;
      if (pct > prevPct) S.lp[key] = { best: pct, total: 100, at: Date.now() };
      if (pct >= 80) { if (!S.lessons) S.lessons = {}; S.lessons['word:' + r.u.n] = { done: true, score: pct, at: Date.now() }; }
      if (pct >= 80) {
        const ws = (S.sk && S.sk.word) || (S.sk.word = { n: 0, ok: 0, best: 0, lvl: 1 });
        /* عدّ الوحدات مرة واحدة بس — فيه مفتاحين محتملين لنفس الوحدة: word:uN و word:N */
        const unitsDone = (() => {
          const set = {};
          Object.keys(S.lp).forEach((k) => { const m = /^word:u?(\d+)$/.exec(k); if (m) set[m[1]] = 1; });
          return Object.keys(set).length;
        })();
        ws.done = Math.max(Number(ws.done || 0), unitsDone);
      }
      save();
    }
  } catch (e) {}
  save();
  r.done = true; r.pct = pct; r.doneDay = todayKey();
  if (pct >= 80) { burst(); sfx('level'); }
  render();
}
/* ================= أقسام المهارات ================= */
const SKMETA = {
  word: { name: 'المفردات', ic: 'layers', what: 'تحفظ الكلمة ومعناها ونطقها، وترجّعها من ذاكرتك بعد فترة.', lv: ['100 كلمة أساسية', '250 كلمة', '500 كلمة', '750 كلمة', '1184 كلمة'] },
  grammar: { name: 'القواعد', ic: 'brain', what: 'تختار الصيغة الصح في جملة كاملة، مش تحفظ قاعدة.', lv: ['الضمائر و to be', 'المضارع البسيط', 'الأسئلة والنفي', 'الماضي والمستقبل', 'حروف الجر والروابط'] },
  listen: { name: 'الاستماع', ic: 'vol', what: 'تسمع كلمة أو جملة وتحدد اللي سمعته.', lv: ['كلمة واحدة', 'جملة قصيرة', 'سؤال وجواب', 'حوار قصير', 'كلام طبيعي بسرعة'] },
  read: { name: 'القراءة', ic: 'book', what: 'تقرأ نص قصير وتجاوب على أسئلة منه.', lv: ['جملة واحدة', '3 جمل', 'فقرة قصيرة', 'إعلان أو إيميل', 'نص كامل'] },
  write: { name: 'الكتابة', ic: 'check', what: 'ترتّب الكلمات وتكمّل الفراغ، وبعدها تكتب جملة كاملة من عندك.', lv: ['ترتيب 3 كلمات', 'ترتيب جملة كاملة', 'تكميل فراغ', 'تكوين سؤال', 'كتابة جملة بنفسك'] },
  pron: { name: 'النطق', ic: 'bolt', what: 'تسمع وتفرّق بين الأصوات المتشابهة، وتقارن نطقك.', lv: ['أصوات مختلفة', 'مقاطع', 'كلمات متشابهة', 'نبرة الجملة', 'نطق حر'] },
  speak: { name: 'التحدث', ic: 'play', what: 'تقرا الجملة بالمايك، والمنصة تقارن اللي قلته بالنموذج وتوريك الكلمات اللي جت واللي ناقصة.', lv: ['كلمة', 'جملة قصيرة', 'سؤال وجواب', 'موقف بسيط', 'حوار'] }
};
/* أيقونات ناقصة في خريطة P (كانت بتطلع دايرة فاضية) */
if (typeof P === 'object') {
  P.book = '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>';
  P.play = '<path d="M6 4l14 8-14 8z"/>';
  /* أيقونات كانت مستخدمة في الكود ومش موجودة في الخريطة — كانت بتطلع دايرة فاضية */
  P.plus = '<path d="M12 5v14"/><path d="M5 12h14"/>';
  P.arrow = '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>';
  P.refresh = '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>';
  P.spark = '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>';
  P.user = '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>';
}
function skStat(k) { if (!S.sk) S.sk = {}; if (!S.sk[k]) S.sk[k] = { n: 0, ok: 0, best: 0 }; return S.sk[k]; }
/* عدّاد المهارات: الدروس اللي خلصت قبل ٥٫٢٧٢ مكانت بتتسجّل خالص (lfSaveDone كانت كود ميت)،
   فالعدّاد كان هيقف على صفر عند المستخدم للأبد. ترقيم رجعي مرة واحدة، وبياخد الأعلى مش بيجمع
   — فمفيش عدّ مزدوج لو الدرس اتسجل بالطريقة الجديدة. */
function backfillSkills() {
  try {
    if (!S || S.skBackfilled) return false;
    S.sk = S.sk || {};
    const per = {};
    Object.keys(S.lessons || {}).forEach((key) => {
      const r = S.lessons[key];
      if (!r || !r.done) return;
      const k = String(key).split(':')[0];
      if (!SKMETA[k]) return;
      const p = per[k] = per[k] || { n: 0, ok: 0, best: 0 };
      p.n++;
      const sc = Number(r.score || 0);
      if (sc >= 70) p.ok++;
      if (sc > p.best) p.best = sc;
    });
    Object.keys(per).forEach((k) => {
      const s = skStat(k), p = per[k];
      s.n = Math.max(s.n || 0, p.n);
      s.ok = Math.max(s.ok || 0, p.ok);
      s.best = Math.max(s.best || 0, p.best);
      s.done = Math.max(s.done || 0, p.n);
    });
    S.skBackfilled = Date.now();
    save();
    return true;
  } catch (e) { return false; }
}
function skHit(k, ok) { if (!k || !SKMETA[k]) return; const s = skStat(k); s.n++; if (ok) s.ok++; }
function skLevel(k) { const ok = skStat(k).ok; return ok >= 90 ? 5 : ok >= 50 ? 4 : ok >= 25 ? 3 : ok >= 10 ? 2 : 1; }
function skNeed(k) { const ok = skStat(k).ok, t = [0, 10, 25, 50, 90, 1e9]; const lv = skLevel(k); return { have: ok - t[lv - 1], need: t[lv] - t[lv - 1], left: Math.max(0, t[lv] - ok) }; }
function skAcc(k) { const s = skStat(k); return s.n ? Math.round((s.ok / s.n) * 100) : 0; }
/* تقدّم المهارة الحقيقي: دروس خلصت + مستوى. المستوى كان بيقف على ١ لحد امتحان المستوى،
   فدلوقتي بيطلع كمان من عدد الدروس اللي خلصت ومن التدريب — أي حاجة منهم بتحرّكه. */
function skProg(k) {
  let total = 0, done = 0;
  try { const l = skillLessonList(k) || []; total = l.length; done = l.filter((x) => x.done).length; } catch (e) {}
  const pct = total ? Math.round((done / total) * 100) : 0;
  const stored = skLvl(k);
  const fromLessons = total ? Math.min(5, 1 + Math.floor((done / total) * 5)) : 1;
  const fromDrills = skLevel(k);
  const lv = Math.max(stored, fromLessons, fromDrills);
  const started = done > 0 || skStat(k).n > 0;
  return { done: done, total: total, pct: pct, lv: lv, started: started };
}

function skillCard(k) {
  const m = SKMETA[k], s = skStat(k), lv = skLevel(k), nd = skNeed(k);
  const pct = Math.max(4, Math.min(100, Math.round((nd.have / nd.need) * 100)));
  const go_attr = k === 'grammar' ? 'data-go="grammar"' : `data-skillgo="${k}"`;
  return `<button class="card" ${go_attr} style="width:100%;display:block;text-align:right;padding:14px;margin-top:10px;font-family:inherit;color:var(--ink);cursor:pointer">
    <div class="between">
      <div class="row" style="gap:9px;align-items:center">
        <span class="spk" style="width:34px;height:34px">${ico(m.ic, 17)}</span>
        <div><b style="font-size:14px">${m.name}</b>
          <div class="kbd" style="margin-top:2px">${s.n ? `${fmt(s.n)} تمرين · دقتك ${fmt(skAcc(k))}٪ من أول ما بدأت` : 'لسه مااتمرنتش'}</div></div>
      </div>
      <span class="chip" style="font-size:11.5px">${k === 'grammar' ? `${cnt(GRAMMAR_LESSONS.length, 'lesson')}` : `مستوى ${fmt(lv)} من ${fmt(5)}`}</span>
    </div>
    <div class="stack" style="margin-top:10px;height:7px"><i style="width:${pct}%;background:linear-gradient(90deg,var(--violet),var(--mint))"></i></div>
    <div class="between" style="margin-top:8px">
      <span class="kbd">${lv >= 5 ? 'أعلى مستوى' : `فاضل ${fmt(nd.left)} إجابة صح للمستوى ${fmt(lv + 1)}`}</span>
      <span class="lend"><span class="kbd">افتح القسم</span><span class="lchev">${ico('chev', 15)}</span></span>
    </div>
  </button>`;
}
function drillPool(k, onlyUnit) {
  const out = [];
  UNITS.forEach((u) => {
    if (onlyUnit && u.id !== onlyUnit) return;
    const c = contentOf(u); if (!c) return;
    const ws = unitWords(u);
    if (k === 'word') {
      ws.slice(0, 8).forEach((w) => { const it = vocabItem(w, ws, Math.random() < 0.5 ? 'en2ar' : 'ar2en'); if (it) out.push(it); });
    } else if (k === 'grammar' && c.grammar) c.grammar.items.forEach((x) => out.push({ ...x, kind: 'mcq', sec: 'grammar' }));
    else if (k === 'listen' && c.listen) c.listen.items.forEach((x) => out.push({ ...x, kind: 'listen', sec: 'listen' }));
    else if (k === 'read' && c.read) c.read.items.forEach((x) => out.push({ ...x, kind: 'read', sec: 'read', passage: c.read }));
    else if (k === 'write' && c.write) c.write.items.forEach((x) => out.push({ ...x, kind: x.kind === 'order' ? 'order' : x.kind === 'type' ? 'type' : 'fill', sec: 'write' }));
    else if (k === 'pron' && c.pron) c.pron.items.forEach((x) => out.push({ kind: 'pron', sec: 'pron', q: 'سمعت أنهي كلمة؟', why: x.tip, ...x }));
    else if (k === 'speak' && c.speak) c.speak.items.forEach((x) => out.push({ kind: 'speak', sec: 'speak', ...x }));
  });
  return out;
}
function buildDrill(k) {
  const pool = shuffleIn(drillPool(k)).slice(0, 8);
  return { kind: 'drill', sk: k, u: nextUnit(), steps: pool, i: 0, ok: 0, picked: null, built: [], done: false };
}
function startDrill(k) { startLevelDrill(k, skLvl(k)); }
/* تمرين على درس واحد جوّا وحدة معيّنة */
function startUnitDrill(k, n) {
  const u = UNITS_N[n]; if (!u) return;
  let pool = drillPool(k, u.id);
  if (pool.length < 3) pool = drillPool(k);
  if (!pool.length) { toast('الدرس ده لسه بيتضاف'); return; }
  const steps = shuffleIn(pool).slice(0, Math.min(8, Math.max(3, pool.length)));
  RUN = { kind: 'drill', sk: k, u, steps, i: 0, ok: 0, picked: null, built: [], done: false };
  go('drill', { k });
}
/* ================= تحقق النطق الحقيقي (Web Speech API) ================= */
const SR = (typeof window !== 'undefined') ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
let SRES = null;
function normTxt(s) { return String(s || '').toLowerCase().replace(/[.,!?;:'"’]/g, '').replace(/\s+/g, ' ').trim(); }
/* تطبيع الكلام: المتصفح بيرجّع «I am» مرة و«I'm» مرة، و«2» مرة و«two» مرة —
   لازم الاتنين يتطابقوا مع النموذج، وإلا الطالب بياخد أقل من حقه وهو قايل الجملة صح */
const SR_EXPAND = [[/\bi'm\b/g, 'i am'], [/\byou're\b/g, 'you are'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'], [/\bhe's\b/g, 'he is'], [/\bshe's\b/g, 'she is'], [/\bit's\b/g, 'it is'], [/\bthat's\b/g, 'that is'], [/\bthere's\b/g, 'there is'], [/\bwhat's\b/g, 'what is'], [/\bwho's\b/g, 'who is'], [/\bi've\b/g, 'i have'], [/\bi'll\b/g, 'i will'], [/\bi'd\b/g, 'i would'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'], [/\bdidn't\b/g, 'did not'], [/\bcan't\b/g, 'cannot'], [/\bwon't\b/g, 'will not'], [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bwasn't\b/g, 'was not'], [/\bweren't\b/g, 'were not'], [/\bhaven't\b/g, 'have not'], [/\bhasn't\b/g, 'has not'], [/\blet's\b/g, 'let us'], [/\bcannot\b/g, 'can not']];
const SR_NUM = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen', 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'hundred' };
function srNorm(s) {
  let t = String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[.,!?;:"“”()]/g, ' ').replace(/\s+/g, ' ').trim();
  SR_EXPAND.forEach((r) => { t = t.replace(r[0], r[1]); });
  t = t.replace(/\b\d+\b/g, (d) => SR_NUM[d] || d);
  return t.replace(/\s+/g, ' ').trim();
}
/* نتيجة تقييم الكلام: كلمات صح ÷ كلمات مطلوبة، مع الكلمات الناقصة والزيادة */
function srScore(target, said) {
  const tw = srNorm(target).split(' ').filter(Boolean);
  const pool = srNorm(said).split(' ').filter(Boolean);
  const diff = tw.map((w) => {
    const i = pool.indexOf(w);
    if (i > -1) { pool.splice(i, 1); return { w: w, ok: true }; }
    return { w: w, ok: false };
  });
  const hit = diff.filter((d) => d.ok).length;
  return { state: 'done', target: target, heard: said, hit: hit, tot: tw.length, score: tw.length ? hit / tw.length : 0, diff: diff, extra: pool };
}
/* فتح المايك مرة واحدة، وترجيع النتيجة للكولر */
/* رسالة مفهومة لكل خطأ تعرف على كلام — ومنعرضش رسالة عامة أبداً */
/* حالة إذن المايك الحقيقية — عشان الرسالة تفرّق بين «مقفول» و«لسه ما اتطلبش» */
function micPermState() {
  return new Promise((res) => {
    try {
      if (!navigator.permissions || !navigator.permissions.query) return res('unknown');
      navigator.permissions.query({ name: 'microphone' }).then((p) => res(p.state || 'unknown')).catch(() => res('unknown'));
    } catch (e) { res('unknown'); }
  });
}
function srErrText(code) {
  const c = String(code || '');
  if (c === 'need-permission') return 'التطبيق محتاج إذن المايك. دوس على «اسمح بالمايك» ووافق على السؤال اللي هيظهر، وبعدها ابدأ تاني.';
  if (c === 'not-allowed' || c === 'PermissionDenied' || c === 'permission-denied') return 'المايك مقفول للسايت. دوس على القفل جنب اللينك، ثم الأذونات، ثم الميكروفون، ثم سماح، وبعدها اعمل ريفريش.';
  if (c === 'audio-capture' || c === 'NotFoundError') return 'مفيش مايك متاح على الجهاز.';
  if (c === 'no-speech') return 'مسمعتش صوت. قرّب المايك واتكلم بصوت عادي.';
  if (c === 'network') return 'التعرف على الكلام محتاج إنترنت. افتح الواي فاي أو الداتا وارجع.';
  if (c === 'service-not-allowed') return 'خدمة التعرف على الكلام مقفولة في المتصفح.';
  if (c === 'aborted') return 'التسجيل اتقطع قبل ما أسمع. دوس المايك واتكلم من أولها.';
  if (c === 'language-not-supported') return 'المتصفح مش بيدعم التعرف على الإنجليزي.';
  if (c === 'start') return 'مش قادر أبدأ التسجيل. اضغط تاني.';
  return 'حصلت مشكلة في التسجيل (' + (c || 'unknown') + '). دوس المايك واتكلم من أولها.';
}
function srListen(target, cb) {
  if (!SR) { cb({ state: 'unsupported' }); return; }
  let rec;
  try { rec = new SR(); } catch (e) { cb({ state: 'unsupported' }); return; }
  SR_LAST = rec;
  rec.lang = 'en-US'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
  let done = false;
  cb({ state: 'listening' });
  rec.onresult = (e) => {
    done = true;
    const said = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
    cb(srScore(target, said));
  };
  rec.onerror = (e) => { done = true; cb({ state: 'error', code: (e && e.error) || 'error' }); };
  rec.onend = () => { if (!done) cb({ state: 'error', code: 'no-speech' }); };
  try { rec.start(); } catch (e) { cb({ state: 'error', code: 'start' }); }
}
/* لوحة نتيجة الكلام — واحدة لكل الشاشات */
/* ===== نتيجة الكلام: مصدر واحد لكل رقم على الشاشة =====
   العدد والنسبة والشيب والناقص والزيادة كلهم بيتحسبوا من كائن نتيجة واحد (srView)،
   ومفيش أي مُصيّر تاني بيحسب رقم بنفسه. الشيب بتعرض نص الهدف (الصح) بالشكل النهائي،
   وكلام المستخدم الزيادة ليه سطر باسمه — مش اقتراح تصحيح. */
function srView(res) {
  const diff = (res && Array.isArray(res.diff)) ? res.diff : [];
  const tot = diff.length;
  const hit = diff.filter((d) => d.ok).length;
  const miss = diff.filter((d) => !d.ok).map((d) => d.w);
  const extra = (res && Array.isArray(res.extra)) ? res.extra : [];
  const pct = tot ? Math.round((hit / tot) * 100) : 0;
  return { diff: diff, tot: tot, hit: hit, pct: pct, miss: miss, extra: extra, ok: tot > 0 && hit === tot };
}
function srChipsHtml(v) {
  return (v.diff || []).map((d) => `<span class="sk ${d.ok ? 'on' : ''}" style="${d.ok ? '' : 'opacity:.6'}" dir="ltr">${d.ok ? '✓' : '✗'} ${d.w}</span>`).join('');
}
/* السطور: العدد، وبعده «كان المفروض» بشكل الصح الكامل، وبعده كلام المستخدم الزيادة باسمه */
function srLinesHtml(v, heard) {
  const out = [`<span class="fbline">قلت ${fmt(v.hit)} من ${cnt(v.tot, 'word')} صح${heard ? ' · سمع: «' + heard + '»' : ''}</span>`];
  if (v.miss.length) out.push(`<span class="fbline" style="margin-top:6px"><b>كان المفروض:</b> <span class="en" dir="ltr" style="font-weight:800">${v.miss.join(' ')}</span></span>`);
  if (v.extra.length) out.push(`<span class="fbline" style="margin-top:6px">قلت كلمات زيادة مش في الجملة: <span class="en" dir="ltr">${v.extra.join(' ')}</span></span>`);
  return out.join('');
}
function speechPanel(res, opts) {
  const o = opts || {};
  if (!res) return '';
  if (res.state === 'listening') return `<div class="fb" style="background:var(--tint-amber);color:var(--on-amber)"><b>بسمعك…</b><span class="fbline">اتكلم بصوت واضح بالإنجليزي</span></div>`;
  if (res.state === 'unsupported') return `<div class="fb bad"><b>التسجيل مش شغال على المتصفح ده</b><span class="fbline">المتصفح مابيدعمش التعرف على الكلام. جرّب من Chrome على أندرويد أو الكمبيوتر. الخطوة دي مش هتتحسب من غير ما تتقال بصوت.</span></div>`;
  if (res.state === 'error') {
    /* العنوان بيقول السبب الحقيقي: إذن مرفوض ≠ «ماحصلش تسجيل» ≠ «مسمعتش صوت» */
    const perm = res.code === 'need-permission' || res.code === 'not-allowed' || res.code === 'service-not-allowed' || res.code === 'PermissionDenied' || res.code === 'permission-denied';
    const label = perm ? (res.code === 'need-permission' ? 'محتاج إذن المايك' : 'المايك مقفول للسايت')
      : (res.code === 'no-speech' ? 'مسمعتش صوت' : 'التسجيل وقف');
    return `<div class="fb bad"><b>${label}</b><span class="fbline">${srErrText(res.code)}</span>
      <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
        ${perm ? `<button class="btn primary" style="padding:10px 14px" data-micgrant>اسمح بالمايك</button>` : ''}
        <button class="btn ghost" style="padding:10px 14px" data-scheck>جرّب تاني</button>
      </div></div>`;
  }
  /* مفيش نسبة ومفيش «كان المفروض» ومفيش «كلمات زيادة»: النسبة رقم بيدّعي مقام
     والجملة المحفوظة مش مقياس. اللي بيفضل: «تمام» أو «محتاج تصحيح» + اللي سمعناه. */
  const v = srView(res);
  const verdict = res && res.verdict ? res.verdict : null;
  const unavail = !!(verdict && verdict.unavailable);
  const ok = unavail ? false : (verdict ? !!verdict.ok : v.ok);
  const notes = (verdict && verdict.notes && verdict.notes.length) ? verdict.notes : [];
  const pending = !!(verdict && verdict.pending);
  if (pending) return `<div class="fb" style="background:var(--tint-amber);color:var(--on-amber)"><b><span class="spin"></span> بستراجع الإجابة…</b>
    ${res.heard ? `<span class="fbline" style="margin-top:6px">سمعت: <span class="en" dir="ltr">«${res.heard}»</span></span>` : ''}</div>`;
  /* مفيش «مش متاح»: لو الموديل ما حكمش، بنقول «سمعتك» واللي اتسمع — المستخدم يخرج عارف حاجة */
  return `<div class="fb ${unavail ? '' : (ok ? 'ok' : 'warn')}">
    <b>${unavail ? 'سمعتك' : (ok ? 'تمام' : 'قربت')}</b>
    ${res.heard ? `<span class="fbline" style="margin-top:6px">سمعت: <span class="en" dir="ltr">«${res.heard}»</span></span>` : ''}
    ${notes.slice(0, 1).map((n) => `<span class="fbline" style="margin-top:6px">${bdi(n)}</span>`).join('')}
    ${o.note ? `<span class="fbline" style="margin-top:6px">${o.note}</span>` : ''}
  </div>`;
}
function speakCheck(target) {
  if (!SR) { SRES = { state: 'unsupported' }; render(); return; }
  let rec;
  try { rec = new SR(); } catch (e) { SRES = { state: 'unsupported' }; render(); return; }
  /* صوت الجهاز والمايك شغال = التعرف بيتقطع على الموبايل. مسار المحادثة بيقفل المايك
     قبل أي كلام (srStop)، وهنا العكس: بنقفل الكلام قبل ما المايك يبدأ. */
  try { ttsStop(); } catch (e0) {}
  SR_LAST = rec;
  rec.lang = 'en-US'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
  SRES = { state: 'listening' };
  render();   /* الشاشة تتحدث قبل ما التسجيل يبدأ — نفس ترتيب مسار المحادثة */
  /* مهلة: لو المتصفح ما ردّش في ٨ ثواني، الحالة تتقفل برسالة بدل «بسمعك…» للأبد */
  let settled = false;
  const fail = (code) => { if (settled) return; settled = true; try { clearTimeout(timer); } catch (e) {} try { rec.abort && rec.abort(); } catch (e) {} SRES = { state: 'error', code: code }; render(); };
  const timer = setTimeout(() => fail('timeout'), 8000);
  rec.onresult = (e) => {
    settled = true; try { clearTimeout(timer); } catch (e2) {}
    const said = (e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
    const tw = normTxt(target).split(' ').filter(Boolean);
    const hw = normTxt(said).split(' ').filter(Boolean);
    const diff = tw.map((w) => ({ w, ok: hw.indexOf(w) > -1 }));
    const hit = diff.filter((d) => d.ok).length;
    const score = tw.length ? hit / tw.length : 0;
    SRES = { state: 'done', heard: said, score, diff, ok: score >= 0.7 && tw.length > 0 };
    if (RUN && RUN.steps[RUN.i] && RUN.steps[RUN.i].kind === 'speak') {
      /* مفيش دليل كفاية إن نطقه غلط من نص المتصفح — بنعدّيه بس لو المتصفح فهمه، وغير كده بيسأله هو */
      if (SRES.ok) { RUN.picked = 0; RUN.ok++; skHit('speak', true); addXp(6); sfx('ok'); haptic(10); }
    }
    render();
  };
  rec.onerror = (e) => {
    settled = true; try { clearTimeout(timer); } catch (e2) {}
    const code = (e && e.error) || 'error';
    SRES = { state: 'error', code: code };
    if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'start') {
      micPermState().then((st) => { if (st === 'prompt' && SRES && SRES.state === 'error') { SRES = { state: 'error', code: 'need-permission' }; render(); } }).catch(() => {});
    }
    render();
  };
  rec.onend = () => {
    try { clearTimeout(timer); } catch (e2) {}
    if (!SRES || SRES.state !== 'listening') return;
    /* السبب الحقيقي: الإذن مرفوض ≠ «مسمعتش صوت» */
    micPermState().then((st) => {
      if (!SRES || SRES.state !== 'listening') return;
      SRES = { state: 'error', code: st === 'denied' ? 'not-allowed' : (st === 'prompt' ? 'need-permission' : 'no-speech') };
      render();
    }).catch(() => { if (SRES && SRES.state === 'listening') { SRES = { state: 'error', code: 'no-speech' }; render(); } });
  };
  try { rec.start(); } catch (e) { fail('start'); return; }
}
function speakSelfPass() {
  if (!RUN || !RUN.steps[RUN.i] || RUN.steps[RUN.i].kind !== 'speak') return;
  RUN.picked = 0; RUN.ok++; skHit('speak', true); addXp(4); sfx('ok'); haptic(10); render();
}
/* مُصيّر واحد بس للشيب: نفس دالة speechPanel — مفيش نسخة تانية بتحسب رقم لوحدها */
function speakResultHtml(it) {
  if (!SRES) return '';
  return speechPanel(SRES, { note: 'ده مش تحليل صوت — معناه إن كلامك مفهوم للآلة. اسمع النموذج وكرر، وبعدها سجّل تاني.' });
}
function skLvl(k) { if (!S.sk) S.sk = {}; if (!S.sk[k]) S.sk[k] = { n: 0, ok: 0, best: 0, lvl: 1 }; const s = S.sk[k]; if (!s.lvl) s.lvl = 1; return s.lvl; }
function skSetLvl(k, v) { const s = skStat(k); s.lvl = Math.max(1, Math.min(5, v)); save(); }
function reachUnits() {
  const nu = nextUnit();
  const maxN = nu ? nu.n : UNITS.length;
  return UNITS.filter((u) => u.n <= maxN || unitStudied(u) > 0);
}
function drillItems(k, lvl) {
  const easy = [], mid = [], hard = [];
  reachUnits().forEach((u, ui) => {
    const c = contentOf(u); if (!c) return;
    const ws = unitWords(u);
    const band = ui < 6 ? easy : ui < 14 ? mid : hard;
    if (k === 'word') {
      ws.slice(0, 6).forEach((w) => { const it = vocabItem(w, ws, Math.random() < 0.5 ? 'en2ar' : 'ar2en'); if (it) band.push(it); });
      return;
    }
    if (k === 'grammar' && c.grammar) c.grammar.items.forEach((x) => band.push(varyItem({ ...x, kind: 'mcq', sec: 'grammar' })));
    if (k === 'listen' && c.listen) c.listen.items.forEach((x) => band.push({ ...x, kind: 'listen', sec: 'listen' }));
    if (k === 'read' && c.read) c.read.items.forEach((x) => band.push({ ...x, kind: 'read', sec: 'read', passage: c.read }));
    if (k === 'write' && c.write) c.write.items.forEach((x) => band.push({ ...x, kind: x.kind === 'order' ? 'order' : x.kind === 'type' ? 'type' : 'fill', sec: 'write' }));
    if (k === 'pron' && c.pron) c.pron.items.forEach((x) => band.push({ kind: 'pron', sec: 'pron', q: 'سمعت أنهي كلمة؟', why: x.tip, ...x }));
    if (k === 'speak' && c.speak) c.speak.items.forEach((x) => band.push({ kind: 'speak', sec: 'speak', ...x }));
  });
  const pool = lvl <= 2 ? easy : lvl === 3 ? easy.concat(mid) : lvl === 4 ? mid.concat(hard) : hard.concat(mid);
  return pool.length ? pool : easy.concat(mid, hard);
}
function buildLevelDrill(k, lvl) {
  const pool = shuffleIn(drillItems(k, lvl)).slice(0, 10);
  return { kind: 'drill', sk: k, lvl, u: nextUnit(), steps: pool, i: 0, ok: 0, picked: null, built: [], done: false };
}
function startLevelDrill(k, lvl) {
  const L = lvl || skLvl(k);
  const steps = drillItems(k, L);
  if (!steps.length) { toast('المهارة دي لسه مافيهاش محتوى كفاية'); return; }
  RUN = buildLevelDrill(k, L); go('drill', { k, lvl: L });
}
function finishLevelDrill(r, pct) {
  const lv = r.lvl || skLvl(r.sk), passed = pct >= 70;
  const s = skStat(r.sk);
  s.best = Math.max(s.best || 0, pct);
  s.runs = (s.runs || 0) + 1;
  if (passed && lv === skLvl(r.sk) && lv < 5) { skSetLvl(r.sk, lv + 1); return { passed: true, up: true, lv }; }
  if (passed) { s.cleared = (s.cleared || 0) + 1; }
  return { passed, up: false, lv };
}
/* ================= كورس القواعد الكامل (دروس مش مستويات) ================= */
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];
const MK_FILL = ['is', 'are', 'was', 'were', 'do', 'does', 'did', "don't", "doesn't", "didn't", 'have', 'has', 'had', 'will', 'would', 'been', 'being', 'to', 'ing'];
function mk(q, correct, wrongs, why) {
  /* لازم الاختيارات تكون مختلفة عن بعضها — وإلا بيطلع اختيارين بنفس الكلمة */
  const seen = new Set([String(correct).toLowerCase()]);
  const clean = [];
  (wrongs || []).forEach((w) => {
    const k = String(w).toLowerCase();
    if (!seen.has(k)) { seen.add(k); clean.push(w); }
  });
  for (const f of MK_FILL) {
    if (clean.length >= 3) break;
    const k = f.toLowerCase();
    if (!seen.has(k)) { seen.add(k); clean.push(f); }
  }
  const opts = shuffleIn([correct, ...clean.slice(0, 3)]);
  return { q, opts, a: opts.indexOf(correct), why, kind: 'mcq', sec: 'grammar' };
}
const GV = {
  s3: ['he', 'she', 'it'],
  s: ['I', 'you', 'he', 'she', 'we', 'they'],
  reg: [['work', 'يشتغل'], ['play', 'يلعب'], ['watch', 'يتفرج'], ['study', 'يذاكر'], ['live', 'يسكن'], ['visit', 'يزور'], ['help', 'يساعد'], ['clean', 'ينضف']],
  irr: [['go', 'went', 'gone'], ['eat', 'ate', 'eaten'], ['see', 'saw', 'seen'], ['write', 'wrote', 'written'], ['take', 'took', 'taken'], ['buy', 'bought', 'bought'], ['come', 'came', 'come'], ['make', 'made', 'made']],
  adj: [['big', 'bigger', 'the biggest'], ['easy', 'easier', 'the easiest'], ['good', 'better', 'the best'], ['bad', 'worse', 'the worst'], ['expensive', 'more expensive', 'the most expensive'], ['happy', 'happier', 'the happiest'], ['hot', 'hotter', 'the hottest']]
};
function sForm(v, s) {
  if (!GV.s3.includes(s)) return v;
  if (/(ch|sh|s|x|o)$/.test(v)) return v + 'es';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  return v + 's';
}
function ing(v) { return /e$/.test(v) ? v.slice(0, -1) + 'ing' : v + 'ing'; }
/* الماضي المنتظم بالهجاء الصح: study → studied، live → lived، play → played، stop → stopped */
function pastReg(v) {
  const w = String(v).toLowerCase();
  if (/e$/.test(w)) return w + 'd';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied';
  if (/^[^aeiou]*[aeiou][bdgklmnprst]$/.test(w)) return w + w.slice(-1) + 'ed';
  return w + 'ed';
}
/* كل فعل شاذ ليه جملته هو — مفيش «something» مكان الفعل */
const IRR_FRAME = {
  go: 'to the market', eat: 'my lunch', see: 'my friend', write: 'a letter',
  take: 'the bus', buy: 'some bread', come: 'home early', make: 'a cake'
};
/* الفعل مع فاعل مفرد غائب: get up → gets up */
function verbFor(verb, s) {
  const parts = String(verb).split(' ');
  parts[0] = sForm(parts[0], s);
  return parts.join(' ');
}
const GRAMMAR_LESSONS = [
  { lvl: 'A1', id: 'be', title: 'فعل be: am / is / are', tag: 'أنا / هو / هم',
    explain: ['في الإنجليزي كل جملة لازم فيها فعل. لو مفيش فعل حركة، بنستخدم be: I am a student.', 'I am = I\'m · he / she / it is · you / we / they are', 'النفي: I\'m not tired · He isn\'t here · They aren\'t teachers.', 'السؤال: بنقدّم be قبل الفاعل — Are you ready? Is she your sister?'],
    gen() { const s = pick1(GV.s); const be = s === 'I' ? 'am' : GV.s3.includes(s) ? 'is' : 'are'; const rest = pick1(['from Egypt', 'at home now', 'very tired', 'here']); return mk(`${s[0].toUpperCase() + s.slice(1)} ___ ${rest}.`, be, ['am', 'is', 'are'], `مع ${s} بنستخدم ${be}.`); } },
  { lvl: 'A1', id: 'there-is-are', title: 'there is / there are', tag: 'فيه / موجود',
    explain: ['بنستخدم there is / there are لما نقول إن فيه حاجة في مكان: There is a book on the table.', 'there is + مفرد · there are + جمع: There are three chairs.', 'النفي: There isn\'t a bank here · There aren\'t any shops.', 'السؤال: Is there a hospital near here? Are there any students?'],
    gen() { if (Math.random() < 0.5) { const n = pick1(['a chair', 'a book', 'a shop', 'a car', 'a table']); return mk(`There ___ ${n} in the room.`, 'is', ['are', 'be'], 'مع المفرد بنستخدم there is.'); } const n = pick1(['three chairs', 'two books', 'many shops', 'five students']); return mk(`There ___ ${n} in the street.`, 'are', ['is', 'be'], 'مع الجمع بنستخدم there are.'); } },
  { lvl: 'A1', id: 'demonstratives', title: 'this / that / these / those', tag: 'ده / دي / دول',
    explain: ['this = ده أو دي (حاجة قريبة) · that = ده أو دي (حاجة بعيدة)', 'these = دول (قريب) · those = دول (بعيد)', 'مع المفرد: this is / that is · مع الجمع: these are / those are', 'بنستخدمهم وإحنا بنشاور على حاجة قدامنا.'],
    gen() { if (Math.random() < 0.5) return mk('___ is my book. (قريب مني)', 'This', ['These', 'Those'], 'حاجة واحدة قريبة = this.'); return mk('___ are my friends. (بعيد عني)', 'Those', ['This', 'That'], 'جمع بعيد = those.'); } },
  { lvl: 'A1', id: 'possessives', title: 'صفات الملكية و \'s', tag: 'بتاعي / بتاعه',
    explain: ['my بتاعي · your بتاعك · his بتاعه · her بتاعها · our بتاعنا · their بتاعهم', 'بنحطها قبل الاسم على طول: my book · his car · their house', 'مع اسم شخص بنزود \'s: Ali\'s car = عربية علي · Sara\'s bag = شنطة سارة', 'مش بنقول «my the book» ولا «the Ali car».'],
    gen() { const p = pick1([['Sara', 'Her'], ['Ali', 'His'], ['my friends', 'Their'], ['we', 'Our']]); return mk(`This is ${p[0]}. ___ bag is new.`, p[1], ['His', 'Her', 'Their', 'Our'], `${p[0]} → ${p[1]} bag.`); } },
  { lvl: 'A1', id: 'have-got', title: 'have got / has got', tag: 'عندي / عنده',
    explain: ['have got = عندي · has got = عنده أو عندها', 'I / you / we / they have got · he / she / it has got', 'النفي: haven\'t got · hasn\'t got', 'السؤال: Have you got a pen? Has she got a car?'],
    gen() { const s = pick1(GV.s); const hv = GV.s3.includes(s) ? 'has' : 'have'; const obj = pick1(['a new phone', 'a car', 'a big house', 'a dog']); return mk(`${s[0].toUpperCase() + s.slice(1)} ___ got ${obj}.`, hv, ['has', 'have', 'is'], `مع ${s} بنستخدم ${hv} got.`); } },
  { lvl: 'A1', id: 'some-any', title: 'some / any', tag: 'شوية / أي',
    explain: ['some في الجملة المثبتة: I have some bread.', 'any في النفي والسؤال: I don\'t have any money. · Do you have any water?', 'some و any مع الجمع وغير المعدود، مش مع المفرد: some books · some water', 'في العرض بنستخدم some: Would you like some tea?'],
    gen() { if (Math.random() < 0.5) return mk('I don\'t have ___ money.', 'any', ['some', 'many'], 'في النفي بنستخدم any.'); return mk('I have ___ bread in the kitchen.', 'some', ['any', 'much'], 'في المثبت بنستخدم some.'); } },
  { lvl: 'A1', id: 'was-were', title: 'was / were', tag: 'كان',
    explain: ['was و were هما الماضي من be: I was at home yesterday.', 'I / he / she / it → was · you / we / they → were', 'النفي: wasn\'t · weren\'t', 'السؤال: Were you at school? Was he tired?'],
    gen() { const s = pick1(GV.s); const be = (s === 'I' || GV.s3.includes(s)) ? 'was' : 'were'; return mk(`${s[0].toUpperCase() + s.slice(1)} ___ at home yesterday.`, be, ['was', 'were', 'is'], `مع ${s} في الماضي بنستخدم ${be}.`); } },
  { lvl: 'A1', id: 'prepositions-place', title: 'حروف الجر للمكان', tag: 'in / on / under',
    explain: ['in = جوه · on = على · under = تحت', 'next to = جنب · behind = ورا · in front of = قدام', 'الترتيب: الحاجة + be + حرف الجر + المكان: The book is on the table.', 'مش بنقول «The table on the book» — المكان بييجي بعد حرف الجر.'],
    gen() { const p = pick1([['under', 'تحت'], ['on', 'على'], ['in', 'جوه'], ['next to', 'جنب']]); return mk(`The cat is ___ the table. (${p[1]})`, p[0], ['on', 'in', 'under', 'next to'], `${p[1]} = ${p[0]}.`); } },
  { lvl: 'A1', id: 'imperatives', title: 'الأمر: افتح / ما تفتحش', tag: 'أمر وطلب',
    explain: ['الأمر بنستخدم فيه الفعل من غير فاعل: Open the door.', 'النفي: Don\'t + الفعل: Don\'t open the window.', 'بنستخدمه في التعليمات والطلب والنصيحة.', 'لو عايز تبقى مؤدب زوّد please: Please sit down.'],
    gen() { const v = pick1([['open', 'the door'], ['close', 'the window'], ['clean', 'the room'], ['drink', 'your milk']]); if (Math.random() < 0.5) return mk(`___ ${v[0]} ${v[1]}. (ما تعملهاش)`, 'Don\'t', ['Doesn\'t', 'Not'], 'النفي في الأمر = Don\'t + الفعل.'); return mk(`___ ${v[1]}, please. (أمر مباشر)`, v[0][0].toUpperCase() + v[0].slice(1), [v[0] + 's', 'To ' + v[0]], 'الأمر = الفعل من غير فاعل ومن غير to.'); } },
  { lvl: 'A1', id: 'object-pronouns', title: 'ضمائر المفعول', tag: 'me / him / her',
    explain: ['ضمائر المفعول: me · you · him · her · it · us · them', 'بتحل محل الاسم بعد الفعل أو بعد حرف الجر: I see him. · This is for her.', 'I → me · he → him · she → her · we → us · they → them', 'مش بنقول «I see he» — بعد الفعل بنستخدم ضمير المفعول.'],
    gen() { const p = pick1([['Ali', 'him'], ['Sara', 'her'], ['my friends', 'them']]); return mk(`I see ${p[0]} every day. I see ___ at school.`, p[1], ['he', 'she', 'they'], `${p[0]} بعد الفعل بياخد ${p[1]}.`); } },
  { lvl: 'A1', id: 'present-simple', title: 'المضارع البسيط', tag: 'روتين وحقائق',
    explain: ['بنستخدمه للحاجات اللي بتحصل دايمًا أو الروتين: I work every day.', 'مع he/she/it بنزود s على الفعل: She works.', 'النفي: don\'t / doesn\'t + الفعل الأصلي: He doesn\'t work.', 'السؤال: Do/Does + الفاعل + الفعل: Does she work?'],
    gen() { const s = pick1(GV.s), v = pick1(GV.reg); const c = sForm(v[0], s); return mk(`${s[0].toUpperCase() + s.slice(1)} ___ every day. (${v[1]})`, c, [v[0], ing(v[0])], `مع ${s} الفعل بيبقى ${c}.`); } },
  { lvl: 'A1', id: 'present-continuous', title: 'المضارع المستمر', tag: 'دلوقتي',
    explain: ['للحاجة اللي بتحصل دلوقتي: I am studying now.', 'التكوين: am/is/are + الفعل + ing.', 'مع he/she/it بنستخدم is: He is playing.', 'النفي: I am not working.'],
    gen() { const s = pick1(GV.s), v = pick1(GV.reg); const be = s === 'I' ? 'am' : GV.s3.includes(s) ? 'is' : 'are'; return mk(`${s[0].toUpperCase() + s.slice(1)} ___ ${ing(v[0])} now. (${v[1]})`, be, [sForm(v[0], s), 'be'], `مع ${s} بنستخدم ${be}.`); } },
  { lvl: 'A1', id: 'past-simple', title: 'الماضي البسيط', tag: 'حصل وخلص',
    explain: ['لحاجة حصلت في وقت معروف وانتهت: I visited my uncle yesterday.', 'الأفعال المنتظمة بنزود ed: work → worked.', 'الأفعال الشاذة ليها شكل تاني: go → went.', 'النفي: didn\'t + الفعل الأصلي: I didn\'t go.'],
    gen() { const s = pick1(GV.s); const useIrr = Math.random() < 0.5; if (useIrr) { const v = pick1(GV.irr); const ph = IRR_FRAME[v[0]] || 'yesterday'; return mk(`${s[0].toUpperCase() + s.slice(1)} ___ ${ph} yesterday.`, v[1], [v[0], v[2]], `الماضي من ${v[0]} = ${v[1]}.`); } const v = pick1(GV.reg); return mk(`${s[0].toUpperCase() + s.slice(1)} ___ yesterday. (${v[1]})`, pastReg(v[0]), [v[0], ing(v[0])], `الماضي المنتظم: ${v[0]} → ${pastReg(v[0])}.`); } },
  { lvl: 'A2', id: 'past-continuous', title: 'الماضي المستمر', tag: 'كان بيعمل',
    explain: ['لحاجة كانت بتحصل في وقت معين في الماضي: I was reading at 8.', 'التكوين: was/were + الفعل + ing.', 'مع he/she/it و I بنستخدم was، ومع we/they/you بنستخدم were.', 'بنستخدمه كمان مع when: I was cooking when he called.'],
    gen() { const s = pick1(GV.s), v = pick1(GV.reg); const be = (s === 'I' || GV.s3.includes(s)) ? 'was' : 'were'; return mk(`At 8 o'clock, ${s} ___ ${ing(v[0])}. (${v[1]})`, be, [be === 'was' ? 'were' : 'was', sForm(v[0], s)], `مع ${s} بنستخدم ${be}.`); } },
  { lvl: 'A2', id: 'present-perfect', title: 'المضارع التام', tag: 'حصل وله أثر دلوقتي',
    explain: ['لحاجة حصلت ومش مهم إمتى بالظبط: I have finished my work.', 'التكوين: have/has + التصريف التالت.', 'مع he/she/it بنستخدم has: She has eaten.', 'بنستخدمه مع ever/never/just/already/yet.'],
    gen() { const s = pick1(GV.s), v = pick1(GV.irr); const has = GV.s3.includes(s) ? 'has' : 'have'; return mk(`${s[0].toUpperCase() + s.slice(1)} ___ ${v[2]}. (${v[1]})`, has, ['have', v[1]], `مع ${s} بنستخدم ${has} + التصريف التالت (${v[2]}).`); } },
  { lvl: 'B1', id: 'past-perfect', title: 'الماضي التام', tag: 'حصل قبل حاجة تانية',
    explain: ['لحاجة حصلت قبل حاجة تانية في الماضي: I had eaten before he came.', 'التكوين: had + التصريف التالت.', 'had مش بتتغير مع أي فاعل.', 'بنستخدمه مع before/after/by the time.'],
    gen() { const v = pick1(GV.irr); return mk(`She ___ ${v[2]} before he arrived. (${v[1]})`, 'had', ['has', 'have'], `الحاجة الأقدم بنقولها had + التصريف التالت.`); } },
  { lvl: 'A1', id: 'future-will', title: 'المستقبل بـ will', tag: 'قرار ووعد',
    explain: ['للقرار اللي بيتاخد في اللحظة أو الوعد: I will help you.', 'التكوين: will + الفعل الأصلي (من غير to).', 'النفي: won\'t: He won\'t come.', 'بنستخدمه مع I think / I hope / probably.'],
    gen() { const s = pick1(GV.s), v = pick1(GV.reg); return mk(`${s[0].toUpperCase() + s.slice(1)} ___ ${v[0]} tomorrow. (${v[1]})`, 'will', [sForm(v[0], s), 'to'], `will + الفعل الأصلي.`); } },
  { lvl: 'A1', id: 'future-going-to', title: 'المستقبل بـ going to', tag: 'خطة متفق عليها',
    explain: ['لخطة متفق عليها أو حاجة واضحة من الدليل: I am going to study tonight.', 'التكوين: am/is/are + going to + الفعل.', 'الفرق: will = قرار لحظي، going to = نية أو خطة.', 'النفي: I am not going to travel.'],
    gen() { const s = pick1(GV.s), v = pick1(GV.reg); const be = s === 'I' ? 'am' : GV.s3.includes(s) ? 'is' : 'are'; return mk(`${s[0].toUpperCase() + s.slice(1)} ___ going to ${v[0]} tonight.`, be, [be === 'am' ? 'is' : 'am', 'will'], `مع ${s} بنستخدم ${be} going to.`); } },
  { lvl: 'A1', id: 'comparatives', title: 'المقارنة', tag: 'أكبر من',
    explain: ['للمقارنة بين حاجتين: Ali is taller than Omar.', 'الصفة القصيرة + er + than، والطويلة بنقول more + الصفة.', 'الصفات الشاذة: good → better، bad → worse.', 'بنستخدم than بعد الصفة.'],
    gen() { const a = pick1(GV.adj); return mk(`This bag is ___ than that one. (${a[0]})`, a[1], [a[0], a[2]], `${a[0]} مقارنتها ${a[1]}.`); } },
  { lvl: 'A2', id: 'superlatives', title: 'التفضيل', tag: 'الأكبر فيهم',
    explain: ['للمقارنة بين أكتر من حاجتين: She is the best student.', 'الصفة القصيرة: the + الصفة + est، والطويلة: the most + الصفة.', 'الشاذة: good → the best، bad → the worst.', 'دايمًا بنحط the قبل التفضيل.'],
    gen() { const a = pick1([['big', 'bigger', 'the biggest'], ['good', 'better', 'the best'], ['bad', 'worse', 'the worst'], ['expensive', 'more expensive', 'the most expensive'], ['cheap', 'cheaper', 'the cheapest'], ['small', 'smaller', 'the smallest']]); return mk(`This phone is ___ one in the shop. (${a[0]})`, a[2], [a[1], 'more ' + a[0]], `تفضيل ${a[0]} = ${a[2]}.`); } },
  { lvl: 'A1', id: 'modals', title: 'الأفعال المساعدة', tag: 'can / must / should',
    explain: ['can = يقدر: I can swim.', 'must = لازم: You must wear a seat belt.', 'should = يفضل/نصيحة: You should rest.', 'كلهم بياخدوا الفعل الأصلي من غير to.'],
    gen() { const v = pick1(GV.reg); const m = pick1([['can', 'يقدر'], ['must', 'لازم'], ['should', 'يفضل']]); return mk(`You ___ ${v[0]} every day. (${m[1]})`, m[0], [m[0] + ' to', sForm(v[0], 'he')], `${m[0]} + الفعل الأصلي من غير to.`); } },
  { lvl: 'B1', id: 'conditionals', title: 'الشرط', tag: 'لو … هيحصل',
    explain: ['النوع الأول (حقيقي): If it rains, I will stay home.', 'النوع التاني (غير حقيقي): If I had money, I would buy a car.', 'النوع التالت: If I had studied, I would have passed.', 'لو الشرط في الأول، بنحط فاصلة قبله الجملة التانية.'],
    gen() { const c = Math.random(); if (c < 0.4) return mk('If it ___ tomorrow, we will stay home.', 'rains', ['will rain', 'rained'], 'الشرط الأول: if + مضارع بسيط، والنتيجة will + فعل.'); if (c < 0.75) return mk('If I ___ money, I would buy a car.', 'had', ['have', 'will have'], 'الشرط التاني: if + ماضي بسيط، والنتيجة would + فعل.'); return mk('If she ___ harder, she would have passed.', 'had studied', ['studied', 'studies'], 'الشرط التالت: if + had + التصريف التالت.'); } },
  { lvl: 'B1', id: 'passive', title: 'المبني للمجهول', tag: 'الحاجة اتعملت',
    explain: ['لما الفاعل مش مهم أو مش معروف: The window was broken.', 'التكوين: be (في نفس الزمن) + التصريف التالت.', 'مضارع: English is spoken here.', 'ماضي: The house was built in 1990.'],
    gen() { const c = Math.random(); if (c < 0.5) return mk('English ___ all over the world.', 'is spoken', ['speaks', 'is speaking'], 'مضارع مجهول = is/are + التصريف التالت.'); return mk('The school ___ in 1990.', 'was built', ['built', 'is building'], 'ماضي مجهول = was/were + التصريف التالت.'); } },
  { lvl: 'B1', id: 'reported-speech', title: 'الكلام المنقول', tag: 'هو قال إن',
    explain: ['لما ننقل كلام حد: He said (that) he was tired.', 'بنرجّع الزمن خطوة للورى: am → was، will → would.', 'said بدون مفعول، told + المفعول: He told me he was tired.', 'الضمائر بتتغير: I → he/she.'],
    gen() { return mk('"I am tired," he said. → He said he ___ tired.', 'was', ['is', 'were'], 'في الكلام المنقول الماضي بيرجع: am → was.'); } },
  { lvl: 'A1', id: 'questions', title: 'تكوين السؤال', tag: 'do / does / did',
    explain: ['السؤال في المضارع: Do/Does + الفاعل + الفعل؟', 'في الماضي: Did + الفاعل + الفعل؟', 'بعد did الفعل بيرجع لأصله: Did you go?', 'مع am/is/are بنقدّمهم: Are you ready?'],
    gen() { const c = Math.random(); if (c < 0.5) return mk('___ you like coffee?', 'Do', ['Does', 'Are'], 'مع you بنستخدم Do.'); return mk('___ she live in Cairo?', 'Does', ['Do', 'Is'], 'مع she بنستخدم Does.'); } },
  { lvl: 'A1', id: 'articles', title: 'a / an / the', tag: 'أدوات التعريف',
    explain: ['a قبل الصوت الساكن: a book.', 'an قبل الصوت المتحرك: an apple، an hour (الـ h صامتة).', 'the لما الحاجة معروفة أو وحيدة: the sun.', 'بنستخدم the مع الأماكن المعروفة: the Nile.'],
    gen() { const c = Math.random(); if (c < 0.5) return mk('I need ___ umbrella.', 'an', ['a', 'the'], 'umbrella بتبدأ بحركة → an.'); return mk('She is ___ engineer.', 'an', ['a', 'the'], 'engineer بتبدأ بحركة → an.'); } },
  { lvl: 'A1', id: 'prepositions-time', title: 'حروف الجر للوقت', tag: 'in / on / at',
    explain: ['at + الساعة: at 7 o\'clock.', 'on + اليوم والتاريخ: on Monday.', 'in + الشهر والسنة والفصل: in July.', 'in the morning / on Friday morning / at night.'],
    gen() { const c = Math.random(); if (c < 0.34) return mk('The class starts ___ nine o\'clock.', 'at', ['on', 'in'], 'الساعة بناخدها at.'); if (c < 0.67) return mk('We meet ___ Friday.', 'on', ['in', 'at'], 'الأيام بناخدها on.'); return mk('My birthday is ___ August.', 'in', ['on', 'at'], 'الشهور بناخدها in.'); } },
  { lvl: 'A1', id: 'countable', title: 'المعدود وغير المعدود', tag: 'much / many',
    explain: ['المعدود: how many + جمع: how many books.', 'غير المعدود: how much: how much water.', 'some في المثبت، any في النفي والسؤال.', 'a lot of بتشتغل مع الاتنين.'],
    gen() { const c = Math.random(); if (c < 0.5) return mk('How ___ money do you have?', 'much', ['many', 'long'], 'money غير معدود → how much.'); return mk('How ___ books did you buy?', 'many', ['much', 'long'], 'books معدود → how many.'); } },
  { lvl: 'A1', id: 'frequency', title: 'ظروف التكرار', tag: 'always / usually / never',
    explain: ['always = دايمًا، usually = عادةً، often = كتير، sometimes = ساعات، never = أبدًا.', 'المكان: قبل الفعل العادي: I always get up early.', 'مع الفعل be: بعد be: She is always late.', 'never بتحل محل not.'],
    gen() { const s = pick1(GV.s); const adv = pick1(['always', 'usually', 'often', 'sometimes', 'never']); const vp = verbFor('get up', s) + ' early'; return mk(`${s[0].toUpperCase() + s.slice(1)} ___ ${vp}.`, adv, ['is ' + adv, adv + ' to'], `ظرف التكرار بييجي قبل الفعل، والفعل مع ${s} = ${verbFor('get up', s)}.`); } },
  { lvl: 'A2', id: 'relative', title: 'جمل الوصل', tag: 'who / which / where',
    explain: ['who للناس: the man who lives next door.', 'which للأشياء: the book which I bought.', 'where للأماكن: the house where I was born.', 'ممكن نسيبها أو نحط that.'],
    gen() { const c = Math.random(); if (c < 0.34) return mk('The man ___ lives next door is a doctor.', 'who', ['which', 'where'], 'who للناس.'); if (c < 0.67) return mk('The book ___ I bought is very good.', 'which', ['who', 'where'], 'which للأشياء.'); return mk('This is the house ___ I was born.', 'where', ['who', 'which'], 'where للأماكن.'); } },
  { lvl: 'A2', id: 'adverbs', title: 'الصفة والظرف', tag: 'quick / quickly',
    explain: ['الصفة بتوصف اسم: a quick answer.', 'الظرف بيوصف فعل: He answered quickly.', 'التكوين: صفة + ly: quick → quickly.', 'شواذ: good → well، fast → fast.'],
    gen() { return mk('She speaks English very ___.', 'well', ['good', 'goodly'], 'بنوصف الفعل speak بظرف: well.'); } }
];
const GLRANK = { A1: 1, A2: 2, B1: 3 };
GRAMMAR_LESSONS.sort((a, b) => (GLRANK[a.lvl] || 9) - (GLRANK[b.lvl] || 9));
function gStat(id) { if (!S.g) S.g = {}; if (!S.g[id]) S.g[id] = { n: 0, ok: 0, best: 0, done: 0 }; return S.g[id]; }
function gLesson(id) { return GRAMMAR_LESSONS.find((l) => l.id === id); }
function startLesson(id) { const r = buildLessonRun(id); if (!r) return; RUN = r; go('lessonrun', { id }); }
function screenGrammar() {
  const done = GRAMMAR_LESSONS.filter((l) => gStat(l.id).done > 0).length;
  const total = GRAMMAR_LESSONS.length;
  return `<div class="screen">
    <div class="between" style="margin-bottom:6px">
      <div><p class="h1">القواعد كاملة</p><p class="sub">${cnt(total, 'lesson')} مرتّبين من A1 لفوق — ابدأ بالأساسيات وامشي بالترتيب</p></div>
      <button class="spk" data-go="skills" aria-label="رجوع">${ico('chev', 18, 'transform:scaleX(-1)')}</button>
    </div>
    <div class="card" style="padding:14px;margin-top:10px">
      <div class="between"><b style="font-size:13px">تقدمك في الكورس</b><span class="kbd">${fmt(done)} من ${cnt(total, 'lesson')}</span></div>
      <div class="stack" style="margin-top:9px;height:9px"><i style="width:${Math.round((done / total) * 100)}%;background:linear-gradient(90deg,var(--violet),var(--mint))"></i></div>
    </div>
    <button class="lcard" data-deck="preps" style="margin-top:10px">
      <span class="lico">${ico('link', 18)}</span>
      <span class="ltx"><b>مراجعة حروف الجر</b><i>${fmt(REF.preps.length)} حرف · مع مثال وترجمته</i></span>
      <span class="lend"><span class="lchev">${ico('chev', 15)}</span></span>
    </button>
    ${GRAMMAR_LESSONS.map((l, i) => {
      const s = gStat(l.id);
      return `<button class="card" style="padding:13px;margin-top:9px;width:100%;text-align:right" data-lesson="${l.id}">
        <div class="between">
          <div><b style="font-size:14px">${fmt(i + 1)} · ${bdi(l.title)}</b>
            <div class="kbd" style="margin-top:3px">${bdi(l.tag)} · <b style="color:var(--violet)">${l.lvl}</b>${s.n ? ` · ${fmt(s.n)} تمرين · دقة ${fmt(Math.round((s.ok / s.n) * 100))}٪` : ''}</div></div>
          <span class="kbd">${s.done > 0 ? '✓ اتدرس' : 'لسه'}</span>
        </div>
      </button>`;
    }).join('')}
  </div>`;
}

/* سطر شرح = جملة عربي + مثال إنجليزي في سطر منفصل (يمنع تلخبط الاتجاه) */
function explainLine(line) {
  const m = String(line || '').match(/^(.*?)([A-Za-z][A-Za-z0-9''’\- .,!?;:"]*)$/);
  if (!m || !m[2].trim()) return `<p class="gtex" dir="rtl">${line}</p>`;
  const ar = m[1].replace(/[:\s]+$/, '');
  const en = m[2].trim();
  return `<p class="gtex" dir="rtl" style="margin-top:10px">${ar}</p><p class="genx" dir="ltr">${en}</p>`;
}
function screenLesson(id) {
  const L = gLesson(id); if (!L) return screenGrammar();
  const s = gStat(id);
  return `<div class="screen">
    <div class="between" style="margin-bottom:6px">
      <div><p class="h1" style="font-size:21px">${bdi(L.title)}</p><div class="kbd">${bdi(L.tag)}</div></div>
      <button class="spk" data-go="grammar" aria-label="رجوع">${ico('chev', 18, 'transform:scaleX(-1)')}</button>
    </div>
    <div class="card" style="padding:15px;margin-top:12px">
      <b style="font-size:13px">الشرح</b>
      ${L.explain.map((line) => explainLine(bdi(line))).join('')}
    </div>
    <button class="btn primary full" style="margin-top:12px;padding:16px" data-startlesson="${id}">${ico('bolt', 17)} ${s.n ? 'افتح التمارين' : 'ابدأ التمارين'} · ${fmt(LESSON_LEN)} أسئلة</button>
    ${s.n ? `<p class="kbd" style="text-align:center;margin-top:8px">تمرنت ${fmt(s.n)} مرة · أحسن نتيجة ${fmt(s.best)}٪</p>` : ''}
    <p class="kbd" style="text-align:center;margin-top:12px">الأسئلة بتتغير كل مرة — نفس الدرس بأسئلة جديدة واختيارات بترتيب مختلف.</p>
  </div>`;
}

/* ================= اختبار سرعة القراءة ================= */
const LESSON_LEN = 8;
const SPEED_TARGET = 100; // كلمة في الدقيقة — معدل مريح لمستوى A1
function speedTexts() {
  const out = [];
  UNITS.forEach((u) => { const c = contentOf(u); if (c && c.read && c.read.text) out.push({ id: u.id, title: c.read.title || u.title, text: c.read.text }); });
  return out;
}
function screenSpeed() {
  const hist = (S.speed || []).slice(-10).reverse();
  const best = (S.speed || []).reduce((a, b) => Math.max(a, b.wpm), 0);
  return `<div class="screen center">
    <div class="between" style="margin-bottom:6px">
      <div><p class="h1">سرعة القراءة</p><p class="sub">اقرا النص بالطريقة العادية، ومتقفش عند كلمة مش فاهمها</p></div>
      <button class="spk" data-go="skills" aria-label="رجوع للمهارات">${ico('chev', 18, 'transform:scaleX(-1)')}</button>
    </div>
    <div class="body-center">
    <div class="card" style="padding:16px;text-align:center">
      <b style="font-size:15px">${SPEEDT ? 'الوقت شغال…' : 'جاهز؟'}</b>
      <p class="sub" style="margin-top:6px">اضغط «ابدأ» واقرا، ولما تخلص اضغط «خلصت».</p>
      <div class="row" style="gap:8px;margin-top:12px;justify-content:center">
        ${SPEEDT ? `<button class="btn primary" style="padding:14px 34px;min-width:160px" data-speedstop>خلصت ✓</button>` : `<button class="btn primary" style="padding:14px 34px;min-width:160px" data-speedstart>ابدأ</button>`}
      </div>
    </div>
    ${SPEEDT ? `<div class="card" style="padding:16px;margin-top:12px"><p class="ptext" style="line-height:2">${SPEEDT.text}</p></div>` : ''}
    ${best ? `<div class="card" style="padding:14px;margin-top:12px"><div class="between"><b style="font-size:13px">أحسن قياس</b><span class="kbd">${fmt(best)} كلمة/دقيقة</span></div>
      <p class="sub" style="margin-top:6px">المعدل المريح لمستوى A1 حوالي ${fmt(SPEED_TARGET)} كلمة في الدقيقة.</p></div>` : ''}
    ${hist.length ? `<div class="card" style="padding:14px;margin-top:12px"><b style="font-size:13px">قياساتك</b>
      ${hist.map((h) => `<div class="between" style="margin-top:8px"><span class="kbd">${h.date}</span><span style="font-size:12.5px">${fmt(h.wpm)} كلمة/دقيقة · ${cnt(h.words, 'word')} في ${fmt(Math.round(h.secs))} ثانية</span></div>`).join('')}
    </div>` : ''}
    </div>
  </div>`;
}
let SPEEDT = null, SPEEDSTART = 0;
function startSpeed() {
  const list = speedTexts(); if (!list.length) return;
  const t = pick1(list);
  SPEEDT = { ...t, words: (t.text.trim().split(/\s+/).length) };
  SPEEDSTART = Date.now();
  go('speed');
}
function stopSpeed() {
  if (!SPEEDT) return;
  const secs = Math.max(1, (Date.now() - SPEEDSTART) / 1000);
  const wpm = Math.round((SPEEDT.words / secs) * 60);
  if (!S.speed) S.speed = [];
  S.speed.push({ date: new Date().toLocaleDateString('ar-EG-u-nu-arab', { day: '2-digit', month: '2-digit' }), wpm, words: SPEEDT.words, secs, id: SPEEDT.id });
  if (S.speed.length > 60) S.speed = S.speed.slice(-60);
  save();
  const diff = wpm - SPEED_TARGET;
  const msg = diff >= 0 ? `أسرع من المعدل بـ ${cnt(diff, 'word')}` : `أقل من المعدل بـ ${cnt(-diff, 'word')} — عادي، السرعة بتيجي بالتدريب`;
  toast(`${fmt(wpm)} كلمة/دقيقة · ${msg}`);
  SPEEDT = null;
  go('speed');
}
/* ================= تبويب المهارات (جديد) ================= */
/* مهارة ← دروسها ← الدرس (الشرح / اختبرني) */

function screenSkills() {
  const total = Object.keys(SKMETA).reduce((a, k) => a + skStat(k).n, 0);
  const dq = dueWords().length;
  return `<div class="screen"><div class="md">
    <div class="head">
      <div><div class="h1">المهارات</div><div class="sub">${fmt(Object.keys(SKMETA).length)} مهارات · كل واحدة ليها تدريبها</div></div>
      <span class="chip violet">${ico('bolt', 14)} <span>${fmt(total)}</span> تمرين</span>
    </div>
    <div class="grid2">
      ${Object.keys(SKMETA).map((k) => {
        const m = SKMETA[k], s = skStat(k), pg = skProg(k), lv = pg.lv, n = pg.total;
        const started = pg.started;
        const pct = started ? Math.max(3, Math.min(100, pg.pct)) : 0;
        const col = mdSkillColor(k), bg = mdSkillBg(k);
        const pips = started ? `<span class="skpips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= lv ? 'on' : ''}" style="--pc:${col}"></i>`).join('')}</span>` : '';
        return `<button class="card" data-skgo="${k}" style="padding:12px;border-radius:18px;text-align:right;font-family:inherit;color:inherit;cursor:pointer">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div class="lead" style="width:34px;height:34px;border-radius:11px;background:${bg};color:${col}">${ico(m.ic, 18)}</div>
            <div style="text-align:left">${pips}<div class="sub" dir="rtl" style="font-size:12px;margin-top:4px;color:var(--muted)">${started ? 'المستوى ' + fmt(lv) + ' من ٥' : 'لسه مبدتش'}</div></div>
          </div>
          <div style="font-size:14px;font-weight:700;margin-top:6px">${m.name}</div>
          <div class="bar sm" style="margin-top:5px"><i style="width:${pct}%;background:${col}"></i></div>
          <div class="sub" dir="rtl" style="margin-top:4px;font-size:11.5px">${started ? 'خلصت ' + fmt(pg.done) + '\u00A0من ' + cnt(n, 'lesson') : cnt(n, 'lesson')}${s.n ? '<br>دقتك ' + fmt(skAcc(k)) + '٪ من أول ما بدأت' : ''}</div>
        </button>`;
      }).join('')}
      <button class="card" data-go="review" data-fresh="1" style="padding:12px;border-radius:18px;text-align:right;font-family:inherit;display:flex;flex-direction:column;justify-content:center;cursor:pointer">
        <div class="lead" style="width:34px;height:34px;border-radius:11px;background:#fff;color:var(--primary)">${ico('refresh', 18)}</div>
        <div style="font-size:14px;font-weight:700;margin-top:6px">مراجعة الكل</div>
        <div class="sub" style="margin-top:4px;font-size:11.5px">${dq ? cnt(dq, 'word') + ' مستحقة' : 'مفيش مستحق'}</div>
      </button>
    </div>

    <div class="card" style="margin-top:12px;padding:2px 14px">
      <button class="rowitem" data-go="progress" style="width:100%;border:0;background:none;font-family:inherit;color:inherit;text-align:right;cursor:pointer">
        <span class="lead" style="width:34px;height:34px;border-radius:11px;background:var(--success-soft);color:var(--success)">${ico('chart', 17)}</span>
        <span class="grow"><b style="font-size:14px">صفحة التقدم</b><span class="sub" style="display:block;font-size:11.5px">مستوى كل مهارة ودقة تدريبك من سجلك</span></span>
        ${ico('chev', 15)}
      </button>
      <button class="rowitem" data-go="leveltests" style="width:100%;border:0;background:none;font-family:inherit;color:inherit;text-align:right;cursor:pointer">
        <span class="lead" style="width:34px;height:34px;border-radius:11px;background:var(--info-soft);color:var(--info)">${ico('target', 17)}</span>
        <span class="grow"><b style="font-size:14px">امتحان المستوى</b><span class="sub" style="display:block;font-size:11.5px">٢٢ سؤال كل ٥ وحدات — A1.1 ولا A1.2 ولا A1.3</span></span>
        ${ico('chev', 15)}
      </button>
    </div>
  </div></div>`;
}

function skTile(k, wide) {
  const m = SKMETA[k], s = skStat(k), pg = skProg(k), lv = pg.lv;
  const n = pg.total;
  const pips = pg.started
    ? `<span class="skpips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`
    : `<span class="sub" style="font-size:11px">لسه مبدتش</span>`;
  const meta = `<i dir="rtl">${pg.started ? 'خلصت ' + fmt(pg.done) + '\u00A0من ' + cnt(n, 'lesson') : cnt(n, 'lesson')}${s.n ? '<br>دقتك ' + fmt(skAcc(k)) + '٪ من أول ما بدأت' : ''}</i>`;;;;
  if (wide) return `<button class="skcard wide" data-skgo="${k}">
    <span class="skico" style="width:46px;height:46px;border-radius:16px">${ico(m.ic, 22)}</span>
    <span class="skwrap"><b>${m.name}</b>${meta}${pips}</span>
    <span class="lchev">${ico('chev', 16)}</span>
  </button>`;
  return `<button class="skcard" data-skgo="${k}">
    <span class="skico">${ico(m.ic, 20)}</span>
    <b>${m.name}</b>
    ${meta}
    ${pips}
  </button>`;
}


/* ================= سلّم دروس لكل مهارة ================= */
/* كل مهارة ليها دروسها وترتيبها لوحدها (زي تقسيم إبراهيم عادل: قراءة لوحدها،
   استماع لوحده، كتابة لوحدها، نطق لوحده، تحدث لوحده)، والترتيب من الأسهل للأصعب
   على نفس تدرّج CEFR A1 عند British Council وCambridge:
   كلمة → جملة → فقرة → نص. مفيش درس في مهارة مش بتاعته. */
const SKILL_LEVELS = {
  read: ['نص قصير جدًا', 'نص قصير', 'فقرة', 'فقرة أطول', 'نص كامل'],
  listen: ['جمل قصيرة', 'جملة أطول', 'سؤال وجواب', 'حوار قصير', 'كلام أسرع'],
  write: ['ترتيب كلمات', 'ترتيب جملة', 'تكميل فراغ', 'تكوين سؤال', 'كتابة جملة'],
  speak: ['كلمة وعبارة', 'جملة قصيرة', 'سؤال وجواب', 'موقف بسيط', 'حوار']
};
function skillMetric(k, sec) {
  if (!sec || !sec.items || !sec.items.length) return 0;
  const wc = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
  if (k === 'read') return wc(sec.text);
  if (k === 'listen') return sec.items.reduce((a, x) => a + wc(x.say), 0) / sec.items.length;
  if (k === 'write') return sec.items.reduce((a, x) => a + wc(x.a || (x.words || []).join(' ')), 0) / sec.items.length;
  if (k === 'speak') return sec.items.reduce((a, x) => a + wc(x.model), 0) / sec.items.length;
  return 0;
}
/* أسماء المواضيع بالعربي — من عناوين الوحدات نفسها، والدرس بيتسمى بموضوعه مش بأول وحدة */
const TOPIC_AR = {
  'Greetings & Introductions': 'التحيات والتعريف بالنفس',
  'Numbers': 'الأرقام',
  'Numbers & Money': 'الأرقام والفلوس',
  'Days of the Week': 'أيام الأسبوع',
  'Time & Dates': 'الوقت والتواريخ',
  'Family': 'العيلة',
  'Pronouns & Question Words': 'الضمائر وأدوات الاستفهام',
  'Common Verbs': 'الأفعال الشائعة',
  'Home & Furniture': 'البيت والأثاث',
  'Food & Drink': 'الأكل والشرب',
  'Clothes': 'الملابس',
  'Body & Health': 'الجسم والصحة',
  'City & Places': 'المدينة والأماكن',
  'Travel & Transport': 'السفر والمواصلات',
  'Shopping': 'التسوق',
  'Work & Office': 'الشغل والمكتب',
  'School & University': 'المدرسة والجامعة',
  'Hobbies': 'الهوايات',
  'Weather': 'الطقس',
  'Animals & Nature': 'الحيوانات والطبيعة',
  'Adjectives': 'الصفات',
  'Prepositions & Linkers': 'حروف الجر والروابط',
  'General Words': 'كلمات ومفاهيم عامة'
};
function unitTopic(u) { const t = (u && u.topics) || []; return t[0] || 'General Words'; }
function topicAr(t) { return TOPIC_AR[t] || String(t || ''); }
/* فيديو الشرح لكل موضوع (سكة عامة — بتتغذّى من وكيل المحتوى) */
const TVID = {};
/* فيديو الكلمات العربي لكل وحدة (٤٥ وحدة، كلها فيديو واحد لكل وحدة) — بيتختار منه شرح الكلمات للدرس */
const UAR = {
  1: { videoId: "ir_LwHco4ag", title: "تعلم الإنجليزية l عبارات التحية الأساسية بالإنجليزي - Greetings", channel: "ilearn - أتعلم", durationSec: 193, cardLabel: "شرح عربي للوحدة" },
  2: { videoId: "BHFXrO7ZSbo", title: "التحية والسؤال عن الأحوال باللغة الإنجليزية - Greetings in English", channel: "English With Samir", durationSec: 324, cardLabel: "شرح عربي للوحدة" },
  3: { videoId: "4NnpDPY5rpE", title: "الفرق بين SAY و TELL و SPEAK و TALK | لا ترتكب هذه الأخطاء في الإنجليزية! 🇬🇧", channel: "English_step_ar", durationSec: 297, cardLabel: "شرح عربي للوحدة" },
  4: { videoId: "pI3CrFMsduY", title: "تعلم الأرقام الإنجليزية : كورس تعليم اللغة الإنجليزية للمبتدئين من الصفر : ٩", channel: "ZAmericanEnglish", durationSec: 843, cardLabel: "شرح عربي للوحدة" },
  5: { videoId: "YFOkPXrARWc", title: "💲كيف نسأل ونجيب عن الأسعار في اللغة الانجليزية؟ / عبارات محادثة عن الأسعار | Prices in English", channel: "ENGLIZYA", durationSec: 338, cardLabel: "شرح عربي للوحدة" },
  6: { videoId: "8cbj6Ps892U", title: "تعلم الأيام والشهور والفصول باللغة الإنجليزية - مراجعة للمبتدئين - Days, Months, Seasons", channel: "English With Samir", durationSec: 455, cardLabel: "شرح عربي للوحدة" },
  7: { videoId: "q_bAo_n0pDU", title: "كلمات انجليزية عن الوقت : كورس تعلم اللغة الانجليزية من الصفر: ١٠", channel: "ZAmericanEnglish", durationSec: 829, cardLabel: "شرح عربي للوحدة" },
  8: { videoId: "HH78Zq8zW7k", title: "كيف تقرأ الساعة في اللغة الانجليزية؟ الساعة كام بالانجليزي؟", channel: "دروس أونلاين", durationSec: 830, cardLabel: "شرح عربي للوحدة" },
  9: { videoId: "QGDXB7w5EHA", title: "شرح ظروف التكرار في اللغة الإنجليزية Adverbs of Frequency", channel: "Miss Salma ", durationSec: 431, cardLabel: "شرح عربي للوحدة" },
  10: { videoId: "S_deJPyvtfo", title: "كورس شامل لتعلم اللغة الانجليزية من الصفر للمبتدئين كلمات عن العائلة : الحلقة 3", channel: "ZAmericanEnglish", durationSec: 737, cardLabel: "شرح عربي للوحدة" },
  11: { videoId: "zHK1T3B7vDY", title: "أسماء الأقارب والعائلة الكبيرة بالانجليزي (27 كلمة) للأقرباء والعائلة الكبيرة باللغة الإنجليزية", channel: "Zainab Hajjar زينب حجار ", durationSec: 568, cardLabel: "شرح عربي للوحدة" },
  12: { videoId: "2pRs3o-EDZs", title: "الضمائر في اللغة الانجليزية كورس تعلم اللغة الانجليزية من الصفر للمبتدئين", channel: "Taleek", durationSec: 483, cardLabel: "شرح عربي للوحدة" },
  13: { videoId: "kVO-Ky6ecbU", title: "تكوين السؤال بأداة استفهام في اللغة الإنجليزية: شرح القواعد من الأفلام للمبتدئين", channel: "ZAmericanEnglish", durationSec: 713, cardLabel: "شرح عربي للوحدة" },
  14: { videoId: "7Vc5JFrqUAI", title: "الأفعال 💯في اللغة الانجليزية / 1|| عربي/انجليزي || Verbs || صوت وصورة || سلسلة 1000 كلمة انجليزي", channel: "1000 كلمة انجليزي", durationSec: 250, cardLabel: "شرح عربي للوحدة" },
  15: { videoId: "oSNLR7zep_E", title: "الماضي البسيط في اللغة الانجليزية - تعلم قواعد اللغة الانجليزية - شرح الازمنة simple past ✅", channel: "ZAmericanEnglish", durationSec: 494, cardLabel: "شرح عربي للوحدة" },
  16: { videoId: "YQO2OTxlBXA", title: "الافعال المركبة في اللغة الانجليزية وتصحيح اخطاء شائعه phrasal verbs ✅", channel: "ZAmericanEnglish", durationSec: 607, cardLabel: "شرح عربي للوحدة" },
  17: { videoId: "m8VUaW1b_z8", title: "كورس شامل لتعلم اللغة الانجليزية من الصفر للمبتدئين: كلمات المنزل والفصل : الحلقة 4", channel: "ZAmericanEnglish", durationSec: 657, cardLabel: "شرح عربي للوحدة" },
  18: { videoId: "3ExGobtdW4E", title: "مفردات الحمام باللغة الانجليزية bathroom vocabulary 🛁", channel: "LinguaWay", durationSec: 235, cardLabel: "شرح عربي للوحدة" },
  19: { videoId: "AidzhGk270s", title: "تعلم مفردات الأكل والمشروبات باللغة الإنجليزية | Food & Drinks vocabulary", channel: "Miss Salma ", durationSec: 597, cardLabel: "شرح عربي للوحدة" },
  20: { videoId: "dL1A3dSmNPA", title: "مفردات الطعام باللغة الانجليزية والعربية - learn food vocabulary in English and Arabic", channel: "English Club", durationSec: 673, cardLabel: "شرح عربي للوحدة" },
  21: { videoId: "wNs7o3H2Z84", title: "أهم ( خمسة أسئلة إنجليزية + إجابات ) للتحدث في أي مطعم باللغة الإنجليزية !", channel: "تعلم الانجليزية مع مراد English Language", durationSec: 572, cardLabel: "شرح عربي للوحدة" },
  22: { videoId: "LPFa4xRJ7y4", title: "الملابس باللغة الإنجليزية ـ تعلم نطق الملابس بالانجليزي 🥾👗 Clothes in English", channel: "English Daily Learning With Saf", durationSec: 779, cardLabel: "شرح عربي للوحدة" },
  23: { videoId: "heRvD9Snb9A", title: "تعلم الإنجليزية للمبتدئين | الدرس 15: الألوان والملابس | Kelma English", channel: "Kelma English", durationSec: 852, cardLabel: "شرح عربي للوحدة" },
  24: { videoId: "LBdAxKWOz1c", title: "كلمات عن أجزاء الجسم باللغة الإنجليزية : كورس تعليم اللغة الإنجليزية للمبتدئين مجانا : ١٣", channel: "ZAmericanEnglish", durationSec: 881, cardLabel: "شرح عربي للوحدة" },
  25: { videoId: "h284oO1jZF0", title: "تعلم مفردات مجال الصحة باللغة الإنجليزية | Health Vocabulary", channel: "Miss Salma ", durationSec: 970, cardLabel: "شرح عربي للوحدة" },
  26: { videoId: "XoePRfLdO4g", title: "أسماء الأماكن العامة باللغة الانجليزية 📍 Public Places", channel: "LinguaWay", durationSec: 608, cardLabel: "شرح عربي للوحدة" },
  27: { videoId: "2oQg0PKAy2w", title: "صفات المقارنة والتفضيل في اللغة الانجليزية (أبسط شرح)", channel: "(افهم إنجليزي) Mr\\Mohammed Adly", durationSec: 505, cardLabel: "شرح عربي للوحدة" },
  28: { videoId: "BZlnj4VEdrQ", title: "تعلم مفردات عن السفر والمطار في اللغة الانجليزية", channel: "Taleek", durationSec: 525, cardLabel: "شرح عربي للوحدة" },
  29: { videoId: "pL4mwBpXWFc", title: "الاتجاهات في اللغة الإنجليزية - شرح مفصل بالأمثلة - Giving Directions in English", channel: "English With Samir", durationSec: 766, cardLabel: "شرح عربي للوحدة" },
  30: { videoId: "OxXjOqForjk", title: "تعلّم العبارات الإنجليزية الأساسية في السوبر ماركت | الإنجليزية للعرب", channel: "Speak Ella", durationSec: 507, cardLabel: "شرح عربي للوحدة" },
  31: { videoId: "AZZCsweJaiw", title: "كورس شامل لتعلم اللغة الانجليزية من الصفر للمبتدئين : تعلم الوظائف باللغة الإنجليزية : الحلقة 2", channel: "ZAmericanEnglish", durationSec: 477, cardLabel: "شرح عربي للوحدة" },
  32: { videoId: "gBhK2m_CdQc", title: "كورس شامل لتعلم اللغة الانجليزية من الصفر للمبتدئين : تكملة كلمات الوظائف : الحلقة 5", channel: "ZAmericanEnglish", durationSec: 732, cardLabel: "شرح عربي للوحدة" },
  33: { videoId: "3hJi5LWXWLE", title: "كورس جمل و عبارات [ انجليزية ] تستخدم في المدرسة /1", channel: "1000 كلمة انجليزي", durationSec: 392, cardLabel: "شرح عربي للوحدة" },
  34: { videoId: "8Dr6xb2rh5w", title: "شرح can could shall should ought to في اللغة الانجليزية : افعال المودال : الافعال الناقصة modal ✅", channel: "ZAmericanEnglish", durationSec: 773, cardLabel: "شرح عربي للوحدة" },
  35: { videoId: "etRgL7_6TE0", title: "The imperative- صيغة الأمر فى الانجليزية", channel: "Learn English with Adel", durationSec: 372, cardLabel: "شرح عربي للوحدة" },
  36: { videoId: "ZXREajpjFPE", title: "الهوايات في اللغة الإنجليزية للمبتدئين | Hobbies in English", channel: "Zero English | تعلم الإنجليزية من الصفر ", durationSec: 381, cardLabel: "شرح عربي للوحدة" },
  37: { videoId: "1TKzuFbxp4w", title: "كورس اهم خمس الاف كلمة في الانجليزية - الهوايات وأوقات الفراغ", channel: "Taleek", durationSec: 387, cardLabel: "شرح عربي للوحدة" },
  38: { videoId: "-pm3KOqF2HM", title: "(22)فصول السنة بالإنجليزي والتحدث عن الطقس seasons of the year/weather", channel: "English Start", durationSec: 618, cardLabel: "شرح عربي للوحدة" },
  39: { videoId: "Th9S81mblxo", title: "تعلم اللغة الإنجليزية للمبتدئين : الدرس السادس : مفردات عن الحيوانات", channel: "ZAmericanEnglish", durationSec: 501, cardLabel: "شرح عربي للوحدة" },
  40: { videoId: "5ko1npmYzVE", title: "الصفات في اللغة الإنجليزية من الأفلام : شرح قواعد اللغة الإنجليزية كاملة : الحلقة ٧", channel: "ZAmericanEnglish", durationSec: 780, cardLabel: "شرح عربي للوحدة" },
  41: { videoId: "me6jvj03v9E", title: "#17 الصفات المنتهية ب كورس قواعد الإنجليزية المستوى الثاني ed و ing", channel: "Learn English with Sondos AbdelHalim", durationSec: 557, cardLabel: "شرح عربي للوحدة" },
  42: { videoId: "Q8gMUILX6xk", title: "شرح حروف الجر in - on - at في اللغه الانجليزيه ✅", channel: "ZAmericanEnglish", durationSec: 551, cardLabel: "شرح عربي للوحدة" },
  43: { videoId: "hHpeyZ2eaIY", title: "and, but, or, so, because- شرح الروابط الأساسية فى الانجليزية", channel: "Learn English with Adel", durationSec: 511, cardLabel: "شرح عربي للوحدة" },
  44: { videoId: "xTo6LepX5zk", title: "تعلم اهم الكلمات والمصطلحات في اللغة الانجليزية ✅", channel: "ZAmericanEnglish", durationSec: 774, cardLabel: "شرح عربي للوحدة" },
  45: { videoId: "8cFdS5W6fag", title: "أهم 50 كلمة والأكثر إستخداماً في اللغة الإنجليزية + صوت و صورة | the most common 50 words in English", channel: "AdamAcademy", durationSec: 612, cardLabel: "شرح عربي للوحدة" }
};
/* شرح القاعدة لكل وحدة — ثلاث حالات: مدخل موجود في جدول تاني (GVT_REF)، فيديو جديد (GVT)، أو مفيش كارت قواعد عن قصد (GVT_NONE: فيديو الوحدة بيغطي القواعد) */
const GVT_REF = {"1":{"table":"GVID","key":"be"},"2":{"table":"VIDEOS","key":"questions"},"5":{"table":"GVID","key":"there-is-are"},"6":{"table":"GVID","key":"prepositions-time"},"7":{"table":"GVID","key":"prepositions-time"},"9":{"table":"VIDEOS","key":"frequency"},"11":{"table":"GVID","key":"be"},"12":{"table":"VIDEOS","key":"pronouns"},"13":{"table":"GVID","key":"some-any"},"15":{"table":"VIDEOS","key":"past_simple"},"17":{"table":"GVID","key":"there-is-are"},"18":{"table":"VIDEOS","key":"present_simple"},"19":{"table":"GVID","key":"some-any"},"20":{"table":"GVID","key":"articles"},"21":{"table":"VIDEOS","key":"past_simple"},"24":{"table":"GVID","key":"modals"},"26":{"table":"GVID","key":"articles"},"27":{"table":"VIDEOS","key":"comparatives"},"29":{"table":"VIDEOS","key":"present_simple"},"31":{"table":"VIDEOS","key":"present_simple"},"33":{"table":"GVID","key":"there-is-are"},"34":{"table":"VIDEOS","key":"modals"},"35":{"table":"GVID","key":"imperatives"},"38":{"table":"GVID","key":"be"},"39":{"table":"GVID","key":"there-is-are"},"40":{"table":"VIDEOS","key":"countable_uncountable"},"42":{"table":"VIDEOS","key":"prepositions"},"44":{"table":"VIDEOS","key":"countable_uncountable"},"45":{"table":"VIDEOS","key":"countable_uncountable"}};
const GVT = {"3":{"videoId":"bcXHQ02lgaE","title":"كيف نطلب بأدب باللغة الإنجليزية - How to Ask Polite Questions in English - Polite Request","channel":"English With Samir","durationSec":297,"ar":1},"8":{"videoId":"ajc0SfFPhpk","title":"شرح للطريقة الثانية في الساعة واستخدام quarter past & quarter to","channel":"Translator Yabreen","durationSec":143,"ar":1},"10":{"videoId":"3S7xzeSguHQ","title":"have و  has  شرح مبسط للمبتدئين - تعلم اللغة الانجليزية","channel":"قاسم إدريس - EnglishToday","durationSec":563,"ar":1},"16":{"videoId":"mIpqQu9yz5k","title":"🔥 50 Phrasal Verbs جديدة هتخليك تتكلم إنجليزي بطلاقة | أشهر الأفعال المركبة في الإنجليزية (Part 2)","channel":"Engineer Language","durationSec":536,"ar":1},"22":{"videoId":"yujqPxlANX8","title":"كلمات إنجليزية جمع ليس لها مفرد plurals with no singular forms","channel":"Galal Hasanin","durationSec":779,"ar":1},"23":{"videoId":"8LRLpRo6c4E","title":"ترتيب الصفات في اللغة الإنجليزية - أسهل شرح هتشوفه👌❤","channel":"محمد عبد القوي","durationSec":323,"ar":1},"25":{"videoId":"Hs52owpWFsM","title":"شرح MUST & MUSTN’T بكل سهولة","channel":"Ta2sees English","durationSec":489,"ar":1},"28":{"videoId":"yTEI1GXYKRE","title":"هل نقول on the bus أم in the car؟ | حروف الجر مع المواصلات in وon وby","channel":"Wafi وافي","durationSec":380,"ar":1},"30":{"videoId":"gr0ai4azG_Y","title":"الفرق بين want و would like في الانجليزية","channel":"English اجي تفهم","durationSec":443,"ar":1},"36":{"videoId":"BIcGYNDUOJw","title":"شرح قاعدة gerund تحويل الفعل الى اسم : قواعد اللغة الانجليزية كاملة : المستوى الثاني 1","channel":"ZAmericanEnglish","durationSec":1028,"ar":1},"37":{"videoId":"hyj6Nj41O0s","title":"ابسط طريقة شرح  الفرق بين prefer - would rather","channel":"The Way To English by Nabawy Boghdady","durationSec":628,"ar":1},"41":{"videoId":"L1sa_ZQAjlc","title":"قم بتحسين مستواك واعرف الفرق بين الصفات المنتهيه بـ ing و ed","channel":"U-Nobles","durationSec":192,"ar":1},"43":{"videoId":"hNHMutY6E3k","title":"أسهل طريقة لفهم روابط الجمل في الإنجليزية (and, but, so, because) 🚀","channel":"Mr. Basem Anwar","durationSec":312,"ar":1}};
const GVT_NONE = {"4":1,"14":1,"32":1};
/* اسم القاعدة بالعربي لكل وحدة — بيتكتب على كارت «شرح القاعدة» عشان مايتلبّسش */
const GVT_RULE = {"1":"فعل «be»: «am» / is / «are»","2":"السؤال عن المعلومات: What's your …? / How old are you?","3":"الطلب المؤدب + النفي بـ don't","4":"الأرقام والجمع","5":"there is / are: المفرد والجمع","6":"التاريخ: in + الشهر · on + اليوم · on the + رقم ترتيبي","7":"حروف الجر مع الوقت: in / on / at","8":"الساعة: half past / quarter past / quarter to","9":"التكرار: how often + once / twice / three times","10":"المفرد والجمع + have / has","11":"be + صفة + حرف جر ثابت","12":"ضمائر الفاعل والمفعول + أدوات الاستفهام","13":"some / any + there is / are","14":"أفعال شائعة وتعبيراتها الثابتة","15":"الماضي البسيط: فعل + ed / الأفعال الشاذة","16":"أفعال شائعة: ask for / wait for / listen to + let","17":"there is / are + حروف المكان","18":"المضارع البسيط: الفعل + s","19":"some / any + at مع الساعة","20":"الجمع بـ es + a / an / some","21":"الماضي البسيط: had + الجمع بـ es","22":"كلمات الجمع الدايم: jeans / trousers / glasses","23":"some مع الجمع الدايم + الصفة قبل الاسم","24":"جمع شاذ: feet / teeth + should + فعل مجرد","25":"must + فعل مجرد + afraid of","26":"a + اسم مفرد + الصفة قبل الاسم","27":"المقارنة: busier than","28":"by / on + المواصلات","29":"on time + المضارع مع we","30":"التسوق: does / can / I'd like to + فعل مجرد","31":"المضارع البسيط مع he/she/it + فعل + مفعول","32":"أفعال الشغل: work as / work in / work from","33":"there is / there are في الفصل","34":"can / can't + الفعل الأصلي","35":"الأمر: اقرأ / ما تكتبش","36":"enjoy / hate + فعل + ing","37":"prefer A to B + how often + الظروف","38":"الطقس: It is + What's the weather like?","39":"there is / are + مفرد وجمع","40":"many / much + الصفة قبل الاسم","41":"-ing / -ed + الظرف really","42":"حروف الجر: in / on / at","43":"الروابط: because / so / but","44":"أسماء غير معدودة: information / difference","45":"on the internet + a lot of + online shopping"};


/* ===== الجديد: سجل تغييرات بالكلام العادي، بتاريخه، وكل سطر اتشحن فعلًا ===== */
const CONTENT_DATE = '2026-12-28';
const CHANGELOG = [
  { d: '2026-12-28', t: 'كل درس بقى متجمّع بموضوعه — عنوان الدرس بقى يوصف اللي جواه فعلًا', go: '#/skill/write' },
  { d: '2026-12-28', t: 'كل درس بقى له فيديو كلمات بالعربي (٤٥ وحدة)', go: '#/skill/write' },
  { d: '2026-12-28', t: '٢٦ فيديو قواعد اتغيّروا بفيديوهات عربي تشرح نفس القاعدة', go: '#/grammar' },
  { d: '2026-12-28', t: 'كارت «شرح القاعدة» بقى يقول اسم القاعدة اللي بيشرحها', go: '#/skill/write' },
  { d: '2026-12-28', t: '٦ كليبات نطق بقى تحتها شرح عربي، واتسمّت «مشاهدة» مش «شرح»', go: '#/skill/pron' },
  { d: '2026-12-28', t: 'كارت «استماع» منفصل، ومكتوب عليه إنه مش شرح الدرس', go: '#/skill/listen' },
  { d: '2026-12-28', t: 'كارت الغلط بقى ٦ أجزاء دايمًا — «أحسن» و«أقوى» مايغيبوش', go: '#/talk' },
  { d: '2026-12-28', t: 'شاشة امتحان المستوى: أرقام أوضح، و«فاضلك كام وحدة» على الامتحان الجاي', go: '#/leveltests' },
  { d: '2026-12-28', t: 'فيه شريط «نسخة جديدة» بيحدّث التطبيق بدوسة واحدة', go: '' }
];
/* مين اللي اتغيّر فعلًا بتاريخ النهاردة — نفس مصدر الحقيقة للسجل والعلامة */
function lessonChanged(k, id) {
  if (k === 'read' || k === 'listen' || k === 'write' || k === 'speak') return 'الدرس اتجمّع بموضوعه وبقى له فيديو كلمات عربي';
  if (k === 'pron') return 'اتضاف شرح عربي تحت كليب النطق';
  if (k === 'grammar') {
    try { const g = GVID[String(id)]; if (g && g.ar) return 'فيديو الشرح اتغيّر لواحد عربي'; } catch (e) {}
  }
  return '';
}
function seenMap() { if (!S.seen) S.seen = {}; return S.seen; }
/* علامة «محدّث» بتتكتب في مفتاح لوحده متزامن — عشان الإقلاع ميمسحهاش:
   save() بيستنى BOOTED، وhydrate بيعيد تحميل S بعد كده، فالعلامة كانت بتضيع في أول ثانية. */
function seenLsKey() { try { return 'a1_seen_' + CONTENT_DATE; } catch (e) { return 'a1_seen'; } }
function seenLsGet() { try { const o = JSON.parse(localStorage.getItem(seenLsKey()) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
function seenLsPut(key) { try { const o = seenLsGet(); o[key] = 1; localStorage.setItem(seenLsKey(), JSON.stringify(o)); return true; } catch (e) { return false; } }
/* أي حالة بترجع من التخزين بتضم علامات الموسم الحالي — مفيش مسار بيرجّعها فاضية */
function mergeSeenLs(st) {
  try {
    const o = seenLsGet(); const keys = Object.keys(o);
    if (!keys.length || !st) return st;
    if (!st.seen) st.seen = {};
    keys.forEach((k) => { st.seen[k] = CONTENT_DATE; });
  } catch (e) {}
  return st;
}
function lessonSeen(k, id) { const key = k + ':' + id; return seenMap()[key] === CONTENT_DATE || seenLsGet()[key] === 1; }
function markLessonSeen(k, id) {
  const key = k + ':' + id;
  seenLsPut(key);                       /* متزامن: مفيش حاجة تقدر تمسحه */
  const m = seenMap();
  if (m[key] === CONTENT_DATE) return;
  m[key] = CONTENT_DATE; try { save(); } catch (e) {}
}
function lessonIsNew(k, id) { return !!lessonChanged(k, id) && !lessonSeen(k, id); }
/* بصمة السجل: المفتاح بيتكتب متزامن، فالعلامة مش معتمدة على توقيت الحفظ */
function clFp() { try { return String(CHANGELOG.length) + ':' + (CHANGELOG[0] ? CHANGELOG[0].d : ''); } catch (e) { return '0'; } }
/* عدد المقروء بيتخزن كرقم: الجديد = الطول - المقروء، مش الطول كله */
function clReadN() { try { const v = parseInt(localStorage.getItem('a1_cl_n') || '0', 10) || 0; return Math.max(0, Math.min(CHANGELOG.length, v)); } catch (e) { return S.seenChangelog ? CHANGELOG.length : 0; } }
function clMarkSeen() { try { localStorage.setItem('a1_cl_n', String(CHANGELOG.length)); localStorage.setItem('a1_cl_seen', clFp()); } catch (e) {} S.seenChangelog = 1; try { save(); } catch (e) {} }
function newCount() { try { return Math.max(0, CHANGELOG.length - clReadN()); } catch (e) { return 0; } }
function clSeen() { try { return newCount() === 0; } catch (e) { return !!S.seenChangelog; } }

const SKILL_PLAN = (function () {
  const plan = {};
  const MAXU = 3;
  ['read', 'listen', 'write', 'speak'].forEach((k) => {
    /* ١) نجمع الوحدات حسب الموضوع بترتيب المنهج، والترتيب داخل الموضوع بالمستوى */
    const groups = [];
    UNITS.forEach((u) => {
      const c = contentOf(u); const sec = c && c[k];
      if (!sec || !sec.items || !sec.items.length) return;
      const t = unitTopic(u);
      let g = groups[groups.length - 1];
      if (!g || g.topic !== t) { g = { topic: t, rows: [] }; groups.push(g); }
      g.rows.push({ u: u, m: skillMetric(k, sec) });
    });
    groups.forEach((g) => g.rows.sort((a, b) => (a.m - b.m) || (a.u.n - b.u.n)));
    /* ٢) موضوع أكبر من ٣ وحدات بيتقسم، والموضوع اللي فيه وحدة واحدة بس يندمج مع جاره */
    const chunks = [];
    groups.forEach((g) => {
      const rows = g.rows.slice();
      while (rows.length > MAXU) chunks.push({ topics: [g.topic], rows: rows.splice(0, MAXU) });
      if (rows.length) chunks.push({ topics: [g.topic], rows: rows });
    });
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      if (c.rows.length !== 1) continue;
      const prev = chunks[i - 1], next = chunks[i + 1];
      let host = null;
      if (prev && prev.rows.length <= 2) host = prev;
      else if (next && next.rows.length <= 2) host = next;
      else if (next) host = next;
      else if (prev) host = prev;
      if (!host) continue;
      host.rows = (host === next) ? c.rows.concat(host.rows) : host.rows.concat(c.rows);
      c.topics.forEach((t) => { if (host.topics.indexOf(t) < 0) host.topics.push(t); });
      chunks.splice(i, 1); i--;
    }
    /* ٣) الدروس بترتيب المنهج، والمستوى ١..٥ على الترتيب */
    const ordered = chunks.slice().sort((a, b) => a.rows[0].u.n - b.rows[0].u.n);
    const n = ordered.length;
    const lessons = ordered.map((c, idx) => {
      const lv = Math.min(5, 1 + Math.floor((idx * 5) / Math.max(1, n)));
      return {
        id: k + '-' + (idx + 1), lvl: lv, tag: SKILL_LEVELS[k][lv - 1],
        topics: c.topics.slice(), topicAr: (function () {
          /* اسم واحد لكل معنى: لو اسم داخل في اسم أطول، الأطول بيغطيه */
          const names = c.topics.map(topicAr);
          const disp = names.filter((n, i) => !names.some((m, j) => j !== i && m.length > n.length && m.indexOf(n) > -1));
          return disp.join(' و');
        })(),
        units: c.rows.map((r) => r.u.n)
      };
    });
    lessons.forEach((l) => { l.title = l.tag + ' · ' + l.topicAr; });
    /* ممنوع عنوانين متطابقين */
    const seen = {};
    lessons.forEach((l) => { if (seen[l.title]) { seen[l.title]++; l.title += ' ' + fmt(seen[l.title]); } else seen[l.title] = 1; });
    plan[k] = lessons;
  });
  plan.pron = null;   /* بتتبني عند أول استخدام — SND_GROUPS معرّفة بعد المكان ده (TDZ) */
  return plan;
})();
function pronPlan() {
  if (!SKILL_PLAN.pron) SKILL_PLAN.pron = (typeof SND_GROUPS !== 'undefined' ? SND_GROUPS : []).map((g, i) => ({ id: 'pron-' + (i + 1), lvl: i < 4 ? 1 : i < 6 ? 2 : 3, title: g.name, tag: g.sub || 'صوت', units: [], sound: g.k }));
  return SKILL_PLAN.pron;
}
function planLesson(k, id) { const p = (k === 'pron') ? pronPlan() : SKILL_PLAN[k]; if (!p) return null; for (let i = 0; i < p.length; i++) if (p[i].id === id) return p[i]; return null; }
function pronSoundItems(sound) {
  const g = (typeof SND_GROUPS !== 'undefined' ? SND_GROUPS : []).filter((x) => x.k === sound)[0];
  if (!g) return [];
  return g.pairs.map((pr) => { const opts = Math.random() < 0.5 ? [pr.a, pr.b] : [pr.b, pr.a]; return { kind: 'pron', sec: 'pron', say: pr.a, q: 'سمعت أنهي كلمة؟', opts: opts, a: opts.indexOf(pr.a), why: g.tip }; });
}
function mergeSec(k, secs) {
  if (!secs || !secs.length) return null;
  const first = secs[0];
  const items = [];
  secs.forEach((s) => (s.items || []).forEach((x) => items.push(x)));
  const base = { title: first.title, text: first.text, gloss: first.gloss || [], items: items };
  if (k === 'read') base.texts = secs.map((s) => ({ text: s.text, gloss: s.gloss || [], items: s.items || [] }));
  return base;
}
function drillPoolFor(k, unitIds) {
  const set = {}; (unitIds || []).forEach((id) => { set[id] = 1; });
  const out = [];
  UNITS.forEach((u) => {
    if (!set[u.id]) return;
    const c = contentOf(u); if (!c) return;
    if (k === 'listen' && c.listen) c.listen.items.forEach((x) => out.push({ ...x, kind: 'listen', sec: 'listen' }));
    else if (k === 'read' && c.read) c.read.items.forEach((x) => out.push({ ...x, kind: 'read', sec: 'read', passage: c.read }));
    else if (k === 'write' && c.write) c.write.items.forEach((x) => out.push({ ...x, kind: x.kind === 'order' ? 'order' : x.kind === 'type' ? 'type' : 'fill', sec: 'write' }));
    else if (k === 'pron' && c.pron) c.pron.items.forEach((x) => out.push({ kind: 'pron', sec: 'pron', q: 'سمعت أنهي كلمة؟', why: x.tip, ...x }));
    else if (k === 'speak' && c.speak) c.speak.items.forEach((x) => out.push({ kind: 'speak', sec: 'speak', ...x }));
  });
  return out;
}
/* إتمام الدرس: من سجل الإنهاء (lfSaveDone) أو من مسار الدرس اللي وصل لآخره */
function lessonRec(k, id) {
  const rec = (S.lessons || {})[k + ':' + id];
  if (rec && rec.done) return { done: true, score: rec.score, at: rec.at, from: 'finish' };
  const lp = (S.lp || {})[k + ':' + id];
  if (lp && lp.total && lp.best >= lp.total) return { done: true, score: null, at: lp.at, from: 'flow' };
  return { done: false };
}
function skillLessonList(k) {
  if (k === 'grammar') {
    return GRAMMAR_LESSONS.map((l) => {
      const st = gStat(l.id);
      const gr = lessonRec('grammar', l.id);
      return { id: l.id, title: l.title, tag: l.tag, what: l.tag, sub: 'قاعدة', lvl: l.lvl, done: gr.done || st.done > 0, prog: gr.done ? 100 : lfProg('grammar', l.id) };
    });
  }
  if (k === 'word') {
    const out = [];
    UNITS.forEach((u) => {
      const ws = unitWords(u);
      if (ws.length < 4) return;
      const wr = lessonRec('word', u.n);
      out.push({ id: u.n, title: u.title, tag: cnt(ws.length, 'word'), what: ws.slice(0, 3).map((w) => w.en).join(' · '), sub: 'وحدة ' + fmt(u.n), done: wr.done || unitStudied(u) >= ws.length, prog: wr.done ? 100 : lfProg('word', u.n) });
    });
    return out;
  }
  const plan = (k === 'pron') ? pronPlan() : SKILL_PLAN[k];
  if (!plan) return [];
  return plan.map((l) => {
    if (k === 'pron') {
      const sc = sndGroupScore(l.sound);
      const all = sc[1] || 0, okn = sc[0] || 0;
      const pr = lessonRec('pron', l.id);
      const lp = (S.lp || {})['pron:' + l.id];
      const partial = (lp && lp.total) ? fmt(Math.min(lp.best || 0, lp.total)) + ' من ' + fmt(lp.total) : '';
      const stat = pr.done ? 'خلصت · افتحه للمراجعة' : (partial ? 'بدأته · ' + partial : (all && okn ? fmt(okn) + ' من ' + fmt(all) : 'لسه ما بدأتش'));
      return { id: l.id, title: l.title, tag: l.tag, what: l.tag, sub: stat, lvl: l.lvl, done: pr.done, prog: pr.done ? 100 : (all ? Math.round((okn / all) * 100) : 0) };
    }
    const us = l.units.map((n) => UNITS_N[n]).filter(Boolean);
    let count = 0;
    us.forEach((u) => { const c = contentOf(u); if (c && c[k] && c[k].items) count += c[k].items.length; });
    const key = k + ':' + l.id;
    const lr = lessonRec(k, l.id);
    const lp = (S.lp || {})[key];
    const progs = us.map((u) => lfProg(k, u.n));
    const avg = progs.length ? Math.round(progs.reduce((a, b) => a + b, 0) / progs.length) : 0;
    const done = lr.done;
    const prog = done ? 100 : Math.max(avg, lp && lp.total ? Math.round((lp.best / lp.total) * 100) : 0);
    return { id: l.id, title: l.title, tag: cnt(count, 'تمرين'), what: l.tag, sub: 'مستوى ' + fmt(l.lvl), lvl: l.lvl, done: done, prog: prog };
  });
}
function screenSkillLessons(k) {
  const m = SKMETA[k];
  if (!m) return screenSkills();
  const list = skillLessonList(k), pg = skProg(k), lv = pg.lv, s = skStat(k);
  return `<div class="screen">
    <div class="between" style="margin-bottom:6px">
      <div class="row" style="gap:10px;align-items:center">
        <div><p class="h1" style="font-size:20px">${m.name}</p><div class="kbd">مستوى ${fmt(lv)} من ٥ · ${fmt(pg.done)} من ${cnt(list.length, 'lesson')} خلصت</div></div>
      </div>
      <button class="spk" aria-label="رجوع" data-go="skills">${ico('chev', 18, 'transform:scaleX(-1)')}</button>
    </div>
    <p class="sub">${m.what}</p>
    ${k === 'read' ? `<button class="btn primary full" style="margin-top:10px" data-go="genstory">${ico('book', 16)} قصة جديدة على مستواك</button><button class="btn full" style="margin-top:8px" data-go="speed">${ico('clock', 16)} اختبار سرعة القراءة</button>` : ''}
    <div class="lgrid">${(() => {
      const firstOpen = list.findIndex((l) => !l.done);
      return list.map((l, i) => {
        const pg = l.prog || 0, done = !!l.done, cur = !done && i === firstOpen;
        const started = pg > 0;
        const state = done ? 'done' : cur ? 'cur' : 'new';
        const col = mdSkillColor(k);
        /* الحالة لكل الصفوف (مش الحالة في صف والنوع في صف)، والنوع شارة جنب العنوان */
        const meta = done ? 'خلصت · افتحه للمراجعة' : cur ? (started ? 'درسك الحالي' : 'لسه ما بدأتش') : 'لسه ما بدأتش';
        const tagTxt = l.tag || l.sub || '';
        const isNew = lessonIsNew(k, l.id);
        return `<button class="lrow ${state}" data-sklesson="${k}:${l.id}" style="--sk:${col}">
      <span class="lnum">${done ? ico('check', 15) : fmt(i + 1)}</span>
      <span class="lbody">
        <b class="lt">${bdi(l.title)}${tagTxt ? ` <span class="chip" style="height:20px;font-size:11px;padding:0 8px;vertical-align:middle">${bdi(tagTxt)}</span>` : ''}${isNew ? ` <span class="chip" style="height:20px;font-size:10.5px;padding:0 7px;vertical-align:middle;background:var(--tint-mint);color:var(--on-mint);border-color:var(--tint-mint-line)">محدّث</span>` : ''}</b>
        <span class="lmeta"><span class="kbd">${meta}</span>${pg && !done ? `<span class="kbd">تقدم الدرس ${pctv(pg)}٪</span>` : ''}</span>
        ${pg > 0 || done ? `<span class="lbar"><i style="width:${done ? 100 : pg}%"></i></span>` : ''}
      </span>
      <span class="lgo">${ico('chev', 15)}</span>
    </button>`;
      }).join('');
    })()}</div>
    ${s.n ? `<p class="kbd" style="text-align:center;margin-top:12px">دقتك ${fmt(skAcc(k))}٪ · تمرنت ${fmt(s.n)} مرة من أول ما بدأت · أحسن جولة ${fmt(s.best)}٪</p>` : ''}
  </div>`;
}

function lessonInfo(k, id) {
  if (k === 'grammar') {
    const L = gLesson(id);
    if (!L) return null;
    const st = gStat(id);
    return { title: L.title, tag: L.tag, stats: st.n ? 'أحسن ' + fmt(st.best) + '٪' : 'أول مرة', count: 8, kind: 'grammar', ref: L };
  }
  const pl = planLesson(k, id);
  if (pl) {
    if (k === 'pron') {
      const g = (typeof SND_GROUPS !== 'undefined' ? SND_GROUPS : []).filter((x) => x.k === pl.sound)[0];
      const its = g ? g.pairs.map((pr) => ({ say: pr.a, opts: [pr.a, pr.b], a: 0, tip: g.tip })) : [];
      return { title: pl.title, tag: pl.tag, stats: 'مستوى ' + fmt(pl.lvl), count: its.length, kind: 'pron', ref: { plan: pl, sound: g, u: null, sec: { items: its, title: pl.title }, c: null } };
    }
    const us = pl.units.map((n) => UNITS_N[n]).filter(Boolean);
    const secs = [];
    us.forEach((u) => { const c = contentOf(u); if (c && c[k]) secs.push(c[k]); });
    const sec = mergeSec(k, secs);
    let count = sec && sec.items ? sec.items.length : 0;
    return { title: pl.title, tag: pl.tag, stats: 'مستوى ' + fmt(pl.lvl), count: count, kind: k, ref: { plan: pl, units: us, secs: secs, u: us[0], sec: sec, c: contentOf(us[0]) } };
  }
  const u = UNITS_N[+id];
  if (!u) return null;
  const c = contentOf(u);
  if (!c) return null;
  if (k === 'word') {
    const ws = unitWords(u);
    return { title: 'كلمات ' + u.title, tag: `${cnt(ws.length, 'word')} · وحدة ${fmt(u.n)}`, stats: `${fmt(unitStudied(u))} من ${fmt(ws.length)}`, count: Math.min(8, ws.length), kind: 'word', ref: { u, ws } };
  }
  const sec = c[k];
  if (!sec || !sec.items || !sec.items.length) return null;
  return { title: sec.title ? `${sec.title} · ${u.title}` : u.title, tag: `وحدة ${fmt(u.n)} · ${fmt(sec.items.length)} تمارين`, stats: uState(u.id)[k] ? 'خلصته' : 'لسه', count: Math.min(8, sec.items.length), kind: k, ref: { u, sec, c } };
}

/* زر فيديو الشرح جوه صفحة الدرس — بيظهر بس لو الدرس عنده فيديو */
function lessonVideoCard(k, id) {
  const v = videoForLesson(k, id);
  if (!v) return '';
  return `<button class="card" data-explain="${k}:${id}" style="width:100%;display:block;text-align:right;padding:13px;margin-top:12px;font-family:inherit;color:var(--ink);cursor:pointer">
    <div class="row" style="gap:9px;align-items:center">
      <span class="spk" style="width:34px;height:34px">${ico('play', 16)}</span>
      <div style="flex:1;min-width:0">
        <b style="font-size:13.5px">فيديو شرح الدرس</b>
        <span class="kbd" style="display:block;margin-top:2px">${bdi(v.channel)}${v.durationSec ? ' · ' + vmmss(v.durationSec) : ''}</span>
      </div>
      <span style="opacity:.6">${ico('chev', 15)}</span>
    </div>
  </button>`;
}
function screenSkillLesson(k, id) {
  const m = SKMETA[k];
  const info = (id === 'video') ? { title: 'شرح ' + (SKMETA[k] ? SKMETA[k].name : '') + ' بالفيديو', tag: 'فيديو قصير يشرح المهارة من الأول' } : lessonInfo(k, id);
  if (!info) return screenSkillLessons(k);
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-skgo="${k}">${ico('chev', 15)} ${m.name}</button>
      <span class="kbd">${info.stats}</span>
    </div>
    <div class="lhero">
      <span class="skico" style="width:46px;height:46px;border-radius:16px">${ico(m.ic, 22)}</span>
      <div class="big" style="margin-top:12px">${bdi(info.title)}</div>
      <div class="kbd" style="margin-top:6px">${bdi(info.tag)}</div>
    </div>
    <div class="lact">
      <button class="abtn primary" data-lfstart="${k}:${id}" style="flex:2">
        <span class="aic">${ico('play', 22)}</span>
        <span>${lfProg(k, id) > 0 ? 'افتح الدرس' : 'ابدأ الدرس'}<small>${lfProg(k, id) > 0 ? 'من المكان اللي وقفت فيه' : 'شرح → تدريب → إنتاج'}</small></span>
      </button>
      <button class="abtn" data-explain="${k}:${id}">
        <span class="aic">${ico('book', 22)}</span>
        <span>الشرح<small>قراءة بس</small></span>
      </button>
    </div>
    <div class="row" style="gap:8px;margin-top:12px">
      <div class="card" style="padding:12px;flex:1;text-align:center"><b style="font-size:15px">${fmt(info.count || 0)}</b><div class="kbd">${k === 'grammar' ? 'سؤال' : 'تمرين'}</div></div>
      <div class="card" style="padding:12px;flex:1;text-align:center"><b style="font-size:15px">${info.stats}</b><div class="kbd">حالتك</div></div>
    </div>
    ${lessonVideoCard(k, id)}
    <div class="card" style="padding:14px;margin-top:12px">
      <b style="font-size:13px">الدرس ده فيه إيه</b>
      <p class="sub" style="margin-top:6px;line-height:1.9">${lessonPreview(k, info)}</p>
    </div>
  </div>`;
}

function lessonPreview(k, info) {
  const n = info.ref && info.ref.sec && info.ref.sec.items ? info.ref.sec.items.length : 0;
  const nPlural = (c) => (c === 1 ? 'جملة واحدة' : c === 2 ? 'جملتين' : `من ${fmt(c)} إلى ${fmt(c)} جمل`.replace(`من ${fmt(c)} إلى ${fmt(c)} `, `${fmt(c)} `));
  if (k === 'grammar') return `قاعدة «${info.ref.title}» — شرح مبسّط بالعربي وأمثلة، وبعدها سؤالين من القاعدة وجملة تكتبها بنفسك.`;
  if (k === 'word') return `${cnt(info.ref.ws.length, 'word')} من الوحدة: المعنى والنطق، وبعدها اختبار عليها.`;
  if (k === 'read') return `نص «${(info.ref.sec.title || 'قصير')}» + كلمات مساعدة، وبعده سؤالين فهم وإجابة قصيرة تكتبها بكلماتك.`;
  if (k === 'listen') return `${nPlural(n)} تسمعها: إملاء (تسمع الجملة وتكتبها)، وأسئلة فهم، ومحادثة قصيرة تسمعها وتجاوب عليها.`;
  if (k === 'write') return `${fmt(n)} تدريبات: ترتيب كلمات وتكميل جملة، وبعدها جملة كاملة تكتبها بنفسك.`;
  if (k === 'pron') return `${fmt(n)} أزواج من الأصوات المتشابهة مع تفسير الفرق، وبعدها تسجيل تقارنه بالنموذج.`;
  if (k === 'speak') { const w = n === 1 ? 'جملة نموذجية واحدة' : n === 2 ? 'جملتين نموذجيتين' : `${fmt(n)} جمل نموذجية`; return `${w} تقولها بنفسك، وبعدها موقف حقيقي تختار فيه ردودك.`; }
  return '';
}

/* ---------- الشرح ---------- */
/* ================= حكم على مستوى الكلمة، مش على الجملة ================= */
/* بيرجّع: ok (الجملة تتحسب صح) · wrong: [{got,want}] · close: غلطة واحدة بس */
function wjNorm(t) {
  return String(t == null ? '' : t).toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.,!?؟،;:"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function wjTok(t) { const n = wjNorm(t); return n ? n.split(' ') : []; }
/* محاذاة بسيطة (LCS) بين كلماته والكلمات الصح */
function wjAlign(a, b) {
  const n = a.length, m = b.length;
  const dp = [];
  for (let i = 0; i <= n; i++) { dp.push(new Array(m + 1).fill(0)); }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = (a[i - 1] === b[j - 1]) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { pairs.push([i - 1, j - 1, 'same']); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) { pairs.push([i - 1, -1, 'extra']); i--; }
    else { pairs.push([-1, j - 1, 'missing']); j--; }
  }
  while (i > 0) { pairs.push([i - 1, -1, 'extra']); i--; }
  while (j > 0) { pairs.push([-1, j - 1, 'missing']); j--; }
  return pairs.reverse();
}
function wordJudge(typed, target) {
  const a = wjTok(typed), b = wjTok(target);
  if (!b.length) return { ok: false, wrong: [], close: false, emptyTarget: true };
  if (!a.length) return { ok: false, wrong: [], close: false };
  /* إجابة قصيرة (كلمة أو جملة ناقصة): نحكم على كلماته هو، والباقي من الصح مش غلطة */
  const setB = {};
  b.forEach((w) => { setB[w] = 1; });
  const notIn = a.filter((w) => !setB[w]);
  const matchedN = a.length - notIn.length;
  const levOk = notIn.length === 1 && (typeof lev1 === 'function') && b.some((w) => lev1(notIn[0], w));
  if (a.length <= b.length && notIn.length <= 1 && (matchedN >= 1 || levOk)) {
    const wrong = [];
    if (notIn.length === 1) {
      const bad = notIn[0];
      let want = '';
      for (let i = 0; i < b.length; i++) { if (typeof lev1 === 'function' && lev1(bad, b[i])) { want = b[i]; break; } }
      if (!want) { const at = a.indexOf(bad); if (b[at] && !setB[bad]) want = b[at]; }
      wrong.push({ got: bad, want: want });
    }
    return { ok: true, wrong: wrong, close: wrong.length > 0, same: a.length - notIn.length, total: b.length, subset: true };
  }
  const pairs = wjAlign(a, b);
  const same = pairs.filter((p) => p[2] === 'same');
  const extra = pairs.filter((p) => p[2] === 'extra').map((p) => a[p[0]]);
  const missing = pairs.filter((p) => p[2] === 'missing').map((p) => b[p[1]]);
  /* كلمة واحدة غلط: نعتبرها نفس الموضع ونسمّيها */
  const wrong = [];
  if (extra.length && missing.length) {
    const k = Math.min(extra.length, missing.length);
    for (let i = 0; i < k; i++) wrong.push({ got: extra[i], want: missing[i] });
    for (let i = k; i < extra.length; i++) wrong.push({ got: extra[i], want: '' });
    for (let i = k; i < missing.length; i++) wrong.push({ got: '', want: missing[i] });
  } else {
    extra.forEach((w) => wrong.push({ got: w, want: '' }));
    missing.forEach((w) => wrong.push({ got: '', want: w }));
  }
  const bad = wrong.length;
  const total = Math.max(a.length, b.length);
  /* مسافة حرف واحد بتحوّل «الغلط» لـ«قريبة» بدل ما يبقى غلط كامل */
  const oneLetter = wrong.length === 1 && wrong[0].got && wrong[0].want && (typeof lev1 === 'function') && lev1(wrong[0].got, wrong[0].want);
  const ok = bad === 0 || (bad === 1 && total >= 2) || oneLetter;
  return { ok: ok, wrong: wrong, close: bad > 0 && ok, oneLetter: !!oneLetter, same: same.length, total: total };
}
function wjLine(typed, target) {
  const r = wordJudge(typed, target);
  const w = r.wrong[0];
  let line = '';
  if (r.ok && r.close && w) {
    line = w.got && w.want ? ('انت غلطت في الكلمة دي: «' + w.got + '» — الصح «' + w.want + '»')
         : w.got ? ('في كلمة زيادة: «' + w.got + '»') : ('في كلمة ناقصة: «' + w.want + '»');
  } else if (!r.ok && r.wrong.length) {
    const subs = [], extra = [], missing = [];
    r.wrong.forEach((x) => {
      if (x.got && x.want && typeof lev1 === 'function' && lev1(x.got, x.want)) subs.push('«' + x.got + '» ← «' + x.want + '»');
      else { if (x.got) extra.push('«' + x.got + '»'); if (x.want) missing.push('«' + x.want + '»'); }
    });
    const parts = [];
    if (subs.length) parts.push(subs.slice(0, 3).join(' · '));
    if (extra.length) parts.push('مش من الإجابة: ' + extra.slice(0, 3).join(' · '));
    if (missing.length) parts.push('ناقص: ' + missing.slice(0, 3).join(' · '));
    line = parts.join(' — ');
  }
  return { judge: r, line: line };
}

/* ================= فيديو شرح المهارة ================= */
const VIDEOS = [{"topic":"present_simple","videoId":"rKeQ1wBKGUY","url":"https://www.youtube.com/watch?v=rKeQ1wBKGUY","title":"Present Simple|هتفهم لوحدك |زمن المضارع البسيط في حياتنا اليومية","channel":"Neat Schooling - مينا رشاد","durationSec":651,"lang":"ar-EG (عامية مصرية)","covers":"التكوين (I/you/we/they + verb، he/she/it + s)، النفي بـ don't/doesn't، السؤال بـ do/does، وكلمات دالة زى every day و usually، بأمثلة من الحياة اليومية.","whyBest":"10:51 بس، جوه المدى اللي بيتفرج عليه فعلًا، وبيغطى الموضوع كله مرة واحدة من غير حشو. أشهر بديل (دروس أونلاين) 18 دقيقة، فده أقرب لإنه يخلصه.","alternatives":[{"videoId":"rlbFDiuwlF0","url":"https://www.youtube.com/watch?v=rlbFDiuwlF0","title":"1- شرح زمن المضارع البسيط Present Simple","channel":"دروس أونلاين","durationSec":1092,"why":"الأشهر على يوتيوب (17 مليون مشاهدة) وشرحه مرتب، بس 18 دقيقة — خليه لو حب يتعمق بعد الأول."}],"ar":1},{"topic":"past_simple","videoId":"5TjpEcrNbCc","url":"https://www.youtube.com/watch?v=5TjpEcrNbCc","title":"2- شرح زمن الماضي البسيط Past Simple Tense","channel":"دروس أونلاين","durationSec":581,"lang":"ar-EG (عامية مصرية)","covers":"التكوين بـ V2، الفرق بين المنتظم والشاذ، النفي والسؤال بـ did، واستخدامه مع تواريخ وأحداث خلصت.","whyBest":"9:41 — أطول شوية من نص المدى المثالي بس أشهر شرح مصري للماضي البسيط (11 مليون مشاهدة) وبيغطيه كامل بالعامية، ومفيش نسخة أقصر بنفس الوضوح.","alternatives":[{"videoId":"irmXvww2vR4","url":"https://www.youtube.com/watch?v=irmXvww2vR4","title":"زمن الماضي البسيط | أبسط شرح ممكن تشوفه في حياتك","channel":"Neat Schooling - مينا رشاد","durationSec":504,"why":"أقصر (8:24) وأحدث، مناسب كمراجعة سريعة بعد الأول."}],"ar":1},{"topic":"present_continuous","videoId":"ssp4xahm824","url":"https://www.youtube.com/watch?v=ssp4xahm824","title":"المضارع المستمر في اللغة الانجليزية : أفضل شرح على النت","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":443,"lang":"ar-EG (عامية مصرية)","covers":"am/is/are + ing، متى نستخدمه (دلوقتي / خطة قريبة)، الفرق بينه وبين المضارع البسيط، والنفي والسؤال.","whyBest":"7:23 بالظبط جوه المدى، من القناة اللي هو ذكرها بنفسه، وبيركّز على الفرق مع المضارع البسيط وده أهم لبس عند A1.","alternatives":[{"videoId":"ZqQG54yds-Y","url":"https://www.youtube.com/watch?v=ZqQG54yds-Y","title":"4- شرح زمن المضارع المستمر","channel":"دروس أونلاين","durationSec":411,"why":"أقصر دقيقة (6:51) و6.8 مليون مشاهدة، بديل ممتاز لو مش حابب أسلوب إبراهيم عادل."}],"ar":1},{"topic":"articles","videoId":"26qCP6YLfiA","url":"https://www.youtube.com/watch?v=26qCP6YLfiA","title":"a an the شرح ادوات التعريف في اللغة الانجليزية","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":683,"lang":"ar-EG (عامية مصرية)","covers":"a/an قبل الساكن والمتحرك، the للتعريف، وأمتى منستخدمش أداة خالص، بأمثلة من أفلام.","whyBest":"11:23 وبيغطى a/an/the كلهم مرة واحدة؛ الأشهر في الموضوع (7 مليون مشاهدة) ومن القناة اللي ذكرها. النسخة البديلة 10:40 تقريبًا نفس المستوى فالميزة هنا للشرح بالأفلام.","alternatives":[{"videoId":"8rrbrucTJHA","url":"https://www.youtube.com/watch?v=8rrbrucTJHA","title":"شرح ( a , an , the ) في اللغه الانجليزيه","channel":"دروس أونلاين","durationSec":640,"why":"أقصر بحوالي 40 ثانية و4 مليون مشاهدة، ونفس التغطية تقريبًا."}],"ar":1},{"topic":"prepositions","videoId":"Q8gMUILX6xk","url":"https://www.youtube.com/watch?v=Q8gMUILX6xk","title":"شرح حروف الجر in - on - at في اللغه الانجليزيه","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":551,"lang":"ar-EG (عامية مصرية)","covers":"in/on/at للمكان والزمان مع بعض، بالقاعدة اللي بتفرق بينهم (المثلث) وأمثلة كتير.","whyBest":"9:11 وبيغطى المكان والزمان في فيديو واحد. فيديوهات تانية بتفصلهم على جزئين (English Start) فده بيوفر عليه فيديو كامل.","alternatives":[{"videoId":"hZqwXkFzEoI","url":"https://www.youtube.com/watch?v=hZqwXkFzEoI","title":"(29) شرح حروف الجر مع الوقت in-on-at","channel":"English Start","durationSec":647,"why":"تفصيل أدق للزمن بس 10:47 لوحده، وفيه فيديو تاني للمكان 9:53 — الاتنين مع بعض أطول من اللازم كبداية."},{"videoId":"A8Xy1QE1noo","url":"https://www.youtube.com/watch?v=A8Xy1QE1noo","title":"(30) شرح حروف الجر مع المكان in-on-at","channel":"English Start","durationSec":593,"why":"الجزء الخاص بالمكان، لو حب يتدرب على المكان لوحده."}],"ar":1},{"topic":"questions","videoId":"kVO-Ky6ecbU","url":"https://www.youtube.com/watch?v=kVO-Ky6ecbU","title":"تكوين السؤال بأداة استفهام في اللغة الإنجليزية: شرح القواعد من الأفلام","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":713,"lang":"ar-EG (عامية مصرية)","covers":"أدوات الاستفهام (what/where/when/why/who/how) وترتيب السؤال، بأمثلة من أفلام.","whyBest":"11:53 جوه المدى، وبيغطى الأدوات وترتيب السؤال مع بعض. البديل المصري (مراد) 9:33 بس هو حلقة من كورس طويل مش فيديو مستقل.","alternatives":[{"videoId":"816gBTPveDQ","url":"https://www.youtube.com/watch?v=816gBTPveDQ","title":"كورس شامل من الصفر (الأسئلة) المستوى الأول","channel":"تعلم الانجليزية مع مراد","durationSec":573,"why":"أقصر (9:33) وبعامية مصرية، بس جوه سلسلة فمش بيقف لوحده."}],"ar":1},{"topic":"pronouns","videoId":"2pRs3o-EDZs","url":"https://www.youtube.com/watch?v=2pRs3o-EDZs","title":"الضمائر في اللغة الانجليزية كورس تعلم اللغة الانجليزية من الصفر للمبتدئين","channel":"Taleek","durationSec":483,"lang":"ar (فصحى مبسطة)","covers":"ضمائر الفاعل (I/he/she/it/we/they) وضمائر المفعول، وإزاي الضمير بيحل محل الاسم في الجملة.","whyBest":"8:03 وبيغطى النوعين مع بعض بترتيب منطقي من الصفر؛ أقرب حاجة للمدى. البديل المصري 15:28 أطول بالضعف.","alternatives":[{"videoId":"ZQXvyWyKSe8","url":"https://www.youtube.com/watch?v=ZQXvyWyKSe8","title":"(3) شرح ضمائر الفاعل والمفعول","channel":"English Start","durationSec":928,"why":"أعمق (15:28) وبعامية مصرية، لكن أطول من إنه يبدأ بيه."}],"ar":1},{"topic":"countable_uncountable","videoId":"k1rB-4AAUt0","url":"https://www.youtube.com/watch?v=k1rB-4AAUt0","title":"شرح - كورس القواعد #19 Many , Much , a lot of في اللغه الانجليزيه","channel":"Learn English with Sondos AbdelHalim","durationSec":431,"lang":"ar-EG (عامية مصرية)","covers":"الفرق بين الاسم المعدود وغير المعدود، many/much/a few/a little، وإزاي تعرف الاسم من غير قاموس.","whyBest":"13:57 — فوق المدى المثالي بحوالي دقيقتين، بس هو أوضح شرح للموضوع من القناة اللي ذكرها (2.3 مليون مشاهدة) وكل البدائل أطول منه.","alternatives":[{"videoId":"McWWXw3tNts","url":"https://www.youtube.com/watch?v=McWWXw3tNts","title":"افضل درس لمعرفة المعدود وغير المعدود a little - a few - how much","channel":"تعلم الانجليزية مع مراد","durationSec":766,"why":"أقصر بدقيقة (12:46) وبعامية مصرية، بس بيركز على الكميات أكتر من فكرة المعدود نفسه."}],"ar":1},{"topic":"comparatives","videoId":"LGhvfBpRIno","url":"https://www.youtube.com/watch?v=LGhvfBpRIno","title":"Comparative and Superlative - تعلم اللغة الانجليزية - المقارنة والتفضيل","channel":"EGL4Arab","durationSec":374,"lang":"ar (فصحى مبسطة)","covers":"المقارنة بين اتنين (bigger than) والتفضيل (the biggest)، وقواعد إضافة er/est و more/most، والصفات الشاذة.","whyBest":"6:14 — أقصر فيديو جوه المدى وبيغطى المقارنة والتفضيل مع بعض؛ البدائل المصرية المعروفة 16:30 و22:45 و29:24 كلها أطول بكتير.","alternatives":[{"videoId":"2oQg0PKAy2w","url":"https://www.youtube.com/watch?v=2oQg0PKAy2w","title":"صفات المقارنة والتفضيل في اللغة الانجليزية (أبسط شرح)","channel":"(افهم إنجليزي) Mr/Mohammed Adel","durationSec":505,"why":"8:25، بديل قريب لو أسلوب EGL4Arab مش عاجبه."},{"videoId":"Rs-UA2jOry0","url":"https://www.youtube.com/watch?v=Rs-UA2jOry0","title":"صفات المقارنه في اللغه الانجليزيه","channel":"دروس أونلاين","durationSec":990,"why":"الأشهر (3 مليون) بس 16:30 — أطول من إنه يكمله."}],"ar":1},{"topic":"future_will_going_to","videoId":"PRp7qezu02A","url":"https://www.youtube.com/watch?v=PRp7qezu02A","title":"المستقبل البسيط و الفرق بين will going to","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":618,"lang":"ar-EG (عامية مصرية)","covers":"will للتوقع والقرار اللحظي، going to للخطة والقرار المسبق، والتكوين والنفي والسؤال.","whyBest":"10:18 جوه المدى وبيجاوب على السؤال اللي بيلخبط كل مبتدئ (إمتى will وإمتى going to). البديل المصري 10:56 قريب بس الفيديو ده أوضح في الفرق.","alternatives":[{"videoId":"TDh-m2xLyg8","url":"https://www.youtube.com/watch?v=TDh-m2xLyg8","title":"3- شرح زمن المستقبل البسيط","channel":"دروس أونلاين","durationSec":656,"why":"10:56 و5.2 مليون مشاهدة، بديل قوي جدًا لو مش حابب الأول."}],"ar":1},{"topic":"reading","videoId":"a6XG5miaU_w","url":"https://www.youtube.com/watch?v=a6XG5miaU_w","title":"تعلّم قراءة الإنجليزي من الصفر | بعد هالفيديو بتقرأ أول صفحة بنفسك 📖 (الحلقة 1)","channel":"LingoAula","durationSec":805,"lang":"ar (فصحى مبسطة، نبرة خليجية)","covers":"إزاي تحوّل الحروف لأصوات وتقرا كلمة كاملة: أصوات الحروف، الحروف اللي بتتجمع وتطلع صوت واحد (sh/ch/th)، وقراءة كلمات جديدة لوحده.","whyBest":"5:46 وبيحل المشكلة الحقيقية عند A1 بالظبط: عارف الحروف بس مش عارف يقرا كلمة. أقرب وأقصر حاجة لقيتها للمشكلة دي.","alternatives":[{"videoId":"34QcN87yyoU","url":"https://www.youtube.com/watch?v=34QcN87yyoU","title":"كيف تحسن القراءه في الانجليزي","channel":"Fahad Sal","durationSec":302,"why":"5:03 عن عادات القراءة والفهم (مش فك الحروف)، مناسب كخطوة تانية."},{"videoId":"6qpbmTiDN_g","url":"https://www.youtube.com/watch?v=6qpbmTiDN_g","title":"أتحداك إن لم تتقن القراءة و الكتابة في اللغة الإنجليزية","channel":"تعلم الانجليزية مع مراد","durationSec":1695,"why":"الأشمل (28:16، 3.4 مليون) بس طويل جدًا كبداية — يتحفظ لمرحلة لاحقة."}],"ar":1},{"topic":"listening","videoId":"FoxJ1JzYnbs","url":"https://www.youtube.com/watch?v=FoxJ1JzYnbs","title":"كورس شامل لتحسين وتقوية مهارة الاستماع في اللغة الانجليزية من الصفر : الحلقة الأولى","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":666,"lang":"ar-EG (عامية مصرية)","covers":"إزاي تدرّب ودنك من الصفر: الاستماع للمقطع أكتر من مرة، الكتابة ورا اللي بتسمعه، وإزاي تعرف الكلمة اللي فاتتك.","whyBest":"11:06 جوه المدى، و9.4 مليون مشاهدة، ومن القناة اللي ذكرها. باقي النتائج كانت تدريبات استماع جاهزة مش شرح إزاي تدرّب.","alternatives":[{"videoId":"Rmj4MyphBqY","url":"https://www.youtube.com/watch?v=Rmj4MyphBqY","title":"كيف تطور الاستماع بسرعة خرافية؟","channel":"Mohamad l English","durationSec":633,"why":"10:33 بيدّي خطة تدريب مختلفة، بديل لو عايز طريقة تانية."}],"ar":1},{"topic":"speaking","videoId":"kFvFJ5JzOnU","url":"https://www.youtube.com/watch?v=kFvFJ5JzOnU","title":"احفظ معايا أهم ٢٥ جملة في الانجليزي في ١٣ دقيقة","channel":"دليلك للانجليزي","durationSec":763,"lang":"ar-EG (عامية مصرية)","covers":"قاعدة ترتيب الجملة (فاعل + فعل + تكملة) وتدريب عليها، وبعدها جولات تدريب على تكوين جمل صح.","whyBest":"الفيديو 34:55 وده طويل عليه، بس عنده فصول واضحة: القاعدة من 01:27 لـ 12:08 بالظبط = 10:41 جوه المدى. فالجزء اللي يتشغّل جوه المنصة هو 87–728 ثانية.","alternatives":[{"videoId":"Oksxaf-72vU","url":"https://www.youtube.com/watch?v=Oksxaf-72vU","title":"(26) اسهل شرح لتكوين الجملة في اللغة الانجليزية","channel":"English Start","durationSec":1081,"why":"18:02 و1.85 مليون مشاهدة، بيشرح نفس المشكلة (عارف كلمات ومش قادر تكون جملة) بس أطول."},{"videoId":"sJL6O5p4ALE","url":"https://www.youtube.com/watch?v=sJL6O5p4ALE","title":"أسهل طريقة لتكوين جمل باللغة الإنجليزية (بدون تعقيد القواعد)","channel":"Miss Salma","durationSec":855,"why":"14:15، أقصر بديل لكن أقل مشاهدة (51 ألف)."}],"segmentStartSec":87,"segmentEndSec":728,"segmentLabel":"شرح القاعدة (01:27–12:08)","ar":1},{"topic":"pronunciation","videoId":"QnPo6gTOnpU","url":"https://www.youtube.com/watch?v=QnPo6gTOnpU","title":"نطق P و B و V و F و TH | الفرق بين الأصوات المتشابهة | الحلقة 3","channel":"TalklivoEnglish","durationSec":329,"lang":"ar-EG (عامية مصرية)","covers":"الأصوات اللي بيفضحوا المتكلم العربي: p/b (نَفَس ولا لأ)، v/f (اهتزاز ولا لأ)، وث/ذ (مكان اللسان بين السنان) — بالظبط th و p و v اللي طلبهم.","whyBest":"5:29 وبيغطى التلاتة (th + p + v) في فيديو واحد، وبعامية مصرية، وبأمثلة زي pen/ben و very/ferry. مفيش فيديو تاني لقيت فيه التلاتة مع بعض بالمصري.","alternatives":[{"videoId":"lx3AieWfHxI","url":"https://www.youtube.com/watch?v=lx3AieWfHxI","title":"كيفية نطق kh - gh - th | صوتيات الجزء 2","channel":"متعة التعليم","durationSec":816,"why":"13:36 و1.08 مليون مشاهدة، بيغطى th بالتفصيل بالعامية المصرية — أقوى مرجع لو عايز يتعمق في th بس."},{"videoId":"DQozvD3scSs","url":"https://www.youtube.com/watch?v=DQozvD3scSs","title":"الفرق بين b و p النطق الصحيح","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":358,"why":"5:58 من القناة اللي ذكرها، بيغطى p/b بس."}],"ar":1},{"topic":"frequency","videoId":"QGDXB7w5EHA","url":"https://www.youtube.com/watch?v=QGDXB7w5EHA","title":"شرح ظروف التكرار في اللغة الإنجليزية Adverbs of Frequency","channel":"Miss Salma","durationSec":431,"lang":"ar (فصحى مبسطة)","covers":"always / usually / often / sometimes / never، معناها بالعربي، ومكانها في الجملة قبل الفعل العادي وبعد فعل be.","whyBest":"7:11 وبيغطّي الظروف الخمسة اللي في درس المنصة بالأمثلة، ومرتّب من الأكثر تكرار للأقل — أقصر وأوضح حاجة مناسبة لـ A1.","alternatives":[{"videoId":"-x5FK8whRg4","url":"https://www.youtube.com/watch?v=-x5FK8whRg4","title":"ظروف التكرار في اللغة الإنجليزية شرح بالأمثلة Adverbs of Frequency","channel":"English With Samir","durationSec":760,"why":"12:40 وفيه نص إنجليزي في الآخر للتدريب — أطول، خليه بعد الأول."}],"ar":1},{"topic":"modals","videoId":"8Dr6xb2rh5w","url":"https://www.youtube.com/watch?v=8Dr6xb2rh5w","title":"شرح can could shall should ought to في اللغة الانجليزية : افعال المودال","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":773,"lang":"ar-EG (عامية مصرية)","covers":"can = يقدر، should = يفضّل/نصيحة، والفرق بينهم في الاستخدام، وكلهم بياخدوا الفعل الأصلي من غير to.","whyBest":"12:53 بالعامية المصرية وأشهر شرح للموضوع (٢.٧ مليون مشاهدة). الدرس في المنصة فيه must كمان، والفيديو مش بيغطيها — عشان كده حطيت فيديو must قصير في البدائل.","alternatives":[{"videoId":"PrpJaLQ1wtQ","url":"https://www.youtube.com/watch?v=PrpJaLQ1wtQ","title":"الفرق بين must و have to في الانجليزي","channel":"دروس أونلاين","durationSec":320,"why":"5:20 بالعامية المصرية وبيغطّي must اللي ناقصة في الفيديو الأساسي."},{"videoId":"QF28UIrTgWE","url":"https://www.youtube.com/watch?v=QF28UIrTgWE","title":"شرح الفرق بين must و should في اللغة الإنجليزية","channel":"Miss Salma","durationSec":616,"why":"10:16 لو حب يفهم الفرق بين must و should بالتفصيل."}],"ar":1},{"topic":"superlatives","videoId":"_xQPRZkqG5c","url":"https://www.youtube.com/watch?v=_xQPRZkqG5c","title":"شرح مقارنة الصفات : صيغة المقارنة و التفضيل superlative and comparatives","channel":"مملكة الانجليزي","durationSec":757,"lang":"ar (عربي مبسط)","covers":"the + الصفة + est، و the most مع الصفات الطويلة، والصفات الشاذة (good → the best)، وفيه تمارين على الآخر.","whyBest":"12:37 وبيشرح المقارنة والتفضيل مع بعض بترتيب واضح وفيه أسئلة بعد الشرح. أطول شروح التفضيل بالعامية المصرية 20 دقيقة، فده أقرب للمدى.","alternatives":[{"videoId":"LGhvfBpRIno","url":"https://www.youtube.com/watch?v=LGhvfBpRIno","title":"Comparative and Superlative - المقارنة والتفضيل","channel":"EGL4Arab","durationSec":375,"why":"6:15 وبيغطّي التفضيل والمقارنة مع بعض — أقصر حاجة لو مش عايز 12 دقيقة."},{"videoId":"jQi0BvVrCzU","url":"https://www.youtube.com/watch?v=jQi0BvVrCzU","title":"صفات التفضيل في اللغة الانجليزية بسهولة superlative adjectives","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":1231,"why":"20:31 بالعامية المصرية ومن قناة إبراهيم عادل، بس طويل — للمراجعة المتعمقة بعد الأول."}],"ar":1},{"topic":"present_perfect","videoId":"cfYSzcZSw3U","url":"https://www.youtube.com/watch?v=cfYSzcZSw3U","title":"8- شرح زمن المضارع التام في اللغه الانجليزيه Present Perfect","channel":"دروس أونلاين","durationSec":586,"lang":"ar-EG (عامية مصرية)","covers":"have/has + التصريف التالت، إمتى نستخدمه، والفرق بينه وبين الماضي البسيط، ومع ever/never/just/yet.","whyBest":"9:46 بالعامية المصرية وأشهر شرح للمضارع التام (٧.٨ مليون مشاهدة) وبيغطّي الفرق مع الماضي البسيط اللي هو أهم لبس عند A1.","alternatives":[{"videoId":"_eeFz69Z3JE","url":"https://www.youtube.com/watch?v=_eeFz69Z3JE","title":"زمن المضارع التام في اللغة الانجليزية - سوف تتقن هذا الزمن","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":417,"why":"6:57 أقصر بـ3 دقايق ومن إبراهيم عادل، مناسب كمراجعة سريعة."},{"videoId":"i-SyqmUlBGM","url":"https://www.youtube.com/watch?v=i-SyqmUlBGM","title":"مفيش أسهل من كده - درس المضارع التام","channel":"محمد عبد القوي","durationSec":311,"why":"5:11 بالعامية المصرية وبأمثلة بسيطة — أقصر بديل لو الأول طويل عليه."}],"ar":1},{"topic":"adverbs","videoId":"TEr_PtMli0w","url":"https://www.youtube.com/watch?v=TEr_PtMli0w","title":"Adjective and adverb الفرق بين الصفة و الحال","channel":"English اجي تفهم","durationSec":325,"lang":"ar (فصحى مبسطة)","covers":"الصفة بتوصف اسم، والحال (الظرف) بيوصف فعل، وإزاي تعرف كل واحد في الجملة.","whyBest":"5:25 وهو أقصر فيديو واضح للفرق بين الصفة والظرف، وبيشرح الفكرة بالعربي البسيط من غير تعقيد.","alternatives":[{"videoId":"2FJg-cpAXr4","url":"https://www.youtube.com/watch?v=2FJg-cpAXr4","title":"مهم جدا تكون عارف الصفة والحال في اللغة الانجليزية","channel":"U-Nobles","durationSec":372,"why":"6:12 وفيه تدريبات على الآخر بعد الشرح."},{"videoId":"zP_m0L2e7d0","url":"https://www.youtube.com/watch?v=zP_m0L2e7d0","title":"شرح الحال والصفة في اللغة الانجليزية Adverb & Adjective","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":939,"why":"15:39 بالعامية المصرية وتغطية أوسع، بس طويل — بعد الأول."}],"ar":1},{"topic":"vocabulary","videoId":"xTo6LepX5zk","url":"https://www.youtube.com/watch?v=xTo6LepX5zk","title":"تعلم اهم الكلمات والمصطلحات في اللغة الانجليزية  ✅","channel":"ZAmericanEnglish","durationSec":774,"lang":"ar-EG (عامية مصرية)","covers":"إزاي تحفظ الكلمة وتفتكرها بعد فترة: التكرار المتباعد، وربط الكلمة بصورة أو موقف، ومراجعة الكلمات القديمة.","whyBest":"13:19 بالعامية المصرية وأشهر فيديو في الموضوع (١٢.٥ مليون مشاهدة)، وبيشرح نفس الطريقة اللي المنصة شغالة بيها (مراجعة على فترات).","alternatives":[{"videoId":"i-KEpmUlMNU","url":"https://www.youtube.com/watch?v=i-KEpmUlMNU","title":"أسهل طريقه لحفظ واكتساب كلمات جديده في اللغه الانجليزيه","channel":"دروس أونلاين","durationSec":543,"why":"9:03 بالعامية المصرية وأقصر — طريقة تانية للحفظ."}],"ar":1},{"topic":"past_continuous","videoId":"oBzkMfEXj1s","url":"https://www.youtube.com/watch?v=oBzkMfEXj1s","title":"5- شرح زمن الماضي المستمر في اللغه الانجليزيه Past Continuous tense","channel":"دروس أونلاين","durationSec":479,"lang":"ar-EG (عامية مصرية)","covers":"was/were + الفعل + ing، إمتى نستخدمه، والنفي والسؤال، والفرق بينه وبين الماضي البسيط مع when/while.","whyBest":"7:59 بالعامية المصرية وأشهر شرح للماضي المستمر (٦ مليون مشاهدة) — جوه المدى وبسيط.","alternatives":[{"videoId":"GlbaB-gzXrw","url":"https://www.youtube.com/watch?v=GlbaB-gzXrw","title":"الماضي المستمر في اللغه الانجليزيه : أفضل شرح","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":602,"why":"10:02 بالعامية المصرية، بديل لو أسلوب دروس أونلاين مش عاجبه."}],"ar":1},{"topic":"past_perfect","videoId":"8QehpHhgN04","url":"https://www.youtube.com/watch?v=8QehpHhgN04","title":"7- شرح زمن الماضي التام في اللغه الانجليزيه Past Perfect","channel":"دروس أونلاين","durationSec":766,"lang":"ar-EG (عامية مصرية)","covers":"had + التصريف التالت، إنه بيحصل قبل حاجة تانية في الماضي، ومع before / after / by the time.","whyBest":"12:46 بالعامية المصرية وأشهر شرح للماضي التام (٤.٨ مليون مشاهدة)، وبيوضّح الترتيب بين الحدثين بأمثلة.","alternatives":[{"videoId":"ihZL-u768R0","url":"https://www.youtube.com/watch?v=ihZL-u768R0","title":"الماضي التام : شرح زمن الماضي التام في اللغة الانجليزية","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":735,"why":"12:15 وفيه تمارين على الآخر، بديل من قناة إبراهيم عادل."}],"ar":1},{"topic":"conditionals","videoId":"7_-J6-zNYF0","url":"https://www.youtube.com/watch?v=7_-J6-zNYF0","title":"قاعدة if الحاله الأولى - افضل شرح ل قاعدة if الشرطية","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":647,"lang":"ar-EG (عامية مصرية)","covers":"الحالة الأولى (if + مضارع بسيط، والنتيجة will)، وإمتى نحط فاصلة، وأمثلة من الحياة.","whyBest":"10:47 بالعامية المصرية وأوضح شرح للحالة الأولى — وهي اللي محتاجها في A1/A2.","alternatives":[{"videoId":"3yBK_an3aDA","url":"https://www.youtube.com/watch?v=3yBK_an3aDA","title":"تعلم حالات iF في اللغه الانجليزيه بطريقه سهله جدا","channel":"دروس أونلاين","durationSec":1021,"why":"17:01 وبيغطّي التلات حالات بالعامية المصرية — للمراجعة الشاملة بعد الأول."}],"ar":1},{"topic":"passive","videoId":"p7cHi-d_RJo","url":"https://www.youtube.com/watch?v=p7cHi-d_RJo","title":"شرح المبني للمجهول في اللغة الإنجليزية وفهم لغة الأخبار بسهولة | كورس طليق المتوسط","channel":"Taleek","durationSec":662,"lang":"ar-EG (عامية مصرية)","covers":"التكوين be + التصريف التالت، والفاعل لما يكون مش مهم، والمبني للمجهول في المضارع والماضي.","whyBest":"17:01 بس هو أشمل وأشهر شرح للموضوع (٤.١ مليون مشاهدة) بالعامية المصرية؛ مفيش نسخة مصرية أقصر بنفس التغطية.","alternatives":[{"videoId":"Jit7q5W8Has","url":"https://www.youtube.com/watch?v=Jit7q5W8Has","title":"المبني للمجهول في اللغة الانجليزية - شرح قاعدة المبني للمجهول","channel":"ZAmericanEnglish (إبراهيم عادل)","durationSec":863,"why":"14:23 ومن قناة إبراهيم عادل، أقصر شوية."}],"ar":1},{"topic":"reported_speech","videoId":"WQkHHVEcSHU","url":"https://www.youtube.com/watch?v=WQkHHVEcSHU","title":"المباشر والغير مباشر في الانجليزي او reported speech","channel":"دروس أونلاين","durationSec":811,"lang":"ar-EG (عامية مصرية)","covers":"said و told، ورجوع الزمن خطوة للورى (am → was · will → would)، وتغيير الضمائر.","whyBest":"13:31 بالعامية المصرية وأشهر شرح للكلام المنقول (٤.١ مليون مشاهدة) وبيغطّي القاعدة كاملة.","alternatives":[{"videoId":"-GCAKcIo8EM","url":"https://www.youtube.com/watch?v=-GCAKcIo8EM","title":"الكلام المنقول في 4 دقائق فقط (Reported speech)","channel":"الأستاذ عرفات القزعة","durationSec":256,"why":"4:16 مراجعة سريعة جدًا (فصحى) لو مش عايز ١٣ دقيقة."}],"ar":1},{"topic":"relative","videoId":"qOwV9wEfGiE","url":"https://www.youtube.com/watch?v=qOwV9wEfGiE","title":"شرح ضمائر الوصل في اللغه الانجليزيه ( Who , Which , That )","channel":"دروس أونلاين","durationSec":765,"lang":"ar-EG (عامية مصرية)","covers":"who للناس، which للأشياء، that للاتنين، وإمتى ممكن نشيلها.","whyBest":"12:45 بالعامية المصرية وأشهر شرح لضمائر الوصل (٣ ملايين مشاهدة).","alternatives":[{"videoId":"iWcC2wgeVq4","url":"https://www.youtube.com/watch?v=iWcC2wgeVq4","title":"شرح جمل الوصل relative clauses في اللغة الانجليزية - أسهل شرح","channel":"محمد عبد القوي","durationSec":234,"why":"3:54 بالعامية المصرية وأقصر بكتير — مناسب كمراجعة سريعة."}],"ar":1}];

/* فيديو كل وحدة من مكتبة المحتوى (table45): وحدة ٦ فاضية بقصد — من غير زرار */
const UVID = {"1":{"url":"https://www.youtube.com/watch?v=o5ghhSAxopw","title":"How to... greet people formally","channel":"BBC Learning English","durationSec":361,"topic":"unit1"},"2":{"url":"https://www.youtube.com/watch?v=o5ghhSAxopw","title":"How to... greet people formally","channel":"BBC Learning English","durationSec":361,"topic":"unit2"},"3":{"url":"https://www.youtube.com/watch?v=o5ghhSAxopw","title":"How to... greet people formally","channel":"BBC Learning English","durationSec":361,"topic":"unit3"},"4":{"url":"https://www.youtube.com/watch?v=tuIUJeIKSJU","title":"Numbers Practice (1-1000) - Counting Practice | Learn English - Mark Kulek ESL","channel":"Mark Kulek","durationSec":458,"topic":"unit4"},"5":{"url":"https://www.youtube.com/watch?v=lbXN2rpowCk","title":"Shopping and Prices","channel":"English Chit Chat","durationSec":235,"topic":"unit5"},"7":{"url":"https://www.youtube.com/watch?v=4jn2-Jv7DoE","title":"How to tell the time","channel":"British Council | LearnEnglish Kids","durationSec":229,"topic":"unit7"},"8":{"url":"https://www.youtube.com/watch?v=4jn2-Jv7DoE","title":"How to tell the time","channel":"British Council | LearnEnglish Kids","durationSec":229,"topic":"unit8"},"9":{"url":"https://www.youtube.com/watch?v=4jn2-Jv7DoE","title":"How to tell the time","channel":"British Council | LearnEnglish Kids","durationSec":229,"topic":"unit9"},"10":{"url":"https://www.youtube.com/watch?v=W_yFHgHafKM","title":"How to talk about your family tree in English🌳🤗: Real Easy English","channel":"BBC Learning English","durationSec":353,"topic":"unit10"},"11":{"url":"https://www.youtube.com/watch?v=W_yFHgHafKM","title":"How to talk about your family tree in English🌳🤗: Real Easy English","channel":"BBC Learning English","durationSec":353,"topic":"unit11"},"12":{"url":"https://www.youtube.com/watch?v=gyK47DD0ogg","title":"Question Words in English","channel":"Woodward English","durationSec":476,"topic":"unit12"},"13":{"url":"https://www.youtube.com/watch?v=gyK47DD0ogg","title":"Question Words in English","channel":"Woodward English","durationSec":476,"topic":"unit13"},"14":{"url":"https://www.youtube.com/watch?v=OMF_K3Vmrd8","title":"Daily Routines - everyday actions  (simple tense verbs) | Learn English - Mark Kulek  ESL","channel":"Mark Kulek","durationSec":470,"topic":"unit14"},"15":{"url":"https://www.youtube.com/watch?v=OMF_K3Vmrd8","title":"Daily Routines - everyday actions  (simple tense verbs) | Learn English - Mark Kulek  ESL","channel":"Mark Kulek","durationSec":470,"topic":"unit15"},"16":{"url":"https://www.youtube.com/watch?v=OMF_K3Vmrd8","title":"Daily Routines - everyday actions  (simple tense verbs) | Learn English - Mark Kulek  ESL","channel":"Mark Kulek","durationSec":470,"topic":"unit16"},"17":{"url":"https://www.youtube.com/watch?v=m27Cck_LGHc","title":"House vocabulary, Parts of the House, Rooms in the House, House Objects and Furniture","channel":"Easy English","durationSec":599,"topic":"unit17"},"18":{"url":"https://www.youtube.com/watch?v=m27Cck_LGHc","title":"House vocabulary, Parts of the House, Rooms in the House, House Objects and Furniture","channel":"Easy English","durationSec":599,"topic":"unit18"},"19":{"url":"https://www.youtube.com/watch?v=LljAVfew8AY","title":"Food and Drinks Vocabulary","channel":"English For Everyone","durationSec":402,"topic":"unit19"},"20":{"url":"https://www.youtube.com/watch?v=LljAVfew8AY","title":"Food and Drinks Vocabulary","channel":"English For Everyone","durationSec":402,"topic":"unit20"},"21":{"url":"https://www.youtube.com/watch?v=LljAVfew8AY","title":"Food and Drinks Vocabulary","channel":"English For Everyone","durationSec":402,"topic":"unit21"},"22":{"url":"https://www.youtube.com/watch?v=2CvahkZPcJY","title":"Vocabulary for clothing in English","channel":"OnTargetEnglish","durationSec":240,"topic":"unit22"},"23":{"url":"https://www.youtube.com/watch?v=2CvahkZPcJY","title":"Vocabulary for clothing in English","channel":"OnTargetEnglish","durationSec":240,"topic":"unit23"},"24":{"url":"https://www.youtube.com/watch?v=6zpK0X8nbAI","title":"At the Doctor's Office: Health & Medicine Vocabulary","channel":"Ellii (formerly ESL Library)","durationSec":279,"topic":"unit24"},"25":{"url":"https://www.youtube.com/watch?v=6zpK0X8nbAI","title":"At the Doctor's Office: Health & Medicine Vocabulary","channel":"Ellii (formerly ESL Library)","durationSec":279,"topic":"unit25"},"26":{"url":"https://www.youtube.com/watch?v=fjj_qclpNoI","title":"Around Town (set 1) - Super Simple Learning (vocabulary) | Learn English - Mark Kulek ESL","channel":"Mark Kulek","durationSec":196,"topic":"unit26"},"27":{"url":"https://www.youtube.com/watch?v=fjj_qclpNoI","title":"Around Town (set 1) - Super Simple Learning (vocabulary) | Learn English - Mark Kulek ESL","channel":"Mark Kulek","durationSec":196,"topic":"unit27"},"28":{"url":"https://www.youtube.com/watch?v=NGRYhHduX8o","title":"English  - London transport (A1-A2 - with subtitles)","channel":"Loescher Editore video","durationSec":165,"topic":"unit28"},"29":{"url":"https://www.youtube.com/watch?v=NGRYhHduX8o","title":"English  - London transport (A1-A2 - with subtitles)","channel":"Loescher Editore video","durationSec":165,"topic":"unit29"},"30":{"url":"https://www.youtube.com/watch?v=ZVHNoooU72U","title":"Shopping Expressions - Store Language | English For Communication - ESL","channel":"Mark Kulek","durationSec":201,"topic":"unit30"},"31":{"url":"https://www.youtube.com/watch?v=UiVoRIrdx8U","title":"Jobs: 10 Easy English Words 👮🏾‍♀️👩‍🏫👨🏾‍🚒👨🏼‍⚕️💁🏿","channel":"BBC Learning English","durationSec":505,"topic":"unit31"},"32":{"url":"https://www.youtube.com/watch?v=UiVoRIrdx8U","title":"Jobs: 10 Easy English Words 👮🏾‍♀️👩‍🏫👨🏾‍🚒👨🏼‍⚕️💁🏿","channel":"BBC Learning English","durationSec":505,"topic":"unit32"},"33":{"url":"https://www.youtube.com/watch?v=J2p8UmVZ6hs","title":"English at University: 1 - Learn phrases to say to people who are going away","channel":"BBC Learning English","durationSec":232,"topic":"unit33"},"34":{"url":"https://www.youtube.com/watch?v=J2p8UmVZ6hs","title":"English at University: 1 - Learn phrases to say to people who are going away","channel":"BBC Learning English","durationSec":232,"topic":"unit34"},"35":{"url":"https://www.youtube.com/watch?v=J2p8UmVZ6hs","title":"English at University: 1 - Learn phrases to say to people who are going away","channel":"BBC Learning English","durationSec":232,"topic":"unit35"},"36":{"url":"https://www.youtube.com/watch?v=oGEa-b4sn2Q","title":"Talking about games 🎲♟️🃏 Real Easy English","channel":"BBC Learning English","durationSec":338,"topic":"unit36"},"37":{"url":"https://www.youtube.com/watch?v=oGEa-b4sn2Q","title":"Talking about games 🎲♟️🃏 Real Easy English","channel":"BBC Learning English","durationSec":338,"topic":"unit37"},"38":{"url":"https://www.youtube.com/watch?v=V7-ChVK1gYM","title":"Weather: 10 Easy English Words ⛅🌈🌬️⛈️⛄🌞","channel":"BBC Learning English","durationSec":505,"topic":"unit38"},"39":{"url":"https://www.youtube.com/watch?v=b5sccy5PhGY","title":"Nature: 10 Easy English Words 🐦🌻🌲🌹🍂","channel":"BBC Learning English","durationSec":505,"topic":"unit39"},"40":{"url":"https://www.youtube.com/watch?v=HqGLXmM9BZI","title":"The most famous 100 Adjectives For Basic levels and Beginners","channel":"Education Mania","durationSec":369,"topic":"unit40"},"41":{"url":"https://www.youtube.com/watch?v=HqGLXmM9BZI","title":"The most famous 100 Adjectives For Basic levels and Beginners","channel":"Education Mania","durationSec":369,"topic":"unit41"},"42":{"url":"https://www.youtube.com/watch?v=xWa10o_FEW4","title":"Prepositions of movement: Prepositions with Georgie","channel":"BBC Learning English","durationSec":104,"topic":"unit42"},"43":{"url":"https://www.youtube.com/watch?v=xWa10o_FEW4","title":"Prepositions of movement: Prepositions with Georgie","channel":"BBC Learning English","durationSec":104,"topic":"unit43"},"44":{"url":"https://www.youtube.com/watch?v=ftzw9ImVrgE","title":"100+ Essential English Words for Daily Life | Slow English Vocabulary","channel":"Miss Honey 🍯","durationSec":60,"topic":"unit44"},"45":{"url":"https://www.youtube.com/watch?v=ftzw9ImVrgE","title":"100+ Essential English Words for Daily Life | Slow English Vocabulary","channel":"Miss Honey 🍯","durationSec":60,"topic":"unit45"}};
function vTopicFor(k, id) {
  if (id === 'video') {
    if (k === 'word') return 'vocabulary';
    if (k === 'read') return 'reading';
    if (k === 'listen') return 'listening';
    if (k === 'speak') return 'speaking';
    if (k === 'pron') return 'pronunciation';
    return null;
  }
  if (k !== 'grammar') return null;
  const MAP = {
    'present-simple': 'present_simple',
    'past-simple': 'past_simple',
    'present-continuous': 'present_continuous',
    'articles': 'articles',
    'prepositions-time': 'prepositions',
    'questions': 'questions',
    'pronouns': 'pronouns',
    'object-pronouns': 'pronouns',
    'countable': 'countable_uncountable',
    'comparatives': 'comparatives',
    'superlatives': 'superlatives',
    'present-perfect': 'present_perfect',
    'frequency': 'frequency',
    'modals': 'modals',
    'adverbs': 'adverbs',
    'past-continuous': 'past_continuous',
    'past-perfect': 'past_perfect',
    'conditionals': 'conditionals',
    'passive': 'passive',
    'reported-speech': 'reported_speech',
    'relative': 'relative',
    'future-will': 'future_will_going_to',
    'future-going-to': 'future_will_going_to'
  };
  return MAP[String(id || '')] || null;
}
function videoFor(k, id) {
  const t = vTopicFor(k, id);
  if (!t || typeof VIDEOS === 'undefined') return null;
  for (let i = 0; i < VIDEOS.length; i++) if (VIDEOS[i].topic === t) return VIDEOS[i];
  return null;
}
function vmmss(sec) {
  const m = Math.floor((sec || 0) / 60), x = Math.floor((sec || 0) % 60);
  return fmt(m) + ':' + (x < 10 ? '٠' + fmt(x) : fmt(x));
}
/* ================= إعدادات مصدر الفيديو ================= */
/* Bunny Stream: مفيش مفتاح في الواجهة — التشغيل محكوم بالدومين من لوحة Bunny. */
/* عشان تشغّله: املا libraryId و hostname (البول زون) من لوحة Bunny. */
const BUNNY = { libraryId: '', hostname: '' };
function bunnyReady() { return !!(BUNNY.libraryId && BUNNY.hostname); }
function ytIdFrom(url) {
  const u = String(url || '').trim();
  let m = u.match(/(?:youtu\.be\/|v=)([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  m = u.match(/youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}
function bunnyIdFrom(url) {
  const u = String(url || '').trim();
  let m = u.match(/b-cdn\.net\/([A-Za-z0-9-]{8,})\//);
  if (m) return m[1];
  m = u.match(/iframe\.mediadelivery\.net\/embed\/[^/]+\/([A-Za-z0-9-]{8,})/);
  return m ? m[1] : '';
}
/* فيديوهاته هو (تضاف من لوحة التحكم) — بنفس ترتيب الأولوية على الفيديو الافتراضي */
function customVideo(k, id) {
  const list = (S && S.vids) ? S.vids : [];
  const key = k + ':' + id;
  for (let i = 0; i < list.length; i++) if (list[i] && list[i].key === key) return list[i];
  return null;
}
/* مكتبة فيديو القواعد والنطق (من المحتوى) — القواعد بالمعرّف، النطق بمجموعة الصوت */
const GVID = {"be":{"url":"https://www.youtube.com/watch?v=cE9ypAISRG4","title":"A1 | الدرس 5 | am, is, are | فعل الكينونة am وis وare","channel":"English With Soma","durationSec":149,"ar":1},"there-is-are":{"url":"https://www.youtube.com/watch?v=NK0vnDyH6VE","title":"تعلم there is there are بالتفصيل والامثلة #انجليزي #english","channel":"Ta2sees English","durationSec":461,"ar":1},"demonstratives":{"url":"https://www.youtube.com/watch?v=ih6_uQ-Sv5M","title":"أسماء الإشارة | A1 6 الدرس | This, That, These, Those","channel":"English With Soma","durationSec":355,"ar":1},"possessives":{"url":"https://www.youtube.com/watch?v=1sbrIR3nsd0","title":"الملكية وhave / has | A1 7 الدرس | Have, Has and Possessives","channel":"English With Soma","durationSec":370,"ar":1},"have-got":{"url":"https://www.youtube.com/watch?v=E6jtOkFt5eA","title":"A1 | الدرس 22 | have got | have got","channel":"English With Soma","durationSec":141,"ar":1},"some-any":{"url":"https://www.youtube.com/watch?v=YSmBIWSGWIQ","title":"A1 | الدرس 15 | some and any | some وany","channel":"English With Soma","durationSec":133,"ar":1},"was-were":{"url":"https://www.youtube.com/watch?v=025QlUTLflI","title":"مش I were happy! قول I was happy صح | was و were | A2 درس 1","channel":"English With Soma","durationSec":129,"ar":1},"prepositions-place":{"url":"https://www.youtube.com/watch?v=csbyP0P9neI","title":"in, on, under, in front of , behind , next to , betweenشرح حروف الجر","channel":"دروس أونلاين","durationSec":366,"ar":1},"imperatives":{"url":"https://www.youtube.com/watch?v=J-9sm-jhbG8","title":"شرح استخدام الأمر باللغة الانجليزية            How to use the imperative in English","channel":"شيء عن كل شيء","durationSec":595,"ar":1},"object-pronouns":{"url":"https://www.youtube.com/watch?v=DZVb_WJPEIY","title":"A1 | الدرس 20 | Object Pronouns | ضمائر المفعول","channel":"English With Soma","durationSec":127,"ar":1},"present-simple":{"url":"https://www.youtube.com/watch?v=awiBtnMUb5Q","title":"شرح زمن المضارع البسيط في 6 دقايق | شرح English Present Simple لكل مراحل الثانوية والجامعات","channel":"Fullmark In English - عبدالحميد حامد","durationSec":364,"videoId":"awiBtnMUb5Q","ar":1},"present-continuous":{"url":"https://www.youtube.com/watch?v=ZqQG54yds-Y","title":"4- شرح زمن المضارع المستمر في اللغه الانجليزيه present continuous tense","channel":"دروس أونلاين","durationSec":411,"videoId":"ZqQG54yds-Y","ar":1},"past-simple":{"url":"https://www.youtube.com/watch?v=irmXvww2vR4","title":"زمن الماضي البسيط |past simple | أبسط شرح ممكن تشوفه في حياتك |English grammar","channel":"Neat Schooling - مينا رشاد","durationSec":504,"videoId":"irmXvww2vR4","ar":1},"past-continuous":{"url":"https://www.youtube.com/watch?v=GlbaB-gzXrw","title":"الماضي المستمر في اللغه الانجليزيه : أفضل شرح ع النت  ✅","channel":"ZAmericanEnglish","durationSec":601,"videoId":"GlbaB-gzXrw","ar":1},"present-perfect":{"url":"https://www.youtube.com/watch?v=_eeFz69Z3JE","title":"زمن المضارع التام في اللغة الانجليزية - سوف تتقن هذا الزمن   ✅","channel":"ZAmericanEnglish","durationSec":417,"videoId":"_eeFz69Z3JE","ar":1},"past-perfect":{"url":"https://www.youtube.com/watch?v=vuN0gAQcMNU","title":"الماضي التام بشكل مبسط  Past Perfect","channel":"English اجي تفهم","durationSec":670,"videoId":"vuN0gAQcMNU","ar":1},"future-will":{"url":"https://www.youtube.com/watch?v=TDh-m2xLyg8","title":"3- شرح زمن المستقبل البسيط في اللغه الانجليزيه Future Simple Tense","channel":"دروس أونلاين","durationSec":656,"videoId":"TDh-m2xLyg8","ar":1},"future-going-to":{"url":"https://www.youtube.com/watch?v=h-G0xsYdt78","title":"Future with be going to -شرح لوح -  الاستاذ عرفات القزعة","channel":"الأستاذ عرفات القزعة","durationSec":756,"videoId":"h-G0xsYdt78","ar":1},"comparatives":{"url":"https://www.youtube.com/watch?v=ym-Bwcqcm1k","title":"Comparative من غير لخبطة | شرح المقارنة وإضافة er وmore","channel":"بتاع انجليزى Mr. Mohamed Mostafa","durationSec":633,"videoId":"ym-Bwcqcm1k","ar":1},"superlatives":{"url":"https://www.youtube.com/watch?v=ZWekKIePSi0","title":"صفات التفضيل |  Superlative adjectives","channel":"يلا إنجليزى مع أميرة رشاد Yalla English","durationSec":322,"videoId":"ZWekKIePSi0","ar":1},"modals":{"url":"https://www.youtube.com/watch?v=I19FjnJga_U","title":"Modal verbs قواعد سهلة لاستعمال الأفعال الناقصة","channel":"English اجي تفهم","durationSec":653,"videoId":"I19FjnJga_U","ar":1},"conditionals":{"url":"https://www.youtube.com/watch?v=E-mKHzpn0-Y","title":"شرح قاعدة  if clause type one , First Conditional  ، بأبسط واسرع طريقة","channel":"المعلمة آسيا أبوطوق","durationSec":715,"videoId":"E-mKHzpn0-Y","ar":1},"passive":{"url":"https://www.youtube.com/watch?v=N5F-Q4PvfmQ","title":"المبني للمجهول بدون حفظ! طريقة موحدة لكل الأزمنة - تعلم اللغة الانجليزية","channel":"قاسم إدريس - EnglishToday","durationSec":679,"videoId":"N5F-Q4PvfmQ","ar":1},"reported-speech":{"url":"https://www.youtube.com/watch?v=AgBWzr5JhjE","title":"reported speech in grammar شرح الكلام المنقول و الغير مباشر","channel":"Ammar Adel","durationSec":561,"videoId":"AgBWzr5JhjE","ar":1},"articles":{"url":"https://www.youtube.com/watch?v=8rrbrucTJHA","title":"شرح ( a , an , the ) في اللغه الانجليزيه","channel":"دروس أونلاين","durationSec":640,"videoId":"8rrbrucTJHA","ar":1},"prepositions-time":{"url":"https://www.youtube.com/watch?v=tp9c_e_-YE0","title":"شرح حروف الجر  at-on-in مع الزمن في اللغة الإنجليزية| prepositions of time","channel":"Miss Salma","durationSec":657,"videoId":"tp9c_e_-YE0","ar":1},"countable":{"url":"https://www.youtube.com/watch?v=McWWXw3tNts","title":"افضل درس لمعرفة لمعدود وغير المعدود alittle -a few-how much- ببساطة(درس 76)","channel":"تعلم الانجليزية مع مراد English Language","durationSec":766,"videoId":"McWWXw3tNts","ar":1},"frequency":{"url":"https://www.youtube.com/watch?v=nDtk44rvjlY","title":"ظروف التكرار| Adverbs of Frequency معلومات تسمعها لاول مرة - بشكل رائع وبسيط لا مثيل له","channel":"قناة حاتم محمود English plus with Hatem","durationSec":403,"videoId":"nDtk44rvjlY","ar":1},"relative":{"url":"https://www.youtube.com/watch?v=vQAHdfpJMa4","title":"ضمائر الوصل في اللغة الانجليزية   شرح Relative Pronouns","channel":"Sabry Mohamed","durationSec":457,"videoId":"vQAHdfpJMa4","ar":1},"adverbs":{"url":"https://www.youtube.com/watch?v=9ylugA0MKUo","title":"متى استخدم الصفة والظرف في اللغة الانجليزية | الفرق بين الصفة والظرف في الانجليزية| adverb adjective","channel":"Ali Al Ali","durationSec":679,"videoId":"9ylugA0MKUo","ar":1}};
const PVID = {"th":{"url":"https://www.youtube.com/watch?v=b4Aj3k65HSo","title":"صوت /θ/ — think · three","channel":"BBC Learning English","durationSec":83,"lbl":"تحت الفيديو: «ده صوت /θ/ زي think وthree — اللسان بين السنان. مش زي /s/ ولا /t/.»","titleEn":"👄 Voiceless consonant /θ/ in 'thin’, ‘think’ & 'path’ - English Pronunciation Tips","labelAr":"صوت","labelEn":"/θ/ — think · three"},"dh":{"url":"https://www.youtube.com/watch?v=tu1t3Fn5Lw8","title":"صوت /ð/ — this · brother","channel":"BBC Learning English","durationSec":75,"lbl":"تحت الفيديو: «ده صوت /ð/ زي this وbrother — نفس مكان /θ/ بس الحبال الصوتية بتتهز.»","titleEn":"👄 Voiced consonant /ð/ in 'this', 'other' and 'smooth' - English Pronunciation Tips","labelAr":"صوت","labelEn":"/ð/ — this · brother"},"p":{"url":"https://www.youtube.com/watch?v=AZRREr7DqqM","title":"صوت /p/ — pack · pan","channel":"BBC Learning English","durationSec":140,"lbl":"تحت الفيديو: «ده صوت /p/ — الشفتين يتقفلوا وينفتحوا بنَفَس. في العربي مفيش /p/ فبننطقها b.»","titleEn":"👄 Voiceless consonant /p/ in 'pack’, ‘pan’ & ‘pop' - English Pronunciation Tips","labelAr":"صوت","labelEn":"/p/ — pack · pan"},"v":{"url":"https://www.youtube.com/watch?v=TziFuaigf0A","title":"جميع حالات نطق الحرف  ( V )","channel":"تعلم الانجليزية مع مراد English Language","durationSec":264,"videoId":"TziFuaigf0A","ar":1},"ii":{"url":"https://www.youtube.com/watch?v=RZmGzSb-6OM","title":"الصوت الطويل /iː/ — see · tea","channel":"BBC Learning English","durationSec":129,"lbl":"تحت الفيديو: «ده الصوت الطويل /iː/ زي see وtea — أطول من /ɪ/ في sit.»","titleEn":"👄 Long vowel /iː/ in 'fleece’, ‘sea’ & ‘machine’ - English Pronunciation Tips","labelAr":"الصوت الطويل","labelEn":"/iː/ — see · tea"},"ch":{"url":"https://www.youtube.com/watch?v=06t6jnCp-P8","title":"أصوات ch — chair · school · chef","channel":"BBC Learning English","durationSec":219,"lbl":"تحت الفيديو: «ch بتنطق ٣ طرق: /tʃ/ زي chair، /k/ زي school، /ʃ/ زي chef.»","titleEn":"Why are there 3 ways to pronounce 'ch' in English? Pronunciation lesson 👄","labelAr":"أصوات","labelEn":"ch — chair · school · chef"},"cluster":{"url":"https://www.youtube.com/watch?v=ZxKUWoNfetE","title":"تجمع الحروف الساكنة — street · desk","channel":"ElementalEnglish","durationSec":243,"lbl":"تحت الفيديو: «تجمع حرفين ساكنين ورا بعض زي street وdesk — من غير حركة بينهم.»","titleEn":"Consonant Clusters | English Pronunciation Lesson","labelAr":"تجمع الحروف الساكنة","labelEn":"street · desk"}};

/* فيديو شرح الدرس: بيتختار بموضوع الدرس — مش بأول وحدة فيه */
function videoForLesson(k, id) {
  const c = customVideo(k, id);
  if (c) return { source: c.source, videoId: c.videoId, url: c.url, title: c.title || '', channel: 'فيديو المنصة', durationSec: 0 };
  /* القواعد والنطق: مكتبة المحتوى (معرّف الدرس / مجموعة الصوت) */
  try {
    if (k === 'grammar') { const g = GVID[String(id)]; if (g && g.url) return { source: 'yt', url: g.url, videoId: ytId(g), title: g.title, channel: g.channel, durationSec: g.durationSec || 0, topic: 'grammar', lbl: g.lbl || '', ar: g.ar || 0 }; }
    if (k === 'pron') {
      const pl = (typeof planLesson === 'function') ? planLesson('pron', id) : null;
      const pv = (pl && pl.sound) ? PVID[pl.sound] : null;
      if (pv && pv.url) return { source: 'yt', url: pv.url, videoId: ytId(pv), title: pv.title, titleEn: pv.titleEn || '', labelAr: pv.labelAr || '', labelEn: pv.labelEn || '', channel: pv.channel, durationSec: pv.durationSec || 0, topic: 'pron', lbl: pv.lbl || '', ar: pv.ar || 0 };
    }
  } catch (e) {}
  /* درس مهارة: الفيديو بتاع موضوع الدرس نفسه */
  const lesson = (typeof planLesson === 'function') ? planLesson(k, id) : null;
  if (lesson && lesson.topics) {
    for (let i = 0; i < lesson.topics.length; i++) {
      const tv = TVID[lesson.topics[i]];
      if (tv && tv.url) return { source: 'yt', url: tv.url, videoId: ytId(tv), title: tv.title || '', channel: tv.channel || '', durationSec: tv.durationSec || 0, topic: lesson.topics[i] };
    }
  }
  /* شاشة «شرح بالفيديو» العامة للمهارة (مش درس): فيديو المهارة */
  if (id === 'video') {
    const v = videoFor(k, id);
    if (v) { if (!v.videoId) v.videoId = ytId(v); return v; }
  }
  return null;
}
/* شرح الكلمات: فيديو الوحدة العربي من جدول الوحدات — الدرس كله موضوع واحد فالفيديو بنفس الموضوع */
function vocabVideoForLesson(k, id) {
  const lesson = (typeof planLesson === 'function') ? planLesson(k, id) : null;
  if (!lesson || !lesson.units || !lesson.units.length) return null;
  const us = lesson.units.slice().sort((a, b) => (+a) - (+b));   /* حتمي: أقل وحدة بالرقم، مش ترتيب المصفوفة */
  for (let i = 0; i < us.length; i++) {
    const u = UAR[String(us[i])];
    if (u && u.videoId) {
      return { source: 'yt', videoId: u.videoId, title: u.title || '', channel: u.channel || '', durationSec: u.durationSec || 0, unit: us[i], topic: lesson.topics[0], topics: lesson.topics.slice(), cardLabel: u.cardLabel || '', note: u.note || '' };
    }
  }
  return null;
}
/* شرح القاعدة: من جدول القواعد لكل وحدة (GVT) — سكة مستقلة عن فيديو الكلمات */
function grammarVideoForLesson(k, id) {
  const lesson = (typeof planLesson === 'function') ? planLesson(k, id) : null;
  if (!lesson || !lesson.units) return null;
  const sorted = lesson.units.slice().sort((a, b) => (+a) - (+b));   /* حتمي: أول وحدة بالرقم */
  for (let i = 0; i < sorted.length; i++) {
    const un = String(sorted[i]);
    if (GVT_NONE[un]) continue;                 /* غياب مقصود: فيديو الوحدة بيغطي القواعد */
    const g = GVT[un];
    if (g && g.videoId) {
      return { source: 'yt', videoId: g.videoId, title: g.title || '', channel: g.channel || '', durationSec: g.durationSec || 0, unit: sorted[i], rule: GVT_RULE[un] || '', topic: lesson.topics[0], topics: lesson.topics.slice(), lbl: g.lbl || '', ar: g.ar || 1, from: 'GVT' };
    }
    const r = GVT_REF[un];
    if (r) {
      let e = null;
      try { e = (r.table === 'GVID') ? GVID[r.key] : (VIDEOS.filter((v) => v.topic === r.key)[0] || null); } catch (e2) { e = null; }
      if (e && e.url) {
        return { source: 'yt', videoId: e.videoId || ytId(e), title: e.title || '', channel: e.channel || '', durationSec: e.durationSec || 0, unit: sorted[i], rule: GVT_RULE[un] || '', topic: lesson.topics[0], topics: lesson.topics.slice(), lbl: e.lbl || '', ar: e.ar || 0, from: r.table + ':' + r.key };
      }
    }
  }
  return null;
}
/* كليب إنجليزي للاستماع — مش شرح الدرس: بيتعرض تحت اسم «استماع» بس */
function listenClipForLesson(k, id) {
  try {
    const info = (typeof lessonInfo === 'function') ? lessonInfo(k, id) : null;
    const un = info && info.ref && info.ref.u ? info.ref.u.n : (typeof id === 'number' ? id : null);
    const uv = un ? UVID[String(un)] : null;
    if (uv && uv.url) return { source: 'yt', url: uv.url, videoId: ytId(uv), title: uv.title || '', channel: uv.channel || '', durationSec: uv.durationSec || 0 };
  } catch (e) {}
  return null;
}

/* معرّف يوتيوب من أي شكل رابط — دفاع مركزي لكل المصادر (VIDEOS/UVID/GVID/PVID/إعدادات) */
function ytId(v) {
  if (!v) return '';
  const direct = String(v.videoId || '').trim();
  if (/^[A-Za-z0-9_-]{6,}$/.test(direct)) return direct;
  return ytIdFrom(v.url);
}
function videoPlayer(v) {
  if (!v) return '';
  const isBunny = v.source === 'bunny';
  /* مشغّل أسود ساكت أسوأ من رسالة: لو مفيش معرّف، منبنيش iframe خالص */
  if (!isBunny && !ytId(v)) {
    return `<div class="vfall"><b>الفيديو ده مش متظبط.</b><br>الرابط اللي متسجّل للدرس مالوش معرّف يوتيوب صالح، فمفيش مشغّل يتعرض. باقي الدرس شغال عادي.</div>`;
  }
  if (isBunny && !bunnyReady()) {
    return `<div class="vfall">فيديو المنصة لسه مش متظبط — محتاج Library ID واسم المضيف من حساب Bunny. لحد ساعتها الفيديوهات بتشتغل من يوتيوب.</div>`;
  }
  if (isBunny) {
    const base = 'https://' + BUNNY.hostname + '/' + v.videoId;
    const app = base + '/play_720p.mp4';
    return `<button class="vwrap vposter" data-vplay="bunny" data-vsrc="${app}" data-vkind="video" aria-label="شغّل الفيديو">
      <img src="${base}/thumbnail.jpg" alt="" loading="eager" decoding="async" onerror="this.style.display='none';this.parentNode.classList.add('noimg')">
      <span class="vplay"><i>${ico('play', 24)}</i></span>
    </button>`;
  }
  const seg = (v.segmentStartSec != null) ? '&start=' + v.segmentStartSec + (v.segmentEndSec != null ? '&end=' + v.segmentEndSec : '') : '';
  const vid = ytId(v);
  const src = 'https://www.youtube-nocookie.com/embed/' + vid + '?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3' + seg;
  const poster = 'https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg';
  const app = 'https://youtu.be/' + vid + (v.segmentStartSec != null ? ('?t=' + v.segmentStartSec) : '');
  return `<button class="vwrap vposter" data-vplay="yt" data-vsrc="${src}" data-vkind="iframe" aria-label="شغّل الفيديو">
      <img src="${poster}" alt="" loading="eager" decoding="async" onerror="this.style.display='none';this.parentNode.classList.add('noimg')">
      <span class="vplay"><i>${ico('play', 24)}</i></span>
    </button>
    <p class="kbd" style="margin-top:8px;line-height:1.8"><button class="alink" data-vfail="${escH(app)}" style="font-family:inherit;font-size:11.5px;background:none;border:0;color:var(--muted);text-decoration:underline;padding:0">الفيديو مش شغال؟</button></p>`;
}
function videoPlayInline(btn) {
  if (!btn || btn.dataset.played) return;
  btn.dataset.played = '1';
  const src = btn.getAttribute('data-vsrc') || '';
  const kind = btn.getAttribute('data-vkind') || 'iframe';
  const wrap = document.createElement('div');
  wrap.className = 'vwrap';
  if (kind === 'video') {
    wrap.innerHTML = '<video class="vframe" src="' + src + '" controls playsinline preload="metadata" style="background:#0B0F1A"></video>';
  } else {
    wrap.innerHTML = '<iframe class="vframe" src="' + src + '" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
  }
  btn.parentNode.replaceChild(wrap, btn);
}
function screenSkillExplain(k, id) {
  const m = SKMETA[k];
  const info = (id === 'video') ? { title: 'شرح ' + (m ? m.name : '') + ' بالفيديو', tag: 'فيديو قصير يشرح المهارة من الأول' } : lessonInfo(k, id);
  if (!info) return screenSkillLessons(k);
  /* أربع سكك منفصلة: شرح المهارة (عام) · شرح الكلمات · شرح القاعدة · استماع إنجليزي */
  const skill = (k === 'read' || k === 'listen' || k === 'write' || k === 'speak');
  const v = videoForLesson(k, id);                    /* قواعد/نطق/شاشة المهارة */
  const vv = skill ? vocabVideoForLesson(k, id) : null;
  /* كارت الكلمات بياخد المكان لو الفيديو واحد: القاعدة تظهر بس لو فيديو مختلف */
  const gvRaw = skill ? grammarVideoForLesson(k, id) : null;
  const gv = (gvRaw && vv && gvRaw.videoId === vv.videoId) ? null : gvRaw;
  const lv = skill ? listenClipForLesson(k, id) : null;
  const vcard = (x, kind) => {
    if (!x) return '';
    const LBL = { vocab: 'شرح الكلمات', grammar: 'شرح القاعدة', listen: 'استماع', skill: 'شرح الدرس بالفيديو' };
    /* فيديو عليه نوت = مش شرح: الوسم بيتغير والنوت بيتعرض تحته */
    const labelled = !!(x && x.lbl);
    /* ليبل عربي/لاتيني مفصولين: كل جزء في عنصر معزول اتجاهيًا — مايتقلبش ومايتقصّش */
    if (x.labelAr || x.labelEn) {
      const la = x.labelAr ? `<span dir="rtl" style="unicode-bidi:isolate">${escH(x.labelAr)}</span>` : '';
      const le = x.labelEn ? `<span dir="ltr" style="unicode-bidi:isolate;display:inline-block">${escH(x.labelEn)}</span>` : '';
      var vtHtml = la + (la && le ? ' ' : '') + le;
    }
    let vt = String(x.title || LBL[kind]).replace(/\s+/g, ' ').trim();
    if (/[\u0600-\u06FF]/.test(vt) && /[A-Za-z]/.test(vt)) {
      const chunks = vt.split(/[\u0600-\u06FF]+/).map((y) => y.replace(/^[\s|·,،:;\-–—]+|[\s|·,،:;\-–—]+$/g, '').trim()).filter((y) => /[A-Za-z]/.test(y));
      const uniq = [];
      chunks.forEach((c) => { const cl = c.toLowerCase(); if (uniq.some((u) => u.toLowerCase().indexOf(cl) > -1)) return; for (let i = uniq.length - 1; i >= 0; i--) { if (cl.indexOf(uniq[i].toLowerCase()) > -1) uniq.splice(i, 1); } uniq.push(c); });
      if (uniq.length) vt = uniq.join(' · ');
    }
    const vLat = /[A-Za-z]/.test(vt);
    const chip = kind === 'listen' ? 'إنجليزي' : ((x.topic && TOPIC_AR[x.topic]) ? topicAr(x.topic) : '');
    return `<div class="card" style="padding:14px;margin-top:12px"${x.titleEn ? ` title="${escH(x.titleEn)}"` : ''}>
      <div class="between" style="margin-bottom:6px">
        <span class="kbd" style="font-weight:800;color:var(--ink2)">${(kind === 'pron' || labelled) ? 'مشاهدة' : (x.cardLabel ? x.cardLabel : (kind === 'grammar' && x.rule ? ('شرح القاعدة: ' + x.rule) : LBL[kind]))}</span>
        ${chip ? `<span class="kbd">${bdi(chip)}</span>` : ''}
      </div>
      ${kind === 'listen' ? '<p class="kbd" style="margin:0 0 6px;line-height:1.8">كليب إنجليزي للاستماع على نفس موضوع الدرس — مش شرح الدرس.</p>' : ''}
      <p style="margin:0;font-size:13.5px;font-weight:700;line-height:1.6;text-align:right" dir="rtl">${vtHtml || bidiMix(vt)}</p>
      <p class="kbd" style="margin:6px 0 0" dir="rtl"><bdi>${escH(x.channel || '')}</bdi>${x.durationSec ? ' · ' + vmmss(x.durationSec) : ''}</p>
      <div style="margin-top:12px">${videoPlayer(x)}</div>
      ${labelled ? `<p class="kbd" style="margin:8px 0 0;line-height:1.9;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:9px 11px" dir="rtl">${bdi(String(x.lbl).replace(/^تحت الفيديو:\s*/, ''))}</p>` : ''}
      ${x.note ? `<p class="kbd" style="margin:8px 0 0;line-height:1.9;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:9px 11px" dir="rtl">${bdi(String(x.note))}</p>` : ''}
    </div>`;
  };
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" ${id === 'video' ? `data-go="skill/${k}"` : `data-sklesson="${k}:${id}"`}>${ico('chev', 15)} رجوع</button>
      <span class="kbd">${k === 'pron' ? 'مشاهدة نطق' : 'مشاهدة'}</span>
    </div>
    <p class="h1" style="font-size:20px" dir="rtl">${(function () {
      if (k !== 'pron') return bidiMix(info.title);
      try { const pl = planLesson('pron', id); const pv = pl && pl.sound ? PVID[pl.sound] : null;
        if (pv && (pv.labelAr || pv.labelEn)) return (pv.labelAr ? `<span dir="rtl" style="unicode-bidi:isolate">${escH(pv.labelAr)}</span> ` : '') + (pv.labelEn ? `<span dir="ltr" style="unicode-bidi:isolate">${escH(pv.labelEn)}</span>` : '');
      } catch (e) {}
      return bidiMix(info.title);
    })()}</p>
    <div class="kbd" style="margin-top:4px" dir="rtl">${bdi(info.tag)}</div>
    ${vcard(v, 'skill')}${vcard(vv, 'vocab')}${vcard(gv, 'grammar')}${vcard(lv, 'listen')}
    ${(v || vv || gv || lv) ? '' : `<div class="vfall">مفيش فيديو شرح لموضوع الدرس ده لسه — ابدأ التدريب على طول.</div>`}
    <div class="card" style="padding:14px;margin-top:12px">
      <b style="font-size:13px">بعد ${vv ? 'شرح الكلمات' : (v ? 'الفيديو' : (gv ? 'شرح القاعدة' : (lv ? 'الاستماع' : 'الشرح')))}</b>
      <p class="kbd" style="margin-top:5px;line-height:1.8">${bdi((v && v.lbl) ? 'شوف الكليب للآخر، وبعدها ابدأ التدريب.' : ((v || vv || gv) ? 'شوف الفيديو للآخر، وبعدها ابدأ التدريب على المهارة نفسها.' : 'ابدأ التدريب على المهارة نفسها.'))}</p>
    </div>
    <button class="btn primary full" style="margin-top:14px;padding:17px" ${id === 'video' ? `data-go="skill/${k}"` : `data-testme="${k}:${id}"`}>${ico('bolt', 17)} ابدأ التدريب</button>
  </div>`;
}

function writtenOf(k, info) {
  try {
    if (k === 'grammar' && info.ref && info.ref.explain) return info.ref.explain.join(' ');
    if (k === 'word' && info.ref && info.ref.ws) return info.ref.ws.slice(0, 4).map((w) => w.en + ' = ' + w.ar).join(' · ');
    const sec = info.ref && info.ref.sec;
    if (sec && sec.text) return String(sec.text).slice(0, 300);
    if (sec && sec.title) return sec.title;
  } catch (e) {}
  return '';
}
function explainBody(k, info) {
  if (k === 'grammar') {
    const L = info.ref;
    return `<div class="card" style="padding:16px;margin-top:12px">
      ${L.explain.map((line) => arEnBlock(line).replace('margin-top:10px', 'margin-top:' + (line === L.explain[0] ? '0' : '10px'))).join('')}
      ${L.table ? `<div style="margin-top:12px">${L.table}</div>` : ''}
    </div>`;
  }
  if (k === 'word') {
    const ws = info.ref.ws;
    return `<div class="card" style="padding:8px;margin-top:12px">
      ${ws.map((w) => `<div class="wline">
        <div style="min-width:0">
          <div class="en" style="font-size:16px;font-weight:800">${w.en}</div>
          <div style="font-size:12.5px;font-weight:700;color:var(--ink2);margin-top:2px">${w.ar}</div>
          ${(PRON_VISIBLE && w.pr) ? `<div style="font-size:11px;color:var(--muted);margin-top:3px">${w.pr}</div>` : ''}
        </div>
        <button class="spk" data-say="${sayOf(w)}" style="width:34px;height:34px">${ico('vol', 16)}</button>
      </div>`).join('')}
    </div>`;
  }
  const sec = info.ref.sec;
  if (k === 'read') {
    return `<div class="card" style="padding:16px;margin-top:12px">
      <b style="font-size:13px">${sec.title || 'النص'}</b>
      <p class="ptext" style="margin-top:10px;line-height:2.1">${sec.text}</p>
      ${sec.gloss && sec.gloss.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:12px">${sec.gloss.map(([en, ar]) => `<span class="chip" style="font-size:11.5px"><b class="en">${en}</b> · ${ar}</span>`).join('')}</div>` : ''}
    </div>`;
  }
  if (k === 'listen') {
    return `<div class="card" style="padding:16px;margin-top:12px">
      <b style="font-size:13px">الجمل اللي هتسمعها</b>
      ${sec.items.map((it) => `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line2)">
        <div class="row" style="gap:9px;align-items:center;justify-content:space-between">
          <span class="en" dir="ltr" style="font-size:14.5px;font-weight:800;display:inline-block">${it.say}</span>
          <button class="spk" data-say="${it.say}" style="width:32px;height:32px">${ico('vol', 15)}</button>
        </div>
        <div class="kbd" style="margin-top:6px">${bdi(it.why || '')}</div>
      </div>`).join('')}
    </div>`;
  }
  if (k === 'write') {
    return `<div class="card" style="padding:16px;margin-top:12px">
      <b style="font-size:13px">نماذج الجمل</b>
      ${sec.items.map((it) => `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line2)">
        <div style="font-size:12.5px;font-weight:700;color:var(--ink2)">${it.ar}</div>
        <div class="en" style="font-size:14.5px;font-weight:800;margin-top:5px">${it.a}</div>
      </div>`).join('')}
    </div>`;
  }
  if (k === 'pron') {
    return `<div class="card" style="padding:16px;margin-top:12px">
      <b style="font-size:13px">الفرق في النطق</b>
      ${sec.items.map((it) => `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line2)">
        <div class="row" style="gap:7px;flex-wrap:wrap">${it.opts.map((o) => `<button class="chip en" data-say="${o}" style="font-size:12px">${o} ${ico('vol', 12)}</button>`).join('')}</div>
        <div class="kbd" style="margin-top:7px;line-height:1.85">${it.tip}</div>
      </div>`).join('')}
    </div>`;
  }
  if (k === 'speak') {
    return `<div class="card" style="padding:16px;margin-top:12px">
      <b style="font-size:13px">المواقف والجمل النموذجية</b>
      ${sec.items.map((it) => `<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line2)">
        <div style="font-size:12.5px;font-weight:700;color:var(--ink2)">${it.q}</div>
        <div class="row" style="gap:9px;align-items:center;justify-content:space-between;margin-top:6px">
          <span class="en" style="font-size:14.5px;font-weight:800">${it.model}</span>
          <button class="spk" data-say="${it.model}" style="width:32px;height:32px">${ico('vol', 15)}</button>
        </div>
        <div class="kbd" dir="rtl" style="margin-top:6px">${bdi(it.ar || '')}${it.tip ? ' · ' + bdi(it.tip) : ''}</div>
      </div>`).join('')}
    </div>`;
  }
  return '';
}

/* ---------- اختبرني ---------- */
function startSkillTest(k, id) {
  if (k === 'grammar') return startLesson(id);
  const pl = planLesson(k, id);
  if (pl) {
    let pool = pl.sound ? pronSoundItems(pl.sound) : drillPoolFor(k, pl.units.map((n) => (UNITS_N[n] || {}).id).filter(Boolean));
    if (pool.length < 3) pool = drillPool(k);
    if (!pool.length) { toast('الدرس ده لسه بيتضاف'); return; }
    const steps = shuffleIn(pool).slice(0, Math.min(10, Math.max(4, pool.length)));
    RUN = { kind: 'drill', sk: k, u: pl.units.length ? UNITS_N[pl.units[0]] : null, steps: steps, i: 0, ok: 0, picked: null, built: [], done: false };
    go('drill', { k: k });
    return;
  }
  startUnitDrill(k, +id);
}
/* ================= شرح الدروس (دليل الدرس) =================
   مبني على نمط المنصات العالمية:
   هدف الدرس ← سؤال تشخيصي ← أجزاء صغيرة كل واحد بفكرة وأمثلة بسبب الاستخدام
   ← جدول تصريف/إملاء ← micro-check بعد كل جزء ← الأخطاء الشائعة ← المقارنة
   ← ملاحظة نطق/كتابة ← اختبرني
*/

const GUIDE = {
  'present-simple': {
    goal: 'في آخر الدرس ده هتقدر تحكي عن يومك وروتينك وحقائق ثابتة بجمل صح، وتسأل حد عن روتينه، وتنفي الجملة صح.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.', qen: 'She ___ in a bank.',
      opts: ['work', 'works'],
      a: 1,
      why: 'مع she الفعل بياخد s، فالصح works. لو اخترت غلط مش مشكلة، ده اللي الدرس ده هيثبته.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: [
          'لما الكلام عن حاجة بتتكرر: عادة، روتين، حاجة بتحصل كل يوم أو كل أسبوع.',
          'وكمان للحقائق الثابتة اللي مش بتتغير، زي حقائق علمية أو معلومات دائمة عن حد.',
        ],
        ex: [
          { en: 'I drink coffee every morning.', ar: 'أنا بشرب قهوة كل صباح.', why: 'عادة متكررة' },
          { en: 'My father works in a hospital.', ar: 'أبويا بيشتغل في مستشفى.', why: 'معلومة دائمة عن شخص' },
          { en: 'Water boils at 100 degrees.', ar: 'الماء بيغلي عند ١٠٠ درجة.', why: 'حقيقة علمية' },
        ],
        check: {
          q: 'جملة عن عادة بتحصل كل يوم. تختار إيه؟', qen: 'She ___ to school by bus.',
          opts: ['goes', 'is going'],
          a: 0,
          why: 'العادة المتكررة بنقولها بالمضارع البسيط، مش المستمر.',
        },
      },
      {
        h: 'الشكل: الفعل بياخد s مع he / she / it',
        body: [
          'كل الفاعلين بياخدوا الفعل زي ما هو، ما عدا he و she و it، دول بس اللي بيزودوا s.',
          'يعني الـ s مش بتتزود مع I ولا you ولا we ولا they.',
        ],
        table: {
          head: ['الفاعل', 'الفعل', 'مثال'],
          rows: [
            ['I / you / we / they', 'زي ما هو', 'They play football.'],
            ['he / she / it', '+ s', 'She plays football.'],
          ],
        },
        ex: [
          { en: 'I work in Cairo.', ar: 'أنا بشتغل في القاهرة.' },
          { en: 'He works in Cairo.', ar: 'هو بيشتغل في القاهرة.', why: 'he خدت s' },
        ],
        check: {
          q: 'اختار شكل الفعل الصح.', qen: 'My sister ___ English very well.',
          opts: ['speak', 'speaks'],
          a: 1,
          why: 'my sister = she، فلازم s.',
        },
      },
      {
        h: 'الإملاء: إزاي نزود الـ s صح',
        body: [
          'القاعدة دي بتوقع الناس في الكتابة أكتر من الكلام، فخد بالك منها مرة واحدة وخلاص.',
        ],
        table: {
          head: ['نهاية الفعل', 'إيه بيحصل', 'أمثلة'],
          rows: [
            ['أغلب الأفعال', '+ s', 'work → works · play → plays'],
            ['s / sh / ch / x / o', '+ es', 'miss → misses · watch → watches · go → goes'],
            ['حرف ساكن + y', 'الـ y تتحول i + es', 'study → studies · carry → carries'],
            ['حرف متحرك + y', '+ s بس', 'play → plays · buy → buys'],
          ],
        },
        ex: [
          { en: 'She studies at night.', ar: 'هي بتدرس بالليل.', why: 'study نهايتها ساكن + y' },
          { en: 'He goes to the gym.', ar: 'هو بيروح الجيم.', why: 'go نهايتها o، فبنزود es' },
        ],
        check: {
          q: 'الفعل هو finish. اختار الشكل الصح.', qen: 'He ___ his homework after dinner.',
          opts: ['finishs', 'finishes'],
          a: 1,
          why: 'finish نهايتها sh، فبنزود es.',
        },
      },
      {
        h: 'النفي: don\'t و doesn\'t',
        body: [
          'مع I و you و we و they بنقول don\'t + الفعل الأصلي.',
          'مع he و she و it بنقول doesn\'t + الفعل الأصلي، والـ s بتتشال من الفعل لأنها اتحركت جوّه doesn\'t.',
        ],
        ex: [
          { en: "I don't eat meat.", ar: 'أنا مش باكل لحمة.' },
          { en: "She doesn't eat meat.", ar: 'هي مش بتاكل لحمة.', why: 'الـ s دخلت في doesn\'t، فالفعل رجع أصلي' },
        ],
        check: {
          q: 'اختار النفي الصح.', qen: 'He ___ like fish.',
          opts: ["don't", "doesn't"],
          a: 1,
          why: 'مع he بنستخدم doesn\'t.',
        },
      },
      {
        h: 'السؤال: Do و Does',
        body: [
          'السؤال بيبدأ بـ Do أو Does، وبعده الفاعل، وبعده الفعل الأصلي.',
          'بعد does الفعل بيرجع لأصله، مش بياخد s.',
        ],
        ex: [
          { en: 'Do you work here?', ar: 'أنت بتشتغل هنا؟' },
          { en: 'Does she work here?', ar: 'هي بتشتغل هنا؟', why: 'does بدأت السؤال، فالفعل رجع work' },
        ],
        check: {
          q: 'اختار بداية السؤال الصح.', qen: '___ your brother play football?',
          opts: ['Do', 'Does'],
          a: 1,
          why: 'your brother = he، فبنبدأ بـ Does.',
        },
      },
    ],
    errors: [
      { bad: 'She work in a bank.', good: 'She works in a bank.', why: 'he / she / it لازم ياخدوا s.' },
      { bad: "He doesn't works.", good: "He doesn't work.", why: 'الـ s بتدخل في doesn\'t، والفعل بيرجع أصلي.' },
      { bad: 'Does she works here?', good: 'Does she work here?', why: 'بعد does الفعل أصلي دايمًا.' },
      { bad: 'I am work every day.', good: 'I work every day.', why: 'الفعل العادي مش بياخد am / is / are.' },
    ],
    contrast: {
      title: 'المضارع البسيط ولا المستمر؟',
      text: 'البسيط للعادة والحقيقة الثابتة، والمستمر للحاجة اللي بتحصل دلوقتي أو حاجة مؤقتة.',
      ex: [
        { en: 'I work in a bank.', ar: 'بشتغل في بنك، دي شغلتي بشكل ثابت.' },
        { en: "I'm working from home this week.", ar: 'بشتغل من البيت الأسبوع ده بس، مؤقت.' },
      ],
    },
    note: 'في النطق، الـ s الأخيرة بتتنطق /s/ زي works، أو /z/ زي plays، أو /ɪz/ زي watches. مش محتاج تحفظها دلوقتي، بس اسمع الأمثلة كتير وهتلاحظها لوحدك.',
  },

  'present-continuous': {
    goal: 'في آخر الدرس ده هتقدر توصف اللي بيحصل دلوقتي، وتفرّق بينه وبين روتينك اليومي.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.', qen: 'Look! The baby ___.',
      opts: ['sleeps', 'is sleeping'],
      a: 1,
      why: 'كلمة Look معناها دلوقتي، فالمستمر هو الصح.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: [
          'لحاجة بتحصل في اللحظة اللي بتتكلم فيها.',
          'وكمان لحاجة مؤقتة بتحصل الفترة دي مش بشكل دائم.',
        ],
        ex: [
          { en: 'I am studying now.', ar: 'أنا بدرس دلوقتي.', why: 'دلوقتي' },
          { en: 'She is living in Cairo this year.', ar: 'هي عايشة في القاهرة السنة دي.', why: 'مؤقت' },
        ],
        check: {
          q: 'جملة عن حاجة بتحصل في اللحظة دي.', qen: 'Listen! Someone ___ at the door.',
          opts: ['knocks', 'is knocking'],
          a: 1,
          why: 'Listen معناها دلوقتي، فبنستخدم المستمر.',
        },
      },
      {
        h: 'الشكل: am / is / are + الفعل + ing',
        body: ['اختار be الصح حسب الفاعل، وبعدها الفعل + ing.'],
        table: {
          head: ['الفاعل', 'be', 'مثال'],
          rows: [
            ['I', 'am', 'I am working.'],
            ['he / she / it', 'is', 'She is working.'],
            ['you / we / they', 'are', 'They are working.'],
          ],
        },
        ex: [
          { en: 'He is playing now.', ar: 'هو بيلعب دلوقتي.' },
          { en: 'We are watching a film.', ar: 'إحنا بنتفرج على فيلم.' },
        ],
        check: {
          q: 'اختار be الصح.', qen: 'They ___ waiting outside.',
          opts: ['is', 'are'],
          a: 1,
          why: 'they بياخدوا are.',
        },
      },
      {
        h: 'إملاء الـ ing',
        body: ['قواعد بسيطة بتفرق في الكتابة.'],
        table: {
          head: ['نهاية الفعل', 'إيه بيحصل', 'أمثلة'],
          rows: [
            ['أغلب الأفعال', '+ ing', 'work → working · play → playing'],
            ['فعل ينتهي بـ e', 'بنشيل الـ e', 'write → writing · make → making'],
            ['ساكن + متحرك + ساكن', 'بنضاعف الحرف الأخير', 'run → running · sit → sitting'],
          ],
        },
        ex: [
          { en: 'She is writing an email.', ar: 'هي بتكتب إيميل.', why: 'write شيلنا الـ e' },
          { en: 'He is running fast.', ar: 'هو بيجري بسرعة.', why: 'run ضاعفنا الـ n' },
        ],
        check: {
          q: 'الفعل هو take. اختار الشكل الصح.', qen: 'He is ___ a shower.',
          opts: ['takeing', 'taking'],
          a: 1,
          why: 'take نهايتها e، فبنشيلها ونزود ing.',
        },
      },
      {
        h: 'النفي والسؤال',
        body: [
          'النفي: بنحط not بعد be. I am not working.',
          'السؤال: بنقدّم be قبل الفاعل. Are you working?',
        ],
        ex: [
          { en: "She isn't working today.", ar: 'هي مش بتشتغل النهاردة.' },
          { en: 'Are they coming?', ar: 'هما جايين؟' },
        ],
        check: {
          q: 'اختار بداية السؤال الصح.', qen: '___ you listening to me?',
          opts: ['Do', 'Are'],
          a: 1,
          why: 'المستمر بيسأل بـ be، فبنقول Are you listening.',
        },
      },
    ],
    errors: [
      { bad: 'She is work now.', good: 'She is working now.', why: 'بعد be لازم الفعل + ing.' },
      { bad: 'I working now.', good: 'I am working now.', why: 'نسيت be، والفعل لوحده مش كفاية.' },
      { bad: 'He is knowing the answer.', good: 'He knows the answer.', why: 'أفعال زي know و like و want مش بتستخدم مع المستمر.' },
      { bad: 'They is playing.', good: 'They are playing.', why: 'they بياخدوا are.' },
    ],
    contrast: {
      title: 'البسيط ولا المستمر؟',
      text: 'البسيط للعادة، والمستمر للحظة أو للفترة المؤقتة.',
      ex: [
        { en: 'I usually walk to work.', ar: 'عادة، بمشي للشغل.' },
        { en: "I'm walking to work today.", ar: 'النهاردة بس، مؤقت.' },
      ],
    },
    note: 'في الكلام السريع، am / is / are بيتقروا مختصرين: I\'m working، she\'s working، they\'re working. اسمعهم كتير وهتستخدمهم طبيعي.',
  },
};


let GSTEP = null;

/* ---------- رسومات توضيحية (SVG داخلي، بدون ملفات خارجية) ---------- */
function svgTime(mode) {
  const W = 320, H = 86, y = 44, x0 = 18, x1 = W - 18;
  const at = (p) => x0 + (x1 - x0) * p;
  const dot = (p, c, r) => `<circle cx="${at(p)}" cy="${y}" r="${r || 6}" fill="${c}"/>`;
  const star = (p) => `<circle cx="${at(p)}" cy="${y}" r="10" fill="none" stroke="var(--violet)" stroke-width="2.5"/>${dot(p, 'var(--violet)', 5)}`;
  let art = '';
  if (mode === 'habit') {
    art = [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((p) => dot(p, 'var(--mint)', 4.5)).join('');
  } else if (mode === 'now') {
    art = star(0.5) + dot(0.2, 'var(--track2)', 4) + dot(0.8, 'var(--track2)', 4);
  } else if (mode === 'past') {
    art = star(0.22) + dot(0.5, 'var(--track2)', 4) + dot(0.8, 'var(--track2)', 4);
  } else if (mode === 'pastbar') {
    art = `<rect x="${at(0.1)}" y="${y - 4}" width="${at(0.4) - at(0.1)}" height="8" rx="4" fill="var(--tint-violet)"/>` + star(0.32) + dot(0.62, 'var(--track2)', 4);
  } else if (mode === 'result') {
    art = star(0.16) + `<path d="M${at(0.2)} ${y} L${at(0.46)} ${y}" stroke="var(--mint)" stroke-width="2" stroke-dasharray="4 4"/><path d="M${at(0.44)} ${y - 5} l7 5 -7 5z" fill="var(--mint)"/>` + dot(0.5, 'var(--mint)', 5.5) + dot(0.82, 'var(--track2)', 4);
  } else if (mode === 'future') {
    art = star(0.82) + dot(0.2, 'var(--track2)', 4) + dot(0.5, 'var(--track2)', 4);
  } else if (mode === 'plan') {
    art = `<path d="M${at(0.5)} ${y - 12} L${at(0.84)} ${y - 12}" stroke="var(--amber)" stroke-width="2" stroke-dasharray="4 4"/>` + star(0.84) + dot(0.5, 'var(--amber)', 5.5);
  }
  const lbl = (p, t) => `<text x="${at(p)}" y="${H - 8}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--muted)" font-family="Tajawal,system-ui,sans-serif">${t}</text>`;
  return `<div class="gviz" dir="ltr"><svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">
    <line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="var(--track2)" stroke-width="2" stroke-linecap="round"/>
    ${art}
    ${lbl(0.08, 'الماضي')}${lbl(0.5, 'دلوقتي')}${lbl(0.92, 'المستقبل')}
  </svg></div>`;
}

function gGuide(id) { return GUIDE[id] || null; }

function gGuideTable(t) {
  if (!t) return '';
  return `<table class="gtab"><thead><tr>${t.head.map((h, i) => `<th class="${i === 0 ? '' : 'ltr'}">${h}</th>`).join('')}</tr></thead><tbody>
    ${t.rows.map((r) => `<tr>${r.map((c) => `<td class="${/[\u0600-\u06FF]/.test(String(c)) ? '' : 'ltr'}">${c}</td>`).join('')}</tr>`).join('')}
  </tbody></table>`;
}

function gGuideCheck(c, i, gate) {
  if (!c) return '';
  return `<div class="gchk" data-mcard="${i}" data-mgate="${gate ? 1 : 0}" data-mwhy="${c.why.replace(/"/g, '&quot;')}">
    <div class="gq">${c.q}</div>
    ${c.qen ? `<div class="gqen">${c.qen}</div>` : ''}
    <div class="gopts">${c.opts.map((o, j) => `<button class="gopt ltr" data-mcheck="${i}:${j}" data-mok="${j === c.a ? 1 : 0}">${o}</button>`).join('')}</div>
    <div class="gres" hidden></div>
  </div>`;
}

function gGuidePart(p, i) {
  return `<div class="gcard gpart">
    <div class="gph"><span class="gnum">${fmt(i + 1)}</span><b>${p.h}</b></div>
    ${p.visual || ''}
    ${(p.body || []).map((l) => `<p class="gp">${l}</p>`).join('')}
    ${gGuideTable(p.table)}
    ${(p.ex || []).map((x) => `<div class="gex">
      <div class="e"><span>${x.en}</span><button class="spk" aria-label="اسمع المثال" data-say="${x.en.replace(/"/g, '&quot;')}" style="width:30px;height:30px">${ico('vol', 14)}</button></div>
      <div class="a">${x.ar}</div>
      ${x.why ? `<span class="w">${bdi(x.why)}</span>` : ''}
    </div>`).join('')}
    ${gGuideCheck(p.check, i, 1)}
  </div>`;
}


/* يقسم السطر لأجزاء عربي/إنجليزي ويلف الإنجليزي في span LTR عشان الترتيب مايتلخبطش */
function mixDir(t) {
  const parts = String(t == null ? '' : t).split(/([A-Za-z][A-Za-z0-9''’\-\s.,!?;:"()/]*)/g);
  return parts.map((x) => (/[A-Za-z]/.test(x) ? `<span dir="ltr" style="unicode-bidi:isolate">${x}</span>` : x)).join('');
}
function gGuidePages(G) {
  const pages = [{ t: 'goal' }, { t: 'diag' }];
  G.parts.forEach((p) => pages.push({ t: 'part', p: p }));
  pages.push({ t: 'end' });
  return pages;
}

function gGuideStepHead(k, id, i, total) {
  return `<div class="gstepbar">
    <button class="backbtn" aria-label="الخطوة السابقة" data-gstep="prev" ${i === 0 ? 'disabled' : ''}>${ico('chev', 15)}</button>
    <div class="gsteps"><i style="width:${Math.round(((i + 1) / total) * 100)}%"></i></div>
    <span class="kbd" style="min-width:56px;text-align:left">${fmt(i + 1)} من ${fmt(total)}</span>
  </div>`;
}

function screenGuideLesson(k, id, info) {
  const G = gGuideFor(k, id);
  if (!GSTEP || GSTEP.k !== k || GSTEP.id !== id) GSTEP = { k: k, id: id, i: 0 };
  const pages = gGuidePages(G);
  const i = Math.max(0, Math.min(GSTEP.i, pages.length - 1));
  const pg = pages[i];
  const last = i === pages.length - 1;
  let body = '';

  if (pg.t === 'goal') {
    body = `<div class="gopen">
        <div class="gopenico">${ico(SKMETA[k] ? SKMETA[k].ic : 'target', 30)}</div>
        <div class="gopenlab">هدف الدرس</div>
        <div class="gopentxt">${mixDir(G.goal)}</div>
        <div class="gopenmeta">${ico('target', 12)} ${mixDir(info.tag || '')}</div>
      </div>`;
  } else if (pg.t === 'diag') {
    body = G.diag ? `<div class="gcard" style="padding:14px">
        <div class="gt" style="color:var(--on-amber)">${ico('bolt', 13)} جرّب الأول</div>
        ${gGuideCheck(G.diag, -1, 0)}
        <p class="kbd" style="margin-top:9px">مش مهم تجاوب صح هنا، ده بس عشان تعرف إنت واقف فين.</p>
      </div>` : '';
  } else if (pg.t === 'part') {
    body = gGuidePart(pg.p, G.parts.indexOf(pg.p));
  } else {
    body = `
      ${G.errors ? `<div class="gcard">
        <div class="gph"><span class="gnum" style="background:var(--tint-rose);color:var(--on-rose)">!</span><b>أخطاء شائعة</b></div>
        <p class="gp">دي الأخطاء اللي المصريين بيعملوها فعلًا في النقطة دي.</p>
        ${G.errors.map((e) => `<div class="gerrow">
          <div class="ebad"><span>✗</span><s class="en">${e.bad}</s></div>
          <div class="egood"><span>✓</span><b class="en">${e.good}</b></div>
          <div class="kbd" style="margin-top:5px">${e.why}</div>
        </div>`).join('')}
      </div>` : ''}
      ${G.contrast ? `<div class="gcard">
        <div class="gph"><span class="gnum" style="background:var(--tint-amber);color:var(--on-amber)">↔</span><b>${G.contrast.title}</b></div>
        <p class="gp">${mixDir(G.contrast.text)}</p>
        ${G.contrast.ex.map((x) => `<div class="gex">
          <div class="e"><span>${x.en}</span><button class="spk" aria-label="اسمع المثال" data-say="${x.en.replace(/"/g, '&quot;')}" style="width:30px;height:30px">${ico('vol', 14)}</button></div>
          <div class="a">${x.ar}</div>
        </div>`).join('')}
      </div>` : ''}
      ${G.note ? `<div class="gcard gnote">
        <div class="gt">${ico('vol', 13)} ملاحظة نطق</div>
        <div class="gp" style="margin-top:6px">${mixDir(G.note)}</div>
      </div>` : ''}
      <div class="gcard" style="text-align:center">
        <b style="font-size:14px">خلصت شرح الدرس</b>
        <p class="gp" style="margin-top:6px">دلوقتي جرّب نفسك. الأسئلة بتتغير كل محاولة.</p>
        <button class="btn primary full" style="margin-top:12px;padding:16px" data-testme="${k}:${id}">${ico('bolt', 17)} اختبرني على الدرس ده</button>
      </div>`;
  }

  return `<div class="screen">
    ${pg.t === 'goal' ? '' : gGuideStepHead(k, id, i, pages.length)}
    <div class="between" style="margin-bottom:6px">
      <button class="backbtn" data-sklesson="${k}:${id}">${ico('chev', 15)} الدرس</button>
      <span class="kbd">${pg.t === 'goal' ? '' : pg.t === 'diag' ? 'جرّب الأول' : pg.t === 'end' ? 'الخلاصة' : 'شرح'}</span>
    </div>
    <p class="h1" style="font-size:21px">${bdi(info.title)}</p>
    <div class="kbd" style="margin-top:4px">${bdi(info.tag)}</div>
    <div class="gpage">
      ${body}
    </div>
    ${typeof aiExplainBox === 'function' ? aiExplainBox(k + ':' + id, String(info.title || '') + ' — ' + String(info.tag || ''), typeof writtenOf === 'function' ? writtenOf(k, info) : '') : ''}
    <div class="gnav">
      ${last ? '' : `<button class="btn primary full${pg.t === 'part' && pg.p.check ? ' dim' : ''}" id="gNext" style="padding:16px" data-gstep="next" ${pg.t === 'part' && pg.p.check ? 'disabled' : ''}>${pg.t === 'goal' ? 'يلا نبدأ' : 'التالي'}</button>`}
      ${last ? '' : `<p class="kbd" style="text-align:center;margin-top:8px">الخطوة ${fmt(i + 1)} من ${fmt(pages.length)}</p>`}
    </div>
  </div>`;
}
/* ================= شرح الدروس: دفعة 2 (الماضي والمستقبل والمقارنة) ================= */
Object.assign(GUIDE, {
  'past-simple': {
    goal: 'في آخر الدرس ده هتقدر تحكي حاجة حصلت وخلصت في وقت معروف في الماضي، وتنفيها وتسأل عنها.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'I ___ my uncle yesterday.',
      opts: ['visit', 'visited'],
      a: 1,
      why: 'كلمة yesterday معناها إن الحاجة خلصت، فبنستخدم الماضي.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: ['لحاجة حصلت في وقت معروف وانتهت، زي yesterday أو last week أو in 2019.'],
        ex: [
          { en: 'I visited my uncle yesterday.', ar: 'زرت عمي أمس.', why: 'وقت معروف وانتهى' },
          { en: 'She worked in a bank for two years.', ar: 'اشتغلت في بنك سنتين.', why: 'فترة خلصت' },
        ],
        check: {
          q: 'أنهي جملة عن حاجة حصلت وخلصت؟',
          qen: 'Last year I ___ to Alexandria.',
          opts: ['go', 'went'],
          a: 1,
          why: 'last year ماضي، فالفعل لازم ماضي: went.',
        },
      },
      {
        h: 'الشكل: الأفعال المنتظمة بنزود ed',
        body: ['الفعل المنتظم بياخد ed في آخر، وده بيغطي أغلب الأفعال.'],
        table: {
          head: ['الفعل', 'الماضي', 'ملاحظة'],
          rows: [
            ['work', 'worked', 'بنزود ed'],
            ['live', 'lived', 'بنشيل الـ e الأول'],
            ['study', 'studied', 'y تتحول i'],
            ['stop', 'stopped', 'بنضاعف الحرف الأخير'],
          ],
        },
        ex: [
          { en: 'He worked late last night.', ar: 'اشتغل متأخر أمس بالليل.' },
          { en: 'They studied for the exam.', ar: 'درسوا للامتحان.', why: 'study → studied' },
        ],
        check: {
          q: 'الفعل هو play. الماضي بيبقى إيه؟',
          qen: 'We ___ football yesterday.',
          opts: ['played', 'plaied'],
          a: 0,
          why: 'play نهايتها حرف متحرك + y، فبنزود ed بس.',
        },
      },
      {
        h: 'الأفعال الشاذة ليها شكل تاني',
        body: ['مفيش قاعدة ثابتة، بتتحفظ بالسمع والاستخدام.'],
        ex: [
          { en: 'I went to the market.', ar: 'رحت السوق.', why: 'go → went' },
          { en: 'She ate breakfast early.', ar: 'فطرت بدري.', why: 'eat → ate' },
          { en: 'We saw a good film.', ar: 'شفنا فيلم حلو.', why: 'see → saw' },
        ],
        check: {
          q: 'إيه ماضي الفعل take؟',
          qen: 'He ___ the bus this morning.',
          opts: ['taked', 'took'],
          a: 1,
          why: 'take فعل شاذ، ماضيه took.',
        },
      },
      {
        h: 'النفي والسؤال: did',
        body: [
          'النفي: didn\'t + الفعل الأصلي، والفعل مبياخدش ماضي تاني.',
          'السؤال: Did + الفاعل + الفعل الأصلي.',
        ],
        ex: [
          { en: "I didn't go to work.", ar: 'مرحتش الشغل.', why: 'didn\'t واخدة الماضي، فالفعل رجع أصلي' },
          { en: 'Did you see him?', ar: 'شوفته؟' },
        ],
        check: {
          q: 'اختار النفي الصح.',
          qen: 'She ___ the film.',
          opts: ["didn't watch", "didn't watched"],
          a: 0,
          why: 'بعد didn\'t الفعل أصلي دايمًا.',
        },
      },
    ],
    errors: [
      { bad: 'I didn\'t went.', good: "I didn't go.", why: 'didn\'t بتحمل الماضي، والفعل يرجع أصلي.' },
      { bad: 'Did you saw him?', good: 'Did you see him?', why: 'بعد did الفعل أصلي.' },
      { bad: 'She studyed hard.', good: 'She studied hard.', why: 'study نهايتها ساكن + y، فبنحولها studied.' },
    ],
    contrast: {
      title: 'الماضي البسيط ولا المضارع التام؟',
      text: 'الماضي البسيط لوقت معروف وانتهى. المضارع التام لحاجة حصلت والوقت مش مهم أو لسه لها أثر.',
      ex: [
        { en: 'I saw him yesterday.', ar: 'شوفته أمس، الوقت معروف.' },
        { en: 'I have seen him before.', ar: 'شوفته قبل كده، مش مهم إمتى.' },
      ],
    },
    note: 'نطق ed بيفرق: بعد الأصوات القوية بتتنطق /t/ زي worked، وبعد الأصوات الرخيمة /d/ زي played، وبعد t أو d بتبقى /ɪd/ زي wanted.',
  },

  'past-continuous': {
    goal: 'في آخر الدرس ده هتقدر توصف حاجة كانت بتحصل في وقت معين في الماضي، وتقول حاجة حصلت وهي بتحصل.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'At 8 last night, I ___ TV.',
      opts: ['watched', 'was watching'],
      a: 1,
      why: 'At 8 last night لحظة معينة، وده شغل الماضي المستمر.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: ['لحاجة كانت شغالة في وقت معين في الماضي، زي الساعة ٨ أمس أو لما حد اتصل بيك.'],
        ex: [
          { en: 'I was reading at 9 pm.', ar: 'كنت بقرا الساعة ٩ بالليل.', why: 'لحظة محددة في الماضي' },
          { en: 'They were playing when it rained.', ar: 'كانوا بيلعبوا لما اشتغلت المطرة.', why: 'حاجة كانت شغالة وحاجة قطعتها' },
        ],
        check: {
          q: 'أنهي شكل صح؟',
          qen: 'She ___ dinner when I arrived.',
          opts: ['cooked', 'was cooking'],
          a: 1,
          why: 'الأكل كان شغال لما وصلت، فالمستمر.',
        },
      },
      {
        h: 'الشكل: was / were + الفعل + ing',
        table: {
          head: ['الفاعل', 'be', 'مثال'],
          rows: [
            ['I / he / she / it', 'was', 'I was working.'],
            ['you / we / they', 'were', 'They were working.'],
          ],
        },
        ex: [
          { en: 'He was sleeping at 11.', ar: 'كان نايم الساعة ١١.' },
          { en: 'We were waiting outside.', ar: 'كنا مستنيين برة.' },
        ],
        check: {
          q: 'اختار be الصح.',
          qen: 'They ___ studying all evening.',
          opts: ['was', 'were'],
          a: 1,
          why: 'they بياخدوا were.',
        },
      },
      {
        h: 'النفي والسؤال',
        body: ['النفي: was / were + not. السؤال: was / were قبل الفاعل.'],
        ex: [
          { en: "I wasn't listening.", ar: 'مكنتش بسمع.' },
          { en: 'Were you sleeping?', ar: 'كنت نايم؟' },
        ],
        check: {
          q: 'اختار السؤال الصح.',
          qen: '___ she working yesterday?',
          opts: ['Was', 'Did'],
          a: 0,
          why: 'المستمر بيسأل بـ was / were.',
        },
      },
    ],
    errors: [
      { bad: 'I was work at 8.', good: 'I was working at 8.', why: 'بعد was لازم الفعل + ing.' },
      { bad: 'They was playing.', good: 'They were playing.', why: 'they بياخدوا were.' },
      { bad: 'I was knowing him.', good: 'I knew him.', why: 'أفعال زي know مش بتستخدم مع المستمر.' },
    ],
    contrast: {
      title: 'الماضي البسيط ولا الماضي المستمر؟',
      text: 'المستمر للحاجة اللي كانت شغالة، والبسيط للحاجة اللي قطعتها أو حصلت في وسطها.',
      ex: [
        { en: 'I was cooking when he called.', ar: 'كنت بطخي لما اتصل، الطبخ كان شغال والاتصال قطعه.' },
        { en: 'I cooked, then he called.', ar: 'طبخت وبعدها اتصل.' },
      ],
    },
  },

  'present-perfect': {
    goal: 'في آخر الدرس ده هتقدر تحكي عن خبرة في حياتك أو حاجة حصلت ولسه لها أثر، من غير ما تحدد الوقت.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'I ___ finished my work.',
      opts: ['have', 'has'],
      a: 0,
      why: 'مع I بنستخدم have.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: [
          'لحاجة حصلت ومش مهم إمتى بالظبط، المهم نتيجتها دلوقتي.',
          'وللخبرة في الحياة: حاجة عملتها قبل كده ولا لأ.',
        ],
        ex: [
          { en: 'I have finished my work.', ar: 'خلصت شغلي.', why: 'النتيجة واضحة دلوقتي' },
          { en: 'She has visited Paris twice.', ar: 'زارت باريس مرتين.', why: 'خبرة في الحياة' },
        ],
        check: {
          q: 'أنهي جملة عن خبرة في الحياة؟',
          qen: 'I ___ never eaten sushi.',
          opts: ['have', 'did'],
          a: 0,
          why: 'never مع المضارع التام: have never eaten.',
        },
      },
      {
        h: 'الشكل: have / has + التصريف التالت',
        table: {
          head: ['الفاعل', 'have / has', 'مثال'],
          rows: [
            ['I / you / we / they', 'have', 'I have eaten.'],
            ['he / she / it', 'has', 'She has eaten.'],
          ],
        },
        ex: [
          { en: 'They have arrived.', ar: 'وصلوا.' },
          { en: 'He has gone home.', ar: 'راح البيت.', why: 'he خدت has' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'She ___ finished the report.',
          opts: ['have', 'has'],
          a: 1,
          why: 'she بتاخد has.',
        },
      },
      {
        h: 'الكلمات اللي بتيجي معاه',
        body: ['just = لسه، already = خلاص، yet = لسه في النفي والسؤال، ever / never = في حياتك.'],
        ex: [
          { en: 'I have just arrived.', ar: 'لسه واصل.' },
          { en: "She hasn't called yet.", ar: 'لسه ما اتصلتش.' },
        ],
        check: {
          q: 'اختار الكلمة الصح.',
          qen: 'Have you ___ been to London?',
          opts: ['ever', 'yet'],
          a: 0,
          why: 'السؤال عن خبرة في الحياة بنستخدم ever.',
        },
      },
    ],
    errors: [
      { bad: 'I have saw it.', good: 'I have seen it.', why: 'بعد have بنستخدم التصريف التالت seen.' },
      { bad: 'She have finished.', good: 'She has finished.', why: 'she بتاخد has.' },
      { bad: 'I have finished yesterday.', good: 'I finished yesterday.', why: 'لو ذكرت وقت معروف، استخدم الماضي البسيط.' },
    ],
    contrast: {
      title: 'التام ولا الماضي البسيط؟',
      text: 'لو قلت الوقت (yesterday, last week, in 2020) يبقى ماضي بسيط. لو الوقت مش مهم أو لسه مستمر، يبقى تام.',
      ex: [
        { en: 'I have lived here for five years.', ar: 'عايش هنا من خمس سنين، ولسه.' },
        { en: 'I lived there in 2019.', ar: 'عشت هناك سنة ٢٠١٩، وخلص.' },
      ],
    },
  },

  'past-perfect': {
    goal: 'في آخر الدرس ده هتقدر تحكي عن حاجتين في الماضي وتوضح أنهي واحدة حصلت الأول.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'When I arrived, the film ___.',
      opts: ['started', 'had started'],
      a: 1,
      why: 'الفيلم بدأ قبل ما توصل، فالحاجة الأقدم بنقولها had + التصريف التالت.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: ['لما فيه حاجتين في الماضي، واللي حصلت الأول بنقولها بالماضي التام.'],
        ex: [
          { en: 'I had eaten before he came.', ar: 'كنت أكلت قبل ما يجي.', why: 'الأكل حصل الأول' },
          { en: 'She had left when I called.', ar: 'كانت مشيت لما اتصلت.', why: 'المشي حصل الأول' },
        ],
        check: {
          q: 'أنهي حاجة حصلت الأول؟',
          qen: 'The train had left when we reached the station.',
          opts: ['القطار مشي', 'إحنا وصلنا'],
          a: 0,
          why: 'had left معناها إن المشي حصل قبل الوصول.',
        },
      },
      {
        h: 'الشكل: had + التصريف التالت',
        body: ['had مش بتتغير مع أي فاعل، I had، she had، they had، كلهم زي بعض.'],
        ex: [
          { en: 'They had finished before 6.', ar: 'كانوا خلصوا قبل ٦.' },
          { en: 'He had never seen the sea.', ar: 'مكانش شاف البحر قبل كده.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'She ___ the letter before I asked.',
          opts: ['had written', 'has written'],
          a: 0,
          why: 'الحاجة الأقدم في الماضي بنقولها had + التصريف التالت.',
        },
      },
      {
        h: 'الكلمات اللي بتوضح الترتيب',
        body: ['before = قبل، after = بعد، by the time = لما جاء الوقت، already = خلاص.'],
        ex: [
          { en: 'After he had eaten, he went out.', ar: 'بعد ما أكل، خرج.' },
          { en: 'By the time we arrived, they had left.', ar: 'لما وصلنا كانوا مشيوا.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'By the time she called, I ___.',
          opts: ['had gone out', 'go out'],
          a: 0,
          why: 'By the time + ماضي، الحدث الأقدم had + التصريف التالت.',
        },
      },
    ],
    errors: [
      { bad: 'I had ate before he came.', good: 'I had eaten before he came.', why: 'بعد had التصريف التالت.' },
      { bad: 'She had went home.', good: 'She had gone home.', why: 'go → went → gone، ومع had بنستخدم gone.' },
      { bad: 'When I arrived, he already left.', good: 'When I arrived, he had already left.', why: 'الحاجة الأقدم لازم had.' },
    ],
    note: 'مش لازم تستخدمه لو الترتيب واضح من before و after، بس استخدامه بيخلي الكلام أدق.',
  },

  'future-will': {
    goal: 'في آخر الدرس ده هتقدر تقرر حاجة في اللحظة، وتوعد بوعد، وتتوقع حاجة في المستقبل.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'The phone is ringing. I ___ answer it.',
      opts: ['am answering', 'will answer'],
      a: 1,
      why: 'قرار في اللحظة، فبنستخدم will.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: ['لقرار بتاخده في اللحظة، أو وعد، أو توقع مبني على رأيك.'],
        ex: [
          { en: 'I will help you.', ar: 'هساعدك.', why: 'وعد' },
          { en: 'I think it will rain.', ar: 'أعتقد هتمطر.', why: 'توقع' },
        ],
        check: {
          q: 'أنهي جملة وعد؟',
          qen: 'Don\'t worry, I ___ call you tonight.',
          opts: ['will', 'am'],
          a: 0,
          why: 'الوعد بـ will.',
        },
      },
      {
        h: 'الشكل: will + الفعل الأصلي',
        body: ['will مش بتتغير مع أي فاعل، والفعل بعدها بيفضل أصلي من غير to ومن غير s.'],
        ex: [
          { en: 'She will come tomorrow.', ar: 'هتيجي بكرة.' },
          { en: 'They will finish soon.', ar: 'هيخلصوا قريب.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'He will ___ us later.',
          opts: ['calls', 'call'],
          a: 1,
          why: 'بعد will الفعل أصلي.',
        },
      },
      {
        h: 'النفي: won\'t',
        body: ['will not = won\'t، وبتستخدم في النفي والرفض.'],
        ex: [
          { en: "He won't come.", ar: 'هو مش جاي.' },
          { en: "I won't forget.", ar: 'مش هنسى.' },
        ],
        check: {
          q: 'اختار النفي الصح.',
          qen: 'She ___ be late.',
          opts: ["won't", "don't"],
          a: 0,
          why: 'نفي المستقبل بـ won\'t.',
        },
      },
    ],
    errors: [
      { bad: 'I will to go.', good: 'I will go.', why: 'بعد will مفيش to.' },
      { bad: 'She will comes.', good: 'She will come.', why: 'بعد will الفعل أصلي، مفيش s.' },
      { bad: 'I will call you when I will arrive.', good: 'I will call you when I arrive.', why: 'بعد when بنستخدم المضارع مش will.' },
    ],
    contrast: {
      title: 'will ولا going to؟',
      text: 'will لقرار لحظي أو وعد أو توقع. going to لخطة اتفقت عليها قبل الكلام، أو حاجة واضحة من الدليل.',
      ex: [
        { en: "I'll get the phone.", ar: 'قرار في اللحظة.' },
        { en: "I'm going to study tonight.", ar: 'خطة قررتها قبل كده.' },
      ],
    },
  },

  'future-going-to': {
    goal: 'في آخر الدرس ده هتقدر تحكي عن خطة عملتها قبل الكلام، أو حاجة واضحة إنها هتحصل.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'Look at those clouds! It ___ rain.',
      opts: ['will', 'is going to'],
      a: 1,
      why: 'الدليل واضح قدامنا، فبنستخدم going to.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: ['لخطة أو نية قررتها قبل ما تتكلم، أو لحاجة الدليل بيقول إنها هتحصل.'],
        ex: [
          { en: 'I am going to study tonight.', ar: 'هدرس النهاردة بالليل.', why: 'خطة متفق عليها' },
          { en: "She's going to have a baby.", ar: 'هي هتخلف.', why: 'واضح من الوضع' },
        ],
        check: {
          q: 'أنهي جملة خطة؟',
          qen: 'We ___ travel next week. We booked the tickets.',
          opts: ['are going to', 'will'],
          a: 0,
          why: 'حجز التذاكر معناه خطة موجودة، فـ going to.',
        },
      },
      {
        h: 'الشكل: am / is / are + going to + الفعل',
        table: {
          head: ['الفاعل', 'be', 'مثال'],
          rows: [
            ['I', 'am', "I'm going to start."],
            ['he / she / it', 'is', "She's going to start."],
            ['you / we / they', 'are', "They're going to start."],
          ],
        },
        ex: [
          { en: "I'm going to buy a new phone.", ar: 'هشتري تليفون جديد.' },
          { en: 'They are going to move.', ar: 'هينقلوا.' },
        ],
        check: {
          q: 'اختار be الصح.',
          qen: 'He ___ going to visit us.',
          opts: ['is', 'are'],
          a: 0,
          why: 'he بياخد is.',
        },
      },
      {
        h: 'النفي والسؤال',
        body: ['النفي: be + not + going to. السؤال: be قبل الفاعل.'],
        ex: [
          { en: "I'm not going to buy it.", ar: 'مش هشتريه.' },
          { en: 'Are you going to come?', ar: 'هتيجي؟' },
        ],
        check: {
          q: 'اختار السؤال الصح.',
          qen: '___ she going to travel?',
          opts: ['Is', 'Does'],
          a: 0,
          why: 'going to بيسأل بـ be.',
        },
      },
    ],
    errors: [
      { bad: 'I going to study.', good: "I'm going to study.", why: 'لازم be قبل going to.' },
      { bad: 'She is going to studies.', good: 'She is going to study.', why: 'بعد going to الفعل أصلي.' },
      { bad: 'I am going to home.', good: "I'm going home.", why: 'home مش بتاخد to.' },
    ],
  },

  'comparatives': {
    goal: 'في آخر الدرس ده هتقدر تقارن بين حاجتين أو شخصين وتقول مين أكبر أو أحسن.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'My car is ___ than yours.',
      opts: ['fast', 'faster'],
      a: 1,
      why: 'المقارنة بين حاجتين: صفة + er + than.',
    },
    parts: [
      {
        h: 'الصفة القصيرة: + er + than',
        body: ['الصفة اللي من مقطع واحد بتاخد er وبعدها than.'],
        ex: [
          { en: 'Ali is taller than Omar.', ar: 'علي أطول من عمر.' },
          { en: 'This bag is cheaper.', ar: 'الشنطة دي أرخص.', why: 'cheap → cheaper' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'My phone is ___ than yours.',
          opts: ['newer', 'more new'],
          a: 0,
          why: 'new صفة قصيرة، فبتاخد er.',
        },
      },
      {
        h: 'الصفة الطويلة: more + الصفة',
        body: ['الصفة اللي من مقطعين أو أكتر بتاخد more قبلها، ومبتاخدش er.'],
        ex: [
          { en: 'This book is more interesting.', ar: 'الكتاب ده أكتر تشويقًا.' },
          { en: 'She is more careful than him.', ar: 'هي أكتر حرصًا منه.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'English is ___ than maths for me.',
          opts: ['easier', 'more easy'],
          a: 0,
          why: 'easy صفة قصيرة، بنحول y لـ i ونزود er.',
        },
      },
      {
        h: 'شواذ ومضاعفة',
        body: ['good → better، bad → worse، far → farther. والصفة اللي نهايتها ساكن + متحرك + ساكن بنضاعف الحرف.'],
        table: {
          head: ['الصفة', 'المقارنة'],
          rows: [
            ['good', 'better'],
            ['bad', 'worse'],
            ['big', 'bigger'],
            ['hot', 'hotter'],
          ],
        },
        check: {
          q: 'اختار الصح.',
          qen: 'This restaurant is ___ than the other one.',
          opts: ['better', 'gooder'],
          a: 0,
          why: 'good شاذة، مقارنتها better.',
        },
      },
    ],
    errors: [
      { bad: 'She is more taller.', good: 'She is taller.', why: 'مينفعش er و more مع بعض.' },
      { bad: 'He is taller that me.', good: 'He is taller than me.', why: 'المقارنة بـ than مش that.' },
      { bad: 'This is gooder.', good: 'This is better.', why: 'good شاذة.' },
    ],
  },

  'superlatives': {
    goal: 'في آخر الدرس ده هتقدر تقول إن حاجة هي الأكبر أو الأحسن بين مجموعة.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'She is ___ student in the class.',
      opts: ['the best', 'better'],
      a: 0,
      why: 'التفضيل بين مجموعة بنستخدم the + أفضل شكل.',
    },
    parts: [
      {
        h: 'الصفة القصيرة: the + est',
        body: ['للمقارنة بين أكتر من حاجتين، بنحط the قبل الصفة ونزود est.'],
        ex: [
          { en: 'He is the tallest in the team.', ar: 'هو أطول واحد في الفريق.' },
          { en: 'This is the cheapest shop.', ar: 'ده أرخص محل.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'It is ___ day of the year.',
          opts: ['the hottest', 'hotter'],
          a: 0,
          why: 'التفضيل: the + hottest.',
        },
      },
      {
        h: 'الصفة الطويلة: the most',
        body: ['الصفة الطويلة بتاخد the most قبلها.'],
        ex: [
          { en: 'This is the most interesting book.', ar: 'ده أكتر كتاب مشوّق.' },
          { en: 'She is the most careful driver.', ar: 'هي أكتر سواقة حريصة.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'It is ___ film I have seen.',
          opts: ['the most beautiful', 'the beautifulest'],
          a: 0,
          why: 'beautiful صفة طويلة، فبتاخد the most.',
        },
      },
      {
        h: 'الشواذ',
        body: ['good → the best، bad → the worst، far → the farthest.'],
        ex: [
          { en: 'This is the best day.', ar: 'ده أحسن يوم.' },
          { en: 'That was the worst film.', ar: 'ده كان أسوأ فيلم.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'He is ___ player in the team.',
          opts: ['the best', 'the goodest'],
          a: 0,
          why: 'good شاذة، تفضيلها the best.',
        },
      },
    ],
    errors: [
      { bad: 'She is tallest.', good: 'She is the tallest.', why: 'التفضيل لازم the قبله.' },
      { bad: 'This is the most easiest.', good: 'This is the easiest.', why: 'مينفعش est و most مع بعض.' },
      { bad: 'He is the better in class.', good: 'He is the best in class.', why: 'بين مجموعة بنستخدم best مش better.' },
    ],
    contrast: {
      title: 'المقارنة ولا التفضيل؟',
      text: 'المقارنة بين اتنين: er / more + than. التفضيل بين مجموعة: the + est / the most.',
      ex: [
        { en: 'Ali is taller than Omar.', ar: 'بين اتنين.' },
        { en: 'Ali is the tallest in class.', ar: 'بين الفصل كله.' },
      ],
    },
  },

  'modals': {
    goal: 'في آخر الدرس ده هتقدر تقول إنك تقدر تعمل حاجة، أو إنها لازم، أو تنصح حد.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'You ___ wear a seat belt. It is the law.',
      opts: ['must', 'can'],
      a: 0,
      why: 'لازم قانونًا = must.',
    },
    parts: [
      {
        h: 'can: تقدر',
        body: ['للقدرة أو الطلب المؤدب. النفي can\'t = مش قادر.'],
        ex: [
          { en: 'I can swim.', ar: 'أعرف أعوم.' },
          { en: 'Can you help me?', ar: 'تقدر تساعدني؟' },
        ],
        check: {
          q: 'أنهي جملة قدرة؟',
          qen: 'She ___ speak three languages.',
          opts: ['can', 'must'],
          a: 0,
          why: 'القدرة بـ can.',
        },
      },
      {
        h: 'must: لازم',
        body: ['للقاعدة أو الحاجة الضرورية. النفي mustn\'t = ممنوع، مش لازم.'],
        ex: [
          { en: 'You must wear a seat belt.', ar: 'لازم تلبس حزام الأمان.' },
          { en: "You mustn't smoke here.", ar: 'ممنوع تدخن هنا.' },
        ],
        check: {
          q: 'أنهي واحدة ممنوع؟',
          qen: 'You ___ park here.',
          opts: ["mustn't", "don't have to"],
          a: 0,
          why: 'mustn\'t = ممنوع. don\'t have to = مش لازم، وده مختلف.',
        },
      },
      {
        h: 'should: نصيحة',
        body: ['لما تنصح حد بحاجة الأحسن يعملها.'],
        ex: [
          { en: 'You should rest.', ar: 'الأحسن ترتاح.' },
          { en: 'You shouldn\'t eat late.', ar: 'الأحسن ماتكلش متأخر.' },
        ],
        check: {
          q: 'اختار النصيحة.',
          qen: 'You look tired. You ___ sleep early.',
          opts: ['should', 'can'],
          a: 0,
          why: 'النصيحة بـ should.',
        },
      },
    ],
    errors: [
      { bad: 'I can to swim.', good: 'I can swim.', why: 'بعد الأفعال المساعدة مفيش to.' },
      { bad: 'She musts go.', good: 'She must go.', why: 'must مش بتاخد s.' },
      { bad: 'You should to rest.', good: 'You should rest.', why: 'بعد should الفعل أصلي.' },
    ],
  },

  'conditionals': {
    goal: 'في آخر الدرس ده هتقدر تقول «لو حصل كذا، هيحصل كذا» في الحاضر والماضي.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'If it rains, I ___ at home.',
      opts: ['will stay', 'stayed'],
      a: 0,
      why: 'الشرط الأول: if + مضارع، والنتيجة will + فعل.',
    },
    parts: [
      {
        h: 'النوع الأول: حقيقي وممكن',
        body: ['لو الشرط ممكن يحصل، بنقول if + مضارع بسيط، والنتيجة will + فعل.'],
        ex: [
          { en: 'If it rains, I will stay home.', ar: 'لو مطرت، هقعد في البيت.' },
          { en: 'If you study, you will pass.', ar: 'لو درست، هتنجح.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'If you are late, we ___ without you.',
          opts: ['will start', 'started'],
          a: 0,
          why: 'النتيجة في النوع الأول will + فعل.',
        },
      },
      {
        h: 'النوع التاني: غير حقيقي في الحاضر',
        body: ['لو بتتخيل حاجة مش واقعية دلوقتي، بنقول if + ماضي بسيط، والنتيجة would + فعل.'],
        ex: [
          { en: 'If I had money, I would buy a car.', ar: 'لو معايا فلوس، كنت اشتريت عربية.' },
          { en: 'If I were you, I would apologise.', ar: 'لو مكانك، كنت اعتذرت.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'If I ___ rich, I would travel.',
          opts: ['were', 'am'],
          a: 0,
          why: 'النوع التاني بياخد ماضي بعد if.',
        },
      },
      {
        h: 'النوع التالت: غير حقيقي في الماضي',
        body: ['لو بتتكلم عن حاجة فاتت ومحصلتش، بنقول if + had + التصريف التالت، والنتيجة would have + التصريف التالت.'],
        ex: [
          { en: 'If I had studied, I would have passed.', ar: 'لو كنت درست، كنت نجحت.' },
          { en: 'If she had known, she would have come.', ar: 'لو كانت عرفت، كانت جت.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'If they ___ earlier, they would have caught the train.',
          opts: ['had left', 'left'],
          a: 0,
          why: 'النوع التالت: if + had + التصريف التالت.',
        },
      },
    ],
    errors: [
      { bad: 'If it will rain, I will stay.', good: 'If it rains, I will stay.', why: 'بعد if مفيش will.' },
      { bad: 'If I would have money, I would buy it.', good: 'If I had money, I would buy it.', why: 'بعد if بنستخدم الماضي البسيط.' },
      { bad: 'If I had studied, I would passed.', good: 'If I had studied, I would have passed.', why: 'النتيجة في النوع التالت would have + التصريف التالت.' },
    ],
    note: 'لو الشرط جه في الأول، بنحط فاصلة بينه وبين النتيجة. لو النتيجة هي الأول، مفيش فاصلة.',
  },
});
/* ================= شرح الدروس: دفعة 3 ================= */
Object.assign(GUIDE, {
  'passive': {
    goal: 'في آخر الدرس ده هتقدر تتكلم عن حاجة اتعملت من غير ما تقول مين عملها.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'The window ___ yesterday.',
      opts: ['broke', 'was broken'],
      a: 1,
      why: 'الشباك مش اللي كسر، هو اللي اتكسر، فالمبني للمجهول.',
    },
    parts: [
      {
        h: 'إمتى بنستخدمه؟',
        body: ['لما الفاعل مش مهم أو مش معروف، أو لما تكون الحاجة نفسها أهم.'],
        ex: [
          { en: 'English is spoken here.', ar: 'الإنجليزي بيتكلم هنا.', why: 'مش مهم مين بيتكلم' },
          { en: 'The house was built in 1990.', ar: 'البيت اتبنى سنة ١٩٩٠.' },
        ],
        check: {
          q: 'أنهي جملة مجهول؟',
          qen: 'My phone ___ last week.',
          opts: ['stole', 'was stolen'],
          a: 1,
          why: 'التليفون هو اللي اتسرق، فالمجهول.',
        },
      },
      {
        h: 'الشكل: be + التصريف التالت',
        body: ['بنختار be حسب الزمن، وبعدها التصريف التالت للفعل.'],
        table: {
          head: ['الزمن', 'الشكل', 'مثال'],
          rows: [
            ['مضارع', 'is / are + p.p', 'Rice is grown here.'],
            ['ماضي', 'was / were + p.p', 'The car was repaired.'],
            ['مستقبل', 'will be + p.p', 'It will be done.'],
          ],
        },
        check: {
          q: 'اختار الصح.',
          qen: 'These cars ___ in Japan.',
          opts: ['are made', 'make'],
          a: 0,
          why: 'جمع + مضارع مجهول = are + التصريف التالت.',
        },
      },
      {
        h: 'لو عايز تقول مين عملها: by',
        body: ['بتضيف by + الفاعل في آخر الجملة لو محتاج توضح.'],
        ex: [
          { en: 'The book was written by Naguib Mahfouz.', ar: 'الكتاب اتكتب بواسطة نجيب محفوظ.' },
          { en: 'The cake was made by my mother.', ar: 'الكيكة عملتها أمي.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'The song ___ by a famous singer.',
          opts: ['was sung', 'sang'],
          a: 0,
          why: 'الأغنية اتغنت، فالمجهول was sung.',
        },
      },
    ],
    errors: [
      { bad: 'The window was broke.', good: 'The window was broken.', why: 'بعد be التصريف التالت.' },
      { bad: 'English is speak here.', good: 'English is spoken here.', why: 'لازم التصريف التالت spoken.' },
      { bad: 'It was happened yesterday.', good: 'It happened yesterday.', why: 'happen مش بيتحول لمجهول.' },
    ],
  },

  'reported-speech': {
    goal: 'في آخر الدرس ده هتقدر تنقل كلام حد تاني من غير ما تستخدم علامات التنصيص.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'He said he ___ tired.',
      opts: ['is', 'was'],
      a: 1,
      why: 'لما said في الماضي، الزمن بيرجع خطوة للورى.',
    },
    parts: [
      {
        h: 'الزمن بيرجع خطوة',
        body: ['لو فعل النقل في الماضي (said / told)، الزمن الداخلي بيرجع.'],
        table: {
          head: ['الكلام الأصلي', 'في النقل'],
          rows: [
            ['am / is', 'was'],
            ['will', 'would'],
            ['can', 'could'],
            ['past simple', 'past perfect'],
          ],
        },
        ex: [
          { en: '"I am tired." → He said he was tired.', ar: 'قال إنه كان تعبان.' },
          { en: '"I will come." → She said she would come.', ar: 'قالت إنها هتيجي.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: '"I can swim." → He said he ___ swim.',
          opts: ['can', 'could'],
          a: 1,
          why: 'can بترجع could في النقل.',
        },
      },
      {
        h: 'said ولا told؟',
        body: ['said من غير مفعول، told لازم بعدها الشخص.'],
        ex: [
          { en: 'He said he was busy.', ar: 'قال إنه مشغول.' },
          { en: 'He told me he was busy.', ar: 'قاللي إنه مشغول.', why: 'told + الشخص' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'She ___ me she was late.',
          opts: ['said', 'told'],
          a: 1,
          why: 'في مفعول (me)، فبنستخدم told.',
        },
      },
      {
        h: 'الضمائر والأماكن بتتغير',
        body: ['I بتتحول he / she، و my بتتحول his / her، و here بتتحول there، و today بتتحول that day.'],
        ex: [
          { en: '"I lost my keys." → He said he had lost his keys.', ar: 'قال إنه ضيّع مفاتيحه.' },
          { en: '"I am here." → She said she was there.', ar: 'قالت إنها كانت هناك.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: '"I like your car." → He said he liked ___ car.',
          opts: ['my', 'his'],
          a: 0,
          why: 'your بيتحول حسب اللي بيتكلم، وهنا هو بيقول للشخص إنه عاجبه عربيته.',
        },
      },
    ],
    errors: [
      { bad: 'He said me he was tired.', good: 'He told me he was tired.', why: 'said مش بتاخد مفعول.' },
      { bad: 'She said she is tired.', good: 'She said she was tired.', why: 'الزمن بيرجع خطوة.' },
      { bad: 'He told that he was late.', good: 'He told me that he was late.', why: 'told لازم بعدها مفعول.' },
    ],
  },

  'questions': {
    goal: 'في آخر الدرس ده هتقدر تسأل سؤال صح في المضارع والماضي، وتفرّق بين سؤال yes/no وسؤال wh-.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: '___ you like coffee?',
      opts: ['Do', 'Are'],
      a: 0,
      why: 'like فعل عادي، فالسؤال بـ Do.',
    },
    parts: [
      {
        h: 'أسئلة yes / no',
        body: ['Do / Does في المضارع، و Did في الماضي، وبعدها الفاعل ثم الفعل الأصلي.'],
        ex: [
          { en: 'Do you work here?', ar: 'بتشتغل هنا؟' },
          { en: 'Did she call you?', ar: 'اتصلت بيك؟', why: 'بعد did الفعل أصلي' },
        ],
        check: {
          q: 'اختار بداية السؤال الصح.',
          qen: '___ he live in Cairo?',
          opts: ['Do', 'Does'],
          a: 1,
          why: 'he بياخد Does.',
        },
      },
      {
        h: 'أسئلة wh-',
        body: ['كلمة السؤال الأول، وبعدها نفس ترتيب السؤال: what / where / when / why / who / how.'],
        ex: [
          { en: 'Where do you live?', ar: 'ساكن فين؟' },
          { en: 'What did you eat?', ar: 'أكلت إيه؟' },
        ],
        check: {
          q: 'اختار السؤال الصح.',
          qen: '___ does she work?',
          opts: ['Where', 'What'],
          a: 0,
          why: 'السؤال عن المكان، فبنستخدم Where.',
        },
      },
      {
        h: 'مع be والمساعدين بنقدّمهم',
        body: ['لو الجملة فيها am / is / are أو can، بنقدّمهم قبل الفاعل من غير do.'],
        ex: [
          { en: 'Are you ready?', ar: 'جاهز؟' },
          { en: 'Can she swim?', ar: 'تعرف تعوم؟' },
        ],
        check: {
          q: 'اختار السؤال الصح.',
          qen: '___ you tired?',
          opts: ['Are', 'Do'],
          a: 0,
          why: 'tired صفة، فبنستخدم be.',
        },
      },
    ],
    errors: [
      { bad: 'Does she works here?', good: 'Does she work here?', why: 'بعد does الفعل أصلي.' },
      { bad: 'Where you live?', good: 'Where do you live?', why: 'السؤال محتاج do.' },
      { bad: 'Are you have a car?', good: 'Do you have a car?', why: 'have فعل عادي، فالسؤال بـ do.' },
    ],
  },

  'articles': {
    goal: 'في آخر الدرس ده هتقدر تختار بين a و an و the صح، وتعرف إمتى تسيب المكان فاضي.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'I need ___ umbrella.',
      opts: ['a', 'an'],
      a: 1,
      why: 'umbrella بتبدأ بصوت متحرك، فبنستخدم an.',
    },
    parts: [
      {
        h: 'a ولا an؟',
        body: ['a قبل صوت ساكن، و an قبل صوت متحرك (a, e, i, o, u). المهم الصوت مش الحرف.'],
        ex: [
          { en: 'a book / a car', ar: 'كتاب / عربية' },
          { en: 'an apple / an hour', ar: 'تفاحة / ساعة', why: 'hour الـ h صامتة، فالصوت متحرك' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'She is ___ engineer.',
          opts: ['a', 'an'],
          a: 1,
          why: 'engineer بتبدأ بصوت متحرك.',
        },
      },
      {
        h: 'the: الحاجة المعروفة',
        body: ['بنستخدم the لما الحاجة معروفة للسامع، أو وحيدة، أو ذكرناها قبل كده.'],
        ex: [
          { en: 'The sun is hot.', ar: 'الشمس حامية.', why: 'وحيدة' },
          { en: 'I bought a book. The book is good.', ar: 'اشتريت كتاب. الكتاب حلو.', why: 'ذكرناه قبل كده' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'Please close ___ door.',
          opts: ['a', 'the'],
          a: 1,
          why: 'الباب معروف بينا، فبنستخدم the.',
        },
      },
      {
        h: 'إمتى منستخدمش أداة؟',
        body: ['مع الجمع العام، وغير المعدود العام، والأسماء اللي زي home و work.'],
        ex: [
          { en: 'I like books.', ar: 'بحب الكتب.', why: 'جمع عام' },
          { en: 'I go home at 5.', ar: 'بروح البيت الساعة ٥.', why: 'home من غير أداة' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'I drink ___ water every day.',
          opts: ['the', '(بدون أداة)'],
          a: 1,
          why: 'water غير معدود وعام، فمن غير أداة.',
        },
      },
    ],
    errors: [
      { bad: 'I need a umbrella.', good: 'I need an umbrella.', why: 'الصوت متحرك، فـ an.' },
      { bad: 'She is engineer.', good: 'She is an engineer.', why: 'المهن المفردة بتاخد a / an.' },
      { bad: 'I go to the home.', good: 'I go home.', why: 'home مش بتاخد the ولا to.' },
    ],
  },

  'prepositions-time': {
    goal: 'في آخر الدرس ده هتقدر تختار in / on / at صح مع الوقت والتواريخ.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'The class starts ___ 9 o\'clock.',
      opts: ['at', 'in'],
      a: 0,
      why: 'الساعة بناخدها at.',
    },
    parts: [
      {
        h: 'at: الساعة واللحظة',
        body: ['at + الساعة، و at night، و at the weekend (بريطاني).'],
        ex: [
          { en: 'at 7 o\'clock', ar: 'الساعة ٧' },
          { en: 'at night', ar: 'بالليل' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'I wake up ___ 6 am.',
          opts: ['at', 'on'],
          a: 0,
          why: 'الساعة بناخدها at.',
        },
      },
      {
        h: 'on: اليوم والتاريخ',
        body: ['on + اليوم، والتاريخ، والمناسبة.'],
        ex: [
          { en: 'on Monday', ar: 'يوم الاتنين' },
          { en: 'on 5 May', ar: 'في ٥ مايو' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'We meet ___ Friday.',
          opts: ['on', 'in'],
          a: 0,
          why: 'الأيام بناخدها on.',
        },
      },
      {
        h: 'in: الشهر والسنة والفترة',
        body: ['in + الشهر، السنة، الفصل، وفترات اليوم زي in the morning.'],
        ex: [
          { en: 'in July', ar: 'في يوليو' },
          { en: 'in the morning', ar: 'في الصبح' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'My birthday is ___ August.',
          opts: ['in', 'on'],
          a: 0,
          why: 'الشهور بناخدها in.',
        },
      },
    ],
    errors: [
      { bad: 'in Monday', good: 'on Monday', why: 'الأيام on.' },
      { bad: 'at July', good: 'in July', why: 'الشهور in.' },
      { bad: 'on 7 o\'clock', good: 'at 7 o\'clock', why: 'الساعة at.' },
    ],
    note: 'القاعدة باختصار: at للساعة، on لليوم، in للشهر والسنة. و in the morning بس on Friday morning.',
  },

  'countable': {
    goal: 'في آخر الدرس ده هتقدر تسأل «كام» صح، وتستخدم some و any و much و many صح.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'How ___ money do you have?',
      opts: ['much', 'many'],
      a: 0,
      why: 'money غير معدود، فبنستخدم much.',
    },
    parts: [
      {
        h: 'معدود وغير معدود',
        body: ['المعدود بنعدّه: book / books. غير المعدود مش بنعدّه: water, money, information.'],
        ex: [
          { en: 'three books', ar: 'تلات كتب', why: 'معدود' },
          { en: 'some water', ar: 'شوية مياه', why: 'غير معدود' },
        ],
        check: {
          q: 'أنهي كلمة غير معدودة؟',
          qen: 'I need some ___.',
          opts: ['information', 'books'],
          a: 0,
          why: 'information مش بتتجمع ومش بتتعد.',
        },
      },
      {
        h: 'much ولا many؟',
        body: ['many مع المعدود، و much مع غير المعدود، والاتنين أكتر في النفي والسؤال.'],
        ex: [
          { en: 'How many books?', ar: 'كام كتاب؟' },
          { en: 'How much water?', ar: 'قد إيه مياه؟' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'How ___ students are there?',
          opts: ['many', 'much'],
          a: 0,
          why: 'students معدود، فـ many.',
        },
      },
      {
        h: 'some و any و a lot of',
        body: ['some في المثبت، any في النفي والسؤال، a lot of مع الاتنين.'],
        ex: [
          { en: 'I have some friends.', ar: 'عندي شوية أصحاب.' },
          { en: "I don't have any money.", ar: 'معنديش فلوس.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'Do you have ___ questions?',
          opts: ['any', 'some'],
          a: 0,
          why: 'في السؤال بنستخدم any.',
        },
      },
    ],
    errors: [
      { bad: 'How many money?', good: 'How much money?', why: 'money غير معدود.' },
      { bad: 'I have much friends.', good: 'I have many friends.', why: 'friends معدود.' },
      { bad: 'I don\'t have some time.', good: "I don't have any time.", why: 'في النفي any.' },
    ],
  },

  'frequency': {
    goal: 'في آخر الدرس ده هتقدر تقول بتعمل حاجة قد إيه، وتحط ظرف التكرار في مكانه الصح.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'She ___ late for work.',
      opts: ['is always', 'always is'],
      a: 0,
      why: 'مع الفعل be، ظرف التكرار بييجي بعده.',
    },
    parts: [
      {
        h: 'الظروف ومعناها',
        table: {
          head: ['الظرف', 'المعنى'],
          rows: [
            ['always', 'دايمًا'],
            ['usually', 'عادةً'],
            ['often', 'كتير'],
            ['sometimes', 'ساعات'],
            ['never', 'أبدًا'],
          ],
        },
        body: ['الترتيب من الأكتر للأقل: always ثم usually ثم often ثم sometimes ثم never.'],
        check: {
          q: 'أنهي ظرف معناه «ساعات»؟',
          qen: 'I ___ go to the gym.',
          opts: ['sometimes', 'never'],
          a: 0,
          why: 'sometimes = ساعات.',
        },
      },
      {
        h: 'مكانه: قبل الفعل العادي',
        body: ['مع الفعل العادي، الظرف بييجي قبل الفعل.'],
        ex: [
          { en: 'I always get up early.', ar: 'بصحى بدري دايمًا.' },
          { en: 'She never eats meat.', ar: 'هي مابتكلش لحمة أبدًا.', why: 'never بتحل محل not' },
        ],
        check: {
          q: 'اختار الترتيب الصح.',
          qen: 'He ___ coffee in the morning.',
          opts: ['usually drinks', 'drinks usually'],
          a: 0,
          why: 'الظرف قبل الفعل العادي.',
        },
      },
      {
        h: 'مع be: بعده',
        body: ['لو الجملة فيها am / is / are، الظرف بييجي بعدهم.'],
        ex: [
          { en: 'She is always late.', ar: 'هي دايمًا متأخرة.' },
          { en: 'They are often busy.', ar: 'هما كتير مشغولين.' },
        ],
        check: {
          q: 'اختار الترتيب الصح.',
          qen: 'I ___ tired in the evening.',
          opts: ['am usually', 'usually am'],
          a: 0,
          why: 'مع be الظرف بعده.',
        },
      },
    ],
    errors: [
      { bad: 'I get up always early.', good: 'I always get up early.', why: 'الظرف قبل الفعل العادي.' },
      { bad: 'She always is late.', good: 'She is always late.', why: 'مع be الظرف بعده.' },
      { bad: 'I don\'t never eat meat.', good: 'I never eat meat.', why: 'never بتحل محل not، مينفعش الاتنين.' },
    ],
  },

  'relative': {
    goal: 'في آخر الدرس ده هتقدر توصف شخص أو حاجة أو مكان بجملة وصلة.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'The man ___ lives next door is a doctor.',
      opts: ['who', 'which'],
      a: 0,
      why: 'الوصف لشخص، فبنستخدم who.',
    },
    parts: [
      {
        h: 'who للناس',
        body: ['who بتربط وصف الشخص بالشخص نفسه.'],
        ex: [
          { en: 'The man who lives next door is a doctor.', ar: 'الراجل اللي ساكن جنبي دكتور.' },
          { en: 'The woman who called you is my sister.', ar: 'الست اللي اتصلت بيك أختي.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'The teacher ___ teaches us is very kind.',
          opts: ['who', 'which'],
          a: 0,
          why: 'teacher شخص، فـ who.',
        },
      },
      {
        h: 'which للأشياء',
        body: ['which بتربط وصف الحاجة بالحاجة.'],
        ex: [
          { en: 'The book which I bought is good.', ar: 'الكتاب اللي اشتريته حلو.' },
          { en: 'The phone which broke was new.', ar: 'التليفون اللي باظ كان جديد.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'This is the car ___ I want.',
          opts: ['which', 'who'],
          a: 0,
          why: 'car حاجة، فـ which.',
        },
      },
      {
        h: 'where للأماكن',
        body: ['where بتربط الوصف بالمكان.'],
        ex: [
          { en: 'This is the house where I was born.', ar: 'ده البيت اللي اتولدت فيه.' },
          { en: 'The shop where I work is small.', ar: 'المحل اللي بشتغل فيه صغير.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'That is the school ___ my father studied.',
          opts: ['where', 'which'],
          a: 0,
          why: 'school مكان، فـ where.',
        },
      },
    ],
    errors: [
      { bad: 'The man which lives here.', good: 'The man who lives here.', why: 'الناس who.' },
      { bad: 'The book who I read.', good: 'The book which I read.', why: 'الأشياء which.' },
      { bad: 'The house which I was born.', good: 'The house where I was born.', why: 'الأماكن where.' },
    ],
  },

  'adverbs': {
    goal: 'في آخر الدرس ده هتقدر تفرّق بين الصفة والظرف وتستخدم كل واحد في مكانه.',
    diag: {
      q: 'جرّب دي قبل ما تقرا.',
      qen: 'She speaks English very ___.',
      opts: ['good', 'well'],
      a: 1,
      why: 'بنوصف الفعل speak، فبنستخدم ظرف: well.',
    },
    parts: [
      {
        h: 'الصفة توصف اسم',
        body: ['الصفة بتيجي قبل الاسم أو بعد be، وبتوصف الشخص أو الحاجة.'],
        ex: [
          { en: 'a quick answer', ar: 'إجابة سريعة' },
          { en: 'She is careful.', ar: 'هي حريصة.' },
        ],
        check: {
          q: 'أنهي جملة فيها صفة؟',
          qen: 'He is a ___ driver.',
          opts: ['careful', 'carefully'],
          a: 0,
          why: 'بنوصف driver (اسم)، فصفة.',
        },
      },
      {
        h: 'الظرف يوصف فعل',
        body: ['الظرف بيتكون غالبًا بزيادة ly، وبيوصف طريقة عمل الحاجة.'],
        ex: [
          { en: 'He drives carefully.', ar: 'بيسوق بحرص.' },
          { en: 'She answered quickly.', ar: 'جاوبت بسرعة.' },
        ],
        check: {
          q: 'اختار الصح.',
          qen: 'Please speak ___.',
          opts: ['slow', 'slowly'],
          a: 1,
          why: 'بنوصف الفعل speak، فظرف slowly.',
        },
      },
      {
        h: 'شواذ مهمة',
        table: {
          head: ['الصفة', 'الظرف'],
          rows: [
            ['good', 'well'],
            ['fast', 'fast'],
            ['hard', 'hard'],
            ['late', 'late'],
          ],
        },
        body: ['good ظرفها well، ومش goodly. و fast و hard مش بيتغيروا.'],
        check: {
          q: 'اختار الصح.',
          qen: 'He works ___.',
          opts: ['hard', 'hardly'],
          a: 0,
          why: 'hard ظرف بمعنى بجد. hardly معناها تقريبًا مش، وده مختلف.',
        },
      },
    ],
    errors: [
      { bad: 'She sings good.', good: 'She sings well.', why: 'بنوصف الفعل بظرف: well.' },
      { bad: 'He is a carefully driver.', good: 'He is a careful driver.', why: 'قبل الاسم صفة.' },
      { bad: 'I work hardly.', good: 'I work hard.', why: 'hardly معناها تقريبًا مش، مش بجد.' },
    ],
  },
});

/* ---------- رسومات الزمن (SVG) ---------- */
(function () {
  const V = {
    'present-simple': 'habit',
    'present-continuous': 'now',
    'past-simple': 'past',
    'past-continuous': 'pastbar',
    'present-perfect': 'result',
    'past-perfect': 'pastbar',
    'future-will': 'future',
    'future-going-to': 'plan',
  };
  Object.keys(V).forEach((id) => { const g = GUIDE[id]; if (g && g.parts && g.parts[0]) g.parts[0].visual = svgTime(V[id]); });
})();
/* ================= مولّد أسئلة القواعد (نسخة 2) =================
   كل سؤال مربوط بقاعدة الدرس اللي هو جواه، والاختيارات كلها من نفس النقطة.
   مفيش حشو عشوائي زي is / are في درس المقارنة.
*/
function Q(q, correct, wrongs, why) {
  const seen = new Set([String(correct).toLowerCase()]);
  const w = [];
  (wrongs || []).forEach((x) => { const k = String(x).toLowerCase(); if (!seen.has(k)) { seen.add(k); w.push(x); } });
  const opts = shuffleIn([correct, ...w.slice(0, 3)]);
  return { q: q, opts: opts, a: opts.indexOf(correct), why: why, kind: 'mcq', sec: 'grammar' };
}
const GS = ['I', 'you', 'he', 'she', 'we', 'they'];
const GREG = ['work', 'play', 'watch', 'study', 'live', 'visit', 'help', 'clean'];
const GIRR = [['go', 'went', 'gone'], ['eat', 'ate', 'eaten'], ['see', 'saw', 'seen'], ['write', 'wrote', 'written'], ['take', 'took', 'taken'], ['buy', 'bought', 'bought'], ['come', 'came', 'come'], ['make', 'made', 'made']];
const GADJ = [['big', 'bigger', 'the biggest'], ['easy', 'easier', 'the easiest'], ['good', 'better', 'the best'], ['bad', 'worse', 'the worst'], ['happy', 'happier', 'the happiest'], ['hot', 'hotter', 'the hottest'], ['fast', 'faster', 'the fastest']];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const is3 = (s) => s === 'he' || s === 'she' || s === 'it';
function ing2(v) { return /e$/.test(v) ? v.slice(0, -1) + 'ing' : v + 'ing'; }
const IRRP = { go: 'went', eat: 'ate', see: 'saw', write: 'wrote', take: 'took', buy: 'bought', come: 'came', make: 'made' };
function past(v) {
  if (IRRP[v]) return IRRP[v];
  if (/e$/.test(v)) return v + 'd';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
  if (/^[^aeiou]*[aeiou][bdgklmnprst]$/.test(v)) return v + v.slice(-1) + 'ed';
  return v + 'ed';
}
const VPH = {
  work: 'in an office', play: 'football', watch: 'a film', study: 'for the exam',
  live: 'in Cairo', visit: 'my uncle', help: 'my mother', clean: 'the room',
  go: 'to the market', eat: 'lunch at two', see: 'a good film', write: 'an email',
  take: 'the bus', buy: 'a new phone', come: 'late', make: 'a cake',
};
const SUBJ3 = ['he', 'she', 'it'];
/* فعل + معموله، عشان الجملة تبقى كاملة المعنى */
const CONTV = [['work', 'in an office'], ['play', 'football'], ['watch', 'a film'], ['study', 'for the exam'], ['live', 'in Cairo'], ['write', 'an email'], ['make', 'a cake'], ['clean', 'the room']];
const IRROBJ = { go: 'to the market', eat: 'lunch', see: 'the film', write: 'the email', take: 'the bus', buy: 'a new phone', come: 'home', make: 'a cake' };
const CMPADJ = [['big', 'bigger', 'the biggest'], ['small', 'smaller', 'the smallest'], ['cheap', 'cheaper', 'the cheapest'], ['heavy', 'heavier', 'the heaviest'], ['fast', 'faster', 'the fastest'], ['good', 'better', 'the best'], ['bad', 'worse', 'the worst']];
const SUPADJ = [['hot', 'hotter', 'the hottest'], ['cold', 'colder', 'the coldest'], ['busy', 'busier', 'the busiest'], ['good', 'better', 'the best'], ['bad', 'worse', 'the worst']];


const GENGEN = {
  'present-simple': () => pick([
    () => { const s = pick(GS), v = pick(GREG), ok = sForm(v, s);
      return Q(`${cap(s)} ___ ${v === 'watch' ? 'TV' : 'every day'}. (${v})`, ok,
        is3(s) ? [v, 'is ' + v, 'is ' + ing2(v)] : [sForm(v, 'he'), 'is ' + ing2(v), 'did ' + v],
        is3(s) ? `مع ${s} الفعل بياخد s: ${ok}.` : `مع ${s} الفعل بيبقى زي ما هو: ${ok}.`); },
    () => { const s = pick(['he', 'she', 'it']), v = pick(['finish', 'watch', 'go', 'study']);
      const ok = sForm(v, s);
      return Q(`${cap(s)} ___ ${s === 'it' ? 'the work' : 'his work'} every morning. (${v})`, ok, [v, v + 's', ing2(v)],
        `${v} نهايتها حرف بياخد es، فمع ${s} بتبقى ${ok}.`); },
    () => { const s = pick(GS);
      const ok = is3(s) ? "doesn't like" : "don't like";
      return Q(`${cap(s)} ___ fish.`, ok, [is3(s) ? "don't like" : "doesn't like", is3(s) ? "doesn't likes" : "don't likes", 'not like'],
        `النفي: ${is3(s) ? "doesn't" : "don't"} + الفعل الأصلي like.`); },
    () => { const s = pick(GS), v = pick(GREG);
      const ok = is3(s) ? 'Does' : 'Do';
      return Q(`___ ${s} ${v} every day?`, ok, [is3(s) ? 'Do' : 'Does', 'Is', 'Are'],
        `السؤال في المضارع البسيط بـ ${ok} + الفاعل + الفعل الأصلي.`); },
    () => Q('أنهي جملة صح عن روتين؟', 'She works in a bank.', ['She work in a bank.', 'She is work in a bank.', 'She working in a bank.'],
      'he / she / it بياخدوا s، والفعل العادي مش بياخد is.'),
  ]),

  'present-continuous': () => pick([
    () => { const s = pick(GS), v = pick(CONTV); const be = s === 'I' ? 'am' : is3(s) ? 'is' : 'are';
      return Q(`${cap(s)} ___ ${ing2(v[0])} ${v[1]} now. (${v[0]})`, be, ['be', s === 'I' ? 'is' : 'am', 'are'],
        `مع ${s} بنستخدم ${be} + الفعل + ing.`); },
    () => { const v = pick(['write', 'take', 'play', 'study']);
      const ok = ing2(v);
      return Q(`He is ___ right now. (${v})`, ok, [v, v + 'eing', v + 'ing'],
        `إملاء الـ ing: ${v} → ${ok}.`); },
    () => { const s = pick(GS), v = pick(GREG); const be = s === 'I' ? 'am' : is3(s) ? 'is' : 'are';
      const beCap = cap(be);
      return Q(`___ ${s} ${ing2(v)} now?`, beCap, [beCap === 'Am' ? 'Is' : 'Am', 'Do', 'Does'],
        `السؤال في المستمر بتبدأ بـ ${be} (في أول الجملة بنكتبها ${beCap}).`); },
    () => Q('أنهي جملة عن حاجة بتحصل دلوقتي؟', "She's studying now.", ['She studies now.', 'She study now.', 'She is study now.'],
      'دلوقتي = am / is / are + الفعل + ing.'),
    () => { const s = pick(GS), v = pick(CONTV); const be = s === 'I' ? 'am' : is3(s) ? 'is' : 'are';
      return Q(`${cap(s)} ___ ${ing2(v[0])} ${v[1]} this week. (${v[0]})`, be, ['does', 'do', 'be'],
        `الفعل + ing لازم قبله ${be}.`); },
  ]),

  'past-simple': () => pick([
    () => { const s = pick(GS), v = pick(GREG); const ok = past(v);
      return Q(`${cap(s)} ___ ${VPH[v]} yesterday. (${v})`, ok,
        [v, v + 'ed', 'did ' + v],
        `ماضي ${v} = ${ok}${v === 'study' ? ' (الـ y بتتحول i)' : v === 'live' ? ' (بنشيل الـ e وبنزود d)' : ''}.`); },
    () => { const s = pick(GS), v = pick(Object.keys(IRRP)); const ok = IRRP[v];
      return Q(`${cap(s)} ___ ${VPH[v]} last week. (${v})`, ok, [v, v + 'ed', 'did ' + v],
        `${v} فعل شاذ، ماضيه ${ok}.`); },
    () => { const s = pick(GS), v = pick(GREG);
      return Q(`${cap(s)} ___ ${v} yesterday. (نفي)`, "didn't", ['don\'t', "doesn't", 'not'],
        'نفي الماضي: didn\'t + الفعل الأصلي.'); },
    () => { const v = pick(GREG);
      return Q(`___ you ${v} ${VPH[v]} yesterday?`, 'Did', ['Do', 'Does', 'Was'],
        'السؤال في الماضي: Did + الفاعل + الفعل الأصلي.'); },
    () => Q('أنهي جملة صح في الماضي؟', 'I studied for two hours.', ['I studyed for two hours.', 'I did studied for two hours.', 'I was study for two hours.'],
      'study → studied، وبعد did الفعل بيرجع أصلي.'),
    () => Q('أنهي جملة إملاءها صح؟', 'She lived in Cairo last year.', ['She liveed in Cairo last year.', 'She livd in Cairo last year.', 'She living in Cairo last year.'],
      'live نهايتها e، فبنزود d بس: lived.'),
  ]),

  'past-continuous': () => pick([
    () => { const s = pick(GS), v = pick(CONTV); const be = (s === 'I' || is3(s)) ? 'was' : 'were';
      return Q(`At 8 o'clock, ${s} ___ ${ing2(v[0])} ${v[1]}. (${v[0]})`, be, [be === 'was' ? 'were' : 'was', 'did', 'is'],
        `مع ${s} بنستخدم ${be} + الفعل + ing.`); },
    () => Q('أنهي جملة معناها إن الحاجة كانت شغالة وحد قطعها؟', 'I was cooking when he called.', ['I cooked when he called.', 'I am cooking when he called.', 'I was cook when he called.'],
      'المستمر للحاجة اللي كانت شغالة، والبسيط للحاجة اللي قطعتها.'),
    () => { const s = pick(GS), v = pick(CONTV); const be = (s === 'I' || is3(s)) ? 'was' : 'were';
      return Q(`${cap(s)} ___ ${ing2(v[0])} ${v[1]} at 9 pm. (${v[0]})`, be, ['did', 'is', 'were'],
        `ماضي مستمر = ${be} + الفعل + ing.`); },
    () => Q('اختار النفي الصح.', "She wasn't working yesterday.", ['She didn\'t working yesterday.', 'She not was working yesterday.', 'She wasn\'t work yesterday.'],
      'النفي في المستمر: was / were + not + الفعل + ing.'),
  ]),

  'present-perfect': () => pick([
    () => { const s = pick(GS), p = pick(GIRR); const aux = is3(s) ? 'has' : 'have';
      return Q(`${cap(s)} ___ ${p[2]} ${IRROBJ[p[0]] || 'that'} already. (${p[1]})`, aux, [is3(s) ? 'have' : 'has', p[1], 'is'],
        `المضارع التام = ${aux} + التصريف التالت (${p[2]}).`); },
    () => { const s = pick(GS), p = pick(GIRR); const aux = is3(s) ? 'has' : 'have';
      return Q(`${cap(s)} ___ never eaten sushi.`, aux, [p[1], 'did', is3(s) ? 'have' : 'has'],
        `مع never بنستخدم ${aux} + التصريف التالت.`); },
    () => Q('أنهي جملة خبرة في الحياة؟', 'I have visited Paris twice.', ['I visited Paris twice last year.', 'I visit Paris twice.', 'I am visiting Paris twice.'],
      'الخبرة من غير وقت محدد = مضارع تام.'),
    () => Q('اختار الصح.', "She hasn't called yet.", ['She didn\'t called yet.', 'She hasn\'t call yet.', 'She hasn\'t calling yet.'],
      'بعد hasn\'t بنستخدم التصريف التالت called.'),
    () => { const p = pick(GIRR);
      return Q(`They have just ___ ${IRROBJ[p[0]] || 'that'}.`, p[2], [p[1], p[0], p[0] + 'ing'],
        `بعد have بنستخدم التصريف التالت: ${p[0]} → ${p[2]}.`); },
  ]),

  'past-perfect': () => pick([
    () => { const p = pick(GIRR);
      return Q(`She ___ ${p[2]} ${IRROBJ[p[0]] || 'that'} before he arrived. (${p[1]})`, 'had', ['has', 'have', 'was'],
        'الحاجة الأقدم في الماضي = had + التصريف التالت.'); },
    () => Q('أنهي حاجة حصلت الأول؟', 'The train had left when we arrived.', ['The train left when we arrived.', 'The train was leaving when we arrived.', 'The train leaves when we arrived.'],
      'had left معناها إن القطر مشي قبل ما نوصل.'),
    () => Q('اختار الصح.', 'By the time we arrived, they had finished.', ['By the time we arrived, they have finished.', 'By the time we arrived, they finished already.', 'By the time we arrived, they had finish.'],
      'By the time + ماضي، والحدث الأقدم had + التصريف التالت.'),
    () => { const p = pick(GIRR);
      return Q(`I had ___ before he came. (${p[1]})`, p[2], [p[1], p[0], p[0] + 'ed'],
        `بعد had التصريف التالت: ${p[2]}.`); },
  ]),

  'future-will': () => pick([
    () => { const pr = pick([['help', 'you'], ['call', 'you'], ['come', 'with you'], ['wait', 'for you']]);
      return Q(`Don't worry, I ___ ${pr[0]} ${pr[1]}.`, 'will', ['am', 'did', 'was'],
        'الوعد والقرار اللحظي بـ will + الفعل الأصلي.'); },
    () => { const s = pick(GS), v = pick(['work', 'play', 'watch', 'study', 'visit', 'help', 'clean', 'make']);
      return Q(`${cap(s)} will ___ ${VPH[v]} tomorrow. (${v})`, v, [sForm(v, 'he'), 'to ' + v, ing2(v)],
        'بعد will الفعل أصلي، من غير to ومن غير s.'); },
    () => Q('اختار النفي الصح.', "He won't come tonight.", ['He doesn\'t will come tonight.', 'He won\'t comes tonight.', 'He not will come tonight.'],
      'نفي المستقبل = won\'t + الفعل الأصلي.'),
    () => Q('أنهي جملة توقع؟', 'I think it will rain.', ['I think it rains tomorrow.', 'I think it is rain.', 'I think it will rains.'],
      'التوقع بـ will + الفعل الأصلي.'),
  ]),

  'future-going-to': () => pick([
    () => { const s = pick(GS); const be = s === 'I' ? 'am' : is3(s) ? 'is' : 'are';
      return Q(`${cap(s)} ___ going to travel next week. (خطة)`, be, [be === 'am' ? 'is' : 'am', 'will', 'are'],
        `going to لازم قبلها ${be} مع ${s}.`); },
    () => { const v = pick(['work', 'play', 'watch', 'study', 'visit', 'clean', 'make']);
      return Q(`We are going to ___ ${VPH[v]} tonight. (${v})`, v, [ing2(v), 'to ' + v, sForm(v, 'he')],
        'بعد going to الفعل أصلي.'); },
    () => Q('أنهي جملة خطة متفق عليها؟', "I'm going to start a course next month.", ["I'll start a course next month.", "I start a course next month.", "I'm start a course next month."],
      'الخطة اللي قررتها قبل الكلام بـ going to.'),
    () => Q('اختار السؤال الصح.', 'Are you going to come?', ['Do you going to come?', 'Will you going to come?', 'Are you go to come?'],
      'السؤال بـ be + الفاعل + going to + الفعل.'),
  ]),

  'comparatives': () => pick([
    () => { const a = pick(CMPADJ);
      return Q(`This bag is ___ than that one. (${a[0]})`, a[1], [a[2], 'more ' + a[0], a[0]],
        `مقارنة ${a[0]} = ${a[1]}.`); },
    () => Q('اختار الصح.', 'She is taller than me.', ['She is more taller than me.', 'She is tallest than me.', 'She is taller that me.'],
      'المقارنة: صفة + er + than، ومفيش more مع er.'),
    () => Q('أنهي جملة مقارنة بين اتنين؟', 'This book is more interesting than that one.', ['This book is the most interesting.', 'This book is interestinger than that one.', 'This book is more interesting that one.'],
      'الصفة الطويلة بتاخد more + than.'),
    () => { const a = pick(CMPADJ);
      return Q(`My phone is ___ than yours. (${a[0]})`, a[1], [a[0], a[2], 'most ' + a[0]],
        `${a[0]} مقارنتها ${a[1]}.`); },
  ]),

  'superlatives': () => pick([
    () => { const a = pick(SUPADJ);
      return Q(`It is ___ day of the year. (${a[0]})`, a[2], [a[1], 'more ' + a[0], a[0]],
        `تفضيل ${a[0]} بين مجموعة = ${a[2]}.`); },
    () => Q('اختار الصح.', 'He is the best player in the team.', ['He is the better player in the team.', 'He is best player in the team.', 'He is the goodest player in the team.'],
      'التفضيل لازم the، و good شاذة → the best.'),
    () => Q('أنهي جملة تفضيل؟', 'It is the hottest day of the year.', ['It is hotter day of the year.', 'It is the most hot day of the year.', 'It is hot day of the year.'],
      'التفضيل: the + الصفة + est، ومفيش most مع est.'),
    () => Q('اختار الصح.', 'This is the most beautiful place here.', ['This is the beautifulest place here.', 'This is the more beautiful place here.', 'This is most beautiful place here.'],
      'الصفة الطويلة في التفضيل: the most + الصفة.'),
  ]),

  'modals': () => pick([
    () => Q('أنهي جملة قدرة؟', 'She can speak three languages.', ['She cans speak three languages.', 'She can to speak three languages.', 'She can speaks three languages.'],
      'can + الفعل الأصلي، من غير to ومن غير s.'),
    () => Q('اختار الصح للقانون.', 'You must wear a seat belt.', ['You must to wear a seat belt.', 'You musts wear a seat belt.', 'You must wearing a seat belt.'],
      'must + الفعل الأصلي.'),
    () => Q('أنهي جملة نصيحة؟', 'You should rest.', ['You should to rest.', 'You should rests.', 'You should resting.'],
      'should + الفعل الأصلي للنصيحة.'),
    () => Q('ممنوع تدخن هنا. اختار الجملة الصح.', "You mustn't smoke here.", ["You don't have to smoke here.", "You shouldn't to smoke here.", "You mustn't to smoke here."],
      "mustn't = ممنوع. don't have to = مش لازم، وده معنى مختلف."),
  ]),

  'conditionals': () => pick([
    () => Q('النوع الأول: اختار الصح.', 'If it rains tomorrow, we will stay home.', ['If it will rain tomorrow, we will stay home.', 'If it rained tomorrow, we will stay home.', 'If it rains tomorrow, we stay home.'],
      'الشرط الأول: if + مضارع بسيط، والنتيجة will + فعل.'),
    () => Q('النوع التاني: اختار الصح.', 'If I had money, I would buy a car.', ['If I have money, I would buy a car.', 'If I would have money, I would buy a car.', 'If I had money, I will buy a car.'],
      'الشرط التاني: if + ماضي بسيط، والنتيجة would + فعل.'),
    () => Q('النوع التالت: اختار الصح.', 'If I had studied, I would have passed.', ['If I studied, I would have passed.', 'If I had studied, I would passed.', 'If I have studied, I would have passed.'],
      'الشرط التالت: if + had + التصريف التالت، والنتيجة would have + التصريف التالت.'),
    () => Q('اختار الصح.', 'If you are late, we will start without you.', ['If you will be late, we will start without you.', 'If you are late, we start without you.', 'If you were late, we will start without you.'],
      'بعد if مفيش will.'),
  ]),

  'passive': () => pick([
    () => Q('مضارع مجهول: اختار الصح.', 'English is spoken all over the world.', ['English speaks all over the world.', 'English is speaking all over the world.', 'English spoken all over the world.'],
      'مضارع مجهول = is / are + التصريف التالت.'),
    () => Q('ماضي مجهول: اختار الصح.', 'The school was built in 1990.', ['The school built in 1990.', 'The school was build in 1990.', 'The school is built in 1990.'],
      'ماضي مجهول = was / were + التصريف التالت.'),
    () => { const p = pick(GIRR);
      return Q(`The cake was ___ by my mother. (${p[0]})`, p[2], [p[1], p[0], p[0] + 'ed'],
        `بعد was بنستخدم التصريف التالت: ${p[2]}.`); },
    () => Q('أنهي جملة مش ينفع تتحول لمجهول؟', 'It happened yesterday.', ['The window was broken.', 'English is spoken here.', 'The house was built in 1990.'],
      'happen فعل مش متعدي، فمفيش مفعول يتحول لفاعل.'),
  ]),

  'reported-speech': () => pick([
    () => Q('"I am tired," he said. → He said he ___ tired.', 'was', ['is', 'were', 'be'],
      'في الكلام المنقول الماضي بيرجع: am → was.'),
    () => Q('"I will come," she said. → She said she ___ come.', 'would', ['will', 'can', 'did'],
      'will → would في الكلام المنقول.'),
    () => Q('"I can swim," he said. → He said he ___ swim.', 'could', ['can', 'will', 'would'],
      'can → could.'),
    () => Q('اختار الصح.', 'He told me he was busy.', ['He said me he was busy.', 'He told that he was busy.', 'He told to me he was busy.'],
      'told لازم بعدها المفعول، و said من غير مفعول.'),
    () => Q('"I lost my keys," he said. → He said he ___ his keys.', 'had lost', ['lost', 'has lost', 'loses'],
      'الماضي البسيط بيرجع ماضي تام في النقل.'),
  ]),

  'questions': () => pick([
    () => Q('___ she live in Cairo?', 'Does', ['Do', 'Is', 'Are'],
      'مع she في المضارع البسيط بنبدأ بـ Does + الفعل الأصلي.'),
    () => Q('___ you like coffee?', 'Do', ['Does', 'Are', 'Is'],
      'مع you بنبدأ بـ Do.'),
    () => Q('___ they go to school yesterday?', 'Did', ['Do', 'Does', 'Were'],
      'السؤال عن الماضي بـ Did + الفعل الأصلي.'),
    () => Q('___ you tired?', 'Are', ['Do', 'Does', 'Is'],
      'tired صفة، فالسؤال بـ be: Are you tired?'),
    () => Q('اختار السؤال الصح.', 'Where do you live?', ['Where you live?', 'Where does you live?', 'Where are you live?'],
      'سؤال wh- محتاج do مع الفعل العادي.'),
  ]),

  'articles': () => pick([
    () => Q('I need ___ umbrella.', 'an', ['a', 'the', '(بدون أداة)'],
      'umbrella بتبدأ بصوت متحرك → an.'),
    () => Q('She is ___ engineer.', 'an', ['a', 'the', '(بدون أداة)'],
      'المهن المفردة بتاخد a / an، و engineer بتبدأ بحركة → an.'),
    () => Q('Please close ___ door.', 'the', ['a', 'an', '(بدون أداة)'],
      'الباب معروف بينا → the.'),
    () => Q('I drink ___ water every day.', 'some', ['a', 'an', 'many'],
      'water غير معدود، فبنستخدم some في المثبت.'),
    () => Q('He waited for ___ hour.', 'an', ['a', 'the', '(بدون أداة)'],
      'hour الـ h صامتة، فالصوت متحرك → an.'),
  ]),

  'prepositions-time': () => pick([
    () => Q('The class starts ___ nine o\'clock.', 'at', ['on', 'in', 'by'],
      'الساعة بناخدها at.'),
    () => Q('We meet ___ Friday.', 'on', ['in', 'at', 'by'],
      'الأيام بناخدها on.'),
    () => Q('My birthday is ___ August.', 'in', ['on', 'at', 'by'],
      'الشهور بناخدها in.'),
    () => Q('I get up early ___ the morning.', 'in', ['on', 'at', 'by'],
      'فترات اليوم: in the morning.'),
    () => Q('We arrived ___ 2019.', 'in', ['on', 'at', 'by'],
      'السنين بناخدها in.'),
  ]),

  'countable': () => pick([
    () => Q('How ___ money do you have?', 'much', ['many', 'long', 'old'],
      'money غير معدود → how much.'),
    () => Q('How ___ books did you buy?', 'many', ['much', 'long', 'old'],
      'books معدود → how many.'),
    () => Q('Do you have ___ questions?', 'any', ['some', 'much', 'a'],
      'في السؤال بنستخدم any.'),
    () => Q('I have ___ friends in Cairo.', 'some', ['any', 'much', 'a lot'],
      'في المثبت بنستخدم some مع المعدود.'),
    () => Q('أنهي كلمة غير معدودة؟', 'information', ['books', 'chairs', 'cars'],
      'information مش بتتجمع ومش بتتعد.'),
  ]),

  'frequency': () => pick([
    () => { const s = pick(GS), adv = pick(['always', 'usually', 'often', 'sometimes', 'never']);
      const ok = `${adv} ${sForm('get', s)} up early`;
      return Q(`${cap(s)} ___.`, ok,
        [`${adv} get up early`, `${adv} gets up early`, `${adv} to get up early`],
        `ظرف التكرار قبل الفعل، والفعل بياخد s مع he / she / it: ${sForm('get', s)}.`); },
    () => { const s = pick(GS), adv = pick(['always', 'usually', 'often', 'sometimes', 'never']);
      const be = s === 'I' ? 'am' : is3(s) ? 'is' : 'are';
      const okBe = `${be} ${adv}`;
      return Q(`${cap(s)} ___ late for work. (be)`, okBe,
        [`${adv} ${be}`, `${adv} be`, `${be === 'is' ? 'are' : 'is'} ${adv}`],
        `مع ${s} بنستخدم ${be}، وظرف التكرار بييجي بعده: ${okBe}.`); },
    () => Q('اختار الصح.', 'He never eats meat.', ['He doesn\'t never eat meat.', 'He never eat meat.', 'He never eats not meat.'],
      'never بتحل محل not، والفعل بياخد s مع he.'),
    () => Q('أنهي ظرف معناه «ساعات»؟', 'sometimes', ['always', 'never', 'usually'],
      'sometimes = ساعات، وهي أقل من often.'),
    () => { const s = pick(['they', 'we', 'you']);
      return Q(`${cap(s)} ___ busy on Mondays. (be)`, 'are usually', ['usually are', 'is usually', 'usually'],
        `مع ${s} بنستخدم are، والظرف بعده.`); },
  ]),

  'relative': () => pick([
    () => Q('The man ___ lives next door is a doctor.', 'who', ['which', 'where', 'what'],
      'who للناس.'),
    () => Q('The book ___ I bought is very good.', 'which', ['who', 'where', 'what'],
      'which للأشياء.'),
    () => Q('This is the house ___ I was born.', 'where', ['who', 'which', 'what'],
      'where للأماكن.'),
    () => Q('اختار الصح.', 'The woman who called you is my sister.', ['The woman which called you is my sister.', 'The woman where called you is my sister.', 'The woman what called you is my sister.'],
      'الوصف لشخص → who.'),
  ]),

  'adverbs': () => pick([
    () => Q('She speaks English very ___.', 'well', ['good', 'goodly', 'better'],
      'بنوصف الفعل speak، فبنستخدم ظرف: well.'),
    () => Q('He is a ___ driver.', 'careful', ['carefully', 'care', 'carefuly'],
      'قبل الاسم بنستخدم صفة.'),
    () => Q('Please speak ___.', 'slowly', ['slow', 'slowness', 'slower'],
      'بنوصف الفعل speak بظرف: slowly.'),
    () => Q('He works ___ every day.', 'hard', ['hardly', 'hardly ever', 'harder'],
      'hard ظرف بمعنى بجد، و hardly معناها تقريبًا مش.'),
    () => Q('The train arrived ___.', 'late', ['lately', 'later', 'latest'],
      'late = متأخر. lately = مؤخرًا، وده معنى مختلف.'),
  ]),
};

/* استبدال المولّد القديم */
GRAMMAR_LESSONS.forEach((L) => { if (GENGEN[L.id]) L.gen = () => GENGEN[L.id]()(); });
/* ================= شرح المهارات الستة (الوحدة ١) =================
   كل مهارة ليها شكلها: كارت كلمة للمفردات، نص واستراتيجية للقراءة،
   جمل وتدريب أذن للاستماع، نموذج وتشريح للكتابة، صوت وبوق للفظ، وموقف وجمل للتحدث.
*/
Object.assign(GUIDE, {
  'word:1': {
    goal: 'في آخر الدرس ده هتعرف تستخدم ٦ كلمات تحيات وتعريف بالنفس في كلام حقيقي، مش تحفظها وخلاص.',
    diag: {
      q: 'جرّب الأول: إيه الفرق بين hello و hi؟',
      opts: ['hi أخف وأكتر بين الأصحاب', 'hello للأصحاب بس', 'مفيش فرق خالص'],
      a: 0,
      why: 'hi ودّية وأخف، hello تنفع في أي موقف رسمي أو عادي.',
    },
    parts: [
      {
        h: 'إزاي تتعلم كلمة صح (قبل الكلمات نفسها)',
        body: [
          'الكلمة بتتحفظ بأربع حاجات مع بعض: شكلها، معناها، نطقها، وجملة واحدة إنت اللي بتقولها.',
          'لو حفظت الكلمة لوحدها هتنساها. لو حفظتها جوه جملة عن حياتك، هتفضل معاك.',
        ],
        ex: [
          { en: 'hello', ar: 'أهلاً / مرحبا', why: 'تنفع في أي وقت ومع أي حد' },
          { en: 'Hi, I am Omar.', ar: 'هاي، أنا عمر.', why: 'جملة تعريف كاملة' },
        ],
        check: {
          q: 'إيه أحسن طريقة تحفظ بيها كلمة جديدة؟',
          opts: ['كلمة ومعناها بس', 'كلمة ومعناها ونطقها وجملة من حياتك', 'ترجمتها بالعربي بس'],
          a: 1,
          why: 'الربط بجملة من حياتك هو اللي بيثبت الكلمة.',
        },
      },
      {
        h: 'كلمات التحية',
        body: ['hello تنفع في أي وقت. hi بين الأصحاب. good morning للصبح، good evening بعد الضهر.'],
        table: {
          head: ['الكلمة', 'المعنى', 'إمتى'],
          rows: [
            ['hello', 'أهلاً', 'أي وقت'],
            ['hi', 'هاي', 'مع الأصحاب'],
            ['good morning', 'صباح الخير', 'قبل الظهر'],
            ['good evening', 'مساء الخير', 'بعد الظهر'],
            ['good night', 'تصبح على خير', 'قبل النوم أو الوداع بالليل'],
          ],
        },
        ex: [
          { en: 'Good morning, Sara.', ar: 'صباح الخير يا سارة.', why: 'الصبح' },
          { en: 'Good night, see you tomorrow.', ar: 'تصبح على خير، أشوفك بكرة.', why: 'قبل النوم' },
        ],
        check: {
          q: 'الساعة ٩ بالليل وقبل ما تنام، تقول إيه؟',
          opts: ['good morning', 'good night'],
          a: 1,
          why: 'good night للوداع قبل النوم.',
        },
      },
      {
        h: 'كلمات التعريف بالنفس',
        body: ['my name is = اسمي. I am from = أنا من. nice to meet you = تشرفت بمعرفتك.'],
        ex: [
          { en: 'My name is Omar.', ar: 'اسمي عمر.', why: 'تعريف بالاسم' },
          { en: 'I am from Egypt.', ar: 'أنا من مصر.', why: 'تعريف بالبلد' },
          { en: 'Nice to meet you.', ar: 'تشرفت بمعرفتك.', why: 'أول مرة تتقابلوا' },
        ],
        check: {
          q: 'تقابل حد أول مرة، تقول إيه؟',
          opts: ['nice to meet you', 'good night'],
          a: 0,
          why: 'nice to meet you أول لقاء.',
        },
      },
      {
        h: 'السؤال عن الحال والرد',
        body: ['how are you? = إزيك. الرد: I am fine, thank you. وترجع تسأل: and you?'],
        ex: [
          { en: 'How are you?', ar: 'إزيك؟', why: 'سؤال عن الحال' },
          { en: "I'm fine, thank you. And you?", ar: 'أنا كويس، شكرًا. وأنت؟', why: 'رد كامل ويرجع السؤال' },
        ],
        check: {
          q: 'حد قالك How are you? ترد إيه؟',
          opts: ['My name is Ali.', "I'm fine, thank you.", 'Good night.'],
          a: 1,
          why: 'الرد على السؤال عن الحال.',
        },
      },
    ],
    errors: [
      { bad: 'I fine.', good: "I'm fine.", why: 'لازم فعل be: I am fine.' },
      { bad: 'My name Omar.', good: 'My name is Omar.', why: 'ناقص is.' },
      { bad: 'Good night, Sara. (الصبح)', good: 'Good morning, Sara.', why: 'good night للوداع بالليل، مش للصباح.' },
    ],
    note: 'نطق hello: /həˈloʊ/، التركيز على المقطع التاني. hi قصيرة /haɪ/.',
  },

  'read:1': {
    goal: 'في آخر الدرس ده هتقرا نص قصير وتعرف تجيب منه اسم ومكان ومعلومة، من غير ما تترجم كل كلمة.',
    diag: {
      q: 'جرّب الأول: أول حاجة بتعملها لما تقرا نص إنجليزي قصير؟',
      opts: ['تترجم كل كلمة', 'تدور على الأسماء والأماكن', 'تقرا بصوت عالي'],
      a: 1,
      why: 'القراءة السريعة على المعلومات (اسم، مكان، رقم) أسرع من الترجمة كلمة بكلمة.',
    },
    parts: [
      {
        h: 'استراتيجية: اقرا وأنت بتدور على حاجة',
        body: [
          'قبل ما تقرا، حدد إنت بتدور على إيه: اسم؟ مكان؟ وظيفة؟',
          'بعد كده اقرا مرة سريعة وأنت عينك على النوع ده بس. ده اسمه skimming.',
        ],
        ex: [
          { en: 'My name is Omar. I am from Egypt.', ar: 'اسمي عمر. أنا من مصر.', why: 'الاسم في أول جملة، والبلد بعد from' },
        ],
        check: {
          q: 'لو بتدور على البلد في نص، تدور على إيه؟',
          opts: ['الكلمة اللي بعد from', 'أول كلمة في النص', 'آخر كلمة'],
          a: 0,
          why: 'from + البلد.',
        },
      },
      {
        h: 'النص: First day',
        body: [
          'Hello! My name is Omar. I am from Egypt.',
          'This is my friend Sara. She is from Cairo.',
          'We are students. Nice to meet you!',
        ],
        ex: [
          { en: 'This is my friend Sara.', ar: 'دي صاحبتي سارة.', why: 'This is للتعريف بشخص قريب' },
          { en: 'We are students.', ar: 'إحنا طلبة.', why: 'we are للجمع' },
        ],
        check: {
          q: 'مين صاحب النص؟',
          opts: ['Omar', 'Sara', 'Ali'],
          a: 0,
          why: 'أول جملة: My name is Omar.',
        },
      },
      {
        h: 'كلمات مساعدة',
        table: {
          head: ['الكلمة', 'المعنى', 'ملاحظة'],
          rows: [
            ['friend', 'صاحب', 'friend = صاحب واحد، friends = أصحاب'],
            ['from', 'من', 'بتيجي قبل البلد'],
            ['student', 'طالب', 'الجمع students'],
            ['This is', 'ده / دي', 'للتعريف بشخص أو حاجة قريبة'],
          ],
        },
        body: ['مش محتاج تعرف كل كلمة. كلمة واحدة مش مفهومة مش هتوقف النص.'],
        check: {
          q: 'كلمة friend معناها إيه؟',
          opts: ['صاحب', 'مدرّس', 'طالب'],
          a: 0,
          why: 'friend = صاحب.',
        },
      },
      {
        h: 'الأسئلة على النص',
        body: ['السؤال في القراءة بيتحل بالرجوع لجملة واحدة بعينها، مش بالحفظ.'],
        ex: [
          { en: 'She is from Cairo.', ar: 'هي من القاهرة.', why: 'سؤال «سارة منين؟» إجابته هنا' },
        ],
        check: {
          q: 'سارة منين؟',
          opts: ['القاهرة', 'أسوان', 'اسكندرية'],
          a: 0,
          why: 'She is from Cairo.',
        },
      },
    ],
    errors: [
      { bad: 'She from Cairo.', good: 'She is from Cairo.', why: 'لازم is.' },
      { bad: 'We is students.', good: 'We are students.', why: 'we بتاخد are.' },
    ],
    note: 'اقرا النص مرة كاملة الأول من غير توقف، بعدها ارجع للأسئلة. التوقف عند كل كلمة بيقتل الفهم.',
  },

  'listen:1': {
    goal: 'في آخر الدرس ده هتسمع ٥ جمل قصيرة وتعرف تجيب منها المعلومة المطلوبة من أول أو تاني مرة سماع.',
    diag: {
      q: 'جرّب الأول: أول مرة تسمع جملة إنجليزي، إيه اللي تركز عليه؟',
      opts: ['كل كلمة بنفس الدرجة', 'الكلمات المهمة (اسم، وقت، مكان)', 'النطق بالتفصيل'],
      a: 1,
      why: 'الاستماع الفعّال بيدور على الكلمات المفتاحية، مش كل كلمة.',
    },
    parts: [
      {
        h: 'استراتيجية: اسمع مرتين',
        body: [
          'المرة الأولى: اسمع وأنت بتدور على الفكرة العامة بس.',
          'المرة التانية: اسمع وأنت بتدور على التفصيلة اللي السؤال عنها.',
        ],
        ex: [
          { en: 'Hello, my name is Sara.', ar: 'أهلاً، اسمي سارة.', why: 'الاسم بعد my name is' },
        ],
        check: {
          q: 'لو السؤال عن الاسم، بتسمع الكلمة اللي بعد إيه؟',
          opts: ['my name is', 'hello', 'thank you'],
          a: 0,
          why: 'الاسم بييجي بعد my name is.',
        },
      },
      {
        h: 'الجمل الأساسية ومعناها',
        table: {
          head: ['الجملة', 'المعنى', 'إمتى'],
          rows: [
            ['Hello, my name is Sara.', 'أهلاً، اسمي سارة', 'تعريف بالنفس'],
            ['Good morning, Mr Ali.', 'صباح الخير يا أستاذ علي', 'الصبح'],
            ['Nice to meet you.', 'تشرفت بمعرفتك', 'أول لقاء'],
            ['How are you?', 'إزيك؟', 'سؤال عن الحال'],
            ["I'm fine, thank you.", 'أنا كويس، شكرًا', 'الرد'],
            ['See you tomorrow.', 'أشوفك بكرة', 'وداع'],
          ],
        },
        ex: [
          { en: 'See you tomorrow.', ar: 'أشوفك بكرة.', why: 'وداع مع تحديد الوقت' },
        ],
        check: {
          q: 'سمعت «Good morning» — ده إمتى؟',
          opts: ['الصبح', 'بالليل', 'بعد الضهر'],
          a: 0,
          why: 'good morning للصباح.',
        },
      },
      {
        h: 'تدريب الأذن: الأصوات اللي بتتشابه',
        body: [
          'في الكلام السريع، الـ are بتنطق خفيفة جدًا: How are you بتسمعها /haʊ ə juː/.',
          'الـ I\'m بتنطق /aɪm/ كلمة واحدة، مش I am.',
        ],
        ex: [
          { en: "I'm fine.", ar: 'أنا كويس.', why: 'تنطق كلمة واحدة: /aɪm faɪn/' },
        ],
        check: {
          q: '«How are you?» بتتنطق إزاي في الكلام السريع؟',
          opts: ['how are you (كل كلمة واضحة)', 'haʊ ə juː (are خفيفة)'],
          a: 1,
          why: 'الكلام الطبيعي بيخفف are.',
        },
      },
    ],
    errors: [
      { bad: 'الاستماع للكلمة اللي متعرفشها ووقف السمع', good: 'كمّل وارجع لها في المرة التانية', why: 'الوقوف عند كلمة بيضيع الجملة كلها.' },
    ],
    note: 'لو سمعت جملة بسرعة، اسمعها تاني بسرعة أبطأ شوية من الزرار. مش عيب تسمع ٣ مرات.',
  },

  'write:1': {
    goal: 'في آخر الدرس ده هتكتب ٣ جمل صح عن نفسك: اسمك، بلدك، وإنك تشرفت بالمعرفة.',
    diag: {
      q: 'جرّب الأول: ترتيب الجملة الإنجليزية إيه؟',
      opts: ['فعل + فاعل + باقي', 'فاعل + فعل + باقي', 'أي ترتيب'],
      a: 1,
      why: 'الإنجليزي ترتيبه ثابت: فاعل + فعل + باقي الجملة.',
    },
    parts: [
      {
        h: 'تشريح الجملة: My name is Omar',
        body: ['كل جملة إنجليزية بتبدأ بالفاعل، بعده الفعل، بعده الباقي.'],
        table: {
          head: ['الفاعل', 'الفعل', 'الباقي'],
          rows: [
            ['My name', 'is', 'Omar'],
            ['I', 'am', 'from Egypt'],
            ['She', 'is', 'my friend'],
          ],
        },
        ex: [
          { en: 'My name is Omar.', ar: 'اسمي عمر.', why: 'فاعل + is + الاسم' },
        ],
        check: {
          q: 'أنهي ترتيب صح؟',
          opts: ['Omar is my name', 'My name is Omar'],
          a: 1,
          why: 'الفاعل الأول، وبعده الفعل.',
        },
      },
      {
        h: 'الحرف الكبير والنقطة',
        body: ['أول حرف في الجملة كبير دايمًا، وفي آخر الجملة نقطة. الاسم الأول للشخص كبير كمان.'],
        ex: [
          { en: 'I am from Egypt.', ar: 'أنا من مصر.', why: 'I كبيرة، Egypt كبيرة، نقطة في الآخر' },
        ],
        check: {
          q: 'أنهي جملة مكتوبة صح؟',
          opts: ['i am from egypt', 'I am from Egypt.'],
          a: 1,
          why: 'I دايمًا كبيرة، وأسماء البلدان كبيرة، ونقطة في الآخر.',
        },
      },
      {
        h: 'التدريب: رتّب الجملة',
        body: ['رتّب الكلمات: My / name / is / Omar.'],
        ex: [
          { en: 'My name is Omar.', ar: 'اسمي عمر.', why: 'الترتيب الصح' },
        ],
        check: {
          q: 'رتّب: name / My / Omar / is',
          opts: ['My name is Omar.', 'My is name Omar.', 'Name my Omar is.'],
          a: 0,
          why: 'فاعل + فعل + باقي.',
        },
      },
    ],
    errors: [
      { bad: 'my name is omar.', good: 'My name is Omar.', why: 'حرف كبير في الأول، والاسم كبير.' },
      { bad: 'I from Egypt.', good: 'I am from Egypt.', why: 'ناقص am.' },
      { bad: 'My name Omar.', good: 'My name is Omar.', why: 'ناقص is.' },
    ],
    note: 'في الكتابة، سيب مسافة بعد النقطة قبل الجملة اللي بعدها.',
  },

  'pron:1': {
    goal: 'في آخر الدرس ده هتفرّق بين صوتين إنجليزيين بيغلط فيهم المصريين، وتنطقهم صح في كلمات شائعة.',
    diag: {
      q: 'جرّب الأول: thank و tank — إيه الفرق؟',
      opts: ['مفيش فرق', 'thank فيها صوت ث مش موجود في العربي', 'tank أطول'],
      a: 1,
      why: 'thank فيها /θ/، وطرف اللسان بين السنان.',
    },
    parts: [
      {
        h: 'صوت /θ/ زي thank',
        body: [
          'حط طرف لسانك بين سنانك العلوية والتحتية، وطلع هوا من غير صوت.',
          'ده مش «ث» العربي بالظبط، لكن قريب منه. لو حطيت لسانك على سنانك هتطلعه صح.',
        ],
        ex: [
          { en: 'thank', ar: 'أشكر', why: '/θ/ — لسانك بين سنانك' },
          { en: 'three', ar: 'تلاتة', why: '/θ/ في الأول' },
        ],
        check: {
          q: 'أنهي كلمة فيها /θ/؟',
          opts: ['tank', 'thank'],
          a: 1,
          why: 'thank فيها /θ/، tank فيها /t/ عادي.',
        },
      },
      {
        h: 'صوت /v/ زي very',
        body: [
          'الشفة التحتية بتلمس السنان العلوية، والصوت بيتهزّ. لو ملمستهمش هتطلع /f/ أو /b/.',
        ],
        ex: [
          { en: 'very', ar: 'جدًا', why: '/v/ — شفة على سنان وصوت' },
          { en: 'five', ar: 'خمسة', why: '/v/ في النص' },
        ],
        check: {
          q: 'أنهي كلمة فيها /v/؟',
          opts: ['fine', 'vine'],
          a: 1,
          why: 'vine فيها /v/، fine فيها /f/.',
        },
      },
      {
        h: 'تدريب الأذن',
        body: ['اسمع الكلمتين ورا بعض وحدد الفرق. لو مش سامع الفرق، متقدرش تنطقه.'],
        ex: [
          { en: 'see / she', ar: 'يشوف / هي', why: '/s/ مقابل /ʃ/' },
          { en: 'night / light', ar: 'ليل / نور', why: '/n/ مقابل /l/' },
        ],
        check: {
          q: 'في «she» الصوت إيه؟',
          opts: ['/s/ زي س', '/ʃ/ زي ش'],
          a: 1,
          why: 'she فيها /ʃ/ زي ش.',
        },
      },
    ],
    errors: [
      { bad: 'نطق thank بـ /t/', good: 'thank بـ /θ/', why: 'لسانك لازم يبان بين سنانك.' },
      { bad: 'نطق very بـ /f/', good: 'very بـ /v/ مع اهتزاز', why: 'الصوت لازم يتهزّ.' },
    ],
    note: 'النطق بيتحسن بالتكرار المسموع، مش بالشرح. اسمع الكلمة ٣ مرات وكررها بصوت عالي.',
  },

  'speak:1': {
    goal: 'في آخر الدرس ده هتقدر تعرّف بنفسك وتسأل حد اسمه وترد على السؤال عن حالك، في ٣ جمل.',
    diag: {
      q: 'جرّب الأول: عايز تعرّف بنفسك، تبدأ بإيه؟',
      opts: ['My name is …', 'I am fine', 'Good night'],
      a: 0,
      why: 'التعريف بالنفس بيبدأ بالاسم.',
    },
    parts: [
      {
        h: 'الموقف: أول مرة تقابل حد',
        body: [
          'الموقف بيتكون من ٣ خطوات: تحية، تعريف بالاسم، جملة ودّية.',
          'مش محتاج جمل طويلة. جملة قصيرة صح أحسن من جملة طويلة غلط.',
        ],
        ex: [
          { en: "Hi, I'm Omar.", ar: 'هاي، أنا عمر.', why: 'تحية + اسم' },
          { en: 'Nice to meet you.', ar: 'تشرفت بمعرفتك.', why: 'جملة ودّية بعد التعريف' },
        ],
        check: {
          q: 'إيه الترتيب الطبيعي؟',
          opts: ['تحية → اسم → nice to meet you', 'nice to meet you → تحية → اسم'],
          a: 0,
          why: 'التحية الأول، وبعدها التعريف، وبعدها الجملة الودّية.',
        },
      },
      {
        h: 'جمل نموذجية',
        table: {
          head: ['الموقف', 'تقول إيه'],
          rows: [
            ['تعريف بنفسك', "Hi, I'm Omar."],
            ['تسأل عن الاسم', "What's your name?"],
            ['تسأل عن الحال', 'How are you?'],
            ['ترد', "I'm fine, thank you. And you?"],
            ['مش فاهم', 'Sorry, can you repeat that?'],
          ],
        },
        ex: [
          { en: 'Sorry, can you repeat that?', ar: 'آسف، تقدر تعيد؟', why: 'أهم جملة لما متسمعش' },
        ],
        check: {
          q: 'مفهمتش اللي حد قاله، تقول إيه؟',
          opts: ['Sorry, can you repeat that?', 'Good night.'],
          a: 0,
          why: 'طلب الإعادة مؤدب ومفيد أكتر من السكوت.',
        },
      },
      {
        h: 'إزاي تتكلم من غير توتر',
        body: [
          'ابدأ بجملة واحدة بس، وبعدها زوّد. الكلام بيتبني بالاستخدام.',
          'سجّل نفسك واسمع. هتلاحظ لو النطق محتاج تعديل أسرع من أي شرح.',
        ],
        ex: [
          { en: "Hi, I'm Omar. I'm from Egypt.", ar: 'هاي، أنا عمر. أنا من مصر.', why: 'جملتين كفاية للبداية' },
        ],
        check: {
          q: 'أحسن بداية للكلام؟',
          opts: ['جملة قصيرة صح', 'جملة طويلة وفيها كلمات مش متأكد منها'],
          a: 0,
          why: 'القصير الصح بيبني الثقة.',
        },
      },
    ],
    errors: [
      { bad: 'I Omar.', good: "I'm Omar.", why: 'لازم am.' },
      { bad: 'What your name?', good: "What's your name?", why: 'ناقص is.' },
    ],
    note: 'الـ I\'m بتنطق كلمة واحدة /aɪm/. لو قلت I am ببطء في الكلام العادي هتبان غريبة.',
  },
});
/* ================= مولّد شرح المهارات لكل الوحدات =================
   بيبني خطوات الشرح من محتوى الوحدة نفسه (نص القراءة، جمل الاستماع،
   نماذج الكتابة، أزواج النطق، مواقف التحدث، كلمات الوحدة).
   اليدوي (GUIDE) بياخد الأولوية لو موجود.
*/
const SKG_CACHE = {};

function skGuideKey(k, id) { return k + ':' + id; }

function autoSkillGuide(k, id) {
  const key = skGuideKey(k, id);
  if (SKG_CACHE[key]) return SKG_CACHE[key];
  const u = UNITS_N[+id];
  if (!u) return null;
  const c = contentOf(u);
  let G = null;

  if (k === 'word') {
    const ws = unitWords(u);
    if (ws.length < 4) return null;
    const cards = ws.slice(0, 12);
    const parts = [];
    for (let i = 0; i < cards.length; i += 4) {
      const grp = cards.slice(i, i + 4);
      parts.push({
        h: i === 0 ? 'كروت الكلمات' : 'كلمات كمان',
        body: ['كل كارت فيه الكلمة ومعناها ونطقها، ودوس على أيقونة الصوت تسمعها.'],
        ex: grp.map((w) => ({ en: w.en, ar: w.ar + ((PRON_VISIBLE && w.pr) ? ' · ' + w.pr : ''), why: 'من كلمات الوحدة' })),
        check: i === 0 ? {
          q: `إيه معنى «${grp[0].en}»؟`,
          opts: [grp[0].ar, ...ws.filter((x) => x.en !== grp[0].en).slice(0, 2).map((x) => x.ar)],
          a: 0,
          why: `${grp[0].en} = ${grp[0].ar}.`,
        } : null,
      });
    }
    G = {
      goal: `في آخر الدرس ده هتعرف تستخدم ${cnt(ws.length, 'word')} من «${u.title}» في جمل، مش تحفظها لوحدها.`,
      diag: {
        q: 'إزاي تثبت الكلمة في دماغك؟',
        opts: ['كلمة ومعناها بس', 'كلمة ومعناها وجملة من حياتك'],
        a: 1,
        why: 'الربط بجملة هو اللي بيثبت الكلمة.',
      },
      parts,
      errors: [{ bad: 'حفظ الكلمة لوحدها', good: 'حفظها جوه جملة', why: 'الكلمة في سياق بتفضل أطول.' }],
      note: 'دوس على أيقونة الصوت وكرر وراها بصوت عالي. النطق جزء من الكلمة.',
    };
  } else if (k === 'read' && c && c.read) {
    const r = c.read;
    G = {
      goal: `في آخر الدرس ده هتقرا نص «${r.title || u.title}» وتجيب منه المعلومات المطلوبة من غير ترجمة كلمة بكلمة.`,
      diag: {
        q: 'قبل ما تقرا، بتعمل إيه؟',
        opts: ['تترجم كل كلمة', 'تحدد بتدور على إيه'],
        a: 1,
        why: 'تحديد الهدف بيخلي القراءة أسرع وأدق.',
      },
      parts: [
        {
          h: 'استراتيجية القراءة',
          body: [
            'اقرا النص مرة كاملة من غير توقف، وبعدها ارجع للأسئلة.',
            'لو كلمة مش مفهومة، كمّل. المعنى بيبان من الجملة اللي حواليها.',
          ],
          ex: (function () {
            const sents = (r.text || '').split(/(?<=[.!?])\s+/).filter(Boolean);
            const gl = (r.gloss || []).map((g) => String(g[0]).toLowerCase());
            const withGloss = sents.filter((x) => gl.some((w) => x.toLowerCase().indexOf(w) >= 0));
            const pickS = withGloss[0] || sents[1] || sents[0] || '';
            return pickS ? [{ en: pickS.trim(), ar: 'جملة من نص الدرس', why: 'من نص الوحدة نفسها' }] : [];
          })(),
          check: { q: 'أول حاجة تعملها؟', opts: ['تقرا النص كامل', 'تترجم كل كلمة'], a: 0, why: 'القراءة الكاملة الأول بتديك الصورة.' },
        },
        {
          h: 'النص',
          body: (r.text || '').split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 6),
          ex: [],
          check: null,
        },
        {
          h: 'كلمات مساعدة',
          table: { head: ['الكلمة', 'المعنى'], rows: (r.gloss || []).slice(0, 8) },
          body: ['دي الكلمات اللي ممكن توقفك في النص.'],
          check: (r.gloss && r.gloss[0]) ? {
            q: `إيه معنى «${r.gloss[0][0]}»؟`,
            opts: [r.gloss[0][1], ...(r.gloss.slice(1, 3).map((g) => g[1]))],
            a: 0,
            why: `${r.gloss[0][0]} = ${r.gloss[0][1]}.`,
          } : null,
        },
      ],
      note: 'القراءة السريعة مهارة بتتحسن بالوقت. ابدأ بالنص مرة واحدة بس في اليوم.',
    };
  } else if (k === 'listen' && c && c.listen) {
    const items = (c.listen.items || []).slice(0, 6);
    G = {
      goal: 'في آخر الدرس ده هتسمع جمل قصيرة وتجيب منها المعلومة من أول أو تاني مرة سماع.',
      diag: { q: 'أول مرة تسمع، بتركز على إيه؟', opts: ['كل كلمة', 'الكلمات المهمة'], a: 1, why: 'الكلمات المفتاحية هي اللي بتوصل المعنى.' },
      parts: [
        {
          h: 'استراتيجية: اسمع مرتين',
          body: ['المرة الأولى للفكرة العامة، والتانية للتفصيلة اللي السؤال عنها.'],
          ex: items[0] ? [{ en: items[0].say, ar: items[0].why || '', why: 'جملة من الدرس' }] : [],
          check: { q: 'لو مش فاهم كلمة، تعمل إيه؟', opts: ['توقف', 'تكمّل وترجع لها في المرة التانية'], a: 1, why: 'الوقوف بيضيع الجملة.' },
        },
        {
          h: 'الجمل اللي هتسمعها',
          table: { head: ['الجملة', 'ملاحظة'], rows: items.map((it) => [it.say, it.why || '']) },
          body: ['اسمع كل جملة وكررها قبل ما تحل.'],
          check: null,
        },
      ],
      note: 'لو محتاج تسمع ٣ مرات، عادي. الاستماع بيتحسن بالتكرار مش بالسرعة.',
    };
  } else if (k === 'write' && c && c.write) {
    const items = (c.write.items || []).slice(0, 5);
    const orders = items.filter((x) => x.kind === 'order').slice(0, 3);
    const fills = items.filter((x) => x.kind === 'fill').slice(0, 3);
    G = {
      goal: 'في آخر الدرس ده هتكتب جمل صح بترتيب إنجليزي سليم، من غير كتابة حرة.',
      diag: { q: 'ترتيب الجملة الإنجليزية؟', opts: ['فاعل + فعل + باقي', 'فعل + فاعل + باقي'], a: 0, why: 'الفاعل الأول دايمًا.' },
      parts: [
        {
          h: 'ترتيب الجملة',
          body: ['فاعل، بعده فعل، بعده باقي الجملة. وأول حرف كبير وآخر الجملة نقطة.'],
          ex: orders.map((o) => ({ en: o.a, ar: o.ar, why: 'الترتيب الصح' })),
          check: orders[0] ? {
            q: 'أنهي ترتيب صح؟',
            opts: [orders[0].a, orders[0].words.slice().reverse().join(' ')],
            a: 0,
            why: 'فاعل + فعل + باقي.',
          } : null,
        },
        {
          h: 'كلمات بتكمّل الجملة',
          body: ['في الفراغات، اختار الكلمة اللي تخلي الجملة معنى كامل.'],
          ex: fills.map((f) => ({ en: (f.before || '') + (f.opts[f.a] || '') + (f.after || ''), ar: f.ar || '', why: f.why || '' })),
          check: fills[0] ? {
            q: 'اختار الكلمة الصح.',
            opts: [fills[0].opts[fills[0].a], ...fills[0].opts.filter((o, i) => i !== fills[0].a).slice(0, 2)],
            a: 0,
            why: fills[0].why || '',
          } : null,
        },
      ],
      note: 'اكتب الجملة بإيدك مرة واحدة على الأقل. الكتابة بتثبت أكتر من القراءة.',
    };
  } else if (k === 'pron' && c && c.pron) {
    const items = (c.pron.items || []).slice(0, 4);
    G = {
      goal: 'في آخر الدرس ده هتفرّق بين صوتين متشابهين وتنطقهم صح في كلمات شائعة.',
      diag: { q: 'إزاي تحسّن نطقك؟', opts: ['تسمع وتكرر بصوت عالي', 'تقرا الشرح بس'], a: 0, why: 'النطق مهارة عضلية، بتتحسن بالتكرار.' },
      parts: items.map((it) => ({
        h: 'فرق الصوت: ' + it.opts.join(' / '),
        body: [it.tip || ''],
        ex: it.opts.map((o) => ({ en: o, ar: '', why: 'اسمع الفرق' })),
        check: {
          q: 'أنهي كلمة سمعتها في الدرس؟',
          opts: it.opts,
          a: 0,
          why: it.tip || '',
        },
      })),
      note: 'دوس على الكلمة وكررها ٣ مرات بصوت عالي. لو مش سامع الفرق، متقدرش تنطقه.',
    };
  } else if (k === 'speak' && c && c.speak) {
    const items = (c.speak.items || []).slice(0, 4);
    G = {
      goal: 'في آخر الدرس ده هتقدر ترد في موقف حقيقي بجملة كاملة صح.',
      diag: { q: 'أحسن بداية للكلام؟', opts: ['جملة قصيرة صح', 'جملة طويلة ومش متأكد منها'], a: 0, why: 'القصير الصح بيبني الثقة.' },
      parts: [
        {
          h: 'الموقف',
          body: [items[0] ? items[0].q : 'موقف من مواقف الوحدة.'],
          ex: items.slice(0, 2).map((it) => ({ en: it.model, ar: it.ar || '', why: it.tip || 'نموذج الإجابة' })),
          check: items[0] ? {
            q: 'إيه الجملة المناسبة؟',
            opts: [items[0].model, items[1] ? items[1].model : 'Good night.'],
            a: 0,
            why: items[0].tip || '',
          } : null,
        },
        {
          h: 'جمل نموذجية',
          table: { head: ['الموقف', 'تقول إيه'], rows: items.map((it) => [it.q, it.model]) },
          body: ['اسمع النموذج، بعدها قول نسختك.'],
          check: null,
        },
      ],
      note: 'سجّل نفسك واسمع. هتلاقي الفرق أسرع من أي شرح.',
    };
  }

  if (!G && c) {
    G = {
      goal: 'الشرح الكامل للدرس ده قيد الإنشاء.',
      diag: null,
      parts: [{
        h: 'قيد الإنشاء',
        body: ['محتوى الشرح للدرس ده لسه بيتكتب. تقدر تتمرن على الدرس من زرار «اختبرني» دلوقتي.'],
        ex: [],
        check: null,
      }],
      note: '',
    };
  }
  if (G) SKG_CACHE[key] = G;
  return G;
}

function gGuideFor(k, id) {
  const key = k === 'grammar' ? id : k + ':' + id;
  return GUIDE[key] || (k === 'grammar' ? null : autoSkillGuide(k, id));
}
/* ================= اختبار القواعد بأنواع مختلفة =================
   مش اختيار من متعدد بس: تكميل، ترتيب كلمات، سماع وتحديد، ترجمة، و«أنهي جملة صح».
   كل الأنواع بتتولد من نفس مولّد الدرس، فمفيش سؤال من برّه الدرس.
*/
function gAllEx(id) {
  const G = GUIDE[id];
  const out = [];
  if (G && G.parts) G.parts.forEach((p) => (p.ex || []).forEach((x) => { if (x.en && x.ar) out.push(x); }));
  if (G && G.errors) G.errors.forEach((e) => { if (e.good) out.push({ en: e.good, ar: e.why || '' }); });
  return out;
}
function gShuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
function gClean(s) { return String(s).replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(); }

function gMakeFill(base) {
  const q = gClean(base.q);
  const k = q.indexOf('___');
  if (k < 0) return null;
  const before = q.slice(0, k).trim() + ' ';
  let after = ' ' + q.slice(k + 3).trim();
  /* لو الفراغ في آخر الجملة، مفيش مسافة قبل علامة الترقيم */
  if (/^[.!?]/.test(after.trim())) after = after.trim();
  return {
    kind: 'fill', sec: 'grammar',
    before: before,
    after: after,
    opts: base.opts.slice(), a: base.a,
    why: base.why,
  };
}
function gMakeOrder(base) {
  const q = gClean(base.q);
  if (q.indexOf('___') >= 0) return null;
  const sentence = base.opts[base.a];
  if (!/^[A-Za-z]/.test(sentence)) return null;
  const words = sentence.replace(/[.!?]$/, '').split(/\s+/).filter(Boolean);
  if (words.length < 3 || words.length > 8) return null;
  return {
    kind: 'order', sec: 'grammar',
    ar: 'رتّب الجملة',
    words: gShuffle(words),
    a: words.join(' '),
    why: base.why,
  };
}
function gMakeListen(base) {
  const sentence = base.opts[base.a];
  if (!/^[A-Za-z]/.test(sentence) || sentence.length > 60) return null;
  return {
    kind: 'listen', sec: 'grammar',
    say: sentence,
    q: 'اسمع واختار الجملة اللي سمعتها',
    opts: base.opts.slice(), a: base.a,
    why: base.why,
  };
}
function gMakeTranslate(id, base) {
  const ex = gAllEx(id).filter((x) => x.ar && x.ar.length > 1);
  if (ex.length < 4) return null;
  const pickEx = ex[Math.floor(Math.random() * ex.length)];
  const others = gShuffle(ex.filter((x) => x.ar !== pickEx.ar)).slice(0, 3).map((x) => x.ar);
  if (others.length < 3) return null;
  const opts = gShuffle([pickEx.ar, ...others]);
  return {
    kind: 'mcq', sec: 'grammar',
    q: `«${pickEx.en}» معناها إيه؟`,
    opts: opts, a: opts.indexOf(pickEx.ar),
    why: 'من أمثلة الدرس نفسه.',
  };
}

function buildLessonRun(id, count) {
  const L = gLesson(id);
  if (!L) return null;
  const n = count || 8;
  const buckets = { mcq: [], fill: [], order: [], listen: [], tr: [] };
  const seen = {};
  const add = (b, s) => {
    if (!s) return;
    const k = String(s.q || '') + '|' + String(s.opts ? s.opts[s.a] : s.a);
    if (seen[k]) return;
    seen[k] = 1; buckets[b].push(s);
  };
  let tries = 0;
  while ((buckets.mcq.length < 3 || buckets.fill.length < 2 || buckets.order.length < 2 || buckets.listen.length < 1 || buckets.tr.length < 1) && tries < 120) {
    tries++;
    const base = L.gen();
    add('mcq', base);
    add('fill', gMakeFill(base));
    add('order', gMakeOrder(base));
    add('listen', gMakeListen(base));
    add('tr', gMakeTranslate(id, base));
  }
  const take = (b, k) => buckets[b].slice(0, k);
  let steps = [].concat(take('mcq', 2), take('fill', 2), take('order', 2), take('listen', 1), take('tr', 1));
  let t2 = 0;
  while (steps.length < n && t2 < 80) { t2++; const b = L.gen(); const k = String(b.q); if (seen[k]) continue; seen[k] = 1; steps.push(b); }
  return { kind: 'lesson', sk: 'grammar', lesson: id, u: nextUnit(), steps: gShuffle(steps).slice(0, n), i: 0, ok: 0, picked: null, built: [], done: false };
}
/* ================= الحكاية — رواية متسلسلة ================= */
/* ١٥ حلقة: الحلقة ١ تفتح بعد الوحدة ١، وبعدها حلقة كل ٣ وحدات */
const STORY = [
  {
    n: 1, title: 'أول يوم في القاهرة', unlock: 1,
    text: "My name is Youssef. I am nineteen years old and I live in Cairo with my family. Today is my first day at a new school. I get up at six o'clock. I eat bread and cheese, and I drink tea. My mother says, \"Good luck!\" I walk to the bus stop. The bus is full, so I stand near the door. A man asks me, \"Are you a student?\" I say, \"Yes, I am.\" He smiles and says, \"Me too. My name is Karim.\" We talk about our school and our teachers. Karim is friendly and funny. When we arrive, we are not late.",
    gloss: [['name', 'اسم'], ['nineteen', 'تسعتاشر'], ['live', 'يعيش / يسكن'], ['with', 'مع / ب'], ['family', 'العيلة'], ['today', 'النهاردة']],
    q: [
      { t: 'main', q: 'الحلقة كلها بتتكلم عن إيه؟', opts: ['أول يوم ليوسف في مدرسة جديدة', 'رحلة يوسف للساحل', 'امتحان صعب'], a: 0 },
      { t: 'detail', q: 'بيوسف بيروح المدرسة إزاي؟', opts: ['بالأتوبيس', 'مشي', 'بالعربية'], a: 0 },
      { t: 'word', q: 'كلمة «full» في الحلقة معناها إيه؟', opts: ['مليان', 'فاضي', 'سريع'], a: 0 },
      { t: 'infer', q: 'من كلام كريم نقدر نقول إنه…', opts: ['ودود وبيحب يتكلم', 'غاضب وهادي', 'خايف من المدرسة'], a: 0 }
    ]
  },
  {
    n: 2, title: 'صاحب جديد', unlock: 4,
    text: "Karim and I sit together in the classroom. Our teacher is Mrs Mona. She teaches English. She writes her name on the board and asks, \"Who wants to read?\" Nobody answers. Then Karim raises his hand and reads a short story. His English is good. After the lesson, we eat our sandwiches in the garden. Karim tells me about his family. He has two brothers and one sister. His father works in a bank and his mother is a doctor. \"Do you like football?\" he asks. \"Yes, but I am not a good player,\" I say. He laughs. \"That is not a problem. We can practise together.\"",
    gloss: [['together', 'مع بعض'], ['classroom', 'فصل (الأوضة)'], ['teacher', 'مدرس'], ['english', 'إنجليزي'], ['name', 'اسم'], ['read', 'يقرأ']],
    q: [
      { t: 'detail', q: 'المدرّسة بتدرّس إيه؟', opts: ['إنجليزي', 'رياضيات', 'تاريخ'], a: 0 },
      { t: 'main', q: 'الحلقة عن إيه؟', opts: ['صداقة يوسف وكريم في المدرسة', 'امتحان اللغة', 'سفر كريم'], a: 0 },
      { t: 'infer', q: 'كريم لما ضحك، ده معناه إنه…', opts: ['متفهم ومش بيتريق', 'زعلان', 'مش مهتم'], a: 0 },
      { t: 'word', q: '«raises his hand» معناها…', opts: ['يرفع إيده', 'ينزل إيده', 'يغسل إيده'], a: 0 }
    ]
  },
  {
    n: 3, title: 'الكورة بعد المدرسة', unlock: 7,
    text: "On Thursday we do not have lessons in the afternoon. Karim takes his ball and we go to a small park near the school. Some boys play there every day. We join them. I am slow, and the other team scores two goals. I feel sad. Karim comes to me and says, \"Look at the goal, not at your feet.\" I try again. This time I run fast and I kick the ball. It goes in! Everyone shouts. After the game we sit under a tree and drink water. \"You see?\" says Karim. \"You only need practice.\" I go home tired but very happy.",
    gloss: [['thursday', 'الخميس'], ['have', 'عنده / يملك'], ['afternoon', 'بعد الضهر'], ['ball', 'كورة'], ['small', 'صغير'], ['park', 'جنينة عامة']],
    q: [
      { t: 'main', q: 'إيه اللي اتغير في الحلقة؟', opts: ['يوسف سجل هدف بعد ما كان بطيء', 'يوسف ساب المدرسة', 'كريم ساب الفريق'], a: 0 },
      { t: 'detail', q: 'كريم قال ليوسف يبص على إيه؟', opts: ['على المرمى', 'على قدمه', 'على الكورة بس'], a: 0 },
      { t: 'word', q: '«tired» معناها…', opts: ['تعبان', 'مبسوط', 'جوعان'], a: 0 },
      { t: 'infer', q: 'يوسف رجع البيت مبسوط ليه؟', opts: ['لأنه جرب تاني ونجح', 'لأنه كسب فلوس', 'لأنه مبارة اتلغت'], a: 0 }
    ]
  },
  {
    n: 4, title: 'المكتبة والكتاب', unlock: 10,
    text: "Our teacher gives us homework: read a short book and write about it. I go to the school library. There are many books, but I do not know which one to choose. A girl is standing near the shelf. Her name is Salma. \"Try this one,\" she says. \"It is about a boy who travels to another country.\" The book is small, only sixty pages. I read ten pages at home. Some words are new for me, so I write them in my notebook. In the morning I tell Salma, \"I like the story.\" She smiles. \"When you finish it, we can talk about the end.\"",
    gloss: [['teacher', 'مدرس'], ['homework', 'واجب'], ['read', 'يقرأ'], ['short', 'قصير'], ['book', 'كتاب'], ['write', 'يكتب']],
    q: [
      { t: 'detail', q: 'الوظيفة كانت إيه؟', opts: ['يقرا كتاب ويكتب عنه', 'يكتب قصة من دماغه', 'يحفظ عشر كلمات'], a: 0 },
      { t: 'word', q: '«shelf» معناها…', opts: ['رف', 'شباك', 'باب'], a: 0 },
      { t: 'main', q: 'الحلقة بتحكي عن إيه؟', opts: ['يوسف بيلاقي كتاب بمساعدة سلمى', 'يوسف بيسافر', 'سلمى بتغيّر المدرسة'], a: 0 },
      { t: 'infer', q: 'يوسف بيكتب الكلمات الجديدة ليه؟', opts: ['عشان يتعلمها ويفتكرها', 'عشان يعرضها على المدرّسة بس', 'عشان يديها لسلمى'], a: 0 }
    ]
  },
  {
    n: 5, title: 'يوم صعب', unlock: 13,
    text: "On Sunday I wake up late. My alarm clock does not work, so I run to the bus stop without breakfast. The bus is late too. When I arrive at school, the door of the classroom is closed. I wait outside. Mrs Mona opens the door and says, \"Youssef, the test starts in five minutes.\" My face goes red. I did not study for the test. I open my notebook and read quickly. The test is difficult, but I remember many words from my notebook. After the test, Karim says, \"How was it?\" \"Not perfect,\" I say, \"but not terrible.\" He smiles. \"Next time, put two alarms.\"",
    gloss: [['sunday', 'الحد'], ['wake', 'يصحى / يصحي'], ['late', 'متأخر'], ['clock', 'ساعة (حيطة)'], ['work', 'شغل / يشتغل'], ['stop', 'يقف / يوقف']],
    q: [
      { t: 'main', q: 'المشكلة الأساسية في الحلقة إيه؟', opts: ['يوسف صحي متأخر وكان عنده اختبار', 'يوسف نسي كتابه', 'المدرّسة مرضت'], a: 0 },
      { t: 'detail', q: 'الاختبار كان بعد كام دقيقة من فتح الباب؟', opts: ['خمسة', 'عشرة', 'نص ساعة'], a: 0 },
      { t: 'word', q: '«difficult» عكسها…', opts: ['easy', 'long', 'full'], a: 0 },
      { t: 'infer', q: 'كريم قال «حطّ منبهين» يعني…', opts: ['بينصحه بطريقة ودودة', 'بيتريق عليه', 'بيطلب منه حاجة'], a: 0 }
    ]
  },

  {
    n: 6, title: 'عزومة عند كريم', unlock: 16,
    text: "Karim says, \"Come to my house after school. My mother is making lunch.\" I am a little shy, but I say yes. His house is near the school. His mother opens the door and smiles. \"Welcome, Youssef.\" The flat is small and warm. We sit on the floor and eat rice, chicken and salad. His little sister brings tea. Karim shows me his room. There is a football, two books and a photo of his father. We talk about school and football. At five o'clock I say, \"Thank you for the food. I have to go home.\" His mother says, \"Come again soon.\"",
    gloss: [['house', 'بيت'], ['shy', 'خجول'], ['welcome', 'أهلاً بك'], ['flat', 'شقة'], ['bring', 'يجيب / يحضر'], ['again', 'تاني / مرة أخرى']],
    q: [
      { t: 'main', q: 'الحلقة بتتكلم عن إيه؟', opts: ['يوسف بيتغدى عند كريم ويتعرف على بيته', 'يوسف راح المدرسة متأخر', 'يوسف اشترى كورة'], a: 0 },
      { t: 'detail', q: 'كريم وراه يوسف في أوضته إيه؟', opts: ['كورة وكتابين وصورة', 'لاب توب وتليفون', 'كتاب واحد بس'], a: 0 },
      { t: 'short', q: 'إيه الأكل اللي أكلوه؟ (اكتب كلمة أو كلمتين)', hint: 'اكتب بالإنجليزي — كلمة واحدة تكفي', keys: ['rice', 'chicken', 'salad'], model: 'Rice, chicken and salad.' },
      { t: 'prod', q: 'اكتب جملة عن نفسك: إيه الأكل اللي بتحبه في البيت؟ استخدم like.', hint: 'اكتب جملة كاملة بالإنجليزي فيها like', keys: ['like'], model: 'I like rice and chicken at home.' }
    ]
  },
  {
    n: 7, title: 'يوم في السوق', unlock: 19,
    text: "On Friday my mother says, \"We need fruit and bread.\" We walk to the market. The market is very busy. A man sells oranges, bananas and apples. My mother asks, \"How much are the bananas?\" He says, \"Ten pounds a kilo.\" She buys two kilos. Then she buys bread and some eggs. I carry the bag. It is heavy. Near the door a boy sells cold water. I am hot and thirsty, so I buy one bottle for two pounds. My mother says, \"Next time bring your own water.\" We walk home slowly.",
    gloss: [['market', 'سوق'], ['busy', 'مزدحم'], ['kilo', 'كيلو'], ['heavy', 'تقيل'], ['thirsty', 'عطشان'], ['bottle', 'إزازة']],
    q: [
      { t: 'main', q: 'راحوا السوق ليه؟', opts: ['عشان يشتروا فاكهة وعيش', 'عشان يشتروا هدوم', 'عشان يزوروا حد'], a: 0 },
      { t: 'detail', q: 'المية بكام؟', opts: ['اتنين جنيه', 'عشرة جنيه', 'خمسة جنيه'], a: 0 },
      { t: 'short', q: 'اشتروا كام كيلو موز؟ (اكتب رقم أو كلمة)', hint: 'اكتب بالإنجليزي', keys: ['two', '2', 'اتنين'], model: 'Two kilos.' },
      { t: 'prod', q: 'اكتب جملة: بتشتري إيه من السوق عادة؟ استخدم buy.', hint: 'اكتب جملة كاملة فيها buy', keys: ['buy'], model: 'I buy bread and fruit from the market.' }
    ]
  },
  {
    n: 8, title: 'القطر للساحل', unlock: 22,
    text: "Karim's father has a friend in Alexandria. He gives us two tickets for the train. On Saturday we go to the station early. The train is long and blue. We find our seats near the window. A man comes and asks, \"Is this seat free?\" \"Yes, please sit down,\" Karim says. The train starts. I look out of the window. I see green fields, small houses and a river. After two hours the train stops. We are in Alexandria. The air is different here. It smells of the sea. Karim smiles and says, \"Welcome to the sea, Youssef.\"",
    gloss: [['ticket', 'تذكرة'], ['station', 'محطة'], ['seat', 'مقعد'], ['field', 'حقل'], ['air', 'هوا'], ['sea', 'بحر']],
    q: [
      { t: 'main', q: 'راحوا إسكندرية إزاي؟', opts: ['بالقطر', 'بالأتوبيس', 'بالعربية'], a: 0 },
      { t: 'detail', q: 'قعدوا فين في القطر؟', opts: ['جنب الشباك', 'جنب الباب', 'في الآخر'], a: 0 },
      { t: 'short', q: 'الرحلة خدت قد إيه؟', hint: 'اكتب المدة بالإنجليزي', keys: ['two hours', '2 hours', 'ساعتين'], model: 'Two hours.' },
      { t: 'prod', q: 'اكتب جملة عن سفر بتحبه أو نفسك تعمله. استخدم want أو like.', hint: 'جملة كاملة بالإنجليزي', keys: ['want', 'like'], model: 'I want to travel to Alexandria by train.' }
    ]
  },
  {
    n: 9, title: 'في البحر', unlock: 25,
    text: "In the morning we walk to the beach. The sand is warm and the water is blue. Many children are swimming and laughing. I cannot swim well, so I stay near the beach. Karim says, \"Do not be afraid. The water is not deep here.\" I go in slowly. The water is cold at first, then nice. We play with a ball in the water. After an hour we are hungry. We buy fish, bread and lemon. We eat under an umbrella. The sun is strong. Karim sleeps for ten minutes. I look at the sea and think, \"This is a good day.\"",
    gloss: [['beach', 'شاطئ'], ['sand', 'رمل'], ['deep', 'عميق'], ['afraid', 'خايف'], ['umbrella', 'شمسية'], ['strong', 'قوي']],
    q: [
      { t: 'main', q: 'يوسف عمل إيه في البحر؟', opts: ['دخل المية بالراحة واتعلم وهو خايف شوية', 'كان بيعوم بسرعة من الأول', 'قعد على الرمل بس'], a: 0 },
      { t: 'detail', q: 'أكلوا إيه؟', opts: ['سمك وعيش وليمون', 'فراخ ورز', 'فاكهة بس'], a: 0 },
      { t: 'short', q: 'كريم نام قد إيه؟', hint: 'اكتب المدة', keys: ['ten minutes', '10 minutes', 'عشر دقايق'], model: 'Ten minutes.' },
      { t: 'prod', q: 'اكتب جملة عن حاجة بتخاف منها أو مش بتعرف تعملها. استخدم can not أو afraid.', hint: 'جملة كاملة بالإنجليزي', keys: ['can', 'afraid'], model: 'I can not swim well, but I am not afraid of water.' }
    ]
  },
  {
    n: 10, title: 'رجعنا القاهرة', unlock: 28,
    text: "We come back to Cairo in the evening. My legs are tired and my bag is full of sand. My mother opens the door. \"You are late!\" she says, but she is smiling. I tell her about the sea, the fish and the train. She listens and makes tea. \"Next time I will come with you,\" she says. My father asks, \"Did you spend a lot of money?\" \"No, Baba. Only the food.\" He laughs. I go to my room. My bed feels very soft. Before I sleep, I write three new words in my notebook: beach, deep and umbrella.",
    gloss: [['evening', 'مسا'], ['tired', 'تعبان'], ['full', 'مليان'], ['tell', 'يحكي'], ['spend', 'يصرف'], ['soft', 'طري / ناعم']],
    q: [
      { t: 'main', q: 'الحلقة بتتكلم عن إيه؟', opts: ['رجوع يوسف البيت وحكايته لأمه', 'مشكلة في القطر', 'يوم دراسة صعب'], a: 0 },
      { t: 'detail', q: 'كتب في النوتة كام كلمة جديدة؟', opts: ['تلاتة', 'اتنين', 'خمسة'], a: 0 },
      { t: 'short', q: 'كتب إيه في النوتة؟ (اكتب كلمة واحدة على الأقل)', hint: 'اكتب كلمة من الكلمات اللي كتبها', keys: ['beach', 'deep', 'umbrella'], model: 'Beach, deep and umbrella.' },
      { t: 'prod', q: 'اكتب جملة واحدة: حاجة عملتها النهاردة.', hint: 'جملة واحدة قصيرة وفيها فعل في الماضي', keys: ['i'], model: 'Today I studied English.' }
    ]
  },
];

const STORY_STEP = 3;   // حلقة كل ٣ وحدات بعد الأولى
function storyNeed(n) { return n === 1 ? 1 : STORY_STEP * (n - 1) + 1; }
function storyIsOpen(n) { return passedCount() >= storyNeed(n); }
function storyDone(n) { return !!(S.story && S.story.done && S.story.done[n]); }
function storyScore(n) { return S.story && S.story.scores ? (S.story.scores[n] || 0) : 0; }
function storyNext() { for (let i = 0; i < STORY.length; i++) { const e = STORY[i]; if (storyIsOpen(e.n) && !storyDone(e.n)) return e; } return null; }

let SEP = null; // حالة الحلقة المفتوحة

function screenStory() {
  const next = storyNext();
  return `<div class="screen">
    <div class="between" style="margin-bottom:6px">
      <div><p class="h1">الحكاية</p><p class="sub">رواية قصيرة عن يوسف في القاهرة — حلقة كل ٣ وحدات</p></div>
      <button class="spk" data-go="home" aria-label="رجوع">${ico('chev', 18, 'transform:scaleX(-1)')}</button>
    </div>
    ${next ? `<button class="btn primary full" style="margin-top:10px;padding:16px" data-story="${next.n}">${ico('book', 16)} اقرا الحلقة ${fmt(next.n)} — ${next.title}</button>` : ''}
    <div class="card" style="padding:8px;margin-top:12px">
      ${STORY.map((e) => {
        const open = storyIsOpen(e.n), done = storyDone(e.n), sc = storyScore(e.n);
        return `<button class="wrow ${done ? 'is-done' : ''}" data-story="${open ? e.n : ''}" ${open ? '' : 'disabled'} style="width:100%;text-align:right;opacity:${open ? 1 : .55}">
          <div class="l" style="min-width:0">
            <div class="en" style="font-size:14px">الحلقة ${fmt(e.n)} · ${e.title}</div>
            <div class="ar">${open ? (done ? `خلصتها · ${fmt(sc)}٪` : 'مفتوحة') : `تفتح بعد الوحدة ${fmt(storyNeed(e.n))}`}</div>
          </div>
          <span class="lico" style="width:34px;height:34px;${done ? 'background:rgba(45,225,168,.22);color:#0d7a58' : ''}">${done ? ico('check', 16) : open ? ico('chev', 14) : ico('lock', 14)}</span>
        </button>`;
      }).join('')}
    </div>
  </div>`;
}

function screenStoryEp(n) {
  const e = STORY.filter((x) => x.n === n)[0];
  if (!e) return screenStory();
  if (!SEP || SEP.n !== n) SEP = { n: n, phase: 'read', qi: 0, picked: null, ok: 0, gloss: null, typed: '' };
  if (SEP.phase === 'read') {
    return `<div class="screen">
      <div class="between" style="margin-bottom:8px">
        <button class="backbtn" data-go="story">${ico('chev', 15)} الحكاية</button>
        <span class="kbd">حلقة ${fmt(n)} من ${fmt(STORY.length)}</span>
      </div>
      <p class="h1" style="font-size:20px">${e.title}</p>
      <div class="card" style="padding:16px;margin-top:10px">
        <p class="storytx" dir="ltr">${storyTextHtml(e)}</p>
      </div>
      ${SEP.gloss ? `<div class="card" style="padding:12px;margin-top:10px"><b style="font-size:13px">${SEP.gloss.w}</b><div class="kbd" style="margin-top:4px">${SEP.gloss.ar}</div></div>` : ''}
      <div class="row" style="gap:8px;margin-top:12px">
        <button class="btn ghost full" data-storysay="${n}">${ico('vol', 16)} اسمع الحلقة</button>
        <button class="btn primary full" data-storyq="1">${ico('bolt', 16)} خلصت القراءة</button>
      </div>
      <p class="kbd" style="text-align:center;margin-top:10px">دوس على أي كلمة مشروحة (بخط تحت) تشوف معناها.</p>
    </div>`;
  }
  const q = e.q[SEP.qi];
  const last = SEP.qi + 1 >= e.q.length;
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-storyback="1">${ico('chev', 15)} الحلقة</button>
      <span class="kbd">سؤال ${fmt(SEP.qi + 1)} من ${fmt(e.q.length)}</span>
    </div>
    <div class="qbar"><i style="width:${Math.round((SEP.qi / e.q.length) * 100)}%"></i></div>
    <div class="run" style="margin-top:14px">
      <p class="q" dir="rtl">${q.q}</p>
      ${q.opts ? `<div class="opts">${q.opts.map((o, i) => {
        const cls = SEP.picked === null ? '' : i === q.a ? 'ok' : i === SEP.picked ? 'bad' : '';
        return `<button class="opt ${cls}" data-storyans="${i}" dir="auto" ${SEP.picked !== null ? 'disabled' : ''}>${o}</button>`;
      }).join('')}</div>` : `<p class="kbd" style="margin-top:2px">${q.hint || 'اكتب إجابتك بالإنجليزي بكلماتك'}</p>
        <input id="storyIn" class="dictin en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Your answer…" value="${(SEP.typed || '').replace(/"/g, '&quot;')}" ${SEP.picked !== null ? 'disabled' : ''}>
        ${SEP.picked === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-storysend>${ico('check', 16)} تحقق</button>` : ''}`}
      ${SEP.picked !== null ? `<div class="fb ${SEP.picked === q.a ? 'ok' : 'bad'}"><b>${SEP.picked === q.a ? 'صح ✓' : (q.opts ? 'غلط' : 'شوف المثال')}</b>${SEP.picked === q.a ? '' : `<span class="fbline">${q.opts ? 'الصح: ' + q.opts[q.a] : 'مثال للإجابة:'}</span>${!q.opts && q.model ? `<span class="en" dir="ltr" style="display:block;text-align:left;font-size:13px;font-weight:800;margin-top:4px">${q.model}</span>` : ''}`}</div>` : ''}
      ${SEP.picked !== null ? `<button class="btn primary full" style="margin-top:12px" data-storynext="1">${last ? 'شوف النتيجة' : 'التالي'}</button>` : ''}
    </div>
  </div>`;
}

function storyTextHtml(e) { return tapText(e.text, e.gloss || []); }

function storyStart(n) { SEP = { n: n, phase: 'read', qi: 0, picked: null, ok: 0, gloss: null, typed: '' }; go('storyep', { n: n }); }
function storySend() {
  const e = STORY.filter((x) => x.n === SEP.n)[0];
  const q = e.q[SEP.qi];
  const el = document.getElementById('storyIn');
  const txt = ((el && el.value) || SEP.typed || '').trim();
  if (!txt) { toast('اكتب إجابتك الأول'); return; }
  SEP.typed = txt;
  let ok = false;
  if (q.t === 'prod') {
    /* سؤال مفتوح: بنقبل الإجابة لو فيها نص الكلمات المطلوبة على الأقل (مش كلها) */
    const n = ansNorm(txt);
    const toks = n.split(' ').filter(Boolean);
    const keys = (q.keys || []).map(ansNorm);
    const hitN = keys.filter((k) => n.indexOf(k) > -1).length;
    const need = keys.length ? Math.max(1, Math.ceil(keys.length / 2)) : 0;
    ok = toks.length >= 4 && hitN >= need;
  } else {
    ok = ansOk(txt, q);
  }
  SEP.picked = ok ? (q.opts ? q.a : 0) : -1;
  if (ok) { SEP.ok++; skHit('read', true); addXp(5); sfx('ok'); } else skHit('read', false);
  render();
}
function storyAnswer(i) {
  const e = STORY.filter((x) => x.n === SEP.n)[0];
  const q = e.q[SEP.qi];
  SEP.picked = i;
  if (i === q.a) { SEP.ok++; skHit('read', true); addXp(4); }
  else skHit('read', false);
  render();
}
function storyNextQ() {
  const e = STORY.filter((x) => x.n === SEP.n)[0];
  SEP.qi++; SEP.picked = null;
  if (SEP.qi >= e.q.length) {
    const pct = Math.round((SEP.ok / e.q.length) * 100);
    if (!S.story) S.story = { done: {}, scores: {}, read: [] };
    S.story.done[e.n] = true;
    S.story.scores[e.n] = Math.max(S.story.scores[e.n] || 0, pct);
    if (!S.story.read) S.story.read = [];
    if (S.story.read.indexOf(e.n) < 0) S.story.read.push(e.n);
    save();
    toast(`خلصت الحلقة ${e.n} · ${pct}٪`);
    go('story');
    return;
  }
  render();
}
function storyGlossTap(i) {
  const e = STORY.filter((x) => x.n === SEP.n)[0];
  const pair = e.gloss[i];
  SEP.gloss = { w: pair[0], ar: pair[1] };
  // الكلمة الجديدة تدخل المراجعة بكرة (لأنه قابلها فعلًا)
  const w = WORDS.filter((x) => x.en.toLowerCase() === String(pair[0]).toLowerCase())[0];
  if (w && !S.words[w.id]) { S.words[w.id] = { box: 0, due: (function () { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })(), reps: 1, ok: 0, bad: 0, last: todayKey() }; save(); }
  render();
}
/* ================= معمل الاستماع: إملاء + محادثات ================= */

/* محادثات A1 قصيرة (٤–٦ سطور) — كل واحدة مرتبطة بوحدة تفتح لما يوصلها */
const DIALOGS = [
  { n: 1, unlock: 1, place: 'في المقهى', lines: [["Waiter", "Good morning! What would you like?"], ["Youssef", "Good morning. A cup of tea, please."], ["Waiter", "Sugar?"], ["Youssef", "No, thank you. How much is it?"], ["Waiter", "Ten pounds, please."]],
    q: [{ q: 'يوسف طلب إيه؟', keys: ['tea', 'شاي'], model: 'He ordered a cup of tea.' }, { q: 'حط سكر؟', keys: ['no', 'لأ', 'لا'], bad: ['yes', 'أيوه', 'ايوه'], model: 'No, he did not. He said "No, thank you."' }, { q: 'الفاتورة كام؟', keys: ['ten', '10', '١٠', 'عشرة'], model: 'Ten pounds.' }] },
  { n: 2, unlock: 4, place: 'في المحل', lines: [["Seller", "Hello. Can I help you?"], ["Salma", "Yes, please. I want a blue shirt."], ["Seller", "What size?"], ["Salma", "Medium, please."], ["Seller", "Here you are. It is two hundred pounds."], ["Salma", "OK, I will take it."]],
    q: [{ q: 'سلمى عايزة إيه؟', keys: ['blue shirt', 'shirt', 'قميص'], model: 'She wants a blue shirt.' }, { q: 'المقاس إيه؟', keys: ['medium', 'ميديم'], model: 'Medium.' }, { q: 'السعر كام؟', keys: ['two hundred', '200', '٢٠٠', 'ميتين'], model: 'Two hundred pounds.' }] },
  { n: 3, unlock: 7, place: 'في التليفون', lines: [["Karim", "Hello? Is that Youssef?"], ["Youssef", "Yes, it is me."], ["Karim", "Are you free tomorrow evening?"], ["Youssef", "Yes, why?"], ["Karim", "We are playing football at six. Come with us."], ["Youssef", "Great! See you at the park."]],
    q: [{ q: 'كريم بيسأل عن إيه؟', keys: ['free', 'فاضي', 'فاضى'], model: 'He asks if Youssef is free tomorrow evening.' }, { q: 'هيلعبوا كورة الساعة كام؟', keys: ['six', '6', '٦', 'ستة'], model: 'At six.' }, { q: 'هيتقابلوا فين؟', keys: ['park', 'جنينة', 'حديقة'], model: 'At the park.' }] },
  { n: 4, unlock: 10, place: 'في المطعم', lines: [["Waiter", "Are you ready to order?"], ["Youssef", "Yes. I would like chicken and rice."], ["Waiter", "And to drink?"], ["Youssef", "Orange juice, please."], ["Waiter", "Anything else?"], ["Youssef", "No, that is all. Thank you."]],
    q: [{ q: 'يوسف طلب أكل إيه؟', keys: ['chicken', 'فراخ', 'rice', 'رز'], model: 'Chicken and rice.' }, { q: 'بيشرب إيه؟', keys: ['orange juice', 'juice', 'عصير'], model: 'Orange juice.' }, { q: 'طلب حاجة تانية؟', keys: ['no', 'nothing', 'لأ', 'لا'], bad: ['yes', 'أيوه', 'ايوه'], model: 'No, that is all.' }] },
  { n: 5, unlock: 13, place: 'عند الدكتور', lines: [["Doctor", "Good morning. What is the problem?"], ["Youssef", "I have a headache and a sore throat."], ["Doctor", "When did it start?"], ["Youssef", "Two days ago."], ["Doctor", "Take this medicine and drink water. Come back on Sunday."]],
    q: [{ q: 'يوسف بيشتكي من إيه؟', keys: ['headache', 'صداع', 'throat', 'زور'], model: 'A headache and a sore throat.' }, { q: 'المشكلة بدأت إمتى؟', keys: ['two days', 'يومين'], model: 'Two days ago.' }, { q: 'الدكتور قاله يرجع إمتى؟', keys: ['sunday', 'الحد', 'الأحد'], model: 'On Sunday.' }] },
  { n: 6, unlock: 16, place: 'في الشغل', lines: [["Manager", "Good morning, Youssef. Can you start at nine tomorrow?"], ["Youssef", "Yes, of course."], ["Manager", "Please finish the report today."], ["Youssef", "No problem. I will send it before six."], ["Manager", "Thank you. Have a good day."]],
    q: [{ q: 'المدير طلب منه يبدأ الساعة كام؟', keys: ['nine', '9', '٩', 'تسعة'], model: 'At nine.' }, { q: 'لازم يخلص إيه النهاردة؟', keys: ['report', 'تقرير'], model: 'The report.' }, { q: 'هيبعته إمتى؟', keys: ['before six', 'six', '6', '٦', 'قبل ٦', 'قبل 6'], bad: ['after', 'بعد'], model: 'Before six.' }] },
  { n: 7, unlock: 19, place: 'في البنك', lines: [["Clerk", "Good afternoon. How can I help you?"], ["Youssef", "I want to open a bank account."], ["Clerk", "Do you have your ID card?"], ["Youssef", "Yes, here it is."], ["Clerk", "Please write your address here."]],
    q: [{ q: 'يوسف عايز يعمل إيه؟', keys: ['account', 'حساب'], model: 'He wants to open a bank account.' }, { q: 'الموظف طلب منه إيه؟', keys: ['id card', 'id', 'بطاقة', 'بطاقه'], model: 'His ID card.' }, { q: 'يكتب إيه؟', keys: ['address', 'عنوان'], model: 'His address.' }] },
  { n: 8, unlock: 22, place: 'في القطر', lines: [["Youssef", "Excuse me, is this seat free?"], ["Man", "Yes, please sit down."], ["Youssef", "Thank you. What time do we arrive in Alexandria?"], ["Man", "At ten o'clock."], ["Youssef", "Great, two more hours."]],
    q: [{ q: 'يوسف بيسأل عن إيه؟', keys: ['seat', 'كرسي', 'كرسى'], model: 'He asks if the seat is free.' }, { q: 'هيوصلوا إسكندرية الساعة كام؟', keys: ['ten', '10', '١٠', 'عشرة'], model: 'At ten.' }, { q: 'فاضل كام ساعة؟', keys: ['two', 'ساعتين', 'اتنين'], model: 'Two more hours.' }] },
  { n: 9, unlock: 25, place: 'في الفندق', lines: [["Receptionist", "Good evening. Do you have a reservation?"], ["Youssef", "Yes. My name is Youssef Ali."], ["Receptionist", "A single room for two nights?"], ["Youssef", "Yes, that is right. Is breakfast included?"], ["Receptionist", "Yes, from seven to ten."]],
    q: [{ q: 'يوسف حجز إيه؟', keys: ['single', 'فردية', 'فرديه'], model: 'A single room for two nights.' }, { q: 'الفطار شامل؟', keys: ['yes', 'included', 'أيوه', 'ايوه'], bad: ['no', 'لأ', 'لا'], model: 'Yes, breakfast is included.' }, { q: 'الفطار من كام لكام؟', keys: ['seven', '7', '٧', 'سبعة', 'ten', '10', '١٠', 'عشرة'], model: 'From seven to ten.' }] },
  { n: 10, unlock: 28, place: 'في المدرسة', lines: [["Teacher", "Youssef, why were you late today?"], ["Youssef", "I am sorry. The bus was late."], ["Teacher", "Please come early tomorrow. We have a test."], ["Youssef", "I know. I will be here at eight."], ["Teacher", "Good. Sit down, please."]],
    q: [{ q: 'يوسف اتأخر ليه؟', keys: ['bus', 'أتوبيس', 'اتوبيس'], model: 'The bus was late.' }, { q: 'بكرة فيه إيه؟', keys: ['test', 'اختبار', 'امتحان'], model: 'A test.' }, { q: 'هيجي الساعة كام؟', keys: ['eight', '8', '٨', 'تمانية'], model: 'At eight.' }] }
];

function dictPool() {
  const out = [];
  reachUnits().forEach((u) => {
    const c = contentOf(u);
    if (c && c.listen) c.listen.items.forEach((x) => { if (x.say && x.say.split(' ').length >= 3) out.push({ say: x.say, u: u.n }); });
  });
  return out;
}
function dictItems(n) {
  const pool = dictPool();
  return shuffleIn(pool).slice(0, n || 6);
}
function dialogsOpen() { return DIALOGS.filter((d) => passedCount() >= d.unlock); }

let DICT = null, DIAL = null;

function screenListenLab() {
  const dOpen = dialogsOpen().length;
  const done = (S.listen && S.listen.dict) || 0;
  return `<div class="screen">
    <div class="between" style="margin-bottom:6px">
      <div><p class="h1">الاستماع</p><p class="sub">كلام إنجليزي طبيعي — من غير ما تشوف النص</p></div>
      <button class="spk" data-go="skills" aria-label="رجوع">${ico('chev', 18, 'transform:scaleX(-1)')}</button>
    </div>
    <button class="card" data-lstart="dict" style="width:100%;text-align:right;padding:16px;margin-top:12px;font-family:inherit;color:var(--ink)">
      <div class="between"><b style="font-size:14px">إملاء</b><span class="kbd">${fmt(done)} جملة</span></div>
      <p class="sub" style="margin-top:6px">تسمع جملة وتكتبها زي ما سمعتها، وبعدها نشوف الفرق كلمة بكلمة.</p>
    </button>
    <button class="card" data-lstart="dial" style="width:100%;text-align:right;padding:16px;margin-top:10px;font-family:inherit;color:var(--ink)">
      <div class="between"><b style="font-size:14px">محادثة قصيرة</b><span class="kbd">${fmt(dOpen)} من ${fmt(DIALOGS.length)} مفتوحة</span></div>
      <p class="sub" style="margin-top:6px">حوار ٤–٦ سطور تسمعه، وتجاوب ٣ أسئلة، والنص يظهر بعد ما تجاوب.</p>
    </button>
  </div>`;
}

function screenDict() {
  if (!DICT) DICT = { items: dictItems(6), i: 0, typed: '', checked: false, ok: 0, diff: null };
  const it = DICT.items[DICT.i];
  if (!it) return screenListenLab();
  const words = it.say.replace(/[.,!?]/g, '').split(/\s+/);
  return `<div class="screen"><div class="md">
    <div class="head" style="margin-bottom:10px">
      <div><div class="h1">إملاء</div><div class="sub">اسمع الجملة واكتبها زي ما سمعتها</div></div>
      <span class="chip violet"><span>${fmt(DICT.i + 1)} من ${fmt(DICT.items.length)}</span></span>
    </div>
    <div class="card" style="padding:18px 16px;text-align:center">
      <button class="spk big" data-dictplay aria-label="اسمع الجملة" style="margin:0 auto">${ico('vol', 26)}</button>
      <p class="sub" style="margin-top:12px;font-size:12.5px">تقدر تسمعها كذا مرة قبل ما تكتب</p>
      <div class="row" style="gap:8px;justify-content:center;margin-top:10px">
        <button class="chip" style="font-family:inherit;cursor:pointer" data-dictplay="slow">${ico('vol', 13)} أبطأ</button>
        <button class="chip" style="font-family:inherit;cursor:pointer" data-dictplay="normal">${ico('vol', 13)} عادي</button>
      </div>
    </div>
    <input id="dictInput" class="dictin" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type what you hear…" value="${DICT.typed.replace(/"/g, '&quot;')}" ${DICT.checked ? 'disabled' : ''}>
    ${!DICT.checked ? `<button class="btn primary full" style="margin-top:10px;padding:15px" data-dictcheck>تحقق</button>` : `
      <div class="card" style="padding:14px;margin-top:10px">
        <div class="between"><b style="font-size:13px">الصح</b><span class="kbd">${DICT.diff && DICT.diff.ok ? 'صح ✓' : 'فيه فروق'}</span></div>
        <p class="en" dir="ltr" style="margin-top:8px;font-size:15px;font-weight:800">${it.say}</p>
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">${words.map((w, k) => {
          const got = DICT.diff && DICT.diff.got[k];
          return `<span class="sk ${got === w.toLowerCase() ? 'on' : ''}" style="${got === w.toLowerCase() ? '' : 'opacity:.6'}" dir="ltr">${got === w.toLowerCase() ? '✓' : '✗'} ${w}</span>`;
        }).join('')}</div>
      </div>
      <button class="btn primary full" style="margin-top:10px;padding:15px" data-dictnext>${DICT.i + 1 >= DICT.items.length ? 'شوف النتيجة' : 'الجملة اللي بعدها'}</button>`}
  </div></div>`;
}

function dictCheck() {
  const it = DICT.items[DICT.i];
  const norm = (t) => String(t || '').toLowerCase().replace(/[.,!?;:'"’]/g, '').replace(/\s+/g, ' ').trim();
  const target = norm(it.say).split(' ');
  const got = norm(DICT.typed).split(' ');
  const okAll = target.join(' ') === got.join(' ');
  DICT.diff = { ok: okAll, got: got };
  DICT.checked = true;
  if (!S.listen) S.listen = { dict: 0, dial: {} };
  if (okAll) { DICT.ok++; S.listen.dict = (S.listen.dict || 0) + 1; addXp(5); sfx('ok'); } else sfx('no');
  save();
  render();
}
function dictNext() {
  DICT.i++; DICT.typed = ''; DICT.checked = false; DICT.diff = null;
  if (DICT.i >= DICT.items.length) { const pct = Math.round((DICT.ok / DICT.items.length) * 100); toast(`خلصت الإملاء · ${pct}٪`); DICT = null; go('listenlab'); return; }
  render();
}

function screenDialList() {
  const open = dialogsOpen();
  return `<div class="screen"><div class="md">
    <div class="head" style="margin-bottom:10px">
      <div><div class="h1">محادثات</div><div class="sub">مواقف قصيرة تتسمعها وتجاوب عليها</div></div>
      <span class="chip violet"><span>${fmt(open.length)} من ${fmt(DIALOGS.length)}</span></span>
    </div>
    <div class="card" style="padding:6px 8px;margin-top:4px">
      ${DIALOGS.map((d) => {
        const isOpen = passedCount() >= d.unlock;
        const best = S.listen && S.listen.dial ? (S.listen.dial[d.n] || 0) : 0;
        return `<button class="wrow" data-dial="${isOpen ? d.n : ''}" ${isOpen ? '' : 'disabled'} style="width:100%;text-align:right">
          <div class="l"><div class="en" style="font-size:13.5px;font-weight:700;color:${isOpen ? 'var(--ink)' : 'var(--ink2)'}">${d.place}</div><div class="ar" style="color:${isOpen ? 'var(--ink3)' : 'var(--muted)'}">${isOpen ? (best ? `أحسن ${fmt(best)}٪` : 'مفتوحة') : `تفتح بعد الوحدة ${fmt(d.unlock)}`}</div></div>
          <span style="font-size:12px;color:${best ? 'var(--mint)' : 'var(--muted)'}">${best ? '✓' : isOpen ? ico('chev', 14) : ico('lock', 14)}</span>
        </button>`;
      }).join('')}
    </div>
  </div></div>`;
}

function screenDial(n) {
  const d = DIALOGS.filter((x) => x.n === n)[0];
  if (!d) return screenDialList();
  if (!DIAL || DIAL.n !== n) DIAL = { n: n, phase: 'listen', qi: 0, res: null, typed: '', ok: 0, showText: false, answered: false, checking: false, notes: [] };
  if (DIAL.phase === 'listen') {
    return `<div class="screen">
      <div class="between" style="margin-bottom:8px">
        <button class="backbtn" data-go="diallist">${ico('chev', 15)} المحادثات</button>
        <span class="kbd">${d.place}</span>
      </div>
      <div class="card" style="padding:22px 16px;text-align:center;margin-top:8px">
        <button class="spk big" data-dialplay aria-label="اسمع المحادثة" style="margin:0 auto;width:84px;height:84px">${ico('vol', 32)}</button>
        <p class="h1" style="font-size:16px;margin-top:14px">اسمع المحادثة</p>
        <p class="kbd" style="margin-top:8px">${fmt(d.lines.length)} سطور · ${d.place} — النص هيظهر بعد الأسئلة</p>
        <button class="btn ghost" style="margin-top:14px;padding:11px 20px" data-dialplay="slow">أبطأ</button>
      </div>
      <button class="btn primary full" style="margin-top:14px;padding:15px" data-dialq="1">${ico('bolt', 16)} الأسئلة</button>
    </div>`;
  }
  const q = d.q[DIAL.qi];
  const last = DIAL.qi + 1 >= d.q.length;
  const typed = (DIAL.typed || '').replace(/"/g, '&quot;');
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-diallisten="1">${ico('chev', 15)} اسمع تاني</button>
      <span class="kbd">سؤال ${fmt(DIAL.qi + 1)} من ${fmt(d.q.length)}</span>
    </div>
    <div class="run" style="margin-top:8px">
      <p class="q" dir="rtl">${q.q}</p>
      <p class="kbd" style="margin-top:2px">اكتب إجابتك بالإنجليزي — ولو مش عارف كلمة، اكتبها بالعربي بين قوسين</p>
      <input id="dialInput" class="dictin" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Your answer…" value="${typed}" ${DIAL.answered ? 'disabled' : ''}>
      ${!DIAL.answered
        ? (DIAL.checking
          ? `<div class="fb" style="margin-top:10px"><b>بستراجع إجابتك…</b><span class="fbline">بحكم على المعنى مش على الكلمات</span></div>`
          : `<button class="btn primary full" style="margin-top:10px;padding:15px" data-dialcheck>${ico('check', 16)} تحقق</button>`)
        : `<div class="fb ${DIAL.res === true ? 'ok' : DIAL.res === false ? 'bad' : ''} pop">
          <b>${DIAL.res === true ? 'تمام، إجابتك صح ✓' : DIAL.res === false ? 'إجابتك مش دقيقة' : 'مش متأكد من إجابتك'}</b>
          ${(DIAL.notes || []).map((n) => `<span class="fbline">${bdi(n)}</span>`).join('')}
          <span class="fbline">مثال للإجابة:</span>
          <span class="en" dir="ltr" style="display:block;text-align:left;font-size:13.5px;font-weight:800;margin-top:4px">${q.model}</span>
        </div>
        <button class="btn primary full" style="margin-top:12px" data-dialnext="1">${last ? 'شوف النص والنتيجة' : 'التالي'}</button>`}
      ${DIAL.phase === 'done' ? `<div class="card" style="padding:14px;margin-top:12px">
        <b style="font-size:13px">نص المحادثة</b>
        ${d.lines.map((l) => `<div class="between" style="margin-top:8px"><span class="kbd">${l[0]}</span><span class="en" dir="ltr" style="font-size:13px;text-align:right;flex:1;margin-right:8px">${tapText(l[1])}</span></div>`).join('')}
      </div>` : ''}
    </div>
  </div>`;
}

function ansNorm(t) {
  return String(t || '').toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[ىی]/g, 'ي').replace(/[ةۀ]/g, 'ه').replace(/[أإآٱ]/g, 'ا').replace(/[ؤ]/g, 'و').replace(/[ئ]/g, 'ي')
    .replace(/[.,!?;:'"’؟،]/g, ' ').replace(/\s+/g, ' ').trim();
}
function ansStem(w) { return String(w || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, '').replace(/(ing|ed|es|s)$/, ''); }
function lev1(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return true;
    return false;
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
function ansNear(txt, q) {
  const toks = ansNorm(txt).split(' ').filter(Boolean);
  const keys = ((q && q.keys) || []).map(ansNorm).filter(Boolean);
  if (!toks.length || !keys.length) return false;
  return keys.some((k) => {
    const kw = k.split(' ').filter(Boolean);
    if (kw.length === 1) return toks.some((t) => t.length > 2 && k.length > 2 && lev1(t, k));
    return kw.some((w) => w.length > 2 && toks.some((t) => lev1(t, w)));
  });
}
function ansOk(txt, q) {
  const n = ansNorm(txt);
  if (!n) return false;
  const toks = n.split(' ').map(ansStem).filter(Boolean);
  const keys = (q && q.keys) || [], bad = (q && q.bad) || [];
  const hit = (k) => {
    const kk = ansNorm(k); if (!kk) return false;
    const kw = kk.split(' ').map(ansStem).filter(Boolean);
    if (!kw.length) return false;
    if (kw.length === 1) return toks.indexOf(kw[0]) >= 0 || n.indexOf(kk) >= 0;
    return kw.every((w) => toks.indexOf(w) >= 0) || n.indexOf(kk) >= 0;
  };
  if (bad.some(hit)) return false;
  return keys.some(hit);
}
/* الحكم على المعنى: كلمات السؤال مش إجابة ثابتة. الفاحص المحلي بيقبل بس، وعمره ما بيرفض لوحده. */
async function aiDialReview(txt, q, d) {
  if (typeof aiOnline !== 'function' || !aiOnline()) return null;
  const lines = ((d && d.lines) || []).map((l) => l[0] + ': ' + l[1]).join('\n');
  const msg = 'A short A1 listening dialogue for an Egyptian beginner. Place: "' + String((d && d.place) || '') + '".'
    + '\nDialogue:\n' + lines.slice(0, 900)
    + '\nThe question asked to him (in Arabic): "' + String((q && q.q) || '') + '".'
    + '\nHis answer: "' + String(txt || '').slice(0, 240) + '".'
    + '\nJudge the MEANING only: does his answer answer that question correctly, even with different wording or an Arabic answer? Ignore spelling and small slips.'
    + '\nReply in EXACTLY this format and nothing else:'
    + '\nFirst line: OK or MISTAKE.'
    + '\nThen up to 2 lines, each ONE short note in Egyptian Arabic. If OK and nothing to add, write nothing after the first line.';
  try {
    const raw = await aiQueue(() => aiCall([{ role: 'system', content: 'You judge one short answer to a listening-comprehension question. Output only OK or MISTAKE on the first line, then up to 2 very short notes in Egyptian Arabic.' }, { role: 'user', content: msg }], { timeout: 14000 }), 1);
    const rows = String(raw || '').replace(/```/g, '').split('\n')
      .filter(Boolean);
    if (!rows.length) return null;
    const first = rows[0].toLowerCase();
    const verdict = /^mistake|^غلط|^خطأ/.test(first) ? false : /^ok|^تمام/.test(first) ? true : null;
    if (verdict === null) return null;
    const notes = rows.slice(1).map((l) => l.replace(/^[-•*\d.\s]+/, '').trim()).filter(Boolean).slice(0, 2);
    return { ok: verdict, notes: notes };
  } catch (e) { return null; }
}
function dialDone(ok, notes) {
  DIAL.answered = true;
  DIAL.checking = false;
  DIAL.res = ok;
  DIAL.notes = notes || [];
  if (ok === true) { DIAL.ok++; skHit('listen', true); addXp(4); sfx('ok'); }
  else if (ok === false) { skHit('listen', false); sfx('no'); }
  render();
}
function dialCheck() {
  const d = DIALOGS.filter((x) => x.n === DIAL.n)[0];
  const q = d.q[DIAL.qi];
  const el = document.querySelector('#dialInput');
  DIAL.typed = el ? el.value : '';
  if (!ansNorm(DIAL.typed)) { toast('اكتب إجابتك الأول'); return; }
  /* قبول سريع بالكلمات المفتاحية، لكن الرفض بيروح للموديل */
  if (ansOk(DIAL.typed, q)) { dialDone(true, []); return; }
  if (typeof aiOnline !== 'function' || !aiOnline()) { dialDone(null, []); return; }
  DIAL.checking = true; render();
  aiDialReview(DIAL.typed, q, d)
    .then((r) => { if (!DIAL) return; if (r) dialDone(r.ok, r.notes); else dialDone(null, []); })
    .catch(() => { if (DIAL) dialDone(null, []); });
}
function dialNext() {
  const d = DIALOGS.filter((x) => x.n === DIAL.n)[0];
  DIAL.qi++; DIAL.res = null; DIAL.typed = ''; DIAL.answered = false; DIAL.checking = false; DIAL.notes = [];
  if (DIAL.qi >= d.q.length) {
    const pct = Math.round((DIAL.ok / d.q.length) * 100);
    if (!S.listen) S.listen = { dict: 0, dial: {} };
    if (!S.listen.dial) S.listen.dial = {};
    S.listen.dial[d.n] = Math.max(S.listen.dial[d.n] || 0, pct);
    save();
    DIAL.phase = 'done';
    toast(`خلصت المحادثة · ${pct}٪`);
    render();
    return;
  }
  render();
}
/* ================= معمل الكتابة: مصحح قواعد + مهام إنتاج ================= */

/* مهام الكتابة — كل مهمة ٣ جمل، مرتبطة بوحدة يفتح لما يوصلها */
const WTASKS = [
  { n: 1, unlock: 1, title: 'عرّفني بنفسك', rule: 'السن بنقوله بفعل الكينونة مش بفعل الملكية.', forms: ['I am twenty years old.'], anchors: ['name', 'from', 'years', 'old', 'study', 'student', 'school', 'work', 'live'],
    items: [{ hint: 'اسمك ومنين', model: 'My name is Youssef. I am from Cairo.' }, { hint: 'عندك كام سنة', model: 'I am twenty years old.' }, { hint: 'بتدرس إيه', model: 'I study English at school.' }] },
  { n: 2, unlock: 2, title: 'يومك', rule: 'الحاجة اللي بتحصل كل يوم بتتكتب في المضارع البسيط، والفاعل قبل الفعل.', forms: ['I wake up at seven.', 'I go to school by bus.'], anchors: ['wake', 'up', 'eat', 'breakfast', 'go', 'school', 'bus', 'morning', 'work'],
    items: [{ hint: 'بتصحى الساعة كام', model: 'I wake up at seven o clock.' }, { hint: 'بتفطر إيه', model: 'I eat bread and cheese for breakfast.' }, { hint: 'بتروح المدرسة إزاي', model: 'I go to school by bus.' }] },
  { n: 3, unlock: 4, title: 'عندك إيه', rule: 'ضمير الغائب المفرد (هو وهي) بياخد صيغة مختلفة عن باقي الضمائر.', forms: ['My brother has a new phone.', 'I have a car.'], anchors: ['have', 'has', 'room', 'desk', 'phone', 'car', 'brother', 'sister', 'house'],
    items: [{ hint: 'عندك إيه في أوضتك', model: 'I have a small desk in my room.' }, { hint: 'أخوك عنده إيه', model: 'My brother has a new phone.' }, { hint: 'إيه اللي مش عندك', model: 'I do not have a car.' }] },
  { n: 4, unlock: 6, title: 'بتحب إيه', rule: 'بعد أفعال الحب والتفضيل الفعل التاني بياخد ing، وبعد أفعال الرغبة بنحط to.', forms: ['I like playing football.', 'I want to go.'], anchors: ['like', 'love', 'eat', 'fish', 'playing', 'play', 'coffee', 'football', 'want'],
    items: [{ hint: 'بتحب تاكل إيه', model: 'I like eating fish.' }, { hint: 'بتحب تعمل إيه في الويك إند', model: 'I like playing football with my friends.' }, { hint: 'مش بتحب إيه', model: 'I do not like coffee.' }] },
  { n: 5, unlock: 9, title: 'إمبارح', rule: 'الكلام عن حاجة خلصت إمبارح بيبقى فعلها في الماضي.', forms: ['go → went', 'eat → ate'], anchors: ['went', 'go', 'ate', 'eat', 'saw', 'see', 'yesterday', 'market', 'friend'],
    items: [{ hint: 'عملت إيه إمبارح', model: 'Yesterday I went to the market.' }, { hint: 'أكلت إيه', model: 'I ate rice and chicken.' }, { hint: 'شفت مين', model: 'I saw my friend Ali.' }] },
  { n: 6, unlock: 12, title: 'بكرة', rule: 'الكلام عن بكرة بيبقى بفعل مساعد للمستقبل، والفعل بعده زي ما هو.', forms: ['Tomorrow I will study English.'], anchors: ['will', 'going', 'tomorrow', 'study', 'visit', 'meet', 'grandmother', 'friend'],
    items: [{ hint: 'هتعمل إيه بكرة', model: 'Tomorrow I will study English.' }, { hint: 'هتروح فين', model: 'I am going to visit my grandmother.' }, { hint: 'هتقابل مين', model: 'I will meet my friend at six.' }] },
  { n: 7, unlock: 15, title: 'في المطعم', rule: 'لو بتطلب بأدب في مطعم، استخدم صيغة الطلب المهذبة.', forms: ['I would like chicken, please.', 'Can I have the bill, please?'], anchors: ['would', 'like', 'can', 'have', 'chicken', 'rice', 'water', 'bill', 'please', 'order'],
    items: [{ hint: 'عايز تاكل إيه', model: 'I would like chicken and rice, please.' }, { hint: 'عايز تشرب إيه', model: 'Can I have a glass of water, please?' }, { hint: 'اطلب الفاتورة', model: 'Can I have the bill, please?' }] },
  { n: 8, unlock: 18, title: 'اسأل سؤال', rule: 'السؤال يبدأ بأداة السؤال، وبعدها الفعل المساعد، وبعدها الفاعل.', forms: ['Where is the bank?', 'What time does the train leave?'], anchors: ['how', 'much', 'where', 'what', 'time', 'does', 'is', 'bank', 'shirt', 'train'],
    items: [{ hint: 'اسأل عن السعر', model: 'How much is this shirt?' }, { hint: 'اسأل عن المكان', model: 'Where is the bank?' }, { hint: 'اسأل عن ميعاد القطر', model: 'What time does the train leave?' }] },
  { n: 9, unlock: 21, title: 'وصف حد', rule: 'الوصف بياخد فعل الكينونة، واللي عنده حاجة بياخد فعل الملكية.', forms: ['He is tall. He has black hair.'], anchors: ['friend', 'is', 'tall', 'has', 'hair', 'works', 'bank', 'wears', 'shirt'],
    items: [{ hint: 'صاحبك شكله إيه', model: 'My friend is tall and he has black hair.' }, { hint: 'هو بيشتغل إيه', model: 'He works in a bank.' }, { hint: 'بيلبس إيه', model: 'He wears a white shirt every day.' }] },
  { n: 10, unlock: 24, title: 'حكاية قصيرة', rule: 'احكي اللي حصل في الماضي: فعل الكينونة في الماضي، والأفعال في الماضي.', forms: ['Last week I was in Alexandria.'], anchors: ['was', 'were', 'week', 'alexandria', 'family', 'walked', 'ate', 'day', 'went'],
    items: [{ hint: 'كنت فين', model: 'Last week I was in Alexandria with my family.' }, { hint: 'عملتوا إيه', model: 'We walked near the sea and we ate fish.' }, { hint: 'الرحلة كانت عاملة إزاي', model: 'It was a very good day.' }] }
];

const W_PRON = ['i', 'he', 'she', 'it', 'we', 'they', 'you'];
const W_BE = { i: 'am', he: 'is', she: 'is', it: 'is', we: 'are', they: 'are', you: 'are' };
const W_MODAL = ['can', 'will', 'would', 'must', 'should', 'may', 'could', 'do', 'does', 'did', 'dont', 'doesnt', 'didnt', 'not'];
const W_ADJ = ['happy', 'sad', 'tired', 'hungry', 'thirsty', 'angry', 'busy', 'sick', 'ready', 'late', 'early', 'cold', 'hot', 'afraid', 'fine', 'ok', 'okay', 'from', 'old', 'young', 'tall', 'short', 'big', 'small', 'nice', 'beautiful', 'new', 'free', 'here', 'there', 'twenty', 'thirty', 'eighteen', 'nineteen', 'sixteen', 'fifteen', 'fourteen', 'thirteen', 'eleven', 'twelve', 'ten', 'nine', 'eight', 'seven', 'six', 'five', 'four', 'three', 'two', 'one', 'student', 'teacher', 'engineer', 'doctor', 'nurse', 'driver', 'farmer', 'police'];
const W_VERBS = ['go', 'eat', 'play', 'like', 'love', 'have', 'want', 'need', 'study', 'live', 'work', 'read', 'write', 'watch', 'make', 'take', 'buy', 'drink', 'come', 'see', 'speak', 'help', 'wake', 'sleep', 'walk', 'run', 'sit', 'meet', 'visit', 'open', 'close', 'cook', 'wash', 'clean', 'start', 'finish', 'send', 'call', 'ask', 'answer', 'learn', 'teach', 'travel', 'carry', 'know', 'think', 'say', 'tell', 'give', 'get', 'find', 'leave', 'wear', 'eat', 'go'];
const W_PAST = { go: 'went', eat: 'ate', see: 'saw', have: 'had', do: 'did', buy: 'bought', come: 'came', take: 'took', make: 'made', get: 'got', drink: 'drank', run: 'ran', say: 'said', give: 'gave', meet: 'met', write: 'wrote', sleep: 'slept', wake: 'woke', sit: 'sat', speak: 'spoke', find: 'found', leave: 'left', tell: 'told', think: 'thought', wear: 'wore', know: 'knew' };
const W_COUNT = ['book', 'friend', 'day', 'hour', 'minute', 'year', 'car', 'room', 'house', 'word', 'sentence', 'pen', 'table', 'chair', 'cup', 'glass', 'apple', 'egg', 'shirt', 'shoe', 'bag', 'phone', 'ticket', 'bottle', 'photo', 'box', 'class', 'city', 'country', 'story', 'family', 'brother', 'sister', 'son', 'daughter', 'child', 'man', 'woman', 'person', 'student', 'teacher'];
const W_IRREG_PL = { child: 'children', man: 'men', woman: 'women', person: 'people' };
const W_TYPO = {
  recieve: 'receive', freind: 'friend', freinds: 'friends', beacuse: 'because', becuase: 'because', becaus: 'because',
  tommorow: 'tomorrow', tomorow: 'tomorrow', yestarday: 'yesterday', yesterdayy: 'yesterday', gooing: 'going',
  studing: 'studying', studdy: 'study', writting: 'writing', wating: 'waiting', waching: 'watching',
  lisen: 'listen', lission: 'listen', diferent: 'different', diffrent: 'different', hapy: 'happy',
  hongry: 'hungry', beutiful: 'beautiful', beatiful: 'beautiful', famly: 'family', famliy: 'family',
  broher: 'brother', sistr: 'sister', teacer: 'teacher', teachr: 'teacher', scool: 'school', schol: 'school',
  wrok: 'work', lern: 'learn', laern: 'learn', remeber: 'remember', rember: 'remember', anser: 'answer',
  anwser: 'answer', quetion: 'question', questin: 'question', alot: 'a lot', thier: 'their', wich: 'which',
  evry: 'every', allways: 'always', somtimes: 'sometimes', usally: 'usually', waht: 'what', plese: 'please',
  plz: 'please', thanx: 'thanks', thx: 'thanks', befor: 'before', aftr: 'after', frist: 'first', secend: 'second',
  monthe: 'month', weke: 'week', minets: 'minutes', owr: 'hour', ours: 'hours', mone: 'money', mony: 'money'
};

const W_FUNC = ['the', 'a', 'an', 'and', 'or', 'but', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'from', 'by', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'is', 'am', 'are', 'was', 'were', 'be', 'not', 'do', 'does', 'did', 'dont', 'doesnt', 'didnt', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'very', 'much', 'many', 'some', 'any', 'there', 'here', 'what', 'where', 'when', 'who', 'why', 'how', 'please', 'thanks', 'thank', 'you', 'i', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'us', 'them', 'yes', 'no', 'ok', 'okay'];
const W_PROPER = ['youssef', 'ali', 'salma', 'karim', 'ahmed', 'mohamed', 'mona', 'sara', 'omar', 'hassan', 'nile', 'cairo', 'alexandria', 'egypt', 'english', 'arabic', 'giza', 'friday', 'saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'ramadan', 'eid'];
const W_NUMW = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'many', 'several'];
const W_FREQ = ['always', 'usually', 'often', 'sometimes', 'never'];
function wKey(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function wSplit(t) { return String(t || '').replace(/[’]/g, "'").replace(/[.,!?;:]+/g, ' ').trim().split(/\s+/).filter(Boolean); }
function wBidi(t) { return String(t || '').replace(/[A-Za-z][A-Za-z'’\/-]*(?: [A-Za-z][A-Za-z'’\/-]*)*/g, (m) => '<bdi>' + m + '</bdi>'); }
function wVowel(w) { return /^[aeiou]/i.test(w); }
function wPlural(w) {
  const k = wKey(w);
  if (W_IRREG_PL[k]) return W_IRREG_PL[k];
  if (/(s|sh|ch|x)$/.test(k)) return w + 'es';
  if (/[^aeiou]y$/.test(k)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
function wThird(w) {
  const k = wKey(w);
  if (/(s|sh|ch|x|o)$/.test(k)) return w + 'es';
  if (/[^aeiou]y$/.test(k)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
function wPastOf(w) {
  const k = wKey(w);
  if (W_PAST[k]) return W_PAST[k];
  if (/e$/.test(k)) return w + 'd';
  if (/[^aeiou]y$/.test(k)) return w.slice(0, -1) + 'ied';
  return w + 'ed';
}
function wNear(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return true;
}
function wKnownSet() {
  const set = {};
  W_FUNC.forEach((w) => { set[w] = 1; });
  W_PROPER.forEach((w) => { set[w] = 1; });
  W_VERBS.forEach((w) => { set[w] = 1; });
  W_ADJ.forEach((w) => { set[w] = 1; });
  W_COUNT.forEach((w) => { set[w] = 1; });
  Object.keys(W_PAST).forEach((w) => { set[w] = 1; set[W_PAST[w]] = 1; });
  try {
    reachUnits().forEach((u) => unitWords(u).forEach((w) => { String(w.en || '').toLowerCase().split(/[\s/]/).forEach((x) => { const k = wKey(x); if (k) set[k] = 1; }); }));
  } catch (e) {}
  return set;
}

/* المحقق: بيرجع أخطاء مفهومة + الجملة المصححة — ومش بيعلّم صح على غلط */
function checkSentence(raw) {
  const flags = [], notes = [];
  let toks = wSplit(raw);
  if (!toks.length) return { flags: [{ kind: 'empty', ar: 'اكتب الجملة الأول.' }], corrected: '', notes: [], ok: false };
  const low = () => toks.map((t) => wKey(t));
  const push = (kind, ar, ex, extra) => { flags.push(Object.assign({ kind: kind, ar: ar, ex: typeof ex === 'string' ? ex : '' }, extra || {})); };
  let guard = 0;

  /* ١) العمر: I have 20 years → I am 20 years old */
  guard = 0;
  while (guard++ < 2) {
    const L = low(), yi = L.indexOf('years');
    const hi = L.findIndex((x) => x === 'have' || x === 'has');
    if (yi > 0 && hi >= 0 && hi < yi && !L.includes('old')) {
      const subj = W_PRON.includes(L[0]) ? L[0] : 'i';
      toks[hi] = W_BE[subj] || 'am';
      toks.splice(yi + 1, 0, 'old');
      push('age', 'السن بنقوله بفعل الكينونة مش بفعل الملكية.', 'I am twenty years old.');
      continue;
    }
    break;
  }

  /* ٢) ناقص فعل الكينونة: He happy / I student / I from Cairo */
  guard = 0;
  while (guard++ < 3) {
    const L = low();
    if (L.length >= 2 && W_PRON.includes(L[0])) {
      const second = L[1];
      const isBe = ['am', 'is', 'are', 'was', 'were'].includes(second);
      const pred = W_ADJ.includes(second) || W_COUNT.includes(second) || second === 'a' || second === 'an' || /^\d+$/.test(second);
      const notVerb = !W_VERBS.includes(second) && !W_MODAL.includes(second);
      if (!isBe && pred && notVerb) {
        toks.splice(1, 0, W_BE[L[0]] || 'is');
        push('be', 'ناقص فعل الكينونة بعد الفاعل.', 'He is happy. / I am a student.');
        continue;
      }
    }
    break;
  }

  /* ٢ب) ناقص a/an بعد فعل الكينونة: I am student → I am a student */
  {
    const L = low();
    for (let i = 1; i < L.length - 1; i++) {
      if (['am', 'is', 'are'].includes(L[i]) && W_COUNT.includes(L[i + 1]) && L[i - 1] !== 'a' && L[i - 1] !== 'an') {
        toks.splice(i + 1, 0, wVowel(L[i + 1]) ? 'an' : 'a');
        push('article', 'الاسم المفرد بعد فعل الكينونة بياخد أداة نكرة.', 'I am a student.');
        break;
      }
    }
  }

  /* ٣) am/is/are + فعل مجرد: I am go → I go */
  {
    const L = low();
    if (L.length >= 3 && W_PRON.includes(L[0]) && ['am', 'is', 'are'].includes(L[1]) && W_VERBS.includes(L[2])) {
      toks.splice(1, 1);
      push('beverb', 'مش بنحط فعل الكينونة قبل الفعل مباشرة. لو عادة قول الفعل لوحده، ولو دلوقتي ضيف ing.', 'I go to school. / I am going now.');
    }
  }

  /* ٤) he/she/it + don't / doesn't + s */
  {
    const L = low();
    const third = ['he', 'she', 'it'].includes(L[0]) || (L[0] && !W_PRON.includes(L[0]) && !L[0].endsWith('s'));
    const di = L.findIndex((x) => x === 'dont');
    if (di > 0 && third) { toks[di] = "doesn't"; push('does', 'مع ضمير المفرد الغائب بنستخدم صيغة النفي الخاصة بيه.', "He doesn't like coffee."); }
  }
  {
    const L = low();
    const ni = L.findIndex((x) => x === 'doesnt' || x === 'didnt');
    if (ni >= 0 && ni + 1 < L.length) {
      const v = L[ni + 1];
      if (W_VERBS.includes(v) && (toks[ni + 1].endsWith('s') || toks[ni + 1].endsWith('es'))) {
        toks[ni + 1] = toks[ni + 1].replace(/(es|s)$/, '');
        push('does2', 'بعد النفي الفعل بيرجع لصورته الأصلية من غير إضافة.', "He doesn't go.");
      }
    }
  }

  /* ٥) الفعل مع he/she/it بياخد s */
  {
    const L = low();
    const vi = L.findIndex((x, i) => i > 0 && W_VERBS.includes(x));
    if (vi > 0) {
      const subj = L.slice(0, vi);
      const pluralSubj = subj.some((x) => ['i', 'we', 'they', 'you'].includes(x)) || subj.some((x) => x.endsWith('s') && x.length > 3);
      const prev = L[vi - 1];
      const blocked = W_MODAL.includes(prev) || ['to'].includes(prev);
      const pastCtx = L.some((x) => x === 'yesterday' || x === 'ago' || x === 'last' || x === 'was' || x === 'were');
      if (!pluralSubj && !blocked && !pastCtx) {
        const w = toks[vi];
        toks[vi] = wThird(w);
        push('third', 'ضمير المفرد الغائب بياخد حرف إضافي في آخر الفعل.', 'He goes. / She likes tea.', { word: wKey(w) });
      }
    }
  }

  /* ٦) like + فعل / want + فعل */
  {
    const L = low();
    for (let i = 0; i < L.length - 1; i++) {
      if ((L[i] === 'like' || L[i] === 'likes' || L[i] === 'love' || L[i] === 'loves') && W_VERBS.includes(L[i + 1])) {
        const w = toks[i + 1];
        toks[i + 1] = /e$/.test(wKey(w)) ? w.slice(0, -1) + 'ing' : w + 'ing';
        push('likeing', 'بعد أفعال الحب الفعل التاني بياخد ing.', 'I like playing football.');
        break;
      }
      if ((L[i] === 'want' || L[i] === 'wants' || L[i] === 'need' || L[i] === 'needs') && W_VERBS.includes(L[i + 1])) {
        toks.splice(i + 1, 0, 'to');
        push('wantto', 'بعد أفعال الرغبة بنحط to قبل الفعل.', 'I want to go.');
        break;
      }
    }
  }

  /* ٧) إمبارح/ago = ماضي */
  {
    const L = low();
    const pastCtx = L.some((x) => x === 'yesterday' || x === 'ago') || (L.includes('last') && L.some((x) => ['week', 'night', 'year', 'month', 'friday', 'saturday', 'sunday'].includes(x)));
    if (pastCtx) {
      for (let i = 1; i < L.length; i++) {
        const k = L[i];
        if (W_VERBS.includes(k) && !W_MODAL.includes(L[i - 1]) && L[i - 1] !== 'to' && !toks[i].endsWith('s')) {
          const w = toks[i];
          toks[i] = wPastOf(w);
          push('tense', 'الكلام عن إمبارح فعلُه في الماضي.', 'go → went', { word: k });
          break;
        }
      }
    }
  }

  /* ٨) a / an */
  {
    const L = low();
    for (let i = 0; i < L.length - 1; i++) {
      const nxt = L[i + 1];
      const exc = ['university', 'uniform', 'user', 'one', 'hour', 'honest', 'european'];
      if (L[i] === 'a' && wVowel(nxt) && !exc.includes(nxt)) { toks[i] = 'an'; push('aan', 'قبل الصوت المتحرك أداة النكرة بتتكتب بشكل مختلف.', 'an apple'); }
      else if (L[i] === 'an' && !wVowel(nxt) && !['hour', 'honest'].includes(nxt)) { toks[i] = 'a'; push('aan', 'قبل الصوت الساكن أداة النكرة بتتكتب بشكل مختلف.', 'a book'); }
    }
  }

  /* ٩) الجمع بعد الأرقام و many */
  {
    const L = low();
    for (let i = 0; i < L.length - 1; i++) {
      const k = L[i];
      const isNum = W_NUMW.includes(k) || (/^\d+$/.test(k) && +k > 1);
      if (isNum && W_COUNT.includes(L[i + 1])) {
        toks[i + 1] = wPlural(toks[i + 1]);
        push('plural', 'بعد الرقم أو كلمة «كثير» الاسم بيبقى جمع.', 'two books / many friends', { word: L[i + 1] });
      }
    }
  }

  /* ١٠) ترتيب: I very like → I like … very much / always I go → I always go */
  {
    const L = low();
    if (L[1] === 'very' && W_VERBS.includes(L[2])) {
      toks.splice(1, 1);
      toks.push('very', 'much');
      push('order', 'ظرف الدرجة بييجي في آخر الجملة، مش قبل الفعل.', 'I like it very much.');
    }
  }
  {
    const L = low();
    if (W_FREQ.includes(L[0]) && W_PRON.includes(L[1])) {
      const adv = toks.shift();
      toks.splice(1, 0, adv);
      push('order2', 'ظرف التكرار بييجي بعد الفاعل.', 'I always go.');
    }
  }

  /* ١١) تعبيرات ثابتة */
  {
    const L = low();
    const hi = L.indexOf('home');
    if (hi > 0 && L[hi - 1] === 'to') { toks.splice(hi - 1, 1); push('home', 'مع كلمة «البيت» مش بنستخدم حرف الجر.', 'I go home.'); }
    const ai = L.indexOf('agree');
    if (ai > 0 && ['am', 'is', 'are'].includes(L[ai - 1])) { toks.splice(ai - 1, 1); push('agree', 'فعل الموافقة بيتكتب لوحده من غير فعل كينونة.', 'I agree.'); }
  }

  /* ١٢) إملاء — قايمة أخطاء معروفة بس، مفيش تخمين */
  {
    const L = low();
    for (let i = 0; i < L.length; i++) {
      const k = L[i];
      if (!W_TYPO[k]) continue;
      const fix = W_TYPO[k];
      if (fix.indexOf(' ') >= 0) { toks.splice(i, 1, fix.split(' ')[0], fix.split(' ')[1]); }
      else toks[i] = fix;
      push('spell', 'إملاء: الكلمة اتكتبت غلط، والكلمة الصح دخلت المراجعة.', { word: fix, spell: true, ex: fix });
    }
  }

  /* شكل الجملة (ملاحظة مش غلطة) */
  const isQ = /\?\s*$/.test(String(raw));
  let out = toks.join(' ');
  if (out && /^[a-z]/.test(out)) { out = out.charAt(0).toUpperCase() + out.slice(1); notes.push('خلي أول حرف كابيتال.'); }
  const hadDot = /[.!?]\s*$/.test(String(raw));
  if (out) out = out + (isQ ? '?' : '.');
  if (out && !hadDot) notes.push('حط نقطة في آخر الجملة.');
  return { flags: flags, corrected: out, notes: notes, ok: flags.length === 0 };
}

/* ================= واجهة معمل الكتابة ================= */
let WRITE = null;
function wOpen() { return WTASKS.filter((t) => passedCount() >= t.unlock); }
function wBest(n) { return (S.write && S.write[n] && S.write[n].best) || 0; }

/* جملة واحدة = صف واحد. قبل كده كانت كل كلمة عليها ملاحظة تتحول صف لوحدها،
   والجملة نفسها مش بتتحفظ — فالصفوف كانت بتتضخم بكلمات النص مش بأخطاء الجمل. */
function wFeedReview(flags, said, corrected, q) {
  try {
    if (!flags || !flags.length) { sentMark(said); return 0; }
    const sentence = String(said || '').trim();
    if (!sentence) return 0;
    let wid = null;
    for (let i = 0; i < flags.length; i++) {
      const f = flags[i] || {};
      if (!f.word) continue;
      const w = WORDS.filter((x) => String(x.en || '').toLowerCase().trim() === String(f.word).toLowerCase().trim())[0];
      if (w) { wid = w.id; break; }
    }
    if (wid == null) return 0;
    const first = flags[0] || {};
    bookAdd(wid, {
      key: bookSentKey(sentence),
      q: String(q || '').trim() || sentence,
      said: sentence,
      right: String(corrected || '').trim() || BOOK_UNKNOWN,
      kind: 'جملة',
      reason: String(first.ar || first.kind || '').trim() || BOOK_UNKNOWN
    });
    return 1;
  } catch (e) { return 0; }
}

function screenWriteLab() {
  const open = wOpen().length;
  return `<div class="screen">
    <div class="between" style="margin-bottom:10px">
      <button class="backbtn" data-go="home">${ico('chev', 15)} الرئيسية</button>
      <span class="kbd">${fmt(open)} من ${fmt(WTASKS.length)} مفتوحة</span>
    </div>
    <h1 class="h1" style="font-size:22px">الكتابة</h1>
    <p class="kbd" style="margin-top:4px">تكتب بنفسك، والمنصة تصحح وتقولك الغلطة فين وليه — مفيش اختيارات.</p>
    <div style="margin-top:14px">
      ${WTASKS.map((t) => {
        const isOpen = passedCount() >= t.unlock;
        const best = wBest(t.n);
        return `<button class="card" data-wtask="${isOpen ? t.n : ''}" ${isOpen ? '' : 'disabled'} style="width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:13px 15px;margin-bottom:8px;font-family:inherit;color:var(--ink);opacity:${isOpen ? 1 : .55}">
          <span class="wico">${ico('brain', 18)}</span>
          <span style="flex:1">
            <b style="font-size:14px;display:block">${t.title}</b>
            <span class="kbd" style="font-size:11.5px">${isOpen ? (best ? 'أحسن نتيجة ' + fmt(best) + '٪' : 'لسه ما كتبتهاش') : 'تفتح بعد الوحدة ' + fmt(t.unlock)}</span>
          </span>
          ${isOpen ? ico('chev', 14, 'transform:rotate(180deg)') : ''}
        </button>`;
      }).join('')}
    </div>
  </div>`;
}

function screenWrite(n) {
  const t = WTASKS.filter((x) => x.n === n)[0];
  if (!t) return screenWriteLab();
  if (!WRITE || WRITE.n !== n) WRITE = { n: n, texts: ['', '', ''], res: null, score: 0 };
  const done = !!WRITE.res;
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="writelab">${ico('chev', 15)} الكتابة</button>
      <span class="kbd">${t.title}</span>
    </div>
    <div class="card" style="padding:14px;margin-top:4px;background:var(--surface2)">
      <b style="font-size:12.5px;color:var(--muted)">القاعدة</b>
      <p dir="rtl" style="font-size:14px;line-height:1.9;margin-top:6px">${t.rule}</p>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${(t.forms || []).map((f) => `<span class="en" dir="ltr" style="font-size:12.5px;font-weight:800;background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:5px 9px">${f}</span>`).join('')}</div>
    </div>
    ${t.items.map((it, i) => {
      const r = done ? WRITE.res[i] : null;
      return `<div class="card" style="padding:14px;margin-top:10px">
        <div class="between"><b style="font-size:13px">جملة ${fmt(i + 1)}</b><span class="kbd">${it.hint}</span></div>
        <input id="wIn${i}" class="dictin" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Write your sentence in English…" value="${(WRITE.texts[i] || '').replace(/"/g, '&quot;')}" ${done ? 'disabled' : ''}>
        ${r ? `<div style="margin-top:10px">
          ${r.ok ? `<div class="fb ok pop"><b>سليمة ✓</b></div>` : `
            <div class="fb bad pop"><b>فيه ${fmt(r.flags.length)} غلطة</b></div>
            ${r.flags.map((f) => `<div class="wfix"><span class="kbd" style="font-size:11.5px">${f.kind === 'spell' ? 'إملاء' : 'قاعدة'}</span><p dir="rtl" style="font-size:13.5px;line-height:1.85;margin-top:3px">${f.ar}</p>${f.ex ? `<div class="en" dir="ltr" style="text-align:left;font-size:13px;font-weight:800;margin-top:5px;color:var(--ink2)">${f.ex}</div>` : ''}</div>`).join('')}
            <div style="margin-top:8px"><span class="kbd" style="font-size:11.5px">الجملة الصح</span>
              <div class="en" dir="ltr" style="text-align:left;font-size:14px;font-weight:800;margin-top:3px">${r.corrected}</div></div>`}
          ${r.offTopic ? `<p style="margin-top:8px;font-size:12.5px;line-height:1.8;color:var(--ink2);background:var(--surface2);border:1px dashed var(--line);border-radius:10px;padding:9px 11px">الجملة سليمة بس مش بترد على السؤال — السؤال كان عن: ${it.hint}.</p>` : ''}
          ${r.notes.length ? `<p class="kbd" style="margin-top:8px;font-size:11.5px">${r.notes.join(' · ')}</p>` : ''}
        </div>` : ''}
      </div>`;
    }).join('')}
    ${!done ? `<button class="btn primary full" style="margin-top:12px;padding:15px" data-wcheck>${ico('check', 16)} صحح كتابتي</button>`
      : `<div class="card" style="padding:16px;margin-top:12px;text-align:center">
          <b style="font-size:24px">${pctv(WRITE.score)}٪</b>
          <p class="kbd" style="margin-top:4px">${WRITE.score === 100 ? 'كل الجمل سليمة — تمام' : 'الجمل السليمة: ' + fmt(WRITE.res.filter((x) => x.ok).length) + ' من ٣'}</p>
          <div class="row" style="gap:8px;margin-top:12px">
            <button class="btn ghost" style="flex:1;padding:12px" data-wagain>اكتب تاني</button>
            <button class="btn primary" style="flex:1;padding:12px" data-go="writelab">مهمة تانية</button>
          </div>
        </div>`}
  </div>`;
}

function wCollect() {
  for (let i = 0; i < 3; i++) {
    const el = document.querySelector('#wIn' + i);
    if (el) WRITE.texts[i] = el.value;
  }
}
function wCheck() {
  wCollect();
  const t = WTASKS.filter((x) => x.n === WRITE.n)[0];
  let okCount = 0;
  const res = [];
  t.items.forEach((it, i) => {
    const r = checkSentence(WRITE.texts[i] || '');
    if (!r.flags.length && String(WRITE.texts[i] || '').trim()) {
      const lowTxt = String(WRITE.texts[i]).toLowerCase();
      const hitAnchor = (t.anchors || []).some((a) => new RegExp('(^|[^a-z])' + a + '([^a-z]|$)').test(lowTxt));
      if (!hitAnchor) r.offTopic = true;
    }
    if (!r.flags.length && String(WRITE.texts[i] || '').trim()) okCount++;
    wFeedReview(r.flags, WRITE.texts[i], r.corrected, (t.items[i] && (t.items[i].hint || t.items[i].ar || t.items[i].q)) || '');
    res.push(r);
  });
  WRITE.res = res;
  WRITE.score = Math.round((okCount / t.items.length) * 100);
  if (!S.write) S.write = {};
  const cur = S.write[t.n] || { best: 0, tries: 0 };
  S.write[t.n] = { best: Math.max(cur.best || 0, WRITE.score), tries: (cur.tries || 0) + 1 };
  skHit('write', okCount === t.items.length);
  if (okCount === t.items.length) addXp(12); else addXp(okCount * 3);
  sfx(okCount === t.items.length ? 'ok' : 'no');
  save();
  render();
}
function wAgain() { WRITE = { n: WRITE.n, texts: ['', '', ''], res: null, score: 0 }; render(); }
/* ================= تقنيات المهارة: دروس تركات + تدريب مخصوص لكل تركة ================= */

const TECH = {
  listen: [
    { id: 'idea', t: 'متترجمش كلمة بكلمة', ar: 'ركّز على الفكرة العامة. لو مسكت كلمة واحدة مش مهمة، سيبها وكمّل. اللي بيفهم المقصود بيسجّل، واللي بيترجم كل كلمة بيتوه.',
      ex: 'A: What would you like?  B: A cup of tea, please.', say: 'I would like a cup of tea, please.',
      q: 'طلب إيه؟', keys: ['tea', 'شاي'], model: 'He ordered tea.' },
    { id: 'twice', t: 'مرة للفكرة ومرة للتفاصيل', ar: 'أول سماع: إيه الموضوع؟ تاني سماع: الأسماء والأرقام. متحاولش تمسك كل حاجة من أول مرة.',
      ex: 'The train leaves at nine tomorrow morning.', say: 'The train leaves at nine tomorrow morning.',
      q: 'القطر بيمشي الساعة كام؟', keys: ['nine', '9', '٩', 'تسعة'], model: 'At nine.' },
    { id: 'keys', t: 'امسك الكلمات المفتاحية', ar: 'في كل جملة اسم ورقم وفعل. لو مسكت التلاتة دول، غالبًا فهمت الجملة من غير ما تعرف باقي الكلمات.',
      ex: 'My sister is twenty years old and she works in a bank.', say: 'My sister is twenty years old and she works in a bank.',
      q: 'عندها كام سنة؟', keys: ['twenty', '20', '٢٠', 'عشرين'], model: 'Twenty.' },
    { id: 'predict', t: 'توقّع اللي جاي', ar: 'قبل ما تسمع، فكّر: لو ده موقف مطعم، الإجابة غالبًا أكل أو شرب. التوقع بيخلي ودنك تدور على كلمة معروفة بدل ما تتوه.',
      ex: 'Waiter: Good morning! What would you like?', say: '',
      q: 'الزبون هيرد بإيه؟ اكتب أي حاجة معقولة يطلبها.', keys: ['tea', 'coffee', 'water', 'juice', 'شاي', 'قهوة', 'مياه', 'عصير'], model: 'A cup of tea, please.' },
    { id: 'sounds', t: 'أصوات بتلخبطنا', ar: 'الأصوات بتيجي أزواج: واحد خفيف من غير اهتزاز في الحبال الصوتية، والتاني مجهور باهتزاز. خفيف الزوج الأول مجهوره صوت الباء، وخفيف الزوج التاني مجهوره صوت الڤ. وفيه كمان الثاء اللي ليها نطقين مختلفين، وآخر الفعل الماضي اللي ليه تلات نطقات. ركّز فيهم لوحدهم.', chips: ['p / b', 'f / v', 'th: this / think', '-ed: /t/ · /d/ · /ɪd/'],
      ex: 'I have a very big bag.', say: 'I have a very big bag.',
      q: 'اكتب الجملة اللي سمعتها.', keys: [], model: 'I have a very big bag.', dict: true },
    { id: 'connected', t: 'الكلام المتصل', ar: 'الإنجليزي بيتكلم متوصل، فكلمتين بيبقوا كلمة واحدة في النطق. اسمع الجملة كوحدة مش كلمات.', chips: ['did you → didja', 'going to → gonna', 'want to → wanna'],
      ex: 'Did you eat breakfast? / I am going to study.', say: 'Did you eat breakfast this morning?',
      q: 'اكتب الجملة اللي سمعتها.', keys: [], model: 'Did you eat breakfast this morning?', dict: true }
  ],
  read: [
    { id: 'skim', t: 'اقرا العنوان وأول جملة', ar: 'العنوان وأول جملة في كل فقرة بيقولوا الموضوع. اقراهم الأول في ٥ ثواني، وبعدين اقرا الباقي وأنت عارف رايح فين.',
      ex: 'My Day\nI wake up at seven every morning. I eat bread and cheese, then I go to school by bus.',
      q: 'النص بيتكلم عن إيه؟', keys: ['day', 'morning', 'يوم', 'الصبح'], model: 'About his day.' },
    { id: 'guess', t: 'متقفش عند كل كلمة', ar: 'لو كلمة غريبة، كمّل الجملة وخمّن معناها من اللي حواليها. مش محتاج تفهم كل كلمة عشان تفهم الجملة.',
      ex: 'I was very thirsty, so I drank a lot of water.', q: 'إيه الكلمة اللي معناها «عطشان»؟ اكتبها بالإنجليزي.',
      keys: ['thirsty', 'عطشان', 'عطش'], model: 'Thirsty means you need water.' },
    { id: 'scan', t: 'امسح بعينك بدل ما تقرا', ar: 'لو بتدور على رقم أو اسم، متقراش الجملة. عينك تمسح السطور لحد ما تلاقي الشكل المطلوب (رقم، حرف كابيتال).',
      ex: 'The blue shirt is 120 pounds. The black bag is 200 pounds.', q: 'الشنتة بكام؟',
      keys: ['200', '٢٠٠', 'ميتين'], model: '200 pounds.' },
    { id: 'linkers', t: 'أدوات الربط بتقول لك فين المعنى', ar: 'تلات كلمات صغيرة بتقول لك المعنى رايح فين: واحدة معناها «بس»، وواحدة «عشان»، وواحدة «فـ». لما تشوفهم، اعرف إن أهم معلومة جاية بعدهم.', chips: ['but · because · so'],
      ex: 'I wanted to go to the park, but it was raining, so I stayed at home.', q: 'فضل في البيت ليه؟',
      keys: ['rain', 'raining', 'مطر', 'مطرة'], model: 'Because it was raining.' },
    { id: 'chunk3', t: 'اقرا ٣ كلمات مع بعض', ar: 'قراية كلمة كلمة بتقتل الفهم. اقرا في مجموعات من تلات كلمات، العين بتمشي أسرع والفهم بيبقى أحسن.', chips: ['I wake up / at seven / every morning.'],
      ex: 'I go to school by bus every morning.', q: 'بيروح المدرسة إزاي؟',
      keys: ['bus', 'أتوبيس', 'اتوبيس'], model: 'By bus.' }
  ],
  write: [
    { id: 'short', t: 'جملة قصيرة صح أحسن من طويلة غلط', ar: 'لو مش متأكد من تركيب طويل، اكتب جملة قصيرة سليمة. غلطة واحدة في جملة طويلة بتضيّع المعنى كله.',
      ex: 'I like tea.', hint: 'اكتب جملة قصيرة واحدة عن حاجة بتحبها.', keys: ['like', 'love'], model: 'I like tea.' },
    { id: 'svo', t: 'فاعل + فعل + مفعول', ar: 'الجملة العادية بتبدأ بالفاعل (مين)، وبعده الفعل (بيعمل إيه)، وبعده المفعول (على إيه). الترتيب ده ثابت في الجملة العادية.',
      ex: 'I drink tea.', hint: 'اكتب جملة فيها: أنا + فعل + حاجة.', keys: [], model: 'I drink tea.' },
    { id: 'link', t: 'اربط الجملتين بأداة ربط', ar: 'جملتين قصيرين بيبقوا فكرة واحدة لما تربطهم: «و» للزيادة، «بس» للتغيير، «عشان» للسبب، «فـ» للنتيجة.', chips: ['and · but · because · so'],
      ex: 'I like tea, but I do not like coffee.', hint: 'اكتب جملة فيها ربط بسبب، أو ربط بتغيير.', keys: ['because', 'but'], model: 'I am tired because I work a lot.' },
    { id: 'twopass', t: 'اكتب الأول وبعدين صحح', ar: 'متوقفش كل شوية تصحح. اكتب الجملة كاملة، وبعدها اقراها وانت بتدور على: فاعل؟ فعل؟ حرف جر؟',
      ex: 'I go to school by bus.', hint: 'اكتب جملة عن رواحك المدرسة أو الشغل.', keys: [], model: 'I go to school by bus.' }
  ],
  speak: [
    { id: 'chunks', t: 'جمل جاهزة بدل ما تركّب كلمة كلمة', ar: 'احفظ جمل كاملة تستخدمها زي ما هي بدل ما تركّب كلمة كلمة. كده دماغك تبقى فاضية للرد مش للتركيب.', chips: ['Can I have … please?', 'I would like …', 'Where is …?'],
      ex: 'Can I have a glass of water, please?', hint: 'اكتب جملة طلب مهذبة بالأسلوب الجاهز.', keys: ['can', 'have'], model: 'Can I have a glass of water, please?' },
    { id: 'nopanic', t: 'متسكتش — استخدم كلمة تمهيدية', ar: 'السكوت بيوقف المحادثة. لو محتاج وقت، ابدأ بكلمة تمهيدية صغيرة وكمّل. ده طبيعي في الإنجليزي.', chips: ['Well…', 'Let me think…'],
      ex: 'Well, let me think. I go to school at eight.', hint: 'اكتب رد بيبدأ بكلمة التمهيد وبعده جملة كاملة.', keys: ['well'], model: 'Well, I go to school at eight.' },
    { id: 'record', t: 'سجل نفسك واسمعه', ar: 'سجّل صوتك وانت بتقرا جملة، وبعدين اسمعها. هتلاقي نفسك بتبطأ في حتة وبتحشر في حتة. ده أسرع طريق للنطق الواضح.',
      ex: 'I would like a cup of coffee, please.', hint: 'اقرا الجملة بصوت عالي ٣ مرات، وبعدين اكتبها من دماغك.', keys: [], model: 'I would like a cup of coffee, please.', dict: true }
  ],
  word: [
    { id: 'insentence', t: 'اتعلم الكلمة جوّه جملة', ar: 'الكلمة لوحدها بتتنسي. اتعلمها جوّه جملة، كده عرفت المعنى والشكل والاستخدام مرة واحدة.', chips: ['hungry → I am hungry.'],
      ex: 'I am hungry. Let us eat.', hint: 'اكتب جملة فيها كلمة «جوعان».', keys: ['hungry'], model: 'I am hungry.' },
    { id: 'situation', t: 'اربط الكلمة بصورة أو موقف', ar: 'المخ بيفتكر الموقف أسرع من الكلمة. لو ربطت الكلمة بمشهد حد عطشان أو حد جعان، مش هتنساها.',
      ex: 'After football, I was very thirsty.', hint: 'إيه الكلمة اللي توصف حد محتاج ماية؟ اكتبها بالإنجليزي.', keys: ['thirsty'], model: 'Thirsty.' },
    { id: 'use', t: 'استخدمها عشان تثبت', ar: 'الكلمة اللي استخدمتها في كتابة أو كلام بتثبت. الكلمة اللي شوفتها بس بتضيع.',
      ex: 'I bought a new phone yesterday.', hint: 'اكتب جملة فيها كلمة «اشتريت».', keys: ['bought'], model: 'I bought a new phone yesterday.' }
  ],
  grammar: [
    { id: 'fromex', t: 'اتعلم القاعدة من الأمثلة', ar: 'شوف تلات أمثلة الأول، وبعدين لاحظ الفرق في آخر الفعل. القاعدة اللي بتستنتجها بنفسك بتفضل.', chips: ['I work. You work. He works.'],
      ex: 'I work. You work. He works.', hint: 'كمّل الجملة: هي بتشتغل في بنك. اكتبها كاملة.', keys: ['works'], model: 'She works in a bank.' },
    { id: 'unit', t: 'اتعلم الجملة كوحدة', ar: 'بدل ما تفكك الجملة كلمة كلمة، احفظها كوحدة كاملة. كده بتطلع سليمة من غير تفكير.', chips: ['Where are you from?'],
      ex: 'Where are you from?', hint: 'اكتب السؤال كامل: تسأل حد منين.', keys: ['where', 'from'], model: 'Where are you from?' }
  ]
};
function techDone(k, id) { return !!(S.tech && S.tech[k] && S.tech[k][id]); }
function techCount(k) { return (TECH[k] || []).filter((t) => techDone(k, t.id)).length; }

let TECHST = null;
function techScreen(k, id) {
  const list = TECH[k] || [];
  const t = list.filter((x) => x.id === id)[0];
  if (!t) return screenSkillLessons(k);
  const m = SKMETA[k];
  if (!TECHST || TECHST.k !== k || TECHST.id !== id) TECHST = { k: k, id: id, typed: '', res: null };
  const done = techDone(k, id);
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-skgo="${k}">${ico('chev', 15)} ${m ? m.name : 'المهارة'}</button>
      <span class="kbd">${done ? 'خلصتها ✓' : 'تقنية'}</span>
    </div>
    <div class="card" style="padding:16px;margin-top:4px">
      <b style="font-size:12.5px;color:var(--muted)">التقنية</b>
      <p class="h1" style="font-size:18px;margin-top:6px">${t.t}</p>
      <p dir="rtl" style="font-size:14.5px;line-height:1.95;margin-top:8px">${t.ar}</p>
      ${t.chips ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:9px">${t.chips.map((c) => `<span class="en" dir="ltr" style="font-size:12.5px;font-weight:800;background:var(--surface2);border:1px solid var(--line);border-radius:9px;padding:5px 9px">${c}</span>`).join('')}</div>` : ''}
      <div class="en" dir="ltr" style="margin-top:10px;text-align:left;font-size:13.5px;font-weight:800;background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;white-space:pre-wrap">${t.ex}</div>
    </div>
    <div class="card" style="padding:16px;margin-top:10px">
      <b style="font-size:13px">جرّبها دلوقتي</b>
      ${t.say ? `<div style="text-align:center;margin-top:10px"><button class="spk big" data-techplay aria-label="اسمع" style="margin:0 auto;width:70px;height:70px">${ico('vol', 26)}</button>
        <div class="row" style="gap:8px;justify-content:center;margin-top:10px"><button class="btn ghost" style="padding:9px 14px" data-techplay="slow">${ico('vol', 12)} أبطأ</button></div></div>` : ''}
      <p dir="rtl" style="font-size:14px;line-height:1.85;margin-top:10px">${t.q || t.hint}</p>
      <input id="techIn" class="dictin" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب هنا…" value="${(TECHST.typed || '').replace(/"/g, '&quot;')}" ${TECHST.res !== null ? 'disabled' : ''}>
      ${TECHST.res === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-techcheck>${ico('check', 16)} تحقق</button>` : `
        <div class="fb ${TECHST.res ? 'ok' : 'bad'} pop"><b>${TECHST.res ? 'صح ✓' : 'لسه'}</b><span class="fbline">الإجابة الصح:</span>
          <span class="en" dir="ltr" style="display:block;text-align:left;font-size:13.5px;font-weight:800;margin-top:4px">${t.model}</span></div>
        ${TECHST.res ? `<p class="kbd" style="margin-top:10px;text-align:center">اتقنت التقنية — اتحفظت ✓</p>` : `<button class="btn primary full" style="margin-top:12px" data-technext>${ico('chev', 15)} خلصت التقنية</button>`}`}
    </div>
  </div>`;
}
function techCheck() {
  const list = TECH[TECHST.k] || [];
  const t = list.filter((x) => x.id === TECHST.id)[0];
  const el = document.querySelector('#techIn');
  TECHST.typed = el ? el.value : '';
  const txt = String(TECHST.typed || '').trim();
  if (!txt) { toast('اكتب إجابتك الأول'); return; }
  let ok = false;
  if (t.dict) {
    const norm = (x) => String(x || '').toLowerCase().replace(/[.,!?;:'"’]/g, '').replace(/\s+/g, ' ').trim();
    ok = norm(txt) === norm(t.model);
  } else if (t.keys && t.keys.length) {
    ok = ansOk(txt, { keys: t.keys });
  } else {
    ok = checkSentence(txt).flags.length === 0;
  }
  TECHST.res = ok;
  if (ok) {
    if (!S.tech) S.tech = {};
    if (!S.tech[TECHST.k]) S.tech[TECHST.k] = {};
    S.tech[TECHST.k][TECHST.id] = { done: 1, t: Date.now() };
    skHit(TECHST.k, true); addXp(8); sfx('ok');
  } else skHit(TECHST.k, false);
  save();
  render();
  if (ok) setTimeout(() => { if (TECHST && TECHST.res === true) { const kk = TECHST.k; TECHST = null; go('skill', { k: kk }); } }, 1300);
}
/* ================= امتحان المستوى: ٢٠ سؤال إنتاج كل ٥ وحدات + امتحان نهائي ================= */

const LTEST_STEP = 5;
function ltestList() {
  const out = [];
  for (let n = LTEST_STEP; n <= UNITS.length; n += LTEST_STEP) out.push({ n: n, units: n, title: 'امتحان بعد ' + fmt(n) + ' وحدة' });
  out.push({ n: 0, units: UNITS.length, title: 'الامتحان النهائي A1', final: true });
  return out;
}
function ltestSaved(n) { return (S.tests && S.tests[n]) || null; }
function ltestOpen(t) { return passedCount() >= t.units - (t.final ? 1 : 0) || (t.final && passedCount() >= UNITS.length - 1); }

function ltestUnits(limit) { return UNITS.filter((u) => u.n <= limit); }
function ltestPool(limit) {
  const pool = { word: [], grammar: [], listen: [], read: [], write: [], speak: [], pron: [] };
  ltestUnits(limit).forEach((u) => {
    const c = contentOf(u);
    if (!c) return;
    unitWords(u).forEach((w) => pool.word.push({ k: 'word', prompt: 'اكتب الكلمة بالإنجليزي: ' + (w.ar || ''), keys: [w.en], model: w.en }));
    ['grammar', 'listen', 'read', 'write', 'speak', 'pron'].forEach((sec) => {
      const s = c[sec];
      if (!s || !s.items) return;
      s.items.forEach((it) => {
        if (sec === 'grammar' && it.q && it.opts) pool.grammar.push({ k: 'grammar', prompt: 'كمّل الجملة: ' + it.q, en: it.q, keys: [it.opts[it.a]], model: it.opts[it.a] });
        else if (sec === 'listen' && it.say && it.opts) pool.listen.push({ k: 'listen', say: it.say, prompt: it.q, keys: [it.opts[it.a]], model: it.opts[it.a] });
        else if (sec === 'read' && it.q && it.opts) pool.read.push({ k: 'read', prompt: it.q, keys: [it.opts[it.a]], model: it.opts[it.a] });
        else if (sec === 'write' && it.a) pool.write.push({ k: 'write', prompt: 'اكتب بالإنجليزي: ' + (it.ar || ''), model: it.a, keys: [] });
        else if (sec === 'speak' && it.model) pool.speak.push({ k: 'speak', prompt: (it.q || '') + ' — ' + (it.ar || ''), model: it.model, keys: [] });
        else if (sec === 'pron' && it.say) pool.pron.push({ k: 'pron', say: it.say, prompt: 'اسمع الكلمة واكتبها بالإنجليزي', model: it.say, keys: [it.say] });
      });
    });
  });
  return pool;
}
function ltestBuild(limit) {
  const pool = ltestPool(limit);
  const pick = (arr, n) => shuffleIn(arr).slice(0, n);
  const qs = [].concat(
    pick(pool.word, 5),
    pick(pool.grammar, 5),
    pick(pool.listen, 3),
    pick(pool.read, 3),
    pick(pool.write, 2),
    pick(pool.speak, 2),
    pick(pool.pron, 2)
  );
  return qs;
}
function ltestLevel(pct, final) {
  if (final) return pct >= 70 ? 'خلصت A1 — جاهز لـ A2' : pct >= 50 ? 'لسه محتاج مراجعة قبل A2' : 'راجع الأساسيات تاني';
  if (pct >= 75) return 'A1.3';
  if (pct >= 50) return 'A1.2';
  return 'A1.1';
}
const LTEST_KNAME = { word: 'مفردات', grammar: 'قواعد', listen: 'استماع', read: 'قراءة', write: 'كتابة', speak: 'تعبير', pron: 'نطق' };

let LT = null;
function ltestStart(t) {
  const qs = ltestBuild(t.units);
  LT = { n: t.n, final: !!t.final, units: t.units, qs: qs, i: 0, typed: '', res: null, per: {}, done: false };
  qs.forEach((q) => { LT.per[q.k] = LT.per[q.k] || { n: 0, ok: 0 }; LT.per[q.k].n++; });
  go('leveltest', { n: t.n });
}
function screenLevelTests() {
  const list = ltestList();
  const passed = passedCount();
  const nextIdx = list.findIndex((t) => !ltestOpen(t));
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="skills">${ico('chev', 15)} المهارات</button>
      <span class="kbd" style="color:var(--ink2);font-weight:700">${cnt(passed, 'unit')} خلصتها</span>
    </div>
    <p class="h1" style="font-size:20px">امتحان المستوى</p>
    <p class="sub" style="margin-top:4px">٢٢ سؤال كل مرة، وكلهم إنتاج: بتكتب الجواب بنفسك. النتيجة بتقولك انت فين بالظبط، ودرجة كل مهارة لوحدها.</p>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${['A1.1', 'A1.2', 'A1.3'].map((x) => `<span class="en" dir="ltr" style="font-size:12.5px;font-weight:800;background:var(--surface2);border:1px solid var(--line);border-radius:9px;padding:4px 10px">${x}</span>`).join('')}</div>
    <div style="margin-top:12px">
      ${list.map((t, i) => {
        const open = ltestOpen(t);
        const sv = ltestSaved(t.n);
        const need = t.units - (t.final ? 1 : 0);
        const left = Math.max(0, need - passed);
        const isNext = i === nextIdx;
        const prog = need > 0 ? Math.max(0, Math.min(100, Math.round((passed / need) * 100))) : 0;
        const cls = open ? 'ltest open' : isNext ? 'ltest next' : 'ltest locked';
        /* المقفول: الخلفية باهتة والنص مقروء — مفيش opacity على البطاقة كلها */
        const meta = open
          ? (sv ? 'أحسن نتيجة ' + pctv(sv.best) + '٪ · ' + sv.level : 'جاهز — ٢٢ سؤال')
          : isNext ? ('فاضلك ' + cnt(left, 'unit'))
          : ('يفتح بعد ' + cnt(need, 'unit'));
        return `<button class="${cls}" data-ltest="${open ? t.n : ''}" ${open ? '' : 'disabled'}${isNext ? ` data-ltest-next="${t.n}"` : ''}>
          <span class="lico">${sv ? ico('trophy', 16) : ico('target', 16)}</span>
          <span style="flex:1">
            <b class="lt">${t.title}</b>
            <span class="lmeta">${meta}</span>
            ${(isNext && !open) ? `<span class="lbar"><i style="width:${prog}%"></i></span>` : ''}
          </span>
          ${open ? ico('chev', 14, 'transform:rotate(180deg)') : ''}
        </button>`;
      }).join('')}
    </div>
  </div>`;
}
function screenLevelTest(n) {
  const t = ltestList().filter((x) => x.n === n)[0];
  if (!t) return screenLevelTests();
  if (!LT || LT.n !== n) { LT = null; return screenLevelTests(); }
  if (LT.done) {
    const total = LT.qs.length, ok = Object.keys(LT.per).reduce((a, k) => a + LT.per[k].ok, 0);
    const pct = Math.round((ok / total) * 100);
    const lvl = ltestLevel(pct, LT.final);
    return `<div class="screen">
      <div class="between" style="margin-bottom:8px">
        <button class="backbtn" data-go="leveltests">${ico('chev', 15)} الامتحانات</button>
        <span class="kbd">${t.title}</span>
      </div>
      <div class="card" style="padding:20px;text-align:center;margin-top:6px">
        <b style="font-size:34px">${fmt(pct)}٪</b>
        <p class="kbd" style="margin-top:4px">${fmt(ok)} من ${fmt(total)} صح</p>
        <div class="chip pill-grad" style="margin-top:12px;font-size:14px;padding:8px 16px">${lvl}</div>
      </div>
      <div class="card" style="padding:14px;margin-top:10px">
        <b style="font-size:13px">درجتك في كل مهارة</b>
        ${Object.keys(LTEST_KNAME).map((k) => {
          const p = LT.per[k]; if (!p) return '';
          const pc = Math.round((p.ok / p.n) * 100);
          return `<div style="margin-top:10px">
            <div class="between"><span style="font-size:13px">${LTEST_KNAME[k]}</span><span class="kbd" style="font-size:11.5px">${fmt(pc)}٪ · ${fmt(p.ok)} من ${fmt(p.n)}</span></div>
            <div style="height:7px;border-radius:99px;background:var(--surface2);margin-top:5px;overflow:hidden"><div style="height:100%;width:${pc}%;background:linear-gradient(90deg,#8B7CFF,#4B3AE0)"></div></div>
          </div>`;
        }).join('')}
      </div>
      <div class="card" style="padding:14px;margin-top:10px">
        <b style="font-size:13px">إيه اللي تحسّنه بكرة</b>
        <p style="font-size:13.5px;line-height:1.9;margin-top:6px">${(() => {
          const weak = Object.keys(LT.per).filter((k) => LT.per[k].n && (LT.per[k].ok / LT.per[k].n) < 0.7).map((k) => LTEST_KNAME[k]);
          return weak.length ? 'أضعف حاجة عندك: ' + weak.join(' و') + '. ابدأ بتمرين المهارة دي، وبعدها عيد الامتحان.' : 'مفيش مهارة ضعيفة في الامتحان ده — كمّل للوحدة اللي بعدها.';
        })()}</p>
      </div>
      <div class="row" style="gap:8px;margin-top:12px">
        <button class="btn ghost" style="flex:1;padding:13px" data-ltagain="${n}">عيده</button>
        <button class="btn primary" style="flex:1;padding:13px" data-go="leveltests">الامتحانات</button>
      </div>
    </div>`;
  }
  const q = LT.qs[LT.i];
  if (!q) { LT.done = true; return screenLevelTest(n); }
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <span class="kbd">${LTEST_KNAME[q.k]} · سؤال ${fmt(LT.i + 1)} من ${fmt(LT.qs.length)}</span>
      <button class="backbtn" data-go="leveltests">خروج</button>
    </div>
    <div style="height:6px;border-radius:99px;background:var(--surface2);overflow:hidden;margin-bottom:12px"><div style="height:100%;width:${Math.round((LT.i / LT.qs.length) * 100)}%;background:linear-gradient(90deg,#8B7CFF,#4B3AE0)"></div></div>
    <div class="card" style="padding:16px">
      ${(q.k === 'listen' || q.k === 'pron') ? `<div style="text-align:center"><button class="spk big" data-ltplay aria-label="اسمع" style="margin:0 auto;width:72px;height:72px">${ico('vol', 28)}</button>
        <div class="row" style="gap:8px;justify-content:center;margin-top:10px"><button class="btn ghost" style="padding:9px 14px" data-ltplay="slow">${ico('vol', 12)} أبطأ</button></div></div>` : ''}
      <p dir="rtl" style="font-size:16px;font-weight:800;line-height:1.9;margin-top:${(q.k === 'listen' || q.k === 'pron') ? '12px' : '0'}">${q.prompt}</p>
      ${q.en ? `<div class="en" dir="ltr" style="text-align:left;font-size:15px;font-weight:800;margin-top:8px;background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px">${q.en}</div>` : ''}
      <input id="ltIn" class="dictin" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="اكتب جوابك…" value="${(LT.typed || '').replace(/"/g, '&quot;')}" ${LT.res !== null ? 'disabled' : ''}>
      ${LT.res === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-ltcheck>${ico('check', 16)} تحقق</button>` : `
        <div class="fb ${LT.res ? 'ok' : 'bad'} pop"><b>${LT.res ? 'صح ✓' : 'مش دقيق'}</b><span class="fbline">الإجابة الصح:</span>
          <span class="en" dir="ltr" style="display:block;text-align:left;font-size:13.5px;font-weight:800;margin-top:4px">${q.model}</span></div>
        ${LT.res ? '' : `<button class="btn primary full" style="margin-top:12px" data-ltnext>التالي</button>`}`}
    </div>
  </div>`;
}
function ltestCheck() {
  const q = LT.qs[LT.i];
  const el = document.querySelector('#ltIn');
  LT.typed = el ? el.value : '';
  const txt = String(LT.typed || '').trim();
  if (!txt) { toast('اكتب جوابك الأول'); return; }
  let ok = false;
  if (q.keys && q.keys.length) ok = ansOk(txt, { keys: q.keys });
  else {
    const r = checkSentence(txt);
    const norm = (x) => String(x || '').toLowerCase().replace(/[.,!?;:'"’]/g, '').replace(/\s+/g, ' ').trim();
    const words = norm(q.model).split(' ').filter((w) => w.length > 2);
    const got = norm(txt).split(' ');
    const hit = words.filter((w) => got.indexOf(w) >= 0).length;
    ok = norm(txt) === norm(q.model) || (r.flags.length === 0 && (words.length === 0 || hit / words.length >= 0.7));
  }
  LT.res = ok;
  if (ok) { LT.per[q.k].ok++; skHit(q.k, true); } else skHit(q.k, false);
  render();
  if (ok) setTimeout(() => { if (LT && LT.res === true) ltestNext(); }, 1000);
}
function ltestNext() {
  LT.i++; LT.typed = ''; LT.res = null;
  if (LT.i >= LT.qs.length) {
    LT.done = true;
    const total = LT.qs.length, ok = Object.keys(LT.per).reduce((a, k) => a + LT.per[k].ok, 0);
    const pct = Math.round((ok / total) * 100);
    if (!S.tests) S.tests = {};
    const cur = S.tests[LT.n] || { best: 0 };
    const per = {};
    Object.keys(LT.per).forEach((k) => { per[k] = Math.round((LT.per[k].ok / LT.per[k].n) * 100); });
    S.tests[LT.n] = { best: Math.max(cur.best || 0, pct), last: pct, per: per, level: ltestLevel(pct, LT.final), t: Date.now() };
    save();
    toast('خلصت الامتحان · ' + pct + '٪');
  }
  render();
}
/* ================= أصوات مصرية: فحص نطق صادق من اللي المتصفح سمعه ================= */
const SND_GROUPS = [
  { k: 'th', name: 'th / ث — think', sub: 'بتطلع T أو S أو F', tip: 'الـ th: طرف لسانك يخرج شوية بين سنانك، وتهرب هوا من غير صوت من الزور. مش t (اللسان بيخبط في سقف الحلق) ومش s (اللسان جوّه).',
    pairs: [
      { a: 'think', b: 'sink', ar: 'يفكر', br: 'حوض / يغرق' },
      { a: 'three', b: 'tree', ar: 'تلاتة', br: 'شجرة' },
      { a: 'thin', b: 'tin', ar: 'رقيق', br: 'صفيح' },
      { a: 'thank', b: 'tank', ar: 'يشكر', br: 'تَنك' },
      { a: 'thick', b: 'tick', ar: 'تخين', br: 'علامة صح' },
      { a: 'math', b: 'mass', ar: 'رياضة / حساب', br: 'كتلة' },
      { a: 'mouth', b: 'mouse', ar: 'بق / فم', br: 'فأر' },
      { a: 'path', b: 'pass', ar: 'مسار / طريق', br: 'يمرر / يعدّي' },
      { a: 'thought', b: 'taught', ar: 'فكرة', br: 'درّس' }
    ] },
  { k: 'dh', name: 'th المجهورة / ذ — this', sub: 'بتطلع Z أو D', tip: 'دي نفس الـ th بس بصوت من الزور: طرف اللسان بين سنانك وتهزّ. لو طلعت z يبقى اللسان جوّه، ولو d يبقى بيخبط.',
    pairs: [
      { a: 'they', b: 'day', ar: 'هم', br: 'يوم' },
      { a: 'then', b: 'den', ar: 'بعد كده', br: 'وكر' },
      { a: 'there', b: 'dare', ar: 'هناك', br: 'يتجرأ' },
      { a: 'breathe', b: 'breeze', ar: 'يتنفس', br: 'نسيم' },
      { a: 'though', b: 'dough', ar: 'رغم إن', br: 'عجين' }
    ] },
  { k: 'p', name: 'p — pen', sub: 'بتطلع B', tip: 'الـ p: اقفل شفتيك وافتحهم بنفخة هوا من غير صوت من الزور. الـ b نفس الحركة بس بصوت. حط إيدك على بقك: p مفيش زغزغة، b فيه.',
    pairs: [
      { a: 'pin', b: 'bin', ar: 'دبوس', br: 'سلة زبالة' },
      { a: 'pat', b: 'bat', ar: 'يربت', br: 'خفاش' },
      { a: 'pack', b: 'back', ar: 'يحزم', br: 'ضهر' },
      { a: 'pig', b: 'big', ar: 'خنزير', br: 'كبير' },
      { a: 'cap', b: 'cab', ar: 'طاقية', br: 'تاكسي' },
      { a: 'pull', b: 'bull', ar: 'يشد', br: 'تور' }
    ] },
  { k: 'v', name: 'v — very', sub: 'بتطلع F أو W أو B', tip: 'الـ v: سنانك العلوية تلمس شفتك التحتية وتهزّ فيهم بصوت. الـ f نفس اللمسة من غير صوت. الـ w الشفتين بس من غير سنان.',
    pairs: [
      { a: 'very', b: 'ferry', ar: 'جدًا', br: 'معدية' },
      { a: 'van', b: 'fan', ar: 'عربية نقل', br: 'مروحة' },
      { a: 'vest', b: 'west', ar: 'سترة', br: 'غرب' },
      { a: 'vine', b: 'wine', ar: 'نبتة عنب', br: 'نبيت' },
      { a: 'save', b: 'safe', ar: 'يوفّر', br: 'أمان' }
    ] },
  { k: 'ii', name: 'i الطويلة', sub: 'ship / sheep', tip: 'الفرق مش في الحرف، في الطول: ship قصيرة وسريعة، sheep طويلة وبتشد الحرف.',
    pairs: [
      { a: 'sheep', b: 'ship', ar: 'خروف', br: 'مركب' },
      { a: 'seat', b: 'sit', ar: 'مقعد', br: 'يقعد' },
      { a: 'heat', b: 'hit', ar: 'حرارة', br: 'يضرب' },
      { a: 'leave', b: 'live', ar: 'يسيب', br: 'يعيش' },
      { a: 'feel', b: 'fill', ar: 'يحس', br: 'يملا' },
      { a: 'eat', b: 'it', ar: 'ياكل', br: 'هو / هي (للحاجة)' }
    ] },
  { k: 'ng', name: 'ng — sing', sub: 'بتطلع N', tip: 'الـ ng صوت من غير g: آخر اللسان يرجع لفوق ورا، والهوا يخرج من المناخير. لو طلعت n يبقى اللسان قدام.',
    pairs: [
      { a: 'sing', b: 'sin', ar: 'يغني', br: 'ذنب' },
      { a: 'thing', b: 'thin', ar: 'حاجة', br: 'رقيق' },
      { a: 'wing', b: 'win', ar: 'جناح', br: 'يفوز' },
      { a: 'rang', b: 'ran', ar: 'رنّ', br: 'جرى' }
    ] },
  { k: 'ch', name: 'ch — chair', sub: 'بتطلع SH', tip: 'الـ ch تبدأ بـ t وبعدها sh: اللسان يلمس سقف الحلق الأول قبل ما يسيبه. الـ sh من غير اللمسة دي.',
    pairs: [
      { a: 'chair', b: 'share', ar: 'كرسي', br: 'يشارك' },
      { a: 'cheap', b: 'sheep', ar: 'رخيص', br: 'خروف' },
      { a: 'watch', b: 'wash', ar: 'ساعة / يتفرج', br: 'يغسل' },
      { a: 'chip', b: 'ship', ar: 'شيبسي / شريحة', br: 'مركب' }
    ] },
  { k: 'cluster', name: 'حرفين ورا بعض — stay', sub: 'بتنزّل حرف من الأول', tip: 'حرفين ساكنين ورا بعض من غير فاصل ومفيش vowel قبلهم: s-t-ay. الـ s بتطلع هوا من غير صوت، وبعدها الـ t على طول. لو نطقت «إستاي» المتصفح ساعات هيفهمها stay برضو، لكن لو نزّلت الـ s هيسمع say — وده اللي بنقيسه.',
    pairs: [
      { a: 'stay', b: 'say', ar: 'يفضل / يقعد', br: 'يقول' },
      { a: 'stop', b: 'top', ar: 'يقف', br: 'فوق / قمة' },
      { a: 'spoon', b: 'soon', ar: 'معلقة', br: 'قريب' },
      { a: 'sky', b: 'sigh', ar: 'سما', br: 'يتنهّد' },
      { a: 'sleep', b: 'leap', ar: 'ينام', br: 'ينط / يقفز' },
      { a: 'plate', b: 'late', ar: 'طبق', br: 'متأخر' },
      { a: 'cloud', b: 'loud', ar: 'سحابة', br: 'عالي' },
      { a: 'bread', b: 'red', ar: 'عيش / خبز', br: 'أحمر' }
    ] }
];
const SND_TIP = {};
SND_GROUPS.forEach((g) => g.pairs.forEach((p) => { SND_TIP[p.a] = { g: g.k, name: g.name, tip: g.tip, partner: p.b, br: p.br }; }));

/*SND-CORE-START*/
function sndNorm(s) { return String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function sndWords(s) { return sndNorm(s).split(' ').filter(Boolean); }
function sndVerdict(target, partner, alts) {
  const T = sndNorm(target), Pt = sndNorm(partner);
  const heard = (alts || []).map((a) => String(a || '')).filter(Boolean);
  const nw = heard.map(sndWords);
  for (let i = 0; i < nw.length; i++) if (nw[i].indexOf(T) > -1) return { v: 'ok', heard: heard[i] };
  for (let i = 0; i < nw.length; i++) if (nw[i].indexOf(Pt) > -1) return { v: 'swap', heard: heard[i] };
  if (!heard.length) return { v: 'none' };
  return { v: 'other', heard: heard[0] };
}
/*SND-CORE-END*/

let SND = null, SNDREC = null, SNDTIMER = null;
function sndState() { if (!S.snd) S.snd = {}; return S.snd; }
function sndKey(g, i) { return g + ':' + i; }
function sndRec(g, i) { return sndState()[sndKey(g, i)] || null; }
function sndGroupScore(g) {
  const grp = SND_GROUPS.filter((x) => x.k === g)[0];
  if (!grp) return [0, 0];
  let ok = 0;
  grp.pairs.forEach((p, i) => { const r = sndRec(g, i); if (r && r.ok) ok++; });
  return [ok, grp.pairs.length];
}
function sndTotalScore() {
  let ok = 0, all = 0;
  SND_GROUPS.forEach((g) => { const s = sndGroupScore(g.k); ok += s[0]; all += s[1]; });
  return [ok, all];
}
function sndAbort() { try { if (SNDREC) SNDREC.abort(); } catch (e) {} SNDREC = null; clearTimeout(SNDTIMER); }
function sndCur() { return SND && SND.list ? SND.list[SND.at] : null; }

function screenSounds() {
  const [doneAll, total] = sndTotalScore();
  if (!SND || SND.mode !== 'run') {
    return `<div class="screen">
      <div class="between" style="margin-bottom:8px">
        <button class="backbtn" data-go="pronlab">${ico('chev', 15)} معمل النطق</button>
        <span class="kbd">${fmt(doneAll)} من ${fmt(total)}</span>
      </div>
      <p class="h1" style="font-size:20px">أصوات بتغلط فيها</p>
      <p class="sub" style="margin-top:4px">كل مجموعة كلمات شبه بعضها في حرف واحد. انت بتقول الكلمة اللي فوق، والمتصفح بيقول سمع إيه. لو سمع الكلمة التانية، يبقى الحرف الغلط ده هو اللي طلع فعلًا.</p>
      <div class="fb" style="margin-top:12px;background:var(--surface2);color:var(--ink);border:1px solid var(--line)">
        <b>إزاي بنحكم؟</b>
        <span class="fbline">مش بنحلّل موجات الصوت ولا بندّي درجة لكل حرف. المتصفح بيحوّل كلامك لنص، وإحنا بنقارن النص بالكلمة المطلوبة. لو النص طلع الكلمة الشريكة (sink بدل think) يبقى ده دليل إن الصوت الغلط بان. لو طلع الكلمة الصح يبقى كلامك مفهوم للآلة — وده مش معناه إن كل حرف مظبوط، لأن المتصفح ساعات بيصحّح لوحده.</span>
      </div>
      <button class="btn primary full" data-sndmix style="margin-top:12px;padding:13px">${ico('bolt', 16)} خلط كل الأصوات (${cnt(total, 'word')})</button>
      <div style="margin-top:12px">
        ${SND_GROUPS.map((g) => {
          const s = sndGroupScore(g.k);
          const full = s[0] === s[1];
          return `<button class="card" data-sndgroup="${g.k}" style="width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:12px 14px;margin-bottom:8px;font-family:inherit;color:var(--ink)">
            <span class="wico">${ico(full ? 'check' : 'vol', 16)}</span>
            <span style="flex:1"><b class="en" dir="ltr" style="font-size:13.5px;display:block;text-align:left">${g.name}</b>
              <span class="kbd" style="font-size:11.5px;display:block">${g.sub}</span>
              <span class="kbd" style="font-size:11px;display:block;margin-top:3px">خلصت ${fmt(s[0])} من ${fmt(s[1])}</span></span>
            ${full ? `<span class="sk on" style="font-size:11px">خلصت</span>` : ico('chev', 14, 'transform:rotate(180deg)')}
          </button>`;
        }).join('')}
      </div>
      <p class="kbd" style="margin-top:10px;text-align:center">الميكروفون والفحص محتاجين إنترنت. لو المتصفح مش بيدعم التعرف على الكلام، هقولك على طول.</p>
    </div>`;
  }
  if (SND.mode === 'done') {
    const okN = SND.list.filter((x) => { const r = sndRec(x.g, x.i); return r && r.ok; }).length;
    return `<div class="screen">
      <p class="h1" style="font-size:20px;margin-top:6px">خلصت الجولة</p>
      <p class="sub" style="margin-top:4px">المتصفح فهم ${cnt(okN, 'word')} صح من ${fmt(SND.list.length)}.</p>
      <div style="margin-top:14px">
        ${SND.list.map((x) => {
          const r = sndRec(x.g, x.i);
          const tag = r && r.ok ? 'فهمها ✓' : r && r.swaps ? 'سمع ' + (r.heard || '?') : 'متجرّبتش';
          return `<div class="card" style="display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:8px">
            <b class="en" dir="ltr" style="flex:1;font-size:13px;text-align:left">${x.p.a}</b>
            <span class="kbd" style="font-size:11px">${tag}</span></div>`;
        }).join('')}
      </div>
      <button class="btn primary full" data-sndback style="margin-top:8px;padding:13px">رجوع للأصوات</button>
    </div>`;
  }
  const cur = sndCur();
  if (!cur) { SND = null; return screenSounds(); }
  const g = SND_GROUPS.filter((x) => x.k === cur.g)[0];
  const res = SND.res || null;
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-sndback>${ico('chev', 15)} الأصوات</button>
      <span class="kbd">${fmt(SND.at + 1)} من ${fmt(SND.list.length)}</span>
    </div>
    <div class="card" style="padding:16px;text-align:center">
      <b style="font-size:12.5px;color:var(--muted)">قول الكلمة دي</b>
      <p class="en" dir="ltr" style="font-size:28px;font-weight:800;margin-top:8px;letter-spacing:.5px;text-align:center">${cur.p.a}</p>
      <p class="kbd" style="margin-top:6px">${cur.p.ar}</p>
      <div class="row" style="gap:8px;justify-content:center;margin-top:14px">
        <button class="btn primary" style="padding:12px 18px" data-sndplay>${ico('vol', 16)} الأصلي</button>
        <button class="btn ghost" style="padding:12px 18px" data-sndplay="slow">${ico('vol', 14)} أبطأ</button>
      </div>
    </div>
    <div class="card" style="padding:16px;margin-top:10px;text-align:center">
      <b style="font-size:13px">دوس واتكلم</b>
      <p class="kbd" style="margin-top:4px">دوس المايك، قول الكلمة لوحدها مرة واحدة، واستنى النتيجة</p>
      <button class="spk big" data-sndmic aria-label="اتكلم" style="margin:12px auto 0;width:80px;height:80px;${res && res.state === 'listening' ? 'background:linear-gradient(135deg,#FF7A7A,#D33A3A)' : ''}">${res && res.state === 'listening' ? ico('x', 30) : ico('mic', 28)}</button>
      ${res ? sndResHtml(res, cur, g) : ''}
    </div>
    ${res && res.state === 'done' ? `<button class="btn ghost full" data-sndnext style="margin-top:10px;padding:13px">اللي بعده ${ico('chev', 14)}</button>` : ''}
  </div>`;
}

function sndResHtml(res, cur, g) {
  if (res.state === 'listening') return `<div class="fb" style="background:var(--tint-amber);color:var(--on-amber);margin-top:12px"><b>بسمعك…</b><span class="fbline">قول الكلمة مرة واحدة وبصوت واضح</span></div>`;
  if (res.state === 'unsupported') return `<div class="fb" style="margin-top:12px"><b>المتصفح ده مش بيدعم التعرف على الكلام</b><span class="fbline">جرّب من سفاري على الآيفون أو كروم على أندرويد. على الكمبيوتر: كروم شغال، فايرفوكس لأ.</span></div>`;
  if (res.state === 'error') return `<div class="fb bad" style="margin-top:12px"><b>ماحصلش فحص</b><span class="fbline">${res.msg || 'جرّب تاني.'}</span></div>`;
  if (res.v === 'ok') {
    return `<div class="fb ok" style="margin-top:12px">
      <b>المتصفح سمع «${res.heard}» ✓</b>
      <span class="fbline">كلامك مفهوم للآلة. ده مش تحليل صوت — معناه إن المتصفح فهم الكلمة الصح، ومش معناه إن كل حرف مظبوط.</span>
    </div>`;
  }
  if (res.v === 'swap') {
    return `<div class="fb bad" style="margin-top:12px">
      <b>المتصفح سمع «${res.heard}» مش «${cur.p.a}»</b>
      <span class="fbline">«${cur.p.b}» = ${cur.p.br}. يعني الحرف اللي بيفرق بينهم بان غلط عندك — دي أقوى حاجة الفحص ده بيعرف يقولها بصدق.</span>
      <span class="fbline" style="margin-top:6px"><b>الطريقة:</b> ${g ? g.tip : ''}</span>
    </div>`;
  }
  return `<div class="fb" style="margin-top:12px;background:var(--surface2);color:var(--ink);border:1px solid var(--line)">
    <b>المتصفح سمع «${res.heard || '…'}»</b>
    <span class="fbline">مش من الكلمتين، فمش قادر أحدد الحرف الغلط. اسمع «الأصلي» تاني، وقولها ورا بعض بالتبادل.</span>
  </div>`;
}

function sndStart(g) {
  sndAbort();
  const grp = g === 'mix' ? null : SND_GROUPS.filter((x) => x.k === g)[0];
  const all = [];
  SND_GROUPS.forEach((x) => x.pairs.forEach((p, i) => all.push({ g: x.k, i: i, p: p })));
  const list = grp ? all.filter((x) => x.g === grp.k) : shuffleIn(all);
  SND = { mode: 'run', g: g, list: list, at: 0, res: null };
  render();
}
function sndNext() {
  if (!SND || SND.mode !== 'run') return;
  sndAbort();
  SND.at++;
  SND.res = null;
  if (SND.at >= SND.list.length) SND.mode = 'done';
  render();
}
function sndListen() {
  const cur = sndCur();
  if (!cur) return;
  if (SND.res && SND.res.state === 'listening') { sndAbort(); SND.res = null; render(); return; }
  sndAbort();
  if (!SR) { SND.res = { state: 'unsupported' }; render(); return; }
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { failNote('الاستماع', e); }
  let rec;
  try { rec = new SR(); } catch (e) { SND.res = { state: 'unsupported' }; render(); return; }
  SNDREC = rec;
  try { rec.lang = 'en-US'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 5; } catch (e) { failNote('الاستماع', e); }
  SND.res = { state: 'listening' };
  SNDTIMER = setTimeout(() => {
    if (SND && SND.res && SND.res.state === 'listening') {
      try { rec.abort(); } catch (e) { failNote('الاستماع', e); }
      SND.res = { state: 'error', msg: 'مسمعتش حاجة. قرّب المايك من بقك واتكلم على طول.' };
      render();
    }
  }, 14000);
  rec.onresult = (e) => {
    clearTimeout(SNDTIMER);
    const r0 = e && e.results && e.results[0];
    const alts = [];
    if (r0) for (let i = 0; i < r0.length; i++) { const a = r0[i]; if (a && a.transcript) alts.push(a.transcript); }
    const j = sndVerdict(cur.p.a, cur.p.b, alts);
    const key = sndKey(cur.g, cur.i);
    const st = sndState();
    if (j.v === 'ok') {
      const first = !(st[key] && st[key].ok);
      st[key] = { ok: 1, heard: j.heard, swaps: (st[key] && st[key].swaps) || 0, t: Date.now() };
      SND.res = { state: 'done', v: 'ok', heard: j.heard };
      if (first) { addXp(8); }
      skHit('pron', true); sfx('ok'); haptic(10);
    } else if (j.v === 'swap') {
      const prev = st[key] || {};
      st[key] = { ok: 0, heard: j.heard, swaps: (prev.swaps || 0) + 1, t: Date.now() };
      SND.res = { state: 'done', v: 'swap', heard: j.heard };
      skHit('pron', false); sfx('no'); haptic([18, 40, 18]);
    } else if (j.v === 'none') {
      SND.res = { state: 'error', msg: 'مسمعتش كلام واضح — قرّب المايك واتكلم أهدى.' };
    } else {
      SND.res = { state: 'done', v: 'other', heard: j.heard };
      skHit('pron', false);
    }
    save(); render();
  };
  rec.onerror = (e) => {
    clearTimeout(SNDTIMER);
    if (!SND || !SND.res || SND.res.state !== 'listening') return;
    const c = (e && e.error) || '';
    const msg = c === 'not-allowed' || c === 'service-not-allowed'
      ? 'المتصفح مش مسموح له بالمايك. من إعدادات الموقع اسمح بالميكروفون وجرّب تاني.'
      : c === 'no-speech' ? 'مسمعتش صوت — جرّب تاني واتكلم أوضح.'
      : c === 'network' ? 'الفحص محتاج إنترنت (المتصفح بيبعت الصوت لخدمة التعرف).'
      : c === 'audio-capture' ? 'مش لاقي ميكروفون شغال.'
      : 'حصلت مشكلة في التسجيل — جرّب تاني.';
    SND.res = { state: 'error', msg: msg };
    render();
  };
  rec.onend = () => {
    if (SND && SND.res && SND.res.state === 'listening') {
      SND.res = { state: 'error', msg: 'مسمعتش حاجة — جرّب تاني.' };
      render();
    }
  };
  try { rec.start(); } catch (e) { SND.res = { state: 'error', msg: 'مش قادر أبدأ التسجيل — جرّب تاني.' }; }
  render();
}

/* ================= معمل النطق: سجّل صوتك واسمعه جنب الأصلي ================= */
if (typeof P === 'object' && !P.mic) {
  P.mic = '<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>';
}
function pronPool() {
  const out = [];
  reachUnits().forEach((u) => {
    const c = contentOf(u); if (!c) return;
    if (c.speak && c.speak.items) c.speak.items.forEach((it) => { if (it.model && it.model.split(' ').length >= 3) out.push({ say: it.model, ar: it.ar || '', u: u.n }); });
    if (c.listen && c.listen.items) c.listen.items.forEach((it) => { if (it.say && it.say.split(' ').length >= 4) out.push({ say: it.say, ar: '', u: u.n }); });
  });
  const seen = {};
  return out.filter((x) => { const k = x.say.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
}
function pronKey(s) { return 'p' + s.replace(/[^a-z0-9]/gi, '').slice(0, 24).toLowerCase(); }
function pronBest(s) { return (S.pron && S.pron[pronKey(s)] && S.pron[pronKey(s)].best) || 0; }

let PRON = null;
function screenPronLab() {
  const pool = pronPool().slice(0, 30);
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="skill" data-skg="pron">${ico('chev', 15)} النطق</button>
      <span class="kbd">${fmt(pool.length)} جملة</span>
    </div>
    <p class="h1" style="font-size:20px">سجّل صوتك واسمعه</p>
    <p class="sub" style="margin-top:4px">اسمع الجملة الأصلية، سجّل نفسك، وبعدها اسمع الاتنين ورا بعض وقارن. لو المتصفح بيدعم التعرف على الكلام، هيقولك الكلمات اللي فهمها.</p>
    <button class="card" data-go="sounds" style="width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:13px 14px;margin-top:12px;font-family:inherit;color:var(--ink)">
      <span class="wico">${ico('bolt', 16)}</span>
      <span style="flex:1"><b style="font-size:13.5px;display:block">أصوات بتغلط فيها — th / p / v</b>
        <span class="kbd" style="font-size:11.5px">قول كلمة، والمتصفح يقولك سمع إيه، وإحنا نقولك الحرف اللي بان غلط</span></span>
      ${ico('chev', 14, 'transform:rotate(180deg)')}
    </button>
    <div style="margin-top:12px">
      ${pool.map((p, i) => `<button class="card" data-pron="${i}" style="width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:12px 14px;margin-bottom:8px;font-family:inherit;color:var(--ink)">
        <span class="wico">${ico('vol', 16)}</span>
        <span style="flex:1"><b class="en" dir="ltr" style="font-size:13.5px;display:block;text-align:left">${p.say}</b>
          <span class="kbd" style="font-size:11.5px">${pronBest(p.say) ? 'أحسن نطق ' + fmt(pronBest(p.say)) + '٪' : 'وحدة ' + fmt(p.u)}</span></span>
        ${ico('chev', 14, 'transform:rotate(180deg)')}
      </button>`).join('')}
    </div>
  </div>`;
}

let PREC = null, PCHUNKS = [], PURL = null, PSR = null;
const PRES = {}, PURS = {};
function pronSetRes(r, idx) { PSR = r; if (PRON && (idx === undefined || PRON.i === idx)) { PRON.res = r; PRES[PRON.i] = r; } }
function pronSetUrl(u) { PURL = u; if (PRON) { PRON.url = u; PURS[PRON.i] = u; } }
function pronLeave() { if (PREC && PREC.state === 'recording') { try { PREC.stop(); } catch (e) {} } }
function screenPron(i) {
  const pool = pronPool().slice(0, 30);
  const p = pool[i];
  if (!p) return screenPronLab();
  if (!PRON || PRON.i !== i) {
    pronLeave();
    PRON = { i: i, url: PURS[i] || null, res: PRES[i] || null, rec: false };
    PURL = PRON.url; PSR = PRON.res;
  }
  const url = PRON.url;
  const res = PRON.res;
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="pronlab">${ico('chev', 15)} معمل النطق</button>
      <span class="kbd">${fmt(i + 1)} من ${fmt(pool.length)}</span>
    </div>
    <div class="card" style="padding:16px;margin-top:4px;text-align:center">
      <b style="font-size:12.5px;color:var(--muted)">الجملة</b>
      <p class="en" dir="ltr" style="font-size:17px;font-weight:800;margin-top:8px;line-height:1.6">${p.say}</p>
      ${p.ar ? `<p class="kbd" style="margin-top:6px">${p.ar}</p>` : ''}
      <div class="row" style="gap:8px;justify-content:center;margin-top:14px">
        <button class="btn primary" style="padding:12px 18px" data-pronplay>${ico('vol', 16)} الأصلي</button>
        <button class="btn ghost" style="padding:12px 18px" data-pronplay="slow">${ico('vol', 14)} أبطأ</button>
      </div>
    </div>
    <div class="card" style="padding:16px;margin-top:10px;text-align:center">
      <b style="font-size:13px">سجّل صوتك</b>
      <p class="kbd" style="margin-top:4px">دوس سجّل، اقرا الجملة، وبعدها دوس وقّف</p>
      <button class="spk big" data-pronrec aria-label="سجّل" style="margin:12px auto 0;width:80px;height:80px;${PRON.rec ? 'background:linear-gradient(135deg,#6A45F0,#4A22D0);color:#fff;border-color:transparent;animation:recpulse 1.3s ease-out infinite' : ''}">${PRON.rec ? ico('x', 30) : ico('mic', 28)}</button>
      ${url ? `<div style="margin-top:14px">
        <button class="btn ghost" style="padding:12px 18px" data-pronmine>${ico('play', 14)} اسمع تسجيلي</button>
        <button class="btn ghost" style="padding:12px 18px;margin-right:6px" data-proncheck>${ico('check', 14)} اختبر نطقي</button>
      </div>` : ''}
      ${res ? pronResHtml(res) : ''}
    </div>
    ${url ? `<p class="kbd" style="text-align:center;margin-top:10px">اسمع الأصلي وتسميعك ورا بعض، ولو فيه فرق في كلمة راجعها.</p>` : ''}
  </div>`;
}
function pronResHtml(res) {
  if (res.state === 'listening') return `<div class="fb" style="background:var(--tint-amber);color:var(--on-amber);margin-top:12px"><b>بسمعك…</b><span class="fbline">اتكلم بصوت واضح</span></div>`;
  if (res.state === 'unsupported') return `<div class="fb" style="margin-top:12px"><b>التعرف على الكلام مش مدعوم في المتصفح ده</b><span class="fbline">مش هحسبها صح ولا غلط — اسمع الأصلي وتسميعك وقارن بأذنك.</span></div>`;
  if (res.state === 'error') return `<div class="fb bad" style="margin-top:12px"><b>ماحصلش تحقق</b><span class="fbline">${res.msg || 'جرّب تاني واتكلم أوضح.'}</span></div>`;
  const v = srView(res);
  const tips = res.tips || [];
  return `<div class="fb ${res.ok ? 'ok' : 'bad'}" style="margin-top:12px">
    <b>${res.ok ? 'المتصفح فهمك ✓' : 'المتصفح سمع كلام تاني'}</b>
    <span class="fbline">سمع ${fmt(v.hit)} من ${cnt(v.tot, 'word')} صح. ده اللي التعرف على الكلام فهمه — مش تحليل صوت، ومش معناه إن كل حرف مظبوط.</span>
    ${v.miss.length ? `<span class="fbline" style="margin-top:6px"><b>كان المفروض:</b> <span class="en" dir="ltr" style="font-weight:800">${v.miss.join(' ')}</span></span>` : ''}
    ${tips.length ? `<span class="fbline" style="margin-top:8px"><b>راجع الأصوات دي:</b> ${tips.map((t) => '«' + t.w + '» زي «' + t.partner + '»').join(' · ')}</span><span class="fbline">${tips[0].tip}</span>` : ''}
    <div class="row" dir="ltr" style="gap:6px;flex-wrap:wrap;margin-top:8px;justify-content:flex-start">${srChipsHtml(v)}</div>
  </div>`;
}
/* أول صيغة تسجيل مدعومة على المتصفح ده — بدل ما نفشل بلا سبب */
function recMime() {
  const list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  try {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    for (let i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported(list[i])) return list[i];
  } catch (e) {}
  return '';
}
function pronToggleRec() {
  if (PREC && PREC.state === 'recording') { PREC.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('المتصفح ده مش بيسجل صوت'); return; }
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const mt = recMime();
    PREC = mt ? new MediaRecorder(stream, { mimeType: mt }) : new MediaRecorder(stream); PCHUNKS = [];
    PREC.ondataavailable = (e) => { if (e.data && e.data.size) PCHUNKS.push(e.data); };
    PREC.onstop = () => {
      const blob = new Blob(PCHUNKS, { type: (PREC && PREC.mimeType) || mt || 'audio/webm' });
      PURL = URL.createObjectURL(blob);
      stream.getTracks().forEach((t) => t.stop());
      pronSetUrl(PURL);
      if (PRON) PRON.rec = false;
      pronSetRes(null);
      render();
    };
    PREC.start(); PRON.rec = true; render();
  }).catch((e) => { const n = (e && e.name) || ''; toast(n === 'NotAllowedError' ? 'المايك مقفول للسايت — القفل جنب اللينك → الأذونات → الميكروفون → سماح' : n === 'NotFoundError' ? 'مفيش مايك متاح' : 'التسجيل فشل (' + (n || 'unknown') + ')'); });
}
function pronPlayMine() { if (PURL) { const a = new Audio(PURL); a.play(); } }
function pronCheck() {
  const pool = pronPool().slice(0, 30);
  const p = pool[PRON.i]; if (!p) return;
  const myI = PRON.i, mySay = p.say;
  const live = () => PRON && PRON.i === myI;
  if (!SR) { pronSetRes({ state: 'unsupported' }, myI); render(); return; }
  let rec;
  try { rec = new SR(); } catch (e) { pronSetRes({ state: 'unsupported' }, myI); render(); return; }
  try { rec.lang = 'en-US'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 5; } catch (e) {}
  pronSetRes({ state: 'listening' }, myI); render();
  rec.onresult = (e) => {
    const r0 = e.results && e.results[0];
    const alts = [];
    if (r0) for (let i = 0; i < r0.length; i++) { const a = r0[i]; if (a && a.transcript) alts.push(a.transcript); }
    const said = alts[0] || '';
    if (!live()) return;
    const tw = normTxt(mySay).split(' ').filter(Boolean);
    const hw = [];
    alts.forEach((t) => normTxt(t).split(' ').forEach((w) => { if (w && hw.indexOf(w) < 0) hw.push(w); }));
    const diff = tw.map((w) => ({ w: w, ok: hw.indexOf(w) > -1 }));
    const hit = diff.filter((d) => d.ok).length;
    const score = tw.length ? hit / tw.length : 0;
    const ok = score >= 0.7 && tw.length > 0;
    const tips = diff.filter((d) => !d.ok && SND_TIP[d.w]).map((d) => ({ w: d.w, partner: SND_TIP[d.w].partner, tip: SND_TIP[d.w].tip })).slice(0, 2);
    pronSetRes({ state: 'done', heard: said, score: score, diff: diff, ok: ok, say: mySay, tips: tips }, myI);
    if (ok) {
      if (!S.pron) S.pron = {};
      const key = pronKey(mySay);
      const cur = S.pron[key] || { best: 0 };
      S.pron[key] = { best: Math.max(cur.best || 0, Math.round(score * 100)), t: Date.now() };
      skHit('pron', true); addXp(6); sfx('ok');
    } else skHit('pron', false);
    save(); render();
  };
  rec.onerror = (e) => { if (!live()) return; const code = (e && e.error) || 'error'; const msg = code === 'not-allowed' ? 'المتصفح مش مسموح له بالمايك.' : code === 'no-speech' ? 'مسمعتش صوت — جرّب تاني.' : 'حصلت مشكلة في التسجيل.'; pronSetRes({ state: 'error', msg: msg }, myI); render(); };
  rec.onend = () => { if (!live()) return; if (PSR && PSR.state === 'listening') { pronSetRes({ state: 'error', msg: 'مسمعتش صوت — جرّب تاني.' }, myI); render(); } };
  try { rec.start(); } catch (e) { pronSetRes({ state: 'error', msg: 'مش قادر أبدأ التسجيل.' }, myI); render(); }
}
/* ================= مواقف حقيقية: التطبيق بيمثل دور وانت بترد ================= */
const SCENES = [
  { n: 1, unlock: 0, place: 'في المقهى', role: 'النادل', goal: 'اطلب مشروب وادفع', turns: [
    { them: 'Good morning! What would you like?', you: 'اطلب شاي', opts: ['A cup of tea, please.', 'A cup of coffee, please.', 'Just water, please.'], keys: ['tea', 'coffee', 'water', 'شاي', 'قهوة'] },
    { them: 'Sugar?', you: 'قول لأ بأدب', opts: ['No, thank you.', 'Yes, please.', 'Two sugars, please.'], keys: ['no', 'yes', 'لأ', 'أيوه'] },
    { them: 'Here you are. That is ten pounds.', you: 'اشكره وادفع', opts: ['Thank you. Here you are.', 'I do not have money.', 'Can I pay later?'], keys: ['thank', 'here', 'شكرا', 'شكرًا'] },
    { them: 'Thank you. Have a nice day!', you: 'رد عليه', opts: ['You too. Goodbye!', 'No.', 'I am fine.'], keys: ['you too', 'goodbye', 'bye', 'مع السلامة'] }
  ] },
  { n: 2, unlock: 2, place: 'في المحل', role: 'البائع', goal: 'تشتري حاجة وتسأل عن السعر', turns: [
    { them: 'Hello. Can I help you?', you: 'قول عايز تشتري إيه', opts: ['Yes, I want a blue shirt.', 'No, thank you.', 'I am just looking.'], keys: ['want', 'shirt', 'عايز', 'قميص'] },
    { them: 'What size?', you: 'قول المقاس', opts: ['Medium, please.', 'Large, please.', 'Small, please.'], keys: ['medium', 'large', 'small', 'ميديم'] },
    { them: 'Here you are. It is two hundred pounds.', you: 'اسأل لو فيه حاجة أرخص', opts: ['Do you have something cheaper?', 'I will take it.', 'That is too much.'], keys: ['cheaper', 'take', 'أرخص'] },
    { them: 'Yes, this one is one hundred pounds.', you: 'وافق واشكره', opts: ['OK, I will take it. Thank you.', 'No, goodbye.', 'I am sorry.'], keys: ['take', 'thank', 'ok'] }
  ] },
  { n: 3, unlock: 3, place: 'في التليفون', role: 'صاحبك كريم', goal: 'تتفقوا على ميعاد', turns: [
    { them: 'Hello? Is that Youssef?', you: 'أكد إنك هو', opts: ['Yes, it is me.', 'No, wrong number.', 'Who are you?'], keys: ['yes', 'me', 'أيوه'] },
    { them: 'Are you free tomorrow evening?', you: 'قول أيوه واسأل ليه', opts: ['Yes, why?', 'No, I am busy.', 'Maybe.'], keys: ['yes', 'why', 'أيوه'] },
    { them: 'We are playing football at six. Come with us.', you: 'وافق', opts: ['Great! See you at the park.', 'I do not like football.', 'I am tired.'], keys: ['great', 'see you', 'ok', 'تمام'] },
    { them: 'See you tomorrow!', you: 'سلّم عليه', opts: ['See you! Bye.', 'No.', 'Thank you.'], keys: ['see you', 'bye', 'مع السلامة'] }
  ] },
  { n: 4, unlock: 5, place: 'في المطعم', role: 'النادل', goal: 'تطلب أكل وشرب', turns: [
    { them: 'Are you ready to order?', you: 'اطلب أكل', opts: ['Yes. I would like chicken and rice.', 'No, I am not ready.', 'Just water.'], keys: ['chicken', 'rice', 'would like', 'فراخ'] },
    { them: 'And to drink?', you: 'اطلب مشروب', opts: ['Orange juice, please.', 'Tea, please.', 'Nothing, thank you.'], keys: ['juice', 'tea', 'nothing', 'عصير'] },
    { them: 'Anything else?', you: 'قول خلاص كده', opts: ['No, that is all. Thank you.', 'Yes, a salad please.', 'The bill, please.'], keys: ['no', 'all', 'yes', 'لأ'] },
    { them: 'Here is your food. Enjoy!', you: 'اشكره', opts: ['Thank you very much.', 'I did not order this.', 'Where is the bill?'], keys: ['thank', 'شكرا'] }
  ] },
  { n: 5, unlock: 6, place: 'عند الدكتور', role: 'الدكتور', goal: 'تشرح اللي عندك', turns: [
    { them: 'Good morning. What is the problem?', you: 'قول عندك إيه', opts: ['I have a headache.', 'I have a stomach ache.', 'I am fine.'], keys: ['headache', 'stomach', 'صداع'] },
    { them: 'When did it start?', you: 'قول إمتى بدأ', opts: ['Two days ago.', 'Yesterday.', 'Last week.'], keys: ['two days', 'yesterday', 'last week', 'يومين'] },
    { them: 'Take this medicine and drink water. Come back on Sunday.', you: 'اسأل عن الدوا إزاي', opts: ['How many times a day?', 'OK, thank you.', 'I do not want medicine.'], keys: ['how many', 'thank', 'ok'] },
    { them: 'Three times a day after food.', you: 'اشكره وامشي', opts: ['Thank you, doctor. Goodbye.', 'No, thank you.', 'I am busy.'], keys: ['thank', 'goodbye', 'bye'] }
  ] },
  { n: 6, unlock: 7, place: 'في الشغل', role: 'المدير', goal: 'تتفق على شغل النهاردة', turns: [
    { them: 'Good morning, Youssef. Can you start at nine tomorrow?', you: 'وافق', opts: ['Yes, of course.', 'No, I cannot.', 'Maybe later.'], keys: ['yes', 'of course', 'أيوه'] },
    { them: 'Please finish the report today.', you: 'قول هتبعته إمتى', opts: ['No problem. I will send it before six.', 'I need more time.', 'What report?'], keys: ['send', 'before', 'no problem'] },
    { them: 'Thank you. Have a good day.', you: 'رد بالمثل', opts: ['You too. Thank you.', 'Goodbye forever.', 'I am leaving.'], keys: ['you too', 'thank', 'goodbye'] }
  ] },
  { n: 7, unlock: 8, place: 'في البنك', role: 'الموظف', goal: 'تفتح حساب', turns: [
    { them: 'Good afternoon. How can I help you?', you: 'قول عايز تعمل إيه', opts: ['I want to open a bank account.', 'I want to change money.', 'I am just looking.'], keys: ['open', 'account', 'حساب'] },
    { them: 'Do you have your ID card?', you: 'قول أيوه واديهاله', opts: ['Yes, here it is.', 'No, I do not.', 'I forgot it.'], keys: ['yes', 'here', 'no', 'أيوه'] },
    { them: 'Please write your address here.', you: 'قول تمام', opts: ['OK. Thank you.', 'I cannot write.', 'Where is the pen?'], keys: ['ok', 'thank', 'تمام'] }
  ] },
  { n: 8, unlock: 9, place: 'في الفندق', role: 'موظف الاستقبال', goal: 'تعمل حجز ليلة', turns: [
    { them: 'Good evening. Do you have a reservation?', you: 'قول عايز أوضة', opts: ['No. I would like a room, please.', 'Yes, my name is Youssef.', 'I am leaving.'], keys: ['room', 'would like', 'no', 'أوضة'] },
    { them: 'A single room for two nights?', you: 'أكد', opts: ['Yes, that is right.', 'No, one night.', 'Two rooms, please.'], keys: ['yes', 'one night', 'no', 'أيوه'] },
    { them: 'Is breakfast included?', you: 'اسأل عن الفطار', opts: ['Is breakfast included?', 'I do not eat breakfast.', 'Where is the lift?'], keys: ['breakfast', 'included', 'فطار'] },
    { them: 'Yes, from seven to ten. Here is your key.', you: 'اشكره', opts: ['Thank you very much.', 'I do not want it.', 'Goodbye.'], keys: ['thank', 'شكرا'] }
  ] },
  { n: 9, unlock: 10, place: 'في التاكسي', role: 'السواق', goal: 'تقوله تروح فين', turns: [
    { them: 'Where do you want to go?', you: 'قول رايح فين', opts: ['To the station, please.', 'To the airport, please.', 'To the hotel, please.'], keys: ['station', 'airport', 'hotel', 'محطة'] },
    { them: 'OK. It is about twenty minutes.', you: 'اسأل عن السعر', opts: ['How much is it?', 'That is too long.', 'OK, thank you.'], keys: ['how much', 'بكام'] },
    { them: 'Fifty pounds.', you: 'وافق', opts: ['OK. Here you are.', 'That is too much.', 'I will walk.'], keys: ['ok', 'here', 'تمام'] }
  ] },
  { n: 10, unlock: 11, place: 'في المدرسة', role: 'المدرس', goal: 'تعتذر وتشرح', turns: [
    { them: 'Youssef, why were you late today?', you: 'اعتذر واشرح', opts: ['I am sorry. The bus was late.', 'I do not know.', 'I was at home.'], keys: ['sorry', 'bus', 'late', 'أسف'] },
    { them: 'Please come early tomorrow. We have a test.', you: 'قول إنك فاهم', opts: ['I know. I will be here at eight.', 'I do not want a test.', 'What test?'], keys: ['know', 'will be', 'eight', 'فاهم'] },
    { them: 'Good. Sit down, please.', you: 'اشكره', opts: ['Thank you, sir.', 'No.', 'I am leaving.'], keys: ['thank', 'شكرا'] }
  ] }
];
function scenesOpen() { return SCENES.filter((s) => passedCount() >= s.unlock); }
function rpSaved(n) { return (S.rp && S.rp[n]) || null; }

let RP = null;
function rpStart(n) { RP = { n: n, i: 0, log: [], typed: '', fb: null, tries: 0, ok1: 0, done: false }; }
function rpScene(n) { return SCENES.filter((s) => s.n === n)[0]; }
function rpMatch(txt, turn) {
  const t = normTxt(txt);
  if (!t) return false;
  const o = (turn.opts || []).map(normTxt);
  if (o.indexOf(t) > -1) return true;
  const keys = turn.keys || [];
  return keys.some((k) => t.indexOf(normTxt(k)) > -1);
}
function rpLine(who, txt) {
  if (who === 'them') return `<div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px">
      <span class="wico" style="flex:none">${ico('vol', 14)}</span>
      <div class="en" dir="ltr" style="background:var(--tint-mint);color:var(--on-mint);padding:9px 12px;border-radius:12px;font-size:14px;text-align:left;max-width:82%">${txt}</div></div>`;
  return `<div style="display:flex;justify-content:flex-end;margin-bottom:8px">
      <div class="en" dir="ltr" style="background:var(--tint-blue);color:var(--on-blue);padding:9px 12px;border-radius:12px;font-size:14px;text-align:left;max-width:82%">${txt}</div></div>`;
}
function screenRpList() {
  const open = scenesOpen();
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="skilllessons" data-k="speak">${ico('chev', 15)} الكلام</button>
      <span class="kbd">${fmt(open.length)} من ${fmt(SCENES.length)}</span>
    </div>
    <p class="h1" style="font-size:20px">مواقف حقيقية</p>
    <p class="sub" style="margin-top:4px">التطبيق بيمثل دور، وانت بترد. تقدر تختار رد من المقترحين، أو تكتب ردك بكلماتك.</p>
    <div style="margin-top:12px">
      ${SCENES.map((s) => {
        const on = passedCount() >= s.unlock;
        const sv = rpSaved(s.n);
        return on ? `<button class="card" data-rp="${s.n}" style="width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:12px 14px;margin-bottom:8px;font-family:inherit;color:var(--ink)">
          <span class="wico" style="flex:none">${sv ? ico('check', 15) : ico('play', 14)}</span>
          <span style="flex:1"><b style="font-size:14px;display:block">${s.place}</b>
            <span class="kbd" style="font-size:11.5px">${s.goal} · ${fmt(s.turns.length)} رد</span></span>
          ${ico('chev', 14, 'transform:rotate(180deg)')}</button>`
        : `<div class="card" style="width:100%;display:flex;align-items:center;gap:10px;padding:12px 14px;margin-bottom:8px;opacity:.55">
          <span class="wico" style="flex:none">${ico('lock', 14)}</span>
          <span style="flex:1"><b style="font-size:14px;display:block">${s.place}</b>
            <span class="kbd" style="font-size:11.5px">يفتح بعد ${fmt(s.unlock)} وحدة</span></span></div>`;
      }).join('')}
    </div>
  </div>`;
}
function screenRp(n) {
  const s = rpScene(n);
  if (!s) return screenRpList();
  if (!RP || RP.n !== n) rpStart(n);
  const t = s.turns[RP.i];
  if (RP.done || !t) {
    const total = s.turns.length;
    const acc = RP.log.length;
    return `<div class="screen">
      <div class="between" style="margin-bottom:8px">
        <button class="backbtn" data-go="rplist">${ico('chev', 15)} المواقف</button>
        <span class="kbd">${s.place}</span>
      </div>
      <div class="card" style="padding:18px;margin-top:6px;text-align:center">
        <span class="wico" style="width:52px;height:52px;margin:0 auto">${ico('check', 26)}</span>
        <p class="h1" style="font-size:19px;margin-top:10px">خلصت المشهد</p>
        <p class="kbd" style="margin-top:6px">${s.place} — ${fmt(acc)} رد من ${fmt(total)}</p>
        ${RP.ok1 === total ? `<p class="sub" style="margin-top:8px">كل الردود من أول مرة. جرّب مشهد تاني.</p>` : `<p class="sub" style="margin-top:8px">الردود اللي محتاجة تدريب اتسجلت، تقدر تعيد المشهد.</p>`}
      </div>
      <div class="card" style="padding:14px;margin-top:10px">
        <b style="font-size:12.5px;color:var(--muted)">المحادثة كاملة</b>
        <div style="margin-top:10px">${RP.log.map((l) => rpLine(l[0], l[1])).join('')}</div>
      </div>
      <div class="row" style="gap:8px;margin-top:12px">
        <button class="btn primary" style="flex:1;padding:14px" data-rprestart="${n}">أعد المشهد</button>
        <button class="btn ghost" style="flex:1;padding:14px" data-go="rplist">مشهد تاني</button>
      </div>
    </div>`;
  }
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <button class="backbtn" data-go="rplist">${ico('chev', 15)} المواقف</button>
      <span class="kbd">${fmt(RP.i + 1)} من ${fmt(s.turns.length)}</span>
    </div>
    <div class="card" style="padding:13px 14px;margin-top:4px;display:flex;align-items:center;gap:8px">
      <span class="wico" style="flex:none">${ico('brain', 15)}</span>
      <span style="flex:1"><b style="font-size:13px">${s.place}</b><span class="kbd" style="display:block;font-size:11.5px">${s.role} بيتكلم معاك · ${s.goal}</span></span>
    </div>
    <div style="margin-top:12px">
      ${RP.log.map((l) => rpLine(l[0], l[1])).join('')}
      <div style="display:flex;gap:8px;align-items:flex-start">
        <button class="spk" data-rpsay style="width:34px;height:34px;flex:none" aria-label="اسمع">${ico('vol', 15)}</button>
        <div class="en" dir="ltr" style="background:var(--tint-mint);color:var(--on-mint);padding:10px 13px;border-radius:12px;font-size:14.5px;text-align:left;max-width:84%">${t.them}</div>
      </div>
    </div>
    <div class="card" style="padding:14px;margin-top:12px">
      <b style="font-size:12.5px;color:var(--muted)">ردك — ${t.you}</b>
      <div style="margin-top:9px">
        ${t.opts.map((o) => `<button class="btn ghost full" style="margin-bottom:7px;padding:12px;font-family:inherit" data-rpopt="${o.replace(/"/g, '&quot;')}"><span class="en" dir="ltr" style="font-size:13.5px">${o}</span></button>`).join('')}
      </div>
      <div style="margin-top:10px;display:flex;gap:7px">
        <input class="en" id="rpIn" dir="ltr" placeholder="أو اكتب ردك بالإنجليزي" value="${(RP.typed || '').replace(/"/g, '&quot;')}" style="flex:1;padding:12px;border-radius:11px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-size:13.5px;text-align:left">
        <button class="btn primary" style="padding:12px 15px" data-rpsend>${ico('check', 16)}</button>
      </div>
      ${RP.fb ? `<div class="fb bad" style="margin-top:10px"><b>الرد ده مش واضح في الموقف</b><span class="fbline">ممكن تقول: <span class="en" dir="ltr">${RP.fb}</span></span>
        <button class="btn ghost full" style="margin-top:8px;padding:11px" data-rpuse="${RP.fb.replace(/"/g, '&quot;')}">استخدم الرد ده وكمّل</button></div>` : ''}
    </div>
  </div>`;
}
function rpAccept(txt) {
  const s = rpScene(RP.n); const t = s.turns[RP.i];
  RP.log.push(['them', t.them]);
  RP.log.push(['me', txt]);
  if (!RP.fb) RP.ok1++;
  RP.i++; RP.typed = ''; RP.fb = null;
  if (RP.i >= s.turns.length) {
    RP.done = true;
    if (!S.rp) S.rp = {};
    const cur = S.rp[RP.n] || { best: 0 };
    S.rp[RP.n] = { done: 1, best: Math.max(cur.best || 0, RP.ok1), t: Date.now() };
    skHit('speak', true); addXp(10); sfx('ok'); save();
  }
  render();
}
function rpSend() {
  if (!RP) return;
  const s = rpScene(RP.n); const t = s.turns[RP.i];
  const el = document.getElementById('rpIn');
  const txt = ((el && el.value) || RP.typed || '').trim();
  if (!txt) { toast('اكتب ردك الأول'); return; }
  if (rpMatch(txt, t)) { rpAccept(txt); return; }
  RP.fb = t.opts[0]; render();
}
/* ================= دوس على أي كلمة في أي نص إنجليزي ================= */
let TAPIDX = null;
function tapIndex() {
  if (TAPIDX) return TAPIDX;
  TAPIDX = {};
  (typeof WORDS !== 'undefined' ? WORDS : []).forEach((w) => {
    const k = String(w.en || '').toLowerCase().trim();
    if (k && !TAPIDX[k]) TAPIDX[k] = w;
  });
  if (typeof STORY !== 'undefined') STORY.forEach((e) => (e.gloss || []).forEach((g) => {
    const k = String(g[0] || '').toLowerCase().trim();
    if (k && !TAPIDX[k]) TAPIDX[k] = { en: g[0], ar: g[1], pr: '' };
  }));
  return TAPIDX;
}
function tapForms(w) {
  const s = String(w || '').toLowerCase().replace(/[^a-z']/g, '');
  const out = [s];
  if (s.length > 3) {
    if (/ies$/.test(s)) out.push(s.slice(0, -3) + 'y');
    if (/es$/.test(s)) out.push(s.slice(0, -2));
    if (/s$/.test(s) && !/ss$/.test(s)) out.push(s.slice(0, -1));
    if (/ied$/.test(s)) out.push(s.slice(0, -3) + 'y');
    if (/ed$/.test(s)) { out.push(s.slice(0, -2)); out.push(s.slice(0, -1)); }
    if (/ing$/.test(s)) { out.push(s.slice(0, -3)); out.push(s.slice(0, -3) + 'e'); }
  }
  return out;
}
function tapLook(w) {
  const idx = tapIndex();
  const forms = tapForms(w);
  for (let i = 0; i < forms.length; i++) if (idx[forms[i]]) return idx[forms[i]];
  return null;
}
function tapWordHtml(word, glossMap) {
  if (!/[A-Za-z]/.test(word)) return word;
  const key = word.toLowerCase().replace(/[^a-z']/g, '');
  if (glossMap && glossMap[key] !== undefined) return `<span class="tapw" data-gloss="${glossMap[key]}">${word}</span>`;
  /* الكلمة اللي مش هتلاقي معنى ما تبقاش عنصر بيوعد بالضغط: نص عادي.
     عنصر بيفتح «مش في قائمة كلماتك» بيعلّم المستخدم إن الضغط مش مفيد. */
  if (!tapLook(word)) return word;
  return `<span class="tapw" data-tapw="${word.replace(/"/g, '')}">${word}</span>`;
}
function tapText(text, glossPairs) {
  try { tapCss(); } catch (e) {}   /* النمط لازم يبان من أول رسم، مش بعد أول ضغطة */
  const gm = {};
  (glossPairs || []).forEach((p, i) => { gm[String(p[0]).toLowerCase()] = i; });
  return String(text).split(/(\s+)/).map((chunk) => {
    if (!chunk.trim()) return chunk;
    const m = chunk.match(/^([^A-Za-z]*)([A-Za-z'’-]+)([^A-Za-z]*)$/);
    if (!m) return chunk;
    return m[1] + tapWordHtml(m[2], gm) + m[3];
  }).join('');
}
function tapCss() {
  if (document.getElementById('tapcss')) return;
  const st = document.createElement('style');
  st.id = 'tapcss';
  /* نمط واحد لكل كلمة قابلة للضغط: خط منقّط تحت الحرف مش على خط الأساس (كان بيلمس الحروف) */
  st.textContent = '.tapw{cursor:pointer;text-decoration:underline dotted;text-decoration-color:rgba(90,110,170,.5);text-decoration-thickness:1px;text-underline-offset:3px}.tapw:active{background:var(--tint-blue,rgba(90,120,220,.15))}'
    + '#tapsheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:var(--card,#fff);border-radius:20px 20px 0 0;box-shadow:0 -10px 40px rgba(20,30,60,.22);padding:16px 18px calc(18px + env(safe-area-inset-bottom));transform:translateY(105%);transition:transform .22s ease;max-height:60vh}'
    + '#tapsheet.on{transform:translateY(0)}#tapbg{position:fixed;inset:0;background:rgba(10,15,35,.32);z-index:9998;opacity:0;pointer-events:none;transition:opacity .2s}#tapbg.on{opacity:1;pointer-events:auto}'
    + '#tapsheet .tw{font-size:19px;font-weight:800}#tapsheet .ta{font-size:15px;margin-top:6px;color:var(--ink)}#tapsheet .tp{font-size:12.5px;color:var(--muted);margin-top:4px}';
  document.head.appendChild(st);
}
function tapShow(word) {
  tapCss();
  const w = String(word || '').trim();
  if (!w) return;
  const hit = tapLook(w);
  let bg = document.getElementById('tapbg');
  let sh = document.getElementById('tapsheet');
  if (!bg) { bg = document.createElement('div'); bg.id = 'tapbg'; bg.addEventListener('click', tapHide); document.body.appendChild(bg); }
  if (!sh) { sh = document.createElement('div'); sh.id = 'tapsheet'; document.body.appendChild(sh); }
  const ar = hit && hit.ar ? hit.ar : '';
  const pr = hit && hit.pr ? hit.pr : '';
  sh.innerHTML = `<div class="between"><span class="kbd">${hit ? 'كلمة من قائمتك' : 'مش في قائمة كلماتك'}</span><button class="btn ghost" style="padding:8px 12px" data-tapclose>${ico('x', 15)}</button></div>
    <div class="tw en" dir="ltr" style="text-align:left;margin-top:6px">${escH(w)}</div>
    ${ar ? `<div class="ta">${escH(ar)}</div>` : `<div class="ta" style="color:var(--muted);font-size:13px">مش لاقيها في الكلمات اللي درستها — تقدر تسمعها وتكمّل.</div>`}
    ${(PRON_VISIBLE && pr) ? `<div class="tp en" dir="ltr" style="text-align:left">${escH(pr)}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:12px">
      <button class="btn primary" style="flex:1;padding:13px" data-tapplay>${ico('vol', 15)} اسمع</button>
      ${hit ? `<button class="btn ghost" style="flex:1;padding:13px" data-tapadd>${ico('star', 15)} حطها في المراجعة</button>` : ''}
    </div>`;
  bg.classList.add('on'); sh.classList.add('on');
  const pb = sh.querySelector('[data-tapplay]'); if (pb) pb.addEventListener('click', () => speak(w, .85));
  const cb = sh.querySelector('[data-tapclose]'); if (cb) cb.addEventListener('click', tapHide);
  const ab = sh.querySelector('[data-tapadd]');
  if (ab) ab.addEventListener('click', () => {
    if (!S.words) S.words = {};
    const id = hit.id || (hit.t + '|' + hit.en);
    if (!S.words[id]) { S.words[id] = { box: 0, due: todayKey(), seen: 0, ok: 0, reps: 1, last: todayKey() }; addXp(1); save(); toast('اتحفظت في المراجعة'); }
    else toast('هي في المراجعة أصلاً');
    tapHide();
  });
}
function tapHide() {
  const bg = document.getElementById('tapbg'), sh = document.getElementById('tapsheet');
  if (bg) bg.classList.remove('on');
  if (sh) sh.classList.remove('on');
}
document.addEventListener('click', (e) => {
  const t = e.target.closest ? e.target.closest('[data-tapw]') : null;
  if (!t) return;
  e.preventDefault(); e.stopPropagation();
  tapShow(t.getAttribute('data-tapw'));
}, true);
/* أزرار مودال النتيجة: معالج مفوّض على المستند — المودال بيتنقل لـ body وبيتعاد بناؤه،
   واللمس على أندرويد كان بيضيع لما المستمع يتفك. ده بيشتغل مهما حصل. */
document.addEventListener('click', (e) => {
  const t = (e.target && e.target.closest) ? e.target.closest('[data-tsaymodalok],[data-tsaymodalretry]') : null;
  if (!t) return;
  e.preventDefault();
  if (t.hasAttribute('data-tsaymodalretry')) {
    if (typeof TSAY !== 'undefined' && TSAY) TSAY.modal = false;
    try { document.querySelectorAll('body > [data-tsaymodal]').forEach((x) => x.remove()); } catch (e2) {}
    if (typeof tsayRetry === 'function') tsayRetry();
    return;
  }
  if (typeof tsayModalOk === 'function') tsayModalOk();
  else { if (typeof TSAY !== 'undefined' && TSAY) TSAY.modal = false; if (typeof render === 'function') render(); }
}, true);
/* ================= صفحة التقدم الشاملة: 7 مهارات من سجل الاستخدام الفعلي ================= */
function prWordStats() {
  const ws = Object.values(S.words || {});
  const started = ws.length;
  const mastered = ws.filter((w) => masteryOf(S.words[w.id]).mastered).length;
  const total = (typeof WORDS !== 'undefined' && WORDS.length) ? WORDS.length : 1184;
  return { started: started, mastered: mastered, total: total };
}
function prSkillLevel(k) {
  if (k !== 'word') return skProg(k).lv;
  const m = prWordStats().mastered;
  const lv = SKMETA.word.lv || [];
  let out = 1;
  for (let i = 0; i < lv.length; i++) {
    const need = [100, 250, 500, 750, 1184][i] || 0;
    if (m >= need) out = i + 2;
  }
  return Math.min(5, out);
}
function prSkillRow(k) {
  const meta = SKMETA[k];
  let lessonsDone = 0, lessonsTotal = 0;
  try {
    const list = skillLessonList(k) || [];
    lessonsTotal = list.length;
    lessonsDone = list.filter((l) => l.done).length;
  } catch (e) {}
  const s = (S.sk && S.sk[k]) || { n: 0, ok: 0, best: 0 };
  const drills = s.n || 0;
  const acc = drills ? Math.round(((s.ok || 0) / drills) * 100) : 0;
  let pct = 0, extra = '';
  if (k === 'word') {
    const w = prWordStats();
    const wl = (() => { try { return skillLessonList('word') || []; } catch (e) { return []; } })();
    const doneN = wl.filter((l) => l.done).length, totN = wl.length || 1;
    const wordPct = Math.round((w.mastered / (w.total || 1)) * 100);
    const lessonPct = Math.round((doneN / totN) * 100);
    /* الدرجة المركّبة = متوسط الرقمين المعروضين على نفس السطر. مسمّاة «مركّبة» مش «تقدمك»
       عشان محدش يقراها كأنها نسبة واحدة من عنصر واحد. */
    const avgPct = Math.round((lessonPct + wordPct) / 2);
    pct = avgPct;
    extra = `دروس ${fmt(doneN)} من ${fmt(totN)} = ${fmt(lessonPct)}٪ · كلمات ${fmt(w.mastered)} من ${fmt(w.total)} = ${fmt(wordPct)}٪ · <span style="white-space:nowrap">درجة مركّبة ${fmt(avgPct)}٪</span>`;
  } else {
    pct = Math.round((Math.min(lessonsDone, lessonsTotal) / (lessonsTotal || 1)) * 100);
    extra = lessonsTotal ? `${fmt(lessonsDone)} من ${cnt(lessonsTotal, 'lesson')}` : 'مفيش دروس لسه';
  }
  const rawLvl = prSkillLevel(k);
  const cappedLvl = (k === 'word') ? rawLvl : Math.max(1, Math.min(rawLvl, 1 + Math.floor(pct / 20)));
  return { k: k, meta: meta, lvl: cappedLvl, lessonsDone: lessonsDone, lessonsTotal: lessonsTotal, drills: drills, acc: acc, pct: pct, extra: extra, best: s.best || 0 };
}
function prLastActivity() {
  const days = Object.keys(S.days || {}).sort();
  if (!days.length) return 'لسه مافيش نشاط';
  const last = days[days.length - 1];
  const today = todayKey();
  const d = dayDiff(last, today);
  if (d <= 0) return 'النهاردة';
  if (d === 1) return 'امبارح';
  return `قبل ${cnt(d, 'day')} (${last})`;
}
function screenProgress() {
  const rows = Object.keys(SKMETA).map(prSkillRow);
  const active = rows.filter((r) => r.drills > 0 || r.lessonsDone > 0);
  const withAcc = active.filter((r) => r.drills >= 5).sort((a, b) => b.acc - a.acc);
  const strong = withAcc[0];
  const weak = withAcc.length > 1 ? withAcc[withAcc.length - 1] : null;
  const w = prWordStats();
  const totalDrills = rows.reduce((n, r) => n + r.drills, 0);
  const started = w.started, mastered = w.mastered, rest = Math.max(0, w.total - started);
  const lv = levelOf(S.xp || 0);
  const days = [];
  for (let i = 27; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = d.toISOString().slice(0, 10); days.push(S.days[k] || 0); }
  const mx = Math.max(1, ...days);
  const heatColor = (n) => (n ? ['#DDD8FB', '#B4AAFA', '#7A64F2', '#5B34E8'][Math.min(3, Math.ceil((n / mx) * 4) - 1)] : 'var(--sunken)');
  const tiles = [
    ['كلمة بدأتها', started, 'layers', 'var(--primary)', 'var(--primary-soft)'],
    ['كلمة متقنة', mastered, 'check', 'var(--success)', 'var(--success-soft)'],
    ['يوم ورا بعض', S.streak || 0, 'fire', 'var(--accent-ink)', 'var(--accent-soft)'],
    ['تدريب محلول', totalDrills, 'bolt', 'var(--info)', 'var(--info-soft)'],
  ];
  return `<div class="screen"><div class="md">
    <div class="head">
      <div><div class="h1">تقدمك</div><div class="sub">آخر ٢٨ يوم · من سجلك على الجهاز</div></div>
      <span class="chip violet">${ico('trophy', 14)} مستوى <span class="en">${fmt(lv)}</span></span>
    </div>

    <div class="grid2">
      ${tiles.map(([k, v, ic, col, bg]) => `<div class="tile" style="padding:12px 14px">
        <div class="row" style="justify-content:space-between;align-items:flex-start">
          <div class="lead" style="width:30px;height:30px;border-radius:10px;background:${bg};color:${col}">${ico(ic, 16)}</div>
        </div>
        <div class="v" style="margin-top:6px"><span class="en">${fmt(v)}</span></div>
        <div class="k">${k}</div>
      </div>`).join('')}
    </div>

    <div class="card" style="margin-top:10px;padding:12px 14px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <span class="h3" style="font-size:15px">أيام المذاكرة</span>
        <span class="sub" style="font-size:11px">آخر ٢٨ يوم</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">
        ${days.map((n) => `<div style="aspect-ratio:1;border-radius:6px;background:${heatColor(n)}"></div>`).join('')}
      </div>
    </div>

    <div class="card" style="margin-top:10px;padding:12px 14px">
      <div class="row" style="justify-content:space-between;margin-bottom:8px">
        <span class="h3" style="font-size:15px">توزيع الحفظ</span>
        <span class="sub mono"><span class="en">${fmt(w.total)}</span> كلمة</span>
      </div>
      <div style="display:flex;height:12px;border-radius:999px;overflow:hidden;gap:2px">
        <div style="width:${Math.round((mastered / w.total) * 100)}%;background:var(--success)"></div>
        <div style="width:${Math.round(((started - mastered) / w.total) * 100)}%;background:var(--accent)"></div>
        <div style="width:${Math.round((rest / w.total) * 100)}%;background:var(--sunken)"></div>
      </div>
      <div class="row" style="justify-content:space-between;margin-top:10px">
        <div class="row" style="gap:6px"><span style="width:8px;height:8px;border-radius:999px;background:var(--success)"></span><span class="sub" style="font-size:12px">متقنة <span class="en">${fmt(mastered)}</span></span></div>
        <div class="row" style="gap:6px"><span style="width:8px;height:8px;border-radius:999px;background:var(--accent)"></span><span class="sub" style="font-size:12px">بتراجع <span class="en">${fmt(started - mastered)}</span></span></div>
        <div class="row" style="gap:6px"><span style="width:8px;height:8px;border-radius:999px;background:var(--sunken)"></span><span class="sub" style="font-size:12px">لسه <span class="en">${fmt(rest)}</span></span></div>
      </div>
    </div>

    ${(() => {
      const lessonsN = rows.reduce((n, r) => n + r.lessonsDone, 0);
      const badges = [
        { t: 'أول درس', ok: lessonsN > 0, ic: 'play', col: 'var(--primary)', bg: 'var(--primary-soft)' },
        { t: 'أول كلمة', ok: mastered > 0, ic: 'check', col: 'var(--success)', bg: 'var(--success-soft)' },
        { t: fmt(10) + ' كلمات', ok: started >= 10, ic: 'star', col: 'var(--accent-ink)', bg: 'var(--accent-soft)' },
        { t: '٥ دروس', ok: lessonsN >= 5, ic: 'bolt', col: 'var(--info)', bg: 'var(--info-soft)' },
      ];
      const got = badges.filter((b) => b.ok).length;
      return `<div class="sect"><span class="st">الإنجازات</span><span class="sl"><span class="en">${fmt(got)} من ${fmt(badges.length)}</span></span></div>
      <div class="row" style="gap:8px">
        ${badges.map((b) => `<div class="card" style="flex:1;padding:9px 6px;text-align:center;border-radius:15px;${b.ok ? '' : 'opacity:.5'}">
          <div style="width:30px;height:30px;margin:0 auto;border-radius:10px;background:${b.ok ? b.bg : 'var(--sunken)'};color:${b.ok ? b.col : 'var(--ink4)'};display:flex;align-items:center;justify-content:center">${ico(b.ok ? b.ic : 'lock', 17)}</div>
          <div style="font-size:11px;font-weight:600;margin-top:5px">${b.t}</div></div>`).join('')}
      </div>`;
    })()}

    <div class="sect"><span class="st">المهارات</span><span class="sl">${fmt(active.length)} شغالة</span></div>
    <div class="card" style="padding:2px 14px">
      ${rows.map((r) => `<button class="rowitem" data-skgo="${r.k}" style="border:0;background:none;font-family:inherit;color:inherit;text-align:right;cursor:pointer">
        <span class="lead" style="width:34px;height:34px;border-radius:11px;background:${mdSkillBg(r.k)};color:${mdSkillColor(r.k)}">${ico(r.meta.ic, 17)}</span>
        <span class="grow">
          <span class="row" style="justify-content:space-between"><b style="font-size:14px">${r.meta.name}</b><span class="sub mono" style="font-size:11.5px"><span class="en">دروس خلصت ${fmt(r.pct)}٪</span></span></span>
          <span class="bar sm" style="margin-top:6px;display:block"><i style="width:${r.pct}%;background:${mdSkillColor(r.k)}"></i></span>
          ${r.k === 'word' && r.extra ? `<span class="sub" style="display:block;margin-top:6px;font-size:11px;line-height:1.6;text-align:right">${r.extra}</span>` : ''}
        </span>
      </button>`).join('')}
    </div>


    <div class="card" style="padding:11px 14px;margin-top:10px;text-align:center">
      <span class="sub" style="font-size:11.5px;font-weight:700">النسخة <span class="en" dir="ltr">${APP_VER}</span> · بناء <span class="en" dir="ltr">${BUILD_SHA}</span></span>
      ${(S.aiLog && S.aiLog.length) ? `<div class="sub" style="font-size:11px;margin-top:6px;opacity:.85">آخر رفض مزوّد: <span class="en" dir="ltr">${escH(String(S.aiLog[0].n))} (${fmt(S.aiLog[0].s)})${S.aiLog[0].k ? ' · ' + escH(String(S.aiLog[0].k)) : ''}</span> · ${fmt((S.aiLog || []).length)} في السجل</div>` : ''}
    </div>

    <div class="card" style="padding:13px 14px;margin-top:10px">
      <b style="font-size:14px">قراءة سريعة</b>
      ${strong ? `<p class="sub" style="margin-top:6px;font-size:12.5px">أقوى مهارة: <b>${strong.meta.name}</b> بدقة <span class="en">${fmt(strong.acc)}٪</span> في <span class="en">${fmt(strong.drills)}</span> تدريب.</p>` : `<p class="sub" style="margin-top:6px;font-size:12.5px">لسه مافيش بيانات كفاية — اتمرن شوية في أي مهارة وهتظهر هنا.</p>`}
      ${weak ? `<p class="sub" style="margin-top:4px;font-size:12.5px">محتاجة تدريب زيادة: <b>${weak.meta.name}</b> بدقة <span class="en">${fmt(weak.acc)}٪</span>.</p>` : ''}
    </div>
  </div></div>`;
}

function lfNorm(s) { return String(s || '').toLowerCase().replace(/[.,!?;:'"’]/g, ' ').replace(/\s+/g, ' ').trim(); }
function lfWords(s) { return lfNorm(s).split(' ').filter(Boolean); }
function lfDictOk(txt, say) {
  const a = lfWords(say), b = lfWords(txt);
  if (!b.length) return false;
  const hit = a.filter((w) => b.indexOf(w) > -1).length;
  return a.length > 0 && hit / a.length >= 0.8;
}
function lfDialogueFor(n) {
  if (typeof DIALOGS === 'undefined') return null;
  const open = DIALOGS.filter((d) => d.unlock <= n);
  return open.length ? open[open.length - 1] : null;
}
/* ================= بنك الأسئلة الإنتاجية =================
   السؤال النصي القديم كان واحد لكل دروس الكتابة (١٠٨ درس)، فالمستخدم شافه بنصه.
   هنا بنك بأنواع مختلفة فعلًا، لكل نوع معيار تصحيح صريح، وبيتدوّر كل جلسة ويستبعد
   اللي اتستخدم قبل كده. المفتاح (model) مكتوب بالإيد ومتحقق — مش مولّد. */
const LF_TYPES = {
  self: { label: 'اكتب عن نفسك', minWords: 5 },
  fix: { label: 'صحّح الجملة', minWords: 3 },
  situation: { label: 'كمّل الموقف', minWords: 5 },
  tense: { label: 'حوّل الزمن', minWords: 4 },
  order: { label: 'رتّب الكلمات', minWords: 3 },
  rephrase: { label: 'قول نفس المعنى بطريقة تانية', minWords: 3 },
  best: { label: 'اختار الأنسب', minWords: 0 }
};
const LFBANK = {
  write: [
    { type: 'fix', ar: 'الجملة دي فيها غلطة واحدة في الفعل. اكتبها صح:', given: 'My brother go to school every day.', model: 'My brother goes to school every day.', why: 'مع he/she/it الفعل بياخد s.' },
    { type: 'self', ar: 'اكتب جملة عن يومك: بتصحى إمتى.', model: 'I wake up at seven and I go to work.', why: 'فاعل + فعل + باقي الجملة.' },
    { type: 'tense', ar: 'حوّل الجملة دي للماضي:', given: 'I eat breakfast at home.', model: 'I ate breakfast at home.', why: 'eat في الماضي بتبقى ate.' },
    { type: 'situation', ar: 'واحد بيسألك «What do you do?» — رد بجملة كاملة.', model: 'I am a student and I study English.', why: 'الرد بيقول شغلك أو دراستك.' },
    { type: 'rephrase', ar: 'قول نفس المعنى بطريقة تانية:', given: 'I like tea very much.', model: 'I love tea.', why: 'like very much = love.' },
    { type: 'fix', ar: 'في غلطة في حرف الجر. صحّح الجملة:', given: 'I am from in Egypt.', model: 'I am from Egypt.', why: 'from وبس — مفيش in بعدها.' },
    { type: 'order', ar: 'رتّب الكلمات عشان تبقى سؤال صح:', model: 'Where do you live?', why: 'أداة السؤال + do + الفاعل + الفعل.' },
    { type: 'tense', ar: 'حوّل الجملة للمستقبل بـ will:', given: 'She visits her family on Friday.', model: 'She will visit her family on Friday.', why: 'بعد will الفعل بيرجع للمصدر.' },
    { type: 'self', ar: 'اكتب عن عيلتك: عندك كام أخ وأخت؟', model: 'I have one brother and two sisters.', why: 'الجمع بياخد s.' },
    { type: 'fix', ar: 'الجملة دي محتاجة فعل be. صحّحها:', given: 'My father a doctor.', model: 'My father is a doctor.', why: 'لازم فعل: is.' },
    { type: 'situation', ar: 'انت في محل وبتسأل عن السعر بأدب. اكتب سؤالك كامل.', model: 'How much is this shirt, please?', why: 'how much للسعر.' },
    { type: 'rephrase', ar: 'قولها بجملة تانية من غير very:', given: 'The bag is very big.', model: 'The bag is big.', why: 'very مش لازم.' }
  ],
  speak: [
    /* كل سؤال بيقول التركيب المطلوب، والشرط اللي بيتقاس في check.alts: أي صيغة من كل مجموعة تكفي */
    { type: 'self', ar: 'قول اسمك وبلدك: ابدأ بـ My name is وقول بلدك بـ I am from.', model: 'My name is Ahmed and I am from Egypt.', why: 'اسمك + البلد.',
      /* الصيغ المقبولة واسعة عن قصد: رفض جملة سليمة أخطر من قبول جملة ناقصة */
      check: { alts: [['my name is', "my name's", 'my name', 'i am called', "i'm ", 'i am '],
        ['i am from', "i'm from", 'i live in', 'from']], min: 4 } },
    { type: 'situation', ar: 'قول جملة التعارف: Nice to meet you.', model: 'Nice to meet you.', why: 'جملة التعارف.',
      check: { alts: [['nice to meet you', 'nice meeting you', 'pleased to meet you']] } },
    { type: 'self', ar: 'قول عندك كام أخ وأخت، وابدأ بـ I have.', model: 'I have two brothers and one sister.', why: 'الجمع بياخد s.',
      check: { alts: [['i have', "i've got", 'i have got'], ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']] } },
    { type: 'situation', ar: 'اسأل عن معنى كلمة، وابدأ بـ What does.', model: 'What does this word mean?', why: 'سؤال عن المعنى.',
      check: { alts: [['what does', 'what is the meaning', 'what does it mean']] } },
    { type: 'self', ar: 'قول بتدرس إيه، وابدأ بـ I study.', model: 'I study English every day.', why: 'فعل + مفعول.',
      check: { alts: [['i study', "i'm studying", 'i am studying']] } },
    { type: 'situation', ar: 'اطلب من حد يكرر، وابدأ بـ Can you repeat.', model: 'Can you repeat that, please?', why: 'طلب مهذب.',
      check: { alts: [['can you repeat', 'could you repeat', 'say that again', 'repeat that']] } },
    { type: 'self', ar: 'قول بتاكل إيه في الفطار، وابدأ بـ I eat.', model: 'I eat bread and cheese for breakfast.', why: 'for breakfast.',
      check: { alts: [['i eat', 'i have', 'i usually eat']] } },
    { type: 'situation', ar: 'اسأل عن السعر، وابدأ بـ How much.', model: 'How much does this bag cost?', why: 'how much + does.',
      check: { alts: [['how much']] } },
    { type: 'self', ar: 'قول ساكن فين، وابدأ بـ I live in.', model: 'I live in Cairo with my family.', why: 'live in + مكان.',
      check: { alts: [['i live in', 'i live at', "i'm living in", 'i am living in']] } }
  ],
  listen: [
    { type: 'best', ar: 'اسمع: هو بيصحى الساعة كام؟', say: 'I wake up at seven every morning.', opts: ['سبعة', 'تسعة', 'عشرة'], a: 0, why: 'at seven = الساعة سبعة.' },
    { type: 'best', ar: 'اخته بتشتغل فين؟', say: 'My sister works in a hospital.', opts: ['مستشفى', 'مدرسة', 'محل'], a: 0, why: 'hospital = مستشفى.' },
    { type: 'best', ar: 'بيروحوا إسكندرية بإيه؟', say: 'We go to Alexandria by train.', opts: ['قطر', 'أتوبيس', 'عربية'], a: 0, why: 'by train = بالقطر.' },
    { type: 'best', ar: 'الاجتماع بيبدأ إمتى؟', say: 'The meeting starts at nine.', opts: ['تسعة', 'سبعة', 'اتناشر'], a: 0, why: 'at nine = تسعة.' },
    { type: 'best', ar: 'هو عايز كام كيلو رز؟', say: 'I need two kilos of rice.', opts: ['اتنين', 'تلاتة', 'خمسة'], a: 0, why: 'two = اتنين.' },
    { type: 'best', ar: 'أخوه بيشتغل إيه؟', say: 'My brother is a teacher in a big school.', opts: ['مدرس', 'مهندس', 'دكتور'], a: 0, why: 'teacher = مدرس.' },
    { type: 'best', ar: 'هي بتشرب إيه؟', say: 'She drinks tea, not coffee.', opts: ['شاي', 'قهوة', 'عصير'], a: 0, why: 'tea = شاي، والجملة نفت القهوة.' },
    { type: 'best', ar: 'المحل بيقفل إمتى؟', say: 'The shop closes at eight in the evening.', opts: ['تمانية بالليل', 'تمانية الصبح', 'ستة بالليل'], a: 0, why: 'in the evening = بالليل.' }
  ]
};
/* سطر «بتتدرب على إيه وليه» — من بيانات الدرس نفسه، مش جملة عامة */
const LF_WHY = {
  word: 'بتثبّت الكلمة في ذاكرتك طويلة المدى، مش بس تعرفها لما تشوفها.',
  grammar: 'بتختار الصيغة الصح في جملة كاملة، وده اللي بيفرق في الكلام الحقيقي.',
  listen: 'أذنك تتعود على شكل الجملة الطبيعي، فتفهم من غير ما تترجم كل كلمة.',
  read: 'القراءة بتوريك الكلمة جوه جملة، وده اللي يخليك تستخدمها بنفسك.',
  write: 'الكتابة هي اللي بتكشف لو القاعدة اتحفظت ولا اتقنت — بتكتب من دماغك مش بتختار.',
  pron: 'الفرق بين صوتين قريبين هو الفرق بين كلمة وكلمة تانية في المعنى.',
  speak: 'الكلام بصوتك هو الهدف النهائي — هنا بتجرّبه قبل أي موقف حقيقي.'
};
function lfSpecWords(info) {
  const out = [];
  try {
    if (info.ref && info.ref.ws) info.ref.ws.forEach((w) => out.push(w.en));
    if (info.ref && info.ref.units) info.ref.units.forEach((u) => unitWords(u).slice(0, 6).forEach((w) => out.push(w.en)));
    if (info.ref && info.ref.sec && info.ref.sec.items) info.ref.sec.items.slice(0, 6).forEach((x) => { if (x && x.say) out.push(String(x.say)); });
  } catch (e) {}
  return out.filter(Boolean).slice(0, 6);
}
function lfWhy(k, id, info) {
  const m = SKMETA[k] || {};
  const title = String((info && info.title) || '');
  return 'المهارة: ' + (m.what || '') + (title ? ' · الدرس: ' + title : '') + ' وليه: ' + (LF_WHY[k] || '');
}
function lfSeed(s) {
  const t = String(s || ''); let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h);
}
function lfQKey(q) { return lfNorm(q.ar) + '|' + lfNorm(q.model || q.say || ''); }
function lfUsedMap() { const m = {}; (Array.isArray(S.qUsed) ? S.qUsed : []).forEach((k) => { m[k] = 1; }); return m; }
function lfMarkUsed(q) { try { if (!Array.isArray(S.qUsed)) S.qUsed = []; const k = lfQKey(q); if (S.qUsed.indexOf(k) < 0) S.qUsed.push(k); if (S.qUsed.length > 200) S.qUsed = S.qUsed.slice(-200); save(); } catch (e) {} }
/* خلط الكلمات: البذرة كانت من الكلمة نفسها، فالترتيب كان بيطلع نفسه كل مرة («دايما الترتيب موجود»).
   دلوقتي البذرة فيها عدّاد محاولة، ومفيش ترتيب بيطلع مساوي للترتيب الصح. */
let LF_SHUF_N = 0;
function lfShuffle(a, salt) {
  const src = Array.isArray(a) ? a.slice() : [];
  if (src.length < 2) return src;
  const key = String(salt == null ? '' : salt);
  const r = src.slice();
  const n = ++LF_SHUF_N;
  for (let i = r.length - 1; i > 0; i--) {
    const j = lfSeed(key + '|' + n + '|' + r[i] + ':' + i) % (i + 1);
    const t = r[i]; r[i] = r[j]; r[j] = t;
  }
  /* حتمي مش احتمالي: لو طلع الترتيب الصح، ابدّل أول عنصرين وخلاص */
  if (r.join(' ') === src.join(' ')) { const t = r[0]; r[0] = r[1]; r[1] = t; }
  return r;
}
/* اختيار من البنك: بيبدأ من موضع مختلف كل جلسة، بيستبعد اللي اتستخدم، وبيبدّل النوع */
function lfBankPick(k, id, n) {
  const pool = (LFBANK[k] || []).slice();
  if (!pool.length) return [];
  const runs = (S.lfRuns && S.lfRuns[lfKey(k, id)]) || 0;
  const start = (lfSeed(k + ':' + id) + runs * 5) % pool.length;
  const used = lfUsedMap();
  const out = [];
  for (let pass = 0; pass < 2 && out.length < n; pass++) {
    for (let i = 0; i < pool.length && out.length < n; i++) {
      const q = pool[(start + i) % pool.length];
      if (out.indexOf(q) > -1) continue;
      if (pass === 0 && used[lfQKey(q)]) continue;
      if (out.length && out[out.length - 1].type === q.type) continue;
      out.push(q);
    }
  }
  out.forEach(lfMarkUsed);
  return out;
}
/* ===== تركيب سؤال إنتاج فريد لكل درس =====
   القالب ثابت (نوع السؤال)، والمكوّنات بتتغير: الموقف + كلمة من كلمات الدرس.
   فالتركيبة مختلفة كل درس حتى لو الصياغة واحدة، ومفيش نص بيتكرر زي الأول. */
const LF_SITU = [
  'انت في محل وبتسأل عن السعر', 'بتقابل حد أول مرة', 'بتطلب أكل في مطعم',
  'بتسأل عن الطريق لمحطة القطر', 'بتتكلم عن يومك مع صاحبك', 'بتسأل عن مواعيد محل',
  'بتقول لصاحبك إنت ساكن فين', 'بتقول لزميلك بتعمل إيه في وقت الفراغ',
  'بتشتري حاجة ومحتاج تعرف المقاس', 'بتعرّف نفسك لحد جديد',
  'بتسأل صاحبك عن حاله', 'بتتكلم عن عيلتك', 'بتسأل عن ميعاد مكالمة',
  'بتشرح لحد بتشتغل إيه', 'بتسأل عن حاجة في الفطار'
];
const LF_SELF = [
  'اكتب جملة عن يومك', 'اكتب عن شغلك أو دراستك', 'اكتب عن البيت اللي ساكن فيه',
  'اكتب عن هوايتك', 'اكتب عن أكلك المفضل', 'اكتب عن صاحبك المفضل',
  'اكتب عن آخر يوم في الأسبوع', 'اكتب عن حاجة محتاجها دلوقتي',
  'اكتب عن مكان بتحب تروحه', 'اكتب عن ميعاد بتحب تصحى فيه',
  'اكتب عن حاجة اشتريتها قريب', 'اكتب عن يوم تعبان',
  /* ٤ أسئلة بتسد دروس مالقاش لها سؤال مطابق (دراسة · حيوانات · أرقام · عام) */
  'اكتب عن درس بتحبه في المدرسة', 'اكتب عن حيوان بتحبه',
  'اكتب عن حاجة اشتريتها وبكام', 'اكتب عن مشكلة واجهتك'
];
/* مجال السؤال → مواضيع الكلمات اللي تنفع معاه */

/* وسم كل قالب سؤال بموضوعه — السؤال بيتختار من موضوع الدرس، مش بالهاش */
const LF_SITU_TOPIC = ['shopping', 'friends', 'food', 'travel', 'routine', 'shopping', 'home', 'hobby', 'clothes', 'friends', 'friends', 'family', 'time', 'work', 'food'];
const LF_SELF_TOPIC = ['routine', 'work', 'home', 'hobby', 'food', 'friends', 'routine', null, 'city', 'time', 'shopping', 'health', 'study', 'animals', 'numbers', null];
const LF_TOPIC_PLATFORM = {
  home: ['Home & Furniture'], food: ['Food & Drink'], work: ['Work & Office'], family: ['Family'],
  travel: ['Travel & Transport'], health: ['Body & Health'], shopping: ['Shopping'],
  routine: ['Time & Dates'], time: ['Time & Dates', 'Days of the Week', 'Months & Seasons'],
  study: ['School & University'], friends: ['Greetings & Introductions'], weather: ['Weather'],
  hobby: ['Hobbies'], city: ['City & Places'], clothes: ['Clothes'],
  numbers: ['Numbers & Money', 'Numbers'], animals: ['Animals & Nature']
};
/* كلمات الدرس كاملة (بحقل الموضوع) — مش نصوص بس */
function lfSpecWordObjs(info) {
  const out = [];
  const seen = {};
  lfSpecWords(info).forEach((en) => {
    const k = String(en || '').toLowerCase();
    if (!k || seen[k]) return;
    const hit = WORDS.filter((w) => String(w.en || '').toLowerCase() === k)[0];
    if (!hit) return;
    seen[k] = 1;
    out.push(hit);
  });
  return out;
}
/* أسئلة الدرس اللي موضوعها موجود في الدرس فعلاً */
function lfOpenPool(info) {
  const tops = {};
  lfSpecWordObjs(info).forEach((w) => { if (w && w.t) tops[w.t] = 1; });
  const ok = (t) => t && LF_TOPIC_PLATFORM[t] && LF_TOPIC_PLATFORM[t].some((pl) => tops[pl]);
  const pool = [];
  LF_SITU.forEach((q, i) => { if (ok(LF_SITU_TOPIC[i])) pool.push({ q: q, t: LF_SITU_TOPIC[i], kind: 'situation' }); });
  LF_SELF.forEach((q, i) => { if (ok(LF_SELF_TOPIC[i])) pool.push({ q: q, t: LF_SELF_TOPIC[i], kind: 'self' }); });
  return pool;
}
/* كلمة من موضوع السؤال، ومن كلمات الدرس */
function lfWordForTopic(info, topic) {
  const ps = LF_TOPIC_PLATFORM[topic] || [];
  const ws = lfSpecWordObjs(info).filter((w) => ps.indexOf(w.t) > -1);
  if (!ws.length) return '';
  const key = String((info && (info.t || info.topic || info.title)) || '') + topic;
  return String(ws[lfSeed(key) % ws.length].en || '');
}
function lfComposeOpen(id, info, salt, avoid) {
  /* كلمات الدرس نفسها بس — ومن نفس موضوع الدرس لو احتجنا نكمّل.
     قبل 5.326 كان بيكمّل من بنك الكلمات كله بالهاش، فكان بيطلب «اكتب عن أكلك المفضل
     وخلّي فيها Thursday و September» — كلمتين من درس تاني خالص. */
  let words = lfSpecWords(info).filter((w) => /^[a-z][a-z' \-]{0,18}$/i.test(String(w)));
  const topic = (info && (info.t || info.topic)) || '';
  if (words.length < 2 && topic) {
    const same = WORDS.filter((w) => w.t === topic && /^[a-z][a-z' \-]{0,18}$/i.test(String(w.en))).map((w) => w.en);
    for (let i = 0; i < 6 && words.length < 2 && same.length; i++) {
      const w0 = same[lfSeed(id + 'fb' + salt + i) % same.length];
      if (w0 && words.indexOf(w0) < 0) words = words.concat([w0]);
    }
  }
  const i1 = words.length ? lfSeed(id + ':' + salt) % words.length : -1;
  const w1 = i1 > -1 ? words[i1] : '';
  const rest = words.filter((x, i) => i !== i1);
  const w2 = rest.length ? rest[lfSeed('w2' + id + salt) % rest.length] : '';
  /* كلمتين من نفس الدرس = تركيبة فريدة لكل درس. لو مفيش كلمتين بنسأل سؤال عادي
     من غير أي كلمة إجبارية — أحسن من كلمة مش على المقاس. */
  /* كلمة واحدة لكل سؤال: كلمتين في جملة واحدة = جزئين = مستحيل على اللي بيكتب بالريكورد */
  /* كلمة واحدة، وبس لو من مجال السؤال. كلمة عشوائية من الدرس = سؤال مستحيل
     («بتقول لصاحبك إنك ساكن فين… فيها take و get»). مفيش كلمة من المجال = مفيش شرط كلمة. */
  /* السؤال بيتختار من موضوع الدرس (مش بالهاش)، والكلمة من نفس الموضوع */
  const pool = lfOpenPool(info);
  let pick = null;
  if (pool.length) {
    const pref = pool.filter((x) => !avoid || x.kind !== avoid);
    const arr = pref.length ? pref : pool;
    pick = arr[lfSeed('pool:' + id + salt) % arr.length];
  }
  let sit = pick ? (pick.kind === 'situation') : ((lfSeed('t' + id + salt) % 2) === 1);
  if (!pick) {
    if (avoid === 'situation') sit = false;
    if (avoid === 'self') sit = true;
  }
  const promptTxt = pick ? pick.q : (sit ? LF_SITU[lfSeed(id + 's' + salt) % LF_SITU.length] : LF_SELF[lfSeed(id + 'e' + salt) % LF_SELF.length]);
  /* كلمة واحدة بس لو جاية من موضوع السؤال. الـpool فاضي أو مفيش كلمة من الموضوع = مفيش شرط كلمة.
     مفيش رجوع لتخمين المجال: «يومك + fifteen» أسوأ من مفيش شرط. */
  const topicWord = pick ? lfWordForTopic(info, pick.t) : '';
  const wordsTxt = topicWord ? ('كلمة «' + topicWord + '»') : '';
  if (sit) {
    const sc = promptTxt;
    return { type: 'situation', ar: sc + '. اكتب الرد بجملة كاملة' + (wordsTxt ? ' فيها ' + wordsTxt + '.' : '.'), model: '', minWords: 1, why: '' };
  }
  const se = promptTxt;
  /* المطابقة في الضمير: «جملتين» → فيهم، غير كده → فيها */
  const plural = /جملتين|جمل\b|حاجات/.test(se);
  return { type: 'self', ar: se + (wordsTxt ? ('، وخلّي ' + (plural ? 'فيهم ' : 'فيها ') + wordsTxt + '.') : '.'), model: '', minWords: wordsTxt ? 4 : 5, why: '' };
}
function lfWriteQuestions(id, info) {
  const bank = lfBankPick('write', id, 1);
  const out = [];
  if (bank.length) out.push(bank[0]);
  /* سؤالين مركّبين بنوعين مختلفين + كلمات الدرس = ٣ أسئلة إنتاج في الدرس */
  const q1 = lfComposeOpen(id, info, 0, bank.length ? bank[0].type : '');
  const q2 = lfComposeOpen(id, info, 1, q1.type);
  out.push(q1, q2);
  return out.slice(0, 3);
}

/* نوع خطوة النطق من بيانات السؤال نفسها:
   self/situation = سؤال مفتوح → «إجابة» (الحكم على السؤال، مفيش جملة نموذجية)
   best/order/fix/tense/rephrase = فيه جملة مطلوبة → «تقليد» (مقارنة بالنص، من غير نسبة) */
/* شرط قابل للقياس لكل سؤال كلام: صيغ مقبولة (أي واحدة تكفي) + كلمتين محتوى.
   مفيش موديل في القرار — الموديل ملاحظة بس. */
function lfSaySpec(step) {
  const it = (step && step.item) || {};
  if (it.check && it.check.alts && it.check.alts.length) return it.check;
  /* مواقف «ابدأ الكلام»: التركيب اللاتيني اللي في التلميح هو الشرط */
  const latin = String(it.tip || '').match(/[A-Za-z][A-Za-z' ]{1,}/g) || [];
  const phrases = latin.map((x) => x.trim().replace(/\s+/g, ' ').toLowerCase())
    .filter((x) => x.split(' ').length >= 2 || x.length >= 4);
  if (!phrases.length) return null;
  return { alts: phrases.map((x) => [x]), min: 2 };
}
/* توكنز للمقارنة: «2» و«two» حاجة واحدة، و«brothers/brother» حاجة واحدة، والترتيب حر */
const LF_CHK_NUMW = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
/* توكنز المقارنة: «2» و«two» حاجة واحدة، «brothers/brother» حاجة واحدة، والترتيب حر */
function lfChkToks(t) {
  return lfNormTxt(t).split(' ').map((w) => {
    let x = String(w || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    if (!x) return '';
    Object.keys(LF_CHK_NUMW).forEach((k) => { if (x === LF_CHK_NUMW[k]) x = k; });
    if (x.length > 3 && /ies$/.test(x)) x = x.slice(0, -3) + 'y';
    else if (x.length > 4 && /(ches|shes|xes|sses)$/.test(x)) x = x.slice(0, -2);
    else if (x.length > 3 && /s$/.test(x) && !/ss$/.test(x)) x = x.slice(0, -1);
    return x;
  }).filter(Boolean);
}
function lfSayCheck(text, spec) {
  if (!spec || !spec.alts || !spec.alts.length) return { ok: null, miss: [] };
  const got = lfChkToks(text);
  const has = (w) => got.indexOf(w) > -1;
  const miss = [];
  spec.alts.forEach((group) => {
    const hit = group.some((q) => lfChkToks(q).every(has));
    if (!hit) miss.push(group[0]);
  });
  return { ok: (!miss.length && got.length >= (spec.min || 2)), miss: miss, words: got.length };
}
/* أي لاتيني جوه جملة عربية بيتحوّط في bdi عشان مايتقلبش في العرض */
function lfMixAr(t) {
  const s = String(t || '');
  const re = /[A-Za-z][A-Za-z'\u2019-]*(?: [A-Za-z][A-Za-z'\u2019-]*)*/g;
  let out = '', last = 0, m;
  while ((m = re.exec(s)) !== null) {
    out += escH(s.slice(last, m.index));
    out += '<bdi dir="ltr" style="unicode-bidi:isolate">' + escH(m[0]) + '</bdi>';
    last = m.index + m[0].length;
  }
  out += escH(s.slice(last));
  return out;
}
/* التلميح اللاتيني (زي «What time + is») بيتقلب لو اتعرض في سياق عربي — يتعرض LTR */
function lfTipDir(t) {
  const s = String(t || '');
  const ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
  const la = (s.match(/[A-Za-z]/g) || []).length;
  /* فيه عربي؟ يبقى RTL زي باقي الشاشة. لاتيني صافي؟ LTR عشان مايتقلبش. */
  return (!ar && la) ? 'ltr' : 'rtl';
}
function lfSayKind(q) {
  const t = q && q.type;
  return (t === 'self' || t === 'situation') ? 'answer' : 'copy';
}
/* حكم الموديل → اللي الشاشة بتعرضه: تمام / قربت / مش قادر أراجع دلوقتي */
function lfSayVerdict(v) {
  if (!v) return { unavailable: true, ok: false, notes: [] };
  const bad = (v.answers === false || v.correct === false);
  return { ok: !bad, notes: bad ? [v.why || v.hint || 'الجملة مش بتجاوب على السؤال. جرّب رد مباشر على اللي اتطلب.'] : [] };
}
/* بند الكلام = سؤال واحد. النص اللي فيه أكتر من سؤال بيتقسّم بنود مستقلة. */
function lfSplitQs(txt) {
  const s = String(txt || '').trim();
  const parts = s.split(/(?<=[?؟])\s+/).map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return [s];
  const qs = parts.filter((x) => /[?؟]$/.test(x));
  return qs.length >= 2 ? qs : [s];
}
function lfStepFromQ(q, k) {
  const base = { gen: 1, qtype: q.type, typeLabel: (LF_TYPES[q.type] || {}).label || '' };
  if (q.say) return Object.assign({}, base, { t: 'mcq', item: { q: q.ar, opts: q.opts, a: q.a, why: q.why }, say: q.say });
  if (k === 'speak') {
    const qs = lfSplitQs(q.ar);
    return Object.assign({}, base, { t: 'say', answerType: lfSayKind(q) === 'answer',
      item: { q: (qs.length > 1 ? qs[0] : q.ar), model: q.model, ar: '', tip: q.why || '', check: q.check || null } });
  }
  if (k === '__never') return Object.assign({}, base, { t: 'say',
    /* نوع «إجابة» (سؤال مفتوح: self/situation) بيتحكم على السؤال، ونوع «تقليد» بيتقارن بالنص */
    answerType: lfSayKind(q) === 'answer',
    item: { q: q.ar, model: q.model, ar: '', tip: q.why || '', check: q.check || null } });
  if (q.type === 'best') return Object.assign({}, base, { t: 'mcq', item: { q: q.ar, opts: q.opts, a: q.a, why: q.why } });
  if (q.type === 'order') return Object.assign({}, base, { t: 'order', item: { ar: q.ar, words: lfShuffle(String(q.model).replace(/[.!?]$/, '').split(/\s+/)), a: q.model, why: q.why } });
  const fix = !!q.given;
  return Object.assign({}, base, { t: 'write', open: !fix, judge: fix ? 'fix' : 'open', given: q.given || '', model: q.model, minWords: q.minWords || 5, ar: q.ar, keys: [], why: q.why || '' });
}
/* معيار تصحيح صريح لنوع «صحّح/حوّل»: لازم الصيغة الصح موجودة والغلطة اتشالت */
function lfFixOk(txt, st) {
  const model = lfNorm(st.model || ''), given = lfNorm(st.given || ''), got = lfNorm(txt);
  if (!model || !got) return false;
  const mw = model.split(' ').filter(Boolean), gw = given.split(' ').filter(Boolean), aw = got.split(' ').filter(Boolean);
  const need = mw.filter((w) => gw.indexOf(w) < 0);
  const drop = gw.filter((w) => mw.indexOf(w) < 0);
  if (!need.length && !drop.length) return lfDictOk(txt, st.model);
  return need.every((w) => aw.indexOf(w) > -1) && drop.every((w) => aw.indexOf(w) < 0);
}

/* بناء مسار الدرس حسب المهارة */
function lfBuild(k, id) {
  const info = lessonInfo(k, id);
  if (!info) return null;
  const steps = [];
  const u = info.ref && info.ref.u, sec = info.ref && info.ref.sec, c = info.ref && info.ref.c;
  const why = lfWhy(k, id, info);
  if (k === 'listen') {
    const items = (sec.items || []).slice(0, 6);
    steps.push({ t: 'teach', why: why, title: 'هتسمع الأول', ar: 'اقرا السطرين دول، بعدها اسمع ٣ جمل من الدرس. مش مطلوب تفهم كل كلمة — ركّز على مين بيتكلم وعن إيه.', plays: items.slice(0, 3).map((x) => x.say) });
    items.slice(0, 2).forEach((x) => steps.push({ t: 'dict', say: x.say, ar: 'اسمع الجملة واكتبها زي ما سمعتها' }));
    items.slice(2, 4).forEach((x) => steps.push({ t: 'mcq', item: x, say: x.say }));
    lfBankPick('listen', id, 1).forEach((q) => steps.push(lfStepFromQ(q, 'listen')));
    const d = lfDialogueFor(u.n);
    if (d && d.lines) steps.push({ t: 'dial', d: d, ar: 'اسمع المحادثة، وبعدين جاوب' });
  } else if (k === 'read') {
    steps.push({ t: 'teach', why: why, title: 'اقرا الأول', ar: (sec.title ? sec.title + ' — ' : '') + 'اقرا النص مرة بسرعة، ومرة تانية وانت بتدور على الأسماء والأرقام.' });
    const texts = (sec.texts && sec.texts.length) ? sec.texts : [{ text: sec.text, gloss: sec.gloss || [], items: sec.items || [] }];
    texts.forEach((tx) => {
      steps.push({ t: 'passage', text: tx.text, gloss: tx.gloss || [] });
      (tx.items || []).slice(0, 2).forEach((x) => steps.push({ t: 'mcq', item: x }));
    });
    /* المثال من النص نفسه — مش جملة عامة */
    const firstSent = (() => { try { const t = String((texts[0] && texts[0].text) || '').trim(); const m = t.match(/^[^.!?]{8,120}[.!?]/); return m ? m[0].trim() : ''; } catch (e) { return ''; } })();
    steps.push({ t: 'write', open: true, minWords: 5, ar: 'اكتب جملة واحدة بكلماتك عن النص.', keys: (sec.gloss || []).slice(0, 1).map((g) => g[0]), model: firstSent });
  } else if (k === 'write') {
    steps.push({ t: 'teach', why: why, title: 'قبل ما تكتب', ar: 'الكتابة في المستوى ده: ترتيب كلمات، تكميل فراغ، وبعدها سؤالين إنتاج من أنواع مختلفة. خد بالك من ترتيب الجملة الإنجليزية: فاعل + فعل + باقي الجملة.' });
    /* سؤال الترتيب من البنك كان بيتحط زي ما هو — كلماته بترتيبها الصح، فالتمرين بلا معنى.
       دلوقتي بيخلط، ومضمون إن الترتيب مش الترتيب الصح. */
    (sec.items || []).filter((x) => x.kind === 'order').slice(0, 1).forEach((x) => {
      const correct = String((x && (x.a || x.model)) || '').trim();
      const base = correct ? correct.split(/\s+/) : (Array.isArray(x && x.words) ? x.words.slice() : []);
      const mixed = base.length > 1 ? lfShuffle(base, 'bank:' + correct + ':' + Date.now() + ':' + Math.random()) : base;
      steps.push({ t: 'order', item: Object.assign({}, x, { words: mixed, a: correct || (x && x.a) }) });
    });
    (sec.items || []).filter((x) => x.kind === 'fill').slice(0, 1).forEach((x) => steps.push({ t: 'mcq', item: Object.assign({}, x, { q: x.q || (((x.before || '') + ' ___ ' + (x.after || '')).trim()) }) }));
    /* سؤال متحقق من البنك + سؤال مركّب على كلمة الدرس نفسها (نص فريد لكل درس) */
    lfWriteQuestions(id, info).forEach((q) => steps.push(lfStepFromQ(q, 'write')));
  } else if (k === 'grammar') {
    const L = info.ref;
    steps.push({ t: 'teach', why: why, title: L.title, ar: (L.explain || []).join(' ') });
    for (let i = 0; i < 2; i++) { const it = L.gen(); steps.push({ t: 'mcq', item: it }); }
    steps.push({ t: 'write', open: true, minWords: 4, ar: 'اكتب جملة كاملة تستخدم فيها القاعدة', keys: ['i'], model: grammarExample(L) });
  } else if (k === 'pron') {
    const pl = info.ref && info.ref.plan;
    const soundItems = (pl && pl.sound) ? pronSoundItems(pl.sound) : null;
    const pronItems = soundItems && soundItems.length ? soundItems : (sec.items || []);
    steps.push({ t: 'teach', why: why, title: 'قبل ما تنطق', ar: 'هتسمع كلمة وتختار اللي سمعته. الفرق بين الأصوات المتقاربة هو اللي بيفرق في المعنى.' });
    /* السؤال كان واحد لكل الأسئلة («سمعت أنهي كلمة؟») — بقى بيسمّي الزوج اللي بيتفرّق بينه */
    pronItems.slice(0, 5).forEach((x) => steps.push({ t: 'mcq', item: { q: 'سمعت «' + String(x.opts[0]) + '» ولا «' + String(x.opts[1]) + '»؟', opts: x.opts, a: x.a, why: x.why || x.tip }, say: x.say }));
    steps.push({ t: 'rec', ar: 'سجّل الجملة دي وقارنها بالأصل', say: (pronItems[0] && pronItems[0].say) || 'thank you' });
  } else if (k === 'speak') {
    steps.push({ t: 'teach', why: why, title: 'قبل ما تتكلم', ar: 'كل موقف له جمل جاهزة. اسمع النموذج، وبعدها قوله بنفسك — مش لازم تكون مثالي.' });
    /* بنود الدرس شكلها {hint, model}: لازم تتحوّل لنفس شكل بند البنك عشان الشاشة تلاقي السؤال */
    (sec.items || []).slice(0, 1).forEach((x) => steps.push({ t: 'say', answerType: false,
      item: { q: x.q || x.hint || x.ar || '', model: x.model || x.say || '', ar: '', tip: x.why || '' } }));
    /* موقفين من البنك عشان مايتكررش نفس الثلاث جمل في كل درس */
    lfBankPick('speak', id, 2).forEach((q) => steps.push(lfStepFromQ(q, 'speak')));
  } else if (k === 'word') {
    const ws = (info.ref.ws || []).slice(0, 8);
    steps.push({ t: 'teach', why: why, title: 'الكلمات', ar: 'اسمع كل كلمة، واربطها بمعناها. بعد كده هتختبر نفسك فيها، وفي الآخر هتكتب كلمة من ذاكرتك.', words: ws.slice(0, 4).map((w) => ({ en: w.en, ar: w.ar })) });
    for (let i = 0; i < 3; i++) { const it = vocabItem(ws[i % ws.length], ws, i % 2 ? 'ar2en' : 'en2ar'); if (it) steps.push({ t: 'mcq', item: it, say: i % 2 ? null : ws[i % ws.length].en }); }
    const target = ws[3] || ws[0];
    if (target) steps.push({ t: 'write', ar: `اكتب الكلمة الإنجليزية اللي معناها «${target.ar}»`, keys: [target.en.split(' ')[0]], model: target.en });
  } else {
    steps.push({ t: 'teach', title: 'الدرس', ar: 'اتعلم الأول وبعدها اختبر نفسك.' });
  }
  steps.push({ t: 'done' });
  return { k: k, id: id, u: u, steps: steps, i: 0, ok: 0, wrong: 0, picked: null, typed: '', res: null };
}
function lfSceneFor(n) {
  if (typeof SCENES === 'undefined') return null;
  const open = SCENES.filter((s) => s.unlock <= n);
  return open.length ? open[open.length - 1] : SCENES[0];
}
/* تقدّم الدرس: بنحفظ آخر خطوة وصلها، عشان الكارت يبان نصه مكتمل */
/* حالة درس المهارة التفاعلي — لازم تعلن قبل أي استخدام (كانت اتشالت في نسخة التصميم) */
let LF = null;
function lfKey(k, id) { return String(k) + ':' + String(id); }
/* عدد الخطوات المحسوبة (اللي بتعدّ في العداد) — مصدر واحد للعداد ولصف الدرس */
function lfGradedSteps(L) {
  if (!L || !L.steps) return [];
  return L.steps.filter((x) => ['dict', 'mcq', 'write', 'gen', 'rec', 'say', 'order', 'dial'].indexOf(x.t) > -1 && !x.skipped);
}
function lfProgSave() {
  if (!LF) return;
  try {
    if (!S.lp) S.lp = {};
    const graded = lfGradedSteps(LF);
    const total = Math.max(1, graded.length);
    const idx = graded.indexOf(LF.steps[LF.i]);
    const cur = idx > -1 ? Math.min(idx + 1, total) : 0;   /* رقم الخطوة الحالية — نفس رقم العداد */
    const prev = S.lp[lfKey(LF.k, LF.id)] || { best: 0 };
    S.lp[lfKey(LF.k, LF.id)] = { best: Math.max(prev.best || 0, cur), total: total, at: Date.now() };
    save();
  } catch (e) {}
}
function lfProg(k, id) {
  try {
    const p = (S.lp || {})[lfKey(k, id)];
    if (!p || !p.total) return 0;
    return Math.max(0, Math.min(100, Math.round((p.best / p.total) * 100)));
  } catch (e) { return 0; }
}
/* خطأ محاولة سابقة بيوصف لحظة — مش حالة. بنرميه عند أي دخول، ونسيب الموضع */
function lfDropStaleErrors(L) {
  if (!L) return;
  try { if (L.spk && L.spk.state === 'error') L.spk = null; } catch (e) {}
  try { if (L.res && L.res.state === 'error') L.res = null; } catch (e) {}
  try { if (L.ai && L.ai.res && L.ai.res.state === 'error') L.ai = null; } catch (e) {}
}
function lfStart(k, id) {
  /* لو راجع لنفس الدرس اللي سايبه في النص: نكمّل من مكانه بدل ما نرجّع من الأول */
  const keep = LF && LF.k === k && String(LF.id) === String(id) && !LF.done && LF.i < (LF.steps || []).length;
  const r = keep ? LF : lfBuild(k, id);
  if (!r) { toast('الدرس ده مش جاهز لسه'); return; }
  try { SRES = null; } catch (e2) {}
  lfDropStaleErrors(r);
  LF = r; LF._step = LF.i;
  try { if (!S.lfRuns) S.lfRuns = {}; S.lfRuns[lfKey(k, id)] = (S.lfRuns[lfKey(k, id)] || 0) + 1; save(); } catch (e) {}
  go('lflow', { k: k, id: id });
}
function lfSaveDone() {
  if (LF.saved && LF.lastRes) return LF.lastRes;
  const u = LF.u;
  if (u) { const st = uState(u.id); st[LF.k] = true; }
  /* درس المهارة ممكن يكون لامم أكتر من وحدة — بنعلّم كل وحداته خلصت */
  const pl = (typeof planLesson === 'function') ? planLesson(LF.k, LF.id) : null;
  if (pl && pl.units && pl.units.length) pl.units.forEach((n) => { const uu = UNITS_N[n]; if (uu) { const st2 = uState(uu.id); st2[LF.k] = true; } });
  if (pl && pl.units && pl.units.length) pl.units.forEach((n) => unitMarkIfDone(n));
  if (LF.k === 'grammar' && typeof gStat === 'function') { const g = gStat(LF.id); if (!g.done) g.done = 1; }
  /* الخطوة اللي اتعدّت «من غير احتساب» مالهاش مكان في المقام — مش بتتحسب بصفر */
  /* كل خطوة بتتحسب مرة واحدة من علامتها هي: النسبة والعدّاد من نفس المصدر */
  const counted = LF.steps.filter((s) => ['dict', 'mcq', 'write', 'gen', 'rec', 'say', 'order', 'dial'].indexOf(s.t) > -1 && !s.skipped);
  const total = counted.length;
  const stepCredit = (s) => {
    if (s.t === 'say' || s.t === 'rec') { const b = s.spkBest || 0; return b >= 0.7 ? 1 : b; }  /* المتصفح فهمه = كامل */
    return s.ok ? 1 : 0;
  };
  const got = counted.reduce((a, s) => a + stepCredit(s), 0);
  const pct = total ? Math.round((got / total) * 100) : 100;
  if (!S.sk) S.sk = {};
  const s = skStat(LF.k); s.n = (s.n || 0) + 1; s.ok = (s.ok || 0) + (pct >= 70 ? 1 : 0); s.best = Math.max(s.best || 0, pct); s.done = (s.done || 0) + 1;
  /* سجل الدرس نفسه: عشان يظهر في صفحة التقدم ويتزامن مع السحابة */
  if (!S.lessons) S.lessons = {};
  S.lessons[LF.k + ':' + LF.id] = { done: 1, score: Math.max(0, Math.min(100, pct)), at: Date.now() };
  if (!S.lp) S.lp = {};
  const stepsN = Math.max(1, total);   /* نفس مقام العداد والنسبة — مصدر واحد */
  S.lp[lfKey(LF.k, LF.id)] = { best: Math.round((pct / 100) * stepsN), total: stepsN, at: Date.now() };

  /* الدرس لازم يسجّل في نفس الأماكن اللي الشاشات بتقرا منها:
     words (بدأتها/متقنتها) · mistakes (دفتر الأخطاء) · xp · days */
  try {
    const today = todayKey();
    touchDay();
    let xpGain = 0, wordHits = 0;
    counted.forEach((s) => {
      const w = (s.item && s.item.w) || s.w || null;
      const ok = !!s.ok;
      if (w && w.id) {
        applyWord(w.id, 'mcq', ok, today);
        wordHits++;
        if (!ok) {
          const sit = s.item || {};
          bookAdd(w.id, {
            q: String(s.ar || sit.ar || s.q || ('إيه معنى «' + (w.en || '') + '»؟')).slice(0, 300),
            said: lfSaid(s),
            right: String(w.en || '').slice(0, 300),
            kind: s.t === 'order' ? 'ترتيب' : (s.t === 'write' || s.t === 'gen' ? 'جملة' : 'كلمة'),
            reason: String(s.why || '').slice(0, 300)
          });
        }
        else if (bookHas(w.id)) bookRight(w.id);
        if (ok) xpGain += 6;
      } else if (ok) xpGain += 3;
    });
    if (wordHits) S.days[today] = (S.days[today] || 0) + wordHits;
    xpGain += 10;                       /* مكافأة إتمام الدرس */
    if (xpGain > 0) addXp(xpGain);
  } catch (e) {}
  save();
  LF.saved = true; LF.lastRes = { total: total, pct: pct };
  return LF.lastRes;
}
/* نافذة الملاحظات: الملاحظات بس، وبتظهر لو فيه ملاحظة واحدة أو أكتر.
   إجابة صح من غير ملاحظات = مفيش نافذة خالص، بيكمّل على طول. */
let LFMODAL = null;
function closeModal() {
  try { document.querySelectorAll('body > [data-lfmodal]').forEach((n) => { if (n.parentElement === document.body) n.remove(); }); } catch (e) {}
}
function notesModalHtml() {
  if (!LFMODAL) return '';
  const notes = LFMODAL.notes || [];
  return `<div data-lfmodal="1" style="position:fixed;inset:0;z-index:80;background:rgba(18,14,40,.45);display:flex;align-items:center;justify-content:center;padding:16px">
    <div class="card" style="width:100%;max-width:420px;padding:18px;border-radius:20px;box-shadow:0 24px 60px -20px rgba(20,14,50,.45)">
      <div class="between"><b style="font-size:15px">${bdi(LFMODAL.title || 'ملاحظات على إجابتك')}</b><span class="kbd">${cnt(notes.length, 'note')}</span></div>
      <div style="margin-top:10px">
        ${notes.map((t) => `<div class="row" style="gap:8px;align-items:flex-start;margin-top:8px"><span style="color:var(--primary);font-weight:800">•</span><span class="kbd" style="line-height:1.9;flex:1">${bdi(t)}</span></div>`).join('')}
      </div>
      <button class="btn primary full" style="margin-top:16px;padding:15px" data-lfmodalok="1">تمام</button>
    </div>
  </div>`;
}
function lfHead(LF) {
  const m = SKMETA[LF.k];
  const graded = LF.steps.filter((s) => ['dict', 'mcq', 'write', 'gen', 'rec', 'say', 'order', 'dial'].indexOf(s.t) > -1 && !s.skipped);
  const total = graded.length;
  const idx = graded.indexOf(LF.steps[LF.i]);
  const started = idx > -1;          /* لسه في الشرح = التمرين ما بدأش، فالعدّاد ميعدّش */
  const pos = started ? idx : 0;
  return `<div class="between" style="margin-bottom:12px;padding-top:6px">
    <button class="backbtn" data-skgo="${LF.k}">${ico('chev', 15)} ${m.name}</button>
    <span class="kbd">${started ? fmt(Math.min(pos + 1, total)) + ' من ' + fmt(total) : ''}</span>
  </div>
  <div class="qbar" style="height:6px"><i style="width:${started ? Math.round(((pos + 1) / Math.max(1, total)) * 100) : 0}%"></i></div>`;
}
function screenLFlow(k, id) {
  if (!LF || LF.k !== k || String(LF.id) !== String(id)) LF = lfBuild(k, id);
  if (!LF) return screenSkillLessons(k);
  if (LF._step !== LF.i) { LF._step = LF.i; try { SRES = null; } catch (e2) {} }
  const st = LF.steps[LF.i];
  const head = lfHead(LF);
  if (!st) return LF.i >= (LF.steps || []).length ? lfDoneScreen() : screenSkillLessons(k);
  if (st.t === 'teach') {
    return `<div class="screen">${head}
      <div style="min-height:calc(100vh - 260px);display:flex;flex-direction:column;justify-content:center">
      <div class="card" style="padding:16px;margin-top:8px">
        <b style="font-size:15px">${bdi(st.title || 'الشرح')}</b>
        <p class="sub" style="margin-top:8px;line-height:1.9">${bdi(st.ar)}</p>
      </div>
      ${st.why ? `<div class="card" style="padding:13px 14px;margin-top:8px;border-color:var(--primary-soft);background:var(--primary-soft)">
        <div class="row" style="gap:9px;align-items:flex-start"><span class="wico" style="width:28px;height:28px;flex:none">${ico('target', 14)}</span>
        <span style="flex:1"><b style="font-size:12.5px">بتتدرب على إيه وليه</b><p class="kbd" style="margin-top:5px;line-height:1.9">${bdi(st.why)}</p></span></div>
      </div>` : ''}
      ${(st.words || []).map((w) => `<button class="card" style="width:100%;display:flex;align-items:center;gap:10px;padding:12px 14px;margin-top:8px;font-family:inherit;color:var(--ink);text-align:right" data-lfplay="${String(w.en).replace(/"/g, '&quot;')}">
        <span class="wico">${ico('vol', 15)}</span>
        <span style="flex:1"><b class="en" dir="ltr" style="font-size:14px;display:block;text-align:left">${w.en}</b><span class="kbd" style="font-size:12px">${w.ar}</span></span></button>`).join('')}
      ${(st.plays || []).map((p, i) => `<button class="card" style="width:100%;display:flex;align-items:center;gap:10px;padding:13px 14px;margin-top:9px;font-family:inherit;color:var(--ink);text-align:left" data-lfplay="${String(p).replace(/"/g, '&quot;')}">
        <span class="wico">${ico('vol', 15)}</span><span class="en" dir="ltr" style="font-size:13.5px">${p}</span></button>`).join('')}
      <button class="btn primary full" style="margin-top:14px;padding:15px" data-lfnext="1">${ico('chev', 16)} يلا نبدأ</button>
      </div>
    </div>`;
  }
  if (st.t === 'passage') {
    /* النص متقسّم على المشاهد بفاصل سطرين: باراجراف لكل مشهد، والكلام نفسه ما اتغيرش */
    const paras = String(st.text || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
    const body = paras.length > 1
      ? paras.map((x) => `<p class="storytx" dir="ltr" style="margin-top:10px">${tapText(x, st.gloss || [])}</p>`).join('')
      : `<p class="storytx" dir="ltr">${tapText(st.text, st.gloss || [])}</p>`;
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px">${body}</div>
      <button class="btn ghost full" style="margin-top:10px" data-lfplay="${String(st.text).replace(/\s+/g, ' ').trim().slice(0, 120).replace(/"/g, '&quot;')}">${ico('vol', 15)} اسمع النص</button>
      <button class="btn primary full" style="margin-top:10px;padding:15px" data-lfnext="1">خلاص قرأت</button>
    </div>`;
  }
  if (st.t === 'dict') {
    const res = LF.res;
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px">
        <b style="font-size:14px">${st.ar}</b>
        <button class="spk big" data-lfplay="${String(st.say).replace(/"/g, '&quot;')}" style="margin:12px auto 0;width:74px;height:74px" aria-label="اسمع">${ico('vol', 26)}</button>
        <button class="btn ghost full" style="margin-top:10px" data-lfplay="${String(st.say).replace(/"/g, '&quot;')}">${ico('vol', 14)} اسمع تاني</button>
        <input id="lfIn" class="dictin en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Write what you hear…" value="${(LF.typed || '').replace(/"/g, '&quot;')}" ${res === true ? 'disabled' : ''} style="margin-top:12px">
        ${res === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfcheck="1">${ico('check', 15)} تحقق</button>`
          : `<div class="fb ${res ? 'ok' : 'bad'}" style="margin-top:10px"><b>${res ? 'صح ✓' : 'قريب'}</b><span class="fbline">${res ? '' : 'الجملة الصح:'}</span><span class="en" dir="ltr" style="display:block;text-align:left;font-size:13px;font-weight:800;margin-top:4px">${st.say}</span></div>
             <button class="btn primary full" style="margin-top:10px;padding:14px" data-lfnext="1">${ico('chev', 15)} كمّل</button>`}
      </div>
    </div>`;
  }
  if (st.t === 'mcq') {
    const it = st.item, res = LF.picked;
    return `<div class="screen">${head}
      ${st.say ? `<button class="btn ghost full" style="margin-top:6px" data-lfplay="${String(st.say).replace(/"/g, '&quot;')}">${ico('vol', 15)} اسمع</button>` : ''}
      <div class="run" style="margin-top:10px">
        <p class="q" dir="auto">${it.q || (((it.before || '') + ' ___ ' + (it.after || '')).trim())}</p>
        <div class="opts">${it.opts.map((o, i) => {
          const cls = res === null ? '' : i === it.a ? 'ok' : i === res ? 'bad' : '';
          return `<button class="opt ${cls}" data-lfmcq="${i}" dir="auto" ${res !== null ? 'disabled' : ''}>${o}</button>`;
        }).join('')}</div>
        ${res !== null ? `<div class="fb ${res === it.a ? 'ok' : 'bad'}"><b>${res === it.a ? 'صح ✓' : 'غلط'}</b>${res === it.a ? '' : `<span class="fbline">${bdi('الصح: ' + it.opts[it.a], true)}</span>`}</div>
          ${it.why ? `<p class="kbd" style="margin-top:8px">${bdi(it.why)}</p>` : ''}
          <button class="btn primary full" style="margin-top:10px;padding:14px" data-lfnext="1">${ico('chev', 15)} كمّل</button>` : ''}
      </div>
    </div>`;
  }
  if (st.t === 'order') {
    const it = st.item, res = LF.res;
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px">
        <b style="font-size:14px">رتّب الكلمات: ${it.ar || ''}</b>
        <div class="row" dir="ltr" style="gap:6px;flex-wrap:wrap;margin-top:10px;direction:ltr">${it.words.map((w, i) => `<button class="btn ghost" style="padding:9px 12px" data-lforder="${i}">${w}</button>`).join('')}</div>
        <input id="lfIn" class="dictin en" dir="ltr" placeholder="Write the sentence…" value="${(LF.typed || '').replace(/"/g, '&quot;')}" ${res !== null ? 'disabled' : ''} style="margin-top:12px">
        ${res === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfcheck="1">${ico('check', 15)} تحقق</button>`
          : `<div class="fb ${res ? 'ok' : 'bad'}" style="margin-top:10px"><b>${res ? 'صح ✓' : 'مش مظبوط'}</b><span class="fbline">الصح:</span><span class="en" dir="ltr" style="display:block;text-align:left;font-size:13px;font-weight:800;margin-top:4px">${it.a}</span></div>
             <button class="btn primary full" style="margin-top:10px;padding:14px" data-lfnext="1">التالي</button>`}
      </div>
    </div>`;
  }
  if (st.t === 'write' || st.t === 'gen') {
    const res = LF.res;
    let panel = '';
    let noteLine = '';
    if (res !== null && res !== undefined) {
      if (LF.aiNote) noteLine = `<p class="kbd" style="margin-top:8px">${bdi(LF.aiNote)}</p>`;
      if (st.open) {
        /* خطوة مفتوحة: كارت واحد فيه التصحيح والمثال — مفيش «الصح» ولا كارت تاني */
        const coach = (LF.ai && LF.ai.res) ? LF.ai.res : null;
        const fixed = coach && coach.fixed && lfNorm(coach.fixed) !== lfNorm(LF.typed || '') ? coach.fixed : '';
        panel = fbPanel({
          tone: res ? 'ok' : 'warn',
          title: res
            ? ((LF.openNotes && LF.openNotes.length) ? 'إجابتك صح — بس ناقصها ' + fmt(LF.openNotes.length) + ' حاجة' : 'تمام — جملة كاملة ✓')
            : 'إجابتك محتاجة تعديل',
          lines: [{ text: 'إجابتك: ' + (LF.typed || '—'), kind: 'mine' }]
            .concat((LF.openNotes || []).slice(0, 3).map((n) => ({ text: n, kind: 'rule' })))
            .concat(fixed ? [{ text: 'التصحيح: ' + fixed, kind: 'right' }] : [])
            .concat((fixed && coach.why && !(LF.openNotes && LF.openNotes.length)) ? [{ text: coach.why, kind: 'rule' }] : [])
            .concat(st.model ? [{ text: 'المثال ده مش الطريقة الوحيدة — أي جملة كاملة فيها فعل تبقى صح: ' + st.model, kind: 'model' }] : []),
          tip: res ? '' : 'عدّل اللي فوق وبعدها كمّل — مفيش إجابة واحدة صح في الخطوة دي.',
          actions: [{ label: 'التالي', kind: 'continue' }]
        });
      } else {
        panel = fbPanel({
          tone: res ? 'ok' : 'warn',
          title: res ? (LF.near ? 'الجملة صح — غلطة في كلمة واحدة' : 'صح ✓') : 'الإجابة دي محتاجة تعديل',
          lines: [{ text: 'إجابتك: ' + (LF.typed || '—'), kind: 'mine' }]
            .concat(LF.wjline ? [{ text: LF.wjline, kind: 'rule' }] : [])
            .concat(res ? [] : [{ text: 'الصح: ' + (st.model || st.say || ''), kind: 'right' }])
            /* سطر المثال مابيتكررش لو الطالب كتب نفس الجملة (كانت بتطلع مرتين: «إجابتك: X» + X عريان) */
            .concat((st.model && lfNorm(st.model) !== lfNorm(LF.typed || '')) ? [{ text: st.model, kind: 'model' }] : []),
          tip: res ? '' : 'قارن إجابتك بالصح، وبعدها كمّل.',
          actions: [{ label: 'التالي', kind: 'continue' }]
        });
      }
    }
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px">
        <b style="font-size:14px">${st.ar || 'اكتب إجابتك'}</b>
        ${st.typeLabel ? `<p class="kbd" style="margin-top:6px">نوع السؤال: ${bdi(st.typeLabel)}</p>` : ''}
        ${st.given ? `<div class="model" style="margin-top:9px"><span class="kbd">الجملة اللي هتشتغل عليها</span><b class="en" dir="ltr" style="font-size:15px;display:block;margin-top:4px">${bdi(st.given)}</b></div>` : ''}
        ${st.open ? `<p class="kbd" style="margin-top:6px">جملة من عندك — مفيش إجابة واحدة صح. اكتب جملة كاملة فيها فعل.</p>` : (st.judge === 'fix' ? `<p class="kbd" style="margin-top:6px">اكتب الجملة كاملة بعد التصحيح — مش الكلمة لوحدها.</p>` : '')}
        <input id="lfIn" class="dictin en" dir="ltr" placeholder="Write in English…" value="${(LF.typed || '').replace(/"/g, '&quot;')}" ${res === true ? 'disabled' : ''} style="margin-top:10px">
        ${(res === null && typeof aiSR === 'function' && aiSR()) ? `<button class="btn ghost full" style="margin-top:8px;padding:11px" data-lfmic="1">${ico('vol', 15)} اتكلم بدل ما تكتب</button>` : ''}
        ${LF.openChecking ? `<div class="fb" style="margin-top:10px"><b><span class="spin"></span> بستراجع الجملة…</b><span class="fbline">بص على القواعد والكلمات — تقدر تعدّل إجابتك في أي وقت</span></div>`
          : (res === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfcheck="1">${ico('check', 15)} تحقق</button>`
            : panel + (res === false ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfcheck="1">${ico('check', 15)} تحقق تاني</button>` : ''))}
        ${noteLine}
        ${(st.open || typeof aiCoachHTML !== 'function') ? '' : aiCoachHTML()}
      </div>
      ${notesModalHtml()}
    </div>`;
  }
  if (st.t === 'say') {
    const it = st.item; let res = LF.spk || null;
    /* رسالة الفشل نتيجة محاولة حقيقية في الجلسة دي — مش حالة مشتقة من تقدم متخزن */
    if (res && res.state === 'error' && !LF._tried) res = null;
    const done = !!(res && res.state === 'done');
    /* نوع «إجابة»: مفيش جملة نموذجية أصلًا — السؤال هو المطلوب، ومفيش زر إجابة */
    const showModel = !st.answerType;
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px">
        <b style="font-size:14px">${lfMixAr(it.q)}</b>
        ${it.tip ? `<p class="kbd" dir="${lfTipDir(it.tip)}" style="margin-top:6px;text-align:right">${lfMixAr(it.tip)}</p>` : ''}
        <button class="rec ${res && res.state === 'listening' ? 'on' : ''}" data-lfsay>${res && res.state === 'listening' ? 'بسمعك… اتكلم' : (done ? 'سجّل تاني' : 'سجّل وقولها بصوتك')}</button>
        ${speechPanel(res, { best: LF.spkBest || 0 })}
        ${!showModel ? '' : `<div class="model">
          <div class="between"><span class="kbd">الجملة اللي هتقولها</span><button class="spk sm" data-lfplay="${String(it.model).replace(/"/g, '&quot;')}">${ico('vol', 15)}</button></div>
          <b class="en" dir="ltr" style="font-size:16px;display:block;margin-top:6px">${it.model}</b>
          ${it.ar ? `<div class="kbd" style="margin-top:4px">${it.ar}</div>` : ''}
        </div>`}
        ${(() => {
          /* محاولة تانية مفتوحة = مفيش «التالي»: لازم يقولها تاني أو يتخطى بنفسه */
          const v = res && res.verdict;
          if (done && v && v.pending) return '';
          if (done && v && v.retry && !v.ok) return `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfsay>${ico('mic', 15)} جرّب تاني</button><button class="btn ghost full" style="margin-top:8px;padding:11px" data-lfskip="1">تخطّي</button>`;
          return (done || LF.skipped) ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfnext="1">التالي</button>` : `<button class="btn ghost full" style="margin-top:10px;padding:11px" data-lfskip="1">عدّيها من غير احتساب</button>`;
        })()}
      </div>
    </div>`;
  }
  if (st.t === 'rec') {
    const res = LF.spk || null;
    const done = !!(res && res.state === 'done');
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px;text-align:center">
        <b style="font-size:14px">${st.ar}</b>
        <button class="btn ghost full" style="margin-top:10px" data-lfplay="${String(st.say).replace(/"/g, '&quot;')}">${ico('vol', 15)} اسمع الأصل</button>
        <button class="rec ${res && res.state === 'listening' ? 'on' : ''}" data-lfsay>${res && res.state === 'listening' ? 'بسمعك… اتكلم' : (done ? 'سجّل تاني' : 'سجّل وقولها بصوتك')}</button>
        ${speechPanel(res, { best: LF.spkBest || 0 })}
        ${(done || LF.skipped) ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfnext="1">التالي</button>` : `<button class="btn ghost full" style="margin-top:10px;padding:11px" data-lfskip="1">عدّيها من غير احتساب</button>`}
      </div>
    </div>`;
  }
  if (st.t === 'dial') {
    const d = st.d, res = (LF.res !== null && LF.res !== undefined) ? LF.res : LF.picked;
    const q = (d.q || [])[0];
    return `<div class="screen">${head}
      <div class="card" style="padding:14px;margin-top:8px">
        <b style="font-size:13.5px">${st.ar} · ${d.place}</b>
        <button class="btn ghost full" style="margin-top:9px" data-lfseq="1">${ico('vol', 15)} اسمع المحادثة</button>
      </div>
      ${q ? `<div class="run" style="margin-top:10px"><p class="q" dir="auto">${q.q}</p>
        ${q.opts ? `<div class="opts">${q.opts.map((o, i) => {
          const cls = res === null ? '' : i === q.a ? 'ok' : i === res ? 'bad' : '';
          return `<button class="opt ${cls}" data-lfmcq="${i}" dir="auto" ${res !== null ? 'disabled' : ''}>${o}</button>`;
        }).join('')}</div>` : `<input id="lfIn" class="dictin en" dir="ltr" placeholder="اكتب إجابتك…" value="${(LF.typed || '').replace(/"/g, '&quot;')}" ${res !== null ? 'disabled' : ''} style="margin-top:8px">
          ${res === null ? `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfcheck="2">${ico('check', 15)} تحقق</button>` : ''}`}
        ${res !== null ? fbPanel({ tone: (res === true || res === q.a) ? 'ok' : 'warn',
          title: (res === true || res === q.a) ? (LF.near ? 'الجملة صح — غلطة في كلمة واحدة' : 'صح ✓') : 'الإجابة دي مش اللي في المحادثة',
          lines: [{ text: 'إجابتك: ' + (LF.typed || '—'), kind: 'mine' }]
            .concat(LF.wjline ? [{ text: LF.wjline, kind: 'rule' }] : [])
            .concat(q.model ? [{ text: 'الصح: ' + q.model, kind: 'right' }, { text: q.model, kind: 'model' }] : []),
          tip: (res === true || res === q.a) ? '' : 'اسمع المحادثة مرة كمان وركّز على السطر اللي فيه الإجابة.',
          actions: [{ label: 'التالي', kind: 'continue' }] }) : ''}</div>` : `<button class="btn primary full" style="margin-top:10px;padding:14px" data-lfnext="1">التالي</button>`}
    </div>`;
  }
  if (st.t === 'rp') {
    return `<div class="screen">${head}
      <div class="card" style="padding:16px;margin-top:8px;text-align:center">
        <b style="font-size:14px">دور دلوقتي: موقف حقيقي</b>
        <p class="sub" style="margin-top:8px">هتتكلم مع التطبيق وتختار ردك أو تكتبه. ده الجزء اللي بيحوّل الدرس لكلام حقيقي.</p>
        <button class="btn primary full" style="margin-top:12px;padding:15px" data-lfrp="${st.n}">${ico('brain', 16)} ابدأ الموقف</button>
        <button class="btn ghost full" style="margin-top:8px;padding:12px" data-lfnext="1">عدّيه دلوقتي</button>
      </div>
    </div>`;
  }
  return lfDoneScreen();
}
/* شاشة ختام الدرس — مكان واحد بيسجّل الدرس (كانت كود ميت: أي درس بيخلص كان بيرجع لقائمة الدروس
   من غير ما يسجّل، فعدّاد «تدريب محلول» كان بيفضل صفر لكل الدروس) */
function lfDoneScreen() {
  const head = lfHead(LF);
  const r = lfSaveDone();
  return `<div class="screen">${head}
    <div class="card" style="padding:20px;margin-top:10px;text-align:center">
      <span class="wico" style="width:56px;height:56px;margin:0 auto">${ico('check', 28)}</span>
      <p class="h1" style="font-size:19px;margin-top:10px">خلصت الدرس</p>
      <p class="kbd" style="margin-top:6px">${pctv(r.pct)}٪ صح · ${fmt(r.total)} خطوة</p>
      <p class="sub" style="margin-top:8px">الدرس ده اتسجل في ${SKMETA[LF.k].name}.${lessonHasWordSteps() ? ' اللي غلطت فيه من الكلمات هتلاقيه في دفتر الأخطاء.' : ''}</p>
    </div>
    <div class="row" style="gap:8px;margin-top:12px">
      <button class="btn primary" style="flex:1;padding:14px" data-skgo="${LF.k}">درس تاني</button>
      <button class="btn ghost" style="flex:1;padding:14px" data-go="progress">تقدمي</button>
    </div>
    ${({ listen: ['listenlab', 'تدريب استماع زيادة'], write: ['writelab', 'تدريب كتابة زيادة'], pron: ['pronlab', 'معمل النطق — سجّل وقارن'], speak: ['rplist', 'مواقف زيادة'], read: ['speed', 'اختبار سرعة القراءة'] }[LF.k] || null) ? `<button class="btn ghost full" style="margin-top:8px;padding:12px" data-go="${({ listen: 'listenlab', write: 'writelab', pron: 'pronlab', speak: 'rplist', read: 'speed' })[LF.k]}">تدريب زيادة على المهارة دي</button>` : ''}
  </div>`;
}
/* هل الدرس ده فيه خطوات كلمة فعلًا؟ الوعد بدفتر الأخطاء يظهر بس لو فيه */
function lessonHasWordSteps() {
  try { return (LF.steps || []).some((st) => {
    const it = st.item || {};
    return !!(st.w || (it.w && it.w.id != null) || it.id != null);
  }); } catch (e) { return false; }
}
function lfNext() { if (!LF) return; LFMODAL = null; try { const s0 = LF.steps[LF.i]; if (s0) s0.answered = 1; } catch (e) {} LF.i++; lfProgSave(); LF.picked = null; LF.res = null; LF.typed = ''; LF.ai = null; LF.near = false; LF.spk = null; LF.spkBest = 0; LF.showModel = false; LF.skipped = false; render(); }
/* الخطوات المفتوحة (اكتب جملة عن نفسك / عن النص) ملهاش إجابة واحدة.
   بنقيّم: عدد كلمات كفاية + فيه فعل، وبعدها تنبيهات على أخطاء واضحة بس. */
const LF_VERBS = /^(am|is|are|was|were|be|been|have|has|had|do|does|did|go|goes|going|went|come|comes|came|like|likes|love|loves|live|lives|work|works|study|studies|eat|eats|drink|drinks|play|plays|want|wants|need|needs|can|could|will|would|should|must|make|makes|take|takes|get|gets|got|see|sees|saw|read|reads|write|writes|speak|speaks|say|says|said|watch|watches|help|helps|start|starts|finish|finishes|look|looks|buy|buys|learn|learns|teach|teaches|sit|sits|run|runs|walk|walks|sleep|sleeps|wake|wakes|try|tries|use|uses|call|calls|open|opens|close|closes|know|knows|think|thinks|feel|feels|find|finds|give|gives|put|tell|tells|ask|asks|answer|answers|become|becomes|begin|begins|bring|brings|build|builds|catch|choose|drive|fall|fight|fly|forget|grow|hear|hold|keep|leave|lose|meet|pay|ride|ring|rise|sell|send|show|shut|sing|spend|stand|swim|throw|understand|wear|win|visit|visits|travel|travels|enjoy|enjoys|hope|hopes|prefer|prefers|wear|wears|cost|costs|matter|happens|happen|cook|cooks|clean|cleans|wash|washes|listen|listens|dance|dances|draw|draws|paint|paints|count|counts|spell|spells|stop|stops|wait|waits|arrive|arrives|return|returns|carry|carries|worry|worries)$/;
const LF_STOP = /^(the|a|an|is|am|are|was|were|be|been|and|or|but|to|of|in|on|at|it|its|this|that|these|those|i|my|me|mine|you|your|he|she|his|her|we|us|our|they|them|their|not|no|do|does|did|very|so|with|for|from|as|if|then|there|here|too|also|just|now|today|and|is|are)$/;
/* سؤال مفتوح: بنقارن الإجابة بالسؤال نفسه، مش بإجابة محفوظة.
   الشروط: كلمات كفاية + فعل + كلمة معنى حقيقية بترد على السؤال. */
/* مثال خطوة الكتابة في القواعد لازم يكون من نفس الدرس/القاعدة — أو مفيش مثال خالص */
function grammarExample(L) {
  try {
    const lines = (L && L.explain) || [];
    for (let i = 0; i < lines.length; i++) {
      const parts = String(lines[i]).split(/[:：—·()]/);
      for (let j = 0; j < parts.length; j++) {
        const t = String(parts[j]).trim();
        if (!/[A-Za-z]/.test(t)) continue;
        if (/[\u0600-\u06FF]/.test(t)) continue;
        if (!/[.!?]$/.test(t)) continue;
        if (t.split(/\s+/).filter(Boolean).length < 3) continue;
        return t;
      }
    }
  } catch (e) {}
  return '';
}
function lfOpenJudge(txt, st) {
  const min = 1;   /* مفيش حد أدنى للكلمات في الحكم — شرط الفعل بيكفي، وإجابات الصوت قصيرة طبيعية */
  const raw = String(txt || '').trim();
  const toks = raw.split(/\s+/).filter(Boolean);
  const low = raw.toLowerCase();
  const hasVerb = toks.some((t) => { const c = t.toLowerCase().replace(/[^a-z']/g, ''); return lfIsVerb(c) || lfVerbDoubt(c) || /'(m|s|re|ve|ll|d)$/.test(c); });
  const content = toks.map((t) => t.toLowerCase().replace(/[^a-z']/g, '')).filter((t) => t && t.length > 1 && !LF_STOP.test(t));
  const errs = [];
  if (/\bfrom in\b/i.test(low)) errs.push('«from in Egypt» غلط — قول «from Egypt».');
  if (/\bi (is|are)\b/i.test(low)) errs.push('مع I بنقول «I am» مش «I is / I are».');
  if (/\b(is|are|am) (is|are|am)\b/i.test(low)) errs.push('فعل be مرة واحدة في الجملة.');
  const notes = errs.slice(0, 2);
  /* مفيش حكم على عدد الكلمات: المستخدم بيجاوب بصوته، و«I am fine» إجابة كاملة */
  /* «محتاجة فعل» بس لو مفيش غير كلمة معنى واحدة — أي جملة أطول الشك فيها يعدّي */
  const weakVerb = !hasVerb && content.length <= 1;
  if (weakVerb) notes.unshift('الجملة محتاجة فعل: am / is / are / have / like / go …');
  if (!content.length) notes.push('اكتب كلمة معنى حقيقية بترد على السؤال (اسم، مكان، حاجة بتحبها…).');
  if (!notes.length) {
  }
  const ok = (hasVerb || !weakVerb) && content.length > 0;
  return { ok: ok, notes: notes.slice(0, 2), words: toks.length };
}
/* فاحص محلي متشدد — بوابة أولى بس. القرار النهائي من الموديل (aiOpenReview) */
const LF_3S = /^(want|go|like|live|work|study|play|have|do|say|eat|drink|watch|need|help|make|take|come|see|know|think|look|get|give|read|write|speak|buy|try|use|call|open|close|start|finish|love|feel|find|bring|send|keep|leave|meet|pay|sit|stand|run|walk|sleep|wake|teach|learn|travel|enjoy|hope|prefer|visit|wash|miss|fix|carry|worry|fly|cry)$/;
const LF_3S_MAP = { have: 'has', go: 'goes', do: 'does', watch: 'watches', wash: 'watches', miss: 'misses', fix: 'fixes', carry: 'carries', worry: 'worries', fly: 'flies', cry: 'cries', study: 'studies', try: 'tries', say: 'says', play: 'plays', buy: 'buys', like: 'likes', want: 'wants' };
/* قواعد مطابقة الفاعل والفعل — ضمائر بس (دقة عالية، صفر إنذارات كاذبة) */
/* ---------- قايمة الأفعال: مصدرها words.json نفسه (١١٨٤ كلمة) ----------
   علامة الفعل: الترجمة العربي فيها كلمة بصيغة المضارع (تبدأ بـ ي / ت / أ).
   أي فعل مش معروف مايتعاملش كغلط — الشك يعدّي. */
/* كلمات وظيفية مش أفعال: الترجمة العربي بتخليها تشبه الفعل («with = بـ») فبتدخل القايمة غلط */
const LF_FUNC = ['the','a','an','at','with','very','again','of','in','on','to','for','and','but','or','so','from','by','about','after','before','then','than','there','here','this','that','these','those','my','your','his','her','its','our','their','some','any','all','not','no','yes','please','hi','hello','thanks','thank','ok','also','too','much','many','more','most','one','two','three','four','five','six','seven','eight','nine','ten','now','today','tomorrow','yesterday','how','what','when','where','who','why','which','if','because','while','up','down','out','off','over','under','into','near','far','between','during','until','per','each','every','both','few','little','just','only','still','yet','ever','never','always','sometimes','often','usually','really','quite','enough','again','oh','ah','hey','bye','ok','sure','maybe','madam','ms','mrs','mr','dear','sir','thanks'];
let LF_VSET = null;
function lfVerbSet() {
  if (LF_VSET) return LF_VSET;
  const s = new Set();
  try {
    (typeof WORDS !== 'undefined' ? WORDS : []).forEach((w) => {
      const en = String((w && w.en) || '').toLowerCase().trim();
      if (!/^[a-z]{2,}$/.test(en)) return;
      if (LF_FUNC.indexOf(en) >= 0) return;
      const toks = String((w && w.ar) || '').match(/[\u0621-\u064A]+/g) || [];
      /* الأفعال في words.json مترجمة بصيغة المضارع اللي بتبدأ بـ«ي» («يشتري»)، والأسماء بتدخل غلط لو فتحناها لحروف تانية */
      if (toks.some((t) => t[0] === 'ي')) s.add(en);
    });
  } catch (e) {}
  return (LF_VSET = s);
}
/* تصريفات الكلمة اللي بترجع للأصل: works→work · studies→study · goes→go · watches→watch */
function lfVerbForms(w) {
  const c = String(w || '').toLowerCase().replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'").replace(/[^a-z']/g, '');
  const out = [c];
  if (/ies$/.test(c)) out.push(c.slice(0, -3) + 'y');
  if (/(ches|shes|xes|sses)$/.test(c)) out.push(c.slice(0, -2));
  if (/es$/.test(c)) out.push(c.slice(0, -2));
  if (/s$/.test(c)) out.push(c.slice(0, -1));
  if (/ing$/.test(c)) out.push(c.slice(0, -3), c.slice(0, -3) + 'e');
  if (/ed$/.test(c)) out.push(c.slice(0, -2), c.slice(0, -1));
  return out;
}
function lfIsVerb(w) {
  return lfVerbForms(w).some((c) => LF_VERBS.test(c) || lfVerbSet().has(c));
}
/* صيغة فعل مش معروفة (s / es / ed / ing) = احتمال فعل، مش دليل غلط */
function lfVerbDoubt(w) {
  const c = String(w || '').toLowerCase().replace(/[^a-z']/g, '');
  return c.length > 3 && /(s|es|ed|ing)$/.test(c);
}
/* قواعد مطابقة الفاعل/الفعل — كلها على التوكنز، مش regex على أزواج كلمات
   (regex مش بيرجّع مطابقات متراكبة: «my father work» بيمسك «my father» ويفوّت «father work») */
const LF_AGREE = [
  [['i'], ['has'], 'مع I بنقول «have» مش «has».'],
  [['you', 'we', 'they'], ['has'], 'مع you / we / they بنقول «have» مش «has».'],
  [['he', 'she', 'it'], ['have'], 'مع he / she / it بنقول «has» مش «have».'],
  [['i'], ['is', 'are'], 'مع I بنقول «am» مش «is / are».'],
  [['he', 'she', 'it'], ['are'], 'مع he / she / it بنقول «is» مش «are».'],
  [['you', 'we', 'they'], ['is'], 'مع you / we / they بنقول «are» مش «is».'],
  [['i', 'he', 'she', 'it'], ['were'], 'مع I / he / she / it بنقول «was» مش «were».'],
  [['you', 'we', 'they'], ['was'], 'مع you / we / they بنقول «were» مش «was».'],
  [['i', 'you', 'we', 'they'], ["doesn't", "isn't", "wasn't", "hasn't"], 'مع I / you / we / they: «don\'t» · «aren\'t» · «weren\'t» · «haven\'t».'],
  [['he', 'she', 'it'], ["don't", "aren't", "weren't", "haven't"], 'مع he / she / it: «doesn\'t» · «isn\'t» · «wasn\'t» · «hasn\'t».']
];
const LF_AUX = /^(do|does|did|can|could|will|would|should|must|may|might|have|has|is|are|was|were|am|be|been)$/;
const LF_SING = ['father', 'mother', 'brother', 'sister', 'friend', 'teacher', 'son', 'daughter', 'child', 'man', 'woman', 'city', 'house', 'car', 'name', 'phone', 'uncle', 'aunt', 'cousin', 'neighbour', 'boss', 'doctor', 'nurse', 'student', 'family', 'country', 'school', 'office', 'company', 'flat', 'park', 'shop', 'job', 'exam', 'word', 'sentence', 'question', 'answer', 'book', 'film', 'day', 'year', 'month', 'week', 'money', 'water', 'food', 'tea', 'coffee', 'time', 'place', 'thing', 'person'];
const LF_PLUR = ['children', 'people', 'men', 'women', 'feet', 'teeth', 'parents', 'grandparents', 'police'];
const LF_PLUR_BE = /^(is|was|has|does|doesn't|isn't|wasn't|hasn't)$/;
const LF_NUM = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'many', 'several'];
/* حرس الأرقام: وحدات القياس والكسور — «two hundred pounds» · «six o'clock» */
const LF_NUM_GUARD = ['hundred', 'thousand', 'million', 'billion', 'percent', 'o\'clock', 'hours', 'minutes', 'days', 'years', 'months', 'weeks', 'kilos', 'metres', 'meters', 'litres', 'liters', 'pounds', 'dollars', 'euros', 'degrees'];
/* very + فعل: قايمة مغلقة لأفعال مش صفات كمان («very clean» صفة صح) */
/* ماضي مش صيغة أساس: «he went / she came / he said» صح — القاعدة ماتضربش عليه */
const LF_PAST = ['went', 'came', 'said', 'saw', 'ate', 'drank', 'took', 'gave', 'made', 'got', 'had', 'did', 'ran', 'swam', 'spoke', 'wrote', 'read', 'slept', 'woke', 'bought', 'sold', 'taught', 'thought', 'found', 'told', 'brought', 'kept', 'left', 'met', 'paid', 'sat', 'stood', 'sent', 'spent', 'won', 'flew', 'drove', 'chose', 'fell', 'felt', 'grew', 'heard', 'held', 'lost', 'rode', 'rang', 'rose', 'sang', 'threw', 'understood', 'wore', 'began', 'became', 'built', 'caught', 'forgot', 'knew', 'put', 'shut', 'hit', 'cost', 'cut', 'let', 'set'];
const LF_VERY_VERB = ['like', 'love', 'want', 'need', 'hate', 'enjoy', 'prefer', 'go', 'come', 'study', 'play', 'eat', 'drink', 'speak', 'read', 'write', 'learn', 'teach', 'watch', 'listen', 'walk', 'run', 'sleep', 'swim', 'buy', 'sell', 'travel', 'visit', 'try', 'use', 'help'];
const LF_CLAUSE_OK = /^(and|but|or|so|because|if|when|while|that|then|also|too|now|today|yesterday)$/;
function lfToks(low) {
  /* الفاصلة العليا الطباعية (’) اللي بيكتبها كيبورد الآيفون والريكورد بتكسّر don't إلى don + t */
  const s = String(low || '').replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'");
  return s.replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
}
function lfThird(v) {
  const c = String(v || '').toLowerCase();
  if (LF_3S_MAP[c]) return LF_3S_MAP[c];
  if (/(s|sh|ch|x|z)$/.test(c)) return c + 'es';
  if (/[^aeiou]y$/.test(c)) return c.slice(0, -1) + 'ies';
  return c + 's';
}
/* كل قواعد المطابقة، كل واحدة باسمها عشان تتقاس لوحدها */
function lfAgreeHits(low) {
  const hits = [];
  const t = lfToks(low);
  /* سؤال (wh / بينتهي بـ ؟) مابنحكمش عليه بقواعد الفاعل-الفعل: «What does this word mean?» صح */
  const isQ = /\?$/.test(String(low).trim()) || /^(what|where|when|who|why|how|which|whose)\b/.test(String(low).trim());
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i], b = t[i + 1], prev = i ? t[i - 1] : '';
    /* R1–R10: ضمير + فعل مساعد */
    LF_AGREE.forEach(([prons, verbs, msg], k) => {
      if (prons.indexOf(a) < 0 || verbs.indexOf(b) < 0) return;
      if (k === 5 && prev && !LF_CLAUSE_OK.test(prev)) return;   /* who called you is — you مفعول */
      if (k === 6 && a !== 'i' && /^if$/.test(prev)) return;     /* If he were — شرط تخيلي */
      const rule = 'R' + (k + 1);
      if (!hits.some((h) => h.rule === rule)) hits.push({ rule, msg });
    });
    /* R11: فاعل جمع مغلق + is/was/has/does */
    if (LF_PLUR.indexOf(a) >= 0 && LF_PLUR_BE.test(b)) hits.push({ rule: 'R11', msg: '«' + a + '» جمع، فبنقول are / were / have مش «' + b + '».' });
    /* R12: he/she/it + فعل في صيغة الأساس — حرس: أداة قبله أو بعده */
    if (!isQ && (a === 'he' || a === 'she' || a === 'it')) {
      if (!LF_AUX.test(prev) && !LF_AUX.test(b) && !/s$/.test(b) && !/ed$/.test(b) && LF_PAST.indexOf(b) < 0 && lfIsVerb(b)) {
        hits.push({ rule: 'R12', msg: 'مع he/she/it الفعل بياخد s: «' + lfThird(b) + '» مش «' + b + '».' });
      }
    }
    /* R13: فاعل اسم مفرد مغلق + فعل في صيغة الأساس */
    if (!isQ && LF_SING.indexOf(a) >= 0 && !LF_AUX.test(b) && !/s$/.test(b) && !/ed$/.test(b) && LF_PAST.indexOf(b) < 0 && lfIsVerb(b)) {
      hits.push({ rule: 'R13', msg: 'مع الفاعل المفرد الفعل بياخد s: «' + lfThird(b) + '» مش «' + b + '».' });
    }
    /* R14: رقم + اسم مفرد — بحرس الوحدات */
    if (!isQ && LF_NUM.indexOf(a) >= 0 && LF_SING.indexOf(b) >= 0 && !/s$/.test(b) && LF_NUM_GUARD.indexOf(b) < 0) {
      hits.push({ rule: 'R14', msg: 'بعد الرقم الاسم بيبقى جمع: «' + b + 's» مش «' + b + '».' });
    }
    /* R15: very + فعل */
    if ((a === 'very' || a === 'too') && LF_VERY_VERB.indexOf(b) >= 0) {
      hits.push({ rule: 'R15', msg: 'very بتوصف صفة مش فعل — قول: I like English very much.' });
    }
  }
  return hits;
}

/* التطبيع: المستخدم بيكتب بالريكورد، والريكورد مش بينزّل ترقيم — فالتطبيع قبل أي حكم */
function lfNormTxt(txt) {
  /* الفاصلة العليا بتفضل: «doesn't» لازم تفضل كلمة واحدة، وإلا قواعد don't/doesn't عمرها ما هتطابق */
  return String(txt || '').replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'").replace(/[.,!?;"«»()\[\]\-–—…]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}
function lfOpenStrict(txt) {
  const notes = [];
  const raw = String(txt || '').trim();
  const low = lfNormTxt(raw);
  /* مطابقة الفاعل والفعل أول حاجة — الغلطة الحقيقية قبل أي عدّاد */
  lfAgreeHits(low).forEach((h) => { if (notes.indexOf(h.msg) < 0) notes.push(h.msg); });
  /* by مكان buy */
  if (/\b(want|wants|need|needs|try|tries|tried|going|go|goes)\s+(to\s+)?by\b/.test(low)) notes.push('المفروض «buy» (يشتري) مش «by».');
  if (/\bfrom in\b/.test(low)) notes.push('«from in» غلط — قول «from».');
  /* an قبل كلمة مش متوترة: «an brother» غلط */
  const AN_OK = /^(hour|hours|honest|honour|honor|heir|mba|fbi|sms|sos)\b/;
  for (const mm of low.matchAll(/\ban\s+([a-z][a-z'-]*)/g)) {
    const ww = mm[1];
    if (AN_OK.test(ww) || /^[aeiou]/.test(ww)) continue;
    notes.push('«an ' + ww + '» غلط — «an» قبل الكلمات اللي بتبدأ بحرف متوترة بس، ومع الكلمات دي بنقول «a».');
    break;
  }
  /* بلد/مكان معروف بأداة: «from an Egypt» و«in a Cairo» غلط */
  const PLACES = /^(egypt|cairo|giza|alexandria|america|england|london|france|paris|germany|saudi|dubai|sudan|jordan|kuwait|qatar|italy|spain|turkey|china|japan|india)\b/;
  for (const mm of low.matchAll(/\b(from|in|to)\s+(a|an)\s+([a-z][a-z'-]*)/g)) {
    if (!PLACES.test(mm[3])) continue;
    notes.push('«' + mm[2] + ' ' + mm[3] + '» غلط بعد «' + mm[1] + '» — البلد أو المدينة بتتقال من غير a/an: «' + mm[1] + ' ' + mm[3] + '».');
    break;
  }
  if (/\bi (is|are)\b/.test(low)) notes.push('مع I بنقول «I am» مش «I is / I are».');
  if (/\b(is|are|am) (is|are|am)\b/.test(low)) notes.push('فعل be مرة واحدة في الجملة.');
  /* am/is/are + فعل مجرد — أشهر غلطة عند A1 */
  /* كل تطابقات am/is/are + فعل — مش أول واحد بس */
  for (const m of low.matchAll(/\b(am|is|are)\s+([a-z']+)/g)) {
    const v = m[2];
    if (!LF_3S.test(v)) continue;
    const fixed = LF_3S_MAP[v] || (v + 's');
    const before = low.slice(0, m.index);
    const subj = (before.match(/\b(i|he|she|it|you|we|they)\b(?!.*\b(i|he|she|it|you|we|they)\b)/) || [''])[0];
    const be = m[1];
    const ex = subj === 'i' ? ('I ' + v + ' — أو I am a student') : ((subj ? subj + ' ' + fixed : 'He ' + fixed) + ' — أو ' + (subj || 'He') + ' is a student');
    const note = 'غلط: ' + be + ' + فعل. الصح: ' + ex + '.';
    if (notes.indexOf(note) < 0) notes.push(note);
    break;
  }
  /* مفيش قاعدة «فاعل قبل الفعل»: «See you tomorrow» و«Wash your hands» جمل صح (أمر) */
  /* مفيش أي حكم على الترقيم: المستخدم بيكتب بالريكورد والريكورد مش بينزّل نقط ولا فواصل */
  return notes;
}
function lfMinWords(st) { const n = Number(st && st.minWords); return n >= 3 ? n : 5; }
/* العدد بالكلام عشان الرقم العربي (٥) مايتقراش غلط (٠) */
const LF_NUMW = { 3: 'تلات', 4: 'أربع', 5: 'خمس', 6: 'ست', 7: 'سبع', 8: 'تمن', 9: 'تسع', 10: 'عشر' };
function lfMinWordsTxt(st) { const n = lfMinWords(st); return LF_NUMW[n] || fmt(n); }
/* تقييم الجملة المفتوحة من الموديل: سطر أول OK/MISTAKE وبعده لحد ٣ ملاحظات */
async function aiOpenReview(text, question) {
  if (typeof aiOnline !== 'function' || !aiOnline()) return null;
  const msg = 'Open writing task for an A1 Egyptian learner.'
    + '\nThe learner speaks their answer by voice dictation. Ignore punctuation, capitalization and run-on sentences completely — never mention them. Judge only the words and the grammar.'
    + '\nQuestion given: "' + String(question || '').slice(0, 180) + '".'
    + '\nLearner answer: "' + String(text || '').slice(0, 300) + '".'
    + '\nReply in EXACTLY this format and nothing else:'
    + '\nFirst line: OK (understandable, no clear grammar mistake) or MISTAKE.'
    + '\nThen up to 3 lines, each ONE short note in Egyptian Arabic about a clear mistake in HIS OWN sentence (verb form, wrong word, preposition, word order, never punctuation, capitalization or run-on). No praise, no greeting, no model sentence, no «الصح».';
  try {
    const raw = await aiQueue(() => aiCall([{ role: 'system', content: 'You grade one short A1 English sentence. The learner speaks their answer by voice dictation. Ignore punctuation, capitalization and run-on sentences completely — never mention them. Judge only the words and the grammar. Output only OK or MISTAKE on the first line, then up to 3 very short notes in Egyptian Arabic.' }, { role: 'user', content: msg }], { timeout: 14000 }), 1);
    const lines = String(raw || '').replace(/```/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    const first = lines[0].toLowerCase();
    const verdict = /^mistake|^غلط|^خطأ/.test(first) ? false : /^ok|^تمام/.test(first) ? true : null;
    if (verdict === null) return null;
    const notes = lines.slice(1).map((l) => l.replace(/^[-•*\d.\s]+/, '').trim()).filter(Boolean).slice(0, 3);
    return { ok: verdict, notes: notes };
  } catch (e) { return null; }
}
/* ملاحظة الموديل ممنوع تطلب لغة تانية: المنصة إنجليزي، والعربي مسموح بين قوسين بس.
   وملاحظة من غير ما تشاور على كلمة من جملة الطالب = مش ملاحظة على جملته. */
function openNoteLang(n) {
  return /(بالعربي|بالعربية|بالانجليزي|بالإنكليزي|بالانجليزى|عربي|انجليزي|إنجليزي|arabic|english)/i.test(String(n || ''));
}
function openNoteOnAnswer(n, answer) {
  /* ملاحظة عربية من غير أي كلمة إنجليزي = ملاحظة جرامر عامة → بتفضل.
     ولو فيها كلمة إنجليزي، لازم تكون من جملة الطالب نفسها. */
  const toks = String(answer || '').toLowerCase().match(/[a-z']{2,}/g) || [];
  const noteToks = String(n || '').toLowerCase().match(/[a-z']{2,}/g) || [];
  if (!noteToks.length) return true;
  return noteToks.some((t) => toks.indexOf(t) >= 0);
}

/* ملاحظة «شكلية» (نقطة/حرف كبير) ما تسقّطش الجملة — بتتقال بالاسم وبس */
function lfSoftNote(n) { return /نقطة|فاصلة|فاصل|حرف كبير|جملتين|جملة واحدة|جزئين|ترقيم|comma|period|capital|punctuation|full stop|run-on|run on|sentence/i.test(String(n || '')); }
function lfOpenCheck(txt, st) {
  const min = lfMinWords(st);
  const toks = String(txt || '').split(/\s+/).filter(Boolean);
  const strict = lfOpenStrict(txt);
  const base = lfOpenJudge(txt, st);           /* الشرط اللي مكتوب للطالب: عدد كلمات + فعل */
  const fatal = strict.filter((n) => !lfSoftNote(n));
  const soft = strict.filter(lfSoftNote);
  const finish = (ok, notes, src) => {
    if (!LF || LF.steps[LF.i] !== st) return;
    st.ok = ok;
    LF.res = ok;
    LF.openChecking = false;
    LF.openNotes = notes;
    LF.openSrc = src;
    LFMODAL = null;   /* الملاحظات بتتعرض جوه الكارت نفسه — مفيش نافذة */
    if (ok) { LF.ok++; try { sfx('ok'); haptic(12); } catch (e) {} } else { try { sfx('no'); haptic([18, 40, 18]); } catch (e) {} }
    lfProgSave();
    render();
  };
  /* إجابة عربي في مهمة كتابة إنجليزي: الرسالة الصح تقول اكتب بالإنجليزي، مش أي حاجة تانية */
  const arLetters = (String(txt || '').match(/[\u0621-\u064A]/g) || []).length;
  const enWords = (String(txt || '').match(/[A-Za-z][A-Za-z']*/g) || []).length;
  if (arLetters > enWords * 2) { finish(false, ['اكتب بالإنجليزي — العربي مش بيتحسب هنا.'], 'local'); return; }
  /* مفيش بوابة عدد كلمات هنا كمان */
  const local = () => {
    /* ملاحظة محلية صلبة = رفض بقاعدة اتأكدت. مفيش ملاحظة = مش بنقول «صح» من غير الموديل:
       «صح» على جملة غلط بتعلّم الغلط، و«مش قادر أراجع» بتقول الحقيقة. */
    /* الحكم محلي دايًا: مفيش قاعدة محلية = الجملة عدّت. الموديل ملاحظات بس،
       وغيابه مش سبب لرسالة «مش قادر أراجع» ولا لوقف الشاشة. */
    if (fatal.length) { finish(false, fatal.concat(soft).slice(0, 3), 'local'); return; }
    finish(true, soft.slice(0, 3), 'local');
  };
  /* الموديل فوق المحلي: لو رجّع حكم هو اللي يتقال، ولو وقع المحلي هو اللي يتقال */
  if (typeof aiOnline !== 'function' || !aiOnline()) { local(); return; }
  LF.openChecking = true; LF.res = null; render();
  aiOpenReview(txt, st.ar || '').then((r) => {
    if (!r) {
      /* كل المزوّدين رفضوا: القواعد المحلية هي اللي بتحكم وتكمّل — مفيش استسلام */
      local();
      return;
    }
    /* ملاحظات الجرامر المحلية بتتضاف دايمًا — الموديل مش بديل عنها */
    /* حرس: نشيل أي ملاحظة بتطلب لغة تانية أو مش على جملته */
    const modelNotes = (r.notes || []).filter((x) => !openNoteLang(x) && openNoteOnAnswer(x, txt));
    const notes = fatal.concat(modelNotes.filter((x) => fatal.indexOf(x) < 0)).slice(0, 3);
    const hard = notes.filter((n) => !lfSoftNote(n));
    if (!r.ok && hard.length === 0 && base.ok) { finish(true, notes, 'ai'); return; }   /* اعتراضه شكلي بس */
    /* الموديل اعترض بملاحظة اتشالت (لغة أو مش على جملته) والقواعد المحلية موافقة → الجملة صح */
    if (!r.ok && modelNotes.length === 0 && base.ok && fatal.length === 0) {
      try { S.diag = S.diag || {}; S.diag.blindOk = (S.diag.blindOk || 0) + 1; S.diag.lastBlind = String(txt || '').slice(0, 80); save(); } catch (e) {}
      finish(true, [], 'ai'); return;
    }
    /* الموديل هو الحكم: لو قال «تمام» بنمشي بقوله، والقواعد المحلية ملاحظات.
       المحلي ما يسبقش الموديل — مكانه آخر السلسلة بس. */
    finish(r.ok && hard.length === 0 ? true : r.ok, notes, 'ai');
  }).catch(() => local());
}
function lfCheck() {
  const t0 = (typeof aiNow === 'function') ? aiNow() : Date.now();
  const st = LF.steps[LF.i];
  const el = document.getElementById('lfIn');
  const txt = ((el && el.value) || LF.typed || '').trim();
  if (!txt) {
    toast('اكتب إجابتك الأول');
    /* رسالة ثابتة في الشاشة مش توست بيختفي — عشان الزرار ما يبانش ميت */
    try {
      const host = document.querySelector('[data-lfcheck]') || el;
      let m = document.getElementById('lfMsg');
      if (!m && host && host.parentElement) {
        m = document.createElement('div');
        m.id = 'lfMsg';
        m.className = 'sub';
        m.setAttribute('role', 'alert');
        m.style.cssText = 'color:var(--danger);font-weight:700;margin-top:8px';
        host.parentElement.insertBefore(m, host);
      }
      if (m) m.textContent = 'اكتب إجابتك الأول، وبعدها اضغط تحقق';
      if (el && el.focus) el.focus();
    } catch (e) { failNote('تصحيح الكتابة', e); }
    return;
  }
  try { const m0 = document.getElementById('lfMsg'); if (m0) m0.remove(); } catch (e) { failNote('تصحيح الكتابة', e); }
  LF.typed = txt;
  try { st.said = txt; } catch (e) {}
  let ok = false;
  if (st.t === 'dict') ok = lfDictOk(txt, st.say);
  else if (st.t === 'dial') {
    const q = (st.d.q || [])[0] || {};
    const target = q.model || (q.keys || []).join(' ');
    const wj = wjLine(txt, target);
    ok = wj.judge.ok || ansOk(txt, q);
    LF.near = !!wj.judge.close;
    LF.wjline = (ok && wj.line) ? wj.line : (!ok ? wj.line : '');
  }
  else if (st.t === 'order') ok = lfNorm(txt) === lfNorm(st.item.a);
  else if (st.t === 'write') {
    if (st.open) {
      /* جملة حرة: البوابة عدد كلمات، والقرار والملاحظات من الموديل (أو فاحص متشدد لو مفيش نت) */
      lfOpenCheck(txt, st);
      return;
    } else if (st.judge === 'fix') {
      /* معيار صريح: الصيغة الصح موجودة والغلطة اتشالت، وبعدها المثال النموذجي كامل */
      /* أي إجابة على «صحّح الجملة» لازم تمر على قواعد المصحّح — كان بيدي ✓ على «He don't like tea» */
      const bad = lfOpenStrict(txt).filter((n) => !lfSoftNote(n));
      ok = lfFixOk(txt, st) && bad.length === 0;
      LF.near = false;
      LF.wjline = ok ? '' : (bad.length ? bad[0] : ('كان المفروض: ' + String(st.model || '')));
    } else {
      const n = lfNorm(txt), toks = n.split(' ').filter(Boolean);
      const target = st.model || st.say || '';
      const wj = target ? wjLine(txt, target) : null;
      ok = wj ? wj.judge.ok : (toks.length >= 3 && (st.keys || []).every((k) => n.indexOf(lfNorm(k)) > -1));
      LF.near = !!(wj && wj.judge.close);
      LF.wjline = (wj && wj.line) ? wj.line : '';
    }
  }
  st.ok = ok;
  /* الغلط في الدرس بيتسجل في دفتر الأخطاء زي الاختبار بالظبط (نفس المخزن ونفس الشكل) */
  try {
    if (!ok) {
      const it = st.item || {};
      const cand = [st.w && st.w.id, it.w && it.w.id, it.id, it.word && it.word.id, st.id].filter((x) => x != null);
      let wid = cand.find((x) => WORDS.some((w) => String(w.id) === String(x)));
      if (wid == null && it.en) { const m = WORDS.filter((w) => w.en === it.en)[0]; if (m) wid = m.id; }
      if (wid != null) bookAdd(wid, {
        q: String(st.ar || it.q || st.q || '').slice(0, 300),
        said: String(txt || '').slice(0, 300),
        right: String(it.en || st.model || st.say || '').slice(0, 300),
        kind: st.t === 'order' ? 'ترتيب' : 'قاعدة',
        reason: String(it.why || st.why || '').slice(0, 300)
      });
    }
  } catch (e) { failNote('تصحيح الكتابة', e); }
  LF.res = ok; if (ok) { LF.ok++; sfx('ok'); haptic(12); } else { sfx('no'); haptic([18, 40, 18]); }
  lfProgSave();
  if ((st.t === 'write' || st.t === 'gen') && typeof aiCoachRun === 'function') aiCoachRun(txt, st.open ? '' : (st.model || st.ar || ''), t0);
  render(); if (typeof lfScrollNext === 'function') lfScrollNext();
}
/* ================= المدرّب الذكي: تصحيح بالقواعد (أوفلاين) + موديل مجاني + محادثة A1 ================= */
/* كل حاجة هنا اختيارية: لو الشبكة أو الموديل وقع، المنصة تفضل شغالة بالتصحيح بالقواعد. */

/* المدرب بيمر على Supabase Edge Function — مفيش مفتاح في المتصفح، ومفيش بوابة مجهولة في النص.
   المسار المباشر للموديل اتشال خلاص: المتصفح ما بيعرفش أي مفتاح ولا بيكلم مزوّد مباشرة. */
function aiEndpoint() {
  try {
    if (typeof cloudReady !== 'function' || !cloudReady()) return null;
    if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) return null;
    return String(CLOUD.url).replace(/\/$/, '') + '/functions/v1/coach';
  } catch (e) { return null; }
}
const AI_EP = [];
/* المزوّدين المتاحين على السيرفر — كلهم دوال Edge بتاخد توكن المستخدم، مفيش مفتاح في المتصفح.
   الترتيب هو ترتيب المحاولة: المنسّق الأول (عنده سلسلته وحدّه)، وبعده كل مزوّد لوحده. */
const AI_PROVIDERS = ['gemini', 'groq', 'freeai', 'apiaifree', 'apisfreellm'];
function aiEps() {
  const out = [];
  try {
    if (typeof cloudReady !== 'function' || !cloudReady()) return out;
    if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) return out;
    const base = String(CLOUD.url).replace(/\/$/, '') + '/functions/v1/';
    out.push({ u: base + 'coach', name: 'coach' });
    AI_PROVIDERS.forEach((n) => out.push({ u: base + 'provider-' + n, name: 'provider-' + n }));
  } catch (e) {}
  return out;
}
/* نوع الرفض من جسم الرد نفسه — ٤٠١ واحدة مش كلها حاجة واحدة */
function aiErrKind(e) {
  const b = (e && e.body) || {};
  const s = JSON.stringify(b || '') + ' ' + String((e && e.detail) || '');
  if (/UNAUTHORIZED_LEGACY_JWT|LEGACY_JWT/i.test(s)) return 'legacy-jwt';
  if (/UNAUTHORIZED_INVALID_JWT_FORMAT|UNAUTHORIZED_.*JWT|Invalid JWT/i.test(s)) return 'invalid-format';
  if (/unauthorized/i.test(s)) return 'inner-unauthorized';
  if ((e && (e.timeout || e.status === 0)) || /network|timeout/i.test(s)) return 'auth-down';
  return '';
}
/* سجل أي مزوّد بيرفض — بيتشاف في «تقدّمي» جنب رقم النسخة، مش مستخبي في الكونسول */
function aiLogFail(name, status, kind) {
  try {
    if (!S.aiLog) S.aiLog = [];
    S.aiLog.unshift({ n: String(name || '?'), s: Number(status || 0), k: String(kind || ''), t: Date.now() });
    S.aiLog = S.aiLog.slice(0, 8);
    save();
  } catch (e) {}
  try { console.warn('ai provider refused: ' + name + ' (' + status + ')'); } catch (e) {}
}
const AI_SYS = 'You are an English tutor for an Egyptian A1 beginner. Explanations ONLY in short Egyptian colloquial Arabic (عامية مصرية). English only for the corrected sentence. Max 60 words.';
/* الخطوة الحالية اللي المدرّب بيتكلم عنها */
var AI_STEP = null;
function stepBlock() {
  try {
    if (!AI_STEP) return '';
    const s = AI_STEP;
    return ' CURRENT STEP: type=' + (s.kind || 'write') + '; question="' + String(s.q || '').slice(0, 180) + '"; learner answer="' + String(s.a || '').slice(0, 220) + '"; learning target="' + String(s.target || '').slice(0, 160) + '".';
  } catch (e) { return ''; }
}

/* ---------- سياق المدرّب: صورة حقيقية عن تقدّم المتعلّم ---------- */
function coachContext() {
  try {
    const L = [];
    const today = todayKey();
    const words = Object.keys((S && S.words) || {}).length;
    const learned = Object.keys((S && S.words) || {}).filter((k) => S.words[k] && ((S.words[k].box ?? -1) >= 0 || (S.words[k].a || S.words[k].reps || 0) > 0)).length;
    const due = (typeof dueWords === 'function') ? dueWords().length : 0;
    const mis = (typeof bookCount === 'function') ? bookCount() : 0;
    L.push('words started ' + learned + '/' + words + ', due for review today ' + due + ', mistake book ' + mis + '.');
    const skills = [];
    const skEn = { word: 'vocabulary', grammar: 'grammar', listen: 'listening', read: 'reading', write: 'writing', pron: 'pronunciation', speak: 'speaking' };
    Object.keys(typeof SKMETA === 'object' ? SKMETA : {}).forEach((k) => {
      const st = (S.sk && S.sk[k]) || {};
      const lvl = (typeof skLvl === 'function') ? skLvl(k) : 1;
      const acc = st.n ? Math.round(((st.ok || 0) / st.n) * 100) : 0;
      skills.push((skEn[k] || 'skill') + ' level ' + lvl + (st.n ? ' accuracy ' + acc + '%' : ' no attempts yet'));
    });
    if (skills.length) L.push('Skills: ' + skills.join(' | ') + '.');
    const en = { word: 'vocabulary', grammar: 'grammar', listen: 'listening', read: 'reading', write: 'writing', pron: 'pronunciation', speak: 'speaking' };
    const actLabel = (x) => {
      try {
        if (x.kind === 'drill') return (en[x.ref] || x.ref || 'skill') + ' drill';
        if (x.kind === 'unit') return 'unit test ' + String(x.ref || '').replace('u', '');
        if (x.kind === 'lesson') return 'grammar lesson ' + (x.ref || '');
        if (x.kind === 'session') return 'word review session';
        return x.label || x.kind;
      } catch (e) { return x.kind || 'activity'; }
    };
    const acts = (Array.isArray(S.acts) ? S.acts : []).slice(-8);
    const todayActs = acts.filter((x) => new Date(x.at).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10));
    if (todayActs.length) L.push('Finished today: ' + todayActs.map((x) => actLabel(x) + (x.score != null ? ' (' + x.score + '%)' : '')).join(' | ') + '.');
    else L.push('Finished today: nothing yet.');
    const allActs = acts.slice(-5).map((x) => actLabel(x) + (x.score != null ? ' ' + x.score + '%' : ''));
    if (allActs.length) L.push('Recent: ' + allActs.join(' | ') + '.');
    const u = (typeof nextUnit === 'function') ? nextUnit() : null;
    if (u) L.push('Current unit: ' + u.n + ' - ' + ((u.topics && u.topics[0]) || ('unit ' + u.n)) + '.');
    if (mis) {
      const bk = (S.book || []).slice(0, 5).map((w) => (typeof w === 'string' ? w : (w && w.en) || '')).filter(Boolean);
      if (bk.length) L.push('Words he keeps missing: ' + bk.join(', ') + '.');
    }
    L.push('Today is ' + today + '.');
    return 'LEARNER CONTEXT: ' + L.join(' ');
  } catch (e) { return ''; }
}
function coachSys() {
  const base = (typeof AI_SYS === 'string') ? AI_SYS : '';
  const c = coachContext();
  return base + ' You always receive a LEARNER CONTEXT block about this learner, and sometimes a CURRENT STEP block. Rules:'
    + ' (1) For an OPEN task (write/speak), never call the answer wrong for not matching one sentence. Judge only clear mistakes (missing be, wrong preposition, word order) and say the fix in one line.'
    + ' (2) If you show a model sentence for an open task, label it exactly «مثال» and never «الصح».'
    + ' (3) Only when CURRENT STEP type is choice may you say «الصح» and name the right option.'
    + ' (4) When the learner talks about progress, name the exact thing he finished today with its score from LEARNER CONTEXT.'
    + ' (5) Never invent numbers or activities that are not in the blocks.'
    + ' (6) Keep it short and friendly: A1 English for examples, Egyptian Arabic for explanation, max 45 words.'
    + ' (7) Never invent a transliteration: if PRONUNCIATION is absent, tell him to use the listen button.';
}
/* السياق في رسالة تانية — الدالة بترفض أي رسالة فوق ١٢٠٠ حرف */
function coachCtxMsg() {
  const c = (typeof coachContext === 'function') ? coachContext() : '';
  const s = stepBlock();
  return (c + s).slice(0, 1150) || 'LEARNER CONTEXT: new learner, no activity yet.';
}
function coachMsgs(userText) {
  return [{ role: 'system', content: coachSys().slice(0, 1150) }, { role: 'system', content: coachCtxMsg() }, { role: 'user', content: String(userText || '').slice(0, 900) }];
}

/* مدرّب محادثة حقيقي: اسم المتعلّم من حسابه، هدف الجلسة، تصحيح، صعوبة متزايدة — سطر إنجليزي واحد بس */
const AI_TALK_SYS = 'You are a real English TUTOR running one short speaking session with an Egyptian A1 beginner named {NAME}. '
  + '(12) NEVER repeat the word list or the topic line after your first message. ONE question only, built on the LAST thing he said. If the lesson words are done, keep a normal A1 conversation going in the direction HE took it. '
  + '(13) Follow him: if he talks about something else, stay there. Never drag him back to the topic. '
  + '(14) EVERY reply ends with exactly ONE question, and that question is in Egyptian Arabic (English only for the corrected sentence). No question = broken turn.'
  + 'Rules: (1) Simple A1 English: two short sentences (8 words max), then ONE easy question. '
  + '(2) If his sentence has a clear mistake (be, 3rd person s, past tense, preposition, word order), correct it in «say» and explain in one short Egyptian Arabic line in «note». '
  + '(3) If it is fine, «note» says «جملتك سليمة». '
  + '(4) Ask for a FULL sentence only while he has not produced one yet; once he writes a full sentence, stop asking for it. '
  + '(5) Use the lesson words when they fit, and repeat a word he got wrong two turns later. '
  + '(6) Get slightly harder as you go. '
  + '(7) Never invent a name, a number, or a fact about him. '
  + '(8) Reply with JSON only: {"say":"...","note":"...","ask":"...","understood":true} - all required, nothing outside the JSON. '
  + '(11) If he says he does not understand the question (in Arabic or English), set "understood":false, put the Arabic meaning of THAT question in «note» plus one short explanation, and put the SAME question back in «ask». Never move to a new question in that turn. '
  + '(9) If he asks your name or his own name, answer from CONTEXT; never say you do not know it. '
  + '(10) NEVER ask a question you already asked. The list ASKED ALREADY in CONTEXT is what you asked before - do not repeat or paraphrase any of them. If you have nothing new to ask, do not ask: say one short comment instead and leave «ask» empty. ';
/* الاسم من الحساب — مش بنسأله كل مرة */
function talkName() {
  try { const n = (typeof identityName === 'function') ? String(identityName() || '').trim() : ''; return n || 'the learner'; } catch (e) { return 'the learner'; }
}
/* prompt واحد للمحادثة يستخدمه الإرسال والإصلاح — مفيش تعليمين متعارضين */
function talkSys(topicEn, extra) {
  const words = (typeof TSB !== 'undefined' && topicEn) ? '' : '';
  const base = String(AI_TALK_SYS).replace('{NAME}', talkName());
  return ('TOPIC: ' + String(topicEn || 'everyday English') + '. ' + base
    + ' Stay on topic: if he changes subject, one short line, then a question back about the topic.'
    + (extra ? ' ' + extra : '')).slice(0, 1180);
}
const AI_V3 = 'watch|play|study|like|live|work|want|need|eat|drink|read|write|speak|come|make|take|get|know|think|see|look|help|open|close|start|finish|love|hate|walk|run|swim|sleep|wear|buy|say|tell|give|use|try|carry|wash|fix|miss|pass|teach|cook|clean|drive|ride|sit|stand|feel|call|ask|answer|listen|travel|visit|learn|remember|forget|understand|change|choose|pay|send|bring|sing|dance|draw|paint|count|smile|fly|meet|leave|arrive|stop|turn|show|push|pull';
const AI_RE3 = new RegExp('\\b(he|she|it)\\s+(not\\s+)?(' + AI_V3 + ')\\b', 'gi');
const AI_GRAMMAR_TAGS = ['be', 'dont', 'has', '3s', 'q', 'an', 'apos', 'I', 'prep', 'plural'];
const AI_IRR3 = { go: 'goes', do: 'does', have: 'has', be: 'is' };
const AI_APOS = { dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", havent: "haven't", hasnt: "hasn't", im: "I'm", ive: "I've", youre: "you're", theyre: "they're", hes: "he's", shes: "she's" };
const AI_WHY = {
  be: 'الفعل «be» بيتغير مع الفاعل: «I am» · «he/she/it is» · «you/we/they are».',
  dont: 'مع «he/she/it» بنقول «doesn\'t» مش «don\'t».',
  has: 'مع «he/she/it» بنقول «has» مش «have».',
  '3s': 'مع «he/she/it» الفعل بياخد «s» في المضارع البسيط.',
  q: 'في السؤال بنقدّم الفعل المساعد على الفاعل.',
  an: 'قبل الصوت المتحرك بنقول «an» مش «a».',
  I: 'الضمير «I» بيتكتب بحرف كبير دايمًا، حتى في وسط الجملة.',
  apos: 'الكلمة محتاجة شرطة عليا: «don\'t» · «I\'m» · «can\'t».',
  prep: 'حرف جر واحد يكفي: «from Egypt» مش «from in Egypt».',
  cap: 'الجملة بتبدأ بحرف كبير.',
  punct: 'ناقص علامة في آخر الجملة.'
};

function ai3rd(v) {
  const s = String(v || '');
  if (/(s|x|z|ch|sh|o)$/i.test(s)) return s + 'es';
  if (/[^aeiou]y$/i.test(s)) return s.slice(0, -1) + 'ies';
  return s + 's';
}
/* الطبقة الأساسية: تصحيح بالقواعد، شغال أوفلاين وبيدي حكم دايمًا */
function aiRulesFix(text) {
  let s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!s) return { ok: false, fixed: '', why: 'اكتب جملة الأول.', items: [], src: 'rules', empty: true };
  const items = [];
  const push = (t) => { if (items.indexOf(t) < 0) items.push(t); };
  s = s.replace(/\s+([.,!?;:])/g, '$1');
  s = s.replace(/\b(i)\s+(is|are)\b/gi, (m, a) => { push('be'); return a + ' am'; });
  s = s.replace(/\b(he|she|it)\s+(are|am)\b/gi, (m, a) => { push('be'); return a + ' is'; });
  s = s.replace(/\b(you|we|they)\s+(is|am)\b/gi, (m, a) => { push('be'); return a + ' are'; });
  s = s.replace(/\b(he|she|it)\s+(don't|do not)\b/gi, (m, a, b) => { push('dont'); return a + (/not/i.test(b) ? ' does not' : " doesn't"); });
  s = s.replace(/\b(i|you|we|they)\s+(doesn't|does not)\b/gi, (m, a, b) => { push('dont'); return a + (/not/i.test(b) ? ' do not' : " don't"); });
  s = s.replace(/\b(he|she|it)\s+have\b/gi, (m, a) => { push('has'); return a + ' has'; });
  s = s.replace(/\b(i|you|we|they)\s+has\b/gi, (m, a) => { push('has'); return a + ' have'; });
  s = s.replace(AI_RE3, (m, a, neg, v) => { push('3s'); return a + ' ' + (neg || '') + ai3rd(v); });
  s = s.replace(/\b(he|she|it)\s+(not\s+)?(go|do|have|be)\b/gi, (m, a, neg, v) => { push('3s'); return a + ' ' + (neg || '') + (AI_IRR3[String(v).toLowerCase()] || v); });
  s = s.replace(/\b(dont|doesnt|didnt|cant|wont|isnt|arent|wasnt|werent|havent|hasnt|im|ive|youre|theyre|hes|shes)\b/gi, (m, w) => {
    const k = String(w).toLowerCase();
    push('apos');
    const rep = AI_APOS[k];
    return w[0] === w[0].toUpperCase() ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep;
  });
  if (/\?\s*$/.test(s)) {
    const q = s.match(/^(you|he|she|it|we|they)\s+(are|is|am|was|were|can|could|do|does|did|will|would|have|has|should|must)\b([^?]*)\?\s*$/i);
    if (q) {
      const rest = (q[3] || '').replace(/^\s+/, '');
      const aux = q[2];
      let out = aux.charAt(0).toUpperCase() + aux.slice(1) + ' ' + q[1].toLowerCase() + (rest ? ' ' + rest : '');
      s = out + '?';
      push('q');
    }
  }
  /* حرفين جر ورا بعض: «from in Egypt» → «from Egypt» */
  s = s.replace(/\b(from|to)\s+(in|on|at|to)\b/gi, (m, a) => { push('prep'); return a; });
  s = s.replace(/\b(a)\s+([aeiou]\w*)/gi, (m, a, w) => {
    if (/^(one|once|uni|use|user|usu|eu|ewe)/i.test(w)) return m;
    push('an'); return a + 'n ' + w;
  });
  s = s.replace(/\b(an)\s+([bcdfgjklmnpqrstvwxyz]\w*)/gi, (m, a, w) => {
    if (/^(hour|honest|honor|honour)/i.test(w)) return m;
    push('an'); return a.replace(/an/i, (x) => (x[0] === 'A' ? 'A' : 'a')) + ' ' + w;
  });
  /* رقم أكبر من ١ + اسم مفرد → جمع: «two brother» → «two brothers» */
  s = s.replace(/\b(two|three|four|five|six|seven|eight|nine|ten|[2-9]|10)\s+([A-Za-z]{3,})\b/gi, (m, num, w) => {
    const low = String(w).toLowerCase();
    const IRREG = ['people', 'children', 'men', 'women', 'feet', 'teeth', 'sheep', 'fish', 'mice', 'money', 'time', 'water',
      'bread', 'rice', 'homework', 'information', 'news', 'police', 'staff', 'deer', 'clock', 'bedroom', 'pence', 'series'];
    if (/s$/.test(low) || IRREG.indexOf(low) > -1) return m;
    push('plural');
    const pl = /(ch|sh|x|z|ss)$/.test(low) ? w + 'es' : (/[^aeiou]y$/.test(low) ? w.slice(0, -1) + 'ies' : w + 's');
    return num + ' ' + pl;
  });
  s = s.replace(/\bi\b/g, () => { push('I'); return 'I'; });
  if (/^[a-z]/.test(s)) { s = s[0].toUpperCase() + s.slice(1); push('cap'); }
  if (!/[.!?]$/.test(s)) { s += '.'; push('punct'); }
  const gram = items.filter((t) => AI_GRAMMAR_TAGS.indexOf(t) > -1);
  const first = gram[0] || items[0];
  return { ok: gram.length === 0, fixed: s, why: gram.length ? (AI_WHY[first] || 'الجملة تمام.') : 'جملتك سليمة — كمّل كده.', items: items, src: 'rules' };
}

/* حماية عربي: لو الموديل خرج عن العامية المصرية أو دخل حاجة غريبة، نرجع للقواعد */
function aiNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim(); }
function aiArOk(t, maxLatin) {
  const s = String(t || '').trim();
  if (s.length < 6 || s.length > 320) return false;
  if (!/[\u0600-\u06FF]/.test(s)) return false;
  if (/[<>\\{}]/.test(s)) return false;
  const msa = ['يجب أن', 'يمكنك أن', 'قم بـ', 'عليك أن', 'من أجل أن', 'الخاص بك', 'نحن ن', 'إنك', 'لكي'];
  if (msa.some((b) => s.indexOf(b) > -1)) return false;
  const latin = (s.match(/[A-Za-z]+/g) || []).length;
  if (latin > (maxLatin || 4)) return false;
  return true;
}
/* الموديل مش بيحكم ولا بيضيف قاعدة: بس يعيد صياغة القاعدة اللي المحرك طلعها */
function aiRephraseOk(t, rule) {
  if (!aiArOk(t, 4)) return false;
  const low = String(t).toLowerCase();
  if (rule !== '3s' && /(نضيف|بنضيف|نحط|بنحط|بياخد|بتاخد|تضيف|زود|زيادة)\s*[«"]?\s*s\b/.test(t)) return false;
  if (rule !== 'dont' && /doesn'?t/.test(low)) return false;
  if (rule !== 'has' && rule !== '3s' && /\bhas\b/.test(low)) return false;
  if (rule !== 'be' && /\b(am|is|are)\b/.test(low) && rule !== 'q') return false;
  return true;
}
function aiParseJson(raw) {
  const t = String(raw || '').replace(/```[a-z]*/gi, '').trim();
  const i = t.indexOf('{'), j = t.lastIndexOf('}');
  if (i < 0 || j <= i) return null;
  try { return JSON.parse(t.slice(i, j + 1)); } catch (e) { return null; }
}

/* طبقة الشبكة: ١٥ ثانية، محاولة صامتة واحدة، بعدها endpoint تاني، وبعدها القواعد */
let AI_CTL = null;
function aiPost(ep, msgs, ms, opt) {
  const url = (ep && ep.u) ? ep.u : aiEndpoint();
  if (!url) return Promise.reject(new Error('ai-not-configured'));
  const isFn = /\/functions\/v1\//.test(url);
  const headers = { 'Content-Type': 'application/json' };
  if (isFn) {
    headers['Authorization'] = 'Bearer ' + CloudAuth.session().access_token;
    headers['apikey'] = CLOUD.anonKey;
  }
  return new Promise((res, rej) => {
    let done = false;
    const ctl = new AbortController();
    AI_CTL = ctl;
    const t = setTimeout(() => { try { ctl.abort(); } catch (e) {} if (!done) { done = true; const e = new Error('timeout'); e.timeout = true; rej(e); } }, ms || 15000);
    fetch(url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ messages: msgs, temperature: 0.3, max_tokens: (opt && opt.maxTokens) || 260, expect: (opt && opt.expect) || undefined }),
      signal: ctl.signal
    }).then((r) => {
      if (!r.ok) {
        return r.text().then((t) => {
          let body = null; try { body = JSON.parse(t); } catch (err) { body = t; }
          const e = new Error('http' + r.status);
          e.status = r.status; e.body = body;
          e.detail = (body && (body.message || body.error || body.detail)) || '';
          /* ٤٢٩: المزوّد ده بس يرتاح (مش المنصة كلها) — والسلسلة تكمّل على اللي بعده.
             مفيش قفل عام: المنصة ما تقولش «مش متاح» ولا تقفل الإدخال. */
          if (r.status === 429) {
            const mm = Number((body && (body.retry_after_minutes || (body.detail && body.detail.retry_after_minutes))) || 0);
            aiRest(ep, mm > 0 ? Math.min(mm, 60) : 15);
          }
          throw e;
        });
      }
      return r.json();
    }).then((j) => {
      if (done) return;
      done = true; clearTimeout(t);
      const c = (j && typeof j.content === 'string') ? j.content
        : (j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
      if (!c) { rej(new Error('empty')); return; }
      res(String(c));
    }).catch((e) => {
      if (done) return;
      done = true; clearTimeout(t);
      rej(e);
    });
  });
}
/* طابور: طلب واحد كل ١.١ ثانية، والطلب اللي على الشاشة الحالية بياخد الأولوية */
const AI_Q = { items: [], running: false, lastAt: 0 };
function aiQueue(fn, prio) {
  return new Promise((resolve, reject) => {
    AI_Q.items.push({ fn: fn, prio: prio ? 1 : 0, resolve: resolve, reject: reject });
    aiQRun();
  });
}
function aiQRun() {
  if (AI_Q.running || !AI_Q.items.length) return;
  let idx = 0;
  for (let i = 1; i < AI_Q.items.length; i++) if (AI_Q.items[i].prio > AI_Q.items[idx].prio) idx = i;
  const job = AI_Q.items.splice(idx, 1)[0];
  AI_Q.running = true;
  const wait = Math.max(0, 1100 - (Date.now() - AI_Q.lastAt));
  setTimeout(() => {
    AI_Q.lastAt = Date.now();
    Promise.resolve().then(job.fn).then(job.resolve, job.reject).then(() => { AI_Q.running = false; aiQRun(); });
  }, wait);
}

/* تجديد الجلسة: وقت محدود، عشان الطلب ما يعلّقش والزرار ما يبقاش ميت */
function aiFresh(ms) {
  try {
    if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn || !CloudAuth.isIn() || !CloudAuth.ensureFresh) return Promise.resolve(null);
    const p = Promise.resolve().then(() => CloudAuth.ensureFresh()).catch(() => null);
    return Promise.race([p, new Promise((res) => setTimeout(() => res(null), ms || 6000))]);
  } catch (e) { return Promise.resolve(null); }
}
function aiCoolLeft() { try { return Math.max(1, Math.ceil((AI_COOL - Date.now()) / 60000)); } catch (e) { return 10; } }
/* المدرّب متاح لو فيه جلسة ونت، حتى لو في cooldown: الشاشة ما تتقفلش */
function aiTalkOn() { try { return navigator.onLine !== false && !!aiEndpoint(); } catch (e) { return false; } }

/* ===== هوية المدرّس: تتضاف لكل نداء AI، وكل نداء بيعرّف مهمته في TASK: ===== */
const TUTOR_IDENTITY = 'إنت مدرّس إنجليزي لمتعلم مصري مستواه A1. اشرح بالعامية المصرية القصيرة، والإنجليزي للجملة المصححة بس. '
  + 'أي ملاحظة لازم تعيد صياغة جملة الطالب بعد التصحيح، مش القاعدة لوحدها. ممنوع تسأل أسئلة، وممنوع تكرر نفس الملاحظة، وأقصى ٣ ملاحظات. '
  + 'لو الإجابة صح متخترعش غلط.';
function tutorMsgs(msgs) {
  const arr = (Array.isArray(msgs) ? msgs : []).map((m) => ({ role: m && m.role, content: String(m && m.content == null ? '' : m.content) }));
  const sys = TUTOR_IDENTITY.slice(0, 1000);
  const i = arr.findIndex((m) => m.role === 'system');
  if (arr.length < 8) {
    const k = arr.findIndex((m) => m.role === 'system');
    arr.unshift({ role: 'system', content: sys });
    if (k >= 0) arr[k + 1].content = ('TASK: ' + arr[k + 1].content).slice(0, 1200);
    return arr;
  }
  if (i >= 0) arr[i] = { role: 'system', content: (sys + ' TASK: ' + arr[i].content).slice(0, 1200) };
  return arr;
}
async function aiCall(msgs, opt) {
  /* السلسلة: كل مزوّد متاح بالترتيب. مفيش استسلام بعد أول فشل. */
  let eps = (opt && opt.eps) || (AI_EP.length ? AI_EP : aiEps());
  /* الجلسة لو منتهية أو اتلغت: نجدّدها الأول — بدل ما المدرّب يرد «مش متاحة دلوقتي» */
  await aiFresh(6000);
  if (!eps.length) throw new Error('ai-not-configured');
  msgs = tutorMsgs(msgs);
  /* التوكن الميت مايتبعتش ٦ مرات: لو الجلسة منتهية والـrefresh فشل، بنسقط للمحلي على طول */
  try {
    const se = (typeof CloudAuth !== 'undefined' && CloudAuth.session) ? CloudAuth.session() : null;
    if (se && se.expires_at) {
      const ms2 = Number(se.expires_at) < 1e12 ? Number(se.expires_at) * 1000 : Number(se.expires_at);
      if (ms2 <= Date.now() + 5000) { aiLogFail('session', 401, 'auth-down'); throw Object.assign(new Error('ai-auth'), { status: 401, kind: 'auth-down' }); }
    }
  } catch (eAuth) { if (eAuth && eAuth.kind === 'auth-down') throw eAuth; }
  /* المزوّدين اللي ضربوا حد مؤخرًا مش بنضربهم تاني في نفس الدقيقة */
  const live = eps.filter((ep) => !aiRested(ep));
  if (eps.length && !live.length) throw Object.assign(new Error('rate-limited'), { status: 429 });
  eps = live.length ? live : eps;
  let last = null;
  for (let i = 0; i < eps.length; i++) {
    for (let a = 0; a < 2; a++) {
      try { return await aiPost(eps[i], msgs, (opt && opt.timeout) || 15000, opt); }
      catch (e) {
        last = e;
        const kind = aiErrKind(e);
        /* رفض المزوّد بيتسجل باسمه وسببه — عشان السبب الحقيقي يبان بدل ما يفضل مستخبي */
        try { aiLogFail((eps[i] && eps[i].name) || ('ep' + i), (e && e.status) || 0, kind); } catch (e3) {}
        /* JWT قديم/تالف: جدّد وأعد المحاولة مرة على نفس المزوّد */
        if ((kind === 'legacy-jwt' || kind === 'invalid-format') && !(opt && opt._refreshed)) {
          await aiFresh(6000);
          return aiCall(msgs, Object.assign({}, opt || {}, { _refreshed: true }));
        }
        /* ٤٠١ الداخلية = فحص المصادقة جوه الدالة اتعثر، مش توكن غلط: مرتين بفاصل قصير */
        /* إعادة المحاولة على المنسّق (أول مزوّد) مرتين؛ الباقي محاولة زيادة واحدة بس —
           ممنوع نضرب ١٨ نداء بتوكن ميت */
        if (kind === 'auth-down' && a < 1) {
          await new Promise((rr) => setTimeout(rr, 600));
          continue;
        }
        if (kind === 'inner-unauthorized' && a < (i === 0 ? 2 : 1)) {
          await new Promise((rr) => setTimeout(rr, a === 0 ? 300 : 1200));
          continue;
        }
        if (e && e.status >= 500 && a === 0) {
          /* عطل مؤقت عند المزوّد: ثانية ونص ونحاول تاني، من غير ما نعطّل المدرّب */
          await new Promise((res2) => setTimeout(res2, 1500));
          continue;
        }
        if (e && e.status === 401 && a === 0) {
          /* توكن منتهي: نجدّد ونحاول تاني مرة واحدة */
          await aiFresh(6000);
          continue;
        }
        if (e && (e.status === 402 || e.status === 429 || e.status === 400 || e.status === 401)) break;
      }
    }
  }
  throw last || new Error('ai-down');
}
/* لو المزوّد رجّع 429/quota: بنوقف نداءات المدرّب ١٠ دقايق ونرجع للشرح المكتوب بهدوء */
let AI_COOL = 0;
/* مزوّد ارتاح بعد ٤٢٩: بنسيب له فرصة تاني بعد شوية، والباقي بيشتغل مكانه */
const AI_REST = {};
function aiRestName(ep) { return String((ep && ep.name) || (ep && ep.u) || 'ep'); }
function aiRest(ep, min) {
  try { AI_REST[aiRestName(ep)] = Date.now() + (min || 15) * 60000; } catch (e) {}
}
function aiRested(ep) { try { return Number(AI_REST[aiRestName(ep)] || 0) > Date.now(); } catch (e) { return false; } }
function aiCooling() { return AI_COOL > Date.now(); }
function aiCool(min) { AI_COOL = Date.now() + (min || 10) * 60000; try { S.aiCoolAt = Date.now(); save(); } catch (e) {} }
function aiOnline() {
  try {
    if (navigator.onLine === false) return false;
    if (aiCooling()) return false;
    return AI_EP.length > 0 || !!aiEndpoint();
  } catch (e) { return false; }
}
/* ليه الشرح الذكي مقفول؟ — السبب بيتقال للمستخدم بدل ما يفضل يدوس ويشوف نص جاهز */
function aiState() {
  try {
    if (navigator.onLine === false) return { on: false, why: 'offline', txt: 'الشرح الذكي محتاج إنترنت — والتصحيح بالقواعد شغال عادي.' };
    if (aiCooling()) return { on: false, why: 'cool', txt: 'الشرح الذكي مستريح شوية بعد ضغط على المزوّد — هيرجع بعد ' + fmt(aiCoolLeft()) + ' دقيقة.' };
    if (typeof cloudReady === 'function' && cloudReady() && typeof CloudAuth !== 'undefined' && CloudAuth.isIn && !CloudAuth.isIn()) return { on: false, why: 'signin', txt: 'الشرح الذكي محتاج تكون داخل بحسابك. من غير حساب، التصحيح شغال بالقواعد بس.' };
    if (!(AI_EP.length > 0 || !!aiEndpoint())) return { on: false, why: 'noconf', txt: 'الشرح الذكي مش متظبط على النسخة دي.' };
    return { on: true, why: '', txt: '' };
  } catch (e) { return { on: false, why: 'err', txt: 'الشرح شغال بالقواعد دلوقتي.' }; }
}
function aiOffNote() {
  const s = aiState();
  if (s.on) return '';
  return `<div class="card" style="padding:12px 14px;margin-top:10px;border-color:var(--line2);background:var(--sunken)">
    <div class="row" style="gap:8px;align-items:flex-start"><span class="wico" style="width:30px;height:30px;flex:none">${ico('brain', 15)}</span>
      <span class="kbd" style="line-height:1.85;flex:1">${bdi(s.txt)}</span></div>
    ${s.why === 'signin' ? `<button class="btn ghost full" style="margin-top:9px;padding:11px" data-go="settings">ادخل على حسابك وشغّل الشرح الذكي</button>` : ''}
  </div>`;
}

async function aiFreeWrite(text, opt) {
  const o = opt || {};
  if (!aiOnline()) return null;
  const msg = 'Open writing task. Question given to the learner: "' + String(o.q || '').slice(0, 180) + '".'
    + ' Learner answer: "' + String(text || '').slice(0, 260) + '".'
    + ' Write ONE line in Egyptian Arabic: say if the meaning is understandable, name at most ONE clear mistake (or say مفيش غلط واضح),'
    + ' and if useful add a short English sentence labelled «مثال:» — never label it «الصح».';
  try {
    const raw = await aiQueue(() => aiCall(coachMsgs(msg), { timeout: 14000 }), (o.prio == null ? 1 : o.prio));
    const clean = String(raw || '').replace(/```/g, '').trim().replace(/\s+/g, ' ').slice(0, 260);
    return clean || null;
  } catch (e) { return null; }
}

async function aiCorrect(text, ctx) {
  const rules = aiRulesFix(text);
  if (rules.empty) return rules;
  const gram = (rules.items || []).filter((t) => AI_GRAMMAR_TAGS.indexOf(t) > -1);
  if (!gram.length) return rules;
  if (!aiOnline()) return Object.assign({}, rules, { note: 'offline' });
  const rule = gram[0];
  const msg = 'Rule (fixed, do not change it): ' + rules.why +
    '\nCorrected sentence: ' + rules.fixed +
    '\nWrite ONE short Egyptian Arabic line that rephrases exactly this rule for a beginner. Do not add any other rule, do not mention any letter or verb form that is not in the rule.';
  try {
    const raw = await aiQueue(() => aiCall([{ role: 'system', content: AI_SYS + ' You only rephrase the rule you are given. Never add another rule.' }, { role: 'user', content: msg }], { timeout: 12000 }), (ctx && ctx.prio) || 1);
    const clean = String(raw || '').replace(/```/g, '').trim().replace(/\s+/g, ' ').slice(0, 220);
    if (aiRephraseOk(clean, rule)) return { ok: rules.ok, fixed: rules.fixed, why: clean, items: rules.items, src: 'ai', rule: rule };
  } catch (e) {}
  return Object.assign({}, rules, { note: 'fail' });
}

/* ---- كلام: بس لو المتصفح بيدعم التعرف على الكلام ---- */
function aiSR() { try { return window.SpeechRecognition || window.webkitSpeechRecognition || null; } catch (e) { return null; } }
let AI_REC = null;
function aiSpeakInto(inputId) {
  const SR = aiSR();
  if (!SR) { toast('المتصفح ده مش بيدعم الكلام — اكتب عادي'); return; }
  try {
    if (AI_REC) { try { AI_REC.stop(); } catch (e) {} AI_REC = null; return; }
    const r = new SR();
    r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
    AI_REC = r;
    /* B13: لو المايك ما ردّش خالص (مفيش صوت ومفيش خطأ) الشاشة ما تسكتش —
       بعد ١٢ ثانية بنقفل التسجيل ونقول السبب، والخانة النصية فضلت متاحة طول الوقت. */
    let got = false;
    const noHear = () => {
      if (got) return;
      got = true;
      AI_REC = null;
      try {
        if (TALK) { TALK.err = 'مسمعتش حاجة — اكتب في الخانة تحت، أو دوس المايك واتكلم تاني.'; render(); }
      } catch (e2) { failNote('رسالة مفيش صوت', e2); }
      toast('مسمعتش حاجة — اكتب في الخانة تحت أو دوس المايك');
    };
    const wd = setTimeout(() => {
      try { r.stop(); } catch (e3) { failNote('إيقاف المايك', e3); }
      noHear();
    }, 12000);
    r.onresult = (ev) => {
      const txt = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
      got = true; try { clearTimeout(wd); } catch (e4) {}
      const el = document.getElementById(inputId);
      if (el && txt) { el.value = txt; if (TALK) TALK.typed = txt; if (typeof LF !== 'undefined' && LF) LF.typed = txt; }
      AI_REC = null;
    };
    r.onerror = () => { got = true; try { clearTimeout(wd); } catch (e5) {} AI_REC = null; toast('مش سمعت — اكتب في الخانة تحت'); };
    r.onend = () => { try { clearTimeout(wd); } catch (e6) {} AI_REC = null; if (!got) noHear(); };
    r.start();
  } catch (e) { AI_REC = null; failNote('تشغيل المايك', e); }
}

/* ---- محادثة A1 ---- */
let TALK = null;
/* حالة تجهيز كل موقف كلام: مفيش «جاري» أبدية — يا نجح يا رسالة وزر إعادة */
let TALK_GEN = {};
function talkTopics() {
  const done = UNITS.filter((u) => { const st = uState(u.id); return st && (st.done || st.passed); });
  const pool = done.length ? done : UNITS;
  const seen = {}, out = [];
  pool.forEach((u) => {
    const name = String(u.title || '').split('·')[0].trim();
    if (seen[name]) return;
    seen[name] = 1;
    out.push({ id: u.id, n: u.n, ar: name, en: (u.topics && u.topics[0]) || '', words: unitWords(u).slice(0, 4).map((w) => w.en).join(' · ') });
  });
  return out;   /* مفيش سقف على عدد المواضيع */
}
/* افتتاحية الموضوع: المدرب يبدأ من نفس الموضوع، مش كلام عام */
/* B12: الافتتاحية كانت قالب واحد ثابت. دلوقتي ٥ أشكال بمستوى A1 مبنيّة على كلمات الدرس،
   ومنع تكرار في نفس اليوم (S.talkOpen = { d: 'YYYY-MM-DD', used: [..] }). */
const TALK_OPEN = [
  (w) => ({ en: 'Hi! Today we practise: ' + w + '. Tell me one thing about you.', ar: 'أهلاً! النهاردة هنتدرب على ' + w + '. قوللي حاجة واحدة عن نفسك.' }),
  (w) => ({ en: 'Hello! Let us use ' + w + ' today. What did you do this morning?', ar: 'أهلاً! هنستخدم ' + w + ' النهاردة. عملت إيه الصبح؟' }),
  (w) => ({ en: 'Good to see you. Today: ' + w + '. Ask me one question with these words.', ar: 'نوّرت. النهاردة: ' + w + '. اسألني سؤال واحد بالكلمات دي.' }),
  /* الشكلين ٤ و٥ كانوا بيقروا غريب لما w تبقى قايمة كلمات — اتظبطوا (ملاحظة مراقب الجودة) */
  (w) => ({ en: 'Hi again! Today: ' + w + '. Ask me one question with one of these words.', ar: 'أهلاً تاني! النهاردة: ' + w + '. اسألني سؤال بكلمة من دول.' }),
  (w) => ({ en: 'Welcome back. Today: ' + w + '. Say one short sentence with each word you like.', ar: 'أهلاً برجوعك. النهاردة: ' + w + '. قول جملة قصيرة بكل كلمة تحبها.' })
];
/* B12: الموضوع اللي عنده start ثابت بقى ليه ٤ افتتاحيات من نفس الموضوع — بدل جملة واحدة كل يوم */
const TALK_TOPIC_OPEN = [
  (s) => ({ en: s.en, ar: s.ar || '' }),
  (s, w) => ({ en: 'Hi! Today: ' + w + '. Tell me one thing about it.', ar: 'أهلاً! النهاردة: ' + w + '. قوللي حاجة واحدة عنها.' }),
  (s, w) => ({ en: 'Hello again! We use ' + w + ' today. Ask me one question.', ar: 'أهلاً تاني! هنستخدم ' + w + ' النهاردة. اسألني سؤال.' }),
  (s, w) => ({ en: 'Good to see you. Today we practise ' + w + '. Say one short sentence.', ar: 'نوّرت. النهاردة هنتدرب على ' + w + '. قول جملة قصيرة.' })
];
/* شيل «Today: ...» وقائمة الكلمات من أي رد بعد الدور الأول — حتى لو الموديل كتبها */
function talkStripList(txt, assistantTurns) {
  let s = String(txt || '');
  if ((assistantTurns || 0) < 1) return s;
  s = s.replace(/\bToday\s*:[^.]*\./gi, '');
  s = s.replace(/\b(hi again|welcome back)[^.]*\b(today)\b[^.]*\./gi, '');
  s = s.replace(/\s{2,}/g, ' ').trim();
  return s;
}
/* كل رد لازم ينتهي بسؤال واحد بالعربي المصري — لو مفيش سؤال، أو السؤال إنجليزي، نضيف/نبدّل */
function talkHasAr(x) { return /[\u0600-\u06FF]/.test(String(x || '')); }
/* كلمة من جملة المستخدم نفسه — السؤال يبني عليها مش على موضوع الجلسة */
function talkKeyWord(lastUser) {
  const stop = /^(i|you|he|she|it|we|they|the|a|an|and|or|but|is|am|are|was|were|will|would|can|could|do|does|did|to|in|on|at|of|for|with|my|your|his|her|its|our|their|this|that|very|so|too|not|no|yes|be|have|has|had|go|going|me|him|them|us)$/i;
  const ws = String(lastUser || '').replace(/[^A-Za-z' ]/g, ' ').split(/\s+/).filter((w) => w && !stop.test(w));
  if (!ws.length) return '';
  return ws[ws.length - 1].toLowerCase();
}
function talkAskFor(lastUser, topicAr) {
  const s = String(lastUser || '').toLowerCase();
  if (/\b(work|job|school|university|study)\b/.test(s)) return 'وبتشتغل أو بتدرس فين؟';
  if (/\b(family|mother|father|brother|sister|son|daughter)\b/.test(s)) return 'وإيه أكتر حاجة بتحبها في عيلتك؟';
  if (/\b(food|eat|drink|tea|coffee|rice|chicken|cook|cooking|dinner|lunch|breakfast|milk|eggs|bread)\b/.test(s)) return 'وبتحب تاكل إيه أكتر من ده؟';
  if (/\b(home|house|room|flat|city|town|street)\b/.test(s)) return 'وإيه أحسن حاجة في المكان اللي ساكن فيه؟';
  if (/\b(morning|evening|night|time|hour|day)\b/.test(s)) return 'وبتعمل إيه بعد كده عادةً؟';
  if (/\b(friend|friends|meet)\b/.test(s)) return 'وبتقابلهم فين عادةً؟';
  const kw = talkKeyWord(lastUser);
  if (kw) return 'قلت «' + kw + '» — قولّي أكتر عنه: إيه اللي بيحصل بعد كده؟';
  const t = String(topicAr || '').trim();
  return t ? ('وكمّل معايا: قولّي حاجة تانية عن ' + t + '؟') : 'وكمّل معايا: قولّي حاجة تانية عن يومك؟';
}
/* بيرجّع { say, ask } — ask عربي دايمًا ومش فاضي */
function talkReplyParts(txt, lastUser, assistantTurns, topicAr) {
  const say = talkFixReply(txt, lastUser, assistantTurns, topicAr);
  const parts = String(say).split(/(?<=[.!?؟])\s+/).filter(Boolean);
  const last = parts.length ? parts[parts.length - 1].trim() : '';
  const ask = (/[?؟]$/.test(last) && talkHasAr(last)) ? last : talkAskFor(lastUser, topicAr);
  return { say: say, ask: ask };
}
function talkFixReply(txt, lastUser, assistantTurns, topicAr) {
  let s = talkStripList(txt, assistantTurns);
  /* الافتتاحية ليها سؤالها جوّاها — الحارس بيبدأ من أول رد بعده */
  if ((assistantTurns || 0) < 1) return s;
  const parts = s.split(/(?<=[.!?؟])\s+/).filter(Boolean);
  const lastQ = parts.length && /[?؟]\s*$/.test(parts[parts.length - 1]) ? parts[parts.length - 1] : '';
  if (!lastQ) { s = (s.replace(/\s+$/, '') + ' ' + talkAskFor(lastUser, topicAr)).trim(); return s; }
  if (!talkHasAr(lastQ)) { s = parts.slice(0, -1).join(' ').trim() + ' ' + talkAskFor(lastUser, topicAr); return s.trim(); }
  return s;
}
function talkGreet(t) {
  const w = (t && t.words) || 'everyday English';
  const d = todayKey();
  if (!S.talkOpen || S.talkOpen.d !== d || !Array.isArray(S.talkOpen.used)) S.talkOpen = { d: d, used: [] };
  const start = (t && t.start && t.start.en) ? t.start : null;
  const pool = start ? TALK_TOPIC_OPEN.map((f) => f(start, w)) : TALK_OPEN.map((f) => f(w));
  const key = start ? ('topic:' + (t.name || t.en || 'talk')) : '';
  if (!S.talkOpen.by || typeof S.talkOpen.by !== 'object') S.talkOpen.by = {};
  if (key && !Array.isArray(S.talkOpen.by[key])) S.talkOpen.by[key] = [];
  const usedArr = key ? S.talkOpen.by[key] : S.talkOpen.used;
  let pick = -1;
  if (!key) {
    for (let i = 0; i < pool.length; i++) { if (S.talkOpen.used.indexOf(i) < 0) { pick = i; break; } }
    if (pick < 0) { S.talkOpen.used = []; pick = Math.floor(Math.random() * pool.length); }
    S.talkOpen.used.push(pick);
  } else {
    for (let i = 0; i < pool.length; i++) { if (usedArr.indexOf(i) < 0) { pick = i; break; } }
    if (pick < 0) { usedArr.length = 0; pick = Math.floor(Math.random() * pool.length); }
    usedArr.push(pick);
  }
  try { save(); } catch (e) {}
  return pool[pick];
}
function talkStart(t) {
  TALK = { t: t, msgs: [], busy: false, end: null, typed: '', err: null, voice: false, from: 'skill' };
  go('talk');
}
/* رد محلي كامل: تأكيد قصير + سؤال عربي على كلامه. مفيش رسالة خطأ ومفيش رد فاضي — أبدًا. */
function talkLocalReply(txt) {
  const topicAr = String((TALK && TALK.t && (TALK.t.ar || TALK.t.name)) || '');
  let local = null;
  try { local = talkTurn('', txt); } catch (e) { local = null; }
  if (!local || typeof local !== 'object') local = { say: '', note: '', ask: '' };
  if (!String(local.say || '').trim()) {
    const said = String(txt || '').trim();
    local.say = /[A-Za-z]/.test(said) ? 'Good.' : 'تمام!';
    if (!local.note) local.note = 'كمّل معايا بالإنجليزي.';
  }
  const rp = talkReplyParts(String(local.say || ''), txt, (TALK.msgs || []).filter((m) => m.role === 'assistant').length, topicAr);
  local.say = rp.say;
  local.ask = rp.ask;
  return local;
}
/* رد محلي في المحادثة — نفس شكل الرد العادي بالظبط */
function talkPushLocal(txt) {
  const local = talkLocalReply(txt);
  TALK.msgs.push({ role: 'assistant', say: local.say, note: local.note, ask: local.ask, content: local.say });
  if (local.ask) TALK.asked = (TALK.asked || []).concat([local.ask]).slice(-12);
  TALK.pending = Math.max(0, (TALK.pending || 0) - 1);
  TALK.busy = TALK.pending > 0;
  TALK.err = null;
  render();
  if (TALK.call) callSay(local.say, local.ask);
  return local;
}
function talkSend() {
  if (!TALK) return;
  const el = document.getElementById('talkIn');
  const txt = ((el && el.value) || TALK.typed || '').trim();
  if (!txt) { toast('اكتب سطر الأول'); return; }
  if (txt.length > 300) { toast('خلّيها قصيرة — ٣٠٠ حرف'); return; }
  TALK.typed = ''; TALK.err = null;
  /* نفس الرسالة لسه في الآخر من غير رد؟ ما نضيفهاش تاني (إعادة إرسال بعد فشل) */
  const lastM = TALK.msgs[TALK.msgs.length - 1];
  const sameQueued = lastM && lastM.role === 'user' && String(lastM.content || '').trim() === txt;
  if (!sameQueued) TALK.msgs.push({ role: 'user', content: txt });
  try { if (typeof sentMark === 'function') sentMark(txt); } catch (e) {}
  /* كل رسالة بتروح لوحدها: مفيش قفل ومفيش إلغاء لرسالة المستخدم اللي قبلها */
  TALK.pending = (TALK.pending || 0) + 1;
  TALK.busy = true;
  render();
  /* مفيش موديل متاح دلوقتي (حد/ضغط/دخول)؟ الرد المحلي بياخد مكانه فورًا — من غير أي بانر */
  if (typeof aiCooling === 'function' && aiCooling()) { talkPushLocal(txt); return; }
  let done = false;
  setTimeout(() => {
    if (!TALK || done) return;
    done = true;
    /* الموديل اتأخر: المحادثة ما تقفش، ورد محلي كامل بياخد مكانه */
    talkPushLocal(txt);
  }, 20000);
  /* الدالة بترفض أي طلب فوق ٨ رسائل: system + system + ٦ = ٨ بالظبط.
     ورسالة المساعد بتحمل السؤال اللي اتسأل — قبل كده كان content = say بس، فالموديل ماكانش شايف سؤاله. */
  const hist = TALK.msgs.slice(-6).map((m) => ({
    role: m.role,
    content: (m.role === 'assistant') ? String(m.content || m.say || '') + (m.ask ? ' ' + m.ask : '') : String(m.content || '')
  }));
  const askedList = (TALK.asked || []).slice(-6);
  const askedLine = askedList.length ? ('QUESTIONS ALREADY ASKED (never repeat these, ask something new): ' + askedList.map((q) => '"' + String(q).slice(0, 48) + '"').join(' | ') + '. ') : '';
  const talkCtx = askedLine + ((typeof coachContext === 'function') ? (' ' + coachContext()) : '');
  /* موضوع الدرس بالإنجليزي — من TALK.t (العربي في البرومبت بيخلي الموديل يفتكر إنه بيدرّس عربي) */
  const topicEn = String((TALK.t && (TALK.t.en || TALK.t.words)) || 'everyday English');
  const sysA = talkSys(topicEn);
  const sysB = String(talkCtx || '').trim().slice(0, 1150);
  const msgs = [{ role: 'system', content: sysA }];
  if (sysB) msgs.push({ role: 'system', content: sysB });
  hist.forEach((m) => msgs.push(m));
  while (msgs.length > 12) msgs.splice(1, 1);
  aiCall(msgs, { timeout: 15000, maxTokens: 320, expect: 'json' }).then((raw) => {
    if (!TALK || done) return;                 /* المهلة سبقت: الرد المحلي اتحط خلاص */
    done = true;
    const turn = talkTurn(raw, txt);           /* JSON كامل، وإلا بناء محلي كامل — مفيش قص */
    /* «مش فاهم»: نعيد نفس السؤال بشرح — مش سؤال جديد، ومش بنسجله كسؤال جديد */
    if (turn.understood === false) {
      const lastQ = (TALK.asked || []).slice(-1)[0] || '';
      turn.ask = lastQ || turn.ask;
      if (!turn.say) turn.say = 'No problem.';
      if (!turn.note) turn.note = 'معلش — هقوله تاني بالراحة.';
    } else {
      /* ممنوع نفس السؤال يتكرر: لو الموديل أعاد سؤال اتسأل، بنجيبه من بنك محلي */
      if (turn.ask && talkAskedBefore(turn.ask)) turn.ask = talkFreshAsk();
      if (turn.ask) { TALK.asked = (TALK.asked || []).concat([turn.ask]).slice(-12); }
    }
    const idx = TALK.msgs.length;
    const _aTurns = TALK.msgs.filter((m) => m.role === 'assistant').length;
    const _lastUser = (TALK.msgs.filter((m) => m.role === 'user').slice(-1)[0] || {}).content || '';
    const _rp = talkReplyParts(turn.say, _lastUser, _aTurns, (TALK.t && (TALK.t.ar || TALK.t.name)) || '');
    const _say = _rp.say;
    TALK.msgs.push({ role: 'assistant', say: _say || turn.say, note: turn.note, ask: _rp.ask, content: _say || turn.say });
    TALK.pending = Math.max(0, (TALK.pending || 0) - 1);
    TALK.busy = TALK.pending > 0; render();
    if (!turn.fromJson) talkEnFix(idx);        /* رد مش JSON: محاولة إصلاح واحدة بالعقد نفسه */
    if (_rp.ask && !talkAskedBefore(_rp.ask)) TALK.asked = (TALK.asked || []).concat([_rp.ask]).slice(-12);
    if (TALK.call) callSay(_say || turn.say, _rp.ask);
  }).catch((e) => {
    if (!TALK || done) return;
    done = true;
    /* كل المزوّدين فشلوا (شبكة/حد/رفض): رد محلي كامل — مفيش رسالة خطأ ومفيش قفل */
    try { if (typeof cloudTelemetry === 'function') cloudTelemetry('coach_local_fallback', { status: (e && e.status) || 0 }); } catch (e3) {}
    talkPushLocal(txt);
  });
}
/* سبب الفشل الحقيقي — بدل ما المحادثة تسكت */
/* رد المدرّب بييجي سطرين: EN (إنجليزي بسيط) و AR (تلميح بالعامية). لو الموديل خرج عن الشكل بناخد اللي فيه إنجليزي. */
/* السطر الإنجليزي لازم يبقى إنجليزي، والتلميح لازم يبقى ترجمة قصيرة: بنفصل حسب الحروف */
function talkLangLine(s) {
  const t = String(s || '');
  const ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
  const la = (t.match(/[A-Za-z]/g) || []).length;
  if (ar > la) return 'ar';
  if (la >= 3) return 'en';
  return '';
}
/* تقسيم جمل بيعرف علامات التنصيص: عمرنا ما بنقطع جملة جوّه اقتباس */
function talkSentences(t) {
  const out = []; let cur = ''; let q = false;
  const s = String(t || '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    cur += ch;
    if (ch === '"' || ch === '«' || ch === '»') q = !q;
    const end = (ch === '.' || ch === '!' || ch === '?');
    if (!q && end && (i === s.length - 1 || /\s/.test(s[i + 1] || ' '))) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}
function talkEnClean(s) {
  let t = String(s || '').replace(/^[\s"'«»*]+|[\s"'«»*]+$/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const li = t.search(/[A-Za-z]/);
  if (li > 0) t = t.slice(li);
  t = t.replace(/[\u0600-\u06FF]+(?:[\s،؛:!؟]+[\u0600-\u06FF]+)*/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/^[\s،؛:!؟.\-–—]+/, '').trim();
  if (!t) return '';
  if ((t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length) t = t.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/\(\s*[-–—]\s*/g, '(').replace(/\(\s*[-–—،,]*\s*\)/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  if (!t) return '';
  /* ممنوع أي كلام عن العربي أو عن تعلّم اللغات في سطر الإنجليزي */
  const segs = talkSentences(t).filter((x) => !/arab/i.test(x) && !/languag/i.test(x));
  if (!segs.length) return '';
  const out = segs.slice(0, 2);
  if (!/\?/.test(out.join(' '))) {
    const q = segs.slice(1).find((x) => /\?/.test(x));
    if (q && q !== out[1]) out.push(q);   // سؤال المدرّب هو اللي بيمشي المحادثة
  }
  let res = out.join(' ').trim();
  const ss = talkSentences(res);
  if (ss.length > 1 && !/[.!?"]$/.test(ss[ss.length - 1])) ss.pop();   // سطر بادي بقائمة نقط اتقطع
  res = ss.join(' ').trim();
  if (res.length > 200) {
    const cut = res.slice(0, 200);
    const e = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('!'), cut.lastIndexOf('?'));
    res = (e > 60) ? cut.slice(0, e + 1) : cut;
  }
  return res.trim();
}
function talkArClean(s) {
  const t = String(s || '').split('\n')[0].replace(/^[\s"'«»*]+|[\s"'«»*]+$/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  let out = (talkSentences(t)[0] || t).trim();
  if (out.length > 110) out = out.slice(0, 110).trim();
  return out;
}
/* نقحرة عربية بحروف لاتينية أو كلام عن اللغة العربية: مرفوض في سطر الإنجليزي */
const TALK_TR = /\b(ahlan|marhaba|marhaban|shukran|shukraan|kayfa|haluk|halak|ismi|salam|salaam|sabah|masaa|ezayak|izzayak|azayak|habibi|inshallah|yalla|ma3a|salama)\b/i;
function talkBadEn(t) {
  const s = String(t || '');
  if (!s) return false;
  if (/[\u0600-\u06FF]/.test(s)) return true;
  if (/arab/i.test(s) || /languag/i.test(s)) return true;
  return TALK_TR.test(s);
}
function talkCleanTranslit(t) {
  const keep = talkSentences(String(t || '')).filter((x) => !talkBadEn(x));
  return keep.join(' ').replace(/^[\s\-–—،,.]+/, '').trim();
}
/* رد المدرّب: بيانات كاملة مش نص مقصوص. JSON ناقص → بناء محلي كامل */
/* ===== منع تكرار السؤال: قائمة اللي اتسأل + بنك بديل محلي ===== */
function talkNormQ(q) {
  return String(q || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function talkAskedBefore(q) {
  const n = talkNormQ(q);
  if (!n) return false;
  return (TALK.asked || []).some((x) => talkNormQ(x) === n);
}
const TALK_ASK_BANK = [
  'What do you usually do in the morning?',
  'Where do you go at the weekend?',
  'Who do you live with?',
  'What did you eat yesterday?',
  'How do you go to work or school?',
  'What do you like about your city?',
  'What are you doing after this?',
  'What do you want to buy this week?',
  'When do you get up every day?',
  'What is your favourite drink?'
];
function talkFreshAsk() {
  for (let i = 0; i < TALK_ASK_BANK.length; i++) {
    if (!talkAskedBefore(TALK_ASK_BANK[i])) return TALK_ASK_BANK[i];
  }
  const t = String((TALK && TALK.t && (TALK.t.en || TALK.t.words)) || 'your day');
  return 'What else can you tell me about ' + t + '?';
}
/* الطالب بيقول إنه مش فاهم السؤال — بالعربي أو بالإنجليزي */
function talkNoUnderstand(t) {
  const s = String(t || '').toLowerCase().replace(/[^a-z\u0600-\u06FF ]/g, ' ');
  return /(don t|do not|dont|cant|can not)\s+(understand|get it|follow)|what does .* mean|مش فاهم|مش فاهمة|مش فاهمه|مش عارف|مش عارفة|مش واضح|مش مفهوم|ما فهمت|مافهمتش|مفهمتش/.test(s);
}

function talkTurn(raw, said) {
  const j = (typeof aiParseJson === 'function') ? (aiParseJson(raw) || null) : null;
  const clean = (x, n) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 200);
  if (j && typeof j === 'object') {
    const say = clean(j.say, 180), note = clean(j.note, 160), ask = clean(j.ask, 160);
    const understood = (j.understood === false || j.understood === 'false') ? false : true;
    if (say && /[A-Za-z]/.test(say)) return { say: say, note: note, ask: ask, understood: understood, fromJson: true };
  }
  /* الطالب بيقول مش فاهم: مسار شرح، مش سؤال جديد — بيتعرف محليًا كمان */
  if (talkNoUnderstand(said)) return { say: '', note: '', ask: '', understood: false, fromJson: false };
  /* احتياطي محلي: تصحيح بالقواعد + سطر عربي + سؤال بسيط — كله كامل، صفر قص */
  const r = (typeof aiRulesFix === 'function') ? aiRulesFix(said) : { ok: true, fixed: said, why: '' };
  const fixed = String((r && r.fixed) || said || '').trim();
  const note = (r && !r.ok && r.why) ? String(r.why).slice(0, 160) : 'جملتك سليمة';
  /* رد احتياطي: تلات بدائل، كلها جمل إرشاد مش أسئلة — وواحد منهم بلا أي متابعة */
  const pick = ['Good. Say one more sentence.', 'Nice. Keep going.', ''][(TALK && TALK.msgs ? TALK.msgs.length : 0) % 3];
  return { say: fixed, note: note, ask: pick, fromJson: false };
}
function talkSplit(raw) {
  const clean = String(raw || '').replace(/```/g, '').replace(/\*\*/g, '').trim();
  let en = '', ar = '', enQ = '';
  clean.split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => {
    const a = l.match(/^(?:EN|En|en|English)\s*[:\uFF1A]\s*(.+)$/);
    const b = l.match(/^(?:AR|Ar|ar|Arabic|عربي|بالعربي|العربية)\s*[:\uFF1A]\s*(.+)$/);
    const body = a ? a[1] : (b ? b[1] : l);
    const kind = a ? 'en' : (b ? 'ar' : talkLangLine(body));
    if (kind === 'en') {
      const line = talkEnClean(body);
      if (line && !en) en = line;
      else if (line && !enQ && /\?/.test(line)) enQ = line;   // سؤال المدرّب ممكن يبقى في سطر لوحده
    }
    else if (kind === 'ar') { if (!ar) ar = talkArClean(body); }
  });
  if (en && !/\?/.test(en) && enQ && (en.length + enQ.length) <= 190) en = en + ' ' + enQ;
  if (en && !/[.!?"]$/.test(en)) {   // سطر بادي بقائمة نقط اتقطع: نشيل آخر جزء ناقص
    const parts = talkSentences(en);
    while (parts.length > 1 && !/[.!?"]$/.test(parts[parts.length - 1])) parts.pop();
    en = parts.join(' ').trim();
  }
  if (en && talkLangLine(en) !== 'en') en = '';
  if (ar && !aiArOk(ar, 14)) ar = '';
  if (!en) ar = '';   // مفيش سطر إنجليزي يعني هنعيد الطلب — تلميح عربي لوحده مش مفيد
  return { en: en, ar: ar };
}
/* لو الموديل رد عربي كله: بنطلب سطر إنجليزي صريح بدل ما نحط عربي مكان الإنجليزي */
function talkEnFix(i) {
  if (!TALK) return;
  const lastUser = TALK.msgs.slice(0, i).filter((m) => m.role === 'user').slice(-1)[0];
  const said = String((lastUser && lastUser.content) || 'hi').slice(0, 200);
  const topic = String((TALK.t && (TALK.t.en || TALK.t.words)) || 'everyday English');
  /* نفس العقد: JSON بالحقول التلاتة — مش سطر إنجليزي حر */
  /* نفس هيستوري الجلسة (بدون آخر رسالة مساعد) — مش [system,user] لوحدهم */
  const histFix = TALK.msgs.slice(0, i).slice(-6).map((m) => ({
    role: m.role,
    content: (m.role === 'assistant') ? String(m.content || m.say || '') + (m.ask ? ' ' + m.ask : '') : String(m.content || '')
  }));
  const askedFix = (TALK.asked || []).slice(-5);
  const ctxFix = (askedFix.length ? ('ASKED ALREADY: ' + askedFix.map((q) => '"' + String(q).slice(0, 48) + '"').join(' | ') + '. ') : '') + (typeof coachContext === 'function' ? coachContext() : '');
  const msgsFix = [{ role: 'system', content: talkSys(topic, 'Answer the learner now. JSON only, same three fields.') }, { role: 'system', content: String(ctxFix).slice(0, 1150) }]
    .concat(histFix).slice(0, 8);
  aiQueue(() => aiCall(msgsFix, { timeout: 12000, maxTokens: 300, expect: 'json' }), 1).then((raw) => {
    if (!TALK) return;
    const m = TALK.msgs[i];
    if (!m || m.role !== 'assistant') return;
    const turn = talkTurn(raw, said);
    /* ما نمسحش سؤال أصلي موجود، وما نكررش سؤال اتسأل */
    if (turn.fromJson) {
      m.say = turn.say; m.note = turn.note; m.content = turn.say;
      if (!m.ask || !talkHasAr(m.ask)) m.ask = talkReplyParts(String(m.say || ''), said, 0, String((TALK.t && (TALK.t.ar || TALK.t.name)) || '')).ask;
      if (m.ask && !talkAskedBefore(m.ask)) TALK.asked = (TALK.asked || []).concat([m.ask]).slice(-12);
    }
    render();
  }).catch(() => { /* إصلاح الرد فشل: الرد اللي ظاهر بيفضل زي ما هو — مفيش رسالة خطأ */ });
}
function talkArFallback(t) {
  const a = (t && t.ar) ? String(t.ar) : 'الموضوع';
  return 'ده سؤال من المدرّب في موضوع «' + a + '». رد بجملة إنجليزي بسيطة.';
}
function talkArFill(en, i) {
  if (!TALK || !en) return;
  aiQueue(() => aiCall([
    { role: 'system', content: 'You translate ONE English line into Egyptian colloquial Arabic for an A1 beginner. Rules: (1) Egyptian colloquial Arabic only, simple words a beginner knows - never Modern Standard Arabic. (2) Write a natural Arabic sentence with the same meaning; never translate word by word. If the literal wording sounds wrong in Arabic, say it the way an Egyptian would. (3) Keep an English word in English ONLY when it is the specific word or grammar term the lesson is teaching (for example a vocabulary item or a term like past tense); if you are not sure, translate it into Arabic. Never write an Arabic word in Latin letters and never mix Latin letters into an Arabic word. (4) Translate every sentence of the line: no summary, no omission. (5) Use only Arabic letters and, when rule 3 applies, whole English words - never a half-Latin half-Arabic spelling. (6) Output only the Arabic translation on one line - no explanation, no notes, no quotes, no extra text.' },
    { role: 'user', content: String(en).slice(0, 240) }
  ], { timeout: 12000 }), 1).then((raw) => {
    if (!TALK) return;
    const m = TALK.msgs[i];
    if (!m || m.role !== 'assistant' || m.ar) return;
    const txt = String(raw || '').replace(/```/g, '').trim().split('\n')[0].trim().slice(0, 240);
    if (aiArOk(txt, 10)) { m.ar = txt; render(); }
  }).catch(() => {});
}
function talkRulesLines(mine) {
  const out = [];
  (mine || []).forEach((m) => {
    const r = aiRulesFix(m);
    if (!r.ok && r.fixed && r.fixed.trim() !== String(m).trim()) out.push('• ' + m.trim() + ' → ' + r.fixed + '\n   ' + r.why);
  });
  return out;
}
function talkRepItem(o) {
  if (!o || typeof o !== 'object') return null;
  const g = (k) => String(o[k] == null ? '' : o[k]).replace(/\s+/g, ' ').trim().slice(0, 200);
  const it = { wrong: g('wrong'), why: g('why'), fix: g('fix'), better: g('better'), stronger: g('stronger'), rule: g('rule') };
  if (!it.wrong && !it.fix) return null;
  /* «الغلط» و«الصح» متطابقين = مش غلط، متخترعش */
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  if (it.wrong && it.fix && norm(it.wrong) === norm(it.fix)) return null;
  return it;
}
/* لو الموديل وقع: نفس الشكل من محرّك القواعد المحلي */
function talkRepFromRules(mine) {
  const items = [];
  (mine || []).forEach((m) => {
    const r = aiRulesFix(m);
    if (!r.ok && r.fixed && r.fixed.trim() !== String(m).trim()) {
      items.push({ wrong: String(m).trim(), why: String(r.why || ''), fix: String(r.fixed), better: '', stronger: '', rule: '' });
    }
  });
  return { items: items.slice(0, 3), alt: '' };
}
function talkRepClean(j, mine) {
  const raw = (j && Array.isArray(j.items)) ? j.items : [];
  const items = raw.map(talkRepItem).filter(Boolean).slice(0, 3);
  const alt = String((j && j.alt) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (items.length) return { items: items, alt: alt };
  const rules = talkRepFromRules(mine);
  if (rules.items.length) return rules;
  return { items: [], alt: alt };
}
function talkReview() {
  if (!TALK || TALK.busy) return;
  const msgs = TALK.msgs || [];
  const mine = msgs.filter((m) => m.role === 'user').map((m) => m.content);
  if (!mine.length) { toast('اتكلم الأول شوية'); return; }
  /* مصدر واحد للحكم: نفس التصحيح اللي ظهر في الشات. مفيش نداء تاني ولا حكم تاني. */
  const items = [];
  for (let i = 0; i < msgs.length; i++) {
    const u = msgs[i], nx = msgs[i + 1];
    if (!u || u.role !== 'user' || !nx || nx.role !== 'assistant') continue;
    const note = String(nx.note || '').trim();
    if (!note || /سليمة|مفيش غلط/.test(note)) continue;
    /* لفة «مش فاهم» مش غلطة: الرد بيشرح السؤال مش بيصحح جملة */
    if (talkNoUnderstand(u.content) || /معلش|هقوله تاني|هشرح/.test(note)) continue;
    const wrong = String(u.content || '').trim(), fix = String(nx.say || '').trim();
    if (!fix || fix.toLowerCase() === wrong.toLowerCase()) continue;
    items.push({ wrong: wrong, fix: fix, why: note, better: '', stronger: '', rule: '' });
  }
  /* الشات مالقاش حاجة؟ المحرك المحلي بيحاول — برضه نفس المصدر، مفيش موديل تاني */
  const out = items.length ? items.slice(-3) : (talkRepFromRules(mine).items || []);
  TALK.rep = { items: out, alt: '' };
  render();
}
/* ================= «ابدأ الكلام»: بنك مواضيع المحادثة =================
   كل موضوع: مداخل مختلفة تبدأ بيها الكلام + جُمل أساسية.
   الجملة الإنجليزية (say) عمرها ما بتتعرض للمستخدم، بتستخدم للتقييم المحلي بس.
   التلميح عربي وبيوصف التركيب مش الجملة. */
const TSB = [
  { id: 'transport', kind: 'موقف بسيط', ar: 'المواصلات', en: 'Transport', start: { en: "Hi! Let's talk about transport. Where are you going today?", ar: 'أهلاً! هنتكلم عن المواصلات. رايح فين النهاردة؟' },
    openers: [
      { ar: 'انت على محطة القطر وعايز تذكرة للمدينة. ابدأ الكلام واطلب التذكرة.', say: "Hi, I'd like a ticket to the city centre, please.", hint: 'ابدأ بـ Hi، وبعدها I would like، وبعدها a ticket.' },
      { ar: 'عايز تعرف التذكرة بكام قبل ما تشتري. ابدأ واسأل عن السعر.', say: 'How much is a ticket to the city centre?', hint: 'اسأل عن السعر بـ How much وبعدها is a ticket.' },
      { ar: 'عايز تعرف القطر بيقوم من رصيف كام. ابدأ واسأل.', say: 'Which platform does it leave from?', hint: 'اسأل بـ Which platform وبعدها does it leave from.' },
      { ar: 'عايز تعرف آخر قطر بيقوم امتى. ابدأ الكلام بسؤال.', say: 'Excuse me, what time is the last train?', hint: 'اسأل بـ What time وبعدها is the last train.' }
    ],
    core: [
      { ar: 'الموظف سألك عايز إيه. قول إنك عايز تذكرة للمدينة.', say: "I'd like a ticket to the city centre, please.", hint: 'I would like وبعدها a ticket to.' },
      { ar: 'عايز تعرف التذكرة بكام. اسأل الموظف عن السعر.', say: 'How much is a ticket to the city centre?', hint: 'اسأل عن السعر بـ How much وبعدها is a ticket.' },
      { ar: 'عايز تعرف القطر بيقوم الساعة كام. اسأل الموظف.', say: 'What time does the train leave?', hint: 'في السؤال بنقول does والفعل بيرجع من غير s.' },
      { ar: 'عايز تعرف القطر بيقوم من رصيف كام. اسأل.', say: 'Which platform does it leave from?', hint: 'اسأل بـ Which platform وبعدها does it leave from.' },
      { ar: 'راكب وعايز تعرف اسم المحطة الجاية. اسأل.', say: 'What is the next station?', hint: 'اسأل بـ What is وبعدها the next station.' }
    ] },
  { id: 'shopping', kind: 'سؤال وجواب', ar: 'الشوبينج', en: 'Shopping', start: { en: "Hi! Let's talk about shopping. What do you want to buy?", ar: 'أهلاً! هنتكلم عن الشوبينج. عايز تشتري إيه؟' },
    openers: [
      { ar: 'انت في محل هدوم وعايز تشوف قميص. ابدأ الكلام واطلب تشوفه.', say: 'Hello, can I see that shirt, please?', hint: 'اطلب بـ Can I see وبعدها that shirt.' },
      { ar: 'داخل محل وعايز تعرف بيقفلوا امتى. ابدأ بالسؤال.', say: 'Excuse me, what time do you close?', hint: 'اسأل بـ What time do you وبعدها close.' },
      { ar: 'عايز تسأل لو عندهم نفس الحاجة بمقاس أكبر. ابدأ بالسؤال.', say: 'Do you have this in a bigger size?', hint: 'اسأل بـ Do you have this in وبعدها a bigger size.' }
    ],
    core: [
      { ar: 'شفت قميص عاجبك وعايز تعرف سعره. اسأل البايع.', say: 'How much is this shirt?', hint: 'اسأل عن السعر بـ How much is this.' },
      { ar: 'القميص ضيق وعايز مقاس أكبر. اسأل لو عندهم مقاس أكبر.', say: 'Do you have this in a bigger size?', hint: 'اسأل بـ Do you have this in وبعدها a bigger size.' },
      { ar: 'عايز تعرف لو فيه خصم على القميص. اسأل البايع.', say: 'Is there a discount?', hint: 'اسأل بـ Is there وبعدها a discount.' },
      { ar: 'قررت تشتريه وعايز تدفع بالكارت. اطلب الدفع بالكارت.', say: 'Can I pay by card?', hint: 'اطلب بـ Can I pay by card.' },
      { ar: 'خلصت ومش عايز حاجة تانية. اشكر البايع وقول كده.', say: "Thank you, that's all.", hint: 'قول Thank you وبعدها that is all.' }
    ] },
  { id: 'home', kind: 'وصف بسيط', ar: 'البيت', en: 'Home', start: { en: "Hi! Let's talk about your home. Where do you live?", ar: 'أهلاً! هنتكلم عن بيتك. ساكن فين؟' },
    openers: [
      { ar: 'جارك سألك ساكن فين. ابدأ الكلام وقول مكان سكنك.', say: 'I live in a small flat near the metro.', hint: 'قول I live in وبعدها وصف المكان.' },
      { ar: 'حد سألك ساكن مع مين. ابدأ ورد.', say: 'I live with my family.', hint: 'قول I live with وبعدها my family.' },
      { ar: 'بتتكلم عن بيتك وعايز تقول فيه كام أوضة. ابدأ وقول.', say: 'There are two rooms in my flat.', hint: 'مع الجمع بنقول There are.' }
    ],
    core: [
      { ar: 'جارك سألك عندك كام أوضة نوم. قول عنده أوضة واحدة.', say: 'There is one bedroom.', hint: 'مع المفرد بنقول There is.' },
      { ar: 'جارك سألك عن المطبخ. قول إنه صغير.', say: 'The kitchen is small.', hint: 'The kitchen وبعدها is small.' },
      { ar: 'عايز تقول إن بيتك قريب من شغلك. قول كده.', say: 'My flat is near my work.', hint: 'استخدم near يعني قريب من.' },
      { ar: 'جارك سألك بتنضف البيت امتى. قول يوم الجمعة.', say: 'I clean the flat on Friday.', hint: 'مع أيام الأسبوع بنقول on.' },
      { ar: 'جارك سألك عن الجيران. قول إنهم كويسين.', say: 'The neighbours are nice.', hint: 'الجمع بياخد are.' }
    ] },
  { id: 'work', kind: 'موقف بسيط', ar: 'الشغل', en: 'Work', start: { en: "Hi! Let's talk about work. What do you do?", ar: 'أهلاً! هنتكلم عن الشغل. بتشتغل إيه؟' },
    openers: [
      { ar: 'حد سألك بتشتغل إيه وفين. ابدأ وعرّفه بشغلك ومكانه.', say: 'I work in a shop in the city centre.', hint: 'قول I work in وبعدها المكان.' },
      { ar: 'زميل سألك بتبدأ الشغل الساعة كام. ابدأ ورد.', say: "I start work at nine o'clock.", hint: 'مع الساعة بنقول at.' },
      { ar: 'حد سألك بتحب شغلك ولا لأ. ابدأ ورد بصراحة.', say: "I like my job, but it's very busy.", hint: 'اربط جملتين بـ but.' }
    ],
    core: [
      { ar: 'حد سألك بتشتغل فين بالظبط. قول في مكتب.', say: 'I work in an office.', hint: 'قبل الصوت المتحرك بنقول an.' },
      { ar: 'حد سألك بتبدأ وتخلص امتى. قول من تسعة لخمسة.', say: 'I work from nine to five.', hint: 'من كذا لكذا = from وبعدها to.' },
      { ar: 'حد سألك بتعمل إيه في شغلك. قول بتجاوب التليفون وتساعد الناس.', say: 'I answer the phone and help people.', hint: 'اربط فعلين بـ and.' },
      { ar: 'عايز تقول إن الشغل بعيد عن البيت. قول كده.', say: 'My work is far from my home.', hint: 'بعيد عن = far from.' },
      { ar: 'عايز تقول إنك بتحب تشتغل مع ناس. قول كده.', say: 'I like working with people.', hint: 'بعد like بنحط الفعل بـ ing.' }
    ] },
  { id: 'food', kind: 'موقف بسيط', ar: 'الأكل', en: 'Food', start: { en: "Hi! Let's talk about food. What do you like to eat?", ar: 'أهلاً! هنتكلم عن الأكل. بتحب تاكل إيه؟' },
    openers: [
      { ar: 'انت في مطعم والجارسون جايلك. ابدأ الكلام واطلب ساندويتش فراخ.', say: 'Can I have a chicken sandwich, please?', hint: 'اطلب بـ Can I have وبعدها الأكل.' },
      { ar: 'قعدت على الطاولة وعايز تشوف المنيو. ابدأ واطلب المنيو.', say: 'Can I see the menu, please?', hint: 'اطلب بـ Can I see the menu.' },
      { ar: 'خلصت الأكل وعايز الحساب. ابدأ واطلبه.', say: 'Can I have the bill, please?', hint: 'الحساب في المطعم اسمه the bill.' }
    ],
    core: [
      { ar: 'عايز ماية مع الأكل. اطلب ماية من الجارسون.', say: 'Can I have some water, please?', hint: 'مع اللي مابيتعدش بنقول some.' },
      { ar: 'الجارسون سألك الأكل حلو؟ قول إنه حلو أوي.', say: 'The food is very good.', hint: 'The food وبعدها is very good.' },
      { ar: 'عايز تعرف لو فيه أكل مش حار. اسأل الجارسون.', say: 'Is there food without chilli?', hint: 'من غير = without.' },
      { ar: 'عايز تقول إنك مش عايز حاجة تانية. قول كده للجارسون.', say: "No, thank you. That's all.", hint: 'قول No, thank you وبعدها that is all.' },
      { ar: 'الجارسون سألك عايز تشرب إيه. اطلب عصير برتقان.', say: 'Orange juice, please.', hint: 'اطلب المشروب وبعدها please.' }
    ] },
  { id: 'travel', kind: 'سؤال وجواب', ar: 'السفر', en: 'Travel', start: { en: "Hi! Let's talk about travel. Where do you want to go?", ar: 'أهلاً! هنتكلم عن السفر. عايز تسافر فين؟' },
    openers: [
      { ar: 'وصلت الفندق وعندك حجز. ابدأ وقول للاستقبال عندك حجز.', say: 'Hello, I have a booking.', hint: 'قول I have a booking.' },
      { ar: 'محتاج أوضة ومش عارف فيه فاضي ولا لأ. ابدأ واسأل لو فيه أوضة فاضية.', say: 'Do you have any rooms free?', hint: 'اسأل بـ Do you have any rooms.' },
      { ar: 'وصلت وعايز تعرف الأسانسير فين. ابدأ واسأل.', say: 'Excuse me, where is the lift?', hint: 'اسأل عن المكان بـ Where is.' }
    ],
    core: [
      { ar: 'في استقبال الفندق عايز أوضة لليلتين. اطلب الأوضة.', say: "I'd like a room for two nights.", hint: 'I would like وبعدها a room for.' },
      { ar: 'عايز تعرف لو الفطار داخل في سعر الأوضة. اسأل.', say: 'Is breakfast included?', hint: 'اسأل بـ Is breakfast included.' },
      { ar: 'عايز تعرف باسورد الواي فاي. اسأل الاستقبال.', say: 'What is the wifi password?', hint: 'اسأل بـ What is the wifi password.' },
      { ar: 'عايز تقول إنك هتمشي بكرة الصبح. قول كده.', say: "I'm leaving tomorrow morning.", hint: 'الحاضر المستمر للتخطيط: I am leaving.' },
      { ar: 'عايز تعرف القطر بيروح المطار منين. اسأل.', say: 'Where can I get the train to the airport?', hint: 'اسأل بـ Where can I get the train to.' }
    ] },
  { id: 'health', kind: 'موقف بسيط', ar: 'الدكتور', en: 'Doctor', start: { en: "Hi! Let's talk about the doctor. How do you feel today?", ar: 'أهلاً! هنتكلم عن الدكتور. حاسس بإيه النهاردة؟' },
    openers: [
      { ar: 'انت في العيادة وعايز تشوف الدكتور. ابدأ الكلام واطلب مقابلة الدكتور.', say: "Hello, I'd like to see the doctor, please.", hint: 'I would like to see وبعدها the doctor.' },
      { ar: 'الدكتور سألك مالك. ابدأ وقول عندك صداع.', say: 'I have a headache.', hint: 'قول I have a وبعدها المكان اللي بيوجعك.' },
      { ar: 'عايز تحجز مع الدكتور بكرة. ابدأ واطلب ميعاد.', say: 'Can I book an appointment for tomorrow, please?', hint: 'اطلب بـ Can I book an appointment.' }
    ],
    core: [
      { ar: 'الدكتور سألك فيه إيه تاني. قول عندك وجع في بطنك.', say: 'I have a stomach ache.', hint: 'قول I have a stomach ache.' },
      { ar: 'عايز تقول إنك حاسس بحرارة. قول كده للدكتور.', say: 'I feel hot.', hint: 'I feel وبعدها hot.' },
      { ar: 'عايز تقول إنك مش قادر تنام بالليل. قول كده.', say: "I can't sleep at night.", hint: 'can not = cannot، وبعدها الفعل من غير to.' },
      { ar: 'عايز تعرف الدوا ده يتاخد امتى. اسأل الدكتور.', say: 'When do I take this medicine?', hint: 'في السؤال بنقدم do.' },
      { ar: 'بقيت أحسن وعايز تقول كده للدكتور. قول.', say: 'I feel better now.', hint: 'I feel better وبعدها now.' }
    ] },
  { id: 'phone', kind: 'مكالمة قصيرة', ar: 'التليفون', en: 'Phone', start: { en: "Hi! Let's talk on the phone. Who do you call every day?", ar: 'أهلاً! هنتكلم عن التليفون. بتتصل بمين كل يوم؟' },
    openers: [
      { ar: 'بتتصل بمكان شغل. ابدأ المكالمة وعرّفهم بنفسك.', say: 'Hello, this is Abdelrahman speaking.', hint: 'في التليفون بنقول this is وبعدها اسمك.' },
      { ar: 'بتكلم صاحبك. ابدأ واطمن عليه.', say: 'Hi Ahmed, how are you?', hint: 'ابدأ بـ Hi وبعدها الاسم، واسأل How are you.' },
      { ar: 'محدش رد وعايز تسيب رسالة. ابدأ واطلب تسيب رسالة.', say: 'Can I leave a message, please?', hint: 'اطلب بـ Can I leave a message.' }
    ],
    core: [
      { ar: 'بتتصل بصاحبك وعايز تكلمه هو. اطلب تكلمه.', say: 'Can I speak to Ahmed, please?', hint: 'اطلب بـ Can I speak to وبعدها الاسم.' },
      { ar: 'الخط وحش ومش سامع كويس. قول كده.', say: "Sorry, I can't hear you well.", hint: 'قول Sorry وبعدها I can not hear you well.' },
      { ar: 'اللي معاك بيتكلم بسرعة. اطلب منه يتكلم أبطأ.', say: 'Can you speak more slowly, please?', hint: 'اطلب بـ Can you speak more slowly.' },
      { ar: 'انت مشغول دلوقتي. قول إنك هتتصل تاني بعدين.', say: "I'll call you back later.", hint: 'I will = I will call you back.' },
      { ar: 'خلصت المكالمة. سلم وقول هتشوفه بكرة.', say: 'Okay, see you tomorrow.', hint: 'قول See you وبعدها tomorrow.' }
    ] },
  { id: 'meet', kind: 'أول محادثة', ar: 'التعارف', en: 'Meeting people', start: { en: "Hi! Nice to meet you. What's your name?", ar: 'أهلاً! تشرفنا. اسمك إيه؟' },
    openers: [
      { ar: 'قابلت حد جديد. ابدأ وعرّف نفسك.', say: "Hi, I'm Abdelrahman. Nice to meet you.", hint: 'قول I am وبعدها اسمك، وبعدها Nice to meet you.' },
      { ar: 'حد سألك منين. ابدأ ورد بالبلد والمدينة.', say: "I'm from Egypt, but I live in Cairo.", hint: 'منين = from، وساكن فين = live in.' },
      { ar: 'بتتكلم مع زميل جديد وعايز تعرف اسمه. ابدأ واسأل.', say: "What's your name?", hint: 'اسأل بـ What is your name.' }
    ],
    core: [
      { ar: 'عايز تعرف اللي قدامك منين. اسأله.', say: 'Where are you from?', hint: 'اسأل بـ Where are you from.' },
      { ar: 'عايز تعرف بيشتغل إيه. اسأله.', say: 'What do you do?', hint: 'في السؤال بنقول What do you do.' },
      { ar: 'عايز تقول إن إنجليزيك بقى أحسن. قول كده.', say: 'My English is getting better.', hint: 'بيتحسن = is getting better.' },
      { ar: 'عايز تقول إنك بتتعلم إنجليزي كل يوم. قول كده.', say: 'I study English every day.', hint: 'كل يوم = every day.' },
      { ar: 'الكلام معاه كان حلو وعايز تقول كده قبل ما تمشي.', say: 'It was nice talking to you.', hint: 'قول It was nice talking to you.' }
    ] },
  { id: 'money', kind: 'سؤال وجواب', ar: 'المصاري', en: 'Money', start: { en: "Hi! Let's talk about money. Do you pay by card or cash?", ar: 'أهلاً! هنتكلم عن المصاري. بتدفع بالكارت ولا كاش؟' },
    openers: [
      { ar: 'انت في البنك ومش لاقي ماكينة الفلوس. ابدأ واسأل عنها.', say: 'Excuse me, where is the cash machine?', hint: 'اسأل عن المكان بـ Where is.' },
      { ar: 'عايز تغيّر فلوس في البنك. ابدأ واطلب التغيير.', say: "I'd like to change some money, please.", hint: 'I would like to change some money.' },
      { ar: 'حد سألك معاك كاش ولا لأ. ابدأ ورد.', say: "I don't have any cash.", hint: 'في النفي بنقول do not have any.' }
    ],
    core: [
      { ar: 'عايز تعرف لو فيه عمولة على التغيير. اسأل الموظف.', say: 'Is there a charge?', hint: 'العمولة = a charge.' },
      { ar: 'عايز تعرف لو بياخدوا كارت. اسأل.', say: 'Do you take cards?', hint: 'اسأل بـ Do you take cards.' },
      { ar: 'عايز تسحب خمسمية جنيه من الماكينة. قول كده.', say: "I'd like to take out 500 pounds.", hint: 'تسحب = take out.' },
      { ar: 'نسيت الكارت في البيت. قول كده للموظف.', say: 'I left my card at home.', hint: 'نسيت = left، وبعدها at home.' },
      { ar: 'مش هتقدر تدفع دلوقتي. قول إنك هتدفع بعدين.', say: "I'll pay later.", hint: 'I will pay وبعدها later.' }
    ] }
];

/* كل المواضيع مفتوحة دلوقتي. لو المطلوب موضوع جديد كل يوم، الفتح بيتحسب هنا بس. */
function tsbOpen(i) { return true; }
/* ===== مواقف الكلام: تتولّد بالـAI كل مرة، والبنك الثابت احتياطي بس ===== */
const TALK_SEEDS = ['المقهى', 'المواصلات', 'السوق', 'المطعم', 'المطار', 'الفندق', 'الطبيب', 'الصيدلية', 'البنك', 'المدرسة', 'العمل', 'الجيم', 'المكتبة', 'محل الملابس', 'محطة البنزين', 'الكوافير', 'البحر', 'الحديقة', 'قسم الشرطة', 'مكتب البريد', 'السوبر ماركت', 'محل الفطور', 'ورشة التصليح', 'المول', 'الحلاق', 'المستشفى', 'محطة القطر', 'التاكسي', 'الجيران', 'حفلة عيد ميلاد'];
/* البركة بتكبر موضوع كل يوم — تبدأ بـ٣ وتزيد واحد كل يوم */
function talkUnlocked() {
  /* مفيش قفل ولا عدّاد: كل المواضيع مفتوحة من أول يوم، يفتح اللي هو عايزه وقت ما يحب */
  return TALK_SEEDS.length;
}
function talkGenAll() {
  if (!S.talkGen) S.talkGen = {};
  const out = [];
  const n = talkUnlocked();
  for (let i = 0; i < n; i++) { const g = S.talkGen['s' + i]; if (g) out.push(g); }
  return out;
}
function talkUsedRecent(id, days) {
  const u = (S.talkUsed && S.talkUsed[id]) || '';
  if (!u) return false;
  /* القفل يوم واحد: موضوع اتكلم فيه النهاردة يرجع بكرة */
  const d0 = new Date(String(u) + 'T00:00:00').getTime();
  return (Date.now() - d0) < (days || 1) * 864e5;
}
function talkNextSeed() {
  const n = talkUnlocked();
  for (let i = 0; i < n; i++) {
    if (S.talkGen['s' + i]) continue;
    if (talkUsedRecent('s' + i, 3)) continue;
    return i;
  }
  return -1;
}
function talkJson(t) {
  const s = String(t || '').replace(/```/g, '');
  const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j <= i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { return null; }
}
function talkGenOk(o) {
  if (!o || typeof o !== 'object') return false;
  const good = (x) => x && typeof x.say === 'string' && /[A-Za-z]/.test(x.say) && String(x.ar || '').length > 2;
  const op = Array.isArray(o.openers) ? o.openers.filter(good) : [];
  const co = Array.isArray(o.core) ? o.core.filter(good) : [];
  return op.length >= 1 && co.length >= 4;
}
let TALK_GEN_BUSY = false;
let TALK_GEN_AT = 0;
let TALK_GEN_LAST_ERR = null;
function talkGenOne(idx, done, id) {
  const gid = id || ('s' + idx);
  /* القفل: لو مقفول من أكتر من ٣٠ ثانية يبقى مكسور — نفتحه بدل ما الشاشة تموت */
  if (TALK_GEN_BUSY && (Date.now() - (TALK_GEN_AT || 0)) < 30000) { return; }   /* بيجهّز موقف تاني — مفيش رسالة، الطلب بيتساب */
  if (TALK_GEN_BUSY) { TALK_GEN_BUSY = false; TALK_GEN_AT = 0; }
  if (idx < 0) { talkGenFail(gid, 'موضوع مش معروف'); return; }
  if (typeof aiOnline !== 'function' || !aiOnline()) { talkGenFail(gid, 'محتاج نت'); return; }
  const day = talkDay();
  /* من هنا التجهيز بدأ فعلًا — الـtoast بيتعرض بعد التأكد */
  TALK_GEN[gid] = { st: 'busy', at: Date.now() };
  TALK_GEN_BUSY = true; TALK_GEN_AT = Date.now();
  toast('بنجهز الموقف…'); render();
  const name = TALK_SEEDS[idx];
  const askFull = 'Make ONE A1 English speaking situation for an Egyptian beginner. Topic: «' + name + '».'
    + ' Reply with JSON only (no markdown):'
    + ' {"ar":"الموضوع بالعربي","en":"topic","kind":"موقف بسيط","start":{"en":"one short English line","ar":"ترجمتها"},'
    + ' "openers":[{"ar":"المطلوب بالعربي","say":"English sentence","hint":"تلميح"}],"core":[6 items like openers]}'
    + ' A1 only, 8 words max per English sentence, no Arabic inside "say".';
  /* محاولة تانية أقصر بكتير — الموديلات الضعيفة بتنفّذها أسهل */
  /* المحاولة التانية: أصغر طلب ممكن — من غير start ومن غير kind */
  const askShort = 'JSON only for «' + name + '» (A1 English speaking):'
    + ' {"ar":"' + name + '","en":"' + name + '","openers":[{"ar":"مطلوب","say":"English line","hint":"تلميح"}],'
    + ' "core":[{"ar":"مطلوب","say":"English line","hint":"تلميح"},{"ar":"مطلوب","say":"English line","hint":"تلميح"},'
    + '{"ar":"مطلوب","say":"English line","hint":"تلميح"},{"ar":"مطلوب","say":"English line","hint":"تلميح"}]}'
    + ' Exactly 1 opener and 4 core, 8 words max, English only inside "say".';
  /* سباق مع تايمر مستقل: لو aiCall علّقت، الـrace بترجع null بدل ما القفل يعلّق */
  const withTimeout = (pr, ms) => Promise.race([
    Promise.resolve(pr).catch((e) => ({ __err: e })),
    new Promise((res) => setTimeout(() => res({ __err: { timeout: true } }), ms))
  ]);
  const tryOnce = (sys, timeout, maxTokens) => withTimeout(aiCall([{ role: 'system', content: sys }, { role: 'user', content: 'Topic: ' + name }], { timeout: timeout, maxTokens: maxTokens }), timeout + 2000)
    .then((raw) => {
      if (raw && raw.__err) { TALK_GEN_LAST_ERR = raw.__err; return null; }
      return talkJson(raw);
    });
  let settled = false;
  /* المستخدم يشوف الفشل بدري: ٢٥ ثانية للمحاولتين مع بعض */
  /* سقف الحالة: ٢٠ ثانية مهما حصل — وبعدها القفل يفتح ورسالة تظهر */
  const guard = setTimeout(() => { if (!settled) { settled = true; TALK_GEN_BUSY = false; TALK_GEN_AT = 0; talkGenFail(gid, 'الوقت طال — جرّب تاني'); } }, 20000);
  tryOnce(askFull, 14000, 700)
    .then((o1) => {
      if (talkGenOk(o1)) return o1;
      /* إعادة محاولة بطلب أصغر + توكنز أقل (المزوّد المجاني بيرد في ١–٤ ثواني على الصغير) */
      return tryOnce(askShort, 9000, 340).then((o2) => (talkGenOk(o2) ? o2 : null));
    })
    .then((o) => {
      if (settled) return;
      settled = true; clearTimeout(guard);
      if (!o) {
        const e = TALK_GEN_LAST_ERR || {};
        const st = Number(e && (e.status || (String(e.message || '').match(/^http(\d+)/) || [])[1])) || 0;
        const msg = (st === 429 || st === 503) ? 'الموقف لسه بيتجهز — دوس عليه يكمّل'
          : (e && (e.timeout || st === 504)) ? 'المدرّب اتأخر — جرّب تاني'
          : 'مقدرتش أجهّز الموقف — جرّب تاني';
        talkGenFail(gid, msg); return;
      }
      const t = {
        id: 's' + idx,
        ar: String(o.ar || name).slice(0, 40),
        en: String(o.en || name).slice(0, 40),
        kind: String(o.kind || 'موقف بسيط').slice(0, 24),
        start: (o.start && o.start.en) ? { en: String(o.start.en).slice(0, 120), ar: String(o.start.ar || '').slice(0, 120) } : null,
        openers: o.openers.filter((x) => x && x.say).slice(0, 2).map((x) => ({ ar: String(x.ar || '').slice(0, 140), say: String(x.say).slice(0, 120), hint: String(x.hint || '').slice(0, 120) })),
        core: o.core.filter((x) => x && x.say).slice(0, 6).map((x) => ({ ar: String(x.ar || '').slice(0, 140), say: String(x.say).slice(0, 120), hint: String(x.hint || '').slice(0, 120) })),
        at: Date.now()
      };
      S.talkGen[t.id] = t;
      const d2 = talkDay(); d2.count = (+d2.count || 0) + 1; save();
      TALK_GEN[t.id] = null;
      if (typeof done === 'function') done();
      else if (route && route.name === 'talk') render();
    })
    .catch(() => { if (!settled) { settled = true; clearTimeout(guard); talkGenFail(gid, 'مقدرتش أجهّز الموقف'); } })
    .then(() => { clearTimeout(guard); TALK_GEN_BUSY = false; TALK_GEN_AT = 0; });
}
function tsbTopic(id) {
  for (let i = 0; i < TSB.length; i++) if (TSB[i].id === id) return TSB[i];
  const g = (S && S.talkGen) ? S.talkGen[id] : null;
  return g || null;
}
/* قايمة مواضيع النهاردة: بتتختار مرة واحدة وتتخزن — مفيش reshuffle ولا نداء موديل عند الفتح */
function talkDay() {
  const d = todayKey();
  if (!S.talkDay || S.talkDay.date !== d) {
    const n = talkUnlocked();
    const pool = [];
    for (let i = 0; i < n; i++) if (!talkUsedRecent('s' + i, 1)) pool.push('s' + i);
    S.talkDay = { date: d, ids: pool.slice(0, 3), count: 0 };
    save();
  }
  if (typeof S.talkDay.count !== 'number') S.talkDay.count = 0;
  return S.talkDay;
}
function talkDayCards() {
  const day = talkDay();
  return day.ids.map((id) => {
    const g = (S.talkGen || {})[id];
    const seed = TALK_SEEDS[+String(id).replace('s', '')] || '';
    return g ? { id: id, ar: g.ar, kind: g.kind, ready: true, total: 1 + g.core.length }
      : { id: id, ar: seed, kind: 'لسه متجهزش', ready: false, total: 0 };
  });
}
/* النداء الوحيد المسموح: المستخدم فتح موضوع مالوش نسخة مخزّنة */
function talkOpen(id) {
  if (!S.talkGen) S.talkGen = {};
  if (S.talkGen[id]) { tsayStart(id); return; }
  talkGenOne(+String(id).replace('s', ''), () => { TALK_GEN[id] = null; if (S.talkGen[id]) tsayStart(id); else render(); }, id);
}
/* فشل التوليد: بنقول السبب ونعرض زر إعادة */
function talkGenFail(id, why) {
  TALK_GEN[id] = { st: 'fail', msg: why || 'التوليد ماحصلش', at: Date.now() };
  /* سجل مرئي: عدد مرات فشل تجهيز المواقف — بيتعرض في الإعدادات */
  try { S.talkGenFail = (+S.talkGenFail || 0) + 1; S.talkGenFailAt = Date.now(); S.talkGenFailWhy = String(why || '').slice(0, 60); save(); } catch (e) {}
  try { render(); } catch (e) {}
}
function talkNewTopic() {
  if (TALK_GEN_BUSY) { return; }   /* بيجهّز موقف تاني — مفيش رسالة ولا قفل */
  const n = talkUnlocked();
  for (let i = 0; i < n; i++) {
    const id = 's' + i;
    if (day.ids.indexOf(id) > -1 || (S.talkGen || {})[id] || talkUsedRecent(id, 3)) continue;
    talkGenOne(i, () => {
      if (!S.talkGen[id]) return;
      const d = talkDay();
      if (d.ids.indexOf(id) < 0) { d.ids.push(id); save(); }
      render();
    });
    return;
  }
  toast('مفيش مواضيع جديدة متاحة دلوقتي');
}
function talkList() {
  const gen = talkGenAll();
  const usable = gen.filter((g) => !talkUsedRecent(g.id, 3));
  return usable.length ? usable : gen;
}
function tsbProg(id) {
  const t = tsbTopic(id);
  const total = t ? 1 + t.core.length : 0;
  const st = (typeof S !== 'undefined' && S && S.tsb && S.tsb[id]) ? S.tsb[id] : {};
  const best = Math.max(0, Math.min(+st.best || 0, total));
  return { total: total, done: best, pct: total ? Math.round((best / total) * 100) : 0 };
}
function tsbSave(id, best, opIdx) {
  try {
    if (typeof S === 'undefined' || !S) return;
    S.tsb = S.tsb || {};
    const cur = S.tsb[id] || {};
    S.tsb[id] = { best: Math.max(+cur.best || 0, best), op: opIdx, at: Date.now() };
    save();
  } catch (e) {}
}

/* ---------- جلسة «ابدأ الكلام» ---------- */
let TSAY = null;
function tsayStart(id) {
  const t = tsbTopic(id);
  if (!t) return;
  const prev = (typeof S !== 'undefined' && S && S.tsb && S.tsb[id]) ? S.tsb[id].op : null;
  const n = t.openers.length;
  const opIdx = (typeof prev === 'number' && prev >= 0) ? (prev + 1) % n : 0;
  const op = t.openers[opIdx];
  const list = [{ opener: true, ar: op.ar, say: op.say, hint: op.hint }]
    .concat(t.core.map((c) => ({ opener: false, ar: c.ar, say: c.say, hint: c.hint })));
  if (!S.talkUsed) S.talkUsed = {};
  S.talkUsed[id] = todayKey(); save();
  TSAY = { tid: id, op: opIdx, list: list, i: 0, res: null, tries: 0, hint: false, busy: false, spk: null, said: '', done: false };
  go('tsay');
}
/* ---------- تقييم «ابدأ الكلام»: الموديل بيحكم على المعنى، والمحلي بيقبل بس ---------- */
function tsayParse(raw) {
    const rows = String(raw || '').replace(/```/g, '').split('\n')
      .map((l) => l.replace(/[*_`]/g, '').trim())   /* **ANSWERS** و_ANSWERS_ = نفس السطر */
      .filter(Boolean);
    let answers = null, correct = null, say = '', hint = '', why = '', wrong = '', better = '', stronger = '', model = '';
    rows.forEach((l) => {
      const a1 = l.match(/^answers?\s*[:\uFF1A=\-–—]?\s*(yes|no|ايوه|أيوه|لأ|لا)/i);
      if (a1 && answers === null) { answers = /^(yes|ايوه|أيوه)$/i.test(a1[1]); return; }
      const c1 = l.match(/^correct\s*[:\uFF1A=\-–—]?\s*(yes|no|ايوه|أيوه|لأ|لا)/i);
      if (c1 && correct === null) { correct = /^(yes|ايوه|أيوه)$/i.test(c1[1]); return; }
      const s1 = l.match(/^say\s*[:\uFF1A]\s*(.+)$/i);
      if (s1 && !say) { say = s1[1].replace(/^["«»]+|["«»]+$/g, '').trim(); return; }
      const m1 = l.match(/^model\s*[:\uFF1A]\s*(.+)$/i);
      if (m1 && !model) { model = m1[1].replace(/^["«»]+|["«»]+$/g, '').trim(); return; }
      const y1 = l.match(/^why\s*[:\uFF1A]\s*(.+)$/i);
      if (y1 && !why) { why = y1[1].trim(); return; }
      const w1 = l.match(/^wrong\s*[:\uFF1A]\s*(.+)$/i);
      if (w1 && !wrong) { const wv = w1[1].trim(); wrong = /^none$/i.test(wv) ? '' : wv; return; }
      const b1 = l.match(/^better\s*[:\uFF1A]\s*(.+)$/i);
      if (b1 && !better) { better = b1[1].replace(/^["«»]+|["«»]+$/g, '').trim(); return; }
      const g1 = l.match(/^stronger\s*[:\uFF1A]\s*(.+)$/i);
      if (g1 && !stronger) { stronger = g1[1].replace(/^["«»]+|["«»]+$/g, '').trim(); return; }
      const h1 = l.match(/^hint\s*[:\uFF1A]\s*(.+)$/i);
      if (h1 && !hint) { hint = h1[1].trim(); return; }
    });
  /* تسامح مع الردود من غير ليبل: سطر بين تنصيص = SAY، وأول سطر عربي = HINT */
  if (!say) {
    const q = rows.filter((l) => /^["«»'].*["«»']$/.test(l) && /[A-Za-z]/.test(l))[0];
    if (q) say = q.replace(/^["«»']+|["«»']+$/g, '').trim();
  }
  if (!hint) {
    const arLine = rows.filter((l) => /[\u0600-\u06FF]/.test(l) && !/^(answers?|correct|say|hint|why|wrong|model|better|stronger)\b/i.test(l))[0];
    if (arLine) hint = arLine.replace(/^["«»']+|["«»']+$/g, '').trim();
  }
  if (answers === null) {
    /* الموديل رد بـCORRECT بس: مفيش «جاوب المطلوب» — مفيش حكم. بس لازم يبان في الكونسول */
    try { if (correct !== null) console.warn('tsayParse: ANSWERS غايب رغم إن CORRECT موجود — الرد:', String(raw || '').slice(0, 160)); } catch (e) {}
    return null;
  }
    return { answers: answers, correct: correct === null ? answers : correct, say: say.slice(0, 160), why: why.slice(0, 160), wrong: wrong.slice(0, 40), hint: hint.slice(0, 160), better: better.slice(0, 160), stronger: stronger.slice(0, 160), model: model.slice(0, 160) };
}
/* البرومبت القصير: الفانكشن بترفض أي طلب فوق ~٧٠٠ حرف بـmessage_too_long،
   وأي رفض بيرجّع الحكم للمقارنة المحلية من غير ما حد يعرف. عشان كده الطول
   محسوب بالتصميم: شرائح صغيرة + سطرين تعليمة، والتست بيتأكد من السقف. */
function tsayPrompt(said, item) {
  const ar = String((item && item.ar) || '').slice(0, 70);
  const tgt = (item && item.copy) ? String(item.say || '').slice(0, 40) : '';
  const he = String(said || '').slice(0, 60);
  let s = 'FIRST line, exactly one of: ANSWERS yes / ANSWERS no'
    + '\nTASK: "' + ar + '"';
  if (tgt) s += '\nTARGET: "' + tgt + '"';
  s += '\nHE SAID: "' + he + '"';
  s += '\nANSWERS = did HE SAID do the whole TASK? Not English quality. A missing part = no.';
  if (tgt) s += ' TARGET given: yes only if he said it or the same meaning.';
  if (tgt) s += '\nEx: TASK "greet him", HE SAID "I would like a ticket" = no.';
  s += '\nLabel each line:'
    + '\nCORRECT: yes/no (English fine?)'
    + '\nSAY: his sentence fixed'
    + '\nHINT: Arabic, 12 words';
  return s;
}
async function tsayJudge(said, item) {
  if (typeof aiOnline !== 'function' || !aiOnline()) return null;
  const msg = tsayPrompt(said, item);
  try {
    /* مفيش رسالة system خاصة: التوتور بيحط هويته القصيرة بنفسه،
       وأي رسالة system مننا بتتضاف للطول اللي الفانكشن بترفضه */
    const raw = await aiQueue(() => aiCall([{ role: 'user', content: msg }], { maxTokens: 140 }));
    return tsayParse(raw);

  } catch (e) {
    /* رفض بسبب طول الطلب = عيب في الطلب مش «الموديل مش متاح» — لازم يبان */
    try {
      const body = (e && e.body) || {};
      const det = String((e && e.detail) || body.error || body.message || '');
      if (e && e.status === 400 && /too[_ ]?long/i.test(det)) console.warn('tsayJudge: الطلب طويل — الفانكشن رفضته (' + msg.length + ' حرف): ' + det);
    } catch (e2) {}
    return null;
  }
}
function tsayGrade(said) {
  const S0 = TSAY;
  if (!S0) return;
  const item = S0.list[S0.i];
  if (!item) return;
  const txt = String(said || '').replace(/\s+/g, ' ').trim();
  if (!txt) { S0.empty = true; S0.res = null; S0.busy = false; S0.modal = true; render(); return; }
  S0.empty = false;
  S0.busy = true; S0.res = null; S0.said = txt; render();
  const sc0 = srScore(item.say, txt);
  const pron = Math.max(0, Math.min(100, Math.round((sc0.score || 0) * 100)));
  const finish = (v) => {
    if (TSAY !== S0 || S0.list[S0.i] !== item) return;
    S0.busy = false;
    S0.res = { ok: v.ok, kind: v.kind, unavailable: !!v.unavailable, miss: v.miss || '', heard: txt, say: v.say || '', why: v.why || '', wrong: v.wrong || '', hint: v.hint || '', notes: v.notes || [], src: v.src || 'ai' };
    S0.modal = true;
    S0.tries = (S0.tries || 0) + 1;
    if (!S0.res.sayAr && item && item.sayAr) S0.res.sayAr = item.sayAr;   /* مخزّنة مع الجملة */
    if (v.ok === true) { try { sfx('ok'); haptic(12); } catch (e) {} } else if (v.ok === false) { try { sfx('no'); haptic([18, 40, 18]); } catch (e) {} }
    render();
    tsayTr(S0.res);
  };
  /* حكم واحد: جاوب المطلوب ولا لأ + تصحيح جملته هو. مفيش نسبة ومفيش «كلمات زيادة». */
  const combine = (r) => {
    if (r.answers === false) {
      return { ok: false, kind: 'off', say: r.say, why: r.why, wrong: r.wrong, hint: r.hint || 'الجملة مش بتجاوب على السؤال. جرّب رد مباشر على اللي اتطلب.', src: 'ai' };
    }
    if (r.correct === false) {
      return { ok: false, kind: 'wrong', say: r.say, why: r.why, wrong: r.wrong, hint: r.hint, src: 'ai' };
    }
    return { ok: true, kind: 'ok', say: r.say, why: r.why, hint: r.hint, src: 'ai' };
  };
  /* حكم محلي حقيقي من مطابقة اللي اتسمع بالجملة المطلوبة (نفس srScore بتاع التمرين):
     مطابقة واضحة → تمام · كلمة واحدة ناقصة → اسمها بالاسم · بعيد خالص → «سمعت: …».
     المستخدم لازم يخرج من الشاشة وهو عارف حاجة — مفيش «مش متاح» أبدًا. */
  const local = () => {
    const tot = Number(sc0.tot || 0);
    const miss = (sc0.diff || []).filter((d) => !d.ok).map((d) => d.w);
    const extra = (sc0.extra || []).length;
    if (!String(item.say || '').trim()) {
      finish({ ok: null, kind: 'heard', src: 'local', hint: 'سمعت: ' + txt });
      return;
    }
    if (tot && miss.length === 0 && extra <= 1) { finish({ ok: true, kind: 'ok', src: 'local' }); return; }
    if (miss.length === 1) {
      finish({ ok: false, kind: 'word', src: 'local', miss: miss[0], hint: 'قولها تاني' });
      return;
    }
    if (miss.length === 2) {
      finish({ ok: false, kind: 'word', src: 'local', miss: miss[0], hint: '«' + miss[0] + '» و«' + miss[1] + '» ما وصلوش — قولهم تاني' });
      return;
    }
    finish({ ok: null, kind: 'heard', src: 'local', hint: 'سمعت: ' + txt });
  };
  if (typeof aiOnline !== 'function' || !aiOnline()) { local(); return; }
  tsayJudge(txt, item).then((r) => { if (r) finish(combine(r)); else local(); }).catch(() => local());
}
function tsayListen() {
  const S0 = TSAY;
  if (!S0 || S0.busy) return;
  const item = S0.list[S0.i];
  if (!item) return;
  if (!aiSR()) { toast('المتصفح ده مش بيدعم الكلام. اكتب الجملة.'); return; }
  S0.empty = false;
  srListen(item.say, (res) => {
    if (TSAY !== S0) return;
    S0.spk = res;
    if (res.state === 'done') { render(); tsayGrade(res.heard || ''); return; }
    /* مسمعش صوت: مفيش نسبة، ومودال واضح */
    if (res.state === 'error' && (res.code === 'no-speech' || res.code === 'audio-capture')) { S0.empty = true; S0.res = null; S0.modal = true; }
    render();
  });
}
function tsayNext() {
  const S0 = TSAY;
  if (!S0) return;
  S0.i++;
  if (S0.i >= S0.list.length) {
    S0.done = true;
    tsbSave(S0.tid, S0.list.length, S0.op);
    render();
    return;
  }
  S0.res = null; S0.spk = null; S0.tries = 0; S0.hint = false; S0.said = ''; S0.empty = false; S0.modal = false;
  tsbSave(S0.tid, S0.i, S0.op);
  render();
}
/* «تمام» في مودال النتيجة: يقفل، ولو الإجابة صح ينتقل للتالي بنفس دالة «اللي بعده» */
function tsayModalOk() {
  if (!TSAY) return;
  const ok = !!(TSAY.res && TSAY.res.ok);
  TSAY.modal = false;
  try { document.querySelectorAll('body > [data-tsaymodal]').forEach((x) => x.remove()); } catch (e) {}
  if (ok) tsayNext();
  else render();
}
function tsayRetry() {
  const S0 = TSAY;
  if (!S0) return;
  S0.res = null; S0.spk = null; S0.said = ''; S0.empty = false; S0.modal = false;
  render();
  tsayListen();
}
/* ترجمة عربية لجملة اللي قاله والجملة الصح — لو فشلت منعرضش حاجة ومنوقفش */
function tsayTr(res) {
  if (!res || typeof aiOnline !== 'function' || !aiOnline()) return;
  /* ترجمة «اللي سمعته» بتتخزن بالجملة نفسها — نفس الجملة متتترجمش مرتين */
  if (!S.talkTr) S.talkTr = {};
  const hKey = String(res.heard || '').slice(0, 120).toLowerCase();
  if (hKey && S.talkTr[hKey] && !res.heardAr) res.heardAr = S.talkTr[hKey];
  if (res.heardAr && !res.sayAr) { render(); }
  if (res.heardAr && !res.say) return;
  if (res.heardAr && res.sayAr) { render(); return; }
  const heard = String(res.heard || '').slice(0, 200);
  const say = String(res.say || '').slice(0, 200);
  if (!heard && !say) return;
  /* نداء واحد للجملتين مع بعض — عشان الترجمة تتحسب لنفس السطر مش لسطر تاني */
  /* الجملة الصح لو ترجمتها مخزّنة، مش بنبعتها للموديل تاني — بنترجم اللي قاله بس */
  const needSay = !!say && !res.sayAr;
  const needHeard = !!heard && !res.heardAr;
  if (!needHeard && !needSay) { render(); return; }
  const sysTr = needSay
    ? 'Translate each English line into short Egyptian colloquial Arabic. Reply with JSON only: {"heard":"...","say":"..."}. If a line is empty keep its value empty. Never copy English words into the Arabic.'
    : 'Translate this English line into short Egyptian colloquial Arabic. Reply with JSON only: {"heard":"..."}. Never copy English words into the Arabic.';
  const bodyTr = needSay
    ? '{"heard":"' + heard.replace(/"/g, "'") + '","say":"' + say.replace(/"/g, "'") + '"}'
    : '{"heard":"' + heard.replace(/"/g, "'") + '"}';
  aiCall([
    { role: 'system', content: sysTr },
    { role: 'user', content: bodyTr }
  ], { timeout: 12000 }).then((raw) => {
    const o = talkJson(raw) || {};
    const okAr = (x, src) => {
      if (!x || !/[\u0600-\u06FF]/.test(x)) return false;
      if (/[A-Za-z]{3,}/.test(x)) return false;   /* فيها إنجليزي = مش ترجمة */
      if (String(src || '').length < 20) return x.length >= 2;
      return aiArOk(x, 10);
    };
    const h = String(o.heard || '').trim().slice(0, 140);
    const y = String(o.say || '').trim().slice(0, 140);
    if (heard && okAr(h, heard)) {
      res.heardAr = h;
      try { const k = heard.slice(0, 120).toLowerCase(); if (k) { S.talkTr[k] = h; const ks = Object.keys(S.talkTr); if (ks.length > 60) delete S.talkTr[ks[0]]; save(); } } catch (e) {}
    }
    if (say && okAr(y, say)) {
      res.sayAr = y;
      try {
        if (TSAY && TSAY.list && TSAY.list[TSAY.i]) TSAY.list[TSAY.i].sayAr = y;
        /* تتكتب جوه الموقف المخزّن كمان — عشان متتولدش تاني على أي جهاز/جلسة */
        const g = (S.talkGen || {})[TSAY && TSAY.tid];
        if (g) {
          const all = [].concat(g.openers || [], g.core || []);
          const hit = all.filter((x) => x && x.say === say)[0];
          if (hit && !hit.sayAr) { hit.sayAr = y; save(); }
        }
      } catch (e) {}
    }
    /* نفس الترجمة للسطرين مع إن الإنجليزي مختلف = ترجمة غلط، بنسيبها فاضية */
    if (res.heardAr && res.sayAr && res.heardAr === res.sayAr && heard !== say) { res.heardAr = ''; res.sayAr = ''; }
    if (TSAY && TSAY.res === res) render();
  }).catch(() => {});
}
function tsaySpkPanel(spk) {
  if (!spk) return '';
  if (spk.state === 'listening') return '';
  if (spk.state === 'error') {
    return `<div class="fb bad" style="margin-top:14px"><b>ماحصلش تسجيل</b><span class="fbline">${srErrText(spk.code)}</span></div>`;
  }
  return '';
}
/* مودال النتيجة — بالأرقام والألوان اللي في مواصفات التصميم */
/* ---------- كارت تصحيح «موقف كلام»: الفرق الحقيقي بس + قاعدة مشتقة من الجملة ---------- */
function tsayToks(x) { return String(x || '').toLowerCase().replace(/[.,!?;:]/g, '').split(/\s+/).filter(Boolean); }

/* الهايلايت على الفرق الحقيقي بس: كلمة موجودة في الصح في نفس مكانها مش بتتحمر */
/* «أحسن» و«أقوى» لازم يظهروا دايمًا في كارت الغلط: لو الموديل رجّع نفس «الصح» أو سابهم فاضيين،
   بنبنيهم من قوالب إنجليزية ثابتة — والقالب المحلي بيضمن إن «أحسن» ≠ «الصح». */
function tsayAlt(fix, kind) {
  const s0 = String(fix || '').trim().replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
  if (!s0) return '';
  const low = s0.charAt(0).toLowerCase() + s0.slice(1);
  const m = s0.match(/\b(want|need|would like|'d like|get|have|order|buy|book|pay|ask for|see|talk to|speak to)\b\s+(.+)$/i);
  let chunk = m ? String(m[2]).replace(/^(to|for)\s+/i, '').trim() : '';
  if (chunk && /^(it|that|this|them)$/i.test(chunk)) chunk = '';
  if (kind === 'better') {
    if (chunk) return 'Could I get ' + chunk + ', please?';
    /* جملة عادية: بنحافظ على حرف البداية الكبير — «actually» في آخر الجملة إنجليزي طبيعي */
    return s0 + ', actually.';
  }
  if (chunk) return 'I was wondering if I could get ' + chunk + '.';
  return s0 + ', if that\'s okay.';
}
function tsayModalHtml(S0) {
  const res = S0.res;
  const ov = 'position:fixed;inset:0;z-index:80;background:rgba(23,16,51,.44);display:flex;align-items:center;justify-content:center;padding:0 24px 64px;touch-action:manipulation;pointer-events:auto;-webkit-tap-highlight-color:transparent';
  const sheet = 'width:100%;max-width:330px;background:var(--surface);border-radius:24px;padding:20px;box-shadow:0 24px 60px -20px rgba(23,16,51,.45)';
  const badge = (kind, icon) => `<div style="width:64px;height:64px;border-radius:50%;display:grid;place-items:center;margin:0 auto 12px;background:${kind === 'ok' ? 'var(--tint-mint)' : kind === 'mid' ? 'var(--tint-amber)' : 'var(--tint-violet)'};color:${kind === 'ok' ? 'var(--on-mint)' : kind === 'mid' ? 'var(--on-amber)' : 'var(--violet)'}">${ico(icon, 30)}</div>`;
  const lbl = (t) => `<div style="font-size:11.5px;font-weight:800;color:var(--muted);margin:16px 0 6px;display:flex;align-items:center;gap:6px"><i style="width:5px;height:5px;border-radius:50%;background:var(--muted);display:inline-block"></i>${t}</div>`;
  const acts = (primary, ghost) => `<div style="display:flex;gap:9px;margin-top:16px">${ghost ? `<button style="flex:1;height:50px;border-radius:16px;font-family:inherit;font-size:14px;font-weight:800;border:1px solid var(--line);background:var(--surface);color:var(--ink)" data-tsaymodalok="1" style="touch-action:manipulation">تمام</button>` : ''}<button style="flex:1;height:50px;border-radius:16px;font-family:inherit;font-size:14px;font-weight:800;border:0;background:var(--violet);color:#fff;box-shadow:0 10px 22px -14px rgba(91,52,232,.9)" data-tsaymodal${primary === 'retry' ? 'retry' : 'ok'}="1" style="touch-action:manipulation">${primary === 'retry' ? 'جرّب تاني' : 'تمام'}</button></div>`;
  if (!res) {
    return `<div data-tsaymodal style="${ov}"><div style="${sheet}">
      ${badge('none', 'micoff')}
      <div style="font-size:16px;line-height:1.5;font-weight:800;text-align:center;margin:8px 0 0">مسمعتش حاجة</div>
      <div style="font-size:11.5px;line-height:1.8;color:var(--muted);font-weight:600;text-align:center;margin:4px 0 0">يمكن المايك بعيد، أو مفيش صوت واضح. اقرّب من المايك واتكلم بصوت عادي.</div>
      <div style="display:flex;gap:7px;align-items:flex-start;margin-top:10px;background:var(--tint-amber);border-radius:12px;padding:9px 11px">
        <span style="color:var(--on-amber);flex:none;margin-top:2px">${ico('bulb', 14)}</span>
        <p style="margin:0;font-size:11.5px;line-height:1.8;font-weight:600;color:var(--on-amber)">متكلمش بسرعة. جملة واحدة كفاية، وبلاش دوشة في الخلفية.</p>
      </div>
      <div style="display:flex;gap:9px;margin-top:16px"><button style="flex:1;height:50px;border-radius:16px;font-family:inherit;font-size:14px;font-weight:800;border:0;background:var(--violet);color:#fff;box-shadow:0 10px 22px -14px rgba(91,52,232,.9)" data-tsaymodalretry="1" style="touch-action:manipulation">جرّب تاني</button></div>
    </div></div>`;
  }
  /* حكم واحد بس: «تمام» / «كلمة X ما وصلتش» / «سمعت: …».
     مفيش نسبة، ومفيش جملة جاهزة، ومفيش «مش متاح». */
  const ok = res.ok === true;
  const heardOnly = !ok && (res.ok === null || res.ok === undefined);
  const missWord = String(res.miss || '').trim();
  const heard = String(res.heard || '');
  const fix = String(res.say || '').trim();
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  let note = ok ? '' : String(res.why || res.hint || '').trim();
  /* «سمعت: …» مكررة تحت صندوق «اللي سمعته» — بنشيلها */
  if (heardOnly && /^سمعت\s*:/.test(note)) note = '';
  const box = (label, val) => `<div style="margin-top:10px;background:var(--surface2);border:1px solid var(--line);border-radius:14px;padding:11px 13px">
      <span class="kbd" style="font-size:11px">${label}</span>
      <div dir="ltr" style="font-size:13.5px;font-weight:700;text-align:left;margin-top:3px">${escH(val)}</div>
    </div>`;
  return `<div data-tsaymodal style="${ov}"><div style="${sheet}">
    ${badge(ok ? 'ok' : 'mid', ok ? 'check' : (heardOnly ? 'vol' : 'pen'))}
    <div style="font-size:19px;line-height:1.5;font-weight:800;text-align:center;margin:6px 0 0">${ok ? 'تمام' : (heardOnly ? 'سمعتك' : (missWord ? 'كلمة «' + escH(missWord) + '» ما وصلتش' : 'قربت'))}</div>
    ${heard ? box('اللي سمعته', heard) : ''}
    ${(!ok && fix && norm(fix) !== norm(heard)) ? box('جملتك بالصح', fix) : ''}
    ${note ? `<div style="font-size:11.5px;line-height:1.8;color:var(--muted);font-weight:600;text-align:center;margin:10px 0 0">${bdi(note)}</div>` : ''}
    ${ok ? acts('ok', false) : `<div style="display:flex;gap:9px;margin-top:16px"><button style="flex:1;height:50px;border-radius:16px;font-family:inherit;font-size:14px;font-weight:800;border:0;background:var(--violet);color:#fff;box-shadow:0 10px 22px -14px rgba(91,52,232,.9)" data-tsaymodalretry="1">دوس المايك وقولها تاني</button></div>`}
  </div></div>`;
}
function screenTSay() {
  const S0 = TSAY;
  if (!S0) return screenTalk();
  const t = tsbTopic(S0.tid) || { id: '', ar: '', en: '', kind: '', openers: [], core: [] };
  const total = S0.list.length;
  const back = `<button style="width:40px;height:40px;border-radius:13px;background:var(--tint-violet);color:var(--violet);display:grid;place-items:center;border:1px solid rgba(91,52,232,.18);font-family:inherit;flex:none" data-go="talk" aria-label="رجوع">${ico('chev', 18, 'transform:scaleX(-1)')}</button>`;
  const hrow = `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:6px;margin-bottom:12px">${back}<div style="text-align:right"><div style="font-size:15px;font-weight:800">موقف كلام</div><div style="font-size:11.5px;color:var(--muted);font-weight:700">${bdi(t.ar)} · ${fmt(Math.min(S0.i + 1, total))} من ${fmt(total)}</div></div></div>`;
  if (S0.done) {
    const pr = tsbProg(S0.tid);
    return `<div class="screen">
      ${hrow}
      <div class="card" style="padding:18px;margin-top:6px;text-align:center;border-radius:20px">
        <b style="font-size:16px">خلصت «${bdi(t.ar)}»</b>
        <p class="sub" style="margin-top:8px;line-height:1.9">قلت ${fmt(total)} جملة بصوتك في الموضوع ده.</p>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn ghost" style="flex:1;height:52px;border-radius:16px" data-go="talk">موضوع تاني</button>
          <button class="btn primary" style="flex:1;height:52px;border-radius:16px" data-tsaystart="${t.id}">جولة تانية</button>
        </div>
      </div>
    </div>`;
  }
  const item = S0.list[S0.i];
  const res = S0.res;
  const micOK = !!aiSR();
  const listening = !!(S0.spk && S0.spk.state === 'listening');
  const micBg = listening ? 'var(--violet2)' : 'var(--violet)';
  const pct = '';
  const okLabel = res ? (res.unavailable ? 'سمعتك' : (res.kind === 'off' || res.kind === 'wrong' || res.ok !== true) ? 'قربت' : 'تمام') : '';
  return `<div class="screen">
    ${hrow}
    <div class="qbar" style="height:6px;margin-bottom:14px"><i style="width:${Math.round((S0.i / total) * 100)}%"></i></div>
    <div class="card" style="padding:14px 16px;border-radius:20px">
      <div style="font-size:15px;line-height:1.9;font-weight:600">${bdi(item.ar)}</div>
      <div style="font-size:11.5px;line-height:1.8;color:var(--muted);margin-top:6px;font-weight:600">${item.opener ? 'دي أول جملة تقولها عشان تبدأ الكلام.' : 'متقلقش من الغلط، إحنا بنشوف اللي فهمناه من كلامك.'}</div>
    </div>
    ${micOK ? `<div style="display:flex;justify-content:center;margin:26px 0 10px">
      <button style="width:96px;height:96px;border-radius:50%;background:${micBg};color:#fff;border:0;display:grid;place-items:center;box-shadow:0 18px 34px -18px rgba(91,52,232,.85);font-family:inherit" data-tsaymic="1" aria-label="اتكلم">${ico('mic', 34)}</button>
    </div>
    ${(!res || listening) ? `<p style="font-size:11.5px;line-height:1.8;color:var(--muted);text-align:center;font-weight:600;margin:0">${listening ? 'بسمعك… دوس لما تخلص' : 'دوس واتكلم، ولما تخلص دوس تاني'}</p>` : ''}` : ''}
    ${S0.busy ? `<div class="fb" style="margin-top:14px"><b>بستراجع اللي قلته…</b><span class="fbline">لحظة</span></div>` : ''}
    ${res ? `<div style="margin-top:22px">
      <span class="fb ${res.unavailable ? '' : (res.ok ? 'ok' : 'bad')}" style="display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:999px;width:auto;font-size:12.5px;font-weight:800;margin-top:0">${okLabel}${pct}</span>
      ${res.heard ? `<div style="margin-top:10px;padding:10px 13px;border-radius:14px;background:var(--surface2);border:1px solid var(--line)">
        <span style="font-size:11.5px;color:var(--muted);font-weight:700">اللي سمعته:</span>
        <span class="en" dir="ltr" style="display:block;text-align:left;font-size:13.5px;font-weight:700;margin-top:3px">${escH(res.heard)}</span>
      </div>` : ''}
    </div>` : ''}
    ${S0.hint ? `<div class="card" style="padding:13px 15px;margin-top:12px;border-radius:18px"><b style="font-size:12.5px">تلميح</b><p class="sub" style="margin-top:5px;line-height:1.85">${bdi(item.hint)}</p></div>` : ''}
    ${S0.empty ? '' : tsaySpkPanel(S0.spk)}
    ${S0.modal && (S0.res || S0.empty) ? tsayModalHtml(S0) : ''}
    ${res
      ? (res.ok
        ? `<div style="display:flex;gap:10px;margin-top:16px"><button class="btn ghost" style="flex:1;height:52px;border-radius:16px" data-tsayretry="1">قولها تاني</button><button class="btn primary" style="flex:1;height:52px;border-radius:16px" data-tsaynext="1">${S0.i + 1 >= total ? 'خلصت' : 'اللي بعده'}</button></div>`
        : `<div style="display:flex;gap:10px;margin-top:16px"><button class="btn ghost" style="flex:1;height:52px;border-radius:16px" data-tsayhint="1">تلميح بالعربي</button><button class="btn primary" style="flex:1;height:52px;border-radius:16px" data-tsayretry="1">قولها تاني</button></div>`)
      : (micOK ? '' : `<button class="btn ghost full" style="margin-top:14px" data-tsayhint="1">تلميح بالعربي</button>`)}
    <div class="card" style="padding:13px 14px;margin-top:12px;border-radius:18px">
      <b style="font-size:12.5px">${micOK ? 'أو اكتب بدل ما تتكلم' : 'المتصفح مش بيدعم التسجيل — اكتب إجابتك'}</b>
      <div class="talkbar" style="margin-top:8px">
        <input id="tsayIn" class="dictin en" dir="ltr" placeholder="Write in English…" ${S0.busy ? 'disabled' : ''}>
        <button class="btn primary" data-tsaysend="1" style="width:46px;min-height:46px;padding:0" aria-label="ابعت" ${S0.busy ? 'disabled' : ''}>${ico('chev', 16)}</button>
      </div>
    </div>`;
}

/* ---------- وضع المكالمة: المدرب يتكلم ويتسمع ---------- */
let SR_LAST = null;
function srStop() { try { if (SR_LAST) SR_LAST.abort(); } catch (e) {} SR_LAST = null; }
function ttsOk() { try { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); } catch (e) { return false; } }
function ttsPick(lang) {
  try {
    const vs = window.speechSynthesis.getVoices() || [];
    const want = String(lang || 'en').toLowerCase().slice(0, 2);
    const m = vs.filter((v) => String(v.lang || '').toLowerCase().indexOf(want) === 0);
    if (!m.length) return null;
    const pref = m.filter((v) => /^en[-_]US/i.test(v.lang))[0] || m.filter((v) => /^en[-_]GB/i.test(v.lang))[0];
    return pref || m[0];
  } catch (e) { return null; }
}
let TTS_WD = null;
function ttsStop() { try { clearTimeout(TTS_WD); } catch (e0) {} TTS_WD = null; try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }
function ttsSpeak(text, lang, done) {
  try {
    const SS = window.speechSynthesis;
    if (!SS) { if (done) done(); return false; }
    SS.cancel();
    const u = new SpeechSynthesisUtterance(String(text || '').slice(0, 400));
    const v = ttsPick(lang || 'en');
    if (v) u.voice = v;
    u.lang = (v && v.lang) || (lang === 'ar' ? 'ar-EG' : 'en-US');
    u.rate = lang === 'ar' ? 0.95 : 0.82;
    u.pitch = 1;
    let fired = false;
    /* onend مش مضمون على أندرويد/WebView — مهلة محسوبة من طول النص بتقفل الحالة غصبًا */
    const wd = Math.max(4000, String(text || '').length * 180 + 2000);
    const fin = () => {
      if (fired) return; fired = true;
      try { clearTimeout(TTS_WD); } catch (e3) {}
      TTS_WD = null;
      if (done) done();
    };
    u.onend = fin;
    u.onerror = fin;
    try { clearTimeout(TTS_WD); } catch (e4) {}
    TTS_WD = setTimeout(fin, wd);
    SS.speak(u);
    return true;
  } catch (e) { if (done) done(); return false; }
}
function callOK() { return ttsOk() && !!aiSR(); }
function callBar() {
  const st = TALK ? TALK.st : '';
  const one = st === 'speak' ? { t: 'بيتكلم…', bg: 'var(--tint-violet)', c: 'var(--violet)' }
    : st === 'listen' ? { t: 'بيسمعك…', bg: 'var(--tint-violet)', c: 'var(--violet)' }
    : st === 'think' ? { t: 'بيفكر…', bg: 'var(--tint-amber)', c: 'var(--on-amber)' }
    : { t: 'دورك', bg: 'var(--tint-mint)', c: 'var(--on-mint)' };
  return `<div style="display:flex;gap:6px;margin:10px 0 12px">
    <div style="flex:1;height:32px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:11.5px;font-weight:800;background:${one.bg};color:${one.c}">
      <span style="width:7px;height:7px;border-radius:50%;background:currentColor"></span>${one.t}
    </div>
  </div>`;
}
function callSay(en, ar) {
  if (!TALK) return;
  /* المايك يتقفل قبل البوت ما يتكلم — الصدى مش هيتحل غير كده */
  try { srStop(); } catch (e) {}
  TALK.st = 'speak'; TALK.enc = '';
  render();
  /* الإنجليزي بصوت إنجليزي والعربي بصوت عربي — مش سطر واحد بصوت غلط */
  const _raw = String(en || '');
  const _at = _raw.search(/[\u0600-\u06FF]/);
  const _enOnly = (_at > 0 ? _raw.slice(0, _at) : _raw).trim();
  const _arPart = String(ar || '').trim();
  const _after = () => {
    if (!TALK || !TALK.call) return;
    if (_arPart && talkHasAr(_arPart)) { try { ttsSpeak(_arPart, 'ar', () => { if (TALK && TALK.call) callListen(); }); return; } catch (e) {} }
    callListen();
  };
  const ok = _enOnly ? ttsSpeak(_enOnly, 'en', _after) : (setTimeout(_after, 0), true);
  if (!ok) { TALK.st = 'listen'; render(); callListen(); }
}
/* رجوع للاستماع من غير تدخل المستخدم */
function callRelisten(ms) {
  if (!TALK || !TALK.call) return;
  try { clearTimeout(TALK.relistenT); } catch (e) {}
  TALK.relistenT = setTimeout(() => { if (TALK && TALK.call) callListen(); }, ms || 700);
}
function callListen() {
  if (!TALK || !TALK.call) return;
  if (!aiSR()) {
    TALK.call = false; TALK.st = 'idle';
    TALK.err = 'التسجيل مش شغال على المتصفح ده. تقدر تكتب بدل ما تتكلم.';
    render();
    return;
  }
  TALK.st = 'listen'; TALK.enc = ''; TALK.silent = 0;
  TALK.tok = (TALK.tok || 0) + 1;
  const tok = TALK.tok;
  render();
  if (TALK.silTimer) { clearTimeout(TALK.silTimer); TALK.silTimer = null; }
  /* التنبيه مرة واحدة بس في الجلسة، بعد ١٥ ثانية سكوت — مش كل لفة */
  if (!TALK.silDone) {
    TALK.silTimer = setTimeout(() => {
      if (!TALK || TALK.tok !== tok || TALK.st !== 'listen') return;
      TALK.silDone = true;
      TALK.enc = 'لسه معاك؟ قول أي حاجة إنجليزي بسيطة، ولو مش عارف قول «مش عارف» وأنا أساعدك.';
      render();
    }, 15000);
  }
  srListen('', (res) => {
    if (!TALK || TALK.tok !== tok) return;
    if (res.state === 'listening') return;
    if (TALK.silTimer) { clearTimeout(TALK.silTimer); TALK.silTimer = null; }
    if (res.state === 'done') {
      const said = String(res.heard || '').replace(/\s+/g, ' ').trim();
      if (!said) { TALK.st = 'listen'; TALK.enc = 'مسمعتش حاجة. جرّب تاني.'; render(); callRelisten(700); return; }
      /* صدى صوتنا نفسه: نفس آخر سطر اتكلم — مش مدخل المستخدم */
      const normT = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
      const lastSaid = TALK.msgs.filter((m) => m.role === 'assistant').slice(-1)[0];
      const lastTxt = normT(lastSaid ? (lastSaid.content || '') + ' ' + (lastSaid.ask || '') : '');
      const hw = normT(said).split(' ').filter(Boolean);
      const lw = lastTxt.split(' ').filter(Boolean);
      const common = hw.filter((w) => lw.indexOf(w) > -1).length;
      /* ٧٠٪ من كلمات اللي اتسمع موجودة في آخر سطر اتكلم = صدى صوتنا */
      if (hw.length >= 3 && lastTxt && (common / hw.length) >= 0.7) {
        TALK.st = 'listen'; TALK.enc = 'سمعت صوتي أنا — اتكلم إنت.'; render();
        callRelisten(900);   /* المايك يرجع لوحده، مش يستنى المستخدم يدوس */
        return;
      }
      TALK.st = 'think'; TALK.enc = ''; TALK.typed = said;
      render();
      talkSend();
      return;
    }
    TALK.st = 'listen';
    /* كل فشل يقول سببه بالاسم — والمحادثة ما تسكتش: محاولة إعادة واحدة أوتوماتيك */
    const code = String(res.code || 'مش معروف');
    TALK.enc = res.code === 'no-speech'
      ? 'مسمعتش صوت — المايك لسه شغال، اتكلم تاني (بسمعك).'
      : ('المايك وقف (' + code + '). دوس المايك تاني أو اكتب السطر.');
    if (TALK.call && !TALK.restarting && (res.code === 'no-speech' || res.code === 'aborted')) {
      TALK.restarting = 1;
      setTimeout(() => { TALK.restarting = 0; if (TALK && TALK.call && TALK.st === 'listen') callListen(); }, 1800);
    }
    render();
  });
}
function callStart(from) {
  if (!callOK()) { toast('المتصفح ده مش بيدعم الصوت. الوضع الكتابي شغال عادي.'); return; }
  if (!TALK) {
    const ts = talkTopics();
    /* لو الطلب جاي من موضوع في «ابدأ الكلام» نستخدمه هو، وإلا أول موضوع من الدروس */
    const t = (from && tsbTopic(from)) || (from && ts.filter((x) => x.id === from)[0]) || ts[0] || { id: '', ar: 'محادثة حرة', words: 'everyday English' };
    const g = talkGreet(t);
    TALK = { t: t, msgs: [{ role: 'assistant', content: g.en, ar: g.ar }], busy: false, end: null, typed: '', err: null, voice: true, from: 'talk', call: true, st: 'speak', enc: '', silent: 0 };
    go('talk');
    setTimeout(() => callSay(g.en), 260);
    return;
  }
  TALK.call = true; TALK.st = 'speak'; TALK.enc = '';
  /* ما نعيدش السؤال الأخير: نكمّل من حيث وقفنا */
  callSay("Let's continue from where we stopped.");
}
function callEnd(quiet) {
  if (!TALK) return;
  TALK.call = false; TALK.st = 'idle'; TALK.enc = '';
  TALK.tok = (TALK.tok || 0) + 1;
  if (TALK.silTimer) { clearTimeout(TALK.silTimer); TALK.silTimer = null; }
  ttsStop();
  srStop();
  if (!quiet) render();
}

/* ⚠️ ممنوع أي نداء موديل في هذه الدالة. التوليد مسموح في talkOpen / talkNewTopic بس (٥.١٩٢ شالت setTimeout كان هنا). */
/* ===== محادثة الوحدة: نص محلي بحت، إنجليزي + عربي، وكل سطر له سماع ===== */
let CONV = { n: 0, hide: false };
function convOf(n) {
  try {
    const list = (typeof TALKC !== 'undefined' && TALKC && TALKC.conversations) ? TALKC.conversations : [];
    return list.filter((c) => Number(c.unit) === Number(n))[0] || null;
  } catch (e) { return null; }
}
/* محادثة بين شخصين: رأس فيه اسمين وصورتين، وفقاعات يمين وشمال — مفيش شارات ولا «دورك» */
function convHtml(n) {
  const c = convOf(n);
  if (!c) return '';
  const hide = !!(CONV && CONV.hide && Number(CONV.n) === Number(n));
  const lines = c.lines || [];
  const seen = {};   /* الاسم مرة واحدة بس لكل متكلم — الجهة واللون بيكفّوا بعده */
  const rows = lines.map((l) => {
    const me = l.who === 'b';
    const name = me ? 'You' : 'Sara';
    const head = seen[l.who] ? '' : `<div class="cw">${escH(name)}</div>`;
    seen[l.who] = 1;
    if (me && hide) return `<div class="crow${me ? ' me' : ''} hid" data-convline="${l.n}">${head}<div class="cbub me hid"><span class="chid">سطرك — قوله بنفسك</span></div></div>`;
    return `<div class="crow${me ? ' me' : ''}" data-convline="${l.n}">${head}
      <div class="cbub${me ? ' me' : ''}">
        <div class="ctx"><b class="en" dir="ltr">${escH(l.en)}</b><span class="ar" dir="rtl">${escH(l.ar)}</span></div>
        <button class="spk cspk" data-say="${String(l.en).replace(/"/g, '&quot;')}" aria-label="اسمع">${ico('vol', 12)}</button>
      </div></div>`;
  }).join('');
  return `<div class="convwrap" id="convBox">
    <div class="cvhead">
      <div class="cvttl"><b>محادثة الوحدة ${fmt(n)}</b><span>${escH(c.place || '')}</span></div>
      <div class="cvpeers">
        <div class="cvpeer"><span class="cav a">S</span><i>Sara</i></div>
        <div class="cvpeer"><span class="cav b">Y</span><i>You</i></div>
      </div>
    </div>
    <div class="cvstream">${rows}</div>
    <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
      <button class="btn ghost" style="padding:10px 14px" data-convhide="${n}">${hide ? 'ورجّع أسطري' : 'جرّب: اخفي سطوري'}</button>
      <button class="btn ghost" style="padding:10px 14px" data-convsay="${n}">${ico('vol', 15)} اسمع المحادثة</button>
    </div>
  </div>`;
}
function screenConv(n) {
  const c = convOf(n);
  if (!c) return screenTalk();
  return `<div class="screen">
    <button class="backbtn" data-go="talk">${ico('chev', 15)} رجوع للمحادثة</button>
    <p class="h1" style="margin-top:12px">محادثة الوحدة ${fmt(n)}</p>
    <p class="sub">${escH(c.place || '')}</p>
    ${convHtml(n)}
  </div>`;
}
function screenTalk() {
  if (!TALK) {
    const ts = talkTopics();
    /* كل المواقف ظاهرة من أول يوم — مش ٣ في اليوم. مفيش أي نداء موديل هنا */
    const list = TALK_SEEDS.map((seed, i) => {
      const id = 's' + i;
      const g = (S.talkGen || {})[id];
      const base = TSB[i] || {};
      return g ? { id: id, ar: g.ar, kind: g.kind, ready: true, total: 1 + g.core.length }
        : { id: id, ar: seed, kind: base.kind || 'موقف بسيط', ready: false, total: 0 };
    });
    return `<div class="screen">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding-top:6px">
        <div><p class="h1" style="font-size:24px;margin:0">محادثة</p><p class="sub" style="margin-top:4px">اتكلم إنجليزي من أول يوم، مواضيع قصيرة على مستواك.</p></div>
        ${callOK() ? `<button class="btn primary" style="height:40px;padding:0 16px;border-radius:14px;font-size:13px;font-weight:800;flex:none" data-callstart="">${ico('vol', 15)} اتكلم</button>` : ''}
      </div>
      ${(() => {
        const nu = (typeof nextUnit === 'function' && nextUnit()) ? nextUnit().n : 1;
        const mine = ((typeof TALKC !== 'undefined' && TALKC && TALKC.conversations) ? TALKC.conversations : []).filter((c) => Number(c.unit) <= nu);
        if (!mine.length) return '';
        return `<div class="between" style="margin:18px 0 8px"><b style="font-size:13px;font-weight:800">محادثات الوحدات</b><span class="kbd" style="font-size:11px">${fmt(mine.length)}</span></div>`
          + mine.slice(-6).reverse().map((c) => `<button class="qrow" data-convgo="${c.unit}"><span class="ic" style="color:var(--violet)">${ico('chat', 18)}</span><span class="tx"><b>محادثة الوحدة ${fmt(c.unit)}</b><i>${escH(c.place || '')} · ${fmt((c.lines || []).length)} سطر</i></span></button>`).join('');
      })()}
      <div class="between" style="margin:18px 0 8px"><b style="font-size:13px;font-weight:800">مواقف كلام</b><span class="kbd" style="font-size:11.5px;font-weight:600">${cnt(list.length, 'topic')}</span></div>
      ${list.map((x) => {
        const pr = x.ready ? tsbProg(x.id) : { total: 0, pct: 0 };
        const gs = TALK_GEN[x.id] || null;
        const sub = x.ready ? (fmt(pr.total) + ' جُمل · ' + bdi(x.kind))
          : (gs && gs.st === 'busy') ? 'بنجهز الموقف…'
          : (gs && gs.st === 'fail') ? (bdi(gs.msg || 'ماتجهزش') + ' — دوس تحاول تاني')
          : 'دوس تبدأ';
        const subColor = (gs && gs.st === 'fail') ? 'var(--danger)' : 'var(--muted)';
        return `<button class="card" style="width:100%;text-align:right;padding:11px 14px;margin-bottom:9px;border-radius:16px;display:flex;flex-direction:row;align-items:center;gap:10px;font-family:inherit;color:var(--ink)" data-tsaystart="${x.id}">
          <span class="wico" style="width:34px;height:34px;flex:none">${ico((gs && gs.st === 'fail') ? 'bolt' : 'play', 15)}</span>
          <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px">
          <span style="font-size:14px;font-weight:800;line-height:1.5">${bdi(x.ar)}</span>
          <span style="font-size:11.5px;color:${subColor};font-weight:600">${sub}</span>
          </span>
        </button>`;
      }).join('')}
      ${(() => {
        /* مفيش حد يومي ومفيش عدّاد: الزر شغال دايمًا، والتجهيز بيتصرف لوحده */
        return `<button class="card" style="width:100%;text-align:right;padding:11px 14px;margin-bottom:9px;border-radius:16px;display:flex;flex-direction:row;align-items:center;gap:10px;font-family:inherit;color:var(--ink)" data-talknew>
          <span class="wico" style="width:34px;height:34px;flex:none">${ico('plus', 15)}</span>
          <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px">
            <span style="font-size:14px;font-weight:800;line-height:1.5">موضوع جديد</span>
            <span style="font-size:11.5px;color:var(--muted);font-weight:600">افتح موقف جديد وقت ما تحب</span>
          </span>
        </button>`;
      })()}
      <div class="between" style="margin:18px 0 8px"><b style="font-size:13px;font-weight:800">مواضيع من دروسك</b><span class="kbd" style="font-size:11.5px;font-weight:600">${fmt(ts.length)}</span></div>
      ${ts.map((x) => `<button class="card" style="width:100%;text-align:right;padding:13px 14px;margin-bottom:10px;border-radius:18px;display:flex;flex-direction:column;gap:7px;font-family:inherit;color:var(--ink)" data-talkstart="${x.id}">
        <div style="font-size:14px;font-weight:800;line-height:1.5">${bdi(x.ar)}</div>
        <div style="font-size:11.5px;color:var(--muted);font-weight:600" dir="ltr">${x.words}</div>
      </button>`).join('')}
      ${!aiTalkOn() ? `<p class="kbd" style="margin-top:10px">المحادثة شغالة بالقواعد والردود الجاهزة. سجّل دخولك لو عايز المدرّب يرد بنفسه.</p>` : ''}
    </div>`;
  }
  const t = TALK.t;
  const back = `<button style="width:40px;height:40px;border-radius:13px;background:var(--tint-violet);color:var(--violet);display:grid;place-items:center;border:1px solid rgba(91,52,232,.18);font-family:inherit;flex:none" data-go="talk" aria-label="رجوع">${ico('chev', 18, 'transform:scaleX(-1)')}</button>`;
  const callBtn = TALK.call
    ? `<button class="btn ghost" style="height:34px;padding:0 12px;border-radius:11px;font-size:11.5px;font-weight:800;flex:none" data-callend="1">إنهاء المكالمة</button>`
    : (callOK() ? `<button class="btn primary" style="height:34px;padding:0 12px;border-radius:11px;font-size:11.5px;font-weight:800;flex:none" data-callstart="1">${ico('vol', 13)} اتكلم</button>` : '');
  const bubbles = TALK.msgs.map((m, i) => m.role === 'user'
    ? `<div class="talkbub me"><p class="en" dir="ltr">${escH(m.content)}</p></div>`
    : `<div class="card" style="padding:12px 14px;border-radius:18px">
        <div class="en" dir="ltr" style="font-size:16px;font-weight:700;text-align:left">${escH(m.say || m.content || '')}</div>
        ${m.note ? `<div style="font-size:12px;line-height:1.8;color:var(--muted);margin-top:6px;font-weight:600">${bdi(m.note)}</div>` : ''}
        ${m.ask ? (talkHasAr(m.ask) ? `<div class="ar" dir="rtl" style="font-size:14px;font-weight:700;text-align:right;margin-top:6px;color:var(--ink2)">${escH(m.ask)}</div>` : `<div class="en" dir="ltr" style="font-size:14px;font-weight:700;text-align:left;margin-top:6px;color:var(--ink2)">${escH(m.ask)}</div>`) : ''}
      </div>`).join('');
  return `<div class="screen">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:6px;margin-bottom:6px">
      ${back}
      <div style="text-align:right;flex:1"><div style="font-size:15px;font-weight:800">${TALK.from === 'home' ? 'محادثة حرة' : bdi(t.ar)}</div><div style="font-size:11.5px;color:var(--muted);font-weight:700">A1 · ${bdi(t.words || t.en || '')}</div></div>
      ${callBtn}
    </div>
    ${TALK.call ? callBar() : ''}
    <div class="talkwrap">
      ${TALK.call || TALK.msgs.length ? '' : (() => { const g = talkGreet(t); return `<div class="card" style="padding:12px 14px;border-radius:18px">
        <div class="en" dir="ltr" style="font-size:16px;font-weight:700;text-align:left">${g.en}</div>
        <div style="font-size:12px;line-height:1.8;color:var(--muted);margin-top:6px;font-weight:600">${bdi(g.ar)}</div>
      </div>`; })()}
      ${bubbles}
      ${TALK.busy ? `<div class="card" style="padding:12px 14px;border-radius:18px"><span class="kbd">…بيكتب</span></div>` : ''}
      <div id="talkEnd"></div>
    </div>
    ${TALK.err ? `<p class="kbd" style="margin-top:10px;line-height:1.85">${bdi(TALK.err)}</p>` : ''}
    ${TALK.enc && TALK.call ? `<p class="sub" style="margin-top:10px;line-height:1.85">${bdi(TALK.enc)}</p>` : ''}
    ${TALK.rep ? (() => {
      const row = (label, val, en) => `<div style="display:flex;gap:8px;margin-top:7px;align-items:baseline">
        <span class="kbd" style="font-size:11px;flex:none;min-width:56px">${label}</span>
        <span style="font-size:13px;line-height:1.85;${en ? 'direction:ltr;text-align:left;font-weight:700' : ''}">${en ? escH(val) : bdi(val)}</span></div>`;
      const items = (TALK.rep.items || []).map((it, k) => `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">
        ${it.wrong ? row('الغلط', it.wrong, true) : ''}
        ${it.why ? row('ليه', it.why, false) : ''}
        ${it.fix ? row('الصح', it.fix, true) : ''}
        ${it.better ? row('أحسن', it.better, true) : ''}
        ${it.stronger ? row('أقوى', it.stronger, true) : ''}
        ${it.rule ? row('تفتكرها', it.rule, false) : ''}</div>`).join('');
      return `<div class="card" style="padding:14px;margin-top:10px"><b style="font-size:13px">تصحيح المحادثة</b>
        ${(TALK.rep.items || []).length ? items : `<p class="sub" style="margin-top:8px;line-height:1.9">مفيش غلط 👌 — كلامك سليم.</p>${TALK.rep.alt ? row('أحسن', TALK.rep.alt, true) : ''}`}
        <button class="btn primary full" style="margin-top:12px" data-talkdone="1">تمام</button></div>`;
    })() : ''}
    ${TALK.call
      ? `<div style="display:flex;justify-content:center;margin:26px 0 10px"><button data-callmic="1" style="width:96px;height:96px;border-radius:50%;background:${TALK.st === 'listen' ? 'var(--violet2)' : 'var(--violet)'};color:#fff;border:0;display:grid;place-items:center;box-shadow:0 18px 34px -18px rgba(91,52,232,.85);font-family:inherit" data-callmic="1" aria-label="اتكلم">${ico('mic', 34)}</button></div>
        <p style="font-size:11.5px;line-height:1.8;color:var(--muted);text-align:center;font-weight:600;margin:0">${TALK.st === 'listen' ? 'دورك، اتكلم بالإنجليزي' : TALK.st === 'speak' ? 'المدرّب بيتكلم — دوس المايك تقطعه وتتكلم' : TALK.st === 'think' ? 'بيفكر…' : 'دورك'}</p>
        <div style="text-align:center;margin-top:10px"><button style="background:none;border:0;font-family:inherit;font-size:11.5px;color:var(--muted);text-decoration:underline;padding:6px" data-callend="1">الكتابة بدل الكلام</button></div>`
      : `<div class="talkbar">
        ${aiSR() ? `<button class="btn ghost" style="padding:14px 16px" data-talkmic="1" aria-label="اتكلم">${ico('vol', 16)}</button>` : ''}
        <input id="talkIn" class="dictin en" dir="ltr" placeholder="Write in English…" value="${(TALK.typed || '').replace(/"/g, '&quot;')}">
        <button class="btn primary" data-talksend="1" aria-label="ابعت الرسالة">${ico('chev', 16)}</button>
      </div>`}
    <div style="display:flex;gap:10px;margin-top:10px">
      <button class="btn ghost" style="flex:1;height:48px;border-radius:16px" data-talkend="1">${TALK.end ? 'تمام' : 'خلصت الكلام'}</button>
    </div>
  </div>`;
}

/* ---- المدرّب جوه نفس الكارت: حكم فوري بالقواعد، وبعده حكم الموديل في نفس المكان ---- */
function aiEsc(t) { return String(t == null ? '' : t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function aiCoachHTML() {
  const a = (typeof LF !== 'undefined' && LF && LF.ai) ? LF.ai : null;
  if (!a || !a.res) return '';
  const r = a.res;
  return `<div class="card aicard" style="padding:14px;margin-top:10px">
    <b style="font-size:13px">${r.ok ? 'اللي عملته صح' : 'التصحيح'}</b>
    <p class="sub" style="margin-top:6px;line-height:1.85">${bdi(r.why)}</p>
  </div>`;
}
function aiNow() { try { return performance.now(); } catch (e) { return Date.now(); } }
function aiCoachRun(txt, target, t0) {
  if (typeof LF === 'undefined' || !LF) return;
  const start = t0 || aiNow();
  const step = LF.steps[LF.i];
  const tok = (LF.aiTok || 0) + 1;
  LF.aiTok = tok;
  const rules = aiRulesFix(txt);
  LF.ai = { res: rules, ms: { rules: Math.round((aiNow() - start) * 10) / 10 } };
  render();
  const openTask = (step && (step.t === 'write' || step.t === 'gen'));
  AI_STEP = { kind: 'write', q: (step && (step.q || step.ar)) || '', a: txt, target: target };
  if (openTask) {
    aiFreeWrite(txt, { q: (step && (step.q || step.ar)) || '', prio: 1 }).then((line) => {
      if (typeof LF === 'undefined' || !LF || LF.aiTok !== tok || LF.steps[LF.i] !== step) return;
      if (line) { LF.ai = { res: Object.assign({}, rules, { ok: rules.ok, why: line, fixed: '', src: 'ai-free' }), ms: { rules: LF.ai.ms.rules, ai: Math.round((aiNow() - start) * 10) / 10 } }; render(); }
    }).catch(() => {});
  }
  aiCorrect(txt, { target: target, prio: 1 }).then((r) => {
    if (typeof LF === 'undefined' || !LF || LF.aiTok !== tok || LF.steps[LF.i] !== step) return;
    if (r && r.src === 'ai' && !openTask) {
      LF.ai = { res: r, ms: { rules: LF.ai.ms.rules, ai: Math.round((aiNow() - start) * 10) / 10 } };
      render();
    }
  }).catch(() => { if (typeof LF === 'undefined' || !LF) return; LF.aiNote = 'بنصحّح بالقواعد.'; render(); });
}

/* ---- حركة مربوطة بالفعل: رد فعل فوري + الخطوة الجاية تحت الإيد ---- */
function lfPulse(el) { if (!el) return; try { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } catch (e) {} }
function lfScrollNext() {
  setTimeout(() => {
    const b = document.querySelector('[data-lfnext]');
    if (!b) return;
    try { b.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    lfPulse(b);
  }, 60);
}
/* ================= الرئيسية الذكية: النهاردة + قراءة آخر جلسة + اسأل أي حاجة ================= */
/* كله محسوب من بياناته هو (أوفلاين)، والموديل بيزوّد بس شرح لما يكون متاح. */

/* تجميع الجمل بعلامات ترقيم مضمونة وقت التجميع، مش تعديل بعدين */
function homeJoin(list) {
  const parts = (list || []).map((x) => String(x == null ? '' : x).trim()).filter(Boolean).map((x) => (/[.!?؟]$/.test(x) ? x : x + '.'));
  return parts.join(' ');
}
function homeSkillLast(k) {
  const st = (S.sk && S.sk[k]) || null;
  return st && st.last ? st.last : 0;
}
function homeDueN() { try { return dueWords().length; } catch (e) { return 0; } }
function homeMistakeN() { try { return bookCount(); } catch (e) { return 0; } }

/* اختيار خطوة واحدة للنهاردة، مع سبب بالعربي */
function homeNext() {
  const due = homeDueN();
  const mis = homeMistakeN();
  const todayN = S.days[todayKey()] || 0;
  if (due >= 5) return { go: 'review', fresh: 1, ic: 'brain', t: 'راجع ' + cnt(Math.min(due, 20), 'word'), why: 'عندك ' + cnt(due, 'word') + ' مستحقة النهاردة. المراجعة هي اللي بتثبّت اللي اتعلمته، ولو سيبتها بترجع تنسى.' };
  if (mis >= 3) return { go: 'book', ic: 'check', t: 'كرّر غلطاتك', why: homeJoin(['فيه ' + cnt(mis, 'word') + ' بتغلط فيها', 'كل كلمة تطلع منها بعد ٣ إجابات صح ورا بعض']) };
  /* أضعف مهارة بنسبة صح حقيقية تيجي قبل أي حاجة تانية */
  let wk = null;
  try {
    Object.keys(SKMETA).forEach((k) => {
      const st = (S.sk && S.sk[k]) || {};
      if (!st.n || st.n < 5) return;
      const acc = Math.round(((st.ok || 0) / st.n) * 100);
      if (acc < 65 && (!wk || acc < wk.acc)) wk = { k: k, acc: acc };
    });
  } catch (e) {}
  if (wk) return { sk: wk.k, ic: 'bolt', t: 'اشتغل على ' + SKMETA[wk.k].name, why: homeJoin(['دقتك في ' + SKMETA[wk.k].name + ' ' + fmt(wk.acc) + '٪ — أقل مهارة عندك', 'درس واحد النهاردة بيرفعها']) };
  const order = ['grammar', 'listen', 'speak', 'read', 'write', 'pron', 'word'];
  let best = null;
  order.forEach((k) => {
    const st = (S.sk && S.sk[k]) || {};
    const n = st.done || 0;
    const last = homeSkillLast(k);
    const score = (n * 1000) + (last || 0);
    if (!best || score < best.score) best = { k: k, score: score, n: n };
  });
  if (best && best.n < 3) {
    const nm = (typeof SKMETA !== 'undefined' && SKMETA[best.k]) ? SKMETA[best.k].name : 'المهارات';
    return { sk: best.k, ic: 'play', t: 'ابدأ درس ' + nm, why: homeJoin(['دي أقل مهارة اتشغلت عليها (' + cnt(best.n, 'lesson') + ')', 'عشر دقايق فيها هتوازن مستواك']) };
  }
  if (todayN < S.goal) return { go: 'words', ic: 'layers', t: 'اتعلم كلمات جديدة', why: homeJoin(['لسه ' + cnt(Math.max(0, S.goal - todayN), 'word') + ' على هدف النهاردة']) };
  return { go: 'talk', ic: 'play', t: 'اتكلم ٣ دقايق', why: homeJoin(['هدف النهاردة خلص', 'أحسن حاجة بعد كده إنك تستخدم اللي اتعلمته في كلام حقيقي']) };
}

/* قراءة قصيرة لآخر جلسة من أرقامه الحقيقية */
function homeRead() {
  const todayN = S.days[todayKey()] || 0;
  const learned = Object.keys(S.words).length;
  const due = homeDueN();
  const mis = homeMistakeN();
  let weak = null, strong = null;
  if (typeof SKMETA !== 'undefined') {
    Object.keys(SKMETA).forEach((k) => {
      const st = (S.sk && S.sk[k]) || {};
      if (!st.n) return;
      const acc = Math.round(((st.ok || 0) / st.n) * 100);
      if (!weak || acc < weak.acc) weak = { k: k, acc: acc };
      if (!strong || acc > strong.acc) strong = { k: k, acc: acc };
    });
  }
  const bits = [];
  if (todayN > 0) bits.push('النهاردة اشتغلت على ' + cnt(todayN, 'word') + (S.streak > 1 ? ' والستريك بقى ' + cnt(S.streak, 'day') : '') + '.');
  else bits.push('لسه مبدأتش النهاردة — أول خطوة صغيرة تكفي.');
  if (strong && strong.acc >= 70) bits.push('أقوى حاجة عندك ' + SKMETA[strong.k].name + ' (' + fmt(strong.acc) + '٪ صح).');
  if (weak && weak.acc < 70) bits.push('اللي محتاج شغل: ' + SKMETA[weak.k].name + ' (' + fmt(weak.acc) + '٪).');
  if (mis) bits.push('فيه ' + cnt(mis, 'word') + ' في دفتر الأخطاء.');
  if (due) bits.push(cnt(due, 'word') + ' مستحقة مراجعة.');
  if (learned) bits.push('المحصلة: ' + cnt(learned, 'word') + ' بدأت تحفظها.');
  return homeJoin(bits);
}

/* اسأل أي حاجة من الرئيسية */
let HA = null;
function homeAsk(q) {
  const t = String(q || '').trim().slice(0, 200);
  if (!t) return;
  HA = { q: t, a: null, busy: true };
  render();
  let cached = null;
  try { cached = localStorage.getItem('a1ask:' + t.toLowerCase()); } catch (e) { failNote('المساعد', e); }
  if (cached) { HA = { q: t, a: cached, busy: false, cached: true }; render(); return; }
  if (!aiOnline()) { HA = { q: t, a: 'محتاج نت عشان أجاوب على الأسئلة. التصحيح في الدروس شغال أوفلاين عادي.', busy: false, off: true }; render(); return; }
  const msg = 'Student question (Egyptian A1 beginner): ' + t + '\nAnswer in short Egyptian colloquial Arabic, max 40 words. English only for example words, inside quotes.';
  aiQueue(() => aiCall(coachMsgs(msg), { timeout: 15000 }), 1)
    .then((raw) => {
      const clean = String(raw || '').replace(/```/g, '').trim().slice(0, 400);
      const ok = aiArOk(clean, 20);
      const ans = ok ? clean : aiRulesFix(t).why;
      try { if (ok) aiCacheSet('a1ask:' + t.toLowerCase(), ans); } catch (e) { failNote('المساعد', e); }
      HA = { q: t, a: ans, busy: false };
      render();
    })
    .catch(() => {
      /* مفيش موديل: بنجاوب من قواعد المنصة نفسها — مفيش «مش قادر» */
      let loc = '';
      try { loc = String((aiRulesFix(t) || {}).why || '').trim(); } catch (e) {}
      HA = { q: t, a: loc || 'السؤال ده محتاج نت. جرّب تسألني عن كلمة من درسك، والشرح المكتوب في الدرس شغال أوفلاين.', busy: false };
      render();
    });
}

function homeTodayCard() {
  const n = homeNext();
  const act = n.sk ? `data-sklesson="${n.sk}:${n.skFirst || ''}" data-skstart="${n.sk}"` : `data-go="${n.go}"${n.fresh ? ' data-fresh="1"' : ''}`;
  const btn = n.sk
    ? `<button class="btn primary full" style="margin-top:11px;padding:16px;font-size:15.5px" data-skgo="${n.sk}">${ico(n.ic, 16)} ${bdi(n.t)}</button>`
    : `<button class="btn primary full" style="margin-top:11px;padding:16px;font-size:15.5px" ${act}>${ico(n.ic, 16)} ${bdi(n.t)}</button>`;
  return `<div class="card todaycard" style="padding:16px;margin-bottom:14px;border-color:rgba(139,124,255,.35);background:linear-gradient(160deg,rgba(139,124,255,.12),rgba(45,225,168,.06))">
    <div class="between"><b style="font-size:13.5px">النهاردة</b><span class="kbd">خطوة واحدة</span></div>
    <p class="sub" style="margin-top:7px;line-height:1.85">${bdi(n.why)}</p>
    ${btn}
  </div>`;
}

function homeReadCard() {
  return `<div class="card" style="padding:14px;margin-top:12px">
    <div class="between"><b style="font-size:13px">آخر جلسة</b><span class="kbd">من أرقامك</span></div>
    <p class="sub" style="margin-top:6px;line-height:1.85">${bdi(homeRead())}</p>
  </div>`;
}

/* محادثة حرّة من الرئيسية بضغطة واحدة */
function homeTalkStart(text) {
  TALK = { t: { ar: 'محادثة حرة', words: 'everyday English' }, msgs: [], busy: false, end: null, typed: '', err: null, from: 'home' };
  go('talk');
  const t = String(text || '').trim();
  if (t) {
    setTimeout(() => {
      const el = document.getElementById('talkIn');
      if (el) { el.value = t; el.dispatchEvent(new Event('input')); }
      talkSend();
    }, 80);
  }
}
function homeTalkCard() {
  const sr = (typeof aiSR === 'function') ? aiSR() : null;
  return `<div class="card" style="padding:14px;margin-top:12px;border-color:rgba(45,225,168,.35);background:linear-gradient(160deg,rgba(45,225,168,.10),rgba(139,124,255,.05))">
    <div class="between"><b style="font-size:13px">اتكلم مع المدرّب</b><span class="kbd">محادثة حرّة</span></div>
    <p class="sub" style="margin-top:5px">اكتب أو اتكلم إنجليزي بسيط، والمدرّب يرد عليك. التصحيح في الآخر.</p>
    <div class="talkbar" style="margin-top:9px">
      ${sr ? `<button class="btn ghost" style="padding:14px 16px" data-hometalkmic="1" aria-label="اتكلم">${ico('vol', 16)}</button>` : ''}
      <input id="homeTalkIn" class="dictin en" dir="ltr" placeholder="Say something in English…">
      <button class="btn primary" data-hometalk="1" style="padding:14px 18px">${ico('chev', 16)}</button>
    </div>
  </div>`;
}
function homeAskCard() {
  const a = HA;
  return `<div class="card" style="padding:14px;margin-top:12px">
    <div class="between"><b style="font-size:13px">اسأل أي حاجة</b><span class="kbd">كلمة أو قاعدة</span></div>
    <div class="talkbar" style="margin-top:9px">
      <input id="homeAskIn" class="dictin" dir="auto" placeholder="مثال: إمتى أستخدم «the»؟" value="${a ? String(a.q).replace(/"/g, '&quot;') : ''}">
      <button class="btn primary" data-homeask="1" style="padding:14px 18px">${ico('chev', 16)}</button>
    </div>
    ${a && a.busy ? `<p class="kbd" style="margin-top:8px">بفكر…</p>` : ''}
    ${a && a.a ? `<div class="fb" style="margin-top:9px;background:var(--surface2);border:1px solid var(--line);color:var(--ink)"><b style="font-size:12px">الجواب</b><span class="fbline" style="line-height:1.9">${bdi(a.a)}</span></div>` : ''}
  </div>`;
}

/* حركة مربوطة باللي عمله: الرقم بيعدّ لفوق والستريك بينبض لما يفتح الرئيسية */
function homeAnimate() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = document.querySelector('.ring .val b');
    const target = +(S.days[todayKey()] || 0);
    if (el && target > 0) {
      const t0 = performance.now(), dur = 620;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 2))));
        if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(target);
      };
      requestAnimationFrame(step);
    }
    document.querySelectorAll('.chip').forEach((c) => { if (c.textContent.indexOf('يوم') > -1) c.classList.add('pop'); });
    const tc = document.querySelector('.todaycard'); if (tc) tc.classList.add('pop');
  } catch (e) {}
}
/* ================= قصص القراءة المولّدة خلف بوابة تحقق ================= */
/* كل قصة بتتولد من كلمات وتراكيب اتعلمها، وكل جملة بتعدي على بوابة: إنجليزي سليم + مفردات مسموحة.
   لو فشلت مرتين، بنرجع لقصة مكتوبة جاهزة. وكل قصة بتتكاش على الجهاز فبتفضل شغالة أوفلاين. */

const GS_ALLOW = ('together class lesson book bag pen pen food friend friends family mother father brother sister home house school work city street car bus tree cat dog sun water tea milk bread egg rice happy sad big small fast slow new old young easy hard nice good bad many some all day days week year today tomorrow yesterday morning evening night time name names student teacher man woman boy girl thing things place people word words english story read reads reading write writes wrote give gives gave take takes took put puts see sees saw look looks go goes come comes talk talks told say says said play plays like likes want wants need needs help helps live lives work works study studies learn learns sit sits stand stands open opens close closes start starts finish finishes clean cleans cook cooks walk walks run runs swim swims ali sara omar mona tom anna nour ahmed sam john maria youssef in on at to of for with from by about after before under over into out up down near hey hi hello goodbye bye thanks thank sorry ok okay oh wow sure maybe please excuse welcome back a an the is are am was were be been being he she it they we you i me him her them us my your his its their our this that these those and but or so because if when while then than also too very not no yes do does did done have has had can could will would should may might must there here what who where why how which one two three four five six seven eight nine ten first next last all some any many much more most other another each every both few little big small good bad new old nice happy sad hot cold long short high low young easy hard right wrong same different only just still even well again now today tomorrow yesterday morning afternoon evening night day days week month year time times hour minute thing things people person man woman boy girl friend friends family mother father brother sister son daughter school class teacher student work home house room city country car bus train food water tea coffee bread milk apple egg rice book books word words name names english arabic language story question answer help please thanks thank hello hi bye good morning night money shop market street road door window table chair phone computer music game games sport sports football play plays playing go goes going went come comes came get gets got make makes made take takes took give gives gave see sees saw look looks looked want wants wanted need needs needed like likes liked love loves loved eat eats ate drink drinks drank read reads sleep sleeps slept walk walks walked run runs ran sit sits sat stand stands stood open opens opened close closes closed start starts started finish finishes finished work works worked live lives lived study studies studied learn learns learned know knows knew think thinks thought say says said tell tells told speak speaks spoke listen listens listened watch watches watched wash washes washed buy buys bought sell sells sold pay pays paid find finds found use uses used try tries tried ask asks asked answer answers answered help helps helped call calls called show shows showed turn turns turned put puts put keep keeps kept leave leaves left meet meets met travel travels travelled visit visits visited want wants wanted clean cleans cleaned cook cooks cooked drive drives drove ride rides rode fly flies flew swim swims swam sing sings sang dance dances danced draw draws drew write writes wrote').split(/\s+/);

function gsVocab() {
  const set = {};
  GS_ALLOW.forEach((w) => { set[w] = 1; });
  try {
    Object.keys(S.words || {}).forEach((id) => { const w = BYID[id]; if (w && w.en) String(w.en).toLowerCase().split(/[^a-z']+/).forEach((t) => { if (t) set[t] = 1; }); });
    UNITS.slice(0, 3).forEach((u) => { unitWords(u).forEach((w) => { if (w && w.en) String(w.en).toLowerCase().split(/[^a-z']+/).forEach((t) => { if (t) set[t] = 1; }); }); });
    UNITS.forEach((u) => {
      const st = uState(u.id);
      if (!(st && (st.done || st.passed))) return;
      unitWords(u).forEach((w) => { if (w && w.en) String(w.en).toLowerCase().split(/[^a-z']+/).forEach((t) => { if (t) set[t] = 1; }); });
    });
  } catch (e) {}
  return set;
}
function gsVocabList(max) {
  const set = gsVocab();
  const out = [];
  Object.keys(set).forEach((w) => { if (GS_ALLOW.indexOf(w) < 0 && out.length < (max || 40)) out.push(w); });
  return out;
}
function gsTokOk(t, set) {
  const w = String(t || '').toLowerCase().replace(/[^a-z']/g, '');
  if (!w) return true;
  if (set[w]) return true;
  if (w.length > 3 && /s$/.test(w) && set[w.slice(0, -1)]) return true;
  if (w.length > 4 && /es$/.test(w) && set[w.slice(0, -2)]) return true;
  if (w.length > 4 && /ed$/.test(w) && (set[w.slice(0, -2)] || set[w.slice(0, -1)])) return true;
  if (w.length > 5 && /ing$/.test(w) && (set[w.slice(0, -3)] || set[w.slice(0, -3) + 'e'])) return true;
  if (w.length > 4 && /ies$/.test(w) && set[w.slice(0, -3) + 'y']) return true;
  if (/^[0-9]+$/.test(w)) return true;
  return false;
}
const GS_PEOPLE = ('student teacher friend man woman boy girl mother father brother sister son daughter family people person ali sara omar mona tom anna nour ahmed sam john maria youssef').split(/\s+/);
const GS_ACTION = ('reads read gives gave goes went talks talked plays played eats ate drinks drank walks walked runs ran opens opened closes closed starts started finishes finished helps helped buys bought writes wrote sees saw takes took puts comes came sits sat stands stood cleans cleaned cooks cooked swims swam sings sang dances danced draws drew learns learned studies studied meets met visits visited washes washed carries carried travels travelled watches watched makes made gets got finds found sends sent brings brought tells told says said speaks spoke listens listened turns turned shows showed').split(/\s+/);
const GS_ADVANCED = ('understand understands understood meaning realize realized actually however therefore although moreover furthermore nevertheless consequently thus hence whereas regarding concerning various numerous significant essential crucial vital utilize utilized facilitate demonstrate approximately additionally specifically particularly especially basically generally typically usually frequently occasionally rarely hardly scarcely').split(/\s+/);
const GS_STOP = ('a an the is are am was were be been and but or so in on at to of for with from by my your his her its their our this that these those i you he she it we they very not can do does did there here what who where when why how which').split(/\s+/);
function gsContentSet(line) {
  const out = {};
  String(line).toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).forEach((w) => { if (w && GS_STOP.indexOf(w) < 0) out[w] = 1; });
  return out;
}
/* تماسك: كل جملة لازم تشترك في كلمة مع اللي قبلها */
function gsCohesion(lines) {
  if (lines.length < 2) return 0;
  const PRON = /^(he|she|it|they|this|that|these|those|his|her|their|its)\b/i;
  let links = 0;
  for (let i = 1; i < lines.length; i++) {
    const cur = gsContentSet(lines[i]);
    let shared = false;
    for (let j = 0; j < i; j++) {
      const prev = gsContentSet(lines[j]);
      Object.keys(cur).forEach((w) => { if (prev[w]) shared = true; });
    }
    if (shared || PRON.test(String(lines[i]).trim())) links++;
  }
  return links / (lines.length - 1);
}
/* فحص الاستبدال: حط الإجابة الصح في أول السؤال واقرا الجملة */
function gsSubCheck(q) {
  const qt = String(q.q || '').trim();
  const ans = String(q.opts[q.a] || '').trim();
  if (!/^(who|what|where|when|why|how|which|is|are|am|can|will)\b/i.test(qt)) return { ok: false, why: 'q-form' };
  /* أسئلة do/does/did: الاستبدال بيتبني بترتيب الجملة الصح (فاعل + فعل + الإجابة) */
  const dm = qt.match(/^(what|who|where|when|which)\s+(does|do|did)\s+([A-Za-z]+)\s+([A-Za-z]+)\s*\??$/i);
  if (dm) {
    const subj = dm[3], verb = dm[4].toLowerCase();
    const v2 = dm[2].toLowerCase() === 'does' ? ai3rd(verb) : (/did/i.test(dm[2]) ? (/e$/.test(verb) ? verb + 'd' : verb + 'ed') : verb);
    const sent = subj.charAt(0).toUpperCase() + subj.slice(1) + ' ' + v2 + ' ' + ans.replace(/^\.+/, '') + '.';
    const rr = aiRulesFix(sent);
    if (!rr.ok) return { ok: false, why: 'sub-do:' + sent };
    return { ok: true, sub: sent };
  }
  if (/\b(do|does|did)\b/i.test(qt)) return { ok: false, why: 'do-support-shape' };
  if (/^(he|she|it|they|we|i|you|him|her|them)$/i.test(ans)) return { ok: false, why: 'pronoun-answer' };
  if (!ans || ans.length > 24) return { ok: false, why: 'answer-len' };
  let rest = qt.replace(/\?+$/, '').replace(/^(who|what|where|when|why|how|which)\s+/i, '');
  const sub = (ans + ' ' + rest).replace(/\s+/g, ' ').trim();
  const sent = sub.charAt(0).toUpperCase() + sub.slice(1) + '.';
  const r = aiRulesFix(sent);
  if (!r.ok) return { ok: false, why: 'sub-grammar:' + (r.items || []).join(',') + ':' + sent };
  if (!/[A-Za-z]{3,}/.test(rest)) return { ok: false, why: 'q-empty' };
  return { ok: true, sub: sent };
}

/* بوابة التحقق: بترجع {ok, why} */
function gsCheck(story) {
  if (!story || typeof story !== 'object') return { ok: false, why: 'no-json' };
  const lines = Array.isArray(story.lines) ? story.lines.filter((l) => String(l || '').trim()) : [];
  if (lines.length < 4 || lines.length > 8) return { ok: false, why: 'lines-count' };
  const set = gsVocab();
  for (let i = 0; i < lines.length; i++) {
    const s = String(lines[i]).trim();
    if (!/^[A-Za-z0-9 ,.!?'"\-]+$/.test(s)) return { ok: false, why: 'chars:' + i };
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length < 3 || words.length > 12) return { ok: false, why: 'len:' + i };
    const bad = words.filter((w) => !gsTokOk(w, set));
    if (bad.length) return { ok: false, why: 'vocab:' + bad.slice(0, 3).join('/') };
    const r = aiRulesFix(s);
    if (!r.ok) return { ok: false, why: 'grammar:' + (r.items || []).join(',') + ':' + i };
  }
  if (lines.some((l) => /^(hello|hi|hey|goodbye|bye|thank you|thanks|happy birthday)\b/i.test(String(l).trim()))) return { ok: false, why: 'greeting-line' };
  const coh = gsCohesion(lines);
  if (coh < 0.5) return { ok: false, why: 'cohesion:' + Math.round(coh * 100) + '%' };
  /* لازم حاجة تحصل: جملة فيها فعل حدث مش مجرد وصف */
  const hasEvent = lines.some((l) => String(l).toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).some((w) => GS_ACTION.indexOf(w) > -1));
  if (!hasEvent) return { ok: false, why: 'no-event' };
  /* سقف A1: كلمات متقدمة مرفوضة */
  for (let i = 0; i < lines.length; i++) {
    const adv = String(lines[i]).toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => GS_ADVANCED.indexOf(w) > -1);
    if (adv.length) return { ok: false, why: 'above-level:' + adv[0] };
  }
  const qs = Array.isArray(story.questions) ? story.questions : [];
  for (const q of qs) {
    if (!q || !q.q || !Array.isArray(q.opts) || q.opts.length < 3) return { ok: false, why: 'q-shape' };
    if (typeof q.a !== 'number' || q.a < 0 || q.a >= q.opts.length) return { ok: false, why: 'q-answer' };
    if (!/^[A-Za-z0-9 ,.!?'"\-]+$/.test(String(q.q))) return { ok: false, why: 'q-chars' };
    const sub = gsSubCheck(q);
    if (!sub.ok) return { ok: false, why: 'sub:' + sub.why };
    /* who/what لازم يطابقوا نوع الإجابة */
    const ansW = String(q.opts[q.a] || '').toLowerCase().replace(/[^a-z ]/g, '').trim();
    const isPerson = GS_PEOPLE.indexOf(ansW) > -1 || GS_PEOPLE.some((p) => ansW.split(' ').indexOf(p) > -1);
    const qw = (String(q.q).match(/^(who|what)\b/i) || [''])[0].toLowerCase();
    if (qw === 'what' && isPerson) return { ok: false, why: 'what-for-person' };
    if (qw === 'who' && !isPerson) return { ok: false, why: 'who-for-thing' };
  }
  return { ok: true, why: 'ok' };
}
function gsKey() {
  let n = 0;
  try { n = passedCount(); } catch (e) {}
  return 'a1story:v1:' + String(n) + ':' + String(gsVocabList(40).length);
}
function gsCached() {
  try { const raw = localStorage.getItem(gsKey()); if (!raw) return null; const o = JSON.parse(raw); return o && o.lines ? o : null; } catch (e) { return null; }
}
function gsSave(story) {
  try { localStorage.setItem(gsKey(), JSON.stringify({ title: story.title || '', lines: story.lines, questions: story.questions || [], at: Date.now() })); } catch (e) {}
}
function gsFallback() {
  return { title: 'My day', lines: ['My name is Ali.', 'I am a student.', 'I go to school every day.', 'I like English.', 'My friend is happy.'], questions: [{ q: 'Who is a student?', opts: ['Ali', 'Sara', 'Omar'], a: 0 }], fixed: true };
}
function gsFallbackOld() {
  try {
    if (typeof STORY !== 'undefined' && STORY && STORY.length) {
      const ep = STORY[Math.min(STORY.length - 1, 0)];
      const txt = (ep.lines || ep.text || ep.body || '').toString();
      const arr = Array.isArray(ep.lines) ? ep.lines : String(txt).split(/(?<=[.!?])\s+/).filter(Boolean);
      if (arr.length >= 3) return { title: ep.title || 'قصة', lines: arr.slice(0, 6), questions: ep.qs || ep.questions || [], fixed: true };
    }
  } catch (e) {}
  return { title: 'My day', lines: ['I am a student.', 'I go to school every day.', 'I like English.', 'My friend is happy.', 'We play football.'], questions: [], fixed: true };
}
let GST = null, GST_TIMER = null;
function gsPlan() {
  const plans = [
    { t: 'a student at school', w: ['student', 'school', 'friend', 'happy', 'book'] },
    { t: 'a girl and her family at home', w: ['family', 'mother', 'house', 'happy', 'tea'] },
    { t: 'a man going to work', w: ['work', 'morning', 'bus', 'home', 'tired'] }
  ];
  let i = 0;
  try { i = Math.floor(Date.now() / 864e5) % plans.length; } catch (e) {}
  return plans[i];
}
function gsPrompt(bad) {
  const words = gsVocabList(40).join(', ');
  const plan = gsPlan();
  return 'Write ONE very short A1 English story about ' + plan.t + '. Use at least four of these words: ' + plan.w.join(', ') + '.\nUse ONLY these words (plus: a, an, the, is, are, am, and, in, on, at, to, my, he, she, it, they, we, you, I, very, not, can): ' + words +
    (bad && bad.length ? '\nDo NOT use these words at all: ' + bad.join(', ') + '.' : '') +
    '\nIt must be ONE small story about ONE person: who he is, where he is, what happens, and what changes at the end. The sentences must connect to each other (same person, same place, time order).' +
    '\nIf you need a person, use only one of these names: Ali, Sara, Omar, Mona, Tom, Anna.' +
    '\nEvery question asks about ONE subject taken word-for-word from the story: if that subject is a person the question must start with "Who", and if it is a thing it must start with "What". Never "What" for a person, never "Who" for a thing, and the correct answer must be that exact word. Use very simple A1 words only: no words like understand, meaning, however, actually.' +
    '\nAt least one sentence must be something happening (someone reads, goes, gives, plays...), not only descriptions.' +
    '\nRules: 5 sentences, each 4 to 8 words, present simple only, capital letter and full stop in every sentence. No greetings, no "thank you", no "happy birthday", no "goodbye".' +
    '\nThen 2 questions about the story, using is/are or who/what + is only (never do/does/did). Each question must read as a real question and its correct answer must make a full correct sentence when you put it at the start of the question. Never use he/she/it/they/we/I as an answer.' +
    '\nReply ONLY with JSON: {"title":"3 words","lines":["sentence","sentence","sentence","sentence","sentence"],"questions":[{"q":"...","opts":["a","b","c"],"a":0}]}';
}
function gsStart(force) {
  const cached = force ? null : gsCached();
  if (cached) { GST = { story: cached, state: 'ok', cached: true }; if (!route || route.name !== 'genstory') go('genstory'); return; }
  GST = { story: null, state: 'busy', tries: 0 };
  /* سقف زمني: لو التوليد علّق، ما نسيبهوش «بيجهز» للأبد */
  try { clearTimeout(GST_TIMER); } catch (e2) {}
  GST_TIMER = setTimeout(() => {
    try { if (GST && GST.state === 'busy') { GST = { story: gsFallback(), state: 'ok', fallback: true }; render(); } } catch (e2) {}
  }, 10000);
  if (!route || route.name !== 'genstory') go('genstory');
  gsTry(0);
}
function gsTry(n, bad) {
  const prompt = gsPrompt(bad);
  aiQueue(() => aiCall([{ role: 'system', content: 'You write extremely simple A1 English for beginners. Reply with JSON only.' }, { role: 'user', content: prompt }], { expect: 'json', timeout: 15000 }), 1)
    .then((raw) => {
      const j = aiParseJson(raw);
      const chk = gsCheck(j);
      if (chk.ok) {
        const st = { title: String(j.title || '').slice(0, 60), lines: j.lines.map((l) => String(l).trim()), questions: (j.questions || []).slice(0, 2) };
        gsSave(st);
        GST = { story: st, state: 'ok', thin: gsVocabList(40).length < 20 };
        render();
        return;
      }
      const m = /^vocab:(.+)$/.exec(String(chk.why || ''));
      const bad2 = m ? m[1].split('/').filter(Boolean) : (bad || []);
      if (n < 2) { gsTry(n + 1, bad2); return; }
      GST = { story: gsFallback(), state: 'ok', fallback: true };
      render();
    })
    .catch(() => {
      if (n < 2) { gsTry(n + 1, bad); return; }
      GST = { story: gsFallback(), state: 'ok', fallback: true };
      render();
    });
}
function screenGenStory() {
  const head = `<div class="between" style="margin-bottom:6px"><button class="backbtn" data-skgo="read">${ico('chev', 15)} القراءة</button><span class="kbd">قصة على مستواك</span></div>`;
  if (!GST || GST.state === 'busy') {
    return `<div class="screen">${head}
      <div class="card" style="padding:20px;margin-top:8px;text-align:center">
        <span class="wico" style="width:52px;height:52px;margin:0 auto">${ico('book', 24)}</span>
        <p class="h1" style="font-size:18px;margin-top:10px">بكتبلك قصة جديدة</p>
        <p class="sub" style="margin-top:6px">من الكلمات اللي اتعلمتها انت. ثانية واحدة…</p>
      </div></div>`;
  }
  const st = GST.story;
  return `<div class="screen">${head}
    <div class="card" style="padding:16px;margin-top:8px">
      <b style="font-size:15px">${bdi(st.title || 'قصة')}</b>
      <p class="storytx" dir="ltr" style="margin-top:10px">${st.lines.map((l) => tapText(l, [])).join(' ')}</p>
      ${GST.fallback ? `<p class="kbd" style="margin-top:8px">قصة من المكتبة (النسخة المولّدة مش متاحة دلوقتي).</p>` : ''}
      ${GST.thin ? `<p class="kbd" style="margin-top:8px">القصة دي مبنية على كلمات أول ٣ وحدات — كل ما تخلص وحدات أكتر، القصص تبقى أغنى.</p>` : ''}
      ${GST.cached ? `<p class="kbd" style="margin-top:8px">محفوظة على جهازك — بتفتح أوفلاين.</p>` : ''}
    </div>
    ${(st.questions || []).map((q, qi) => {
      const ansMap = GST.ans || {};
      const pick = (ansMap[qi] === undefined || ansMap[qi] === null) ? null : +ansMap[qi];
      const answered = pick !== null;
      const right = answered && pick === q.a;
      return `<div class="card" style="padding:14px;margin-top:10px">
      <b style="font-size:13.5px" dir="ltr">${escH(q.q || '')}</b>
      <div class="opts" style="margin-top:8px">${(q.opts || []).map((o, oi) => {
        const cls = answered ? (oi === q.a ? 'ok' : oi === pick ? 'bad' : '') : '';
        return `<button class="opt ${cls}" data-gsopt="${qi}:${oi}" dir="auto" ${answered ? 'disabled' : ''}>${escH(o)}</button>`;
      }).join('')}</div>
      ${answered ? `<div class="fb ${right ? 'ok' : 'bad'}"><b>${right ? 'صح ✓' : 'غلط'}</b>${right ? '' : `<span class="fbline">${bdi('الصح: ' + String((q.opts || [])[q.a] || ''), true)}</span>`}</div>` : ''}
    </div>`;
    }).join('')}
    ${(st.questions || []).length && (st.questions || []).every((q, qi) => GST.ans && GST.ans[qi] !== undefined) ? `<div class="fb ok" style="margin-top:10px"><b>خلصت أسئلة القصة ✓</b></div>` : ''}
    <button class="btn ghost full" style="margin-top:10px;padding:12px" data-gsnew="1">قصة تانية</button>
  </div>`;
}
/* ================= مدرّب الإعدادات: بيحوّل كلامه لتغييرات حقيقية ================= */
/* ٣ مستويات، والشاشة بتقول دايماً هو في أنهي واحد:
   ١) إعدادات بتتطبق فورًا وبتتحفظ (شغالة أوفلاين بمُحلّل قواعد).
   ٢) حاجات بيعملها المدرّب في اللحظة (قصة جديدة / موضوع محادثة / شرح قاعدة).
   ٣) حاجات محتاجة المنصة نفسها تتغير — بتتسجل في «مطلوبات» ومش بنقول «تم». */

const SC_SECTIONS = { story: 'القصص', dict: 'الإملاء', talk: 'المحادثة', ask: 'اسأل أي حاجة' };
const SC_SKILLS = { word: 'المفردات', grammar: 'القواعد', listen: 'الاستماع', read: 'القراءة', write: 'الكتابة', pron: 'النطق', speak: 'التحدث' };
const SC_CAPS = {
  has: ['دروس في ٧ مهارات (٢٧٠ درس)', 'تصحيح إنتاجك بالقواعد + شرح من المدرّب', 'محادثة حرّة مع المدرّب', 'قصص قراءة مولّدة على مستواك', 'مراجعة متباعدة مرتبة بأخطائك', 'دفتر أخطاء', 'تقدم ومستويات', 'شغل أوفلاين كامل'],
  missing: ['مزامنة بين الأجهزة (مرفوض من صاحب المنصة)', 'حساب مستخدم', 'امتحانات شهادة معتمدة', 'صور داخل الدروس']
};
function scState() { if (!S.sc) S.sc = { wants: [] }; if (!S.sc.wants) S.sc.wants = []; return S.sc; }
function scSettings() {
  return {
    goal: S.goal, review: (S.revN || 20), session: plan().min, focus: S.focus || null, topic: S.talkTopic || null,
    off: Object.keys(S.off || {}).filter((k) => S.off[k])
  };
}
function scLine(t) { return { t: String(t || ''), at: Date.now() }; }
/* تحية أو كلام عابر — بيرد ترحيب، ومش بيتسجل في «مطلوبات» */
const SC_GREET = /^(اهلا|أهلا|هلا|هاي|هالو|السلام|سلام|صباح|مساء|ازيك|إزيك|عامل ايه|اخبارك|شكرا|شكرًا|تسلم|تمام|ماشي|اوك|أوك|ok|hi|hello)/i;
/* «مطلوبات» للطلبات الحقيقية بس: طلب تغيير في المنصة */
function scIsChangeAsk(t) {
  return /(عايز|عاوز|محتاج|محتاجين|ممكن|ياريت|ضيف|ضيفوا|زودوا|شيلوا|غيّروا|غيروا|خلّي|خلي|اعملوا|ميزة|خاصية|feature)/.test(String(t || ''));
}
const SC_HELP = 'أهلاً بيك 👋 أنا المدرّب. أقدر أظبط هدفك اليومي، طول الجلسة، تركيزك على مهارة، موضوع المحادثة، وأقفل/أفتح أقسام — جرّب: «قلّل الكلمات» أو «ركّز على القواعد».';
let SC = { msgs: [], busy: false };

/* ---- المستوى الأول: مُحلّل قواعد أوفلاين ---- */
function scNorm(t) { return String(t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/\s+/g, ' ').trim(); }
function scParse(text) {
  const t = scNorm(text);
  if (!t) return null;
  const has = (re) => re.test(t);
  const num = (t.match(/[0-9٠-٩]+/) || [''])[0];
  const toN = (x) => x ? Number(String(x).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) : null;
  if (SC_GREET.test(t) && t.length <= 22) return { action: 'hello' };
  if (has(/انت شغال|بتعمل ايه|بتعمل إيه|المنصة دي فيها ايه|المنصة فيها ايه|امكانيات|إمكانيات/)) return { action: 'capability' };
  if (has(/قصة/) && has(/جديد|جديدة|تانية|اعمل|اعملي|ولد/)) return { action: 'story_new' };
  if (has(/موضوع/) && has(/غير|بدل|جديد/)) {
    let m = t.replace(/^.*?موضوع\s*/, '').replace(/^(المحادثة|محادثة|يكون|عن|الي|إلى)\s*/g, '').trim();
    return { action: 'talk_topic', value: (m || 'موضوع جديد').slice(0, 40) };
  }
  if (has(/ركز|اهتم|أركز|خصص/) ) {
    for (const k in SC_SKILLS) if (t.indexOf(SC_SKILLS[k]) > -1) return { action: 'focus_skill', value: k };
    if (has(/بلاش تركيز|شيل التركيز|الكل/)) return { action: 'focus_skill', value: null };
  }
  for (const k in SC_SECTIONS) {
    if (t.indexOf(SC_SECTIONS[k]) > -1 || (k === 'talk' && has(/محادث/)) || (k === 'story' && has(/قصص|قصة/)) || (k === 'dict' && has(/املاء|إملاء/))) {
      if (has(/قفل|اقفل|أقفل|شيل|اخفي|أخفي|بلاش/)) return { action: 'section_off', value: k };
      if (has(/شغل|شغّل|فتح|أفتح|ظهر|أظهر/)) return { action: 'section_on', value: k };
    }
  }
  if (has(/مراجع/)) {
    const n = toN(num);
    if (n) return { action: 'review_set', value: n };
    if (has(/قلل|أقل|خفف/)) return { action: 'review_set', value: Math.max(5, (S.revN || 20) - 5) };
    if (has(/زود|أكتر|اكتر|ارفع/)) return { action: 'review_set', value: Math.min(30, (S.revN || 20) + 5) };
  }
  if (has(/دقيق|وقت|جلسة/)) {
    const n = toN(num);
    if (n !== null && [0, 10, 20, 30].indexOf(n) > -1) return { action: 'session_min', value: n };
    if (has(/قلل|أقل|خفف/)) return { action: 'session_min', value: Math.max(0, plan().min === 30 ? 20 : plan().min === 20 ? 10 : 0) };
    if (has(/زود|أكتر|اكتر|ارفع/)) return { action: 'session_min', value: Math.min(30, plan().min === 0 ? 10 : plan().min + 10) };
  }
  if (has(/كلم|كلمات|مفردات|هدف/)) {
    const n = toN(num);
    if (n) return { action: 'goal_set', value: Math.max(5, Math.min(60, n)) };
    if (has(/قلل|أقل|خفف/)) return { action: 'goal_set', value: Math.max(5, S.goal - 5) };
    if (has(/زود|أكتر|اكتر|ارفع/)) return { action: 'goal_set', value: Math.min(60, S.goal + 5) };
  }
  return null;
}

/* ---- تنفيذ: بيرجع نص تأكيد فيه الأرقام الحقيقية ---- */
function scApply(it) {
  const before = scSettings();
  if (!it || !it.action) return null;
  switch (it.action) {
    case 'goal_set': {
      const v = Math.max(5, Math.min(60, +it.value || S.goal));
      S.goal = v; save();
      return { tier: 1, say: 'تمام — الهدف اليومي بقى ' + cnt(v, 'word') + ' جديدة (كان ' + fmt(before.goal) + '). هتلاقيه في الإعدادات والرئيسية.' };
    }
    case 'review_set': {
      const v = Math.max(5, Math.min(30, +it.value || 20));
      S.revN = v; save();
      return { tier: 1, say: 'تمام — المراجعة اليومية بقت ' + cnt(v, 'word') + ' (كانت ' + fmt(before.review) + ').' };
    }
    case 'session_min': {
      const v = [0, 10, 20, 30].indexOf(+it.value) > -1 ? +it.value : plan().min;
      plan().min = v; save();
      return { tier: 1, say: 'تمام — طول الجلسة بقى ' + (v === 0 ? 'الجلسة كاملة' : fmt(v) + ' دقيقة') + ' (كان ' + (before.session === 0 ? 'كاملة' : fmt(before.session) + ' دقيقة') + ').' };
    }
    case 'focus_skill': {
      S.focus = it.value || null; save();
      return { tier: 1, say: it.value ? ('تمام — ركّزت على ' + SC_SKILLS[it.value] + '. الرئيسية هتقترح منه الأول.') : 'تمام — شلت التركيز، الرئيسية هتختار لوحدها تاني.' };
    }
    case 'talk_topic': {
      S.talkTopic = String(it.value || '').slice(0, 40); save();
      return { tier: 1, say: 'تمام — موضوع المحادثة بقى «' + S.talkTopic + '». هتلاقيه أول موضوع في المحادثة.' };
    }
    case 'section_off':
    case 'section_on': {
      if (!S.off) S.off = {};
      S.off[it.value] = it.action === 'section_off';
      save();
      return { tier: 1, say: 'تمام — ' + SC_SECTIONS[it.value] + (it.action === 'section_off' ? ' اتقفلت.' : ' اتفتحت.') };
    }
    case 'story_new': {
      gsStart(true);
      return { tier: 2, say: 'بكتبلك قصة جديدة على مستواك دلوقتي — هتلاقيها في صفحة القراءة.' };
    }
    case 'capability': {
      return { tier: 2, say: 'شغال على المنصة دي: ' + SC_CAPS.has.join(' · ') + '. ولسه ناقص: ' + SC_CAPS.missing.join(' · ') + '.' };
    }
    case 'hello': {
      return { tier: 0, say: SC_HELP };
    }
    case 'unsupported': {
      const txt = String(it.value || '').slice(0, 120);
      /* الكلام العابر ميتسجلش — «مطلوبات» لطلبات التغيير بس */
      if (!scIsChangeAsk(txt)) return { tier: 0, say: SC_HELP };
      const w = scState();
      if (txt && w.wants.indexOf(txt) < 0) w.wants.push(txt);
      save();
      return { tier: 3, say: 'ده محتاج تغيير في المنصة نفسها، وأنا مش بقدر أعدّل كود التطبيق من جوه. سجلته في «مطلوبات» جوه الإعدادات، ومش هقولك تم وأنا معمولتهاش.' };
    }
    default: return null;
  }
}

/* ---- المستوى الثاني: الموديل بيحوّل جملته لإعداد من قائمة مسموحة ---- */
function scActionsDoc() {
  return 'goal_set (5..60 step 5) | review_set (5..30) | session_min (0,10,20,30) | focus_skill (word,grammar,listen,read,write,pron,speak,null) | talk_topic (short text) | section_off/section_on (story,dict,talk,ask) | story_new | capability | unsupported';
}
function scSend(text) {
  const t = String(text || '').trim();
  if (!t) return;
  SC.msgs.push({ who: 'me', t: t });
  const local = scParse(t);
  if (local) {
    const r = scApply(local);
    if (r) { SC.msgs.push({ who: 'coach', t: r.say, tier: r.tier }); render(); return; }
  }
  if (!aiOnline()) {
    if (scIsChangeAsk(t)) {
      const w = scState(); if (w.wants.indexOf(t.slice(0, 120)) < 0) w.wants.push(t.slice(0, 120)); save();
      SC.msgs.push({ who: 'coach', t: 'سجلت طلبك في «مطلوبات» جوه الإعدادات — هيتنفّذ من هناك.', tier: 3 });
    } else {
      SC.msgs.push({ who: 'coach', t: SC_HELP, tier: 0 });
    }
    render(); return;
  }
  SC.busy = true; render();
  const msg = 'User request in Egyptian Arabic about his study app: "' + t.slice(0, 200) + '"\nPick ONE action from this list: ' + scActionsDoc() +
    '\nIf it is not in the list, use unsupported with value = the request text.\nReply ONLY JSON: {"action":"...","value":...,"say":"سطر قصير بالعامية يقول عملت ايه بالأرقام"}';
  aiQueue(() => aiCall([{ role: 'system', content: AI_SYS + ' You map a request to one action from a fixed list. Never invent actions.' }, { role: 'user', content: msg }], { expect: 'json', timeout: 12000 }), 1)
    .then((raw) => {
      const j = aiParseJson(raw) || {};
      const allowed = ['goal_set', 'review_set', 'session_min', 'focus_skill', 'talk_topic', 'section_off', 'section_on', 'story_new', 'capability', 'unsupported'];
      const act = allowed.indexOf(String(j.action)) > -1 ? String(j.action) : 'unsupported';
      const r = scApply({ action: act, value: j.value });
      SC.busy = false;
      if (r) SC.msgs.push({ who: 'coach', t: r.say, tier: r.tier });
      else SC.msgs.push({ who: 'coach', t: 'مش فاهم الطلب ده كإعداد. اكتبه بشكل تاني أو قوله لصاحب المنصة.', tier: 3 });
      render();
    })
    .catch(() => {
      SC.busy = false;
      SC.msgs.push({ who: 'coach', t: 'الإعدادات اليدوية تحت شغالة — عدّل من هناك على طول.', tier: 1 });
      render();
    });
}

function scCoachCard() {
  const st = scSettings();
  const w = scState();
  const tierName = { 1: 'إعداد اتطبق', 2: 'عملته دلوقتي', 3: 'محتاج تعديل في المنصة' };
  const msgs = SC.msgs.slice(-4);
  return `<div class="card" style="padding:14px;margin-top:12px">
    <div class="row" style="justify-content:space-between">
      <div class="row" style="gap:9px">
        <span class="lead" style="width:34px;height:34px;border-radius:12px;background:var(--primary);color:#fff">${ico('spark', 18)}</span>
        <div><div style="font-size:14.5px;font-weight:700">المدرّب</div>
          <div class="sub" style="font-size:11.5px">متصل · بيغيّر إعداداتك فعليًا</div></div>
      </div>
      <span class="chip green" style="height:26px;font-size:11px;padding:0 9px">${ico('bolt', 12)}</span>
    </div>

    <div style="margin-top:12px">
      ${msgs.length ? msgs.map((m) => `<div class="talkbub ${m.who === 'me' ? 'me' : 'them'}">
        ${m.tier ? `<span class="kbd" style="font-size:11px">${tierName[m.tier]}</span>` : ''}
        <p style="font-size:13.5px;line-height:1.7">${bdi(m.t)}</p></div>`).join('') : `<div class="talkbub them"><p style="font-size:13.5px;line-height:1.7">قول زي ما تحب: «قلّل الكلمات اليومية» · «خلّي المراجعة ١٠» · «ركّز على القواعد» · «إنت شغال على إيه في المنصة دي؟»</p></div>`}
      ${SC.busy ? `<div class="talkbub them"><p class="kbd">…بيكتب</p></div>` : ''}
    </div>

    <div class="row" style="gap:7px;margin-top:10px;flex-wrap:wrap">
      <button class="chip" style="font-family:inherit;cursor:pointer" data-scquick="قلّل الكلمات اليومية">قلّل الكلمات</button>
      <button class="chip" style="font-family:inherit;cursor:pointer" data-scquick="زود الكلمات اليومية">زود الكلمات</button>
      <button class="chip" style="font-family:inherit;cursor:pointer" data-scquick="إنت شغال على إيه في المنصة دي؟">إنت شغال على إيه؟</button>
    </div>

    <div class="talkbar">
      <input id="scIn" class="dictin" dir="auto" placeholder="اكتب طلبك…">
      <button class="btn primary" data-scsend="1" style="width:46px;min-height:46px;padding:0" aria-label="ابعت">${ico('chev', 16)}</button>
    </div>
    <div class="sub" style="margin-top:10px;font-size:11.5px">${(() => {
      const pl = (typeof todayPlan === 'function') ? todayPlan() : { due: 0, cap: S.goal, fresh: S.goal };
      return 'دلوقتي: أقصى جديد ' + fmt(pl.cap) + ' كلمة في اليوم · مستحق النهاردة ' + fmt(pl.due) + ' · جلسة ' + (st.session === 0 ? 'كاملة' : fmt(st.session) + ' د') + ' · تركيز ' + (st.focus ? SC_SKILLS[st.focus] : 'تلقائي') + (st.topic ? ' · موضوع «' + st.topic + '»' : '');
    })()}</div>
    ${w.wants.length ? `<div style="margin-top:10px;padding-top:9px;border-top:1px solid var(--line)"><b style="font-size:12.5px">مطلوبات (محتاجة تعديل في المنصة)</b>
      <ul style="margin:6px 0 0;padding-inline-start:18px">${w.wants.map((x) => `<li class="kbd" style="font-size:11.5px;line-height:1.8">${escH(x)}</li>`).join('')}</ul></div>` : ''}
  </div>`;
}

function aexKey(k) { return 'aex:' + k; }
function aexCtxKey(key, q) { return 'a1ex:' + key + ':' + String(q).toLowerCase().slice(0, 60); }
function aiExplainBox(key, lessonLine, written) {
  const st = AEX[key] || null;
  return `<div class="card" style="padding:14px;margin-top:12px;border-color:rgba(139,124,255,.35);background:linear-gradient(160deg,rgba(139,124,255,.08),rgba(45,225,168,.04))">
    <div class="between"><b style="font-size:13px">اسأل المدرّب عن الدرس ده</b><span class="kbd">شرح على مقاسك</span></div>
    <p class="sub" style="margin-top:5px">مثال: «ليه بنزود s هنا؟» · «إيه الفرق بين ده واللي فات؟»</p>
    <div class="talkbar" style="margin-top:9px">
      <input id="aexIn" class="dictin" dir="auto" placeholder="اكتب سؤالك…">
      <button class="btn primary" data-aexsend="1" style="padding:14px 18px">${ico('chev', 16)}</button>
    </div>
    ${st && st.busy ? `<p class="kbd" style="margin-top:8px">بفكر…</p>` : ''}
    ${st && st.a ? `<div class="fb" style="margin-top:9px;background:var(--surface2);border:1px solid var(--line);color:var(--ink)"><b style="font-size:12px">${st.cached ? 'من الكاش' : 'الجواب'}</b><span class="fbline" style="line-height:1.9">${bdi(st.a)}</span></div>` : ''}
    ${st && st.fallback && written ? `<p class="kbd" style="margin-top:8px;line-height:1.85">${bdi(written)}</p>` : ''}
  </div>`;
}
function aiExplainAsk(key, lessonLine, written, q) {
  const t = String(q || '').trim().slice(0, 200);
  if (!t) return;
  AEX[key] = { busy: true, a: null, q: t };
  render();
  let cached = null;
  try { cached = localStorage.getItem(aexCtxKey(key, t)); } catch (e) { failNote('الشرح الذكي', e); }
  if (cached) { AEX[key] = { a: cached, busy: false, cached: true, q: t }; render(); return; }
  if (!aiOnline()) { AEX[key] = { a: written || 'الشرح المكتوب فوق هو المرجع.', busy: false, fallback: true, q: t }; render(); return; }
  const msg = 'Lesson: ' + lessonLine + '\nWritten explanation: ' + String(written || '').slice(0, 500) +
    '\nStudent question: ' + t + '\nAnswer in short Egyptian colloquial Arabic, max 45 words. English only for example words, inside quotes. Do not add a rule that is not in this lesson.';
  aiQueue(() => aiCall(coachMsgs(msg), { timeout: 14000 }), 1)
    .then((raw) => {
      const clean = String(raw || '').replace(/```/g, '').trim().replace(/\s+/g, ' ').slice(0, 320);
      if (aiArOk(clean, 12)) {
        try { aiCacheSet(aexCtxKey(key, t), clean); } catch (e) { failNote('الشرح الذكي', e); }
        AEX[key] = { a: clean, busy: false, q: t };
      } else {
        AEX[key] = { a: written || 'مش قادر أشرحها بشكل موثوق دلوقتي — الشرح المكتوب فوق.', busy: false, fallback: true, q: t };
      }
      render();
    })
    .catch(() => { AEX[key] = { a: written || 'الشرح المكتوب فوق هو المرجع.', busy: false, fallback: true, q: t }; render(); });
}
/* ================= شرح خطأ من دفتر الأخطاء + ملخص الأسبوع ================= */
/* القاعدة من محرّك القواعد، الصياغة من الموديل، والشرح المكتوب بديل دايمًا. */
let BEX = {};
function bookSentence(id) {
  const e = (S.mistakes && S.mistakes[id]) || {};
  return e.s || '';
}
function bookWritten(w) {
  const parts = [];
  parts.push('«' + w.en + '» معناها «' + w.ar + '»');
  if (w.pr) parts.push('النطق: ' + w.pr);
  const sent = bookSentence(w.id);
  if (sent) parts.push('اللي جابه هنا: ' + sent);
  return parts.join(' · ');
}
function bookExplain(id) {
  const w = BYID[id];
  if (!w) return;
  const sent = bookSentence(id);
  BEX[id] = { busy: true, a: null };
  render();
  let cached = null;
  try { cached = localStorage.getItem('a1bx:' + id); } catch (e) {}
  if (cached) { BEX[id] = { a: cached, busy: false }; render(); return; }
  const written = bookWritten(w);
  if (!aiOnline()) { BEX[id] = { a: written, busy: false, fallback: true }; render(); return; }
  /* القاعدة من المحرك: لو فيه جملة اتغلط فيها، نشوف القاعدة اللي اشتغلت عليها */
  const rule = sent ? aiRulesFix(sent) : null;
  const ruleLine = rule && rule.items && rule.items.length ? rule.why : '';
  const msg = 'Word: ' + w.en + ' (' + w.ar + ')' + (w.pr ? ' pronunciation ' + w.pr : '') +
    (sent ? '\nHe got this wrong: ' + sent : '') + (ruleLine ? '\nRule (fixed): ' + ruleLine : '') +
    '\nWrite ONE short Egyptian Arabic line helping him remember this word' + (ruleLine ? ', keeping that rule as given' : '') + '. Max 30 words.';
  aiQueue(() => aiCall([{ role: 'system', content: AI_SYS + ' You only explain one word; never add a grammar rule that was not given.' }, { role: 'user', content: msg }], { timeout: 12000 }), 1)
    .then((raw) => {
      const clean = String(raw || '').replace(/```/g, '').trim().replace(/\s+/g, ' ').slice(0, 260);
      if (aiArOk(clean, 6) && (!ruleLine || aiRephraseOk(clean, (rule.items || [])[0] || 'x'))) {
        try { aiCacheSet('a1bx:' + id, clean); } catch (e) {}
        BEX[id] = { a: clean, busy: false };
      } else { BEX[id] = { a: written, busy: false, fallback: true }; }
      render();
    })
    .catch(() => { BEX[id] = { a: written, busy: false, fallback: true }; render(); });
}
function bookExplainHtml(w) {
  const st = BEX[w.id];
  if (!st) return '';
  if (st.busy) return `<div class="kbd" style="margin-top:6px">بفكر…</div>`;
  return `<div class="fb" style="margin-top:6px;background:var(--surface2);border:1px solid var(--line);color:var(--ink)"><span class="fbline" style="line-height:1.85">${bdi(st.a)}</span></div>`;
}

/* ---- ملخص الأسبوع: من أرقامه هو، من غير أي مدح مش مدعوم ---- */
const qWord = (n) => (n >= 3 && n <= 10) ? 'أسئلة' : 'سؤال';
function weekStats() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    days.push({ k: k, n: (S.days && S.days[k]) || 0 });
  }
  const total = days.reduce((a, b) => a + b.n, 0);
  const active = days.filter((d) => d.n > 0).length;
  const best = days.slice().sort((a, b) => b.n - a.n)[0];
  let weak = null, strong = null;
  try {
    Object.keys(SKMETA).forEach((k) => {
      const st = (S.sk && S.sk[k]) || {};
      if (!st.n || st.n < 3) return;
      const acc = Math.round(((st.ok || 0) / st.n) * 100);
      if (!weak || acc < weak.acc) weak = { k: k, acc: acc, n: st.n };
      if (!strong || acc > strong.acc) strong = { k: k, acc: acc, n: st.n };
    });
  } catch (e) {}
  return { days: days, total: total, active: active, best: best, weak: weak, strong: strong, mis: bookCount(), due: (typeof homeDueN === 'function' ? homeDueN() : 0) };
}
function weekSummary() {
  const s = weekStats();
  const lines = [];
  if (!s.total && !Object.keys(S.words || {}).length) return { empty: true, lines: ['لسه مفيش أرقام الأسبوع ده. أول جلسة صغيرة وهتبدأ أرقامك تظهر هنا.'] };
  const dayWord = cnt(s.active, 'day');
  lines.push('الأسبوع ده: ' + cnt(s.total, 'word') + ' في ' + dayWord + ' من ٧' + (s.best && s.best.n ? ' · أكتر يوم ' + fmt(s.best.n) : '') + '.');
  if (s.strong && s.strong.acc >= 60) lines.push('أحسن حاجة عندك ' + SKMETA[s.strong.k].name + ' (' + fmt(s.strong.acc) + '٪ صح في ' + cnt(s.strong.n, 'q') + ').');
  if (s.weak && s.weak.acc < 70) lines.push('اللي محتاج شغل: ' + SKMETA[s.weak.k].name + ' (' + fmt(s.weak.acc) + '٪ في ' + cnt(s.weak.n, 'q') + ').');
  else if (!s.weak) lines.push('لسه مفيش مهارة اتمرنت عليها ٣ مرات على الأقل، فمش هحكم على حاجة.');
  if (s.mis) lines.push('في دفتر الأخطاء ' + cnt(s.mis, 'word') + '.');
  /* خطوة واحدة للأسبوع الجاي، من الأرقام */
  let action;
  if (s.weak && s.weak.acc < 70) action = 'الأسبوع الجاي: درس ' + SKMETA[s.weak.k].name + ' كل يوم لمدة ٣ أيام.';
  else if (s.mis >= 3) action = 'الأسبوع الجاي: نضّف دفتر الأخطاء — ' + cnt(s.mis, 'word') + ' محتاجة مراجعة.';
  else if (s.active < 3) action = 'الأسبوع الجاي: ٣ أيام بس، أي حاجة — الاستمرار أهم من الكمية.';
  else action = 'الأسبوع الجاي: زوّد كلمة واحدة على هدفك اليومي (' + fmt(S.goal) + ' ← ' + fmt(Math.min(60, S.goal + 5)) + ').';
  return { empty: false, lines: lines, action: action };
}
function weekCard() {
  const w = weekSummary();
  return `<div class="card" style="padding:14px;margin-top:12px">
    <div class="between"><b style="font-size:13px">ملخص الأسبوع</b><span class="kbd">من أرقامك</span></div>
    <p class="sub" style="margin-top:6px;line-height:1.9">${w.lines.map((l) => bdi(l)).join('<br>')}</p>
    ${w.action ? `<p class="kbd" style="margin-top:8px;line-height:1.8">${bdi(w.action)}</p>` : ''}
  </div>`;
}
/* ================= خطة الأسبوع اللي بتعيد كتابة نفسها من أرقامه ================= */
/* نفس أرقام ملخص الأسبوع بالحرف (weekStats) — الخطة والملخص ما يختلفوش أبدًا. */

const WP_DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

function wpDate(i) { const d = new Date(); d.setDate(d.getDate() + i); return d; }
function wpKey(i) { return wpDate(i).toISOString().slice(0, 10); }
function wpName(i) { return WP_DAYS[wpDate(i).getDay()]; }
/* سلّم مش درجات: تغيّر صغير في الرقم ما يعيدش كتابة الخطة كل شوية */
function wpBucket(n) { n = n || 0; return n >= 20 ? 20 : n >= 10 ? 10 : n >= 5 ? 5 : n > 0 ? 1 : 0; }

function wpSkillsDone() {
  const o = {};
  try { Object.keys(SKMETA).forEach((k) => { const st = (S.sk && S.sk[k]) || {}; o[k] = st.done || 0; }); } catch (e) {}
  return o;
}
function wpSig(s) {
  return [wpBucket(s.due), wpBucket(s.mis), s.weak ? s.weak.k + ':' + wpBucket(s.weak.acc) : 'x', wpBucket(s.active), wpBucket(s.total)].join('|');
}

/* الاحتياجات مرتّبة بالأهمية: دفتر الأخطاء ← أضعف مهارة ← المستحق النهاردة ← أقل مهارة اتشغلت عليها */
function wpNeeds(s, skDone) {
  const need = [];
  if (s.mis > 0) need.push({ t: 'كرّر غلطاتك (' + cnt(s.mis, 'word') + ')', go: 'book', why: 'كل كلمة تطلع بعد ٣ إجابات صح ورا بعض' });
  if (s.weak && s.weak.acc < 70) need.push({ sk: s.weak.k, t: 'درس ' + SKMETA[s.weak.k].name, why: 'دقتك فيها ' + fmt(s.weak.acc) + '٪' });
  if (s.due > 0) need.push({ t: 'راجع ' + cnt(Math.min(s.due, 20), 'word'), go: 'review', why: 'مستحقة النهاردة' });
  const order = ['listen', 'read', 'write', 'speak', 'grammar', 'pron', 'word'];
  order.slice().sort((a, b) => (skDone[a] || 0) - (skDone[b] || 0)).slice(0, 3).forEach((k) => {
    if (need.some((x) => x.sk === k)) return;
    need.push({ sk: k, t: 'درس ' + SKMETA[k].name, why: 'أقل مهارة اتشغلت عليها (' + cnt(skDone[k] || 0, 'lesson') + ')' });
  });
  return need;
}

function wpBuild() {
  const s = weekStats();
  const skDone = wpSkillsDone();
  const need = wpNeeds(s, skDone);
  const fallback = { go: 'words', t: 'اتعلم ' + cnt(Math.min(S.goal, 10), 'word') + ' جديدة', why: 'مفيش حاجة متأخرة' };
  const items = [Object.assign({}, need[0] || fallback, { d: 'النهاردة' })];
  for (let i = 1; i <= 6; i++) {
    let it;
    if (i === 4) it = { go: 'genstory', t: 'قصة قصيرة وأسئلتها', why: 'قراءة في سياق حقيقي' };
    else if (i === 6) it = { go: 'review', t: 'مراجعة الأسبوع + الملخص', why: 'نقفل الأسبوع على أرقام' };
    else it = need.length ? need[i % need.length] : fallback;
    items.push(Object.assign({}, it, { d: wpName(i), k: wpKey(i) }));
  }
  return {
    v: 2, sig: wpSig(s), made: todayKey(), items: items,
    base: { day: S.days[todayKey()] || 0, mis: bookCount(), sk: skDone, talk: ((S.sk && S.sk.speak) || {}).n || 0 }
  };
}

/* الخطة بتتكتب من جديد لما: يبقى يوم جديد، أو الأرقام تتغير بجد، أو مفيش خطة */
function wpPlan() {
  const s = weekStats();
  const sig = wpSig(s);
  let p = S.wkplan;
  const newDay = !p || p.v !== 2 || !p.items || p.items.length !== 7 || p.made !== todayKey() || !p.items[0] || p.items[0].d !== 'النهاردة';
  /* لو خلّص مهمة النهاردة، مهمة النهاردة تفضل معروضة بعلامة «خلصت» لحد بكرة — حتى لو الأرقام اتغيرت بسبب إنجازه */
  if (!newDay && !p.ok && p.sig !== sig && wpDoneToday(p)) {
    p.ok = 1; p.sig = sig; S.wkplan = p; save(); return p;
  }
  if (newDay || (!p.ok && p.sig !== sig)) { p = wpBuild(); S.wkplan = p; save(); }
  return p;
}

/* «خلصت» بيتقاس من حالته الحقيقية دلوقتي، مش من علامة محفوظة */
function wpDoneToday(p) {
  const it = (p.items || [])[0], b = p.base || {};
  if (!it) return false;
  if (p.ok) return true;
  const dayN = S.days[todayKey()] || 0;
  if (it.go === 'bookrun') return bookCount() < (b.mis || 0);
  if (it.sk) return ((((S.sk && S.sk[it.sk]) || {}).done) || 0) > (((b.sk && b.sk[it.sk]) || 0));
  if (it.go === 'talk') return ((((S.sk && S.sk.speak) || {}).n) || 0) > (b.talk || 0);
  return dayN > (b.day || 0);
}

function wpWhyLine(s) {
  const bits = [];
  if (s.mis) bits.push(cnt(s.mis, 'word') + ' في دفتر الأخطاء');
  if (s.due) bits.push(cnt(s.due, 'word') + ' مستحقة');
  if (s.weak && s.weak.acc < 70) bits.push('أضعف مهارة ' + SKMETA[s.weak.k].name + ' (' + fmt(s.weak.acc) + '٪)');
  if (!bits.length) bits.push('مفيش حاجة متأخرة — خطة خفيفة على هدفك ' + cnt(S.goal, 'word') + ' في اليوم');
  return 'مبنية على: ' + bits.join(' · ');
}

function wpCard() {
  const p = wpPlan();
  const s = weekStats();
  const done = wpDoneToday(p);
  const rows = p.items.map((it, i) => {
    const attr = it.sk ? `data-skillgo="${it.sk}"` : (it.go ? `data-go="${it.go}"` : '');
    const isToday = i === 0;
    const chip = isToday ? (done ? 'خلصت' : 'النهاردة') : it.d;
    const chipStyle = isToday
      ? `background:${done ? 'var(--mint)' : 'var(--violet)'};color:#fff`
      : 'background:var(--surface2);color:var(--muted)';
    const tick = isToday && done ? `<span class="spk" style="width:22px;height:22px;background:var(--mint);color:#08251C">${ico('check', 13)}</span>` : '';
    return `<button ${attr} style="width:100%;display:flex;align-items:center;gap:9px;padding:9px 0;background:none;border:0;border-top:1px solid var(--line);font-family:inherit;color:var(--ink);text-align:right;cursor:pointer">
      <span style="flex:0 0 auto;font-size:11px;font-weight:700;padding:4px 8px;border-radius:999px;${chipStyle}">${chip}</span>
      <span style="flex:1;min-width:0">
        <b style="display:block;font-size:13px;line-height:1.6">${bdi(it.t)}</b>
        ${it.why ? `<span class="kbd" style="display:block;margin-top:1px">${bdi(it.why)}</span>` : ''}
      </span>
      ${tick}
    </button>`;
  }).join('');
  return `<div class="card" style="padding:14px;margin-top:12px">
    <div class="between"><b style="font-size:13px">خطة الأسبوع</b><span class="kbd">من نفس أرقام الملخص</span></div>
    <p class="kbd" style="margin-top:5px;line-height:1.8">${bdi(wpWhyLine(s))}</p>
    <div style="margin-top:6px">${rows}</div>
    <p class="kbd" style="margin-top:8px;line-height:1.7">الخطة بتتغيّر لوحدها لما أرقامك تتغيّر — مش محتاج تظبط حاجة.</p>
  </div>`;
}
/* النسخة لازم تتعرّف قبل أول render (كانت بعد الـ render فبتضرب TDZ) */
const APP_VER = '5.352';
/* بصمة البناء: build.sh بيحط هاش المحتوى مكان العلامة دي وقت البناء */
const BUILD_SHA = '__BUILD_SHA__';
/* ---------- render ---------- */
function hashOf(r) {
  if (r.name === 'home') return '#/';
  if (r.name === 'topic') return '#/topic/' + encodeURIComponent(r.topic);
  if (r.name === 'unit') return '#/u/' + r.n;
  if (r.name === 'test') return '#/test/' + r.n;
  if (r.name === 'skills') return '#/skills';
  if (r.name === 'skill' || r.name === 'skilllessons') return '#/skill/' + r.k;
  if (r.name === 'skilllesson') return '#/sk/' + r.k + '/' + r.id;
  if (r.name === 'explain') return '#/exp/' + r.k + '/' + r.id;
  if (r.name === 'drill') return '#/drill/' + r.k;
  if (r.name === 'grammar') return '#/grammar';
  if (r.name === 'lesson') return '#/lesson/' + r.id;
  if (r.name === 'lessonrun') return '#/lessonrun/' + r.id;
  if (r.name === 'speed') return '#/speed';
  if (r.name === 'lflow') return '#/lflow/' + encodeURIComponent(r.k) + '/' + encodeURIComponent(r.id);
  return '#/' + r.name;
}
function parseHash() {
  const h = decodeURIComponent((location.hash || '').replace(/^#\/?/, ''));
  if (!h) return { name: 'home' };
  if (h === 'progress') return { name: 'progress' };
  if (h.startsWith('topic/')) return { name: 'topic', topic: h.slice(6) };
  if (h.startsWith('u/')) return { name: 'unit', n: +h.slice(2) || 1 };
  if (h.startsWith('test/')) return { name: 'test', n: +h.slice(5) || 1 };
  if (h.startsWith('skill/')) return { name: 'skilllessons', k: h.slice(6) };
  if (h.startsWith('sk/')) { const p = h.slice(3).split('/'); return p[1] ? { name: 'skilllesson', k: p[0], id: p[1] } : { name: 'skilllessons', k: p[0] }; }
  if (h.startsWith('exp/')) { const p = h.slice(4).split('/'); return { name: 'explain', k: p[0], id: p[1] }; }
  if (h.startsWith('drill/')) return { name: 'drill', k: h.slice(6) };
  if (h === 'review') return { name: 'review' };
  if (h === 'newwords') return { name: 'newwords' };
  if (h === 'bookrun') return { name: 'bookrun' };
  if (h === 'story') return { name: 'story' };
  if (h === 'listenlab') return { name: 'listenlab' };
  if (h === 'dict') return { name: 'dict' };
  if (h === 'diallist') return { name: 'diallist' };
  if (h === 'writelab') return { name: 'writelab' };
  if (h === 'pronlab') return { name: 'pronlab' };
  if (h === 'sounds') return { name: 'sounds' };
  if (h === 'rplist') return { name: 'rplist' };
  if (h.startsWith('lflow/')) { const p = h.slice(6).split('/'); return { name: 'lflow', k: p[0], id: p[1] }; }
  if (h.startsWith('rp/')) return { name: 'rp', n: +h.slice(3) || 1 };
  if (h.startsWith('pron/')) return { name: 'pron', i: +h.slice(5) || 0 };
  if (h === 'talk') return { name: 'talk' };
  if (h === 'genstory') return { name: 'genstory' };
  if (h === 'leveltests') return { name: 'leveltests' };
  if (h === 'new') return { name: 'new' };
  if (h.startsWith('leveltest/')) return { name: 'leveltest', n: +h.slice(10) || 0 };
  if (h.startsWith('technique/')) { const p = h.slice(10).split('/'); return { name: 'technique', k: p[0], id: p[1] }; }
  if (h.startsWith('write/')) return { name: 'write', n: +h.slice(6) || 1 };
  if (h.startsWith('dial/')) return { name: 'dial', n: +h.slice(5) || 1 };
  if (h.startsWith('story/')) return { name: 'storyep', n: +h.slice(6) || 1 };
  if (h.startsWith('lessonrun/')) return { name: 'lessonrun', id: h.slice(10) };
  if (h.startsWith('lesson/')) return { name: 'lesson', id: h.slice(7) };
  const known = ['home', 'session', 'daily', 'words', 'book', 'refs', 'quiz', 'settings', 'map', 'skills', 'grammar', 'speed', 'review', 'newwords', 'bookrun', 'story', 'listenlab', 'dict', 'diallist', 'writelab'];
  return known.includes(h) ? { name: h } : { name: 'notfound', path: h };
}
let lastRouteKey = null;
/* رجوع من الـbfcache: الواجهة راجعة بالذاكرة بس أي MediaStream مات — نصفّر حالة الاستماع */
try {
  window.addEventListener('pageshow', (e) => {
    if (!e || !e.persisted) return;
    try { if (SRES && SRES.state === 'listening') SRES = null; } catch (e2) {}
    try { if (SND && SND.res && SND.res.state === 'listening') SND.res = null; } catch (e2) {}
    try { if (SNDREC && SNDREC.abort) SNDREC.abort(); } catch (e2) {}
    try { render(); } catch (e2) {}
  });
} catch (e) {}
try { document.addEventListener('visibilitychange', () => { if (document.hidden && typeof AI_CTL !== 'undefined' && AI_CTL) { try { AI_CTL.abort(); } catch (e) {} } }); } catch (e) {}

function render() {
  /* الخروج من شاشة المحادثة بيقفل المكالمة والصوت */
  try { if (TALK && TALK.call && route.name !== 'talk') callEnd(true); } catch (e) {}
  try {
    if (needsGate()) {
      /* مفيش جلسة: أي حالة دخول قديمة (أهلاً بيك / يلا نبدأ) تترجع لشاشة الدخول */
      if (AUTH && (AUTH.view === 'done' || AUTH.view === 'welcome')) AUTH = { view: 'in', busy: false, err: '', mail: '', name: '', done: null };
      const box = $('#app');
      const nv = $('#nav');
      if (nv) nv.style.display = 'none';
      if (box) box.innerHTML = screenAuth();
      return;
    }
    if (MERGE) {
      const box = $('#app');
      const nv = $('#nav');
      if (nv) nv.style.display = 'none';
      if (box) box.innerHTML = mergeScreen();
      return;
    }
  } catch (e) {}
  renderNav();
  const want = hashOf(route);
  if (location.hash !== want) {
    try {
      /* مسار جديد = خطوة جديدة في الهيستوري، فالرجوع يرجع للشاشة اللي قبلها
         (replaceState كانت بتمسح الشاشة السابقة، فالرجوع كان يطلع بره الدرس). */
      if (NAV_PUSH) history.pushState(null, '', want); else history.replaceState(null, '', want);
      NAV_PUSH = true;
    } catch (e) {}
  }
  const sameRoute = want === lastRouteKey;
  lastRouteKey = want;
  /* دخول شاشة درس جديدة = أي حالة خطأ قديمة من محاولة سابقة تتمسح */
  if (!sameRoute && route.name === 'lflow') { try { SRES = null; } catch (e2) {} lfDropStaleErrors(typeof LF !== 'undefined' ? LF : null); }
  const app = $('#app');
  try { const nv = $('#nav'); if (nv) nv.style.display = ''; } catch (e) {}
  let html = '';
  if (route.name === 'home') html = screenHome();
  else if (route.name === 'test') { if (!RUN || RUN.kind !== 'test' || RUN.u.n !== route.n) RUN = buildTest(UNITS_N[route.n]); html = screenRun(); }
  else if (route.name === 'conv') html = screenConv(route.n);
  else if (route.name === 'sent') html = screenSent();
  else if (route.name === 'sentunit') html = screenSentUnit(route.n);
  else if (route.name === 'unit') html = screenUnit(route.n);
  else if (route.name === 'map') html = screenMap();
  else if (route.name === 'skills') html = screenSkills();
  else if (route.name === 'progress') html = screenProgress();
  else if (route.name === 'skill') html = screenSkillLessons(route.k);
  else if (route.name === 'skilllessons') html = screenSkillLessons(route.k);
  else if (route.name === 'skilllesson') html = screenSkillLesson(route.k, route.id);
  else if (route.name === 'explain') html = screenSkillExplain(route.k, route.id);
  else if (route.name === 'grammar') html = screenGrammar();
  else if (route.name === 'lesson') html = screenLesson(route.id);
  else if (route.name === 'lessonrun') { if (!RUN || RUN.kind !== 'lesson' || RUN.lesson !== route.id) RUN = buildLessonRun(route.id); html = RUN ? screenRun() : screenLesson(route.id); }
  else if (route.name === 'speed') html = screenSpeed();
  else if (route.name === 'drill') { if (!RUN || RUN.kind !== 'drill' || RUN.sk !== route.k) RUN = startLevelDrill(route.k, route.lvl); html = RUN ? screenRun() : screenSkillLessons(route.k); }
  else if (route.name === 'review' || route.name === 'newwords' || route.name === 'bookrun') {
    const src = route.name === 'newwords' ? 'new' : route.name === 'bookrun' ? 'book' : 'due';
    if (!RUN || RUN.kind !== 'review' || RUN.src !== src) RUN = buildReview(src === 'new' ? 5 : 20, src);
    html = RUN ? screenRun() : screenHome();
  }
  else if (route.name === 'daily') { if (!RUN || RUN.kind !== 'daily') RUN = buildDaily(); html = RUN ? screenRun() : screenHome(); }
  else if (route.name === 'listenlab') html = screenListenLab();
  else if (route.name === 'dict') html = screenDict();
  else if (route.name === 'diallist') html = screenDialList();
  else if (route.name === 'dial') html = screenDial(route.n);
  else if (route.name === 'writelab') html = screenWriteLab();
  else if (route.name === 'write') html = screenWrite(route.n);
  else if (route.name === 'technique') html = techScreen(route.k, route.id);
  else if (route.name === 'pronlab') html = screenPronLab();
  else if (route.name === 'sounds') html = screenSounds();
  else if (route.name === 'lflow') html = screenLFlow(route.k, route.id);
  else if (route.name === 'notfound') html = screenNotFound(route.path);
  else if (route.name === 'rplist') html = screenRpList();
  else if (route.name === 'rp') html = screenRp(route.n);
  else if (route.name === 'pron') html = screenPron(route.i);
  else if (route.name === 'talk') html = screenTalk();
  else if (route.name === 'tsay') html = screenTSay();
  else if (route.name === 'genstory') { if (!GST) gsStart(false); html = screenGenStory(); }
  else if (route.name === 'leveltests') html = screenLevelTests();
  else if (route.name === 'new') html = screenNew();
  else if (route.name === 'leveltest') html = screenLevelTest(route.n);
  else if (route.name === 'story') html = screenStory();
  else if (route.name === 'storyep') html = screenStoryEp(route.n);
  else if (route.name === 'session') html = screenSession();
  else if (route.name === 'words') html = route.topic ? screenTopic(route.topic) : screenWords();
  else if (route.name === 'topic') html = screenTopic(route.topic);
  else if (route.name === 'quiz') html = screenQuiz();
  else if (route.name === 'refs') html = screenRefs();
  else if (route.name === 'book') html = screenBook();
  else if (route.name === 'settings') html = screenSettings();
  app.innerHTML = html;
  try { fixLtrDigits(app); } catch (e) { failNote('مسحة الأرقام', e); }
  try { allDigitsLatin(app); } catch (e) { failNote('أرقام لاتينية', e); }
  try { zeroSlots(app); } catch (e) { failNote('خانات الصفر', e); }
  try { attrsLatin(app); } catch (e) { failNote('خصائص لاتينية', e); }
  app.classList.toggle('still', sameRoute);
  bind();
  /* b32: نداء التوصية بعد أول رسم — الموديل مش في المسار الحرج */
  if (route.name === 'home') { try { setTimeout(() => { try { recoKick(); } catch (e) {} }, 60); } catch (e) {} }
  /* b33: محاولة رفع صامتة بعد الرسم لو فيه حاجة معلّقة */
  try { setTimeout(() => { try { pushRetrySilent(); } catch (e) {} }, 400); } catch (e) {}
  if (route.name === 'quiz' && quiz && quiz.i < quiz.qs.length && !quiz.end) startQuizTimer();
  if (route.name === 'session' && sess && sess.i >= sess.q.length && !sess.celebrated) { sess.celebrated = true; burst(); sfx('level'); }
  if (route.name === 'home') { try { homeAnimate(); } catch (e) {} }
  const isSkillList = route.name === 'skilllessons' || route.name === 'skill';
  if (!sameRoute && !isSkillList) window.scrollTo({ top: 0, behavior: 'smooth' });
  /* شاشة دروس المهارة: ننزل على الدرس اللي هو فيه */
  if (!sameRoute && isSkillList) {
    window.scrollTo(0, 0);
    setTimeout(() => {
      try {
        const cur = app.querySelector('.lrow.cur');
        if (!cur) return;
        const r = cur.getBoundingClientRect();
        if (r.top < 70 || r.bottom > innerHeight - 140) cur.scrollIntoView({ block: 'center' });
      } catch (e) {}
    }, 60);
  }
}

function bind() {
  const app = $('#app');
  const lfIn = app.querySelector('#lfIn');
  if (lfIn) {
    lfIn.addEventListener('input', () => { if (LF) LF.typed = lfIn.value; });
    lfIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lfCheck(); } });
  }
  app.querySelectorAll('[data-lfplay]').forEach((b) => b.addEventListener('click', () => speak(b.getAttribute('data-lfplay'), .85)));
  app.querySelectorAll('[data-lfnext]').forEach((b) => b.addEventListener('click', () => lfNext()));
  app.querySelectorAll('[data-lfmic]').forEach((b) => b.addEventListener('click', () => aiSpeakInto('lfIn')));
  app.querySelectorAll('[data-gsnew]').forEach((x) => x.addEventListener('click', () => gsStart(true)));
  app.querySelectorAll('[data-gsopt]').forEach((x) => x.addEventListener('click', () => {
    if (!GST || !GST.story) return;
    const p = x.dataset.gsopt.split(':'), q = (GST.story.questions || [])[+p[0]];
    if (!q) return;
    if (!GST.ans) GST.ans = {};
    const qIdx = +p[0];
    GST.ans[qIdx] = +p[1];
    const ok = +p[1] === q.a;
    if (ok) { sfx('ok'); haptic(12); } else { sfx('no'); haptic([18, 40, 18]); }
    render();
  }));
  app.querySelectorAll('[data-talkstart]').forEach((b) => b.addEventListener('click', () => { const t = talkTopics().filter((x) => x.id === b.dataset.talkstart)[0]; if (t) talkStart(t); }));
  const errClear = $('#errClear');
  if (errClear) errClear.addEventListener('click', () => { S.errs = []; save(); render(); toast('اتمسح'); });
  app.querySelectorAll('[data-bookex]').forEach((x) => x.addEventListener('click', () => bookExplain(x.dataset.bookex)));
  const axBtn = app.querySelector('[data-aexsend]');
  if (axBtn) axBtn.addEventListener('click', () => {
    const el = document.getElementById('aexIn');
    if (!el) return;
    const k = route.k, id = route.id, info = lessonInfo(k, id);
    aiExplainAsk(k + ':' + id, String(info && info.title || '') + ' — ' + String(info && info.tag || ''), writtenOf(k, info), el.value);
  });
  const axIn = app.querySelector('#aexIn');
  if (axIn) axIn.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const k = route.k, id = route.id, info = lessonInfo(k, id);
    aiExplainAsk(k + ':' + id, String(info && info.title || '') + ' — ' + String(info && info.tag || ''), writtenOf(k, info), axIn.value);
  });
  const scBtn = app.querySelector('[data-scsend]');
  if (scBtn) scBtn.addEventListener('click', () => { const el = document.getElementById('scIn'); if (el) { const v = el.value; el.value = ''; scSend(v); } });
  const scIn = app.querySelector('#scIn');
  if (scIn) scIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const v = scIn.value; scIn.value = ''; scSend(v); } });
  app.querySelectorAll('[data-scquick]').forEach((x) => x.addEventListener('click', () => scSend(x.getAttribute('data-scquick'))));
  const hT = app.querySelector('[data-hometalk]');
  if (hT) hT.addEventListener('click', () => { const el = document.getElementById('homeTalkIn'); homeTalkStart(el ? el.value : ''); });
  const hTIn = app.querySelector('#homeTalkIn');
  if (hTIn) hTIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); homeTalkStart(hTIn.value); } });
  const hTMic = app.querySelector('[data-hometalkmic]');
  if (hTMic) hTMic.addEventListener('click', () => aiSpeakInto('homeTalkIn'));
  const hAsk = app.querySelector('[data-homeask]');
  if (hAsk) hAsk.addEventListener('click', () => { const el = document.getElementById('homeAskIn'); if (el) homeAsk(el.value); });
  const hIn = app.querySelector('#homeAskIn');
  if (hIn) hIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); homeAsk(hIn.value); } });
  const tMic = app.querySelector('[data-talkmic]'); if (tMic) tMic.addEventListener('click', () => aiSpeakInto('talkIn'));
  /* المايك في وضع المكالمة: لو المدرّب بيتكلم، دوسة واحدة تقطع الكلام وترجع تسمع */
  const cMic = app.querySelector('[data-callmic]');
  if (cMic) cMic.addEventListener('click', () => {
    if (!TALK) return;
    if (TALK.st === 'speak') { try { ttsStop(); } catch (e) {} TALK.call = true; callListen(); return; }
    if (TALK.st === 'listen') { try { srStop(); } catch (e) {} TALK.st = 'idle'; render(); return; }
    TALK.call = true; callListen();
  });
  const tSend = app.querySelector('[data-talksend]'); if (tSend) tSend.addEventListener('click', () => talkSend());
  app.querySelectorAll('[data-sentunit]').forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.sentunit; if (n) { route = { name: 'sentunit', n: n }; render(); } }));
  const tEnd = app.querySelector('[data-talkend]'); if (tEnd) tEnd.addEventListener('click', () => { if (!TALK) return; if (TALK.end) { TALK = null; go('talk'); return; } if (TALK.call) callEnd(true); talkReview(); });
  const tDone = app.querySelector('[data-talkdone]'); if (tDone) tDone.addEventListener('click', () => { TALK = null; go('talk'); });
  app.querySelectorAll('[data-tsaystart]').forEach((b) => b.addEventListener('click', () => talkOpen(b.dataset.tsaystart)));
  const tNew = app.querySelector('[data-talknew]'); if (tNew) tNew.addEventListener('click', () => talkNewTopic());
  const tsayM = app.querySelector('[data-tsaymic]'); if (tsayM) tsayM.addEventListener('click', () => tsayListen());
  const tsayH = app.querySelector('[data-tsayhint]'); if (tsayH) tsayH.addEventListener('click', () => { if (TSAY) { TSAY.hint = true; render(); } });
  const tsayN = app.querySelector('[data-tsaynext]'); if (tsayN) tsayN.addEventListener('click', () => tsayNext());
  const tsayR = app.querySelector('[data-tsayretry]'); if (tsayR) tsayR.addEventListener('click', () => tsayRetry());
  app.querySelectorAll('[data-tsaymodalok]').forEach((b) => b.addEventListener('click', () => tsayModalOk()));
  app.querySelectorAll('[data-tsaymodalretry]').forEach((b) => b.addEventListener('click', () => { if (TSAY) { TSAY.modal = false; } tsayRetry(); }));
  const tsm = app.querySelector('[data-tsaymodal]');
  if (tsm) {
    try {
      /* مودال قديم سايبه في body كان بيقعد فوق الشاشة ويبلع اللمس — بنشيله */
      document.querySelectorAll('body > [data-tsaymodal]').forEach((x) => { if (x !== tsm) x.remove(); });
      if (tsm.parentElement !== document.body) document.body.appendChild(tsm);
    } catch (e) {}
  } else {
    try { document.querySelectorAll('body > [data-tsaymodal]').forEach((x) => x.remove()); } catch (e) {}
  }
  const tsayS = app.querySelector('[data-tsaysend]'); if (tsayS) tsayS.addEventListener('click', () => { const el = document.getElementById('tsayIn'); if (el && el.value) tsayGrade(el.value); });
  const tsayIn = app.querySelector('#tsayIn'); if (tsayIn) tsayIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (tsayIn.value) tsayGrade(tsayIn.value); } });
  app.querySelectorAll('[data-callstart]').forEach((b) => b.addEventListener('click', () => callStart(b.dataset.callstart || '')));
  app.querySelectorAll('[data-callend]').forEach((b) => b.addEventListener('click', () => { if (TALK && TALK.call) callEnd(); }));
  app.querySelectorAll('[data-callmic]').forEach((b) => b.addEventListener('click', () => { if (TALK && TALK.call) callListen(); }));
  const tIn = app.querySelector('#talkIn');
  if (tIn) {
    tIn.addEventListener('input', () => { if (TALK) TALK.typed = tIn.value; });
    tIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); talkSend(); } });
  }
  /* الشاشة تفضل على آخر رسالة بعد كل رد */
  if (route.name === 'talk' && TALK) { try { const w = document.querySelector('.talkwrap'); if (w) w.scrollTop = w.scrollHeight; } catch (e) {} }
  app.querySelectorAll('[data-lfcheck]').forEach((b) => b.addEventListener('click', () => lfCheck()));
  app.querySelectorAll('[data-vplay]').forEach((b) => b.addEventListener('click', () => videoPlayInline(b)));
  const nseen = app.querySelector('[data-newseen]');
  if (nseen) nseen.addEventListener('click', () => { S.seenChangelog = 1; try { save(); } catch (e) {} render(); });
  app.querySelectorAll('[data-vfail]').forEach((b) => b.addEventListener('click', () => {
    const u = b.getAttribute('data-vfail') || '';
    const host = b.closest('.card') || b.parentElement;
    const box = document.createElement('div');
    box.className = 'vfall';
    box.innerHTML = '<b>الفيديو ده مش متاح جوه المنصة.</b><br>لو عايز تفتحه برة، دوس الزرار — مش هيفتح لوحده.';
    const a = document.createElement('a');
    a.className = 'btn ghost full'; a.style.marginTop = '8px'; a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = 'افتحه برة';
    box.appendChild(a);
    host.appendChild(box);
  }));
  const vadd = app.querySelector('[data-vidadd]'); if (vadd) vadd.addEventListener('click', vidAdd);
  app.querySelectorAll('[data-vidrm]').forEach((b) => b.addEventListener('click', () => vidRemove(b.dataset.vidrm)));
  const expB = app.querySelector('#expBtn'); if (expB) expB.addEventListener('click', exportProgress);
  const impF = app.querySelector('#impFile'); if (impF) impF.addEventListener('change', () => { if (impF.files && impF.files[0]) importPick(impF.files[0]); });
  const impY = app.querySelector('#impYes'); if (impY) impY.addEventListener('click', importApply);
  const impN = app.querySelector('#impNo'); if (impN) impN.addEventListener('click', importCancel);
  app.querySelectorAll('[data-fbact]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.fbact; if (k === 'continue' && typeof lfNext === 'function') lfNext(); }));
  app.querySelectorAll('[data-lfmcq]').forEach((b) => b.addEventListener('click', () => {
    if (!LF || LF.picked !== null) return;
    const st = LF.steps[LF.i];
    const q = st.t === 'dial' ? (st.d.q || [])[0] : st.item;
    const i = +b.dataset.lfmcq;
    LF.picked = i;
    st.ok = (i === q.a);
    if (i === q.a) { LF.ok++; sfx('ok'); haptic(12); } else { sfx('no'); haptic([18, 40, 18]); }
    render(); if (LF && LF.picked !== null) lfScrollNext();
  }));
  app.querySelectorAll('[data-lfsay]').forEach((b) => b.addEventListener('click', () => {
    if (!LF) return;
    LF._tried = true;
    const st = LF.steps[LF.i]; if (!st) return;
    const target = st.t === 'rec' ? st.say : (st.item && st.item.model);
    if (!target) return;
    srListen(target, (res) => {
      if (!LF) return;
      if (res.state === 'listening') { LF.spk = res; render(); return; }
      if (res.state === 'done') {
        LF.spkBest = Math.max(LF.spkBest || 0, res.score || 0);
        st.spkBest = LF.spkBest;
        skHit('speak', (res.score || 0) >= 0.7);
        const heard = String(res.heard || '');
        const item = st.item || {};
        const target = String(item.model || st.say || '');
        st.tries = (st.tries || 0) + 1;
        let verdict;
        const canAsk = typeof tsayJudge === 'function' && typeof aiOnline === 'function' && aiOnline();
        if (st.answerType) {
          /* «إجابة»: الحكم للموديل على سؤال واحد — «هل الرد ده بيجاوب على السؤال؟»
             ومفيش حكم محلي هنا خالص: الفحص المحلي صمام أمان اتجاه واحد بس (تحت). */
          /* مفيش موديل؟ الفحص المحلي بيحكم على طول بدل «مش قادر أراجع» */
          if (canAsk) verdict = { ok: false, pending: true, notes: [] };
          else { const c = lfSayCheck(heard, lfSaySpec(st)); verdict = { ok: !!c.ok, notes: c.notes || [] }; }
        } else {
          /* «تقليد»: الجملة قدامه — مقارنة بالنص مش حكم على إجابة */
          const v = srView(res);
          verdict = { ok: v.ok, notes: [] };
          if (!v.ok && st.tries < 2) verdict.retry = true;
        }
        LF.spk = Object.assign({}, res, { verdict: verdict });
        render();
        if (st.answerType && canAsk) {
          const ask = item.q || st.ar || '';
          Promise.resolve(tsayJudge(heard, { ar: ask, copy: false })).then((v) => {
            if (!LF || LF.steps[LF.i] !== st || !LF.spk) return;
            if (!v) {
              /* كل المزوّدين رفضوا: الحكم يرجع للمحرك المحلي ويمشي — مش «مش قادر أراجع» */
              const chk = lfSayCheck(heard, lfSaySpec(st));
              const okL = (chk.ok !== false);
              const nvL = { ok: okL, notes: [] };
              if (!okL && st.tries < 2) nvL.retry = true;
              LF.spk = Object.assign({}, LF.spk, { verdict: nvL });
              render();
              return;
            }
            let ok = (v.answers !== false);
            /* صمام أمان اتجاه واحد: يقدر يحوّل الرفض لـ«تمام»، وعمره ما بيرفض */
            if (!ok) { const chk = lfSayCheck(heard, lfSaySpec(st)); if (chk.ok === true) ok = true; }
            const note = String(v.hint || v.why || '').trim();
            const nv = { ok: ok, notes: note ? [note] : [] };
            if (!ok && st.tries < 2) nv.retry = true;
            LF.spk = Object.assign({}, LF.spk, { verdict: nv });
            render();
          }).catch(() => {
            if (!LF || LF.steps[LF.i] !== st || !LF.spk) return;
            /* السلسلة كلها سقطت: المحلي يحكم ويكمّل — مفيش «مش قادر أراجع» */
            const chk = lfSayCheck(heard, lfSaySpec(st));
            const okL = (chk.ok !== false);
            const nvL = { ok: okL, notes: [] };
            if (!okL && st.tries < 2) nvL.retry = true;
            LF.spk = Object.assign({}, LF.spk, { verdict: nvL });
            render();
          });
        }
        return;
      }
      LF.spk = res;
      render();
    });
  }));
  const mdOk = app.querySelector('[data-lfmodalok]'); if (mdOk) mdOk.addEventListener('click', () => { LFMODAL = null; closeModal(); render(); });
  const mdWrap = app.querySelector('[data-lfmodal]');
  if (mdWrap) mdWrap.addEventListener('click', (e) => { if (e.target === mdWrap) { LFMODAL = null; closeModal(); render(); } });
  /* النافذة بتتنقل لبرّة الحاوية عشان تغطي شريط التنقّل السفلي (z-index الحاوية أقل منه) */
  const mdNode = app.querySelector('[data-lfmodal]');
  if (mdNode && LFMODAL) { try { if (mdNode.parentElement !== document.body) document.body.appendChild(mdNode); } catch (e) {} }
  else closeModal();
  app.querySelectorAll('[data-lfskip]').forEach((b) => b.addEventListener('click', () => { if (LF) { LF.skipped = true; const st = LF.steps[LF.i]; if (st) st.skipped = true; render(); } }));
  app.querySelectorAll('[data-lfseq]').forEach((b) => b.addEventListener('click', () => {
    const st = LF && LF.steps[LF.i];
    if (st && st.d && st.d.lines) speakSeq(st.d.lines.map((l) => l[1]), .9);
  }));
  app.querySelectorAll('[data-lfrp]').forEach((b) => b.addEventListener('click', () => { rpStart(+b.dataset.lfrp); go('rp', { n: +b.dataset.lfrp }); }));
  app.querySelectorAll('[data-lforder]').forEach((b) => b.addEventListener('click', () => {
    const el = document.getElementById('lfIn'); if (!el || !LF) return;
    LF.typed = (LF.typed ? LF.typed + ' ' : '') + b.textContent;
    el.value = LF.typed;
  }));
  const sIn = app.querySelector('#storyIn');
  if (sIn) {
    sIn.addEventListener('input', () => { if (SEP) SEP.typed = sIn.value; });
    sIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); storySend(); } });
  }
  const sSend = app.querySelector('[data-storysend]'); if (sSend) sSend.addEventListener('click', () => storySend());
  app.querySelectorAll('[data-rp]').forEach((b) => b.addEventListener('click', () => { rpStart(+b.dataset.rp); go('rp', { n: +b.dataset.rp }); }));
  app.querySelectorAll('[data-rprestart]').forEach((b) => b.addEventListener('click', () => { rpStart(+b.dataset.rprestart); render(); }));
  const rps = app.querySelector('[data-rpsay]');
  if (rps && RP) { const s0 = rpScene(RP.n); if (s0 && s0.turns[RP.i]) rps.addEventListener('click', () => speak(s0.turns[RP.i].them, .9)); }
  app.querySelectorAll('[data-rpopt]').forEach((b) => b.addEventListener('click', () => { if (RP) rpAccept(b.dataset.rpopt); }));
  app.querySelectorAll('[data-rpuse]').forEach((b) => b.addEventListener('click', () => { if (RP) rpAccept(b.dataset.rpuse); }));
  const rpIn = app.querySelector('#rpIn');
  if (rpIn) {
    rpIn.addEventListener('input', () => { if (RP) RP.typed = rpIn.value; });
    rpIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); rpSend(); } });
  }
  const rpSendBtn = app.querySelector('[data-rpsend]'); if (rpSendBtn) rpSendBtn.addEventListener('click', () => rpSend());
  app.querySelectorAll('[data-topic]').forEach((t) => t.addEventListener('click', () => go('topic', { topic: t.dataset.topic })));
  app.querySelectorAll('[data-session-topic]').forEach((t) => t.addEventListener('click', () => {
    startTopicSession(t.dataset.sessionTopic);
  }));
  app.querySelectorAll('[data-quiz]').forEach((t) => t.addEventListener('click', () => startQuiz(t.dataset.quiz)));
  app.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
    if (!quiz || quiz.picked !== null) return;
    const idx = +b.dataset.opt, q = quiz.qs[quiz.i];
    const ok = q.opts[idx].id === q.w.id;
    quiz.picked = idx;
    q.ok = ok;
    /* الكلمة بتتسجل في words — من غيرها «بدأتها/متقنتها» تفضل صفر */
    try {
      const today = todayKey();
      touchDay();
      if (q.w && q.w.id) {
        applyWord(q.w.id, 'mcq', ok, today);
        S.days[today] = (S.days[today] || 0) + 1;
      }
    } catch (e) {}
    if (ok) {
      quiz.correct++; addXp(6); sfx('ok'); haptic(10);
      if (bookHas(q.w.id) && bookRight(q.w.id)) toast('خرجت من دفتر الأخطاء: ' + q.w.en);
    } else {
      quiz.wrong.push(q.w);
      bookAdd(q.w.id, {
        q: q.kind === 'ar2en' ? ('اكتب بالإنجليزي: ' + (q.w.ar || '')) : ('إيه معنى «' + (q.w.en || '') + '»؟'),
        said: optText(q.opts && q.opts[quiz.picked]),
        right: q.w.en || '',
        kind: 'اختبار',
        reason: q.why || ''
      });
      sfx('no'); haptic([18, 40, 18]);
    }
    render();
    setTimeout(() => {
      quiz.i++; quiz.picked = null;
      if (quiz.i >= quiz.qs.length) {
        quiz.end = Date.now();
        const pct = Math.round((quiz.correct / quiz.qs.length) * 100);
        S.quizBest = S.quizBest || {};
        if (pct > (S.quizBest[quiz.topic] || 0)) S.quizBest[quiz.topic] = pct;
        save();
        if (pct >= 80) burst();
      }
      render();
    }, ok ? 750 : 1500);
  }));
  const qa = $('#quizAgain'); if (qa) qa.addEventListener('click', () => startQuiz(quiz.topic));
  if (quiz && quiz.qs[quiz.i] && quiz.qs[quiz.i].kind === 'listen' && quiz.spokeFor !== quiz.i) {
    quiz.spokeFor = quiz.i;
    const say = quiz.qs[quiz.i].w.en;
    setTimeout(() => speak(say), 260);
  }
  const hb = $('#hearBtn'); if (hb) hb.addEventListener('click', () => speak(sayOf(quiz.qs[quiz.i].w)));
  app.querySelectorAll('[data-deck]').forEach((b) => b.addEventListener('click', () => {
    const kind = b.dataset.deck;
    const items = kind === 'irregular'
      ? REF.irregular.map((r) => ({ en: r.b, ar: r.ar, pr: r.p + ' · ' + r.pp, say: r.b }))
      : REF.preps.map((r) => ({ en: r.prep, ar: r.ar, pr: r.ex, note: r.exAr, say: r.prep }));
    startSession({ mode: 'ref', title: kind === 'irregular' ? 'الأفعال الشاذة' : 'حروف الجر', items });
  }));
  app.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); speak(b.dataset.say); }));

  const start = $('#startBtn'); if (start) start.addEventListener('click', () => { startSession(); });
  app.querySelectorAll('[data-startsession]').forEach((b) => b.addEventListener('click', () => startSession()));
  const again = $('#againBtn'); if (again) again.addEventListener('click', () => {
    const wasBook = sess && sess.mode === 'book';
    const topic = sess && sess.topic;
    sess = null;
    if (wasBook && bookCount()) startBookSession();
    else if (topic) startTopicSession(topic);   /* B16: ما يخرجش من الموضوع */
    else startSession();
  });
  app.querySelectorAll('[data-teachdone]').forEach((b) => b.addEventListener('click', () => {
    if (!sess || sess.i >= sess.q.length) return;
    const it = sess.q[sess.i];
    const isW = sess.mode === 'word' || sess.mode === 'book';
    if (isW) markSeen(it.id);
    /* قرار المستخدم ٢٨ ديسمبر: جلسة الكلمات الجديدة تعليم بس — صفر أسئلة.
       التعليم بيسجل «شوهد» بس، والسؤال مكانه المراجعة بعد ما الكلمة تعدّي عليها فترة. */
    sess.ask = null;
    sess.i++;
    render();
    if (sess.i < sess.q.length) setTimeout(() => { if (sess && sess.q[sess.i]) speak(sayOf(sess.q[sess.i])); }, 260);
  }));
  const sp = app.querySelector('[data-sprodcheck]');
  if (sp) sp.addEventListener('click', (e) => {
    if (!sess || sess.i >= sess.q.length) return;
    const it2 = sess.q[sess.i];
    const el = document.getElementById('sprodIn');
    const typed = el ? el.value : '';
    const okp = normTyped(typed) === normTyped(it2.en) || normTyped(typed) === normTyped(sayOf(it2));
    grade(it2.id, okp ? 2 : 0, false, 'produce');
    addStudy(1);
    if (okp) { sfx('ok'); haptic(10); toast('كتبتها صح ✓'); } else { sfx('no'); haptic([18, 40, 18]); toast('الصح: ' + it2.en); }
    advanceSession(it2, okp ? 2 : 0, e);
  });
  app.querySelectorAll('[data-qopt]').forEach((b) => b.addEventListener('click', (e) => {
    if (!sess || !sess.ask || sess.ask.picked !== null) return;
    const i = +b.dataset.qopt, v = sess.ask, ok = i === v.a;
    const isW = sess.mode === 'word' || sess.mode === 'book';
    v.picked = i;
    if (isW) grade(v.w.id, ok ? 2 : 0, false, 'recall');
    render();
    if (ok) { sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
  }));
  app.querySelectorAll('[data-qnext]').forEach((b) => b.addEventListener('click', (e) => {
    if (!sess || !sess.ask || sess.ask.picked === null) return;
    const v = sess.ask, ok = v.picked === v.a, w = v.w;
    const isW = sess.mode === 'word' || sess.mode === 'book';
    sess.ask = null;
    /* الغلط: بطاقة التعليم ترجع في نفس الجلسة، وبعدها السؤال تاني — مرة واحدة بس */
    if (isW && !ok && !v.retried) sess.q.splice(sess.i + 1, 0, { ...w, teach: true, req: true, retried: true, rev: true });
    advanceSession(w, ok ? 2 : 0, e);
  }));

  const q = $('#q');
  if (q) q.addEventListener('input', () => {
    const v = q.value.trim().toLowerCase();
    const list = WORDS.filter((w) => w.t === route.topic && (!v || w.en.toLowerCase().includes(v) || w.ar.includes(v)));
    $('#list').innerHTML = list.length ? list.map(rowHtml).join('') : '<div class="empty">مفيش نتائج للبحث ده</div>';
    $('#list').querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); speak(b.dataset.say); }));
  });

  app.querySelectorAll('[data-reftab]').forEach((b) => b.addEventListener('click', () => { refTab = b.dataset.reftab; render(); }));
  app.querySelectorAll('[data-plan-days]').forEach((b) => b.addEventListener('click', () => {
    plan().days = +b.dataset.planDays; save(); render(); toast('الخطة: ' + fmt(plan().days) + ' يوم');
  }));
  app.querySelectorAll('[data-session-min]').forEach((b) => b.addEventListener('click', () => {
    plan().min = +b.dataset.sessionMin; save(); render(); toast('طول الجلسة اتغيّر');
  }));
  const goal = $('#goal');
  if (goal) goal.addEventListener('change', () => { S.goal = +goal.value; save(); try { S.reco = null; } catch (e) {} toast('أقصى جديد في اليوم: ' + S.goal + ' كلمة'); });
  const sb = $('#soundBtn');
  if (sb) sb.addEventListener('click', () => { S.sound = !S.sound; save(); render(); });
  app.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
    S.theme = b.dataset.themeSet; save(); applyTheme();
setTimeout(markBooted, 2500);   /* شبكة أمان: مفيش قفل كتابة دايم */ render();
    toast('الوضع: ' + ({ light: 'فاتح', white: 'أبيض', dark: 'غامق' }[S.theme]));
  }));
  app.querySelectorAll('[data-bopt]').forEach((b) => b.addEventListener('click', (e) => {
    if (!BOOKP || !BOOKP.ask || BOOKP.ask.picked !== null) return;
    const k = +b.dataset.bopt, v = BOOKP.ask, id = v.w.id, ok = k === v.a;
    v.picked = k;
    if (ok) {
      grade(id, 2, false, 'recall');
      const removed = bookRight(id);
      BOOKP.right++; BOOKP.res = { id: id, ok: true, removed: removed };
      if (removed) { BOOKP.done++; toast('خرجت من الدفتر: ' + v.w.en); }
    } else {
      grade(id, 0, false, 'recall');
      BOOKP.wrong++; BOOKP.res = { id: id, ok: false, removed: false };
    }
    render();
    if (ok) { sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
  }));
  app.querySelectorAll('[data-bnext]').forEach((b) => b.addEventListener('click', () => {
    if (!BOOKP) return;
    const r = BOOKP.res; BOOKP.res = null; BOOKP.ask = null;
    if (r) {
      if (r.removed) { const k2 = BOOKP.q.indexOf(r.id); if (k2 >= 0) BOOKP.q.splice(k2, 1); }
      else if (!r.ok) { BOOKP.q.splice(Math.min(BOOKP.i + 2, BOOKP.q.length), 0, r.id); BOOKP.i++; }
      else BOOKP.i++;
    }
    render();
  }));
  const bAg = $('#bookAgain');
  if (bAg) bAg.addEventListener('click', () => { BOOKP = null; bookPractice(); render(); });
  /* معمل الاستماع */
  app.querySelectorAll('[data-lstart]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.lstart;
    if (k === 'dict') { DICT = null; go('dict'); } else go('diallist');
  }));
  const dck = app.querySelector('[data-dictcheck]'); if (dck) dck.addEventListener('click', () => { const el = document.querySelector('#dictInput'); if (el) DICT.typed = el.value; dictCheck(); });
  const dnx = app.querySelector('[data-dictnext]'); if (dnx) dnx.addEventListener('click', dictNext);
  app.querySelectorAll('[data-dictplay]').forEach((b) => b.addEventListener('click', () => { const it = DICT && DICT.items[DICT.i]; if (it) speak(it.say, b.dataset.dictplay === 'slow' ? .62 : .85); }));
  const din = app.querySelector('#dictInput'); if (din) din.addEventListener('input', () => { DICT.typed = din.value; });
  app.querySelectorAll('[data-dial]').forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.dial; if (n) { DIAL = null; go('dial', { n: n }); } }));
  app.querySelectorAll('[data-dialplay]').forEach((b) => b.addEventListener('click', () => { const d = DIALOGS.filter((x) => x.n === DIAL.n)[0]; if (d) speakSeq(d.lines.map((l) => l[1]), b.dataset.dialplay === 'slow' ? .68 : .88); }));
  const dq = app.querySelector('[data-dialq]'); if (dq) dq.addEventListener('click', () => { DIAL.phase = 'q'; DIAL.qi = 0; DIAL.res = null; DIAL.typed = ''; DIAL.answered = false; DIAL.checking = false; DIAL.notes = []; render(); });
  const dl = app.querySelector('[data-diallisten]'); if (dl) dl.addEventListener('click', () => { DIAL.phase = 'listen'; render(); });
  const dnx2 = app.querySelector('[data-dialnext]'); if (dnx2) dnx2.addEventListener('click', dialNext);
  const dch = app.querySelector('[data-dialcheck]'); if (dch) dch.addEventListener('click', dialCheck);
  app.querySelectorAll('[data-tech]').forEach((b) => b.addEventListener('click', () => { const p = b.dataset.tech.split(':'); go('technique', { k: p[0], id: p[1] }); }));
  const tck = app.querySelector('[data-techcheck]'); if (tck) tck.addEventListener('click', techCheck);
  const tin = app.querySelector('#techIn'); if (tin) tin.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); techCheck(); } });
  const tnx = app.querySelector('[data-technext]'); if (tnx) tnx.addEventListener('click', () => { const kk = TECHST.k; TECHST = null; go('skill', { k: kk }); });
  app.querySelectorAll('[data-techplay]').forEach((b) => b.addEventListener('click', () => { const p = TECHST ? (TECH[TECHST.k] || []).filter((x) => x.id === TECHST.id)[0] : null; if (p && p.say) speak(p.say, b.dataset.techplay === 'slow' ? .62 : .8); }));
  app.querySelectorAll('[data-pron]').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.pron; PRON = null; PURL = null; PSR = null; go('pron', { i: i }); }));
  const pp = app.querySelector('[data-pronplay]'); if (pp) pp.addEventListener('click', () => { sndAbort(); const pool = pronPool().slice(0, 30); const p = pool[PRON.i]; if (p) speak(p.say, pp.dataset.pronplay === 'slow' ? .62 : .85); });
  const prec = app.querySelector('[data-pronrec]'); if (prec) prec.addEventListener('click', pronToggleRec);
  const pmine = app.querySelector('[data-pronmine]'); if (pmine) pmine.addEventListener('click', pronPlayMine);
  const pchk = app.querySelector('[data-proncheck]'); if (pchk) pchk.addEventListener('click', pronCheck);
  /* معمل الأصوات */
  app.querySelectorAll('[data-sndgroup]').forEach((b) => b.addEventListener('click', () => sndStart(b.dataset.sndgroup)));
  const sndMixEl = app.querySelector('[data-sndmix]'); if (sndMixEl) sndMixEl.addEventListener('click', () => sndStart('mix'));
  const sndPlayEl = app.querySelector('[data-sndplay]'); if (sndPlayEl) sndPlayEl.addEventListener('click', () => { sndAbort(); const c = sndCur(); if (c) speak(c.p.a, sndPlayEl.dataset.sndplay === 'slow' ? .6 : .85); });
  const sndMicEl = app.querySelector('[data-sndmic]'); if (sndMicEl) sndMicEl.addEventListener('click', sndListen);
  const sndNextEl = app.querySelector('[data-sndnext]'); if (sndNextEl) sndNextEl.addEventListener('click', sndNext);
  const sndBackEl = app.querySelector('[data-sndback]'); if (sndBackEl) sndBackEl.addEventListener('click', () => { sndAbort(); SND = null; render(); });
  app.querySelectorAll('[data-ltest]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.ltest === '') return; const n = +b.dataset.ltest; const t = ltestList().filter((x) => x.n === n)[0]; if (t) ltestStart(t); }));
  const lck = app.querySelector('[data-ltcheck]'); if (lck) lck.addEventListener('click', ltestCheck);
  const lnx = app.querySelector('[data-ltnext]'); if (lnx) lnx.addEventListener('click', ltestNext);
  const lag = app.querySelector('[data-ltagain]'); if (lag) lag.addEventListener('click', () => { const n = +lag.dataset.ltagain; const t = ltestList().filter((x) => x.n === n)[0]; if (t) ltestStart(t); });
  const lin = app.querySelector('#ltIn'); if (lin) lin.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ltestCheck(); } });
  app.querySelectorAll('[data-ltplay]').forEach((b) => b.addEventListener('click', () => { if (LT && LT.qs[LT.i] && LT.qs[LT.i].say) speak(LT.qs[LT.i].say, b.dataset.ltplay === 'slow' ? .62 : .8); }));
  const wck = app.querySelector('[data-wcheck]'); if (wck) wck.addEventListener('click', wCheck);
  const wag = app.querySelector('[data-wagain]'); if (wag) wag.addEventListener('click', wAgain);
  app.querySelectorAll('[data-wtask]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.wtask) go('write', { n: +b.dataset.wtask }); }));
  for (let wi = 0; wi < 3; wi++) { const el = app.querySelector('#wIn' + wi); if (el) el.addEventListener('input', () => { WRITE.texts[wi] = el.value; }); }
  const dinp = app.querySelector('#dialInput'); if (dinp) dinp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); dialCheck(); } });
  /* الحكاية */
  app.querySelectorAll('[data-story]').forEach((b) => b.addEventListener('click', () => { const n = +b.dataset.story; if (n) storyStart(n); }));
  const sqq = app.querySelector('[data-storyq]'); if (sqq) sqq.addEventListener('click', () => { SEP.phase = 'q'; SEP.qi = 0; SEP.picked = null; render(); });
  const sback = app.querySelector('[data-storyback]'); if (sback) sback.addEventListener('click', () => { SEP.phase = 'read'; render(); });
  const ssay = app.querySelector('[data-storysay]'); if (ssay) ssay.addEventListener('click', () => { const e = STORY.filter((x) => x.n === SEP.n)[0]; speak(e.text); });
  const snx = app.querySelector('[data-storynext]'); if (snx) snx.addEventListener('click', storyNextQ);
  app.querySelectorAll('[data-storyans]').forEach((b) => b.addEventListener('click', () => { if (SEP.picked === null) storyAnswer(+b.dataset.storyans); }));
  app.querySelectorAll('[data-gloss]').forEach((u) => u.addEventListener('click', () => storyGlossTap(+u.dataset.gloss)));
  /* سرعة القراءة — الربط لازم يكون بره بلوك التمارين */
  const spst = app.querySelector('[data-speedstart]'); if (spst) spst.addEventListener('click', startSpeed);
  const spsp = app.querySelector('[data-speedstop]'); if (spsp) spsp.addEventListener('click', stopSpeed);

  /* ---------- الوحدات والجلسة اليومية ---------- */
  if (route.name === 'test' || route.name === 'drill' || route.name === 'lessonrun' || route.name === 'daily' || route.name === 'review' || route.name === 'newwords' || route.name === 'bookrun') {
    const ss = app.querySelector('[data-speedstart]'); if (ss) ss.addEventListener('click', startSpeed);
    const sp = app.querySelector('[data-speedstop]'); if (sp) sp.addEventListener('click', stopSpeed);
    const quit = app.querySelector('[data-quit]');
    if (quit) quit.addEventListener('click', () => { RUN = null; go('home'); });
    app.querySelectorAll('[data-teachdone]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN || !RUN.steps[RUN.i]) return;
      const it = RUN.steps[RUN.i], w = it.w;
      markSeen(w.id);
      /* قرار المستخدم: تعليم بس في أول لقاء — مفيش سؤال في نفس الجلسة */
      RUN.verify = null;
      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null;
      if (RUN.i >= RUN.steps.length) finishRun(); else render();
    }));
    const pchk = app.querySelector('[data-prodcheck]');
    if (pchk) pchk.addEventListener('click', () => {
      if (!RUN || !RUN.steps[RUN.i]) return;
      const it = RUN.steps[RUN.i], w = it.w;
      const el = document.getElementById('prodIn');
      const typed = el ? el.value : '';
      const ok = normTyped(typed) === normTyped(w.en) || normTyped(typed) === normTyped(sayOf(w));
      RUN.prod = { w: w, ok: ok, typed: typed };
      if (ok) {
        grade(w.id, 2, false, 'produce'); addStudy(1);
        RUN.ok++; skHit('word', true); addXp(6); sfx('ok'); haptic(10);
        if (bookHas(w.id) && bookRight(w.id)) toast('خرجت من دفتر الأخطاء: ' + w.en);
      } else {
        /* الغلط ما بيتحسبش إنتاج */
        grade(w.id, 0, false, 'produce', String((RUN.prod && RUN.prod.typed) || ''), 'اكتب الكلمة: ' + (w.ar || w.en || ''));
        addStudy(1);
        skHit('word', false); sfx('no'); haptic([18, 40, 18]);
      }
      render();
    });
    const pnxt = app.querySelector('[data-prodnext]');
    if (pnxt) pnxt.addEventListener('click', () => { if (RUN) { RUN.prod = null; nextStep(); } });
    app.querySelectorAll('[data-vopt]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN || !RUN.verify) return;
      const it = RUN.steps[RUN.i], w = it.w, ok = +b.dataset.vopt === RUN.verify.a;
      RUN.verify = null;
      const g = ok ? 2 : 0;
      grade(w.id, g, !!it.req, 'recall'); addStudy(1);
      if (g >= 2) { RUN.ok++; skHit('word', true); addXp(6); sfx('ok'); haptic(10); if (bookHas(w.id) && bookRight(w.id)) toast('خرجت من دفتر الأخطاء: ' + w.en); }
      else {
        skHit('word', false);
        bookAdd(w.id, { q: 'إيه معنى «' + (w.en || '') + '»؟', said: optText(it.opts && it.opts[+b.dataset.vopt]), right: w.ar || w.en || '', kind: 'كلمة', reason: '' });
        sfx('no'); haptic([18, 40, 18]);
        /* الغلط: بطاقة التعليم ترجع في نفس الجلسة، وبعدها السؤال تاني — مرة واحدة بس */
        if (!it.retried) RUN.steps.splice(Math.min(RUN.i + 2, RUN.steps.length), 0, { ...it, teach: true, retried: true, req: true });
      }
      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null; RUN.verify = null;
      if (RUN.i >= RUN.steps.length) finishRun(); else render();
    }));
    app.querySelectorAll('[data-ans]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN || RUN.picked !== null) return;
      const i = +b.dataset.ans, it = RUN.steps[RUN.i];
      const ok = i === it.a;
      RUN.picked = i;
      skHit(it.sec, ok);
      const row = {
        q: String(it.q || ((it.before || '') + ' ___ ' + (it.after || '')) || '').slice(0, 300),
        said: optText(it.opts && it.opts[i]),
        right: optText(it.opts && it.opts[it.a]),
        kind: 'اختبار',
        reason: String(it.why || '').slice(0, 300)
      };
      /* grade بيسجّل الغلطة بنفسه — نداء واحد، مش اتنين (كانت الغلطة الواحدة بتتعدّ مرتين) */
      if (it.w) grade(it.w.id, ok ? 2 : 0, false, 'produce', row.said, row.q, row);
      addStudy(1);
      if (ok) { RUN.ok++; addXp(6); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
      const run = b.closest('.run');
      run.querySelectorAll('[data-ans]').forEach((o, k) => { o.disabled = true; if (k === it.a) o.classList.add('ok'); else if (k === i) o.classList.add('bad'); });
      run.insertAdjacentHTML('beforeend', feedbackHtml(it));
      const nb = run.querySelector('[data-next]');
      if (nb) nb.addEventListener('click', nextStep);
      autoAdvance(ok);
    }));
    app.querySelectorAll('[data-order]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN) return;
      RUN.built.push({ idx: +b.dataset.order }); RUN.picked = null; render();
    }));
    app.querySelectorAll('[data-unorder]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN) return;
      RUN.built.splice(+b.dataset.unorder, 1); render();
    }));
    const chk = app.querySelector('[data-check]');
    if (chk) chk.addEventListener('click', () => {
      const it = RUN.steps[RUN.i];
      const built = RUN.built.map((x) => it.words[x.idx]).join(' ').toLowerCase().replace(/[.,!?]/g, '');
      const ok = built === it.a.toLowerCase().replace(/[.,!?]/g, '');
      RUN.picked = ok ? 0 : 1;
      skHit(it.sec, ok);
      addStudy(1);
      if (ok) { RUN.ok++; addXp(6); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
      render();
      autoAdvance(ok);
    });    const tchk = app.querySelector('[data-typecheck]');
    const tin = app.querySelector('#typeIn');
    if (tin) {
      const go2 = () => { const b2 = app.querySelector('[data-typecheck]'); if (b2) b2.click(); };
      tin.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go2(); } });
      if (!tin.disabled) setTimeout(() => tin.focus(), 60);
    }
    if (tchk) tchk.addEventListener('click', () => {
      const it = RUN.steps[RUN.i];
      const el = app.querySelector('#typeIn');
      const val = ((el && el.value) || '').trim();
      if (!val) { toast('اكتب الإجابة الأول'); return; }
      const norm = (x) => String(x).toLowerCase().replace(/[’]/g, "'").replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ').trim();
      const ok = norm(val) === norm(it.a) || (Array.isArray(it.alt) && it.alt.some((x) => norm(x) === norm(val)));
      RUN.typed = val; RUN.picked = ok ? it.a : -1;
      skHit(it.sec, ok);
      addStudy(1);
      if (ok) { RUN.ok++; addXp(6); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
      render();
    });
    const nx = app.querySelector('[data-next]');
    if (nx) nx.addEventListener('click', nextStep);
    const rc = app.querySelector('[data-rec]');
    if (rc) rc.addEventListener('click', toggleRec);
    app.querySelectorAll('[data-scheck]').forEach((sc) => sc.addEventListener('click', () => { const it = RUN && RUN.steps[RUN.i]; if (it) speakCheck(it.model); }));
    const spkPass = app.querySelector('[data-speakpass]');
    if (spkPass) spkPass.addEventListener('click', speakSelfPass);
    const micOn = () => { try { return !!(SRES && SRES.state === 'listening'); } catch (e) { return false; } };
    if (RUN && !RUN.done && RUN.steps[RUN.i] && RUN.spokeFor !== RUN.i && !micOn()) {
      RUN.spokeFor = RUN.i;
      const it = RUN.steps[RUN.i];
      const say = it.kind === 'word' ? it.w.en : it.say;
      if (say) setTimeout(() => { if (!micOn()) speak(say); }, 300);
    }
  }
  const rb = $('#resetBtn');
  if (rb) rb.addEventListener('click', () => {
    if (confirm('متأكد؟ هيمسح كل تقدمك.')) {
      S = DEFAULT(); save(); sess = null;
      /* مسح كل أثر محلي: جلسة شغالة + طابور مزامنة + كاش الذكاء الاصطناعي */
      try { if (typeof clearRun === 'function') clearRun(); else localStorage.removeItem(RUNKEY); } catch (e) {}
      /* الطابور بيتفضّى جوه cloudWipeAll بعد نجاح الـDELETE — لو فضّيناه هنا، عنصر المسح يترمى قبل ما يتبعت */
      if (!(typeof CloudAuth !== 'undefined' && CloudAuth.session && CloudAuth.session())) { try { if (typeof SyncQueue !== 'undefined' && SyncQueue.clear) SyncQueue.clear(); } catch (e) {} }
      try { AI_CACHE_PREFIXES.forEach((pf) => { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(pf) === 0) ks.push(k); } ks.forEach((k) => localStorage.removeItem(k)); }); localStorage.removeItem('a1_story'); } catch (e) {}
      toast('اتمسح، نبدأ من جديد'); go('home');
      /* المسح المحلي لوحده مش كفاية: الـpull بيرجّع الصفوف من السحابة.
         بنمسح السحابة كمان، ولو فشل بنقول للمستخدم بصراحة. */
      if (typeof cloudWipeAll === 'function') {
        cloudWipeAll().then((r) => {
          /* reset_at لازم يتحفظ محليًا — من غيره الجهاز اللي مسح بيسحب بياناته القديمة تاني */
          try {
            const at = Date.parse((r && r.resetAt) || 0) || 0;
            if (at) { S.resetAt = at; save(); }
          } catch (e) {}
          if (r && r.ok) toast('اتمسح من السحابة كمان');
          else toast('اتمسح من الجهاز — مسح السحابة ماحصلش. افتح التطبيق تاني وكرر المسح');
        }).catch(() => toast('اتمسح من الجهاز — مسح السحابة ماحصلش. افتح التطبيق تاني وكرر المسح'));
      }
    }
  });
}

/* ---------- boot ---------- */
applyTheme();
const _render = render;
/* ⚠️ render ممنوع ينادي الموديل — أي توليد هنا بيولّد نداء مع كل رسمة. */
render = function () { _render.apply(this, arguments); saveRunSoon(); };
/* أي خروج/تصغير: نحفظ الجلسة فورًا قبل ما الحالة تضيع */
window.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { saveRun(); } catch (e) {} } });
window.addEventListener('pagehide', () => { try { saveRun(); } catch (e) {} });
RUN = loadRun();
route = parseHash();
/* ⚠️ تغيير route ممنوع ينادي الموديل — التوليد في talkOpen/talkNewTopic بس. */
var NAV_PUSH = false;
window.addEventListener('hashchange', () => { route = parseHash(); render(); });
/* الاسم/الـmetadata مش بتيجي في توكن الدخول — بنجيبها من السيرفر مرة عند الإقلاع */
try {
  if (typeof CloudAuth !== 'undefined' && CloudAuth.isIn && CloudAuth.isIn() && CloudAuth.getUser) {
    CloudAuth.getUser().then(() => { try { if (syncName()) render(); } catch (e) {} }).catch(() => {});
  }
} catch (e) {}
window.addEventListener('popstate', () => { NAV_PUSH = false; route = parseHash(); render(); NAV_PUSH = true; });
/* نسختين لشريط التنقل: ?nav=a أو ?nav=b (الافتراضي ب) */
(function () {
  const v = (String(location.search).match(/[?&]nav=([ab])/) || [])[1] || 'b';
  const set = () => { document.body.classList.remove('nav-a', 'nav-b'); document.body.classList.add('nav-' + v); };
  if (document.body) set(); else document.addEventListener('DOMContentLoaded', set);
})();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
/* ---------- PWA: تحديث آمن — إشعار، مفيش إعادة تحميل صامتة ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    /* رقم الشريط = نسخة الـSW الجديدة، ومش بيظهر غير لو هي أحدث من الصفحة.
       لو مقدرناش نقرا الرقم، مفيش شريط: شريط غلط أوحش من مفيش شريط. */
    const notify = () => {
      try {
        fetch('./sw.js?ts=' + Date.now(), { cache: 'no-store' })
          .then((r) => r.text())
          .then((t) => {
            const m = String(t).match(/CACHE = 'a1w-v([0-9.]+)-/);
            if (!m) return;
            if (verNewer(m[1], APP_VER)) showUpdateBar(m[1]);
          })
          .catch(() => {});
      } catch (e) {}
    };
    /* المتصفح بيؤجّل فحص sw.js — فبنسأله بنفسنا في كل فتحة وكل رجوع للتبويب.
       لما اسم الكاش يتغير، النسخة الجديدة تتسجّل، والتحديث يظهر في الشريط. */
    const ask = () => { try { reg.update(); } catch (e) {} };
    ask();
    setTimeout(ask, 4000);
    try { document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); }); } catch (e) {}
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) notify();
      });
    });
    /* لما المستخدم يدوس «تحديث»: نطلب من الـ SW الجديد ياخد المكان، وبعدها نعيد التحميل */
    const bar = () => {
      const b = document.getElementById('updgo');
      if (!b || b.dataset.wired) return;
      b.dataset.wired = '1';
      b.addEventListener('click', () => {
        const w = reg.waiting || reg.active;
        if (w) { try { w.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {} }
        setTimeout(() => { location.replace(location.pathname + '?v=' + Date.now() + (location.hash || '#/home')); }, 120);
      }, true);
    };
    const _barT = setInterval(() => { if (bar()) clearInterval(_barT); }, 1200);
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return;
    reloaded = true;
  });
}
/* لو localStorage فاضي وIDB فيه نسخة، نرجّعها قبل أول رسم */
try {
  window.addEventListener('error', (e) => noteErr('error', e && e.message, (e && e.filename ? e.filename.split('/').pop() : '') + ':' + (e && e.lineno ? e.lineno : '')));
  window.addEventListener('unhandledrejection', (e) => noteErr('promise', (e && e.reason && (e.reason.message || e.reason)) || 'rejection'));
  try { if (typeof CloudSync !== 'undefined' && CloudSync.startAutoFlush) CloudSync.startAutoFlush(); } catch (e) {}
  /* تصحيح عدّاد دروس المفردات لو كان اتضاعف قبل 5.147 */
  try {
    if (S && S.lp && S.sk && S.sk.word) {
      const set = {}; Object.keys(S.lp).forEach((k) => { const m = /^word:u?(\d+)$/.exec(k); if (m) set[m[1]] = 1; });
      const n = Object.keys(set).length;
      if (n > 0 && Number(S.sk.word.done || 0) > n) { S.sk.word.done = n; save(); }
    }
  } catch (e) {}
  /* ⚠️ ممنوع save() هنا: بيلتقط الحالة قبل ما hydrate/الجلسة ترجّع تقدّم المستخدم،
     فبيكتب الحالة الافتراضية فوق تقدّمه الحقيقي. القياس في الذاكرة وبس. */
  setTimeout(() => { try { S.perf = { boot: Math.round(performance.now()), at: Date.now(), v: APP_VER }; if (typeof cloudTelemetry === 'function') cloudTelemetry('boot', { ms: S.perf.boot }); } catch (e) {} }, 0);
} catch (e) {}
try { if (typeof CloudAuth !== 'undefined' && CloudAuth.consumeRedirect) { const back = CloudAuth.consumeRedirect(); if (back && CloudAuth.isIn()) afterAuth(); } } catch (e) {}
try { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { Store.flush(); } catch (e) {} } }); window.addEventListener('pagehide', () => { try { Store.flush(); } catch (e) {} }); } catch (e) {}
try { Store.hydrate().then((back) => { if (back) { S = mergeSeenLs(load()); render(); toast('رجّعت تقدمك من النسخة المحلية'); } }).then(() => { markBooted(); }).catch(() => { markBooted(); }).then(() => { try { if (typeof CloudAuth !== 'undefined' && CloudAuth.isIn()) { try { if (typeof syncName === 'function' && syncName()) render(); } catch (e) {} CloudAuth.ensureFresh().then((s) => { if (s) CloudSync.syncNow().then(() => { try { render(); } catch (e) {} }); }); } } catch (e) {} }); } catch (e) {}
/* الجلسة والتشغيل: localStorage أولًا، ولو ضاع نرجّعهم من IDB */
try { sess = loadSess(); } catch (e) {}
/* الجلسة المنتهية مش سبب بوابة دخول: التطبيق بيفتح على الحساب والتجديد بيحصل في الخلفية */
try { if (typeof CloudAuth !== 'undefined' && CloudAuth.isIn && CloudAuth.isIn() && CloudAuth.ensureFresh) setTimeout(() => { try { CloudAuth.ensureFresh().catch(() => {}); } catch (e) {} }, 1200); } catch (e) {}
try { backfillSkills(); } catch (e) {}
try { Store.kvRestore('a1_sess_v1').then((ok) => { if (ok && !sess) { sess = loadSess(); if (sess) { try { render(); } catch (e) {} } } }).catch(() => {}); } catch (e) {}
try { Store.kvRestore('a1_run_v2').then((ok) => { if (ok && !RUN) { const r = loadRun(); if (r) RUN = r; } }).catch(() => {}); } catch (e) {}

/* الديسكتوب: الشريط جوه حاوية بتعمل containing block فـposition:fixed بيتزح */
try {
  const navEl = document.getElementById('nav');
  if (navEl && window.matchMedia && window.matchMedia('(min-width:1024px)').matches) {
    if (navEl.parentElement !== document.body) document.body.appendChild(navEl);
  }
} catch (e) {}

/* ---------- كشف النسخة الجديدة ---------- */
function verNum(v) { return String(v || '').split('.').map(Number); }
function verNewer(a, b) { const x = verNum(a), y = verNum(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; }
function showUpdateBar(v) {
  if (document.getElementById('updbar')) return;
  const d = document.createElement('div');
  d.id = 'updbar';
  d.innerHTML = `<span>فيه نسخة جديدة${v ? ' (' + v + ')' : ''} — اضغط للتحديث</span><button id="updgo">تحديث</button>`;
  document.body.appendChild(d);
  try { document.body.classList.add('has-updbar'); } catch (e) {}
  document.getElementById('updgo').addEventListener('click', () => {
    /* النسخة الجديدة تاخد المكان، وبعدها reload نظيف */
    try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
    setTimeout(() => { location.replace(location.pathname + '?v=' + Date.now() + (location.hash || '#/home')); }, 250);
  });
}
let verChecked = 0;
function checkVersion() {
  if (Date.now() - verChecked < 60000) return;
  verChecked = Date.now();
  fetch('./?v=' + Date.now(), { cache: 'no-store' })
    .then((r) => r.text())
    .then((t) => { const m = t.match(/APP_VER = '([0-9.]+)'/); if (m && verNewer(m[1], APP_VER)) showUpdateBar(m[1]); })
    .catch(() => {});
}
setTimeout(checkVersion, 900);
setInterval(() => { try { checkVersion(); } catch (e) {} }, 45000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  checkVersion();
  /* المؤقتات بتتخنق في الخلفية: لما التاب يرجع، نقيس الوقت الفعلي ونفك أي قفل قديم */
  try {
    if (typeof TALK_GEN_BUSY !== 'undefined' && TALK_GEN_BUSY && (Date.now() - (TALK_GEN_AT || 0)) > 10000) {
      TALK_GEN_BUSY = false; TALK_GEN_AT = 0;
      Object.keys(TALK_GEN || {}).forEach((k) => { if (TALK_GEN[k] && TALK_GEN[k].st === 'busy') TALK_GEN[k] = { st: 'fail', msg: 'الوقت طال — جرّب تاني', at: Date.now() }; });
      try { render(); } catch (e) {}
    }
  } catch (e) {}
});
