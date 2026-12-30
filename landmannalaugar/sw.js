// Lista plików i wersja trafiają tu przy budowaniu (vite.config.ts).
const FILES = [["assets/bellota-text-latin-700-normal-B473EFxn.woff2","c689953889"],["assets/bellota-text-latin-ext-700-normal-BXXOWo1e.woff2","e182d2cdbf"],["assets/d1_anchors.json","1058013e0e"],["assets/d1_camp.json","27a92bb76f"],["assets/d1_camp_0_0.webp","1231e825ca"],["assets/d1_camp_0_1.webp","c2a399cfe1"],["assets/d1_camp_1_0.webp","0c73e47bed"],["assets/d1_camp_1_1.webp","84de64e7f1"],["assets/d1_ground.json","17ea10393e"],["assets/d1_ground_0_0.webp","c3a84592e9"],["assets/d1_ground_0_1.webp","0fad7b8922"],["assets/d1_ground_0_2.webp","c86967d271"],["assets/d1_ground_0_3.webp","61e79cb2c9"],["assets/d1_ground_0_4.webp","102d9bc81c"],["assets/d1_ground_1_0.webp","5cf41d0955"],["assets/d1_ground_1_1.webp","d59529e882"],["assets/d1_ground_1_2.webp","acf8b702f3"],["assets/d1_ground_1_3.webp","f471b20a38"],["assets/d1_ground_1_4.webp","101d808f93"],["assets/d1_ground_2_0.webp","f346a4fff6"],["assets/d1_ground_2_1.webp","ae78283b39"],["assets/d1_ground_2_2.webp","fabf5b984d"],["assets/d1_ground_2_3.webp","9b47eaad58"],["assets/d1_ground_2_4.webp","c1fe4a501f"],["assets/d1_gully.json","b98cd37a28"],["assets/d1_gully_0_0.webp","14916b860f"],["assets/d1_gully_0_1.webp","e7c7bb2a7b"],["assets/d1_gully_0_2.webp","a8713248c4"],["assets/d1_gully_0_3.webp","533c6fd466"],["assets/d1_gully_1_0.webp","0a3be00fa9"],["assets/d1_gully_1_1.webp","f6fa6b4b1f"],["assets/d1_gully_1_2.webp","653b07a9db"],["assets/d1_gully_1_3.webp","24bdb612c2"],["assets/d1_props.json","b292086695"],["assets/d1_props.webp","545c36f0a9"],["assets/d1_ridge.json","e757dc0e7a"],["assets/d1_ridge_0_0.webp","0e83eb52bd"],["assets/d1_ridge_0_1.webp","2f660c0e5d"],["assets/d1_ridge_0_2.webp","afd547bc5a"],["assets/d1_ridge_0_3.webp","1fed058905"],["assets/d1_ridge_1_0.webp","66456edd64"],["assets/d1_ridge_1_1.webp","6932c9419b"],["assets/d1_ridge_1_2.webp","47df845e42"],["assets/d1_ridge_1_3.webp","9e7844d48a"],["assets/d1_ridge_2_0.webp","771753ac7d"],["assets/d1_ridge_2_1.webp","f006e450f5"],["assets/d1_ridge_2_2.webp","4162317b15"],["assets/d1_ridge_2_3.webp","30008ce41c"],["assets/d1_steam.json","59f2684742"],["assets/d1_steam_0_0.webp","8193ee70b5"],["assets/d1_steam_0_1.webp","d735d36d42"],["assets/d1_steam_0_2.webp","80c064427d"],["assets/d1_steam_0_3.webp","566912a3c5"],["assets/d1_steam_0_4.webp","009981ecdb"],["assets/d1_steam_0_5.webp","fff33ba1b6"],["assets/d1_steam_1_0.webp","e3cdac52fb"],["assets/d1_steam_1_1.webp","af118b45cc"],["assets/d1_steam_1_2.webp","90234ff518"],["assets/d1_steam_1_3.webp","05568c8da5"],["assets/d1_steam_1_4.webp","9adb30d5c0"],["assets/d1_steam_1_5.webp","a1d8b9666d"],["assets/d2_flame.json","27a92bb76f"],["assets/d2_flame_0_0.webp","14fb69c0b4"],["assets/d2_flame_0_1.webp","2a4b74d7d8"],["assets/d2_flame_1_0.webp","fc8908c6eb"],["assets/d2_flame_1_1.webp","1f5fac3fc2"],["assets/d2_fog.json","e757dc0e7a"],["assets/d2_fog_0_0.webp","3ff50cfef2"],["assets/d2_fog_0_1.webp","0865550071"],["assets/d2_fog_0_2.webp","3f8fa714c4"],["assets/d2_fog_0_3.webp","1bbde9c940"],["assets/d2_fog_1_0.webp","dd16fe919e"],["assets/d2_fog_1_1.webp","b7d75b0191"],["assets/d2_fog_1_2.webp","992d329188"],["assets/d2_fog_1_3.webp","518eb92d88"],["assets/d2_fog_2_0.webp","4f8441e1bd"],["assets/d2_fog_2_1.webp","91f9aca485"],["assets/d2_fog_2_2.webp","68bdc0286e"],["assets/d2_fog_2_3.webp","17196615d6"],["assets/d2_river.json","b98cd37a28"],["assets/d2_river_0_0.webp","04fd20fe69"],["assets/d2_river_0_1.webp","7e1eade26a"],["assets/d2_river_0_2.webp","b2c5e25572"],["assets/d2_river_0_3.webp","dbb02ee538"],["assets/d2_river_1_0.webp","ec498986f1"],["assets/d2_river_1_1.webp","783f88f31e"],["assets/d2_river_1_2.webp","eb4caa68c3"],["assets/d2_river_1_3.webp","88cd3a784f"],["assets/d3_canyon.json","e757dc0e7a"],["assets/d3_canyon_0_0.webp","384257617e"],["assets/d3_canyon_0_1.webp","8c0e8e9935"],["assets/d3_canyon_0_2.webp","a12eec6d6a"],["assets/d3_canyon_0_3.webp","883cef4e15"],["assets/d3_canyon_1_0.webp","8825a1bd74"],["assets/d3_canyon_1_1.webp","6450a1d744"],["assets/d3_canyon_1_2.webp","15cb6192b4"],["assets/d3_canyon_1_3.webp","011910c9cd"],["assets/d3_canyon_2_0.webp","b590bd905e"],["assets/d3_canyon_2_1.webp","8a64c38fa0"],["assets/d3_canyon_2_2.webp","c968fa6376"],["assets/d3_canyon_2_3.webp","b402b32f21"],["assets/d3_hut.json","27a92bb76f"],["assets/d3_hut_0_0.webp","04156d7707"],["assets/d3_hut_0_1.webp","4544850bba"],["assets/d3_hut_1_0.webp","4795549468"],["assets/d3_hut_1_1.webp","076fbdd241"],["assets/d3_sheep.json","bac422f176"],["assets/d3_sheep_0_0.webp","c64d0ba512"],["assets/d3_sheep_0_1.webp","c6d4e50296"],["assets/d3_sheep_0_2.webp","d34d4814ec"],["assets/d3_sheep_1_0.webp","89d77e1788"],["assets/d3_sheep_1_1.webp","088880982f"],["assets/d3_sheep_1_2.webp","a62fb5a3f1"],["assets/d3_sheep_2_0.webp","129df9bc92"],["assets/d3_sheep_2_1.webp","d7664ace01"],["assets/d3_sheep_2_2.webp","e18504454c"],["assets/d3_wind.json","06a4bce617"],["assets/d3_wind_0_0.webp","efa4a26ba6"],["assets/d3_wind_0_1.webp","599ef1544b"],["assets/d3_wind_0_2.webp","465a3ff722"],["assets/d3_wind_0_3.webp","133e616da5"],["assets/d3_wind_0_4.webp","29eda105ed"],["assets/d3_wind_1_0.webp","dcee2ccb4a"],["assets/d3_wind_1_1.webp","39453d6e89"],["assets/d3_wind_1_2.webp","29ba9fc23e"],["assets/d3_wind_1_3.webp","827e96bde0"],["assets/d3_wind_1_4.webp","e6061cf355"],["assets/d4_bridge.json","b98cd37a28"],["assets/d4_bridge_0_0.webp","c0af9f722d"],["assets/d4_bridge_0_1.webp","f0d840d902"],["assets/d4_bridge_0_2.webp","440fde6935"],["assets/d4_bridge_0_3.webp","c1996e81df"],["assets/d4_bridge_1_0.webp","c85f38fcc6"],["assets/d4_bridge_1_1.webp","d281f6cca0"],["assets/d4_bridge_1_2.webp","57f55768ac"],["assets/d4_bridge_1_3.webp","6beeb75f10"],["assets/d4_ford.json","b98cd37a28"],["assets/d4_ford_0_0.webp","65c37d5de5"],["assets/d4_ford_0_1.webp","2056e4df5c"],["assets/d4_ford_0_2.webp","933d0368b1"],["assets/d4_ford_0_3.webp","2b4e79c140"],["assets/d4_ford_1_0.webp","c918c0e861"],["assets/d4_ford_1_1.webp","c78be4d1ac"],["assets/d4_ford_1_2.webp","bd3d4b8b37"],["assets/d4_ford_1_3.webp","1a07e033ce"],["assets/d4_jeep.json","59f2684742"],["assets/d4_jeep_0_0.webp","7c226d322a"],["assets/d4_jeep_0_1.webp","b77f949b89"],["assets/d4_jeep_0_2.webp","9ec14bc658"],["assets/d4_jeep_0_3.webp","452d339b42"],["assets/d4_jeep_0_4.webp","4467979692"],["assets/d4_jeep_0_5.webp","dfb8d88f8d"],["assets/d4_jeep_1_0.webp","eab10c54cf"],["assets/d4_jeep_1_1.webp","35d51362eb"],["assets/d4_jeep_1_2.webp","521dff990e"],["assets/d4_jeep_1_3.webp","0b48d86037"],["assets/d4_jeep_1_4.webp","f15113e8e5"],["assets/d4_jeep_1_5.webp","f2d9050683"],["assets/faces.webp","a0ae797288"],["assets/halldora.webp","4ae1d0518d"],["assets/hiker-a.webp","f1058cfd39"],["assets/hiker-b.webp","8add0eefb0"],["assets/index-BVi56hbW.js","5e9f9709f4"],["assets/index-DCHLwXnY.css","c1ee1fba02"],["icon-180.png","c99a68e0f6"],["icon-192.png","d6f124bcee"],["icon-512.png","977097db5e"],["index.html","bd5033b829"],["manifest.webmanifest","bacb1f2418"],["odswiez.html","fdff83daf0"]]
const CACHE = 'szlak-0fa27db4a6'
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
    for (const key of await caches.keys()) if (key.startsWith('szlak-') && key !== CACHE) await caches.delete(key)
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
