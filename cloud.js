/* ================= طبقة السحابة — مصادقة ومزامنة حقيقية ================= */
/* المفتاح الوحيد المسموح في الواجهة هو publishable/anon. أي مفتاح إداري سري ممنوع. */

const CLOUD = {
  enabled: true,                                                  // المرحلة ٣: المصادقة والمزامنة شغالة على الفرع
  url: 'https://lwidkpzpcfyncmhvwizr.supabase.co',
  anonKey: 'sb_publishable_PKT0lj_seHaDgGBKO_r_Og_zoHsYx6W',      // publishable — آمن في المتصفح
  project: 'lwidkpzpcfyncmhvwizr',
  region: 'eu-west-2'
};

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
  try {
    const r = await fetch(CLOUD.url + '/' + base + '/' + path, o);
    const text = await r.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }
    return { ok: r.ok, status: r.status, body: body };
  } catch (e) {
    return { ok: false, reason: 'network', error: String((e && e.message) || e) };
  }
}
const cloudRest = (path, opts, token) => cloudReq('rest/v1', path, opts, token);
const cloudAuth = (path, opts) => cloudReq('auth/v1', path, opts);

/* ---------- المصادقة ---------- */
const SESSION_KEY = 'a1_session';
const CloudAuth = {
  _listeners: [],
  on(fn) { this._listeners.push(fn); },
  emit() { this._listeners.forEach((f) => { try { f(this.session()); } catch (e) {} }); },
  session() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  },
  saveSession(s) {
    try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch (e) {}
    this.emit();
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
  async signUp(email, password) {
    const r = await cloudAuth('signup', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
    if (r.ok && r.body && r.body.access_token) this._store(r.body);
    return r;
  },
  async signIn(email, password) {
    const r = await cloudAuth('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
    if (r.ok) this._store(r.body);
    return r;
  },
  async refresh() {
    const s = this.session();
    if (!s || !s.refresh_token) return { ok: false, reason: 'no_refresh' };
    const r = await cloudAuth('token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) });
    if (r.ok) this._store(r.body);
    else this.saveSession(null);
    return r;
  },
  async ensureFresh() {
    const s = this.session();
    if (!s) return null;
    if (s.expires_at && s.expires_at > Date.now()) return s;
    const r = await this.refresh();
    return r.ok ? this.session() : null;
  },
  async signOut() {
    const s = this.session();
    if (s && s.access_token) { try { await cloudAuth('logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + s.access_token } }); } catch (e) {} }
    this.saveSession(null);
    return { ok: true };
  },
  async resetPassword(email) {
    return cloudAuth('recover', { method: 'POST', body: JSON.stringify({ email: email }) });
  }
};

/* ---------- طابور المزامنة: عمليات فريدة، تراجع أسّي، بدون تكرار ---------- */
const SyncQueue = {
  key: 'a1_sync_queue',
  maxTries: 6,
  read() { try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch (e) { return []; } },
  write(list) { try { localStorage.setItem(this.key, JSON.stringify(list)); return true; } catch (e) { return false; } },
  uid() { try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); },
  enqueue(kind, payload, rev) {
    const list = this.read();
    /* snapshot: بدل ما نكدّس عمليات، بنحدّث آخر واحدة بس */
    if (kind === 'snapshot') {
      const i = list.findIndex((o) => o.kind === 'snapshot');
      const op = { id: i >= 0 ? list[i].id : this.uid(), kind: kind, payload: payload || null, at: new Date().toISOString(), tries: i >= 0 ? list[i].tries : 0, nextAt: i >= 0 ? list[i].nextAt : 0, rev: Number(rev || 0), state: 'pending' };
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
    o.nextAt = Date.now() + this.backoff(o.tries);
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
    return this.read().filter((o) => o.state === 'pending' && (o.nextAt || 0) <= t);
  },
  size() { return this.read().length; },
  clear() { this.write([]); }
};

/* ---------- المزامنة الفعلية ---------- */
const CloudSync = {
  lastSync: 0,
  conflict: 0,
  applied: 0,
  running: false,

  /* snapshot محلي: كل كلمة ليها rev (وقت آخر تعديل) */
  snapshot() {
    const words = (typeof S !== 'undefined' && S.words) ? S.words : {};
    const out = [];
    for (const id in words) {
      const w = words[id] || {};
      out.push({
        word_id: String(id),
        mastery_state: w.m ? String(w.m) : 'new',
        attempts: Number(w.a || 0),
        correct: Number(w.c || 0),
        rev: Number(w.r || w.rev || 0),
        last_reviewed_at: w.t ? new Date(Number(w.t)).toISOString() : null
      });
    }
    return out;
  },

  async push(session) {
    const token = session.access_token;
    const rows = this.snapshot();
    if (!rows.length) return { ok: true, pushed: 0 };
    const uid = (session.user && session.user.id) || null;
    if (!uid) return { ok: false, reason: 'no_user' };
    const body = rows.map((r) => Object.assign({ user_id: uid }, r));
    const r = await cloudRest('user_word_progress?on_conflict=user_id,word_id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(body)
    }, token);
    return { ok: r.ok, status: r.status, pushed: r.ok ? body.length : 0, error: r.ok ? null : r.body };
  },

  /* دمج: السيرفر أحدث → ياخد، المحلي أحدث → يفضل */
  merge(remoteRows) {
    if (typeof S === 'undefined' || !S.words) return 0;
    let applied = 0, conflict = 0;
    remoteRows.forEach((row) => {
      const id = row.word_id;
      const local = S.words[id];
      const rrev = Date.parse(row.updated_at || 0) || 0;
      if (!local) {
        S.words[id] = { m: row.mastery_state, a: row.attempts || 0, c: row.correct || 0, r: rrev };
        applied++;
        return;
      }
      const lrev = Number(local.r || 0);
      if (rrev > lrev) { S.words[id] = Object.assign({}, local, { m: row.mastery_state, a: row.attempts || 0, c: row.correct || 0, r: rrev }); applied++; }
      else if (rrev < lrev) { conflict++; }
    });
    this.applied += applied;
    this.conflict += conflict;
    if (applied && typeof save === 'function') { this._pullSaving = true; try { save(); } finally { this._pullSaving = false; } }
    return applied;
  },

  async pull(session) {
    const token = session.access_token;
    const r = await cloudRest('user_word_progress?select=word_id,mastery_state,attempts,correct,updated_at', { method: 'GET' }, token);
    if (!r.ok) return { ok: false, status: r.status, error: r.body };
    const rows = Array.isArray(r.body) ? r.body : [];
    const applied = this.merge(rows);
    this.lastSync = Date.now();
    return { ok: true, rows: rows.length, applied: applied };
  },

  async flush() {
    if (!cloudReady() || !CloudAuth.isIn()) return { ok: false, reason: 'signed_out' };
    const session = await CloudAuth.ensureFresh();
    if (!session) return { ok: false, reason: 'no_session' };
    let pushed = 0, failed = 0;
    for (const op of SyncQueue.due()) {
      if (op.kind === 'snapshot') {
        const r = await this.push(session);
        if (r.ok) { SyncQueue.markDone(op.id); pushed += r.pushed || 0; }
        else if (r.reason === 'network') { SyncQueue.markFailed(op.id); failed++; }
        else { SyncQueue.markFailed(op.id); failed++; }
      } else {
        SyncQueue.markDone(op.id);
      }
    }
    return { ok: true, pushed: pushed, failed: failed, queued: SyncQueue.size() };
  },

  async syncNow() {
    if (this.running) return { ok: false, reason: 'busy' };
    this.running = true;
    try {
      const flushed = await this.flush();
      const session = CloudAuth.session();
      const pulled = session ? await this.pull(session) : { ok: false };
      return { ok: true, flushed: flushed, pulled: pulled, lastSync: this.lastSync };
    } finally {
      this.running = false;
    }
  },

  /* بعد أي حفظ محلي: نعلّم snapshot في الطابور (لو مسجّل دخول) */
  markDirty() {
    if (this._pullSaving) return null;   /* تغييرات جاية من السيرفر مش محتاجة تترفع تاني */
    if (!cloudReady() || !CloudAuth.isIn()) return null;
    return SyncQueue.enqueue('snapshot', { at: Date.now() }, Date.now());
  }
};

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
    cloudAuth('user', { method: 'GET' }).then((r) => {
      if (r.ok && r.body) { const cur = this.session(); if (cur) { cur.user = r.body; this.saveSession(cur); } }
    });
    return { ok: true };
  } catch (e) { return { ok: false, error: String(e) }; }
};

/* بعد ما الطبقة دي تتحمّل (بعد app.js) — لو محتاج بوابة الحساب، اعرضها فورًا */
try { if (typeof needsGate === 'function' && needsGate()) { try { render(); } catch (e) {} } } catch (e) {}
