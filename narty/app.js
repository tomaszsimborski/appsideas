import * as ml from './vendor/maplibre-gl.mjs';
import * as A from './analiza.js';
import { ekipa } from './znajomi.js';
import { nawigacja } from './nawigacja.js';
import { pogoda } from './pogoda.js';
import { mgla, MGLA_ZRODLA, MGLA_WARSTWY } from './mgla.js';
import { instalacja, pokazInstalacje, doInstalacji, ZNAK } from './instalacja.js';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lb = (n, m = 0) => Number(n).toLocaleString('pl-PL', { minimumFractionDigits: m, maximumFractionDigits: m });
const km = m => lb(m / 1000, 1), kmh = v => Math.round(v * 3.6), mn = s => s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${String(Math.round(s % 3600 / 60) % 60).padStart(2, '0')} min`;
const PODGLAD = !!self.claude || self !== self.top; // podgląd w ramce: przeglądarka nie daje tu GPS-u ani pobierania
const datPl = d => { const s = new Date(d + 'T12:00:00').toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
const odm = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;

// ---- pamięć urządzenia (IndexedDB, a gdy jej brak, zwykła zmienna) ----
const mem = new Map();
const baza = new Promise(r => { try { const q = indexedDB.open('sztruks', 1); q.onupgradeneeded = () => q.result.createObjectStore('dni'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
const op = async (tryb, f) => { const b = await baza; if (!b) return undefined; return new Promise((ok, zle) => { const t = b.transaction('dni', tryb), q = f(t.objectStore('dni')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => zle(t.error); }); };
const zapisz = async (k, v) => { mem.set(k, v); try { await op('readwrite', s => s.put(v, k)); } catch { dymek('Nie udało się zapisać', 'Pamięć przeglądarki jest pełna albo wyłączona'); } };
const usun = async k => { mem.delete(k); try { await op('readwrite', s => s.delete(k)); } catch {} };
const wczytaj = async () => { try { const b = await baza; if (b) { const [k, v] = await Promise.all([op('readonly', s => s.getAllKeys()), op('readonly', s => s.getAll())]); k.forEach((x, i) => mem.set(x, v[i])); } } catch {} };

// ---- stan ----
let S, G, map, demo = null, rec = null, wid = 'mapa', wybrany = null, zazn = null, filtr = { r: 'plagne', d: '', q: '', otw: false, ul: false, os: '' }, sledz = true, trojD = true;
let ostatnia = null; // bieżąca analiza nagrania
const wyn = new Map(); // analiza zapisanych dni
const kluczeDni = () => [...mem.keys()].filter(k => k.startsWith('dzien-')).sort().reverse();
const dzienWynik = k => { if (demo?.k === k) return ostatnia; if (!wyn.has(k)) wyn.set(k, A.analizuj(S, mem.get(k).pts)); return wyn.get(k); };
const podsumy = () => demo ? [ostatnia?.podsum].filter(Boolean) : [...kluczeDni().map(k => dzienWynik(k).podsum), rec && ostatnia?.podsum].filter(Boolean);
const grupy = () => A.policz(G, podsumy());
const zaliczone = () => { const m = new Set(); for (const p of podsumy()) for (const t of p.trasy) m.add(t); return m; };

const WYC = '<svg viewBox="0 0 24 24"><path d="M3 7l18-4M12 5v7M7 12h10v5H7z"/></svg>';
const skrot = n => { const w = n.replace(/^(Les?|La|L')\s*/i, '').split(/[\s'-]+/).filter(x => x.length > 2 || /^\d/.test(x)); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase(); };
const krTrasa = p => `<span class="kr ${p.d}">${p.n ? esc(skrot(p.n)) : ''}</span>`;
const nazwa = p => p.n || (p.d === 'l' ? 'Łącznik' : `Trasa ${A.KOLORY[p.d]} bez nazwy`);

function dymek(t, m = '', kr = '') {
  const d = document.createElement('div'); d.innerHTML = `${kr}<span><b>${esc(t)}</b>${m ? `<small>${esc(m)}</small>` : ''}</span>`;
  $('#dymek').append(d); while ($('#dymek').children.length > 2) $('#dymek').firstChild.remove(); setTimeout(() => d.remove(), 4500);
}

// ---- mapa ----
const KOL = ['match', ['get', 'd'], 'z', '#1c9a4b', 'n', '#1767c9', 'c', '#d9202e', 'k', '#16181b', 'f', '#7a5a9e', '#8b949c'];
const fc = f => ({ type: 'FeatureCollection', features: f });
const linia = (c, p) => ({ type: 'Feature', properties: p, geometry: { type: Array.isArray(c[0][0]) ? 'MultiLineString' : 'LineString', coordinates: c } });
const punkt = (c, p) => ({ type: 'Feature', properties: p, geometry: { type: 'Point', coordinates: c } });
const GRANICE = [[6.615, 45.452], [6.882, 45.615]];
function budujMape() {
  const { siec } = S, wiel = a => a.p.map(r => ({ type: 'Feature', properties: { t: a.t, d: a.d }, geometry: { type: 'Polygon', coordinates: r } }));
  const F = ['Barlow Bold'], dem = { type: 'raster-dem', tiles: [new URL('data/dem/', import.meta.url).href + '{z}-{x}-{y}.png'], encoding: 'terrarium', tileSize: 256, minzoom: 9, maxzoom: 12, bounds: [6.5919, 45.4001, 6.943, 45.643] };
  const halo = { 'text-halo-color': '#fff', 'text-halo-width': 1.8 };
  ml.setWorkerUrl(new URL('vendor/maplibre-gl-worker.mjs', import.meta.url).href);
  map = new ml.Map({
    container: 'mapa', attributionControl: false, maxPitch: 72, minZoom: 10, maxZoom: 17, maxBounds: [[6.52, 45.38], [6.98, 45.69]], center: [6.755, 45.525], zoom: 11, pitch: 48, bearing: 62, fadeDuration: 150,
    style: {
      version: 8, sky: { 'sky-color': '#7fb4dc', 'horizon-color': '#e6f0f6', 'fog-color': '#eef4f8', 'sky-horizon-blend': .6, 'horizon-fog-blend': .7, 'fog-ground-blend': .85 },
      sources: {
        teren: dem, cien: { ...dem }, lad: { type: 'geojson', data: fc(siec.land.flatMap(wiel)) }, pola: { type: 'geojson', data: fc(siec.areas.flatMap(wiel)) },
        trasy: { type: 'geojson', data: fc(siec.pistes.map(p => ({ ...linia(p.s, { id: p.id, d: p.d, n: p.n }), id: p.id }))) },
        lifty: { type: 'geojson', data: fc(siec.lifts.map((l, i) => ({ ...linia(l.c, { i, n: l.n, k: l.k }), id: i }))) },
        stacje: { type: 'geojson', data: fc(siec.lifts.filter(l => l.k !== 'taśma').flatMap(l => [punkt(l.c[0], {}), punkt(l.c.at(-1), {})])) },
        miejsca: { type: 'geojson', data: fc([...siec.places.map(m => punkt(m.c, { n: m.n, t: 'm' })), ...siec.peaks.map(m => punkt(m.c, { n: `${m.n}\n${m.a} m`, t: 's' }))]) },
        ...MGLA_ZRODLA(), slad: { type: 'geojson', data: fc([]) }, wybor: { type: 'geojson', data: fc([]) }, stan: { type: 'geojson', data: fc([]) }, droga: { type: 'geojson', data: fc([]) }, zamkn: { type: 'geojson', data: fc([]) }, haczyki: { type: 'geojson', data: fc([]) }, ja: { type: 'geojson', data: fc([]) },
      },
      terrain: { source: 'teren', exaggeration: 1.25 },
      layers: [
        { id: 'tlo', type: 'background', paint: { 'background-color': '#fbfcfd' } },
        { id: 'lad', type: 'fill', source: 'lad', paint: { 'fill-color': ['match', ['get', 't'], 'las', '#c3d1c6', 'woda', '#a9cfe6', '#dcecf6'], 'fill-opacity': .8 } },
        { id: 'pola', type: 'fill', source: 'pola', paint: { 'fill-color': KOL, 'fill-opacity': .13 } },
        { id: 'cien', type: 'hillshade', source: 'cien', paint: { 'hillshade-exaggeration': .4, 'hillshade-shadow-color': '#5f7d9c', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#8fa6bb' } },
        { id: 'zrobione', type: 'line', source: 'trasy', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffb494', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 5, 15, 17], 'line-opacity': ['case', ['boolean', ['feature-state', 'ma'], false], 1, 0] } },
        { id: 'ulub', type: 'line', source: 'trasy', layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' }, paint: { 'line-color': '#ffbe0b', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 5, 12, 9, 15, 20], 'line-opacity': 0 } },
        { id: 'wybor', type: 'line', source: 'wybor', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ff5312', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 9, 15, 22] } },
        { id: 'trasy', type: 'line', source: 'trasy', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': KOL, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 12, 2.2, 15, 7], 'line-opacity': ['match', ['get', 'd'], 'l', .6, 1] } },
        { id: 'lifty', type: 'line', source: 'lifty', paint: { 'line-color': '#3c444b', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, .8, 15, 2.4] } },
        { id: 'slupy', type: 'line', source: 'lifty', minzoom: 12, paint: { 'line-color': '#3c444b', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 5, 15, 10], 'line-dasharray': [.18, 2.2] } },
        { id: 'zamkn', type: 'line', source: 'zamkn', layout: { visibility: 'none' }, paint: { 'line-color': ['match', ['get', 'd'], 'w', '#3c444b', 'z', '#1c9a4b', 'n', '#1767c9', 'c', '#d9202e', 'k', '#16181b', '#8b949c'], 'line-opacity': .3, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.2, 12, 2.6, 15, 7], 'line-dasharray': [.9, .9] } },
        { id: 'stacje', type: 'circle', source: 'stacje', minzoom: 11.8, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 2.4, 15, 6], 'circle-color': '#fff', 'circle-stroke-color': '#3c444b', 'circle-stroke-width': 2 } },
        { id: 'slad-w', type: 'line', source: 'slad', filter: ['==', ['get', 't'], 'w'], paint: { 'line-color': '#ff5312', 'line-width': 2, 'line-dasharray': [2, 2] } },
        { id: 'slad-z', type: 'line', source: 'slad', filter: ['==', ['get', 't'], 'z'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ff5312', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 6] } },
        { id: 'n-trasy', type: 'symbol', source: 'trasy', minzoom: 13, filter: ['!=', ['get', 'n'], ''], layout: { 'symbol-placement': 'line', 'text-field': ['get', 'n'], 'text-font': F, 'text-size': 14, 'symbol-spacing': 320, 'text-max-angle': 40 }, paint: { 'text-color': KOL, ...halo } },
        { id: 'n-lifty', type: 'symbol', source: 'lifty', minzoom: 12.6, filter: ['!=', ['get', 'k'], 'taśma'], layout: { 'symbol-placement': 'line-center', 'text-field': ['get', 'n'], 'text-font': F, 'text-size': 13 }, paint: { 'text-color': '#3c444b', ...halo } },
        { id: 'szczyty', type: 'symbol', source: 'miejsca', minzoom: 11, filter: ['==', ['get', 't'], 's'], layout: { 'text-field': ['get', 'n'], 'text-font': F, 'text-size': 13, 'text-line-height': 1.1 }, paint: { 'text-color': '#40566b', ...halo } },
        { id: 'wioski', type: 'symbol', source: 'miejsca', filter: ['==', ['get', 't'], 'm'], layout: { 'text-field': ['get', 'n'], 'text-font': F, 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 13, 14, 18], 'text-padding': 4 }, paint: { 'text-color': '#16181b', ...halo } },
        { id: 'haczyki', type: 'symbol', source: 'haczyki', minzoom: 11.5, layout: { visibility: 'none', 'icon-image': 'haczyk', 'icon-size': ['interpolate', ['linear'], ['zoom'], 11.5, .6, 14, 1], 'icon-padding': 0 } },
        ...MGLA_WARSTWY,
        { id: 'wyborm', type: 'line', source: 'wybor', layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' }, paint: { 'line-color': '#ff5312', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 7] } },
        { id: 'droga0', type: 'line', source: 'droga', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 7, 15, 14] } },
        { id: 'droga', type: 'line', source: 'droga', filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 't'], 'x']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#d6147f', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 4, 15, 8] } },
        { id: 'drogap', type: 'line', source: 'droga', filter: ['==', ['get', 't'], 'x'], paint: { 'line-color': '#d6147f', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 5], 'line-dasharray': [1, 1] } },
        { id: 'drogak', type: 'circle', source: 'droga', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 9, 'circle-color': ['match', ['get', 't'], 'cel', '#d6147f', '#fff'], 'circle-stroke-color': ['match', ['get', 't'], 'cel', '#fff', '#d6147f'], 'circle-stroke-width': 4 } },
        { id: 'stan', type: 'symbol', source: 'stan', layout: { 'icon-image': 'zakaz', 'icon-size': ['interpolate', ['linear'], ['zoom'], 10.5, .4, 14, 1], 'icon-allow-overlap': true, 'icon-ignore-placement': true } },
        { id: 'ja0', type: 'circle', source: 'ja', paint: { 'circle-radius': 20, 'circle-color': '#ff5312', 'circle-opacity': .22 } },
        { id: 'ja', type: 'circle', source: 'ja', paint: { 'circle-radius': 9, 'circle-color': '#ff5312', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } },
      ],
    },
  });
  map.addControl(new ml.AttributionControl({ compact: true, customAttribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, Overture Maps · wysokości: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>' }), 'top-left');
  map.on('dragstart', () => { sledz = false; });
  map.on('click', e => {
    if (!map.getLayer('trasy')) return; const ll = [e.lngLat.lng, e.lngLat.lat]; if (NW.klik(ll)) return; if (mglaJest && MG && !MG.jasno(...ll)) { if (zazn) odznacz(); else pokazPunkt(ll); return; }
    const r = 14, b = [[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], f = map.queryRenderedFeatures(b, { layers: ['trasy', 'lifty'] }), z = map.queryRenderedFeatures(e.point, { layers: ['stan'] })[0]?.properties;
    if (z) return z.id != null ? pokazTrase(z.id, false, ll) : pokazLift(z.i, false);
    const t = f.find(x => x.layer.id === 'trasy' && x.properties.n) || f[0];
    if (!t) { if (zazn) odznacz(); else pokazPunkt(ll); return; }
    t.layer.id === 'trasy' ? pokazTrase(t.properties.id, false, ll) : pokazLift(t.properties.i, false);
  });
  const c = document.createElement('canvas'); c.width = c.height = 72; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.arc(36, 36, 35, 0, 7); x.fill(); x.beginPath(); x.fillStyle = '#d9202e'; x.arc(36, 36, 30, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(18, 30, 36, 12);
  return new Promise(r => map.once('load', () => { map.addImage('zakaz', x.getImageData(0, 0, 72, 72), { pixelRatio: 3 });
    x.clearRect(0, 0, 72, 72); x.beginPath(); x.fillStyle = '#ffffffe6'; x.arc(36, 36, 27, 0, 7); x.fill(); x.beginPath(); x.strokeStyle = '#7d878f'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.moveTo(24, 37); x.lineTo(33, 46); x.lineTo(49, 27); x.stroke(); map.addImage('haczyk', x.getImageData(0, 0, 72, 72), { pixelRatio: 3 }); r(); }));
}
const ustaw = (z, f) => map.getSource(z)?.setData(fc(f));
// w pionie patrzymy wzdłuż ośrodka (La Plagne bliżej, Les Arcs dalej), w poziomie z doliny
function caly(ms = 1200) {
  const c = map.getContainer(), pion = c.clientHeight > c.clientWidth, P = { top: 60, bottom: pion ? 230 : 20, left: 20, right: 20 }, b = !trojD ? (pion ? 62 : 0) : pion ? 62 : 152;
  const k = map.cameraForBounds(GRANICE, { bearing: b, padding: P }); map.easeTo({ ...k, zoom: k.zoom + (trojD ? .45 : 0), pitch: trojD ? 48 : 0, bearing: b, duration: ms });
}
function dopasuj(cs) { let b = [1e3, 1e3, -1e3, -1e3]; for (const c of cs) b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])]; map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: { top: 90, bottom: 300, left: 40, right: 60 }, maxZoom: 14.6, pitch: trojD ? 55 : 0, bearing: map.getBearing(), duration: 1000 }); }
function rysujSlad(w, odI = 0) {
  if (!w) return ustaw('slad', []);
  ustaw('slad', w.el.filter((_, i) => i >= odI).map(e => linia(w.P.slice(e.i0, e.i1 + 1).map(p => [p.lon, p.lat]), { t: e.typ === 'zjazd' ? 'z' : 'w' })).filter(l => l.geometry.coordinates.length > 1));
}
let bylyMa = new Set();
function rysujZaliczone() { const m = zaliczone(); for (const i of bylyMa) if (!m.has(i)) map.setFeatureState({ source: 'trasy', id: i }, { ma: false }); for (const i of m) map.setFeatureState({ source: 'trasy', id: i }, { ma: true }); bylyMa = m; rysujHaczyki(); rysujMgle(); }

// ulubione: zapis po ośrodku, nazwie i kolorze, więc gwiazdka obejmuje wszystkie odcinki tej samej trasy
const klucz = p => `${p.r}|${p.n}|${p.d}`, GW = '<svg class="gw" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.200l2.700 5.500 6.100.9-4.400 4.300 1 6L12 17l-5.400 2.900 1-6L3.200 9.600l6.100-.9z"/></svg>';
let ulub = new Set(), bylyUl = [], zlote = false; try { ulub = new Set(JSON.parse(localStorage.getItem('sztruks-ulub')) || []); zlote = localStorage.getItem('sztruks-zlote') === '1'; } catch {}
function rysujUlub() { for (const i of bylyUl) map.setFeatureState({ source: 'trasy', id: i }, { ul: false }); bylyUl = S.siec.pistes.filter(p => p.n && ulub.has(klucz(p))).map(p => p.id); for (const i of bylyUl) map.setFeatureState({ source: 'trasy', id: i }, { ul: true }); }
function przelaczUlub(p) {
  const k = klucz(p), jest = !ulub.has(k); jest ? ulub.add(k) : ulub.delete(k); rysujUlub();
  try { localStorage.setItem('sztruks-ulub', JSON.stringify([...ulub])); } catch { return dymek('Nie udało się zapisać ulubionych', 'Pamięć przeglądarki jest pełna albo wyłączona'); }
  dymek(jest ? 'Dodana do ulubionych' : 'Usunięta z ulubionych', jest && !zlote ? 'Gwiazdka po prawej podświetli ją na mapie' : '');
}

// mgła nad mapą: odsłaniają ją ślady zapisanych dni i trwającej jazdy, a w dniu pokazowym tylko ten dzień
let mglaJest = false, MG = null; try { mglaJest = localStorage.getItem('sztruks-mgla') === '1'; } catch {}
function rysujMgle() {
  $('#bmgla').setAttribute('aria-pressed', mglaJest); document.body.classList.toggle('mgla', mglaJest); for (const w of ['mgla', 'mglapoza', 'wyborm']) map.setLayoutProperty(w, 'visibility', mglaJest ? 'visible' : 'none');
  map.moveLayer('stan', mglaJest ? 'mglapoza' : 'ja0');
  map.moveLayer('wioski', mglaJest ? 'wyborm' : 'haczyki'); map.setPaintProperty('wioski', 'text-color', mglaJest ? '#a9c0d2' : '#16181b'); map.setPaintProperty('wioski', 'text-halo-color', mglaJest ? '#0b141d' : '#fff'); // nazwy miejscowości zostają nad mgłą dla orientacji
  if (!mglaJest) return;
  const d = demo ? [] : kluczeDni().map(k => [k, mem.get(k).pts]), z = (demo || rec)?.pts; if (z?.length) d.push([demo ? 'pokaz' : 'teraz', z]);
  (MG ??= mgla(map, S.siec)).rysuj(d.map(x => x[1]), d.map(([k, p]) => `${k}:${p.length}:${p[0]?.[0]}:${p.at(-1)?.[0]}`).join());
}

// dwa przełączniki mapy: „odkryj” lekko blednie przejechane trasy i stawia na nich szary ptaszek, „zakryj” zamienia zamknięte w blade prążki
const pam = k => { try { return localStorage.getItem(k) === '1'; } catch { return false; } }, pamZ = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch {} };
let odkryj = pam('sztruks-odkryj'), zakryj = pam('sztruks-zakryj');
function rysujOdkryj() {
  const ma = ['boolean', ['feature-state', 'ma'], false], zam = ['boolean', ['feature-state', 'zam'], false], zwykla = ['match', ['get', 'd'], 'l', .6, 1], P = (w, k, v) => map.setPaintProperty(w, k, v);
  const przyp = (z, m, reszta) => zakryj || (odkryj && m != null) ? ['case', ...(zakryj ? [zam, z] : []), ...(odkryj && m != null ? [ma, m] : []), reszta] : reszta;
  $('#bodkryj').setAttribute('aria-pressed', odkryj); $('#bzamk').setAttribute('aria-pressed', zakryj); $('#bulub').setAttribute('aria-pressed', zlote);
  map.setLayoutProperty('ulub', 'visibility', zlote ? 'visible' : 'none'); P('ulub', 'line-opacity', ['case', ['boolean', ['feature-state', 'ul'], false], zakryj ? ['case', zam, .4, 1] : 1, 0]);
  P('trasy', 'line-opacity', przyp(0, .5, zwykla)); P('n-trasy', 'text-opacity', przyp(.35, .65, 1));
  P('zrobione', 'line-opacity', odkryj ? 0 : ['case', ...(zakryj ? [zam, 0] : []), ma, 1, 0]);
  P('lifty', 'line-opacity', przyp(0, null, 1)); P('slupy', 'line-opacity', przyp(0, null, 1)); P('n-lifty', 'text-opacity', przyp(.35, null, 1));
  map.setLayoutProperty('zamkn', 'visibility', zakryj ? 'visible' : 'none'); map.setLayoutProperty('haczyki', 'visibility', odkryj ? 'visible' : 'none');
}
function rysujHaczyki() { ustaw('haczyki', [...bylyMa].map(i => S.siec.pistes[i]).filter(p => p.n && stTrasy(p) !== 'z').map(p => punkt(srodekTrasy(p), { id: p.id }))); }

// ---- stan tras i wyciągów z ośrodków (stan.json robi stan.py): o otwarte, c częściowo, p jeszcze nieczynne, z zamknięte ----
let stan = null, stanO = 0; const ZAK = '<svg class="zak" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d9202e" stroke="#fff" stroke-width="2"/><path d="M6.5 12h11" stroke="#fff" stroke-width="4"/></svg>';
const swiezy = () => stan && Date.now() - stan.czas < 36 * 36e5, stTrasy = p => swiezy() ? stan.trasy[`${p.r}|${p.n}|${p.d}`] : '', stLiftu = l => swiezy() ? stan.wyciagi[l.id] : '';
const stanZ = () => `${A.dzien(stan.czas) === A.dzien(Date.now()) ? 'dzisiaj' : new Date(stan.czas).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })}, ${A.godz(stan.czas)}`;
const opisSt = (s, k = 'a') => s === 'z' ? `<p class="stan">${ZAK}<b>Zamknięt${k}</b> (stan z ${stanZ()})</p>` : s === 'p' ? `<p class="stan">Jeszcze nieczynn${k} (stan z ${stanZ()})</p>` : s === 'c' ? `<p class="stan">Otwart${k} częściowo (stan z ${stanZ()})</p>` : s === 'o' ? `<p class="stan">Otwart${k} (stan z ${stanZ()})</p>` : '';
const srodek = c => { const d = [0]; for (let i = 1; i < c.length; i++) d.push(d[i - 1] + Math.hypot((c[i][0] - c[i - 1][0]) * .7, c[i][1] - c[i - 1][1])); const m = d.at(-1) / 2, i = Math.max(1, d.findIndex(x => x >= m)), f = (m - d[i - 1]) / (d[i] - d[i - 1] || 1); return [0, 1].map(j => c[i - 1][j] + f * (c[i][j] - c[i - 1][j])); };
const srodekTrasy = p => srodek(p.s.reduce((a, b) => b.length > a.length ? b : a));
let bylyZam = [];
function rysujStan() {
  const zt = S.siec.pistes.filter(p => stTrasy(p) === 'z'), zl = S.siec.lifts.map((l, i) => [l, i]).filter(([l]) => stLiftu(l) === 'z');
  for (const f of bylyZam) map.setFeatureState(f, { zam: false }); bylyZam = [...zt.map(p => ({ source: 'trasy', id: p.id })), ...zl.map(([, i]) => ({ source: 'lifty', id: i }))]; for (const f of bylyZam) map.setFeatureState(f, { zam: true });
  ustaw('zamkn', [...zt.map(p => linia(p.s, { d: p.d })), ...zl.map(([l]) => linia(l.c, { d: 'w' }))]); rysujHaczyki();
  ustaw('stan', [...zt.map(p => punkt(srodekTrasy(p), { id: p.id })), ...zl.map(([l, i]) => punkt(srodek(l.c), { i }))]);
}
async function pobierzStan() {
  if (Date.now() - stanO < 6e5) return; stanO = Date.now();
  try { stan ??= JSON.parse(localStorage.getItem('sztruks-stan')); } catch {}
  try { const r = await fetch('stan.json?' + Date.now()); if (!r.ok) throw 0; stan = await r.json(); try { localStorage.setItem('sztruks-stan', JSON.stringify(stan)); } catch {} } catch { stanO = 0; }
  rysujStan(); if (zazn?.t === 'trasa' || zazn?.t === 'lift') panel(); if (wid === 'trasy' && document.activeElement?.id !== 'szukaj') widok('trasy');
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && map) pobierzStan(); });

// ---- karty trasy i wyciągu ----
function pokazPunkt(c) { if (c[0] < 6.615 || c[0] > 6.882 || c[1] < 45.452 || c[1] > 45.615) return; zazn = { t: 'punkt', cel: c }; ustaw('wybor', [punkt(c, {})]); sledz = false; panel(); }
const poczatek = p => p.s.map(s => S.alt(...s[0]) >= S.alt(...s.at(-1)) ? s[0] : s.at(-1)).reduce((a, b) => S.alt(...b) > S.alt(...a) ? b : a);
function pokazTrase(id, lec = true, cel) { const p = S.siec.pistes[id]; zazn = { t: 'trasa', p, cel: cel || poczatek(p) }; ustaw('wybor', [linia(p.s, {})]); if (lec) { widok('mapa'); dopasuj(p.s.flat()); } sledz = false; panel(); }
function pokazLift(i, lec = true) { const l = S.siec.lifts[i]; zazn = { t: 'lift', l, cel: l.c[0] }; ustaw('wybor', [linia(l.c, {})]); if (lec) { widok('mapa'); dopasuj(l.c); } sledz = false; panel(); }
function odznacz() { if (zazn?.t === 'slad') rysujSlad(rec || demo ? ostatnia : null); zazn = null; ustaw('wybor', []); panel(); }

// ---- panel pod mapą ----
function panel() {
  const el = $('#panel'); el.hidden = wid !== 'mapa'; if (el.hidden) return;
  $('#bja').hidden = !rec && !demo;
  if (zazn) {
    if (zazn.t === 'osoba') { el.innerHTML = Z.karta(zazn.id); zazn.cel = Z.gdzie(zazn.id); }
    else if (zazn.t === 'punkt') el.innerHTML = `<div class="teraz"><div><h2>Punkt na mapie</h2><p>${lb(Math.round(S.alt(...zazn.cel)))} m n.p.m.</p></div></div>`;
    else if (zazn.t === 'slad') {
      const e = zazn.e, p = e || zazn.p, g = e?.trasy[0] && S.siec.pistes[e.trasy[0].id];
      el.innerHTML = `<div class="teraz"><span class="kr ${g?.d || 'o'}">${e ? zazn.n : +p.dzien.slice(8)}</span><div><h2>${esc(e ? g?.n || 'Zjazd' : datPl(p.dzien))}</h2><p>${e ? `zjazd o ${A.godz(e.t0)}, z ${lb(e.od)} na ${lb(e.do)} m` : `${p.zjazdy} ${odm(p.zjazdy, 'zjazd', 'zjazdy', 'zjazdów')}, ${p.ileWyc} ${odm(p.ileWyc, 'wjazd', 'wjazdy', 'wjazdów')}`}</p></div></div>
      <div class="licz"><div><b>${km(p.dyst)}<small> km</small></b>długość</div><div><b>${lb(p.spadek)}<small> m</small></b>w dół</div><div><b>${kmh(p.vmax)}<small> km/h</small></b>najszybciej</div><div><b>${e ? mn(p.ruch) : lb(p.hi) + '<small> m</small>'}</b>${e ? 'w ruchu' : 'najwyżej'}</div></div>
      <div class="rzad"><button class="g" id="dodnia">Wróć do dnia</button></div>`;
      $('#dodnia').onclick = () => { const w = wybrany; odznacz(); wybrany = w; widok('dni'); };
    } else if (zazn.t === 'trasa') {
      const p = zazn.p, spad = p.hi - p.lo, ma = zaliczone().has(p.id);
      el.innerHTML = `<div class="teraz">${krTrasa(p)}<div><h2>${esc(nazwa(p))}</h2><p>${p.d === 'l' ? 'łącznik' : 'trasa ' + A.KOLORY[p.d]}, ${p.r === 'arcs' ? 'Les Arcs' : 'La Plagne'}${ma ? ', <span class="ptak">zaliczona</span>' : ''}</p>${opisSt(stTrasy(p))}</div>${p.n ? `<button id="gwiazdka" aria-label="Ulubiona trasa" aria-pressed="${ulub.has(klucz(p))}">${GW}</button>` : ''}</div>
      <div class="licz"><div><b>${km(p.len)}<small> km</small></b>długość</div><div><b>${lb(spad)}<small> m</small></b>w dół</div><div><b>${p.len > 50 ? Math.round(100 * spad / p.len) : 0}<small>%</small></b>średnio</div><div><b>${lb(p.hi)}<small> m</small></b>start</div></div>`;
      $('#gwiazdka') && ($('#gwiazdka').onclick = e => { przelaczUlub(p); e.currentTarget.setAttribute('aria-pressed', ulub.has(klucz(p))); });
    } else {
      const l = zazn.l, n = podsumy().reduce((s, d) => s + d.wyciagi.filter(w => w === l.g).length, 0);
      el.innerHTML = `<div class="teraz"><span class="kr w">${WYC}</span><div><h2>${esc(l.n || 'Wyciąg')}</h2><p>${l.k === 'krzesło' ? 'krzesełko' : l.k === 'kolej' ? 'kolej linowa' : l.k}${l.os > 1 && l.os < 250 ? `, ${l.os}-osobow${l.k === 'krzesło' ? 'e' : l.k === 'orczyk' ? 'y' : 'a'}` : ''}${n ? `, <span class="ptak">${n}× wjazd</span>` : ''}</p>${opisSt(stLiftu(l), 'y')}</div></div>
      <div class="licz"><div><b>${km(l.len)}<small> km</small></b>długość</div><div><b>${lb(l.a1 - l.a0)}<small> m</small></b>w górę</div><div><b>${l.min ? lb(l.min) : '–'}<small> min</small></b>jazdy</div><div><b>${lb(l.a1)}<small> m</small></b>góra</div></div>`;
    }
    if (zazn.cel) { el.insertAdjacentHTML('beforeend', `<div class="rzad"><button class="g start" id="prowadz">${zazn.t === 'lift' ? 'Prowadź do dolnej stacji' : 'Prowadź tutaj'}</button></div>`); $('#prowadz').onclick = () => { const z = zazn; zazn = null; ustaw('wybor', []); NW.prowadz(z.cel, z.t === 'trasa' ? nazwa(z.p) : z.t === 'lift' ? z.l.n || 'wyciąg' : z.t === 'osoba' ? Z.imie(z.id) : 'punkt na mapie'); }; }
    el.insertAdjacentHTML('beforeend', '<button class="x" id="zamknij" aria-label="Zamknij">×</button>'); $('#zamknij').onclick = odznacz; return;
  }
  if (NW.aktywna()) return NW.panel(el);
  if (rec || demo) return naZywo();
  el.innerHTML = `<div class="tytul"><h2>La Plagne i Les Arcs</h2>${!PODGLAD && doInstalacji() ? `<button id="jakinst" aria-label="Zainstaluj apkę">${ZNAK}</button>` : ''}</div>
    <p>${PODGLAD ? 'To podgląd: GPS w nim nie działa, ale możesz przejechać dzień pokazowy albo wczytać swój ślad.' : `${S.siec.pistes.filter(p => p.z).length} tras do zaliczenia i ${new Set(S.siec.lifts.filter(l => l.k !== 'taśma').map(l => l.g + l.r)).size} wyciągów. Dotknij trasy, żeby ją poznać.`}</p>
    ${PODGLAD ? '' : '<div class="rzad"><button class="g start" id="start">Zacznij dzień</button></div>'}<div class="rzad pol"><button class="g" id="wczytaj">Wczytaj GPX</button><button class="g ${PODGLAD ? 'start' : ''}" id="pokaz">Dzień pokazowy</button></div>`;
  $('#jakinst') && ($('#jakinst').onclick = pokazInstalacje);
  $('#start') && ($('#start').onclick = startGps); $('#pokaz').onclick = startDemo; $('#wczytaj').onclick = () => $('#plik').click();
}
const podazaj = t => { if (!t) return; ustaw('ja', [punkt([t.lon, t.lat], {})]); if (sledz) map.easeTo({ center: [t.lon, t.lat], zoom: Math.max(map.getZoom(), 13.4), duration: demo ? 420 : 900, easing: x => x, padding: { top: 60, bottom: 230, left: 0, right: 0 } }); };
function naZywo() {
  if (NW.aktywna()) { podazaj(A.teraz(S, (demo || rec).pts)); return NW.ruch(); }
  const el = $('#panel'), zr = demo || rec, t = A.teraz(S, zr.pts), p = ostatnia?.podsum;
  const co = !t ? ['<span class="kr">…</span>', 'Szukam GPS', 'wyjdź pod gołe niebo'] : t.lift ? [`<span class="kr w">${WYC}</span>`, t.lift.n || 'Wyciąg', `na wyciągu, ${Math.round(t.post * 100)}% drogi`] : t.trasa ? [krTrasa(t.trasa), nazwa(t.trasa), t.v < 1 ? 'postój' : 'trasa ' + A.KOLORY[t.trasa.d]] : ['<span class="kr">?</span>', t.v < 1 ? 'Postój' : 'Poza trasą', `${lb(t.alt)} m n.p.m.`];
  if (!el.querySelector('#zywo')) {
    el.innerHTML = `<div id="zywo"></div><div class="rzad">${demo ? '<button class="g" id="tempo"></button><button class="g ciemny" id="dokonca">Od razu cały dzień</button>' : '<button class="g ciemny" id="dokiesz">Do kieszeni</button><button class="g" id="stop">Zakończ dzień</button>'}</div>`;
    if (demo) { $('#tempo').onclick = () => { if (demo.koniec) { wybrany = 'pokaz'; widok('dni'); } else { demo.stoi = !demo.stoi; naZywo(); } }; $('#dokonca').onclick = () => { demo.i = demo.calosc.length; demo.pts = demo.calosc.slice(); demoKoniec(); }; }
    else { $('#dokiesz').onclick = kieszen; $('#stop').onclick = e => { if (e.target.dataset.pewne) return stopGps(); e.target.dataset.pewne = 1; e.target.textContent = 'Na pewno?'; setTimeout(() => { if (e.target.isConnected) { delete e.target.dataset.pewne; e.target.textContent = 'Zakończ dzień'; } }, 3000); }; }
  }
  if (demo) { $('#tempo').textContent = demo.koniec ? 'Zobacz podsumowanie' : demo.stoi ? 'Jedź dalej' : 'Pauza'; $('#dokonca').hidden = !!demo.koniec; }
  $('#zywo').innerHTML = `<div class="teraz">${co[0]}<div><h2>${esc(co[1])}</h2><p>${esc(co[2])}</p></div></div>
    <div class="licz"><div><b>${t ? kmh(t.v) : 0}<small> km/h</small></b>prędkość</div><div><b>${lb(p?.spadek || 0)}<small> m</small></b>w dół</div><div><b>${km(p?.dyst || 0)}<small> km</small></b>zjazdów</div><div><b>${p?.zjazdy || 0}</b>${odm(p?.zjazdy || 0, 'zjazd', 'zjazdy', 'zjazdów')}</div></div>`;
  podazaj(t);
}

// ---- liczenie na bieżąco i dymki ----
let znane = null;
function przelicz(cicho) {
  const zr = demo || rec; if (!zr) return;
  const stare = znane; ostatnia = A.analizuj(S, zr.pts);
  const g = grupy().flatMap(x => x.l).filter(o => o.ma), nw = { o: new Set(g.map(o => o.id)), t: zaliczone() };
  if (stare && !cicho) {
    const t = [...nw.t].filter(i => !stare.t.has(i) && S.siec.pistes[i].z); if (t.length) { const p = S.siec.pistes[t[0]]; dymek(p.n, t.length > 1 ? `zaliczona, i ${t.length - 1} więcej` : 'trasa zaliczona', krTrasa(p)); }
    const n = g.filter(o => !stare.o.has(o.id)); if (n.length) dymek(n[0].n, n.length > 1 ? `osiągnięcie, i ${n.length - 1} więcej` : 'nowe osiągnięcie', `<span class="kr ${n[0].k}">${esc(n[0].z)}</span>`);
  }
  znane = nw; if ($('#kieszen').hidden) { if (zazn?.t !== 'slad') rysujSlad(ostatnia); rysujZaliczone(); }
}

// ---- dzień pokazowy ----
async function startDemo() {
  if (rec) return; const calosc = await (await fetch('data/pokaz.json')).json();
  demo = { k: 'pokaz', calosc, pts: calosc.slice(0, 30), i: 30, stoi: false }; document.body.classList.add('demo'); $('#demo').hidden = false; sledz = true; zazn = null; ustaw('wybor', []); znane = null; przelicz(); panel();
  map.easeTo({ center: calosc[0].slice(1, 3), zoom: 13.6, pitch: trojD ? 58 : 0, duration: 1200 });
  let c = 0; demo.zegar = setInterval(() => { if (!demo || demo.stoi || demo.koniec || document.hidden) return; for (let k = 0; k < 12 && demo.i < calosc.length; k++) demo.pts.push(calosc[demo.i++]); if (++c % 5 === 0) przelicz(); if (wid === 'mapa' && !zazn) naZywo(); if (demo.i >= calosc.length) demoKoniec(); }, 400);
}
function demoKoniec() { if (NW.aktywna()) NW.koniec(); clearInterval(demo.zegar); $('#dymek').textContent = ''; demo.koniec = true; przelicz(true); wybrany = 'pokaz'; widok('dni'); }
function zamknijDemo() { clearInterval(demo?.zegar); demo = null; if (NW.aktywna()) NW.koniec(); ostatnia = null; znane = null; wybrany = null; document.body.classList.remove('demo'); $('#demo').hidden = true; ustaw('ja', []); ustaw('slad', []); rysujZaliczone(); widok('mapa'); caly(); }

// ---- nagrywanie GPS ----
let wid0 = null, blok = null, zapisany = 0, liczony = 0;
const ekran = async () => { try { blok = await navigator.wakeLock?.request('screen'); } catch { blok = null; } };
function sluchaj() {
  wid0 = navigator.geolocation.watchPosition(g => {
    const c = g.coords, t = Date.now(), q = rec.pts.at(-1), n = [t, +c.longitude.toFixed(6), +c.latitude.toFixed(6), Math.round(c.accuracy), c.speed == null || c.speed < 0 ? null : +c.speed.toFixed(1)];
    if (c.accuracy <= 100) Z.gps(n);
    if (q && t - q[0] > 60000 && Math.hypot((n[1] - q[1]) * A.KX, (n[2] - q[2]) * A.KY) > 150) dymek(`Przerwa w GPS: ${mn((t - q[0]) / 1000)}`, 'Uzupełnię wyciąg, jeśli da się go rozpoznać');
    if (q && t - q[0] < 8000 && Math.hypot((n[1] - q[1]) * A.KX, (n[2] - q[2]) * A.KY) < 4) return;
    rec.pts.push(n);
    if (t - zapisany > 5000) { zapisany = t; zapisz('nagranie', rec); }
    if (t - liczony > 8000) { liczony = t; przelicz(); }
    $('#kieszen').hidden ? wid === 'mapa' && !zazn && naZywo() : kinfo();
  }, e => { if (e.code === 1) { dymek('Brak zgody na lokalizację', 'Włącz ją w ustawieniach telefonu dla tej strony'); if (!rec.pts.length) stopGps(true); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
}
async function startGps() {
  if (!navigator.geolocation) return dymek('Ta przeglądarka nie ma GPS');
  rec = { start: Date.now(), pts: [] }; sledz = true; znane = null; ostatnia = null; panel(); sluchaj(); Z.sluch(); NW.nasluch(); await ekran();
  if (!blok) dymek('Ekran może zgasnąć', 'Wyłącz autoblokadę w ustawieniach, bo zablokowany telefon nie nagrywa');
}
async function stopGps(pusty) {
  navigator.geolocation.clearWatch(wid0); if (!Z.nadaje()) { blok?.release?.().catch(() => {}); blok = null; } const r = rec; rec = null; Z.sluch(); NW.nasluch(); ostatnia = null; znane = null; await usun('nagranie');
  if (!pusty && r.pts.length > 20) { await dodaj(r.pts, 'GPS'); } else { if (!pusty) dymek('Za krótki ślad, żeby go zapisać'); panel(); }
  ustaw('ja', []);
}
async function dodaj(pts, zr) { // ten sam dzień z tego samego źródła dokleja się do poprzedniego
  const d = A.dzien(pts[0][0]), k = `dzien-${d}`, st = mem.get(k)?.pts || [], by = new Map(); for (const p of [...st, ...pts]) by.set(p[0], p);
  const nak = st.length && pts[0][0] < st.at(-1)[0] && pts.at(-1)[0] > st[0][0];
  await zapisz(k, { zr, pts: nak ? pts : [...by.values()].sort((a, b) => a[0] - b[0]) }); wyn.delete(k); wybrany = k; rysujZaliczone(); widok('dni');
}
document.addEventListener('visibilitychange', () => { if (!rec) return; if (document.hidden) zapisz('nagranie', rec); else { ekran(); navigator.geolocation.clearWatch(wid0); sluchaj(); } });

// ---- tryb do kieszeni: czarny ekran, dotyk zablokowany, GPS działa dalej ----
const kinfo = () => { const p = ostatnia?.podsum; $('#kzegar').textContent = new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }); $('#kinfo').textContent = p ? `${lb(p.spadek)} m w dół, ${p.zjazdy} ${odm(p.zjazdy, 'zjazd', 'zjazdy', 'zjazdów')}` : 'Nagrywam'; };
let kz = null; function kieszen() { $('#kieszen').hidden = false; $('#mapa').hidden = true; kinfo(); kz = setInterval(kinfo, 10000); }
{ const b = $('#kodblok'); let t = null; const stop = () => { clearTimeout(t); b.classList.remove('trzyma'); }; const st = e => { e.preventDefault(); b.classList.add('trzyma'); t = setTimeout(() => { stop(); clearInterval(kz); $('#kieszen').hidden = true; $('#mapa').hidden = false; map.resize(); przelicz(); panel(); }, 1200); }; b.addEventListener('pointerdown', st); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, stop); b.addEventListener('contextmenu', e => e.preventDefault()); }

// ---- pliki GPX ----
$('#plik').onchange = async e => {
  let ile = 0, poza = 0, bez = 0; const f = [...e.target.files]; e.target.value = '';
  for (const p of f) {
    const x = new DOMParser().parseFromString(await p.text(), 'application/xml'), dni = new Map();
    const w = [...x.getElementsByTagNameNS('*', 'trkpt')]; let zCzasem = 0, wGr = 0;
    for (const q of w) {
      const t = Date.parse(q.getElementsByTagNameNS('*', 'time')[0]?.textContent), la = +q.getAttribute('lat'), lo = +q.getAttribute('lon'); if (!t) continue; zCzasem++;
      if (lo < 6.6 || lo > 6.9 || la < 45.45 || la > 45.637) continue; wGr++;
      const sp = parseFloat(q.getElementsByTagNameNS('*', 'speed')[0]?.textContent), d = A.dzien(t); (dni.get(d) || dni.set(d, []).get(d)).push([t, lo, la, 8, isFinite(sp) && sp >= 0 ? sp : null]);
    }
    if (!zCzasem) { bez++; continue; } if (!wGr) { poza++; continue; }
    for (const pts of dni.values()) if (pts.length > 20) { if (demo) zamknijDemo(); await dodaj(pts.sort((a, b) => a[0] - b[0]), 'GPX'); ile++; }
  }
  if (ile) dymek(ile === 1 ? 'Dzień wczytany' : `Wczytane dni: ${ile}`); else dymek('Nic nie wczytałem', bez ? 'W pliku nie ma punktów z czasem' : poza ? 'Ślad jest poza La Plagne i Les Arcs' : 'Ślad jest za krótki');
};

// ---- widoki ----
let jazda = 'dni'; // „Jazda” ma dwa taby: dni i osiag
function widok(w) {
  if (w === 'jazda') w = jazda; const J = w === 'dni' || w === 'osiag'; if (J) jazda = w;
  wid = w; document.querySelectorAll('#nawig button').forEach(b => b.dataset.w === (J ? 'jazda' : w) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const el = $('#widok'); document.body.classList.toggle('lista-w', w !== 'mapa'); el.hidden = w === 'mapa'; if (w !== 'mapa') { ({ dni: wDni, osiag: wOsiag, trasy: wTrasy, pogoda: PG.widok, znajomi: Z.widok })[w](el); if (J) tabyJazdy(el); el.scrollTop = 0; } panel();
}
function tabyJazdy(el) {
  const dzien = wid === 'dni' && wybrany; el.insertAdjacentHTML('afterbegin', `${dzien ? '' : '<h1>Jazda</h1>'}<div class="taby" role="tablist">${[['dni', 'Dni na nartach'], ['osiag', 'Osiągnięcia']].map(([k, n]) => `<button role="tab" data-j="${k}" aria-selected="${wid === k}">${n}</button>`).join('')}</div>`);
  el.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { if (b.dataset.j === 'dni' && wid === 'dni' && !demo) wybrany = null; widok(b.dataset.j); });
}
const figury = (p) => `<div class="fig"><div><b>${lb(p.spadek)}<small> m</small></b>w dół</div><div><b>${km(p.dyst)}<small> km</small></b>zjazdów</div><div><b>${p.zjazdy}</b>${odm(p.zjazdy, 'zjazd', 'zjazdy', 'zjazdów')}</div><div><b>${kmh(p.vmax)}<small> km/h</small></b>najszybciej</div><div><b>${lb(p.hi)}<small> m</small></b>najwyżej</div><div><b>${mn(p.ruch)}</b>w ruchu</div></div>`;
function wDni(el) {
  const k = demo ? ['pokaz'] : kluczeDni(); if (wybrany && !k.includes(wybrany)) wybrany = null;
  if (wybrany) return wDzien(el, wybrany);
  if (!k.length) { el.innerHTML = `<p class="pod">Tu pojawi się każdy dzień: zjazdy, wyciągi i profil wysokości.</p><div class="rzad"><button class="g start" id="d1">Zobacz dzień pokazowy</button><button class="g" id="d2">Wczytaj GPX</button></div>
    <p class="uwaga">Masz ślady w Slopes? Otwórz tam nagranie z dziennika, wybierz trzy kropki, „Export As” i „GPX File”, a potem wczytaj plik tutaj.</p>`; $('#d1').onclick = () => { widok('mapa'); startDemo(); }; $('#d2').onclick = () => $('#plik').click(); return; }
  const P = k.map(x => dzienWynik(x).podsum), s = f => P.reduce((a, p) => a + f(p), 0);
  el.innerHTML = `<p class="pod">${k.length} ${odm(k.length, 'dzień', 'dni', 'dni')}, razem ${lb(s(p => p.spadek))} m w dół i ${km(s(p => p.dyst))} km zjazdów</p><div class="lista">${k.map((x, i) => `<button class="poz" data-k="${esc(x)}"><span class="kr n">${+P[i].dzien.slice(8)}</span><span><b>${esc(datPl(P[i].dzien))}</b><small>${P[i].zjazdy} ${odm(P[i].zjazdy, 'zjazd', 'zjazdy', 'zjazdów')}, ${km(P[i].dyst)} km</small></span><span class="pr"><b>${lb(P[i].spadek)} m</b></span></button>`).join('')}</div><div class="rzad"><button class="g" id="d2">Wczytaj GPX</button></div>`;
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { wybrany = b.dataset.k; widok('dni'); }); $('#d2').onclick = () => $('#plik').click();
}
function wDzien(el, k) {
  const w = dzienWynik(k), p = w.podsum, L = id => S.siec.lifts.find(l => l.id === id); let n = 0;
  const dz = w.el.some(e => e.dziura);
  el.innerHTML = `${demo ? '' : '<button class="g maly" id="wroc" style="margin-bottom:14px">Wszystkie dni</button>'}<h1>${esc(p.dzien ? datPl(p.dzien) : 'Pusty dzień')}</h1><p class="pod">${p.t0 ? `${A.godz(p.t0)}–${A.godz(p.t1)}, ` : ''}${p.ileWyc} ${odm(p.ileWyc, 'wjazd', 'wjazdy', 'wjazdów')}, ${p.trasy.filter(i => S.siec.pistes[i].z).length} zaliczonych tras</p>
    <svg id="profil" role="img" aria-label="Profil wysokości dnia"></svg>${figury(p)}
    <div class="rzad"><button class="g start" id="namape">Pokaż na mapie</button>${PODGLAD || demo ? '' : '<button class="g" id="eksp">Zapisz GPX</button><button class="g" id="kasuj">Usuń dzień</button>'}</div>
    ${dz ? '<p class="uwaga">Ślad ma przerwy, więc dystans i metry mogą być trochę zaniżone.</p>' : ''}
    <h2>Przebieg dnia</h2><div class="lista">${w.el.map((e, i) => {
    if (e.typ === 'wyciag') { const l = L(e.id); return `<div class="poz wy"><span class="kr w">${WYC}</span><span><b>${esc(l?.n || 'Wyciąg spoza listy')}</b></span><span class="pr"><small>${A.godz(e.t0)}, ${e.wzrost ? '+' + lb(e.wzrost) + ' m' : 'w dół'}</small></span></div>`; }
    n++; const T = e.trasy.map(t => S.siec.pistes[t.id]), gl = e.trasy.length ? S.siec.pistes[[...e.trasy].sort((a, b) => b.m - a.m)[0].id] : null, naz = [...new Set(T.filter(t => t.n).map(t => t.n))];
    return `<button class="poz" data-i="${i}"><span class="kr ${gl?.d || ''}">${n}</span><span><b>${esc(naz.slice(0, 3).join(', ') || 'Zjazd poza trasami')}${naz.length > 3 ? ` +${naz.length - 3}` : ''}</b><small>${A.godz(e.t0)}, ${km(e.dyst)} km, ${mn((e.t1 - e.t0) / 1000)}, do ${kmh(e.vmax)} km/h</small></span><span class="pr"><b>−${lb(e.spadek)} m</b></span></button>`; }).join('') || '<p class="pod">Nie znalazłem w tym śladzie zjazdów.</p>'}</div>`;
  $('#wroc') && ($('#wroc').onclick = () => { wybrany = null; widok('dni'); });
  $('#namape').onclick = () => { zazn = { t: 'slad', p }; ustaw('wybor', []); widok('mapa'); rysujSlad(w); sledz = false; ustaw('ja', []); dopasuj(w.P.map(q => [q.lon, q.lat])); };
  el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const e = w.el[+b.dataset.i]; zazn = { t: 'slad', e, n: b.querySelector('.kr').textContent }; ustaw('wybor', []); ustaw('ja', []); widok('mapa'); rysujSlad({ P: w.P, el: [e] }); sledz = false; dopasuj(w.P.slice(e.i0, e.i1 + 1).map(q => [q.lon, q.lat])); });
  if ($('#eksp')) $('#eksp').onclick = async () => { const f = new File([A.gpx(mem.get(k).pts, 'Narty ' + p.dzien)], `narty-${p.dzien}.gpx`, { type: 'application/gpx+xml' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch {} } else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } };
  if ($('#kasuj')) $('#kasuj').onclick = async e => { if (!e.target.dataset.pewne) { e.target.dataset.pewne = 1; e.target.textContent = 'Na pewno usunąć?'; return; } await usun(k); wyn.delete(k); wybrany = null; rysujSlad(null); rysujZaliczone(); widok('dni'); };
  profil(w);
}
function profil(w) {
  const s = $('#profil'), W = s.clientWidth, H = 190, P = w.P; if (P.length < 2) return s.remove();
  const t0 = P[0].t, t1 = P.at(-1).t, as = P.map(p => p.a), lo = Math.floor(Math.min(...as) / 500) * 500, hi = Math.ceil(Math.max(...as) / 500) * 500, X = t => 44 + (W - 48) * (t - t0) / (t1 - t0), Y = a => 8 + (H - 32) * (hi - a) / (hi - lo);
  let o = ''; for (let a = lo; a <= hi; a += 500) o += `<path d="M44 ${Y(a)}H${W}" stroke="#dfe5ea" stroke-width="1"/><text x="0" y="${Y(a) + 4}">${lb(a)}</text>`;
  const d = (a, b) => { const kr = Math.max(1, Math.floor((b - a) / 160)); let q = ''; for (let i = a; i <= b; i += kr) q += `${q ? 'L' : 'M'}${X(P[i].t).toFixed(1)} ${Y(P[i].a).toFixed(1)}`; return q; };
  o += `<path d="${d(0, P.length - 1)}" stroke="#c0c9d0" stroke-width="2"/>`;
  for (const e of w.el) if (e.typ === 'zjazd') { const g = e.trasy.length ? S.siec.pistes[[...e.trasy].sort((a, b) => b.m - a.m)[0].id].d : 'l'; o += `<path d="${d(e.i0, e.i1)}" stroke="var(--${g})"/>`; }
  for (let t = Math.ceil(t0 / 36e5) * 36e5, k = Math.ceil((t1 - t0) / 36e5 / (W / 70)); t < t1; t += 36e5 * k) if (X(t) < W - 30) o += `<text x="${X(t)}" y="${H - 4}" text-anchor="middle">${A.godz(t)}</text>`;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.innerHTML = o;
}
function wOsiag(el) {
  const g = grupy(), w = g.flatMap(x => x.l), n = w.filter(o => o.ma).length, j = (o, v) => o.j === 'km' ? km(v) : lb(Math.min(v, 1e9));
  el.innerHTML = `<p class="pod">Zdobyte ${n} z ${w.length}${demo ? ' w dniu pokazowym' : ''}</p><div class="filtr swipe" id="osf">${[['', 'Wszystkie'], ['+', `Zrobione (${n})`], ...g.map(x => [x.gr, x.gr])].map(([k, t]) => `<button data-o="${esc(k)}" aria-pressed="${filtr.os === k}">${esc(t)}</button>`).join('')}</div>${filtr.os === '+' && !n ? '<p class="uwaga">Jeszcze nic tu nie ma. Pierwsze osiągnięcie wpadnie po pierwszym zjeździe.</p>' : ''}${g.map(x => ({ ...x, l: x.l.filter(o => filtr.os !== '+' || o.ma) })).filter(x => x.l.length && (!filtr.os || filtr.os === '+' || filtr.os === x.gr)).map(x => `<h2>${x.gr}</h2><div class="odzn">${x.l.map(o => `<div class="odz ${o.ma ? '' : 'nie'}" style="--p:${Math.min(100, 100 * o.v / o.cel)}%"><span class="kr ${o.k}">${esc(o.z)}</span><b>${esc(o.n)}</b><small>${esc(o.o)}</small><small class="kiedy">${o.ma ? esc(new Date(o.kiedy + 'T12:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })) : o.cel > 1 ? `${j(o, o.v)} / ${j(o, o.cel)}${o.j ? ' ' + o.j : ''}` : ''}</small></div>`).join('')}</div>`).join('')}`;
  const f = $('#osf'); f.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { filtr.os = filtr.os === b.dataset.o ? '' : b.dataset.o; const x = f.scrollLeft; widok('osiag'); const n = $('#osf'), a = n.querySelector('[aria-pressed=true]'); n.scrollLeft = x; if (a) n.scrollLeft = Math.min(Math.max(x, a.offsetLeft + a.offsetWidth + 16 - n.clientWidth), a.offsetLeft - 16); });
}
function wTrasy(el) {
  const ma = zaliczone(), w = S.siec.pistes.filter(p => p.z && p.r === filtr.r);
  el.innerHTML = `<h1>Trasy</h1><p class="pod" id="tile"></p><div class="filtr">${[['plagne', 'La Plagne'], ['arcs', 'Les Arcs']].map(([r, n]) => `<button data-r="${r}" aria-pressed="${filtr.r === r}">${n}</button>`).join('')}${swiezy() ? `<button id="fotw" aria-pressed="${filtr.otw}">Otwarte</button>` : ''}<button id="ful" aria-label="Tylko ulubione" aria-pressed="${filtr.ul}">${GW}</button></div>
    <div class="filtr">${['z', 'n', 'c', 'k'].map(d => `<button data-d="${d}" aria-pressed="${filtr.d === d}"><i style="background:var(--${d});${d === 'k' ? 'box-shadow:0 0 0 1px #fff' : ''}"></i>${w.filter(p => p.d === d && ma.has(p.id)).length}/${w.filter(p => p.d === d).length}</button>`).join('')}</div>
    <input id="szukaj" type="search" placeholder="Szukaj trasy" aria-label="Szukaj trasy" value="${esc(filtr.q)}"><div class="lista" id="tl"></div>`;
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const wUl = () => [...new Map(S.siec.pistes.filter(p => p.n && p.r === filtr.r && ulub.has(klucz(p))).sort((a, b) => !!a.z - !!b.z || a.len - b.len).map(p => [klucz(p), p])).values()];
  const lista = () => { const l = (filtr.ul ? wUl() : w).filter(p => (!filtr.d || p.d === filtr.d) && (!filtr.otw || !swiezy() || 'oc'.includes(stTrasy(p) || '-')) && norm(p.n).includes(norm(filtr.q))).sort((a, b) => a.n.localeCompare(b.n, 'fr'));
    $('#tile').textContent = `Zaliczone ${w.filter(p => ma.has(p.id)).length} z ${w.length}. Trasa się liczy, gdy przejedziesz co najmniej 60% jej wysokości.${swiezy() ? ` Zamknięte: ${w.filter(p => stTrasy(p) === 'z').length} (stan z ${stanZ()}).` : ''}`;
    $('#tl').innerHTML = l.map(p => `<button class="poz" data-t="${p.id}">${krTrasa(p)}<span><b>${esc(p.n)}</b><small>${km(p.len)} km, ${lb(p.hi - p.lo)} m w dół</small></span>${ulub.has(klucz(p)) ? `<span class="zl" role="img" aria-label="ulubiona">${GW}</span>` : ''}${stTrasy(p) === 'z' ? `<span class="pr zamk">${ZAK}zamknięta</span>` : ''}${ma.has(p.id) ? '<span class="pr ptak">zaliczona</span>' : ''}</button>`).join('') || `<p class="pod">${filtr.ul && !wUl().length ? 'Nie masz tu jeszcze ulubionych. Wybierz trasę i dotknij gwiazdki obok jej nazwy.' : 'Nie ma takiej trasy.'}</p>`; $('#tl').querySelectorAll('[data-t]').forEach(b => b.onclick = () => pokazTrase(+b.dataset.t)); };
  $('#fotw') && ($('#fotw').onclick = () => { filtr.otw = !filtr.otw; $('#fotw').setAttribute('aria-pressed', filtr.otw); lista(); });
  $('#ful').onclick = () => { filtr.ul = !filtr.ul; $('#ful').setAttribute('aria-pressed', filtr.ul); lista(); };
  lista(); $('#szukaj').oninput = e => { filtr.q = e.target.value; lista(); };
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { filtr.r = b.dataset.r; wTrasy(el); }); el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { filtr.d = filtr.d === b.dataset.d ? '' : b.dataset.d; wTrasy(el); });
}

// ---- znajomi ----
const Z = ekipa({ $, esc, dymek, odm, PODGLAD, mem, zapisz, usun, ekran, ustaw, widok, panel, S: () => S, map: () => map, rec: () => rec, wid: () => wid, zazn: () => zazn, odswiez: () => { if (zazn?.t === 'osoba') odznacz(); if (wid === 'znajomi') widok('znajomi'); },
  pokazOsobe: (id, c) => { zazn = { t: 'osoba', id }; ustaw('wybor', []); sledz = false; widok('mapa'); map.easeTo({ center: c, zoom: Math.max(map.getZoom(), 13.8), padding: { top: 90, bottom: 230, left: 0, right: 0 }, duration: 900 }); } });

// ---- nawigacja ----
const dzisStan = () => stan && A.dzien(stan.czas) === A.dzien(Date.now());
const PG = pogoda({ $, esc, PODGLAD, wid: () => wid });
const NW = nawigacja({ $, esc, lb, km, mn, odm, dymek, nazwa, krTrasa, WYC, ustaw, dopasuj, panel, ekran, S: () => S, pts: () => (demo || rec)?.pts, nadaje: () => Z.nadaje(), wolna: () => { sledz = false; }, pokaz: () => widok('mapa'), odswiez: () => { if (wid === 'mapa' && !zazn) panel(); },
  zamkTrasa: id => dzisStan() && stTrasy(S.siec.pistes[id]) === 'z', zamkLift: i => dzisStan() && stLiftu(S.siec.lifts[i]) === 'z' });

// ---- start ----
document.querySelectorAll('#nawig button').forEach(b => b.onclick = () => { if (b.dataset.w === 'jazda' && wid === 'dni' && !demo) wybrany = null; widok(b.dataset.w); });
$('#demokoniec').onclick = zamknijDemo;
$('#bcalosc').onclick = () => { sledz = false; caly(); };
$('#bodkryj').onclick = () => {
  odkryj = !odkryj; pamZ('sztruks-odkryj', odkryj); rysujOdkryj();
  if (!odkryj) dymek('Wszystkie trasy jednakowo'); else dymek('Wyróżniam trasy do odkrycia', zaliczone().size ? 'Przejechane są bledsze i mają szary znaczek' : 'Zbledną, gdy przejedziesz pierwszą');
};
$('#bdom').onclick = () => { sledz = false; map.easeTo({ center: S.siec.places.find(m => m.n === 'Plagne Montalbert').c, zoom: 14.2, padding: { top: 60, bottom: 230, left: 0, right: 0 }, duration: 1200 }); };
$('#bzamk').onclick = () => {
  zakryj = !zakryj; pamZ('sztruks-zakryj', zakryj); rysujOdkryj();
  if (!zakryj) dymek('Zamknięte trasy w pełnym kolorze'); else dymek('Zamknięte trasy przykryte', !swiezy() ? 'Nie mam jeszcze dzisiejszego stanu z ośrodków' : `Blade prążki, stan z ${stanZ()}`);
};
$('#bulub').onclick = () => {
  zlote = !zlote; pamZ('sztruks-zlote', zlote); rysujOdkryj();
  if (!zlote) dymek('Ulubione bez podświetlenia'); else dymek('Podświetlam ulubione trasy na złoto', ulub.size ? '' : 'Najpierw wybierz trasę i dotknij gwiazdki obok jej nazwy');
};
$('#bmgla').onclick = () => {
  mglaJest = !mglaJest; pamZ('sztruks-mgla', mglaJest); rysujMgle(); if (!mglaJest) return dymek('Cała mapa odsłonięta');
  const p = MG.procent(); dymek('Odkrywanie mapy', p ? `Odsłonięte ${p < 1 ? 'poniżej 1' : Math.round(p)}% długości tras` : 'Mapa odsłoni się tam, gdzie pojeździsz z włączonym „Zacznij dzień”');
};
$('#bja').onclick = () => { sledz = true; if (rec || demo) naZywo(); };
$('#b3d').onclick = e => { trojD = !trojD; e.target.textContent = trojD ? '2D' : '3D'; e.target.setAttribute('aria-pressed', trojD); map.setTerrain(trojD ? { source: 'teren', exaggeration: 1.25 } : null); map.easeTo({ pitch: trojD ? 55 : 0, bearing: trojD ? map.getBearing() : 0, duration: 700 }); };
try {
  const J = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); };
  const [siec, wys] = await Promise.all([J('data/siec.json'), J('data/wysokosci.json'), wczytaj(), document.fonts.load('16px "Barlow Bold"', 'ąA'), document.fonts.load('700 16px Barlow', 'ąA'), document.fonts.load('500 16px Barlow', 'ąA')]);
  S = A.przygotuj(siec, wys); G = A.osiagniecia(S);
  await budujMape(); rysujOdkryj(); rysujZaliczone(); rysujUlub(); panel(); caly(0); document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
  const nag = mem.get('nagranie'); // apka padła albo odświeżyła się w trakcie dnia
  if (nag?.pts?.length) { if (A.dzien(Date.now()) === A.dzien(nag.pts[0][0]) && !PODGLAD) { rec = nag; przelicz(true); panel(); sluchaj(); ekran(); dymek('Nagrywam dalej', 'Wczytałem ślad z dzisiaj'); } else { await usun('nagranie'); if (nag.pts.length > 20) await dodaj(nag.pts, 'GPS'); } }
  Z.start(); pobierzStan(); if (!PODGLAD) instalacja(() => { if (wid === 'mapa' && !zazn && !rec && !demo) panel(); }, /[?&]test(?!-inst)/.test(location.search));
  $('#ladowanie').style.opacity = 0; setTimeout(() => $('#ladowanie').remove(), 500);
} catch (e) { console.error(e); $('#ladtxt').textContent = 'Mapa się nie wczytała. Odśwież stronę.'; }
if (/[?&]test/.test(location.search)) self.__t = { get S() { return S; }, get map() { return map; }, get rec() { return rec; }, get ost() { return ostatnia; }, get nw() { return NW.stan(); }, mem };
// iOS potrafi zostawić stronę przesuniętą po schowaniu klawiatury, a wtedy góra jest ucięta
addEventListener('focusout', () => setTimeout(() => { if (!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) scrollTo(0, 0); }, 60));
