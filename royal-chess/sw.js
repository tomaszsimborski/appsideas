// Lista plików i wersja trafiają tu przy budowaniu (vite.config.ts).
const FILES = [["assets/eb-garamond-latin-500-normal-BYIfJ4D1.woff2","8a2d6da6f5"],["assets/eb-garamond-latin-600-normal-D4psLthr.woff2","3d6fd34deb"],["assets/eb-garamond-latin-ext-500-normal-DqfAIRRd.woff2","039dd7eca6"],["assets/eb-garamond-latin-ext-600-normal-C_xjrJje.woff2","65c54db6e8"],["assets/index-BI-UYo0D.js","e452aaf9c6"],["assets/index-BSQtk03t.css","f2d8678dee"],["assets/instrument-sans-latin-400-normal-fF1nkbBN.woff2","0e67768915"],["assets/instrument-sans-latin-600-normal-CAH52eNe.woff2","b8b3a7f607"],["assets/instrument-sans-latin-ext-400-normal-7zwmq-gk.woff2","feda7fe549"],["assets/instrument-sans-latin-ext-600-normal-BlNB8Z1T.woff2","4da08eef8a"],["board/ornament.glb","99ac33c5a3"],["board/room_l.webp","2e743eca2f"],["board/room_p.webp","6adda279bf"],["board/table.webp","91d5b4d619"],["board/top.webp","86608d6d45"],["board/top_n.webp","60a4f6887c"],["engine/stockfish-19-lite-single.js","2ecba87750"],["engine/stockfish-19-lite-single.wasm","ee4f115bdb"],["faces/dama.webp","e76bb67489"],["faces/filozof.webp","dc625fb8a5"],["faces/krol.webp","b114934927"],["faces/malarz.webp","7243472772"],["faces/matrona.webp","fcab654319"],["faces/mistrz.webp","3e89b60c6c"],["faces/muza.webp","bc301e396d"],["faces/poeta.webp","52ac8824dc"],["faces/rycerz.webp","a753faa452"],["faces/wodz.webp","b5790bfd0e"],["icon-180.png","eaaf8f9533"],["icon-192.png","2609598a1a"],["icon-512.png","cd711149a5"],["index.html","383b76ae07"],["manifest.webmanifest","1f7dbbfc44"],["pieces/bishop.glb","3980719d2e"],["pieces/bishop_dark.webp","51b949d750"],["pieces/bishop_light.webp","2b289e6452"],["pieces/bishop_n.webp","57fbb9d49e"],["pieces/bishop_xl.glb","46a4682802"],["pieces/bishop_xl_dark.webp","09e63885b8"],["pieces/bishop_xl_light.webp","7560661c15"],["pieces/bishop_xl_n.webp","7ebed938b7"],["pieces/horse.glb","d0477b648f"],["pieces/horse_dark.webp","fedbdcd636"],["pieces/horse_light.webp","7f3901a726"],["pieces/horse_n.webp","ec6bc2ff64"],["pieces/horse_xl.glb","f88c9434a5"],["pieces/horse_xl_dark.webp","7793bd42d6"],["pieces/horse_xl_light.webp","4e137ad8b7"],["pieces/horse_xl_n.webp","6508e93b50"],["pieces/king.glb","9bd0fdd24f"],["pieces/king_dark.webp","48f838219c"],["pieces/king_light.webp","fa82d8ea0d"],["pieces/king_n.webp","8f6d11f9bc"],["pieces/king_xl.glb","46fa294699"],["pieces/king_xl_dark.webp","79142f26af"],["pieces/king_xl_light.webp","e9093ec9a7"],["pieces/king_xl_n.webp","50606b466b"],["pieces/pawn.glb","59b60f57e2"],["pieces/pawn_dark.webp","8eecc4c587"],["pieces/pawn_light.webp","c4863549d5"],["pieces/pawn_n.webp","0a8daaf214"],["pieces/pawn_xl.glb","78387d46e6"],["pieces/pawn_xl_dark.webp","320a276837"],["pieces/pawn_xl_light.webp","ad40c05222"],["pieces/pawn_xl_n.webp","2981ae0e42"],["pieces/queen.glb","21f0b8c96f"],["pieces/queen_dark.webp","57cf00a227"],["pieces/queen_light.webp","b2858f78aa"],["pieces/queen_n.webp","899f2a982d"],["pieces/queen_xl.glb","6084a26170"],["pieces/queen_xl_dark.webp","1d8ba386dc"],["pieces/queen_xl_light.webp","c2707ad99a"],["pieces/queen_xl_n.webp","c0c39de558"],["pieces/rook.glb","eca1ef174b"],["pieces/rook_dark.webp","17e57a50eb"],["pieces/rook_light.webp","d91e6f489d"],["pieces/rook_n.webp","89139c809e"],["pieces/rook_xl.glb","ebf760b64e"],["pieces/rook_xl_dark.webp","996f81f55d"],["pieces/rook_xl_light.webp","4d48fa441e"],["pieces/rook_xl_n.webp","78b9b4e4cc"]]
const CACHE = 'royal-chess-86da940999'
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
    for (const key of await caches.keys()) if (key.startsWith('royal-chess-') && key !== CACHE) await caches.delete(key)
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
