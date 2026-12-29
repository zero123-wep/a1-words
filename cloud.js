/* ================= طبقة السحابة — مصادقة ومزامنة حقيقية ================= */
/* المفتاح الوحيد المسموح في الواجهة هو publishable/anon. أي مفتاح إداري سري ممنوع. */

const CLOUD = {
  enabled: true,                                                  // المرحلة ٣: المصادقة والمزامنة شغالة على الفرع
  url: 'https://lwidkpzpcfyncmhvwizr.supabase.co',
  anonKey: 'sb_publishable_PKT0lj_seHaDgGBKO_r_Og_zoHsYx6W',      // publishable — آمن في المتصفح
  project: 'lwidkpzpcfyncmhvwizr',
  masteryCols: true,           // ميجريشن 20261227000400 اشتغل — الأعمدة التفصيلية بتتزامن
  region: 'eu-west-2',
  /* مزامنة دفتر الأخطاء والإحصاءات — بتتفعّل بعد تنفيذ ميجريشن user_book/user_stats */
  bookSync: true
};

/* تشخيص المزامنة — يتقرأ من الكونسول: window.__syncDebug */
if (typeof window !== 'undefined') window.__syncDebug = { kicks: 0, attempts: 0, reasons: {}, lastReason: '', lastAt: 0, queued: 0 };
function dbgSync(key, reason) {
  try {
    const d = window.__syncDebug; if (!d) return;
    if (key === 'kick') d.kicks++; else d.attempts++;
    if (reason) { d.reasons[reason] = (d.reasons[reason] || 0) + 1; d.lastReason = reason; }
    d.lastAt = Date.now();
    if (typeof SyncQueue !== 'undefined') { try { d.queued = SyncQueue.size(); } catch (e) {} }
  } catch (e) {}
}

function cloudReady() {
  return !!(CLOUD.enabled && CLOUD.url && CLOUD.anonKey);
}

/* ---------- طلب واحد يغطي auth و rest ---------- */
async function cloudReq(base, path, opts, token) {
  if (!cloudReady()) return { ok: false, reason: 'cloud_off' };
  const o = Object.assign({}, opts || {});
  o.headers = Object.assign({
    'apikey': CLOUD.anonKey,
    'Authorization': 'Bearer ' + (token || CLOUD.anonKey),
    'Content-Type': 'application/json'
  }, o.headers || {});
  /* b77: كل نداء شبكة بمهلة — طلب معلّق مايقفلش المزامنة للأبد */
  const ctl = new AbortController();
  const timer = setTimeout(() => { try { ctl.abort(); } catch (e) {} }, 12000);
  try {
    o.signal = ctl.signal;
    const r = await fetch(CLOUD.url + '/' + base + '/' + path, o);
    const text = await r.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }
    /* b94: الهيدرز محتاجة للعدّ الدقيق (content-range) بدل تنزيل كل الصفوف */
    const hs = {};
    try { r.headers.forEach((v, k) => { hs[String(k).toLowerCase()] = v; }); } catch (e) {}
    return { ok: r.ok, status: r.status, body: body, headers: hs };
  } catch (e) {
    return { ok: false, reason: (e && e.name === 'AbortError') ? 'timeout' : 'network', error: String((e && e.message) || e) };
  } finally {
    clearTimeout(timer);
  }
}
const cloudRest = (path, opts, token) => cloudReq('rest/v1', path, opts, token);
/* b105: الأعمدة المطلوبة بس — السحب كان بيجيب كل حاجة (~٢٠٠KB كل ٢٠ ثانية) */
function wordCols() {
  let c = 'word_id,mastery_state,attempts,correct,rev,last_reviewed_at';
  if (CLOUD.masteryCols) c += ',box,recall,produce,seen,bad,lapses,due_on';
  return c;
}

/* مسح التقدم من السحابة — المسح المحلي لوحده بيرجع بعد أول pull.
   بيمسح صفوف المستخدم من الجداول التلاتة، وبيفضّي طابور المزامنة. */
/* أي جدول فيه user_id لازم يتضاف هنا — ده مصدر الحقيقة الوحيد للمسح */
const WIPE_TABLES = [
  'user_word_progress',
  'lesson_progress',
  'activity_log',
  'client_telemetry',
  'coach_calls',
  'user_book',
  'user_stats'
];
async function cloudWipeAll() {
  const s = (typeof CloudAuth !== 'undefined' && CloudAuth.session) ? CloudAuth.session() : null;
  const uid = s && s.user && s.user.id;
  const token = s && s.access_token;
  if (!uid || !token) return { ok: false, reason: 'no_user' };
  const detail = {};
  const tables = WIPE_TABLES;
  for (const t of tables) {
    /* العدّ قبل وبعد: ok لوحده بيكدب — DELETE بيرجّع ok حتى لو مسح صفر صفوف */
    let before = null, deleted = null;
    /* b94: عدّ بـHEAD + count=exact — الـGET كان بينزّل كل الصفوف لمجرد .length */
    try {
      const pre = await cloudRest(t + '?user_id=eq.' + encodeURIComponent(uid) + '&select=user_id', { method: 'HEAD', headers: { 'Prefer': 'count=exact', 'Range': '0-0' } }, token);
      if (pre.ok) {
        const cr = (pre.headers && (pre.headers['content-range'] || pre.headers['Content-Range'])) || '';
        const m2 = String(cr).match(/\/(\d+)\s*$/);
        if (m2) before = Number(m2[1]);
        else if (Array.isArray(pre.body)) before = pre.body.length;
      }
    } catch (e) {}
    const r = await cloudRest(t + '?user_id=eq.' + encodeURIComponent(uid), { method: 'DELETE', headers: { 'Prefer': 'return=representation' } }, token);
    if (Array.isArray(r.body)) deleted = r.body.length;
    /* b94: ok لازم يكون «العدّين موجودين ومتساويين» — قبل كده عدّ فاشل كان بيسجل «اتمسح» وهو موجود */
    const noCount = (before == null || deleted == null);
    detail[t] = { ok: !!(r.ok && before != null && deleted != null && before === deleted), reason: noCount ? 'no_count' : '', status: r.status || 0, before: before, deleted: deleted };
  }
  /* بعد المسح: بنسجّل reset_at على السيرفر — عشان أي جهاز تاني يعرف إن الدفتر اتمسح
     ويمسح نسخته المحلية القديمة بدل ما يرجّعها بالمزامنة */
  let resetAt = null;
  try {
    const st = await cloudRest('user_stats?on_conflict=user_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ user_id: uid, xp: 0, streak: 0, days: {}, last_day: null, reset_at: new Date().toISOString() }])
    }, token);
    if (st.ok && Array.isArray(st.body) && st.body[0]) resetAt = st.body[0].reset_at || null;
    else if (!st.ok) detail.user_stats_reset = { ok: false, status: st.status || 0 };
  } catch (e) {}
  try { SyncQueue.clear(); } catch (e) {}
  return { ok: Object.keys(detail).every((k) => detail[k].ok), resetAt: resetAt, detail };
}
const cloudAuth = (path, opts) => cloudReq('auth/v1', path, opts);

/* ---------- المصادقة ---------- */
const SESSION_KEY = 'a1_session';
var CloudAuth = {
  _listeners: [],
  on(fn) { this._listeners.push(fn); },
  emit() { this._listeners.forEach((f) => { try { f(this.session()); } catch (e) {} }); },
  session() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  },
  /* b105: فشل التخزين كان مكتوم — بنرجّع false والمستخدم يعرف */
  saveSession(s) {
    let ok = true;
    try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch (e) { ok = false; }
    if (!ok) { try { if (typeof toast === 'function') toast('المتصفح مش بيسمح بحفظ الجلسة'); } catch (e) {} }
    this.emit();
    return ok;
  },
  user() { const s = this.session(); return s && s.user ? s.user : null; },
  isIn() { return !!(this.session() && this.session().access_token); },
  expiresIn() { const s = this.session(); return s ? Math.max(0, Math.round((s.expires_at - Date.now()) / 1000)) : 0; },
  _store(j) {
    if (!j || !j.access_token) return null;
    const s = {
      access_token: j.access_token,
      refresh_token: j.refresh_token || null,
      expires_at: Date.now() + ((j.expires_in || 3600) * 1000) - 60000,
      user: j.user || (this.session() || {}).user || null
    };
    this.saveSession(s);
    return s;
  },
  async signUp(email, password, name) {
    const nm = String(name || '').trim().slice(0, 40);
    const body = { email: email, password: password };
    /* 20: الاسم بيتحفظ وقت الإنشاء نفسه — مش بعدين، عشان ما يضيعش */
    if (nm) body.data = { full_name: nm };
    const r = await cloudAuth('signup', { method: 'POST', body: JSON.stringify(body) });
    if (r.ok && r.body && r.body.access_token) this._store(r.body);
    return r;
  },
  /* الاسم بيتحفظ في user_metadata.full_name — الشكل اللي identityName بيقراه */
  async setName(name) {
    const n = String(name || '').trim().slice(0, 40);
    const s = this.session();
    if (!s || !s.access_token) return { ok: false, reason: 'no_session' };
    const r = await cloudAuth('user', { method: 'PUT', headers: { Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ data: { full_name: n } }) });
    /* PUT /auth/v1/user بيرجّع اليوزر نفسه (مش {user:…}) — بنقبل الشكلين */
    const u = (r.ok && r.body) ? (r.body.user || r.body) : null;
    if (u && u.id) {
      const cur = this.session() || {};
      cur.user = Object.assign({}, cur.user || {}, u);
      this.saveSession(cur);
    }
    return r;
  },
  /* يوزر طازج من السيرفر — الـmetadata مش بتيجي في توكن الدخول */
  async getUser() {
    const s = this.session();
    if (!s || !s.access_token) return null;
    const r = await cloudAuth('user', { method: 'GET', headers: { Authorization: 'Bearer ' + s.access_token } });
    if (!r.ok || !r.body || !r.body.id) return null;
    const cur = this.session() || {};
    cur.user = Object.assign({}, cur.user || {}, r.body);
    this.saveSession(cur);
    return cur.user;
  },
  async signIn(email, password) {
    const r = await cloudAuth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
    if (r.ok) this._store(r.body);
    return r;
  },
  _refreshP: null,
  /* نداء واحد بس في المرة: الـrefresh token بيتحرق بعد أول استخدام، فنداءين متوازيين
     = التاني بيروح بتوكن ميت → يفشل → كان بيمسح الجلسة ويطلّع المستخدم برّه. */
  async refresh() {
    const s = this.session();
    if (!s || !s.refresh_token) return { ok: false, reason: 'no_refresh' };
    if (this._refreshP) return this._refreshP;
    this._refreshP = (async () => {
      try {
        const r = await cloudAuth('token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) });
        if (r && r.ok) { this._store(r.body); return r; }
        /* الجلسة تتمسح بس لما السيرفر يرفض الـrefresh token نفسه.
           شبكة مقطوعة أو ٥٠٠/٥٠٣ مش سبب يطلّع المستخدم برّه. */
        const st = (r && r.status) || 0;
        const body = (r && r.body) || {};
        const code = String((body && (body.error_description || body.error || body.msg || body.message)) || '') + ' ' + JSON.stringify(body || {});
        const definite = (st === 400 || st === 401 || st === 403) && /invalid_grant|refresh_token_not_found|invalid refresh|token is expired|expired/i.test(code);
        if (definite) {
          /* محاولة تانية واحدة بعد ١٫٢ ثانية بالتوكن اللي في التخزين —
             ممكن يكون نداء تاني جدّده في اللحظة دي (reuse interval) */
          await new Promise((res) => setTimeout(res, 1200));
          const s2 = this.session();
          if (s2 && s2.refresh_token && s2.refresh_token !== s.refresh_token) {
            const r2 = await cloudAuth('token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s2.refresh_token }) });
            if (r2 && r2.ok) { this._store(r2.body); return r2; }
          }
          this.saveSession(null);
        }
        return r || { ok: false, status: st, reason: 'refresh_failed' };
      } catch (e) {
        return { ok: false, status: 0, reason: 'network', error: String(e && e.message || e) };
      } finally {
        this._refreshP = null;
      }
    })();
    return this._refreshP;
  },
  async ensureFresh() {
    const s = this.session();
    if (!s) return null;
    /* b86: هامش ٩٠ ثانية — التوكن اللي بيفضل ٥ ثواني بيوصل منتهي للدالة */
    if (s.expires_at && s.expires_at - 90000 > Date.now()) return s;
    const r = await this.refresh();
    if (r && r.ok) return this.session();
    /* فشل شبكة/سيرفر: نرجّع الجلسة القديمة زي ما هي بدل null — الطلب اللي مستني
       مايفشلش، والسيرفر هو اللي يقرر لو التوكن مرفوض. */
    return this.session() || null;
  },
  async signOut() {
    const s = this.session();
    if (s && s.access_token) { try { await cloudAuth('logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + s.access_token } }); } catch (e) {} }
    this.saveSession(null);
    return { ok: true };
  },
  async resetPassword(email) {
    return cloudAuth('recover', { method: 'POST', body: JSON.stringify({ email: email }) });
  },
  /* اختصارات بأسماء واضحة للشاشات */
  async recover(email) { return this.resetPassword(email); },
  async resend(email) { return this.resetPassword(email); }
};

/* ---------- طابور المزامنة: عمليات فريدة، تراجع أسّي، بدون تكرار ---------- */
var SyncQueue = {
  key: 'a1_sync_queue',
  clear() { try { localStorage.removeItem(this.key); return true; } catch (e) { return false; } },
  maxTries: 6,
  read() { try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch (e) { return []; } },
  write(list) { try { localStorage.setItem(this.key, JSON.stringify(list)); return true; } catch (e) { return false; } },
  uid() { try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); },
  enqueue(kind, payload, rev) {
    const list = this.read();
    /* snapshot: بدل ما نكدّس عمليات، بنحدّث آخر واحدة بس */
    if (kind === 'snapshot') {
      const i = list.findIndex((o) => o.kind === 'snapshot');
      /* b77: snapshot جديد مابيرثش tries/nextAt — وإلا عملية قديمة تفضل مؤجلة */
      const op = { id: i >= 0 ? list[i].id : this.uid(), kind: kind, payload: payload || null, at: new Date().toISOString(), tries: 0, nextAt: 0, rev: Number(rev || 0), state: 'pending' };
      if (i >= 0) list[i] = op; else list.push(op);
      this.write(list);
      return op;
    }
    const op = { id: this.uid(), kind: kind, payload: payload || null, at: new Date().toISOString(), tries: 0, nextAt: 0, rev: Number(rev || 0), state: 'pending' };
    list.push(op);
    this.write(list);
    return op;
  },
  backoff(tries) { return Math.min(60 * 60 * 1000, Math.pow(2, tries) * 120000); },
  markFailed(id) {
    const list = this.read();
    const o = list.find((x) => x.id === id);
    if (!o) return null;
    o.tries = (o.tries || 0) + 1;
    o.state = o.tries >= this.maxTries ? 'failed' : 'pending';
    /* b100: failed كان بيقف للأبد والمزامنة بتسكت — بقى بيتراجع بعد ٣٠ دقيقة */
    o.nextAt = Date.now() + (o.state === 'failed' ? 30 * 60 * 1000 : this.backoff(o.tries));
    this.write(list);
    return o;
  },
  markDone(id) {
    const list = this.read().filter((o) => o.id !== id);
    this.write(list);
    return true;
  },
  due(now) {
    const t = now || Date.now();
    /* b100: failed جزء من الطابور — بيترجع بعد ٣٠ دقيقة بدل ما يقف بصمت */
    return this.read().filter((o) => (o.state === 'pending' || o.state === 'failed') && (o.nextAt || 0) <= t);
  },
  size() { return this.read().length; },
  stuck() { return this.read().filter((o) => o.state === 'failed').length; },
  /* b105: clear() التانية اتشالت — واحدة بس (اللي فوق بتمسح المفتاح كله) */
};

/* ---------- المزامنة الفعلية ---------- */
/* mastery_state مسموح فيها ٤ قيم في الداتابيز — بنحوّل ليبل الإتقان لواحدة منهم */
function cloudState(w) {
  if (typeof masteryOf === 'function') {
    const m = masteryOf(w);
    if (m.mastered) return 'mastered';
    if (m.recall > 0 || m.produce > 0) return 'review';
    if (m.seen) return 'learning';
    return 'new';
  }
  return (w && w.m) ? String(w.m) : 'new';
}

var CloudSync = {
  lastSync: 0,
  conflict: 0,
  applied: 0,
  running: false,

  /* snapshot محلي: كل كلمة ليها rev (وقت آخر تعديل) */
  snapshot(dirtyOnly) {
    const words = (typeof S !== 'undefined' && S.words) ? S.words : {};
    const out = [];
    for (const id in words) {
      const w = words[id] || {};
      /* رفع اللي اتغيّر بس — رفع ١١٨٤ كلمة كل ٢٠ ثانية مش مزامنة، ده نسخ احتياطي متكرر */
      if (dirtyOnly && !w.dirty) continue;
      const row = {
        word_id: String(id),
        mastery_state: cloudState(w),
        attempts: Number(w.reps || w.a || 0),
        correct: Number(w.ok || w.c || 0),
        rev: Number(w.rev || w.r || (w.last ? Date.parse(w.last + 'T00:00:00Z') : 0)),
        last_reviewed_at: w.last ? new Date(w.last + 'T00:00:00Z').toISOString() : null
      };
      /* الأعمدة التفصيلية بتتبعت بس لو الميجريشن بتاعها اشتغل */
      if (CLOUD.masteryCols) {
        row.box = Number(w.box == null ? -1 : w.box);
        row.recall = Number(w.recall || 0);
        row.produce = Number(w.produce || 0);
        row.seen = Number(w.seen || 0);
        row.bad = Number(w.bad || 0);
        row.lapses = Number(w.lapses || 0);
        row.due_on = w.due || null;
      }
      out.push(row);
    }
    return out;
  },

  /* حقول الغلطة الزيادة بتتسافر JSON مضغوط في عمود rule.
     السؤال (q) مسافر أصلاً في عمود wrong — مش متكرر هنا.
     ممنوع أي مفتاح يتصادم مع شاهد الحذف '__deleted__' (الـJSON بيبدأ بـ{). */
  bookPack(e) {
    try {
      /* b36: الشكل المحلي هو {n, s, c} — من غيره كان الـpack بيرجع null ومفيش said/right بيتحفظ */
      const j = {
        /* b100: السؤال (q) كان مش مسافر خالص، والجهاز التاني بيحط said مكانه */
        q: String((e && (e.q || e.question || e.wrong || e.said || e.s)) || '').slice(0, 150),
        a: String((e && (e.said || e.s)) || '').slice(0, 150),
        e: String((e && (e.right || e.c)) || '').slice(0, 150),
        r: String((e && (e.reason || e.r || e.rule)) || '').slice(0, 120),
        k: String((e && (e.kind || e.k)) || '').slice(0, 12)
      };
      if (!j.q && !j.a && !j.e && !j.r && !j.k) return null;
      let str = JSON.stringify(j);
      if (str.length > 450) {
        j.q = j.q.slice(0, 90); j.a = j.a.slice(0, 90); j.e = j.e.slice(0, 90); j.r = j.r.slice(0, 70);
        str = JSON.stringify(j);
      }
      return str.length <= 450 ? str : null;
    } catch (x) { return null; }
  },
  bookUnpack(raw) {
    try {
      const str = String(raw || '');
      if (!str || str.charAt(0) !== '{') return null;
      const j = JSON.parse(str);
      if (!j || typeof j !== 'object') return null;
      return { q: String(j.q || ''), said: String(j.a || ''), right: String(j.e || ''), reason: String(j.r || ''), kind: String(j.k || '') };
    } catch (x) { return null; }
  },
  /* دفتر الأخطاء — صف لكل عنصر */
  bookSnapshot(since) {
    const M = (typeof S !== 'undefined' && S.mistakes) ? S.mistakes : {};
    const DEL = (typeof S !== 'undefined' && S.bookDeleted) ? S.bookDeleted : {};
    const TOMB = '__deleted__';
    const CUT = Date.now() - 30 * 24 * 3600 * 1000;   /* الشواهد الأقدم من ٣٠ يوم بتتشال */
    const out = [];
    for (const id in DEL) {
      const ts = Number(DEL[id] || 0);
      if (!ts) continue;
      if (since && ts <= since) continue;
      if (ts < CUT) { try { delete S.bookDeleted[id]; } catch (e) {} continue; }
      const local = M[id];
      /* الكلمة اترجعت بعد المسح → الشاهد مالوش لازمة */
      if (local && Number(local.t || 0) > ts) { try { delete S.bookDeleted[id]; } catch (e) {} continue; }
      out.push({ item_id: String(id).slice(0, 120), wrong: null, mistake_count: 0, rule: TOMB, last_seen: new Date(ts).toISOString() });
    }
    for (const id in M) {
      const e = M[id] || {};
      if (DEL[id] && Number(DEL[id] || 0) >= Number(e.t || 0)) continue;   /* مش بنرفع اللي اتشال */
      if (since && Number(e.t || 0) <= since) continue;
      out.push({
        item_id: String(id).slice(0, 120),
        wrong: (e.s || e.said) ? String(e.s || e.said).slice(0, 300) : null,   /* نفس طول q محليًا — عشان الرجوع من السحابة ميقصّش السؤال */
        /* b36: العدد من e.n — e.c هو نص التصحيح، وNumber(نص)=NaN فكان بيرفع null والصف بيترفض 400 */
        /* b77: e.n مش موجود على الصفوف القديمة — بنقرا e.c كمان بدل ما كل صف يبقى 1 */
        /* b86: تحويل صارم لرقم صحيح — القيمة النصية بترجع 400 من السيرفر */
        mistake_count: (function () { const raw = (e.n != null ? e.n : e.c); const v = Math.floor(Number(raw)); return (isFinite(v) && v >= 0 && v <= 9999) ? v : 1; })(),
        rule: this.bookPack(e) || (e.rule ? String(e.rule).slice(0, 60) : null),
        last_seen: new Date(Number(e.t) || Date.now()).toISOString()
      });
    }
    return out;
  },
  /* الإحصاءات — صف واحد */
  statsSnapshot() {
    if (typeof S === 'undefined') return null;
    /* حرس: الصفر المحلي مش بيمسح رقم أكبر على السيرفر. القيمة اللي شوفناها في آخر سحب
       هي الأرضية — إلا لو فيه مسح صريح (reset_at) اتعالج في pullStats وحدّد الأرضية بنفسه. */
    const localXp = Math.max(0, Number(S.xp || 0));
    const floor = Math.max(0, Number(S._xpFloor || 0));
    const xp = (localXp === 0 && floor > 0) ? floor : localXp;
    return {
      xp: xp,
      streak: Math.max(0, Number(S.streak || 0)),
      last_day: S.lastDay || null,
      days: (S.days && typeof S.days === 'object') ? S.days : {}
    };
  },

  /* سجل الدروس اللي خلصها (أي مهارة) */
  lessonSnapshot(since) {
    const L = (typeof S !== 'undefined' && S.lessons) ? S.lessons : {};
    const out = [];
    for (const key in L) {
      const r = L[key] || {};
      if (!r.done) continue;
      if (since && Number(r.at || 0) <= since) continue;
      const sc = Number(r.score);
      out.push({
        lesson_id: String(key).slice(0, 64),
        status: 'completed',
        score: Number.isFinite(sc) ? Math.max(0, Math.min(100, sc)) : null,
        completed_at: new Date(Number(r.at) || Date.now()).toISOString()
      });
    }
    return out;
  },

  async push(session) {
    const token = session.access_token;
    const uid = (session.user && session.user.id) || null;
    if (!uid) return { ok: false, reason: 'no_user' };
    const since = Number((typeof S !== 'undefined' && S._lastPush) || 0);
    const rows = this.snapshot(true);          /* المتغيّر بس */
    let pushed = 0, lessons = 0, book = 0, stats = 0, ok = true, status = 0, error = null, mismatch = null;
    const POST = (path, body) => cloudRest(path, {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(body)
    }, token);
    if (rows.length) {
      const body = rows.map((r) => Object.assign({ user_id: uid }, r));
      const r = await POST('user_word_progress?on_conflict=user_id,word_id', body);
      status = r.status;
      const back = Array.isArray(r.body) ? r.body.length : -1;
      if (!r.ok) { ok = false; error = r.body; }
      else if (back !== body.length) { ok = false; mismatch = { sent: body.length, back: back }; error = 'count_mismatch'; }
      else {
        pushed = body.length;
        /* ممنوع نشيل dirty قبل تأكيد الكتابة — ده كان بيمسح العلم والبيانات تضيع بصمت */
        try {
          /* b391: العلم كان بيتمسح لصف اتغيّر وهو في الطريق — نقارن rev قبل المسح */
          rows.forEach((row) => {
            const w = S.words && S.words[row.word_id];
            if (!w || !w.dirty) return;
            if (Number(w.rev) === Number(row.rev)) delete w.dirty;
          });
          if (typeof save === 'function') save();
        } catch (e) {}
      }
    }
    const lrows = this.lessonSnapshot(since);
    if (lrows.length) {
      const body2 = lrows.map((r) => Object.assign({ user_id: uid }, r));
      const r2 = await POST('lesson_progress?on_conflict=user_id,lesson_id', body2);
      const back2 = Array.isArray(r2.body) ? r2.body.length : -1;
      if (r2.ok && back2 === body2.length) lessons = body2.length;
      else { ok = false; if (!error) { error = r2.ok ? 'count_mismatch' : r2.body; mismatch = mismatch || { table: 'lesson_progress', sent: body2.length, back: back2 }; } }
    }
    const brows = CLOUD.bookSync ? this.bookSnapshot(since) : [];
    if (brows.length) {
      const body3 = brows.map((r) => Object.assign({ user_id: uid }, r));
      let r3 = await POST('user_book?on_conflict=user_id,item_id', body3);
      /* لو عمود rule رفض الـJSON (نوعه أقصر من الحقول الزيادة): نرفع الحقول القديمة بس.
         الأولوية إن مفيش صف يضيع — الحقول الزيادة تفضل محفوظة على الجهاز. */
      if (!r3.ok) {
        const plain = body3.map((row) => (String(row.rule || '').charAt(0) === '{') ? Object.assign({}, row, { rule: null }) : row);
        const r3b = await POST('user_book?on_conflict=user_id,item_id', plain);
        if (r3b.ok) {
          r3 = r3b;
          try { S.diag = S.diag || {}; S.diag.bookPlain = (S.diag.bookPlain || 0) + 1; } catch (e) {}
        }
      }
      const back3 = Array.isArray(r3.body) ? r3.body.length : -1;
      if (r3.ok && back3 === body3.length) book = body3.length;
      else { ok = false; if (!error) { error = r3.ok ? 'count_mismatch' : r3.body; mismatch = mismatch || { table: 'user_book', sent: body3.length, back: back3 }; } }
    }
    /* حارس قبل الرفع: مسح أحدث على السيرفر = نتبناه ونصفّر الإحصاءات قبل أي رفعة
       (بيمنع الجهاز القديم إنه يرفع xp/ستريك ما قبل المسح بعد ما المسح حصل) */
    if (CLOUD.bookSync) {
      try {
        const g = await cloudRest('user_stats?select=reset_at', { method: 'GET' }, token);
        const srvR = (Array.isArray(g.body) && g.body[0]) ? (g.body[0].reset_at ? (Date.parse(g.body[0].reset_at) || 0) : 0) : 0;
        if (srvR && srvR > Number(S.resetAt || 0)) {
          S.resetAt = srvR;
          S.xp = 0; S.streak = 0; S.lastDay = null; S.days = {};
          if (S.mistakes) for (const id in S.mistakes) { const t = Number((S.mistakes[id] || {}).t || 0); if (!t) { S.mistakes[id].t = Date.now(); continue; } if (t < srvR) delete S.mistakes[id]; }
          try { save(); } catch (e) {}
        }
      } catch (e) {}
    }
    const st = CLOUD.bookSync ? this.statsSnapshot() : null;
    if (st) {
      const r4 = await POST('user_stats?on_conflict=user_id', [Object.assign({ user_id: uid }, st)]);
      if (r4.ok) stats = 1;
      else { ok = false; if (!error) error = r4.body; }
    }
    /* بعد رفعة ناجحة ومتحققة: نعلّم لحد فين رفعنا */
    if (ok) {
      try { if (typeof S !== 'undefined') { S._lastPush = Date.now(); if (typeof save === 'function') save(); } } catch (e) {}
    } else if (mismatch) {
      /* b100: الصف كان بيفضل dirty للأبد وميتجمّد على نسخة الجهاز — بعد ٣ محاولات بنقفل العلم ونسجّل تعارض */
      try {
        if (typeof S !== 'undefined') {
          const _st = (Number(S._pushStuck || 0) || 0) + 1;
          S._pushStuck = _st;
          if (_st >= 3) {
            rows.forEach((row) => {
              const w = S.words && S.words[row.word_id];
              if (w && w.dirty) { delete w.dirty; w.rev = Math.max(Number(w.rev || w.r || 0), Date.now()); }
            });
            S._pushConflict = { at: Date.now(), table: (mismatch && mismatch.table) || 'user_word_progress', sent: mismatch.sent, back: mismatch.back };
            S._pushStuck = 0;
            if (typeof save === 'function') save();
          }
        }
      } catch (e) {}
    }
    return { ok: ok, status: status, pushed: pushed, lessons: lessons, book: book, stats: stats, error: error, mismatch: mismatch };
  },

  /* دمج: السيرفر أحدث → ياخد، المحلي أحدث → يفضل */
  merge(remoteRows) {
    if (typeof S === 'undefined' || !S.words) return 0;
    let applied = 0, conflict = 0;
    const resetAtM = Number(S.resetAt || 0);
    remoteRows.forEach((row) => {
      const id = row.word_id;
      /* أي صف أقدم من آخر مسح = بيانات ما قبل المسح، ميتسحبش ولا يتقبل.
         b94: المرجع هو rev اللي العميل بيرفعه — updated_at بيتحدّث مع كل رفع فصف قديم بيرجع بعد المسح.
         صف مالوش rev خالص: يتقبل بس لو updated_at أحدث من آخر مسح. */
      const _rr = Number(row.rev || 0) || 0;
      if (resetAtM && _rr && _rr < resetAtM) return;
      if (resetAtM && !_rr && (Date.parse(row.updated_at || 0) || 0) < resetAtM) return;
      const local = S.words[id];
      /* المقارنة على rev اللي العميل بيرفعه — مش updated_at (بيتحدّث مع كل رفع فمينفعش يكون مرجع) */
      const rrev = Number(row.rev || 0) || Date.parse(row.updated_at || 0) || 0;
      const pack = (base) => {
        const o = Object.assign({}, base, { m: row.mastery_state, a: row.attempts || 0, c: row.correct || 0, reps: row.attempts || 0, ok: row.correct || 0, rev: rrev });
        if (CLOUD.masteryCols && row.box != null) {
          o.box = Number(row.box); o.recall = Number(row.recall || 0); o.produce = Number(row.produce || 0);
          o.seen = Number(row.seen || 0); o.bad = Number(row.bad || 0); o.lapses = Number(row.lapses || 0);
          if (row.due_on) o.due = row.due_on;
          if (row.last_reviewed_at) o.last = String(row.last_reviewed_at).slice(0, 10);
        }
        return o;
      };
      if (!local) { S.words[id] = pack({}); applied++; return; }
      /* قاعدة: أي شغل محلي لسه ما اترفعش (dirty) ما يتكتبش فوقه أبدًا */
      if (local.dirty) { conflict++; return; }
      const lrev = Number(local.rev || local.r || 0);
      if (rrev > lrev) { S.words[id] = pack(local); applied++; }
      else if (rrev <= lrev) { conflict++; }   /* مساوي أو أقدم = مش متأكد → تعارض معلن */
    });
    this.applied += applied;
    this.conflict += conflict;
    if (applied && typeof save === 'function') { this._pullSaving = true; try { save(); } finally { this._pullSaving = false; } }
    return applied;
  },

  /* قراءة صفوف السحابة من غير ما نلمس المحلي — للمقارنة قبل الدمج */
  async peek(session) {
    const token = (session && session.access_token) || (CloudAuth.session() || {}).access_token;
    if (!token) return { ok: false, rows: [] };
    const r = await cloudRest('user_word_progress?select=' + wordCols(), { method: 'GET' }, token);
    return { ok: r.ok, rows: Array.isArray(r.body) ? r.body : [] };
  },

  async pull(session) {
    /* b208: مفيش مزامنة قبل ما afterAuth تقرر مين صاحب الجهاز */
    if (typeof window !== 'undefined' && !window.__AUTH_READY) return { ok: false, skipped: 'auth' };
    const token = session.access_token;
    const r = await cloudRest('user_word_progress?select=' + wordCols(), { method: 'GET' }, token);
    if (!r.ok) return { ok: false, status: r.status, error: r.body };
    const rows = Array.isArray(r.body) ? r.body : [];
    const applied = this.merge(rows);
    const lessons = await this.pullLessons(token);
    const book = CLOUD.bookSync ? await this.pullBook(token) : 0;
    const stats = CLOUD.bookSync ? await this.pullStats(token) : 0;
    this.lastSync = Date.now();
    return { ok: true, rows: rows.length, applied: applied, lessons: lessons, book: book, stats: stats };
  },

  /* مسح كلمة من دفتر الأخطاء على السيرفر: بنكتب شاهد حذف مكان الصف
     (بدل DELETE أعمى — الصف اللي بيتشال بيترجع من أي جهاز لسه معاه النسخة القديمة) */
  async bookDropRemote(id, ts) {
    try {
      const s = (typeof CloudAuth !== 'undefined' && CloudAuth.session) ? CloudAuth.session() : null;
      const uid = s && s.user && s.user.id;
      const token = s && s.access_token;
      if (!uid || !token) return false;
      const row = [{ user_id: uid, item_id: String(id).slice(0, 120), wrong: null, mistake_count: 0, rule: '__deleted__', last_seen: new Date(Number(ts) || Date.now()).toISOString() }];
      const r = await cloudRest('user_book?on_conflict=user_id,item_id', {
        method: 'POST',
        headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(row)
      }, token);
      return !!(r && r.ok);
    } catch (e) { return false; }
  },
  /* دفتر الأخطاء: greatest على mistake_count — مش جمع، ومش آخر كتابة */
  async pullBook(token) {
    try {
      const r = await cloudRest('user_book?select=item_id,wrong,mistake_count,rule,last_seen,updated_at', { method: 'GET' }, token);
      if (!r.ok || !Array.isArray(r.body)) return 0;
      if (typeof S === 'undefined') return 0;
      if (!S.mistakes) S.mistakes = {};
      let changed = 0;
      if (!S.bookDeleted) S.bookDeleted = {};
      const resetAtB = Number((S.resetAt) || 0);
      r.body.forEach((row) => {
        const id = String(row.item_id || '');
        if (!id) return;
        const seen = Date.parse(row.last_seen || row.updated_at || 0) || 0;
        if (resetAtB && seen < resetAtB) return;   /* صف دفتر سابق للمسح */
        /* شاهد حذف من جهاز تاني: بنمسح محليًا لو نسختنا أقدم منه */
        if (String(row.rule || '') === '__deleted__') {
          const cur0 = S.mistakes[id];
          if (!cur0) { S.bookDeleted[id] = Math.max(Number(S.bookDeleted[id] || 0), seen); return; }
          if (Number(cur0.t || 0) <= seen) { delete S.mistakes[id]; S.bookDeleted[id] = seen; changed++; }
          return;
        }
        /* عندنا شاهد حذف محلي → الصف ده اتمسح من الجهاز، مايرجعش لوحده.
           b274: كان الشرط «الشاهد أحدث من الصف» بس — صف السيرفر اللي last_seen بتاعه
           أحدث كان بيرجع، فالعدّاد يزيد من غير إجابة. دلوقتي الشاهد بيمنع الرجوع،
           وبيترفع تاني للسيرفر لو الرفع القديم كان فشل. */
        if (S.bookDeleted[id]) {
          const _ts = Number(S.bookDeleted[id]) || 0;
          if (_ts >= seen) return;
          try { this.bookDropRemote(id, _ts); } catch (e) {}
          return;
        }
        const cur = S.mistakes[id];
        const remoteCount = Math.max(0, Number(row.mistake_count || 0));
        const un = this.bookUnpack(row.rule);
        if (!cur) {
          /* b274: صف من غير أي إجابة (لا «اللي كتبه» ولا «الصح» ولا wrong) مالوش قيمة —
             مايتضافش أصلًا، وإلا بيتحسب في العدّاد كأن المستخدم غلط فيه. */
          const _said0 = String((un && un.said) || row.wrong || '').trim();
          const _right0 = String((un && un.right) || '').trim();
          if (!_said0 && !_right0) return;
          S.mistakes[id] = {
            n: remoteCount, t: seen, s: (un && un.said) || row.wrong || '', q: (un && un.q) || row.wrong || (un && un.said) || '',
            c: (un && un.right) || '',
            said: un ? un.said : '', right: un ? un.right : '', reason: un ? un.reason : '', kind: un ? un.kind : '',
            rule: row.rule || undefined
          };
          changed++; return;
        }
        const localCount = Math.max(0, Number.isFinite(Number(cur.n)) ? Number(cur.n) : (Number.isFinite(Number(cur.c)) ? Number(cur.c) : 0));
        const best = Math.max(localCount, remoteCount);   /* greatest */
        const t = Math.max(Number(cur.t || 0), seen);
        if (best !== localCount || t !== Number(cur.t || 0) || (!cur.s && row.wrong) || (un && (!cur.said || !cur.right))) {
          const un2 = this.bookUnpack(row.rule);
          S.mistakes[id] = {
            n: best, t: t, s: cur.s || (un2 ? un2.said : '') || row.wrong || '', ok: cur.ok || 0,
            q: cur.q || cur.s || row.wrong || '',
            c: cur.c || (un2 ? un2.right : ''),
            said: cur.said || (un2 ? un2.said : ''),
            right: cur.right || (un2 ? un2.right : ''),
            reason: cur.reason || (un2 ? un2.reason : ''),
            kind: cur.kind || (un2 ? un2.kind : ''),
            rule: cur.rule || row.rule || undefined
          };
          changed++;
        }
      });
      if (changed && typeof save === 'function') { this._pullSaving = true; try { save(); } finally { this._pullSaving = false; } }
      return changed;
    } catch (e) { return 0; }
  },
  /* الإحصاءات: greatest للـxp والستريك · reset_at بيحسم المسح */
  async pullStats(token) {
    try {
      const r = await cloudRest('user_stats?select=xp,streak,last_day,days,reset_at,updated_at', { method: 'GET' }, token);
      if (!r.ok || !Array.isArray(r.body) || !r.body.length) return 0;
      if (typeof S === 'undefined') return 0;
      const row = r.body[0];
      let changed = 0;
      /* أرضية الـxp: أكبر رقم شوفناه على السيرفر — الصفر المحلي مش بينزل تحتها */
      try { S._xpFloor = Math.max(Number(S._xpFloor || 0), Number(row.xp || 0)); } catch (e) {}
      /* reset_at أحدث من آخر مسح عرفناه → ده مسح جديد: ناخد قيم السيرفر زي ما هي (صفر)، مش الأكبر */
      const rAt = row.reset_at ? (Date.parse(row.reset_at) || 0) : 0;
      const localR = Number(S.resetAt || 0);
      /* المسح بيسري بس لو مفيش نشاط جديد بعده (updated_at <= reset_at) */
      const updAt = Date.parse(row.updated_at || 0) || 0;
      /* reset_at حقيقة على مستوى الحساب — مفيش هامش زمني:
         أي صف أحدث من المسح هو اللي بيتطبق عليه max، والقديم بيتسقط */
      if (rAt && rAt > localR) {
        S.resetAt = rAt;
        S.xp = Math.max(0, Number(row.xp || 0));
        S._xpFloor = Math.max(0, Number(row.xp || 0));
        S.streak = Math.max(0, Number(row.streak || 0));
        S.lastDay = row.last_day || null;
        S.days = (row.days && typeof row.days === 'object') ? row.days : {};
        /* b100: المسح بيمسح اللي قبل reset_at بس — قبل كده كان بيمسح الدفتر كله على كل جهاز */
        if (S.mistakes) for (const id in S.mistakes) { const t = Number((S.mistakes[id] || {}).t || 0); if (!t) { S.mistakes[id].t = Date.now(); continue; } if (t < rAt) delete S.mistakes[id]; }
        if (typeof save === 'function') { this._pullSaving = true; try { save(); } finally { this._pullSaving = false; } }
        return 1;
      }
      /* بوابة ما بعد المسح: بعد المسح، xp والستريك ميرجعوش غير من صف فيه نشاط
         في يوم المسح أو بعده — صف قديم اترفع بعد المسح بـ updated_at جديد ميتقبلش */
      let postReset = !rAt;
      if (rAt) {
        const d0 = new Date(rAt), pad = (n) => (n < 10 ? '0' + n : '' + n);
        const resetDay = d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate());
        const dm = (row.days && typeof row.days === 'object') ? row.days : {};
        for (const k in dm) { if (String(k) >= resetDay) { postReset = true; break; } }
        if (row.last_day && String(row.last_day) >= resetDay) postReset = true;
      }
      if (!postReset) return 0;
      const rx = Math.max(0, Number(row.xp || 0)), rs = Math.max(0, Number(row.streak || 0));
      if (rx > Number(S.xp || 0)) { S.xp = rx; changed++; }
      if (rs > Number(S.streak || 0)) { S.streak = rs; changed++; }
      if (row.last_day && String(row.last_day) > String(S.lastDay || '')) { S.lastDay = String(row.last_day); changed++; }
      if (row.days && typeof row.days === 'object') {
        S.days = S.days || {};
        for (const k in row.days) {
          const v = Math.max(0, Number(row.days[k] || 0));
          if (v > Number(S.days[k] || 0)) { S.days[k] = v; changed++; }
        }
      }
      /* مسح على جهاز تاني = أي خطأ أقدم من reset_at يتمسح هنا كمان */
      const reset = row.reset_at ? (Date.parse(row.reset_at) || 0) : 0;
      if (reset && S.mistakes) {
        for (const id in S.mistakes) {
          const t = Number((S.mistakes[id] || {}).t || 0);
          if (!t) { S.mistakes[id].t = Date.now(); changed++; continue; }
          if (t < reset) { delete S.mistakes[id]; changed++; }
        }
      }
      if (changed && typeof save === 'function') { this._pullSaving = true; try { save(); } finally { this._pullSaving = false; } }
      return changed;
    } catch (e) { return 0; }
  },

  /* دروس خلصت على جهاز تاني — بترجع للسجل المحلي */
  async pullLessons(token) {
    try {
      const r = await cloudRest('lesson_progress?select=lesson_id,status,score,completed_at', { method: 'GET' }, token);
      if (!r.ok || !Array.isArray(r.body)) return 0;
      if (typeof S === 'undefined') return 0;
      if (!S.lessons) S.lessons = {};
      let n = 0;
      const resetAtL = Number((S.resetAt) || 0);
      r.body.forEach((row) => {
        if (row.status !== 'completed') return;
        if (resetAtL && (Date.parse(row.completed_at || 0) || 0) < resetAtL) return;   /* درس سابق للمسح */
        const key = String(row.lesson_id || '');
        if (!key) return;
        const local = S.lessons[key];
        if (!local || !local.done) {
          S.lessons[key] = { done: 1, score: row.score == null ? null : Number(row.score), at: Date.parse(row.completed_at || 0) || Date.now() };
          n++;
        }
      });
      if (n && typeof save === 'function') { this._pullSaving = true; try { save(); } finally { this._pullSaving = false; } }
      return n;
    } catch (e) { return 0; }
  },

  async flush() {
    dbgSync('attempt');
    if (!cloudReady()) { dbgSync('attempt', 'cloud_off'); return { ok: false, reason: 'cloud_off' }; }
    if (!CloudAuth.isIn()) { dbgSync('attempt', 'signed_out'); return { ok: false, reason: 'signed_out' }; }
    const session = await CloudAuth.ensureFresh();
    if (!session) { dbgSync('attempt', 'no_session'); return { ok: false, reason: 'no_session' }; }
    let pushed = 0, failed = 0;
    for (const op of SyncQueue.due()) {
      if (op.kind === 'snapshot') {
        const r = await this.push(session);
        /* b105: الفرعين كانوا متطابقين — أي فشل (شبكة أو ٤xx) بيتراجع بالباكوف */
        if (r.ok) { SyncQueue.markDone(op.id); pushed += r.pushed || 0; }
        else { SyncQueue.markFailed(op.id); failed++; }
      } else {
        SyncQueue.markDone(op.id);
      }
    }
    return { ok: failed === 0, pushed: pushed, failed: failed, queued: SyncQueue.size() };
  },

  async syncNow() {
    if (typeof window !== 'undefined' && !window.__AUTH_READY) return { ok: false, skipped: 'auth' };
    /* 27أ: لو فيه مزامنة شغالة، نرجّع نفس الوعد بدل ما نرجع «busy» فورًا —
       اللي بينتظر الـrender كان بيوصل قبل ما السحب يخلص. */
    if (this.running) return this._p || { ok: false, skipped: 'busy' };
    this.running = true;
    this._p = this._syncOnce();
    try { return await this._p; } finally { this.running = false; this._p = null; }
  },

  async _syncOnce() {
    try {
      /* b36: السحب قبل الرفع — جهاز جديد بيبدأ xp صفر، فلو رفع الأول كان بيمسح رقم الحساب */
      const session = CloudAuth.session();
      const pulled = session ? await this.pull(session) : { ok: false };
      /* b324: بعد أي سحب، الصفوف اللي خلصت في نسخة تانية بتتمسح هنا كمان — مش وقت الإقلاع بس */
      try { if (typeof bookSweep === 'function') bookSweep(); } catch (e) {}
      const flushed = await this.flush();
      /* b100: ok:true والرفع فاشل = «اتزامن ✓» كدبة */
      const _ok = !!(flushed && flushed.ok) && !(pulled && pulled.ok === false);
      return { ok: _ok, flushed: flushed, pulled: pulled, lastSync: this.lastSync };
    } catch (e) {
      return { ok: false, error: String((e && e.message) || e) };
    }
  },

  /* بعد أي حفظ محلي: نعلّم snapshot في الطابور (لو مسجّل دخول) */
  markDirty() {
    if (this._pullSaving) return null;   /* تغييرات جاية من السيرفر مش محتاجة تترفع تاني */
    if (!cloudReady() || !CloudAuth.isIn()) return null;
    return SyncQueue.enqueue('snapshot', { at: Date.now() }, Date.now());
  }
};

/* ---------- تنقية القياسات: مفيش UA كامل ولا روابط ولا أرقام طويلة ---------- */
function shortUA() {
  try {
    const ua = String((navigator && navigator.userAgent) || '');
    const m = ua.match(/(Chrome|CriOS|Firefox|FxiOS|Safari|Edg|OPR)\/(\d+)/);
    const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
    return ((m ? m[1] + '/' + m[2] : 'unknown') + (os ? ' ' + os : '')).slice(0, 40);
  } catch (e) { return ''; }
}
function sanitizeTelemetry(data) {
  const out = Object.assign({}, data || {});
  if (typeof out.msg === 'string') {
    out.msg = out.msg
      .replace(/https?:\/\/\S+/g, '[link]')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[mail]')
      .replace(/\d{6,}/g, '[num]')
      .slice(0, 120);
  }
  return out;
}
/* ---------- قياسات من السيرفر: أخطاء الواجهة وزمن الفتح ---------- */
async function cloudTelemetry(kind, data) {
  try {
    if (typeof cloudReady !== 'function' || !cloudReady()) return false;
    if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) return false;
    const s = CloudAuth.session();
    const uid = s && s.user && s.user.id;
    if (!uid) return false;
    /* مفتاح الحدث: نفس الحدث مايتسجلش مرتين لو اتبعت تاني (retry أو إعادة تحميل) */
    const evId = String(uid) + ':' + String(kind) + ':' + Date.now() + ':' + Math.random().toString(36).slice(2, 10);
    const row = Object.assign({
      user_id: uid,
      event_id: evId,
      kind: kind,
      ver: (typeof APP_VER !== 'undefined' ? APP_VER : ''),
      ua: shortUA()
    }, sanitizeTelemetry(data));
    const r = await cloudRest('client_telemetry?on_conflict=event_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(row)
    }, s.access_token);
    /* b92: حدث قياس عمره ما يطلّع المستخدم بره — أي 409 هنا (FK أو تكرار) بيتجاهل الحدث وخلاص.
       تسجيل الخروج كان بيحصل على 409 واحد، والمستخدم يلاقي نفسه بره الحساب من غير ما يعمل حاجة. */
    if (!r.ok && r.status === 409) return false;
    return !!r.ok;
  } catch (e) { return false; }
}

/* ---------- سجل الأحداث: كل حاجة بتحصل في المنصة بتتسجل محليًا وعلى السيرفر ---------- */
function actLog(kind, opt) {
  try {
    if (typeof S === 'undefined' || !S) return null;
    const o = opt || {};
    const ev = {
      kind: String(kind || 'event').slice(0, 24),
      ref: o.ref == null ? null : String(o.ref).slice(0, 64),
      label: o.label == null ? null : String(o.label).slice(0, 120),
      score: o.score == null ? null : Math.max(0, Math.min(100, Math.round(Number(o.score) || 0))),
      at: Date.now()
    };
    if (!Array.isArray(S.acts)) S.acts = [];
    S.acts.push(ev);
    if (S.acts.length > 60) S.acts = S.acts.slice(-60);
    try { save(); } catch (e) {}
    cloudPushAct(ev);
    return ev;
  } catch (e) { return null; }
}

async function cloudPushAct(ev) {
  try {
    if (typeof cloudReady !== 'function' || !cloudReady()) return false;
    if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) return false;
    const s = CloudAuth.session();
    const uid = s && s.user && s.user.id;
    if (!uid) return false;
    const row = {
      user_id: uid,
      event_id: String(uid) + ':' + ev.kind + ':' + ev.at + ':' + Math.random().toString(36).slice(2, 8),
      kind: ev.kind,
      ref: ev.ref,
      label: ev.label,
      score: ev.score,
      meta: { ver: (typeof APP_VER !== 'undefined' ? APP_VER : '') }
    };
    const r = await cloudRest('activity_log?on_conflict=event_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(row)
    }, s.access_token);
    return !!r.ok;
  } catch (e) { return false; }
}

async function cloudPullActivity(n) {
  try {
    if (typeof cloudReady !== 'function' || !cloudReady()) return [];
    if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) return [];
    const s = CloudAuth.session();
    if (!s) return [];
    const r = await cloudRest('activity_log?select=kind,ref,label,score,created_at&order=created_at.desc&limit=' + (n || 12), { method: 'GET' }, s.access_token);
    return (r.ok && Array.isArray(r.body)) ? r.body : [];
  } catch (e) { return []; }
}

/* ---------- الطابور بيتفرّغ لوحده: لما النت يرجع أو كل شوية ---------- */
CloudSync.pending = function () { try { return SyncQueue.size(); } catch (e) { return 0; } };
CloudSync.startAutoFlush = function () {
  if (this._autoStarted) return;
  this._autoStarted = true;
  const kick = () => {
    try {
      dbgSync('kick');
      if (typeof navigator !== 'undefined' && navigator.onLine === false) { dbgSync('kick', 'offline'); return; }
      if (typeof cloudReady !== 'function' || !cloudReady()) { dbgSync('kick', 'cloud_off'); return; }
      if (typeof CloudAuth === 'undefined' || !CloudAuth.isIn()) { dbgSync('kick', 'signed_out'); return; }
      if (!SyncQueue.due().length) { dbgSync('kick', 'nothing_due'); return; }
      this.syncNow().catch(() => {});
    } catch (e) {}
  };
  try {
    /* b105: كيك واحد بس على online (كان اتنين) */
    window.addEventListener('online', () => { kick(); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { if (!this._autoTimer) this._autoTimer = setInterval(kick, 20000); kick(); }
      else { try { CloudSync.flush(); } catch (e) {} try { if (this._autoTimer) { clearInterval(this._autoTimer); this._autoTimer = null; } } catch (e) {} }
    });
    /* b105: pagehide اتشال — مش موثوق على iOS، وvisibilitychange بيغطي الحالة */
  } catch (e) {}
  this._autoTimer = setInterval(kick, 20000);
  setTimeout(kick, 4000);
};

/* تشغيل تلقائي بعد التعريف — النداء القديم في app.js كان قبل تعريف CloudSync فبيتخطّى */
try {
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => CloudSync.startAutoFlush());
    else CloudSync.startAutoFlush();
  }
} catch (e) {}

/* ---------- تسجيل الدخول بجوجل (OAuth عبر Supabase) ---------- */
CloudAuth.signInWithGoogle = function (redirectTo) {
  if (!cloudReady()) return { ok: false, reason: 'cloud_off' };
  const back = redirectTo || (location.origin + location.pathname);
  const url = CLOUD.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back);
  location.href = url;
  return { ok: true, redirected: true };
};

/* Supabase بيرجّع التوكن في fragment بعد الـOAuth — بنقراه مرة واحدة وننضّف العنوان */
CloudAuth.consumeRedirect = function () {
  try {
    const h = location.hash || '';
    if (h.indexOf('access_token=') < 0 && h.indexOf('error_description=') < 0) return null;
    const q = new URLSearchParams(h.replace(/^#/, ''));
    if (q.get('error_description')) {
      const err = q.get('error_description');
      history.replaceState(null, '', location.pathname + location.search);
      return { ok: false, error: err };
    }
    const access = q.get('access_token');
    if (!access) return null;
    const s = {
      access_token: access,
      refresh_token: q.get('refresh_token'),
      expires_at: Date.now() + (Number(q.get('expires_in') || 3600) * 1000) - 60000,
      user: null
    };
    this.saveSession(s);
    history.replaceState(null, '', location.pathname + location.search);
    /* نجيب بيانات المستخدم */
    /* b100: النداء كان بيتبعت من غير توكن → anon → ٤٠١ → session.user فاضل null والمزامنة عمرها ما تبدأ */
    cloudAuth('user', { method: 'GET', headers: { Authorization: 'Bearer ' + access } }).then((r) => {
      if (r.ok && r.body) { const cur = this.session(); if (cur) { cur.user = r.body; this.saveSession(cur); } }
    });
    return { ok: true };
  } catch (e) { return { ok: false, error: String(e) }; }
};

/* بعد ما الطبقة دي تتحمّل (بعد app.js) — لو محتاج بوابة الحساب، اعرضها فورًا */
try { if (typeof needsGate === 'function' && needsGate()) { try { render(); } catch (e) {} } } catch (e) {}

/* b336: الـSW بيبلّغ إن فيه نسخة جديدة — شريط «نسخة جديدة — تحديث»، من غير reload صامت.
   الحالة بتتحفظ قبل التحديث (S متزامن مع localStorage أصلًا)، فالمستخدم مايضيّعش مكانه. */
try {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (ev) => {
      const d = ev && ev.data;
      if (!d || d.type !== 'NEW_VERSION') return;
      try { if (typeof updShow === 'function') { updShow(d.ver); return; } } catch (e) {}
      try {
        let b = document.getElementById('newver');
        if (!b) {
          b = document.createElement('div');
          b.id = 'newver';
          b.setAttribute('role', 'status');
          b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(90px + env(safe-area-inset-bottom));z-index:200;display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:14px;background:#1B1740;color:#fff;font:700 15px/1.4 Cairo,sans-serif;box-shadow:0 16px 34px -18px rgba(0,0,0,.7)';
          b.innerHTML = '<span>نسخة جديدة — تحديث</span>';
          const btn = document.createElement('button');
          btn.textContent = 'تحديث';
          btn.style.cssText = 'border:0;border-radius:10px;padding:9px 16px;background:#5B34E8;color:#fff;font:800 15px Cairo,sans-serif';
          btn.onclick = async () => {
            try { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch (e) {}
            try { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch (e) {}
            location.reload();
          };
          b.appendChild(btn);
          document.body.appendChild(b);
        }
      } catch (e) {}
    });
  }
} catch (e) {}
