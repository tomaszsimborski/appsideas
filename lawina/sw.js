// Lista plików i wersja trafiają tu przy budowaniu (vite.config.ts).
const FILES = [["art/A_cut.webp","842c8a81b8"],["art/A_face.webp","04ed3d35f3"],["art/A_hide.webp","def959da6e"],["art/A_hit.webp","80544b27ad"],["art/A_push.webp","8bdb2ef192"],["art/A_ride.webp","4eb440e26a"],["art/A_stand.webp","35dec0de7f"],["art/B_cut.webp","dcde0826de"],["art/B_face.webp","e503023186"],["art/B_hide.webp","d0abc15455"],["art/B_hit.webp","6dd69c20a2"],["art/B_push.webp","031d5edb58"],["art/B_ride.webp","99fc2ac6a5"],["art/B_stand.webp","93513ab284"],["art/bg.webp","e4eb316026"],["art/bomb.webp","e53d25f9d2"],["art/pack1.webp","30cae724c7"],["art/pack2.webp","4be9bccea1"],["art/puff0.webp","9eb45b4fd9"],["art/puff1.webp","822ddcd121"],["art/puff2.webp","8212fbd2ce"],["art/rock2.webp","c21ac60bc9"],["art/title.webp","77a1b39217"],["art/tree1.webp","10b32c5969"],["art/tree2.webp","29682b6629"],["assets/fira-sans-condensed-latin-600-normal-CdJSnjCb.woff2","d88604c4fe"],["assets/fira-sans-condensed-latin-800-italic-BpZ6DqZw.woff2","a066028ba8"],["assets/fira-sans-condensed-latin-ext-600-normal-10nHsj_O.woff2","4edfdcc092"],["assets/fira-sans-condensed-latin-ext-800-italic-D53i1-1X.woff2","ab18e66c91"],["assets/index-BhcespVo.css","6757bd5647"],["assets/index-C1qC_w3w.js","882e2d5434"],["icon-180.png","efb89860a4"],["icon-192.png","69265ca4e5"],["icon-512.png","b521e5007d"],["index.html","3a3f1faf54"],["manifest.webmanifest","b29780439c"]]
const CACHE = 'lawina-011d1262e8'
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
    for (const key of await caches.keys()) if (key.startsWith('lawina-') && key !== CACHE) await caches.delete(key)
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
