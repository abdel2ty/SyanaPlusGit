// The whole site is cached for offline use. The queue (a Supabase rpc POST) is never cached.
const C = 'siana-v3';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(async c => {
  const list = await fetch('/precache.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ['/', '/offline.html']);
  await Promise.allSettled(list.map(u => c.add(u)));
})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
const save = (req, res) => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(C).then(c => c.put(req, copy)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const same = u.origin === location.origin;
  if (r.mode === 'navigate') return e.respondWith(fetch(r).then(x => save(r, x)).catch(async () => (await caches.match(r, { ignoreSearch: true })) || caches.match('/offline.html')));
  // public shop data and gallery photos: fresh when online, last copy when not
  if (/\/rest\/v1\/(shop_settings|gallery|before_after|works)|\/storage\/v1\/object\/public\//.test(u.pathname)) return e.respondWith(fetch(r).then(x => save(r, x)).catch(() => caches.match(r)));
  if (!(same && /^\/(_next\/static|sfx|reel)\/|\.(png|jpg|webp|mp3|woff2)$/.test(u.pathname)) && !/fonts\.(googleapis|gstatic)\.com/.test(u.host)) return;
  e.respondWith(caches.match(r.url, { ignoreVary: true }).then(async hit => {
    const range = r.headers.get('range');
    if (!hit) return fetch(r).then(x => x.status === 206 ? x : save(r, x));
    if (!range) return hit;
    const b = await hit.blob(), [, s, end] = /bytes=(\d+)-(\d*)/.exec(range) || [0, 0, ''], to = end ? +end : b.size - 1;
    return new Response(b.slice(+s, to + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${s}-${to}/${b.size}` } });
  }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w[0] ? w[0].focus().then(c => c.navigate(e.notification.data || '/admin')) : clients.openWindow(e.notification.data || '/admin'))); });
self.addEventListener('push', e => { const m = e.data ? e.data.json() : {}; e.waitUntil(self.registration.showNotification(m.title || 'صيانة بلس', { body: m.body, tag: m.tag, data: m.data, icon: '/icon-192.png', badge: '/icon-192.png', dir: 'rtl', lang: 'ar', vibrate: [140, 70, 140] })); });
