// Cała apka z mapą trafia do pamięci telefonu przy pierwszym otwarciu. Budowane przez build.py.
const NAME = 'narty-4f4c3c510b', FILES = ["./", "app.js", "analiza.js", "styl.css", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "data/dem/10-530-365.png", "data/dem/10-530-366.png", "data/dem/10-531-365.png", "data/dem/10-531-366.png", "data/dem/11-1061-731.png", "data/dem/11-1061-732.png", "data/dem/11-1061-733.png", "data/dem/11-1062-731.png", "data/dem/11-1062-732.png", "data/dem/11-1062-733.png", "data/dem/11-1063-731.png", "data/dem/11-1063-732.png", "data/dem/11-1063-733.png", "data/dem/12-2123-1463.png", "data/dem/12-2123-1464.png", "data/dem/12-2123-1465.png", "data/dem/12-2123-1466.png", "data/dem/12-2124-1463.png", "data/dem/12-2124-1464.png", "data/dem/12-2124-1465.png", "data/dem/12-2124-1466.png", "data/dem/12-2125-1463.png", "data/dem/12-2125-1464.png", "data/dem/12-2125-1465.png", "data/dem/12-2125-1466.png", "data/dem/12-2126-1463.png", "data/dem/12-2126-1464.png", "data/dem/12-2126-1465.png", "data/dem/12-2126-1466.png", "data/dem/9-265-182.png", "data/dem/9-265-183.png", "data/pokaz.json", "data/siec.json", "data/wysokosci.json", "fonts/barlow-latin-500.woff2", "fonts/barlow-latin-700.woff2", "fonts/barlow-latin-ext-500.woff2", "fonts/barlow-latin-ext-700.woff2", "vendor/maplibre-gl-worker.mjs", "vendor/maplibre-gl.css", "vendor/maplibre-gl.mjs"];
self.addEventListener('install', e => e.waitUntil(
  caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('narty-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
