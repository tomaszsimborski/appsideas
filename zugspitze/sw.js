// Lista plików i wersja trafiają tu przy budowaniu (vite.config.ts).
const FILES = [["assets/anchors.json","e96c41981e"],["assets/bellota-text-latin-700-normal-B473EFxn.woff2","c689953889"],["assets/bellota-text-latin-ext-700-normal-BXXOWo1e.woff2","e182d2cdbf"],["assets/crowd.webp","54422b6b8f"],["assets/faces.webp","808914ecc1"],["assets/film-a.webp","d1f735113b"],["assets/film-a2.webp","13441bba84"],["assets/film-b.webp","69e4deb88c"],["assets/film-b2.webp","23441d18d7"],["assets/film-bus.webp","939c95c585"],["assets/film-gear.webp","e9560abf9a"],["assets/film-gondola.webp","864b6e21bd"],["assets/film-home-1.webp","99b30a460a"],["assets/film-home-2.webp","89eba916ae"],["assets/film-home-3.webp","dc0705e0b6"],["assets/film-kit.webp","df4e14e741"],["assets/film-sleep.webp","c7f8df2610"],["assets/film-train-car.webp","3140718ee6"],["assets/film-train-far.webp","d58669a2a0"],["assets/film-train-near.webp","d4079c1a9b"],["assets/gipfel.webp","5fe6952a72"],["assets/hiker-a.webp","618cd045cb"],["assets/hiker-a2.webp","1ab5545d17"],["assets/hiker-b.webp","89103c4084"],["assets/hiker-b2.webp","b3565d00a5"],["assets/index-BUcfAaeR.css","5af4568a1e"],["assets/index-CjU8o8HV.js","0fe08ca304"],["assets/props.json","0fafc90d95"],["assets/props.webp","31a8ce323f"],["assets/waiter.webp","a8432f1621"],["assets/z_camp.json","0a4365ea7d"],["assets/z_camp_0_0.webp","308a2b35ee"],["assets/z_camp_0_1.webp","849153ba51"],["assets/z_camp_1_0.webp","72855b95b5"],["assets/z_camp_1_1.webp","201042cc7d"],["assets/z_camp_2_0.webp","e1a0ccd515"],["assets/z_camp_2_1.webp","dac9648682"],["assets/z_dawn.json","b98cd37a28"],["assets/z_dawn_0_0.webp","f30d3b3a08"],["assets/z_dawn_0_1.webp","147e86bc92"],["assets/z_dawn_0_2.webp","0c749cc4a5"],["assets/z_dawn_0_3.webp","3c06a855c3"],["assets/z_dawn_1_0.webp","1f9e8bed80"],["assets/z_dawn_1_1.webp","cfbabc1e6d"],["assets/z_dawn_1_2.webp","ee4676c281"],["assets/z_dawn_1_3.webp","adf4eb2ea9"],["assets/z_forest.json","0a8b6ff19a"],["assets/z_forest_0_0.webp","2e4d12e19c"],["assets/z_forest_0_1.webp","f852e55885"],["assets/z_forest_0_2.webp","d0cfd03975"],["assets/z_forest_0_3.webp","120bb70d26"],["assets/z_forest_0_4.webp","86aac17055"],["assets/z_forest_0_5.webp","16604e2134"],["assets/z_forest_0_6.webp","4d8cc44725"],["assets/z_forest_1_0.webp","5d7382e544"],["assets/z_forest_1_1.webp","de600236f1"],["assets/z_forest_1_2.webp","8396b16956"],["assets/z_forest_1_3.webp","6d1c30c89d"],["assets/z_forest_1_4.webp","2736b20980"],["assets/z_forest_1_5.webp","e1aa7b652a"],["assets/z_forest_1_6.webp","e0e99be39a"],["assets/z_gap.json","b98cd37a28"],["assets/z_gap_0_0.webp","a815edd371"],["assets/z_gap_0_1.webp","92220df1ce"],["assets/z_gap_0_2.webp","f795770c34"],["assets/z_gap_0_3.webp","8f04a879fd"],["assets/z_gap_1_0.webp","3baef0d0f5"],["assets/z_gap_1_1.webp","866f2b93ab"],["assets/z_gap_1_2.webp","2853166af3"],["assets/z_gap_1_3.webp","01ca992e24"],["assets/z_glacier.json","06a4bce617"],["assets/z_glacier_0_0.webp","525fdec141"],["assets/z_glacier_0_1.webp","1d52976c50"],["assets/z_glacier_0_2.webp","57bf5b5b4d"],["assets/z_glacier_0_3.webp","ee814a18c3"],["assets/z_glacier_0_4.webp","9166a979fb"],["assets/z_glacier_1_0.webp","b96f18b0ff"],["assets/z_glacier_1_1.webp","dcb7311eab"],["assets/z_glacier_1_2.webp","1a8248d588"],["assets/z_glacier_1_3.webp","eb1143f7f7"],["assets/z_glacier_1_4.webp","f09623cf11"],["assets/z_gorge.json","59f2684742"],["assets/z_gorge_0_0.webp","6bccfc71d7"],["assets/z_gorge_0_1.webp","1de5654aa7"],["assets/z_gorge_0_2.webp","91146acdfe"],["assets/z_gorge_0_3.webp","8597ed2290"],["assets/z_gorge_0_4.webp","5fd8e99eea"],["assets/z_gorge_0_5.webp","e848905fc7"],["assets/z_gorge_1_0.webp","a1ab03769e"],["assets/z_gorge_1_1.webp","e5ba106a88"],["assets/z_gorge_1_2.webp","1e94e63809"],["assets/z_gorge_1_3.webp","468b5fa652"],["assets/z_gorge_1_4.webp","8248dd7cee"],["assets/z_gorge_1_5.webp","d55d7e7f65"],["assets/z_hut.json","bac422f176"],["assets/z_hut_0_0.webp","efe0e501cd"],["assets/z_hut_0_1.webp","6e2ab05fef"],["assets/z_hut_0_2.webp","14fc60fcd4"],["assets/z_hut_1_0.webp","ea6b2fff6a"],["assets/z_hut_1_1.webp","54f95cf3c2"],["assets/z_hut_1_2.webp","d353e87d99"],["assets/z_hut_2_0.webp","f0ecaa93a1"],["assets/z_hut_2_1.webp","7f94f136bd"],["assets/z_hut_2_2.webp","1ce3821371"],["assets/z_ladder.json","b98cd37a28"],["assets/z_ladder_0_0.webp","2a97f3f6dc"],["assets/z_ladder_0_1.webp","6023e5098f"],["assets/z_ladder_0_2.webp","6c5f85ef1b"],["assets/z_ladder_0_3.webp","639a56da43"],["assets/z_ladder_1_0.webp","865ccbc460"],["assets/z_ladder_1_1.webp","7bf50c53a3"],["assets/z_ladder_1_2.webp","405fbefe99"],["assets/z_ladder_1_3.webp","f6628b2c39"],["assets/z_pins.json","f9dffbbf26"],["assets/z_pins_0_0.webp","43622f9a9f"],["assets/z_pins_0_1.webp","17474ea44a"],["assets/z_pins_1_0.webp","bd56cbdbfa"],["assets/z_pins_1_1.webp","6d57cc9643"],["assets/z_pins_2_0.webp","783bb68c05"],["assets/z_pins_2_1.webp","f63f101abb"],["assets/z_pins_3_0.webp","a872bbd294"],["assets/z_pins_3_1.webp","427e15891e"],["assets/z_pins_4_0.webp","636e1a9357"],["assets/z_pins_4_1.webp","57bc1ced72"],["assets/z_ridge.json","06a4bce617"],["assets/z_ridge_0_0.webp","c749838655"],["assets/z_ridge_0_1.webp","cae75af4e5"],["assets/z_ridge_0_2.webp","7bedcfe785"],["assets/z_ridge_0_3.webp","0a04b9322a"],["assets/z_ridge_0_4.webp","00d228000b"],["assets/z_ridge_1_0.webp","a0280fea4f"],["assets/z_ridge_1_1.webp","9cd37aa8ed"],["assets/z_ridge_1_2.webp","55cc26e199"],["assets/z_ridge_1_3.webp","4c14be1a51"],["assets/z_ridge_1_4.webp","e3d4c4b8b8"],["assets/z_run.json","06a4bce617"],["assets/z_run_0_0.webp","5fd2d0fce9"],["assets/z_run_0_1.webp","974cc0e919"],["assets/z_run_0_2.webp","b964366933"],["assets/z_run_0_3.webp","4458355d05"],["assets/z_run_0_4.webp","a0cb028c8d"],["assets/z_run_1_0.webp","5c87a0e0cd"],["assets/z_run_1_1.webp","0d2dbb6c2a"],["assets/z_run_1_2.webp","73b351ba1f"],["assets/z_run_1_3.webp","68f5e28a8a"],["assets/z_run_1_4.webp","c308962894"],["assets/z_town.json","bac422f176"],["assets/z_town_0_0.webp","44a89046ab"],["assets/z_town_0_1.webp","dbb7ff112c"],["assets/z_town_0_2.webp","3a7b43f942"],["assets/z_town_1_0.webp","1a244535e0"],["assets/z_town_1_1.webp","9a9be42e51"],["assets/z_town_1_2.webp","5fad55ed75"],["assets/z_town_2_0.webp","cacc114136"],["assets/z_town_2_1.webp","244dd65652"],["assets/z_town_2_2.webp","d805a02345"],["assets/z_valley.json","bac422f176"],["assets/z_valley_0_0.webp","352a0dee2d"],["assets/z_valley_0_1.webp","e55b45a0f2"],["assets/z_valley_0_2.webp","028ff41ca0"],["assets/z_valley_1_0.webp","cd031f2440"],["assets/z_valley_1_1.webp","4e8bbc444d"],["assets/z_valley_1_2.webp","e8f148d952"],["assets/z_valley_2_0.webp","0fab7ce4a8"],["assets/z_valley_2_1.webp","1f6126a476"],["assets/z_valley_2_2.webp","434d8b8dd8"],["assets/z_wall.json","2426429f0f"],["assets/z_wall_0_0.webp","fa920c6aaa"],["assets/z_wall_0_1.webp","9f6bf7d599"],["assets/z_wall_0_2.webp","adfbdf56ad"],["assets/z_wall_0_3.webp","e1b4419151"],["assets/z_wall_0_4.webp","f394e9d12a"],["assets/z_wall_0_5.webp","d8f96bb848"],["assets/z_wall_0_6.webp","aa6986af9f"],["assets/z_wall_1_0.webp","61a9164182"],["assets/z_wall_1_1.webp","06fdd938d6"],["assets/z_wall_1_2.webp","f41d03f5ff"],["assets/z_wall_1_3.webp","d01a52142a"],["assets/z_wall_1_4.webp","e7eacf3948"],["assets/z_wall_1_5.webp","1690fb57e3"],["assets/z_wall_1_6.webp","9cad56b45c"],["assets/z_wall_2_0.webp","869c49e0fa"],["assets/z_wall_2_1.webp","f1bbdf2d27"],["assets/z_wall_2_2.webp","1d17e41b7a"],["assets/z_wall_2_3.webp","9693afd421"],["assets/z_wall_2_4.webp","c189208914"],["assets/z_wall_2_5.webp","646fb3eb2c"],["assets/z_wall_2_6.webp","4528b46de3"],["icon-180.png","d23388b998"],["icon-192.png","11ed22bd34"],["icon-512.png","3a639ec702"],["index.html","824e5bdfdf"],["manifest.webmanifest","592fcc46b4"],["odswiez.html","1e3c7d818f"]]
const CACHE = 'zug-e22dc814e8'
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
    for (const key of await caches.keys()) if (key.startsWith('zug-') && key !== CACHE) await caches.delete(key)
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
