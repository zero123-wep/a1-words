/* ================= تبويب «العب» — تلات ألعاب على نفس بنك الكلمات =================
   قاعدة واحدة: كل إجابة بتعدي على grade() زي أي مسار تاني في المنصة،
   فالصندوق المتباعد ودفتر الأخطاء والنقاط والستريك بيتحركوا من اللعب نفسه.
   مفيش canvas خالص: كل حاجة DOM عشان مسحة الأرقام العربي-هندي تشتغل. */
const GAMES = {
  match: { name: 'المطابقة', ico: 'grid', family: 'word', line: '٤ كلمات و٤ معاني مبعترين — دوس الكلمة وبعدها معناها', dur: 'جولة قصيرة', tint: 'violet' },
  rain: { name: 'الكلمات بتنزل', ico: 'bolt', family: 'word', line: 'الكلمة بتنزل من فوق — دوس معناها قبل ما تعدّي الخط الأحمر', dur: 'دقيقتين', tint: 'sky' },
  boss: { name: 'معركة الزعيم', ico: 'shield', family: 'word', line: 'كل إجابة صح ضربة للزعيم — ٣ قلوب ومعركة', dur: '٥ دقايق', tint: 'rose' }
};
function gameFamily(k) { return (GAMES[k] && GAMES[k].family) || 'word'; }
function gzIco(n, sz) { return (typeof IC !== 'undefined' && IC[n]) ? IC[n] : ico(n, sz || 22); }
/* ===== b349: الحركة والصوت — مولّدة في الكود، وفي وضع خفيف للموبايل الضعيف ===== */
const GZFX = { lite: null, noise: null, live: 0 };
function gzLite() {
  if (GZFX.lite !== null) return GZFX.lite;
  let lite = false;
  try {
    if (S.perf === 'full') lite = false;
    else if (S.perf === 'lite') lite = true;
    else {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) lite = true;
      if (Number(navigator.deviceMemory) && Number(navigator.deviceMemory) <= 2) lite = true;
    }
  } catch (e) {}
  GZFX.lite = lite;
  return lite;
}
function gzNoiseBuf() {
  if (GZFX.noise) return GZFX.noise;
  try {
    const AC2 = AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
    const n = Math.floor(AC2.sampleRate * 0.9);
    const b = AC2.createBuffer(1, n, AC2.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    GZFX.noise = b;
    return b;
  } catch (e) { return null; }
}
/* الأصوات الجديدة: انفجار · ضربة · موت الزعيم · كومبو · موجة */
function gzSnd(kind) {
  if (!S.sound) return;
  if (gzLite() && kind !== 'boom' && kind !== 'ok' && kind !== 'no') return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (GZFX.live >= 3) return;            /* سقف ٣ أصوات في نفس اللحظة */
    GZFX.live++;
    setTimeout(() => { GZFX.live = Math.max(0, GZFX.live - 1); }, 400);
    const t = AC.currentTime;
    const noise = (dur, cut, gain) => {
      const b = gzNoiseBuf(); if (!b) return;
      const src = AC.createBufferSource(); src.buffer = b;
      const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut;
      const g = AC.createGain(); g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(AC.destination);
      src.start(t); src.stop(t + dur);
    };
    const osc = (type, f0, f1, dur, gain) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(AC.destination);
      o.start(t); o.stop(t + dur);
    };
    if (kind === 'boom') { noise(0.18, 1200, 0.12); osc('sine', 80, 60, 0.22, 0.1); }
    else if (kind === 'hit') { osc('square', 150, 120, 0.06, 0.08); noise(0.04, 900, 0.05); }
    else if (kind === 'die') { osc('sawtooth', 400, 60, 0.9, 0.12); noise(0.9, 900, 0.1); }
    else if (kind === 'combo') { const st = Math.min(7, (GZ && GZ.combo) || 1); osc('sine', 680 * Math.pow(2, st / 12), 0, 0.15, 0.04); }
    else if (kind === 'wave') { osc('sine', 520, 0, 0.1, 0.04); setTimeout(() => { try { tone(660, 0.1); } catch (e) {} }, 100); setTimeout(() => { try { tone(820, 0.1); } catch (e) {} }, 200); }
    else if (kind === 'ok') { osc('sine', 680, 0, 0.11, 0.045); setTimeout(() => { try { tone(920, 0.13); } catch (e) {} }, 85); }
    else if (kind === 'no') { osc('sawtooth', 190, 120, 0.2, 0.035); }
  } catch (e) {}
}
/* ٨ جزيئات بس، وتتشال بعد الأنيميشن */
function gzBurst(host, color, n) {
  if (!host || gzLite()) return;
  const count = n || 8;
  for (let i = 0; i < count; i++) {
    const d = document.createElement('i');
    d.className = 'gzjx';
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const r = 40 + Math.random() * 30;
    d.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px');
    d.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
    d.style.background = color || 'var(--violet)';
    d.style.animationDelay = Math.round(Math.random() * 40) + 'ms';
    host.appendChild(d);
    d.addEventListener('animationend', () => { try { d.remove(); } catch (e) {} });
  }
}
function gzShake(el) {
  if (!el || gzLite()) return;
  el.classList.add('gzshake');
  setTimeout(() => { try { el.classList.remove('gzshake'); } catch (e) {} }, 200);
}
/* ===== b351: الزعيم وحش حقيقي بـSVG =====
   جسم له كتلة، دراعات بمخالب، قرون، عينين شريرين، وفم بأسنان.
   ٣ حالات تتشاف من بعيد: صاحي (هادي) · مضروب (فلاش + ارتداد) · غاضب تحت ٣٠٪ (لون وشكل).
   الدرع بيتطاير لما الصحة تخلص، وبعدها ينهار. */
function gzBossSvg(pct) {
  const angry = pct <= 30;
  return `<div class="gzbwrap ${angry ? 'angry' : ''}" id="gzbwrap">
    <svg class="gzboss" id="gzboss" viewBox="0 0 160 150" aria-hidden="true">
      <defs>
        <radialGradient id="gzAura" cx="50%" cy="45%" r="62%">
          <stop offset="0" stop-color="var(--rose,#E5484D)" stop-opacity=".38"/>
          <stop offset="1" stop-color="var(--rose,#E5484D)" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="gzBodyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="gzst1" stop-color="#6D5BD0"/>
          <stop offset="1" class="gzst2" stop-color="#3B2A86"/>
        </linearGradient>
        <linearGradient id="gzArmG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" class="gzst1" stop-color="#6D5BD0"/>
          <stop offset="1" class="gzst2" stop-color="#2E2069"/>
        </linearGradient>
      </defs>
      <ellipse class="gzaura" cx="80" cy="80" rx="74" ry="66" fill="url(#gzAura)"/>
      <!-- دراعات -->
      <g class="gzarm gzarmL">
        <path d="M34 74 q-20 6 -24 26 q-1 8 6 9 q7 1 9 -6 q4 -14 14 -18 z" fill="url(#gzArmG)"/>
        <path d="M12 104 l-7 8 l9 -1 l3 8 l5 -9 z" fill="#F5F2FF"/>
      </g>
      <g class="gzarm gzarmR">
        <path d="M126 74 q20 6 24 26 q1 8 -6 9 q-7 1 -9 -6 q-4 -14 -14 -18 z" fill="url(#gzArmG)"/>
        <path d="M148 104 l7 8 l-9 -1 l-3 8 l-5 -9 z" fill="#F5F2FF"/>
      </g>
      <!-- جسم -->
      <g class="gzbod">
        <path class="gzjelly" d="M80 22 q34 0 44 30 q10 30 -2 52 q-12 22 -42 22 q-30 0 -42 -22 q-12 -22 -2 -52 q10 -30 44 -30 z" fill="url(#gzBodyG)" stroke="#241756" stroke-width="3"/>
        <!-- قرون -->
        <path d="M46 34 q-10 -20 4 -26 q6 12 12 18 z" fill="#2E2069" stroke="#241756" stroke-width="2"/>
        <path d="M114 34 q10 -20 -4 -26 q-6 12 -12 18 z" fill="#2E2069" stroke="#241756" stroke-width="2"/>
        <!-- عيون شريرة -->
        <g class="gzeyes">
          <path class="gzbrow" d="M52 58 l22 7" stroke="#1A0F3D" stroke-width="6" stroke-linecap="round"/>
          <path class="gzbrow" d="M108 58 l-22 7" stroke="#1A0F3D" stroke-width="6" stroke-linecap="round"/>
          <ellipse class="gzeye" cx="64" cy="72" rx="12" ry="10" fill="#FFF"/>
          <ellipse class="gzeye" cx="96" cy="72" rx="12" ry="10" fill="#FFF"/>
          <circle class="gzpup" cx="64" cy="73" r="5.5" fill="#1A0F3D"/>
          <circle class="gzpup" cx="96" cy="73" r="5.5" fill="#1A0F3D"/>
          <circle class="gzglint" cx="62" cy="70" r="1.8" fill="#FFF"/>
          <circle class="gzglint" cx="94" cy="70" r="1.8" fill="#FFF"/>
        </g>
        <!-- فم بأسنان -->
        <path class="gzmaw" d="M56 98 q24 16 48 0 q-6 16 -24 16 q-18 0 -24 -16 z" fill="#2A0F2E"/>
        <path class="gzteeth" d="M60 99 l5 9 l5 -9 l5 9 l5 -9 l5 9 l5 -9 l5 9 l5 -9 l5 9 l5 -9" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linejoin="round"/>
      </g>
      <!-- الدرع: بيتطاير لما الصحة تخلص -->
      <g class="gzshieldg" id="gzshieldg">
        <path d="M128 52 l16 7 v14 q0 15 -16 22 q-16 -7 -16 -22 v-14 z" fill="var(--violet,#5B34E8)" stroke="#241756" stroke-width="2.5"/>
        <path d="M128 60 l8 4 v9 q0 8 -8 12 q-8 -4 -8 -12 v-9 z" fill="#B9A9FF" opacity=".55"/>
      </g>
    </svg>
    <i class="gzdmg" id="gzdmg"></i>
  </div>`;
}
let GZ = null;        /* الجولة الشغالة */
let GZ_T = null;      /* أي مؤقّت */
let GZ_R = 0;         /* requestAnimationFrame */
let GZ_LOCK = false;  /* قفل الإجابة اللي بعدها */

/* ---------- نتائج الألعاب (بتتخزن في نفس S) ---------- */
function gzData() {
  if (!S.games || typeof S.games !== 'object') S.games = {};
  Object.keys(GAMES).forEach((k) => {
    const d = S.games[k];
    if (!d || typeof d !== 'object') S.games[k] = { best: 0, plays: 0, at: 0 };
    if (typeof S.games[k].best !== 'number') S.games[k].best = 0;
    if (typeof S.games[k].plays !== 'number') S.games[k].plays = 0;
  });
  return S.games;
}
function gzSave(k, score) {
  const d = gzData()[k];
  d.plays++;
  d.at = Date.now();
  if (score > (d.best || 0)) { d.best = score; try { save(); } catch (e) {} return true; }
  try { save(); } catch (e) {}
  return false;
}

/* ===== b349: مصدر الألعاب بقى قسمَي صفحة الكلمات =====
   «كلمات الكتاب» = WORDS ناقص كلمات التعلم من الصفر، و«التعلم من الصفر» = zeroWordList().
   نفس الدوال اللي الصفحة بتحسب بيها، فمفيش رقمين ل نفس الحاجة. */
function gameSec(sec) {
  const v = String(sec || '');
  if (v === 'book' || v === 'zero') return v;
  try { return S.wordSec === 'zero' ? 'zero' : 'book'; } catch (e) { return 'book'; }
}
function gameWordPool(sec) {
  try { regWords(); } catch (e) {}
  const S1 = gameSec(sec);
  const zb = (typeof zeroBankIds === 'function') ? zeroBankIds() : {};
  let list = [];
  try {
    list = S1 === 'zero'
      ? zeroWordList().slice()
      : WORDS.filter((w) => !zb[w.id]).map((w) => ({ id: w.id, en: w.en, ar: w.ar, pr: w.pr, t: w.t, ta: w.ta, src: 'منصة' }));
  } catch (e) { list = []; }
  const out = [], seen = {};
  list.forEach((w) => {
    const en = String((w && w.en) || '').trim(), ar = String((w && w.ar) || '').trim();
    if (!en || !ar) return;
    if (/[\u0600-\u06FF]/.test(en)) return;
    const k = en.toLowerCase().replace(/\s+/g, ' ');
    if (seen[k]) return;
    seen[k] = 1;
    out.push({ id: w.id, en: en, ar: ar, pr: w.pr || '', t: w.t || (S1 === 'zero' ? 'التعلم من الصفر' : 'كتاب'), src: w.src || (S1 === 'zero' ? 'من الصفر' : 'منصة'), ep: w.ep || '', book: true, sec: S1 });
  });
  /* أقل من ٨: القسم التاني، وبعدها الوحدات، وبعدها البنك — من غير رسالة خطأ */
  if (out.length < 8) {
    const other = S1 === 'zero' ? 'book' : 'zero';
    if (other !== S1) {
      const o2 = gameWordPool(other).filter((w) => !seen[String(w.en).toLowerCase().replace(/\s+/g, ' ')]);
      if (o2.length) return out.concat(o2).slice(0, 60);
    }
    try {
      let ids = studiedWordIds() || {};
      const u = WORDS.filter((w) => ids[w.id]);
      if (u.length) return u;
    } catch (e) {}
    return out.length ? out : WORDS.slice(0, 40);
  }
  return out;
}
function gamePoolCount(sec) { return gameWordPool(sec).length; }
/* ---------- بنك الكلمات: قسم صفحة الكلمات المفتوح ---------- */
function gzPool() { return gameWordPool(); }
/* ترتيب الأسئلة: الأضعف والأقرب للاستحقاق الأول، والباقي عشوائي */
function gzOrder(pool) {
  const due = {};
  try { dueWords().forEach((w) => { due[w.id] = 1; }); } catch (e) {}
  const scored = pool.map((w) => ({ w, s: (due[w.id] ? 12 : 0) + (typeof wWeak === 'function' ? wWeak(w) : 0) + Math.random() }));
  scored.sort((a, b) => b.s - a.s);
  return scored.map((x) => x.w);
}
/* كلمات محتاجة تعليم سريع قبل الجولة (أقل من ٨ كلمات مبدوءة) */
function gzTeach() {
  if (Object.keys(S.words || {}).length >= 8) return [];
  const pool = gzPool();
  return pool.filter((w) => !S.words[w.id]).slice(0, 4);
}
/* ---------- مشتتات: من نفس الوحدة الأول، وبعدها من البنك، ومن غير تكرار معنى ---------- */
function gzKey(ar) {
  return String(ar == null ? '' : ar)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .split('/')[0]
    .replace(/[^\u0621-\u064A]+/g, '')
    .trim();
}
function gzOpts(w, n) {
  const want = Math.max(2, (n || 4) - 1);
  const used = {};
  used[gzKey(w.ar)] = 1;
  const out = [];
  /* b349: المشتتات من قسم اللعبة نفسه الأول (٤٥٧/١٠٤٢)، وبعدها البنك */
  const secPool = (function () { try { return gameWordPool(w.sec); } catch (e) { return []; } })();
  const near = shuffle(secPool.filter((x) => x.t === w.t && x.id !== w.id && x.ar));
  const far = shuffle(secPool.filter((x) => x.t !== w.t && x.ar).concat(WORDS.filter((x) => x.ar)));
  [near, far].forEach((src) => {
    if (out.length >= want) return;
    for (let i = 0; i < src.length && out.length < want; i++) {
      const k = gzKey(src[i].ar);
      if (!k || used[k]) continue;
      used[k] = 1;
      out.push(src[i].ar);
    }
  });
  return shuffle([w.ar].concat(out));
}
/* ---------- التسجيل: مسار واحد لكل إجابة ---------- */
function gzOk(w, kind) {
  const k = kind || 'recall';
  try { grade(w.id, 2, false, k); } catch (e) { failNote('تسجيل إجابة اللعبة', e); }
  try { skHit('word', true); } catch (e) {}   /* b324: اللعب كان بيحرّك XP والكلمة بس، مش «تدريب محلول» */
  try { addStudy(1); } catch (e) {}
  try { addXp(k === 'produce' ? 6 : 5); } catch (e) {}
  try { sfx('ok'); haptic(10); } catch (e) {}
}
function gzBad(w, kind, said, q) {
  const k = kind || 'recall';
  const qq = q || ('إيه معنى «' + ISO(w.en || '') + '»؟');
  try { grade(w.id, 0, false, k, said || '', qq); } catch (e) { failNote('تسجيل غلطة اللعبة', e); }
  try { skHit('word', false); } catch (e) {}
  try { addStudy(1); } catch (e) {}
  try { sfx('no'); haptic([16, 40, 16]); } catch (e) {}
}

/* ---------- هَب اللعبة: ٣ كروت ---------- */
function gzHub() {
  const d = gzData();
  const started = Object.keys(S.words || {}).length;
  const pool = gzPool().length;
  const best = (k) => (d[k].best ? fmt(d[k].best) : '—');
  return `<div class="screen"><div class="md">
    <div class="head">
      <div class="l"><div>
        <div class="h1">العب</div>
        <div class="sub">نفس كلماتك، بشكل لعبة — واللي بتغلط فيه بيرجعلك في المراجعة</div>
      </div></div>
      <div class="row" style="gap:8px">
        ${S.streak ? `<span class="chip amber">${fmt(S.streak)} يوم</span>` : ''}
        <span class="chip">${fmt(S.xp)} نقطة</span>
      </div>
    </div>
    <div class="gzsec">
      <button data-gzsec="book" class="${gameSec() === 'book' ? 'on' : ''}">${ico('book', 15)} كلمات الكتاب</button>
      <button data-gzsec="zero" class="${gameSec() === 'zero' ? 'on' : ''}">${ico('bolt', 15)} التعلم من الصفر</button>
    </div>
    <p class="sub" style="margin:8px 0 0">${cnt(gamePoolCount(), 'word')} ${gameSec() === 'zero' ? 'من التعلم من الصفر' : 'من كلمات الكتاب'} — اللعبة بتسحب منهم على طول.</p>
    ${started < 8 ? `<div class="card gznote">
      <b style="font-size:13.5px">قبل أول جولة</b>
      <p class="sub" style="margin-top:4px">لسه بدأت ${cnt(started, 'word')} بس. اللعبة هتبدأ بتعليم سريع لـ${cnt(4, 'word')} من وحدتك الأولى، وبعدها الجولة تبدأ.</p>
    </div>` : ''}
    <div class="gzlist">
      ${Object.keys(GAMES).map((k) => {
        const g = GAMES[k];
        return `<button class="gcard t-${g.tint}" data-go="game/${k}">
          <span class="gico">${gzIco(g.ico)}</span>
          <span class="gmain">
            <b>${g.name}</b>
            <span class="sub">${g.line}</span>
            <span class="gmeta"><span class="kbd">${g.dur}</span><span class="kbd">أحسن نتيجة ${best(k)}</span></span>
          </span>
          <span class="gchev">${IC.back}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="card gzfoot">
      <b style="font-size:13px">الكلمات اللي بتلعب بيها</b>
      <p class="sub" style="margin-top:4px">${cnt(pool, 'word')} في القسم اللي مختاره. الإجابة بتتسجل في نفس تقدمك: النقاط، الستريك، ودفتر الأخطاء — والغلط بيرجعلك في المراجعة.</p>
    </div>
  </div></div>`;
}
/* ---------- هيكل شاشة اللعب ---------- */
function gzScreen(k) {
  const g = GAMES[k] || GAMES.match;
  return `<div class="screen gz"><div class="md">
    <div class="gzhead">
      <button class="iconbtn" data-go="play" aria-label="رجوع">${IC.back}</button>
      <b class="gzname">${g.name}</b>
      <span class="gzhud" id="gzhud"></span>
    </div>
    <div class="gzmode" id="gzmode">
      <button data-gzmode="tap" class="on">لمس</button>
      <button data-gzmode="type">كتابة</button>
      <button data-gzmode="listen">استماع</button>
    </div>
    <div id="gzbody"></div>
  </div></div>`;
}
function gzHud(html) { const e = document.getElementById('gzhud'); if (e) e.innerHTML = html; }
function gzBody(html) { const e = document.getElementById('gzbody'); if (e) e.innerHTML = html; return e; }
function gzClear() {
  if (GZ_T) { clearInterval(GZ_T); clearTimeout(GZ_T); GZ_T = null; }
  if (GZ_R) { try { cancelAnimationFrame(GZ_R); } catch (e) {} GZ_R = 0; }
}
function gzStop() { gzClear(); GZ = null; GZ_LOCK = false; }

/* ---------- تعليم سريع قبل أول جولة ---------- */
function gzTeachStep() {
  const list = GZ.teach || [];
  if (!list.length) { gzBegin(); return; }
  const w = list[0];
  gzHud(`<span class="kbd">${fmt(GZ.teachDone + 1)} من ${fmt(list.length + GZ.teachDone)}</span>`);
  const box = gzBody(`<div class="gzq">
    <p class="sub" style="text-align:center">كلمة جديدة قبل ما نلعب</p>
    <div class="gzwordcard">
      <div class="gzbig" dir="ltr">${escH(w.en)}</div>
      <div class="gzar">${escH(w.ar)}</div>
      ${pronTxt(w) ? `<div class="sub">${pronTxt(w)}</div>` : ''}
      <button class="spk" data-gzsay="${escH(sayOf(w))}" aria-label="اسمع">${IC.vol}</button>
    </div>
    <button class="btn primary full" data-gzteachok style="margin-top:14px">فهمتها</button>
  </div>`);
  if (!box) return;
  box.querySelectorAll('[data-gzsay]').forEach((b) => b.addEventListener('click', () => { try { speak(b.getAttribute('data-gzsay')); } catch (e) {} }));
  const okb = box.querySelector('[data-gzteachok]');
  if (okb) okb.addEventListener('click', () => {
    try { markSeen(w.id); } catch (e) {}
    GZ.teachDone++;
    GZ.teach = list.slice(1);
    if (GZ.teach.length) gzTeachStep(); else gzBegin();
  });
  try { speak(sayOf(w)); } catch (e) {}
}

/* ---------- بدء الجولة ---------- */
function gzStart(k) {
  gzStop();
  const pool = gzOrder(gzPool());
  const mode = (S.gmode === 'type' || S.gmode === 'listen' || S.gmode === 'tap') ? S.gmode : 'tap';
  GZ = { k, pool, i: 0, score: 0, ok: 0, bad: 0, combo: 0, bestCombo: 0, t0: Date.now(), teach: gzTeach(), teachDone: 0, over: false, mode: mode };
  if (GZ.teach.length) { gzTeachStep(); return; }
  gzBegin();
}
function gzBegin() {
  if (!GZ) return;
  if (GZ.k === 'match') gzMatchInit();
  else if (GZ.k === 'rain') gzRainInit();
  else gzBossInit();
}
/* خد الكلمة الجاية من غير تكرار */
function gzNext() {
  if (!GZ) return null;
  if (GZ.i >= GZ.pool.length) { GZ.pool = gzOrder(gzPool()); GZ.i = 0; }
  const w = GZ.pool[GZ.i++];
  return w || null;
}
/* ---------- شاشة النهاية المشتركة ---------- */
function gzEnd(title, sub, score) {
  if (!GZ || GZ.over) return;
  GZ.over = true;
  gzClear();
  const rec = gzSave(GZ.k, score);
  const k = GZ.k;
  gzHud('');
  const acc = GZ.ok + GZ.bad ? Math.round((GZ.ok / (GZ.ok + GZ.bad)) * 100) : 0;
  const box = gzBody(`<div class="gzq gzdone">
    <div class="gzmedal">${ico('trophy', 34)}</div>
    <p class="h1" style="text-align:center;margin-top:8px">${title}</p>
    <p class="sub" style="text-align:center">${sub}</p>
    <div class="gzstats">
      <div><b>${fmt(score)}</b><span class="kbd">نقطة</span></div>
      <div><b>${fmt(GZ.ok)}</b><span class="kbd">صح</span></div>
      <div><b>${fmt(GZ.bad)}</b><span class="kbd">غلط</span></div>
      <div><b>${arDigits(fmt(acc))}٪</b><span class="kbd">دقة</span></div>
    </div>
    ${rec ? `<p class="kbd" style="text-align:center;color:var(--violet);font-weight:800">أحسن نتيجة لحد دلوقتي</p>` : ''}
    <button class="btn primary full" data-gzagain style="margin-top:14px">جولة تانية</button>
    <button class="btn full ghost" data-go="play" style="margin-top:8px;background:transparent;border:1px solid var(--line2);color:var(--ink2);box-shadow:none">رجوع للألعاب</button>
  </div>`);
  if (box) {
    const again = box.querySelector('[data-gzagain]');
    if (again) again.addEventListener('click', () => gzStart(k));
  }
  try { if (score > 0) addXp(4); } catch (e) {}
}

/* ================= ١) المطابقة ================= */
const GZ_MATCH = { pairs: 4, boards: 6, pen: 2000 };
function gzMatchInit() {
  GZ.b = 0; GZ.pen = 0; GZ.sel = null; GZ.failed = {}; GZ.board = [];
  gzMatchBoard();
  GZ_T = setInterval(() => { if (GZ && GZ.k === 'match' && !GZ.over) gzMatchTick(); }, 1000);
  gzMatchTick();
}
function gzMatchElapsed() {
  if (!GZ) return 0;
  return Math.max(0, Date.now() - GZ.t0 + (GZ.pen || 0));
}
function gzMatchTick() {
  const ms = gzMatchElapsed();
  const s = Math.floor(ms / 1000);
  const mm = Math.floor(s / 60), ss = s % 60;
  const pts = document.getElementById('gzpts');
  if (pts) pts.textContent = fmt(GZ.score) + ' نقطة';
  gzHud(`<span class="kbd">${GZ.b + 1} من ${fmt(GZ_MATCH.boards)}</span><span class="gzclock" dir="ltr">${arDigits(mm + ':' + (ss < 10 ? '0' + ss : ss))}</span><span class="kbd">${fmt(GZ.score)} نقطة</span>`);
}
function gzMatchBoard() {
  const words = [];
  const used = {};
  let guard = 0;
  while (words.length < GZ_MATCH.pairs && guard++ < 200) {
    const w = gzNext();
    if (!w) break;
    if (used[w.id]) continue;
    used[w.id] = 1;
    words.push(w);
  }
  if (words.length < 2) { gzEnd('خلصت الكلمات', 'مفيش كلمات كفاية في وحداتك المفتوحة.', GZ.score); return; }
  GZ.board = words;
  GZ.sel = null;
  if (GZ.mode === 'type') { gzMatchTypeBoard(words); return; }
  const listenAll = GZ.mode === 'listen';
  const tiles = [];
  words.forEach((w, wi) => {
    const lis = listenAll || (GZ.mode === 'tap' && wi === words.length - 1);
    tiles.push({ id: w.id, side: 'en', text: w.en, w, listen: lis });
    tiles.push({ id: w.id, side: 'ar', text: w.ar, w });
  });
  shuffle(tiles);
  const box = gzBody(`<div class="gzq">
    <p class="sub" style="text-align:center;margin-bottom:8px">دوس الكلمة الإنجليزية وبعدها معناها</p>
    <div class="gtiles">
      ${tiles.map((t, i) => t.listen
        ? `<button class="gtile en listen" data-gztile="${i}" data-gzlisten="${i}" aria-label="اسمع الكلمة">${IC.vol}</button>`
        : `<button class="gtile ${t.side}" data-gztile="${i}" ${t.side === 'en' ? 'dir="ltr"' : ''}>${escH(t.text)}</button>`).join('')}
    </div>
    <div class="gzline"><span class="kbd">${fmt(words.length)} أزواج في اللوحة</span><span class="kbd" id="gzpts">${fmt(GZ.score)} نقطة</span></div>
  </div>`);
  if (!box) return;
  GZ.tiles = tiles;
  box.querySelectorAll('[data-gztile]').forEach((b) => b.addEventListener('click', () => gzMatchTap(b)));
  gzMatchTick();
}
function gzMatchTap(btn) {
  if (!GZ || GZ.over || GZ_LOCK) return;
  const i = +btn.getAttribute('data-gztile');
  const t = GZ.tiles[i];
  if (!t || btn.classList.contains('done')) return;
  if (t.listen) { try { speak(sayOf(t.w)); } catch (e) {} }
  if (GZ.sel == null) {
    GZ.sel = i;
    btn.classList.add('sel');
    try { sfx('tap'); } catch (e) {}
    return;
  }
  const s = GZ.tiles[GZ.sel];
  const sb = document.querySelector('[data-gztile="' + GZ.sel + '"]');
  if (s.side === t.side) {
    if (sb) sb.classList.remove('sel');
    GZ.sel = i;
    btn.classList.add('sel');
    return;
  }
  const enTile = s.side === 'en' ? s : t;
  if (s.id === t.id) {
    if (sb) { sb.classList.remove('sel'); sb.classList.add('done'); }
    btn.classList.add('done');
    GZ.sel = null;
    GZ.combo++;
    GZ.bestCombo = Math.max(GZ.bestCombo, GZ.combo);
    GZ.score += 10 + Math.min(10, (GZ.combo - 1) * 2);
    GZ.ok++;
    gzOk(enTile.w, 'recall');
    gzMatchTick();
    const left = document.querySelectorAll('.gtile:not(.done)').length;
    if (!left) {
      GZ.b++;
      if (GZ.b >= GZ_MATCH.boards) {
        const ms = gzMatchElapsed();
        const secs = Math.round(ms / 1000);
        gzEnd('خلصت المطابقة', `${fmt(GZ.b)} لوحات في ${fmt(secs)} ثانية.`, GZ.score);
      } else {
        GZ_LOCK = true;
        setTimeout(() => { GZ_LOCK = false; if (GZ && !GZ.over) gzMatchBoard(); }, 420);
      }
    }
    return;
  }
  /* غلط */
  GZ.combo = 0;
  GZ.bad++;
  GZ.pen += GZ_MATCH.pen;
  GZ.score = Math.max(0, GZ.score - 2);
  if (sb) sb.classList.remove('sel');
  btn.classList.add('bad');
  if (sb) sb.classList.add('bad');
  const en = enTile.w;
  if (!GZ.failed[en.id]) { GZ.failed[en.id] = 1; gzBad(en, 'recall', '', 'إيه معنى «' + ISO(en.en || '') + '»؟'); }
  GZ.sel = null;
  GZ_LOCK = true;
  setTimeout(() => {
    GZ_LOCK = false;
    if (!GZ || GZ.over) return;
    document.querySelectorAll('.gtile.bad').forEach((x) => x.classList.remove('bad'));
  }, 420);
  gzMatchTick();
}

/* ---------- شكل السؤال المشترك: لمس / استماع / كتابة ---------- */
function gzAutoListen() { return GZ.mode === 'listen' || (GZ.mode === 'tap' && GZ.qn % 4 === 0); }
function gzAskHtml(w, opts) {
  const listen = gzAutoListen();
  const kind = GZ.mode === 'type' ? 'type' : (listen ? 'listen' : 'tap');
  let html = '';
  if (kind === 'type') {
    html = `<div class="gzbig ar">${escH(w.ar)}</div><div class="sub" style="text-align:center">اكتب الكلمة الإنجليزية</div>`;
  } else if (kind === 'listen') {
    html = `<button class="gzsay" id="gzsay">${IC.vol}<span>اسمع تاني</span></button><div class="sub" style="text-align:center">اسمع الكلمة واختار معناها</div>`;
  } else {
    html = `<div class="gzbig" dir="ltr">${escH(w.en)}</div><div class="sub" style="text-align:center">إيه معناها؟</div>`;
  }
  if (kind !== 'type') {
    html += `<div class="gopts">${opts.map((o, i) => `<button class="gopt" data-gzopt="${i}">${escH(o)}</button>`).join('')}</div>`;
  } else {
    html += `<div class="gzinrow"><input id="gzin" class="gzin" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="English word"><button class="btn primary" id="gzinok">تحقق</button></div>`;
  }
  return { html, kind };
}
function gzNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
/* مكبّر عربي للمعاني: بيشيل التشكيل والعلامات ويوحّد الألف/الياء/التاء المربوطة —
   من غير كده أي نص عربي كان بيتطابق مع أي نص تاني (الحروف العربية كانت بتتشال). */
function gzNormAr(s) {
  return String(s == null ? '' : s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[^\u0621-\u064A0-9a-zA-Z]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ================= ٢) الكلمات اللي بتنزل ================= */
const GZ_RAIN = { hearts: 3, perWave: 10, base: 26, step: 4 };
function gzRainInit() {
  GZ.hearts = GZ_RAIN.hearts; GZ.wave = 1; GZ.waveDone = 0; GZ.qn = 0; GZ.combo = 0; GZ.fall = null;
  gzBody(`<div class="grail" id="grail">
    <div class="gredline"></div>
    <div class="gfall" id="gfall"></div>
  </div>
  <div class="gbottom" id="gbottom"></div>`);
  gzRainNext();
}
function gzRainHud() {
  gzHud(`<span class="gzhearts">${Array.from({ length: GZ_RAIN.hearts }).map((x, i) => `<i class="${i < GZ.hearts ? 'on' : ''}">${IC.heart || ''}</i>`).join('')}</span><span class="kbd">موجة ${fmt(GZ.wave)}</span><span class="kbd">${fmt(GZ.score)} نقطة</span>${GZ.combo > 1 ? `<span class="chip">×${arDigits(fmt(GZ.combo))}</span>` : ''}`);
}
function gzRainNext() {
  if (!GZ || GZ.over) return;
  const w = gzNext();
  if (!w) { gzEnd('خلصت', 'مفيش كلمات كفاية.', GZ.score); return; }
  GZ.cur = w;
  GZ.qn++;
  GZ.answered = false;
  const opts = gzOpts(w, 4);
  const f = gzAskHtml(w, opts);
  const fall = document.getElementById('gfall');
  const bottom = document.getElementById('gbottom');
  if (!fall || !bottom) return;
  /* نص الكلمة اللي بينزل: الكلمة أو مكبّر الصوت أو المعنى العربي حسب النمط */
  if (f.kind === 'type') fall.innerHTML = `<div class="gfallin ar">${escH(w.ar)}</div>`;
  else if (f.kind === 'listen') fall.innerHTML = `<div class="gfallin">${IC.vol}</div>`;
  else fall.innerHTML = `<div class="gfallin" dir="ltr">${escH(w.en)}</div>`;
  bottom.innerHTML = f.kind === 'type'
    ? `<div class="gzinrow"><input id="gzin" class="gzin" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="English word"><button class="btn primary" id="gzinok">تحقق</button></div>`
    : `<div class="gopts">${opts.map((o, i) => `<button class="gopt" data-gzopt="${i}">${escH(o)}</button>`).join('')}</div>`;
  if (f.kind === 'listen') { try { speak(sayOf(w)); } catch (e) {} }
  if (f.kind === 'type') {
    const inp = document.getElementById('gzin');
    const okb = document.getElementById('gzinok');
    const submit = () => { if (!inp || GZ.answered) return; gzRainAnswer(gzNorm(inp.value) === gzNorm(w.en), inp.value); };
    if (okb) okb.addEventListener('click', submit);
    if (inp) { inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }); setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 60); }
  } else {
    bottom.querySelectorAll('[data-gzopt]').forEach((b) => b.addEventListener('click', () => {
      if (GZ.answered) return;
      const txt = b.textContent;
      gzRainAnswer(gzNormAr(txt) === gzNormAr(w.ar), txt, b);
    }));
  }
  /* الحركة: الكلمة بتنزل من فوق لتحت */
  const rail = document.getElementById('grail');
  const H = rail ? rail.clientHeight || 260 : 260;
  GZ.fall = { y: -10, v: GZ_RAIN.base + (GZ.wave - 1) * GZ_RAIN.step, H, last: Date.now() };
  fall.style.transform = 'translateY(0px)';
  if (GZ_R) { try { cancelAnimationFrame(GZ_R); } catch (e) {} }
  const step = () => {
    if (!GZ || GZ.over || !GZ.fall || GZ.answered) return;
    const now = Date.now();
    const dt = Math.min(0.05, (now - GZ.fall.last) / 1000);
    GZ.fall.last = now;
    GZ.fall.y += GZ.fall.v * dt;
    const el2 = document.getElementById('gfall');
    if (el2) {
      el2.style.transform = 'translateY(' + Math.round(GZ.fall.y) + 'px)';
      /* آخر ٢٥٪: الكارت يبقى روز وينبض — إحساس إنها هتفوت */
      el2.classList.toggle('risk', GZ.fall.y > GZ.fall.H * 0.75);
    }
    if (GZ.fall.y >= GZ.fall.H - 44) { gzRainMiss(); return; }
    GZ_R = requestAnimationFrame(step);
  };
  GZ_R = requestAnimationFrame(step);
  gzRainHud();
}
function gzRainAnswer(ok, said, btn) {
  if (!GZ || GZ.answered || GZ.over) return;
  GZ.answered = true;
  const w = GZ.cur;
  if (ok) {
    GZ.combo++;
    GZ.bestCombo = Math.max(GZ.bestCombo, GZ.combo);
    GZ.score += 10 + Math.min(10, (GZ.combo - 1) * 2);
    GZ.ok++;
    gzOk(w, GZ.mode === 'type' ? 'produce' : 'recall');
    if (btn) btn.classList.add('good');
    /* صح: الكارت يطلع ٤٠px ويختفي */
    try { const f = document.getElementById('gfall'); if (f && !gzLite()) f.classList.add('lift'); } catch (e) {}
    gzSnd('ok');
    gzRainHud();
  } else {
    GZ.combo = 0;
    GZ.bad++;
    gzBad(w, GZ.mode === 'type' ? 'produce' : 'recall', said || '', GZ.mode === 'type' ? ('اكتب الكلمة: ' + (w.ar || w.en || '')) : ('إيه معنى «' + ISO(w.en || '') + '»؟'));
    if (btn) btn.classList.add('bad');
    gzRainShowRight(w);
    GZ.hearts--;
    gzRainHud();
    if (GZ.hearts <= 0) { setTimeout(() => gzEnd('خلصت القلوب', 'موصلتش لآخر موجة — جرّب تاني.', GZ.score), 700); return; }
  }
  GZ.waveDone++;
  const nextIn = ok ? 320 : 900;
  setTimeout(() => {
    if (!GZ || GZ.over) return;
    if (GZ.waveDone >= GZ_RAIN.perWave) { GZ.waveDone = 0; GZ.wave++; toast('موجة ' + fmt(GZ.wave) + ' — أسرع'); try { sfx('level'); } catch (e) {} }
    gzRainNext();
  }, nextIn);
}
function gzRainMiss() {
  if (!GZ || GZ.answered || GZ.over) return;
  GZ.answered = true;
  /* الكلمة عدّت الخط: انفجار + اهتزاز + صوت + الخط ينبض */
  try {
    const fall = document.getElementById('gfall');
    if (fall) { fall.classList.add('boom'); gzBurst(fall.parentElement, 'var(--rose,#E5484D)', 8); }
    const rail = document.getElementById('grail');
    gzShake(rail);
    const line = rail ? rail.querySelector('.gredline') : null;
    if (line) { line.classList.add('pulse'); setTimeout(() => line.classList.remove('pulse'), 800); }
  } catch (e) {}
  gzSnd('boom');
  try { haptic(40); } catch (e) {}
  const w = GZ.cur;
  GZ.combo = 0; GZ.bad++; GZ.hearts--;
  gzBad(w, 'recall', '', 'إيه معنى «' + ISO(w.en || '') + '»؟');
  gzRainShowRight(w);
  gzRainHud();
  if (GZ.hearts <= 0) { setTimeout(() => gzEnd('خلصت القلوب', 'الكلمة عدّت الخط — جرّب تاني.', GZ.score), 800); return; }
  setTimeout(() => { if (GZ && !GZ.over) gzRainNext(); }, 950);
}
function gzRainShowRight(w) {
  const bottom = document.getElementById('gbottom');
  if (!bottom) return;
  const btns = bottom.querySelectorAll('[data-gzopt]');
  btns.forEach((b) => { if (gzNormAr(b.textContent) === gzNormAr(w.ar)) b.classList.add('good'); });
  if (!btns.length) { bottom.innerHTML = `<div class="gzright">الصح: <b dir="ltr">${escH(w.en)}</b> — ${escH(w.ar)}</div>`; }
}

/* ================= ٣) معركة الزعيم ================= */
const GZ_BOSS = { hp: 20, hearts: 3, secs: 10, bonus: 20 };
function gzBossInit() {
  GZ.hp = GZ_BOSS.hp; GZ.maxhp = GZ_BOSS.hp; GZ.hearts = GZ_BOSS.hearts;
  GZ.qn = 0; GZ.combo = 0; GZ.powers = { freeze: 0, hide: 0, crit: 0 }; GZ.crit = 0; GZ.qend = 0;
  gzBody(`<div class="gboss">
    <div class="gbosshead"><span class="gzbossico">${IC.shield}</span><b>الزعيم</b><span class="kbd" id="gzhptxt"></span></div>
    ${gzBossSvg(100)}
    <div class="ghp"><i id="ghpbar"></i></div>
    <div class="gqtimer"><i id="gqbar"></i></div>
  </div>
  <div id="gqbody"></div>
  <div class="gpowers" id="gpowers"></div>`);
  gzBossNext();
  GZ_T = setInterval(() => { if (GZ && GZ.k === 'boss' && !GZ.over) gzBossTick(); }, 200);
}
function gzBossHud() {
  gzHud(`<span class="gzhearts">${Array.from({ length: GZ_BOSS.hearts }).map((x, i) => `<i class="${i < GZ.hearts ? 'on' : ''}">${IC.heart || ''}</i>`).join('')}</span><span class="kbd">${fmt(GZ.score)} نقطة</span>${GZ.combo > 1 ? `<span class="chip">×${arDigits(fmt(GZ.combo))}</span>` : ''}`);
  const hp = document.getElementById('gzhptxt');
  if (hp) hp.textContent = fmt(Math.max(0, GZ.hp)) + ' من ' + fmt(GZ.maxhp);
  const bar = document.getElementById('ghpbar');
  const pct = Math.max(0, Math.round((GZ.hp / GZ.maxhp) * 100));
  if (bar) { bar.style.width = pct + '%'; bar.classList.toggle('low', pct <= 30); }
  const wrap = document.getElementById('gzbwrap');
  if (wrap) wrap.classList.toggle('angry', pct <= 30);
  gzBossPowers();
}
function gzBossPowers() {
  const box = document.getElementById('gpowers');
  if (!box) return;
  const p = GZ.powers || {};
  const items = [
    ['freeze', 'جمّد الوقت', p.freeze],
    ['hide', 'اشطب اختيارين', p.hide],
    ['crit', 'ضربة مضاعفة', p.crit]
  ].filter((x) => x[2] > 0);
  box.innerHTML = items.length
    ? items.map((x) => `<button class="gpower" data-gzpower="${x[0]}">${x[1]} <b>${fmt(x[2])}</b></button>`).join('')
    : `<span class="kbd">القوى بتتجمع لما تعمل كومبو ٣ و٦ و٩</span>`;
  box.querySelectorAll('[data-gzpower]').forEach((b) => b.addEventListener('click', () => gzUsePower(b.getAttribute('data-gzpower'))));
}
function gzUsePower(k) {
  if (!GZ || GZ.over || !GZ.powers || !GZ.powers[k]) return;
  GZ.powers[k]--;
  if (k === 'freeze') { GZ.qend += 6000; toast('الوقت اتجمّد ٦ ثواني'); }
  if (k === 'hide') {
    const w = GZ.cur;
    const wrong = Array.from(document.querySelectorAll('[data-gzopt]')).filter((b) => gzNormAr(b.textContent) !== gzNormAr(w.ar));
    shuffle(wrong).slice(0, 2).forEach((b) => { b.classList.add('gone'); b.disabled = true; });
    toast('اتشطب اختيارين');
  }
  if (k === 'crit') { GZ.crit = 1; toast('الضربة الجاية مضاعفة'); }
  try { sfx('tap'); } catch (e) {}
  gzBossPowers();
}
function gzBossTick() {
  if (!GZ || !GZ.qend) return;
  const left = Math.max(0, GZ.qend - Date.now());
  const bar = document.getElementById('gqbar');
  if (bar) bar.style.width = Math.round((left / (GZ_BOSS.secs * 1000)) * 100) + '%';
  if (left <= 0) gzBossAnswer(false, '', null, true);
}
function gzBossNext() {
  if (!GZ || GZ.over) return;
  const w = gzNext();
  if (!w) { gzEnd('خلصت', 'مفيش كلمات كفاية.', GZ.score); return; }
  GZ.cur = w; GZ.qn++; GZ.answered = false; GZ.crit = GZ.crit || 0;
  const opts = gzOpts(w, 4);
  const f = gzAskHtml(w, opts);
  const box = document.getElementById('gqbody');
  if (!box) return;
  box.innerHTML = `<div class="gzq">${f.html}</div>`;
  if (f.kind === 'listen') { try { speak(sayOf(w)); } catch (e) {} const s = document.getElementById('gzsay'); if (s) s.addEventListener('click', () => { try { speak(sayOf(w)); } catch (e) {} }); }
  if (f.kind === 'type') {
    const inp = document.getElementById('gzin');
    const okb = document.getElementById('gzinok');
    const submit = () => { if (!inp || GZ.answered) return; gzBossAnswer(gzNorm(inp.value) === gzNorm(w.en), inp.value, null); };
    if (okb) okb.addEventListener('click', submit);
    if (inp) { inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }); setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 60); }
  } else {
    box.querySelectorAll('[data-gzopt]').forEach((b) => b.addEventListener('click', () => {
      if (GZ.answered) return;
      gzBossAnswer(gzNormAr(b.textContent) === gzNormAr(w.ar), b.textContent, b);
    }));
  }
  GZ.qend = Date.now() + GZ_BOSS.secs * 1000;
  gzBossHud();
}
function gzBossAnswer(ok, said, btn, timeout) {
  if (!GZ || GZ.answered || GZ.over) return;
  GZ.answered = true;
  GZ.qend = 0;
  const w = GZ.cur;
  if (ok) {
    const dmg = GZ.crit ? 3 : (GZ.combo >= 5 ? 2 : 1);
    GZ.crit = 0;
    GZ.hp = Math.max(0, GZ.hp - dmg);
    GZ.combo++;
    GZ.bestCombo = Math.max(GZ.bestCombo, GZ.combo);
    GZ.score += 12 + Math.min(12, (GZ.combo - 1) * 2);
    GZ.ok++;
    if (GZ.combo === 3) GZ.powers.freeze++;
    if (GZ.combo === 6) GZ.powers.hide++;
    if (GZ.combo === 9) GZ.powers.crit++;
    gzOk(w, GZ.mode === 'type' ? 'produce' : 'recall');
    if (btn) btn.classList.add('good');
    /* ضربة: ارتداد + رقم ضرر + شرارات + صوت */
    try {
      const bw = document.getElementById('gzbwrap');
      if (bw) { bw.classList.add('hurt'); setTimeout(() => bw.classList.remove('hurt'), 140); gzBurst(bw, 'var(--rose,#E5484D)', 4); }
      const dmg = document.getElementById('gzdmg');
      if (dmg) { dmg.textContent = '−' + arDigits(fmt(dmg === null ? 1 : (GZ.combo >= 5 ? 2 : 1))); dmg.classList.remove('pop'); void dmg.offsetWidth; dmg.classList.add('pop'); }
    } catch (e) {}
    gzSnd(GZ.hp <= 0 ? 'die' : 'hit');
    if (GZ.combo > 1) gzSnd('combo');
    gzBossHud();
    if (GZ.hp <= 0) {
      try {
        const bw = document.getElementById('gzbwrap');
        if (bw) {
          bw.classList.add('dead');                 /* الدرع بيتطاير، وبعدها ينهار */
          const sh = document.getElementById('gzshieldg');
          if (sh) sh.classList.add('fly');
          gzBurst(bw, 'var(--violet,#5B34E8)', 12);
          gzShake(document.querySelector('.gboss'));
          gzSnd('die');
        }
      } catch (e) {}
      setTimeout(() => gzEnd('غلبت الزعيم', 'الزعيم وقع — كل إجابة صح كانت ضربة.', GZ.score + GZ_BOSS.bonus), 700); return;
    }
    setTimeout(() => { if (GZ && !GZ.over) gzBossNext(); }, 320);
    return;
  }
  /* غلط أو الوقت خلص */
  GZ.combo = 0; GZ.bad++; GZ.hearts--;
  if (!timeout) gzBad(w, GZ.mode === 'type' ? 'produce' : 'recall', said || '', GZ.mode === 'type' ? ('اكتب الكلمة: ' + (w.ar || w.en || '')) : ('إيه معنى «' + ISO(w.en || '') + '»؟'));
  else gzBad(w, 'recall', '', 'إيه معنى «' + ISO(w.en || '') + '»؟');
  if (btn) btn.classList.add('bad');
  Array.from(document.querySelectorAll('[data-gzopt]')).forEach((b) => { if (gzNormAr(b.textContent) === gzNormAr(w.ar)) b.classList.add('good'); });
  /* الزعيم يضحك: يكبر شوية، والقلب اللي ضاع يبقى رمادي */
  try { const bw = document.getElementById('gzbwrap'); if (bw) { bw.classList.add('laugh'); setTimeout(() => bw.classList.remove('laugh'), 200); } } catch (e) {}
  gzSnd('no');
  gzBossHud();
  if (GZ.hearts <= 0) { setTimeout(() => gzEnd('الزعيم غلبك', 'خدت ' + fmt(GZ.maxhp - GZ.hp) + ' من ' + fmt(GZ.maxhp) + ' — جرّب تاني.', GZ.score), 900); return; }
  setTimeout(() => { if (GZ && !GZ.over) gzBossNext(); }, 900);
}

/* ---------- ربط الشاشة بالجولة ---------- */
function gzBind() {
  const modeBox = document.getElementById('gzmode');
  const cur = GZ ? GZ.mode : ((S.gmode === 'type' || S.gmode === 'listen') ? S.gmode : 'tap');
  if (modeBox) {
    modeBox.querySelectorAll('[data-gzmode]').forEach((b) => {
      b.classList.toggle('on', b.getAttribute('data-gzmode') === cur);
      b.addEventListener('click', () => {
        if (!GZ || GZ.over) return;
        GZ.mode = b.getAttribute('data-gzmode');
        S.gmode = GZ.mode; try { save(); } catch (e) {}
        modeBox.querySelectorAll('[data-gzmode]').forEach((x) => x.classList.toggle('on', x === b));
        toast('النمط: ' + ({ tap: 'لمس', type: 'كتابة', listen: 'استماع' })[GZ.mode] + ' — من السؤال الجاي');
      });
    });
  }
  const k = GAMES[route.k] ? route.k : 'match';
  const body = document.getElementById('gzbody');
  const empty = !body || !body.children.length;
  if (!GZ || GZ.k !== k || (empty && !(GZ && GZ.over))) gzStart(k);
}

/* لوحة «المطابقة» بنمط الكتابة: ٤ معاني عربي، وانت تكتب الكلمة الإنجليزية */
function gzMatchTypeBoard(words) {
  const box = gzBody(`<div class="gzq">
    <p class="sub" style="text-align:center;margin-bottom:8px">اكتب الكلمة الإنجليزية لكل معنى</p>
    <div class="grows">
      ${words.map((w, i) => `<div class="grow2" data-gzrow="${i}">
        <div class="growar">${escH(w.ar)}</div>
        <input class="gzin" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="English word" data-gzin="${i}">
        <button class="btn" data-gzrowok="${i}">تحقق</button>
      </div>`).join('')}
    </div>
  </div>`);
  if (!box) return;
  GZ.rowDone = {};
  const check = (i) => {
    if (!GZ || GZ.over) return;
    const w = words[i];
    if (!w || GZ.rowDone[i]) return;
    const inp = box.querySelector('[data-gzin="' + i + '"]');
    const row = box.querySelector('[data-gzrow="' + i + '"]');
    const val = inp ? inp.value : '';
    const ok = gzNorm(val) === gzNorm(w.en);
    if (ok) {
      GZ.rowDone[i] = 1;
      if (row) { row.classList.add('done'); }
      GZ.combo++;
      GZ.bestCombo = Math.max(GZ.bestCombo, GZ.combo);
      GZ.score += 12;
      GZ.ok++;
      gzOk(w, 'produce');
      gzMatchTick();
      if (Object.keys(GZ.rowDone).length >= words.length) {
        GZ.b++;
        if (GZ.b >= GZ_MATCH.boards) {
          const secs = Math.round(gzMatchElapsed() / 1000);
          gzEnd('خلصت المطابقة', `${fmt(GZ.b)} لوحات في ${fmt(secs)} ثانية.`, GZ.score);
        } else {
          GZ_LOCK = true;
          setTimeout(() => { GZ_LOCK = false; if (GZ && !GZ.over) gzMatchBoard(); }, 420);
        }
      }
    } else {
      GZ.combo = 0; GZ.bad++; GZ.score = Math.max(0, GZ.score - 2); GZ.pen += GZ_MATCH.pen;
      if (!GZ.failed[w.id]) { GZ.failed[w.id] = 1; gzBad(w, 'produce', val, 'اكتب الكلمة: ' + (w.ar || w.en || '')); }
      if (row) { row.classList.add('bad'); setTimeout(() => { if (row) row.classList.remove('bad'); }, 500); }
      gzMatchTick();
    }
  };
  box.querySelectorAll('[data-gzrowok]').forEach((b) => b.addEventListener('click', () => check(+b.getAttribute('data-gzrowok'))));
  box.querySelectorAll('[data-gzin]').forEach((inp) => inp.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    check(+inp.getAttribute('data-gzin'));
  }));
  gzMatchTick();
}
