// Bei jeder Änderung an der App die Versionsnummer erhöhen, sonst sehen Geräte weiter die alte Fassung.
const CACHE = 'loefte-v1';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'fonts/archivo.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'charts', 'db', 'demo', 'exercises', 'figure', 'moves', 'onboarding', 'plan', 'progress', 'signal', 'training', 'ui', 'warmup'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => /^(eisenzeit|loefte)-/.test(n) && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'aktualisieren') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await c.match('./'))) || fetch(e.request)));
});
