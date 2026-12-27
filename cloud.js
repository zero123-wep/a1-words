/* ================= طبقة السحابة — هيكل بس، مقفول افتراضيًا ================= */
/* مفيش أي مفتاح هنا. القيم بتتحدد وقت الإعداد (CLOUD.url / CLOUD.anonKey) وبس،
   والمفتاح المسموح في الواجهة هو anon/publishable بس — أي مفتاح إداري سري ممنوع تمامًا. */

const CLOUD = {
  enabled: false,       // ما يتفتحش غير لما يبقى فيه مشروع Supabase ومفاتيح
  url: '',              // https://<project>.supabase.co
  anonKey: ''           // publishable/anon — ممنوع أي secret
};

function cloudReady() {
  return !!(CLOUD.enabled && CLOUD.url && CLOUD.anonKey);
}

/* ---------- عميل رفيع: REST مباشر بدون أي SDK خارجي ---------- */
function cloudHeaders() {
  return {
    'apikey': CLOUD.anonKey,
    'Authorization': 'Bearer ' + CLOUD.anonKey,
    'Content-Type': 'application/json'
  };
}
async function cloudRest(path, opts) {
  if (!cloudReady()) return { ok: false, reason: 'cloud_off' };
  try {
    const r = await fetch(CLOUD.url + '/rest/v1/' + path, Object.assign({ headers: cloudHeaders() }, opts || {}));
    const text = await r.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }
    return { ok: r.ok, status: r.status, body: body };
  } catch (e) {
    return { ok: false, reason: 'network', error: String(e && e.message || e) };
  }
}

/* ---------- المصادقة ---------- */
const CloudAuth = {
  async signUp(email, password) {
    if (!cloudReady()) return { ok: false, reason: 'cloud_off' };
    return cloudRest('auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
  },
  async signIn(email, password) {
    if (!cloudReady()) return { ok: false, reason: 'cloud_off' };
    return cloudRest('auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
  },
  async signOut() {
    if (!cloudReady()) return { ok: false, reason: 'cloud_off' };
    try { localStorage.removeItem('a1_session'); } catch (e) {}
    return { ok: true };
  },
  session() {
    try { return JSON.parse(localStorage.getItem('a1_session') || 'null'); } catch (e) { return null; }
  },
  saveSession(s) {
    try { s ? localStorage.setItem('a1_session', JSON.stringify(s)) : localStorage.removeItem('a1_session'); } catch (e) {}
  }
};

/* ---------- طابور المزامنة: عمليات فريدة، بدون تكرار ---------- */
const SyncQueue = {
  key: 'a1_sync_queue',
  read() {
    try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch (e) { return []; }
  },
  write(list) {
    try { localStorage.setItem(this.key, JSON.stringify(list)); return true; } catch (e) { return false; }
  },
  uid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  },
  enqueue(kind, payload) {
    const list = this.read();
    const op = { id: this.uid(), kind: kind, payload: payload || null, at: new Date().toISOString(), tries: 0 };
    list.push(op);
    this.write(list);
    return op;
  },
  size() { return this.read().length; },
  /* الإرسال الحقيقي بيتفتح مع المرحلة الرابعة. دلوقتي بيرجّع العدد وما بيلمسش حاجة. */
  async flush() {
    if (!cloudReady()) return { ok: false, reason: 'cloud_off', pending: this.size() };
    return { ok: false, reason: 'not_implemented', pending: this.size() };
  }
};

/* ---------- حالة السحابة على الشاشة (مخفية وهي مقفولة) ---------- */
function cloudStatusLine() {
  if (!cloudReady()) return '';
  const q = SyncQueue.size();
  return q ? 'فيه ' + q + ' عملية مستنية المزامنة' : 'كل حاجة متزامنة';
}
