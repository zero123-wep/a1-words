const CACHE = 'a1w-v5.665-afecbf4a';
const ASSETS = 'afecbf4a';
const SHELL = ['./', './data.js?v=' + ASSETS, './app.bundle.js?v=' + ASSETS, './manifest.webmanifest', './topicq.json', './talklib.json', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './fonts/cairo-arabic-400.woff2', './fonts/cairo-arabic-700.woff2', './fonts/cairo-latin-400.woff2', './fonts/manrope-latin-700.woff2'];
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
  /* b347: كاش أولًا لكل حاجة — صفر بايت من الشبكة في الفتح التاني والتالت.
     مفيش no-store خالص. التحديث بيوصل من فحص sw.js (رقم النسخة في CACHE)
     اللي التطبيق بيعمله بنفسه، مش من إعادة تنزيل الصفحة. */
  const nav = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    /* b366: الصفحة كانت كاش-أولًا للأبد — المستخدم يقعد على نسخة قديمة من غير ما يعرف.
       التنقّل بقى شبكة-أولًا والكاش بديل لما الشبكة تفشل. */
    if (nav) {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.status === 200) { const c = res.clone(); try { e.waitUntil(cache.put('./', c)); } catch (err) {} }
        return res;
      } catch (err) {
        const hit = await cache.match('./');
        if (hit) return hit;
        throw err;
      }
    }
    const hit = await cache.match(req);
    if (hit) {
      /* تحديث هادي في الخلفية للأصول (مش للصفحة) — الفتحة الجاية تلاقيه محدّث */
      if (!nav) { try { e.waitUntil(fetch(req).then((r) => { if (r && r.status === 200) return cache.put(req, r.clone()); }).catch(() => {})); } catch (err) {} }
      return hit;
    }
    const res = await fetch(req, { cache: 'no-store' });
    if (res && res.status === 200) { const c = res.clone(); try { e.waitUntil(cache.put(nav ? './' : req, c)); } catch (err) {} }
    return res;
  })().catch(() => caches.match(nav ? './' : req)));
});

/* المستخدم بيقرر وقت التحديث: مفيش استبدال صامت */
self.addEventListener('message', (e) => {
  if (e && e.data && e.data.type === 'SKIP_WAITING') { try { self.skipWaiting(); } catch (err) {} }
});

/* b375: إشعارات الويب — push + فتح التطبيق على الرابط اللي في الإشعار */
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (_) { d = { title: 'A1 Words', body: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(d.title || 'A1 Words', {
    body: d.body || '', icon: './icons/icon-192.png', badge: './icons/icon-192.png',
    dir: 'rtl', lang: 'ar', tag: d.tag || 'a1w', data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((list) => {
      for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
      return self.clients.openWindow(url);
    }));
});
