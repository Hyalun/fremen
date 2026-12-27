// Offline support. VERSION changes whenever the app changes, which replaces the old cache.
const VERSION = 'd1f3914d31a3';
const CACHE = `fremen-${VERSION}`;
const FONTS = 'fremen-fonts';
const FILES = ["./","index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","splash-1170x2532.png"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fremen-') && k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    // fonts are kept after the first online visit; without them the system font is used
    e.respondWith(caches.open(FONTS).then(async (c) => (await c.match(request)) || fetch(request).then((r) => { if (r.ok || r.type === 'opaque') c.put(request, r.clone()); return r; })));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) =>
    (await c.match(request, { ignoreSearch: true })) || (request.mode === 'navigate' && (await c.match('index.html'))) || fetch(request)));
});
