// Lista plików i wersja trafiają tu przy budowaniu (vite.config.ts).
const FILES = [["assets/index-BD67f7gt.js","2ffc333b54"],["assets/index-CuzMt-uh.css","2abb562c42"],["assets/sofia-sans-extra-condensed-latin-600-normal-fbSr5iCi.woff2","84bf0c1e0b"],["assets/sofia-sans-extra-condensed-latin-900-italic-DZbmmbSp.woff2","056bdd3a77"],["assets/sofia-sans-extra-condensed-latin-900-normal-DiBGm9T8.woff2","d6747aeeaa"],["assets/sofia-sans-extra-condensed-latin-ext-600-normal-DGyrE6i2.woff2","c63750a0bf"],["assets/sofia-sans-extra-condensed-latin-ext-900-italic-48B747lt.woff2","acaa0eaebc"],["assets/sofia-sans-extra-condensed-latin-ext-900-normal-DYx2Y79C.woff2","ff8e39d5c1"],["index.html","c28b94f43d"],["manifest.webmanifest","d596c5bb46"],["pilka-180.png","aca8b926b5"],["pilka-192.png","29cfc39a4a"],["pilka-512.png","241d17f0fa"]]
const CACHE = 'mini-futbol-6fb4f50ddc'
let saved = 0

const tell = async () => {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ saved, all: FILES.length })
}

const slot = (name, hash) => `${name}?sha=${hash}`
const digest = async (res) => {
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.arrayBuffer()))
  return Array.from(sum, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 10)
}

async function save(cache, file) {
  for (let i = 0; ; i++) {
    try {
      // Niezmienione pliki bierze z poprzedniej wersji, więc aktualizacja pobiera tylko nowe.
      const [name, hash] = file
      const key = slot(name, hash)
      const old = await caches.match(key)
      // Niektóre hostingi przekierowują index.html na katalog, a przekierowania nie da się podać offline.
      const res = old ?? (await fetch(`${name === 'index.html' ? './' : name}?v=${hash}`, { cache: 'reload' }))
      if (!res.ok) throw new Error(`${name}: ${res.status}`)
      // Tuż po wgraniu serwer potrafi jeszcze oddać poprzedni plik. Bez tego sprawdzenia zostałby na zawsze.
      if (!old && (await digest(res.clone())) !== hash) throw new Error(`${name}: stara wersja`)
      await cache.put(key, res)
      break
    } catch (e) {
      if (i === 4) throw e
      await new Promise((r) => setTimeout(r, 800 * 2 ** i))
    }
  }
  saved++
  await tell()
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const queue = [...FILES]
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) await save(cache, queue.shift())
    }))
    await self.skipWaiting()
  })())
})

// Nowa wersja przejmuje stronę od razu, a ekran tytułowy sam się wtedy odświeża (offline.ts).
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('mini-futbol-') && key !== CACHE) await caches.delete(key)
    await self.clients.claim()
  })())
})

const HASH = new Map(FILES)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const url = new URL(e.request.url)
  const base = new URL('./', self.location.href)
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return
  const name = decodeURIComponent(url.pathname.slice(base.pathname.length)) || 'index.html'
  if (!HASH.has(name)) return
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    return (await cache.match(slot(name, HASH.get(name)))) ?? fetch(e.request)
  })())
})
