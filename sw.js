// Keeps a full copy of the app for offline play. Online, it fetches fresh files first.
const CACHE = 'aadi-baazi-v1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/main.js', 'src/core/gfx.js', 'src/core/input.js', 'src/core/save.js', 'src/core/audio.js', 'src/core/list.js', 'src/games/index.js',
  'src/games/rustbloom/game.js', 'src/games/rustbloom/art.js', 'src/games/rustbloom/world.js', 'src/games/rustbloom/level.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('aadi-baazi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const saved = await caches.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    const slow = new Promise(done => setTimeout(() => done(saved), 2500));
    return Promise.race([fresh.then(r => (r.ok ? r : saved)).catch(() => saved), slow]);
  })());
});
