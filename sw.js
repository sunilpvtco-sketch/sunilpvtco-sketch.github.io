/* Game Store service worker: the store opens offline, and games you have played keep working offline.
   Pages: network first (always the newest store), falling back to the cache.
   Other files: cache first, refreshed in the background. Never cached: /api/, uploads, APKs and big media. */
const VERSION = 'gs-v2', SHELL = ['./', 'index.html', 'app.css', 'app.js', 'catalog.js', 'catalog-library.js', 'manifest.webmanifest', 'icons/icon-192.png', 'games/_kit/kit.js', 'games/_kit/compat.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const skip = u => u.origin !== location.origin || /\/api\/|\/u\/|\.(apk|zip|mp4|webm|mp3|ogg|wav)$/i.test(u.pathname);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range') || skip(u)) return;
  if (r.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(u.pathname)) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(x => x.put(r, c)) } return res }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => {
    const net = fetch(r).then(res => { if (res.ok && res.type === 'basic') { const c = res.clone(); caches.open(VERSION).then(x => x.put(r, c)) } return res });
    return m ? (net.catch(() => {}), m) : net;
  }));
});
