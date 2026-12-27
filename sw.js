// Keeps a full copy of the app for offline play. Online, it fetches fresh files first.
const CACHE = 'aadi-baazi-v2';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/main.js', 'src/core/gfx.js', 'src/core/input.js', 'src/core/save.js', 'src/core/audio.js', 'src/core/list.js', 'src/core/guest.js', 'src/games/index.js', 'src/games/borrowed.js',
  'src/games/rustbloom/game.js', 'src/games/rustbloom/art.js', 'src/games/rustbloom/world.js', 'src/games/rustbloom/level.js',
  'games/guest.js', 'games/neon-breaker/index.html', 'games/neon-breaker/src/audio.js', 'games/neon-breaker/src/config.js',
  'games/neon-breaker/src/entities.js', 'games/neon-breaker/src/game.js', 'games/neon-breaker/src/input.js', 'games/neon-breaker/src/levels.js',
  'games/neon-breaker/src/main.js', 'games/neon-breaker/src/particles.js', 'games/neon-breaker/src/storage.js', 'games/neon-breaker/src/utils.js',
  'games/neon-breaker/styles/cartridge.css', 'games/neon-breaker/styles/main.css', 'games/onoff/index.html', 'games/onoff/index.js', 'games/onoff/src/bar.js',
  'games/onoff/src/body.js', 'games/onoff/src/controls.js', 'games/onoff/src/counter.js', 'games/onoff/src/create.js',
  'games/onoff/src/dimensions.js', 'games/onoff/src/editor.js', 'games/onoff/src/goal.js', 'games/onoff/src/guy.js',
  'games/onoff/src/keys.js', 'games/onoff/src/levels.js', 'games/onoff/src/sleep.js', 'games/onoff/src/sound.js',
  'games/onoff/src/spikes.js', 'games/onoff/src/tinymusic.js', 'games/onoff/src/title.js', 'games/onoff/styles.css',
  'games/onoff/taps.js', 'games/retro-racer/css/style.css', 'games/retro-racer/index.html', 'games/retro-racer/src/audio.js',
  'games/retro-racer/src/config.js', 'games/retro-racer/src/font.js', 'games/retro-racer/src/game.js', 'games/retro-racer/src/input.js',
  'games/retro-racer/src/main.js', 'games/retro-racer/src/renderer.js', 'games/retro-racer/src/sprites.js', 'games/retro-racer/src/track.js',
  'games/retro-racer/src/utils.js', 'games/unirush/index.html', 'games/retro-racer/cover.png', 'games/neon-breaker/cover.png',
  'games/unirush/cover.png', 'games/onoff/cover.png'];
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
