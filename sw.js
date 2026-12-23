// Orbit service worker: the app opens offline; data itself lives in IndexedDB and syncs when online.
// Network first for app files, so updates arrive as soon as there is a connection.
const CACHE = 'orbit-v3';
const SHELL = ['./', 'index.html', 'app.css', 'manifest.json', 'icon-192.png', 'js/app.js', 'js/core.js', 'js/cloud.js', 'js/config.js', 'js/family.js', 'js/life.js', 'js/school.js', 'js/style.js', 'js/worlds.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // never cache Supabase, AI or fonts traffic
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
