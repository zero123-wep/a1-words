const CACHE = 'a1w-v5.584-f278f958';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './topicq.json', './talklib.json', './fonts/cairo-arabic-400.woff2', './fonts/cairo-arabic-700.woff2', './fonts/cairo-latin-400.woff2', './fonts/manrope-latin-700.woff2'];
self.addEventListener('install', (e) => {
  /* b161: النسخة الجديدة تاخد المكان فورًا — مفيش SW مستني التاب يتقفل */
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  /* b161: امسح كل كاش قديم وادّي الـSW الجديد السيطرة على التابات المفتوحة */
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.indexOf('a1w-') === 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  /* سكربت الـSW نفسه عمره ما يتخزن: قراءة رقم النسخة لازم تيجي من الشبكة */
  if (url.pathname.endsWith('/sw.js')) return;
  const nav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (nav) {
    /* b105: شبكة بمهلة ٢.٥ ث — على نت بطيء بنروح للكاش بدل شاشة بيضا */
    const netNav = fetch(req, { cache: 'no-store' }).then((r) => {
      const ct = (r.headers.get('content-type') || '');
      if (r.ok && ct.indexOf('text/html') >= 0) { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./index.html', c)); }
      return r;
    });
    const timed = new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('nav_timeout')), 2500); netNav.then((r) => { clearTimeout(t); res(r); }, (e) => { clearTimeout(t); rej(e); }); });
    e.respondWith(timed.catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
    return;
  }
  /* b105: stale-while-revalidate — الكاش فورًا، والتحديث في الخلفية مربوط بـwaitUntil
     (قبل كده الـput كان بيتقطع لما الـSW يقفل فالأصول عمرها ما بتتحدّث) */
  const update = fetch(req).then((r) => {
    if (r && r.status === 200) { const c = r.clone(); return caches.open(CACHE).then((x) => x.put(req, c)); }
    return null;
  }).catch(() => null);
  try { e.waitUntil(update); } catch (err) {}
  e.respondWith(caches.match(req).then((cached) => cached || update.then(() => caches.match(req)).then((r2) => r2 || fetch(req))));
});

/* المستخدم بيقرر وقت التحديث: مفيش استبدال صامت */
self.addEventListener('message', (e) => {
  if (e && e.data && e.data.type === 'SKIP_WAITING') { try { self.skipWaiting(); } catch (err) {} }
});
