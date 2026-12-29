const CACHE = 'a1w-v5.613-e1afd816';
/* b336: './index.html' اتشال من SHELL — كان بيتنزّل مرة مع SHELL ومرة مع التنقّل */
const SHELL = ['./', './manifest.webmanifest', './icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './topicq.json', './talklib.json', './fonts/cairo-arabic-400.woff2', './fonts/cairo-arabic-700.woff2', './fonts/cairo-latin-400.woff2', './fonts/manrope-latin-700.woff2'];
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
    /* b336: التنقّل بقى cache-first — الكاش يخدم فورًا (صفر بايت)، وطلب شبكة في الخلفية
       بيقارن الملف المخزّن بالجديد. لو اتغيّر، بيبعت رسالة للصفحة تعرض شريط «نسخة جديدة».
       مفيش reload تلقائي: المستخدم هو اللي يقرر (b161). */
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const cached = await c.match('./index.html');
      const net = fetch(req, { cache: 'no-store' }).then((r) => {
        const ct = (r.headers.get('content-type') || '');
        if (r.ok && ct.indexOf('text/html') >= 0) return r.clone().text().then((txt) => ({ ok: true, txt: txt, r: r }));
        return { ok: false };
      }).catch(() => ({ ok: false }));
      if (!cached) {
        const n = await net;
        if (n && n.ok) { try { await c.put('./index.html', new Response(n.txt, { headers: { 'content-type': 'text/html; charset=utf-8' } })); } catch (err) {} return n.r; }
        return new Response('', { status: 504 });
      }
      /* في الخلفية: لو النسخة الجديدة مختلفة، خزّنها وبلّغ الصفحة (مش بتحلّ محل اللي معروض) */
      const oldTxt = await cached.clone().text();
      net.then(async (n) => {
        if (!n || !n.ok || n.txt === oldTxt) return;
        try { await c.put('./index.html', new Response(n.txt, { headers: { 'content-type': 'text/html; charset=utf-8' } })); } catch (err) {}
        const m = /APP_VER\s*=\s*'([^']+)'/.exec(n.txt);
        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach((cl) => { try { cl.postMessage({ type: 'NEW_VERSION', ver: m ? m[1] : '' }); } catch (err) {} });
      }).catch(() => {});
      return cached;
    })());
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
