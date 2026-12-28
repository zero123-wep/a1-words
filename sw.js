const CACHE = 'a1w-v5.387-26b476f7';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './fonts/cairo-arabic-400.woff2', './fonts/cairo-arabic-700.woff2', './fonts/cairo-latin-400.woff2', './fonts/manrope-latin-700.woff2'];
self.addEventListener('install', (e) => {
  /* النسخة الجديدة تاخد المكان على طول — مفيش انتظار لموافقة */
  /* b77: مفيش استبدال صامت هنا — المستخدم بيقرر وقت التحديث (شريط التحديث) */
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener('activate', (e) => {
  /* b77: نمسح كاشات تطبيقنا بس — مش كل كاشات الأصل المشترك */
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.indexOf('a1w-') === 0).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
    e.respondWith(fetch(req, { cache: 'no-store' }).then((r) => {
      /* b77: بنخزّن بس رد سليم HTML — صفحة ٥٠٤ ما تتخزنش للأبد */
      const ct = (r.headers.get('content-type') || '');
      if (r.ok && ct.indexOf('text/html') >= 0) { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./index.html', c)); }
      return r;
    })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then((cached) => {
    const net = fetch(req).then((r) => { if (r && r.status === 200) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; }).catch(() => cached);
    return cached || net;
  }));
});

/* المستخدم بيقرر وقت التحديث: مفيش استبدال صامت */
self.addEventListener('message', (e) => {
  if (e && e.data && e.data.type === 'SKIP_WAITING') { try { self.skipWaiting(); } catch (err) {} }
});
