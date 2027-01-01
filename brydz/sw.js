// Cała gra trafia do pamięci urządzenia przy pierwszym otwarciu. Każde wydanie ma
// własną pamięć, więc po aktualizacji nic starego nie zostaje. Budowane przez build.py.
const VERSION = '2027-01-01 16:33 (102e12)', FILES = ["./", "version.js", "style.css", "rules.js", "dds.js", "bidding.js", "play.js", "talk.js", "art.js", "lessons.js", "tutor.js", "install.js", "app.js", "worker.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/alegreya-latin-700-normal.woff2", "fonts/alegreya-latin-ext-700-normal.woff2", "fonts/alegreya-sans-latin-500-normal.woff2", "fonts/alegreya-sans-latin-800-normal.woff2", "fonts/alegreya-sans-latin-ext-500-normal.woff2", "fonts/alegreya-sans-latin-ext-800-normal.woff2", "fonts/caveat-latin-600-normal.woff2", "fonts/caveat-latin-ext-600-normal.woff2"];
const NAME = 'brydz-' + VERSION;
self.addEventListener('install', e => e.waitUntil(
  caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('brydz-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
