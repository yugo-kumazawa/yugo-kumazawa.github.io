/* 回線が切れた・遅いときに、前に開いたページをそのまま出す。つながっているときは必ず最新を取りにいく */
const BOX = 'sanmen-pages';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil((async () => {       // 初めて開いたその時から、両方のページを控えておく
  const box = await caches.open(BOX); await Promise.all(['mac/', 'ipad/'].map(async p => { const u = new URL(p, self.registration.scope).href, r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await box.put(u, r); }).map(x => x.catch(() => {})));
})()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || q.mode !== 'navigate' || u.origin !== location.origin || !/\/(mac|ipad)\/(index\.html)?$/.test(u.pathname)) return;
  const key = u.origin + u.pathname.replace(/index\.html$/, '');
  e.respondWith((async () => {
    const box = await caches.open(BOX), old = await box.match(key);
    const fresh = fetch(q.url, { cache: 'no-cache' }).then(r => { if (!r.ok) throw r.status; const c = r.clone(); box.put(key, c).catch(() => {}); return r; });
    if (!old) return fresh;
    return Promise.race([fresh.catch(() => old), new Promise(r => setTimeout(() => r(old), 4000))]);
  })());
});
