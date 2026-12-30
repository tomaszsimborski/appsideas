// Silnik: z punktów GPS robi zjazdy, wyciągi, zaliczone trasy i osiągnięcia.
// Bez DOM-u, więc te same funkcje sprawdza test w Node.
// Punkt: [czas ms, lon, lat, dokładność m, prędkość m/s albo null]
export const KX = 111320 * Math.cos(45.55 * Math.PI / 180), KY = 111195;
export const KOLORY = { z: 'zielona', n: 'niebieska', c: 'czerwona', k: 'czarna', f: 'nieratrakowana', l: 'łącznik' };
const hyp = Math.hypot;

export function przygotuj(siec, wys) {
  const bin = atob(wys.b), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const H = new Int16Array(u8.buffer), { x0, y0, dx, dy, nx, ny } = wys;
  const alt = (lon, lat) => {
    const x = Math.min(nx - 1.001, Math.max(0, (lon - x0) / dx)), y = Math.min(ny - 1.001, Math.max(0, (lat - y0) / dy));
    const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * nx + i;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + nx] * (1 - u) + H[k + nx + 1] * u) * v;
  };
  const X = lon => (lon - 6.6) * KX, Y = lat => (lat - 45.45) * KY;
  const lifty = siec.lifts.filter(l => l.len >= 100).map(l => {
    const p = l.c.map(c => [X(c[0]), Y(c[1])]), s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return { l, p, s, L: s.at(-1), b: [Math.min(...xs) - 110, Math.min(...ys) - 110, Math.max(...xs) + 110, Math.max(...ys) + 110], dol: l.k === 'gondola' || l.k === 'kolej' };
  });
  // próbki tras co 20 m w siatce 40 m; koszyk = pas 10 m wysokości (na płaskich: 25 m długości)
  const siatka = new Map(), kosze = [];
  siec.pistes.forEach((p, pi) => {
    const pion = p.hi - p.lo >= 40, all = new Set(); let off = 0;
    for (const seg of p.s) {
      let run = 0;
      for (let i = 1; i < seg.length; i++) {
        const ax = X(seg[i - 1][0]), ay = Y(seg[i - 1][1]), bx = X(seg[i][0]), by = Y(seg[i][1]), d = hyp(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 20));
        for (let k = 0; k < n; k++) {
          const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
          const b = pion ? Math.floor(alt(x / KX + 6.6, y / KY + 45.45) / 10) : off + Math.floor((run + d * k / n) / 25);
          all.add(b);
          const key = Math.floor(x / 40) * 4096 + Math.floor(y / 40);
          (siatka.get(key) || siatka.set(key, []).get(key)).push([x, y, pi, b]);
        }
        run += d;
      }
      off += Math.ceil(run / 25) + 1;
    }
    kosze[pi] = all.size;
  });
  return { siec, alt, X, Y, odXY: (x, y) => [x / KX + 6.6, y / KY + 45.45], lifty, siatka, kosze, miejsca: siec.places.map(m => ({ n: m.n, x: X(m.c[0]), y: Y(m.c[1]) })) };
}

function rzut(L, x, y) { // [odległość od linii, metr wzdłuż linii]
  let bd = 1e9, bs = 0;
  for (let i = 1; i < L.p.length; i++) {
    const [ax, ay] = L.p[i - 1], [bx, by] = L.p[i], vx = bx - ax, vy = by - ay, n = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / n)), d = hyp(x - ax - t * vx, y - ay - t * vy);
    if (d < bd) { bd = d; bs = L.s[i - 1] + t * Math.sqrt(n); }
  }
  return [bd, bs];
}

function trasyPrzy(S, x, y, r) { // najbliższa próbka każdej trasy w promieniu r
  const gx = Math.floor(x / 40), gy = Math.floor(y / 40), best = new Map();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of S.siatka.get((gx + i) * 4096 + gy + j) || []) {
    const d = hyp(q[0] - x, q[1] - y); if (d > r) continue;
    const b = best.get(q[2]); if (!b || d < b[0]) best.set(q[2], [d, q[3]]);
  }
  return best;
}

export function oczysc(S, pts) {
  const out = [];
  for (const p of pts) {
    if (!(p[3] <= 80) || !isFinite(p[1]) || !isFinite(p[2])) continue;
    const x = S.X(p[1]), y = S.Y(p[2]), q = out.at(-1);
    if (q) {
      const dt = (p[0] - q.t) / 1000; if (dt <= 0) continue;
      if (dt < 30 && hyp(x - q.x, y - q.y) / dt > 50) continue; // skok GPS
    }
    out.push({ t: p[0], x, y, lon: p[1], lat: p[2], a: S.alt(p[1], p[2]), acc: p[3], v: p[4] });
  }
  // słaby sygnał: uśrednij pozycję z sąsiednich sekund, tym szerzej, im gorsza dokładność
  return out.map((p, i) => {
    const T = Math.min(7000, (p.acc - 6) * 350); if (T < 1500) return p;
    let sx = 0, sy = 0, n = 0;
    for (let j = i; j >= 0 && p.t - out[j].t <= T && i - j <= 7; j--) { sx += out[j].x; sy += out[j].y; n++; }
    for (let j = i + 1; j < out.length && out[j].t - p.t <= T && j - i <= 7; j++) { sx += out[j].x; sy += out[j].y; n++; }
    const x = sx / n, y = sy / n; return { ...p, x, y, a: S.alt(x / KX + 6.6, y / KY + 45.45) };
  });
}

function przejazdy(S, P) {
  const kand = [];
  for (const L of S.lifty) for (const wDol of L.dol ? [false, true] : [false]) {
    let s = -1, max = 0, poza = 0, sum = 0, n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], wBox = p.x > L.b[0] && p.x < L.b[2] && p.y > L.b[1] && p.y < L.b[3];
      if (!wBox) { if (s >= 0 && ++poza > 3) s = -1; continue; }
      let [d, m] = rzut(L, p.x, p.y); if (wDol) m = L.L - m;
      const pr = Math.min(70, L.L * .2);
      if (m < pr && d < 60) { s = i; max = m; poza = sum = n = 0; continue; }
      if (s < 0) continue;
      const tol = wDol ? 25 + Math.min(p.acc, 30) / 3 : 35 + Math.min(p.acc, 40) / 2;
      if (L.L - m < pr && d < 60) {
        const sek = (p.t - P[s].t) / 1000, sr = L.L / sek;
        // w dół bez śladu po drodze zaliczamy tylko kolej; gondolę trzeba widzieć na linie
        if (sr < 14 && sr > .4 && (!wDol || n >= 5 || L.l.k === 'kolej')) kand.push({ L, wDol, i0: s, i1: i, d: n ? sum / n : 25, n });
        s = -1; continue;
      }
      if (m < max - 80) { s = -1; continue; }
      if (d > tol) { if (++poza > 3) s = -1; continue; }
      poza = 0; max = Math.max(max, m); sum += d; n++;
    }
  }
  kand.sort((a, b) => a.d - Math.min(20, a.L.L / 100) - b.d + Math.min(20, b.L.L / 100));
  const wyb = [];
  for (const k of kand) if (!wyb.some(w => k.i0 < w.i1 && k.i1 > w.i0)) wyb.push(k);
  wyb.sort((a, b) => a.i0 - b.i0);
  // dociągnij koniec do górnej stacji
  wyb.forEach((k, n) => { const kon = wyb[n + 1]?.i0 ?? P.length - 1, m = i => { const q = rzut(k.L, P[i].x, P[i].y); return q[0] < 60 ? (k.wDol ? k.L.L - q[1] : q[1]) : -1; }; while (k.i1 < kon && m(k.i1 + 1) > m(k.i1) + 1) k.i1++; });
  return wyb;
}

function nogi(P, i0, i1) { // odcinki w górę i w dół z progiem 40 m
  const out = []; let lo = i0, hi = i0, st = i0, kier = 0;
  for (let i = i0; i <= i1; i++) {
    if (P[i].a < P[lo].a) lo = i;
    if (P[i].a > P[hi].a) hi = i;
    if (kier >= 0 && P[hi].a - P[i].a > 40) { if (hi > st && kier > 0) out.push([st, hi, 1]); st = hi; kier = -1; lo = i; }
    else if (kier <= 0 && P[i].a - P[lo].a > 40) { if (lo > st && kier < 0) out.push([st, lo, -1]); st = lo; kier = 1; hi = i; }
  }
  if (kier) out.push([st, kier > 0 ? hi : lo, kier]);
  return out;
}

function zjazd(S, P, i0, i1, pokryte) {
  const v = i => hyp(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y) / Math.max(.5, (P[i + 1].t - P[i].t) / 1000);
  while (i0 < i1 - 1 && v(i0) < 1.2) i0++;
  while (i1 > i0 + 1 && v(i1 - 1) < 1.2) i1--;
  let dyst = 0, ruch = 0, dziura = false, q = P[i0]; const vs = [];
  for (let i = i0 + 1; i <= i1; i++) {
    const p = P[i], dt = (p.t - P[i - 1].t) / 1000, dd = hyp(p.x - P[i - 1].x, p.y - P[i - 1].y);
    if (dt > 45 && dd > 150) dziura = true;
    if (dd / Math.max(dt, .5) > 1) ruch += dt;
    const e = hyp(p.x - q.x, p.y - q.y); if (e > 8 || i === i1) { dyst += e; q = p; }
    if (p.v != null && p.v >= 0) vs.push(p.v);
    else { let j = i; while (j > i0 && p.t - P[j].t < 4000) j--; const T = (p.t - P[j].t) / 1000; vs.push(T >= 2 && T < 12 ? hyp(p.x - P[j].x, p.y - P[j].y) / T : 0); }
  }
  let vmax = 0; // mediana z 5, żeby jeden skok GPS nie dał rekordu
  for (let i = 0; i < vs.length; i++) { const w = vs.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b); vmax = Math.max(vmax, w[w.length >> 1]); }
  // dopasowanie do tras
  const udz = new Map(); let teraz = -1;
  for (let i = i0; i <= i1; i++) {
    const p = P[i], a = P[Math.max(i0, i - 1)], dd = hyp(p.x - a.x, p.y - a.y), n = (p.t - a.t) < 20000 ? Math.max(1, Math.ceil(dd / 15)) : 1;
    for (let k = 1; k <= n; k++) {
      const m = trasyPrzy(S, a.x + (p.x - a.x) * k / n, a.y + (p.y - a.y) * k / n, 32);
      if (!m.size) { teraz = -1; continue; }
      let b = -1, bd = 1e9;
      for (const [id, [d]] of m) { const w = d - (id === teraz ? 9 : 0) - (S.siec.pistes[id].n ? 4 : 0); if (w < bd) { bd = w; b = id; } }
      teraz = b;
      for (const [id, [d, kosz]] of m) if (id === b || d < 13) (pokryte.get(id) || pokryte.set(id, new Set()).get(id)).add(kosz);
      const u = udz.get(b) || udz.set(b, { id: b, m: 0, o: udz.size }).get(b); u.m += dd / n;
    }
  }
  const trasy = [...udz.values()].filter(u => u.m >= Math.min(150, dyst * .3)).sort((a, b) => a.o - b.o).map(u => ({ id: u.id, m: Math.round(u.m) }));
  let spadek = 0, w = P[i0].a, nis = w;
  for (let i = i0; i <= i1; i++) { const a = P[i].a; if (a < nis) nis = a; if (a > nis + 8 || i === i1) { spadek += w - nis; w = nis = a; } }
  return { typ: 'zjazd', i0, i1, t0: P[i0].t, t1: P[i1].t, dyst: Math.round(dyst), ruch: Math.round(ruch), spadek: Math.round(Math.max(0, spadek)), vmax, od: Math.round(P[i0].a), do: Math.round(P[i1].a), trasy, dziura };
}

export function analizuj(S, pts) {
  const P = oczysc(S, pts), el = [], pokryte = new Map();
  if (P.length < 2) return { P, el, podsum: podsumuj(S, P, el, pokryte) };
  const lp = przejazdy(S, P); let od = 0;
  const miedzy = (a, b) => {
    for (const [s, e, k] of b - a > 1 || (b > a && Math.abs(P[b].a - P[a].a) > 40) ? nogi(P, a, b) : []) {
      if (k > 0) { if (P[e].a - P[s].a >= 60) el.push({ typ: 'wyciag', id: null, i0: s, i1: e, t0: P[s].t, t1: P[e].t, wzrost: Math.round(P[e].a - P[s].a) }); }
      else { const z = zjazd(S, P, s, e, pokryte); if (z.spadek >= 40 && z.dyst >= 200) el.push(z); }
    }
  };
  for (const k of lp) {
    miedzy(od, k.i0);
    const { l } = k.L;
    el.push({ typ: 'wyciag', id: l.id, wDol: k.wDol, i0: k.i0, i1: k.i1, t0: P[k.i0].t, t1: P[k.i1].t, wzrost: k.wDol ? 0 : Math.abs(l.a1 - l.a0) });
    od = k.i1;
  }
  miedzy(od, P.length - 1);
  return { P, el, podsum: podsumuj(S, P, el, pokryte) };
}

const GODZ = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false });
const DZIEN = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
export const godz = t => GODZ.format(t), dzien = t => DZIEN.format(t);
const minuty = t => { const [h, m] = godz(t).split(':'); return h * 60 + +m; };

function podsumuj(S, P, el, pokryte) {
  const zj = el.filter(e => e.typ === 'zjazd'), wy = el.filter(e => e.typ === 'wyciag'), sum = (a, f) => a.reduce((s, e) => s + f(e), 0);
  const trasy = []; for (const [id, k] of pokryte) if (k.size / S.kosze[id] >= .6) trasy.push(id);
  const miejsca = new Set(); for (let i = 0; i < P.length; i += 3) for (const m of S.miejsca) if (hyp(m.x - P[i].x, m.y - P[i].y) < 300) miejsca.add(m.n);
  const L = id => S.siec.lifts.find(l => l.id === id);
  const znane = wy.filter(w => w.id);
  return {
    dzien: P.length ? dzien(P[0].t) : null, t0: P[0]?.t, t1: P.at(-1)?.t,
    zjazdy: zj.length, spadek: sum(zj, z => z.spadek), dyst: sum(zj, z => z.dyst), ruch: sum(zj, z => z.ruch), vmax: Math.max(0, ...zj.map(z => z.vmax)),
    naj: Math.max(0, ...zj.map(z => z.spadek)), najDl: Math.max(0, ...zj.map(z => z.dyst)), hi: Math.round(P.reduce((m, p) => Math.max(m, p.a), 0)),
    wyciagi: znane.map(w => L(w.id).g), ileWyc: wy.length, trasy, miejsca: [...miejsca],
    strony: [...new Set(zj.flatMap(z => z.trasy.map(t => S.siec.pistes[t.id].r)))],
    aiguille: zj.some(z => z.od > 3080 && z.do < 1350),
    pierwszy: znane.length ? minuty(znane[0].t0) : null, ostatni: znane.length ? minuty(znane.at(-1).t0) : null,
  };
}

// Gdzie jestem w tej chwili: na którym wyciągu albo której trasie
export function teraz(S, pts) {
  const P = oczysc(S, pts.slice(-40)); if (!P.length) return null;
  const p = P.at(-1); let j = P.length - 1; while (j > 0 && p.t - P[j].t < 20000) j--;
  const q = P[j], T = Math.max(1, (p.t - q.t) / 1000); let b = null;
  if (T >= 6) for (const L of S.lifty) {
    if (p.x < L.b[0] || p.x > L.b[2] || p.y < L.b[1] || p.y > L.b[3]) continue;
    const [d, m] = rzut(L, p.x, p.y), [d0, m0] = rzut(L, q.x, q.y), dm = m - m0;
    if (d < 40 && d0 < 45 && (dm > 12 || (L.dol && dm < -12 && d < 20 && d0 < 20)) && Math.abs(dm) / T < 14 && (!b || d + d0 < b.d)) b = { d: d + d0, lift: L.l, post: dm > 0 ? m / L.L : 1 - m / L.L };
  }
  const v = p.v != null && p.v >= 0 ? p.v : hyp(p.x - q.x, p.y - q.y) / T, w = { alt: Math.round(p.a), v, lon: p.lon, lat: p.lat, lift: b?.lift, post: b?.post };
  if (!b) { let bd = 1e9; for (const [id, [d]] of trasyPrzy(S, p.x, p.y, 32)) { const e = d - (S.siec.pistes[id].n ? 4 : 0); if (e < bd) { bd = e; w.trasa = S.siec.pistes[id]; } } }
  return w;
}

// ---- osiągnięcia -----------------------------------------------------------
const ile = (a, f) => a.filter(f).length, uniq = a => new Set(a).size;
export function osiagniecia(S) {
  const T = S.siec.pistes, kol = p => T.filter(q => q.z && (!p || q.r === p)).length;
  const maWyc = (...g) => d => ile(d.wyciagi, w => g.includes(w)), wsio = (D, f) => D.flatMap(f);
  const naz = n => d => ile(d.trasy, i => T[i].n === n);
  const M = (...n) => d => ile(n, m => d.miejsca.includes(m));
  const dn = (id, n, o, z, k, cel, f, j) => ({ id, n, o, z, k, cel, j, f: D => Math.max(0, ...D.map(f)) }); // najlepszy dzień
  const su = (id, n, o, z, k, cel, f, j) => ({ id, n, o, z, k, cel, j, f }); // wszystkie dni razem
  return [
    { gr: 'Miejsca', l: [
      su('vex', 'Nad przepaścią', 'Przejedź się Vanoise Express między La Plagne a Les Arcs', 'VE', 'o', 1, D => ile(wsio(D, d => d.wyciagi), w => w === 'Vanoise Express')),
      dn('vex2', 'Tam i z powrotem', 'Vanoise Express w obie strony jednego dnia', '2×VE', 'o', 2, maWyc('Vanoise Express')),
      dn('dwa', 'Dwa światy', 'Zjazdy w La Plagne i w Les Arcs tego samego dnia', 'P+A', 'o', 2, d => ile(d.strony, r => r !== 'oba')),
      su('rouge', 'Dach Les Arcs', 'Wjedź kolejką na Aiguille Rouge', '3226', 'c', 1, D => ile(wsio(D, d => d.wyciagi), w => w === 'Aiguille Rouge')),
      dn('rouge2', 'Dwa kilometry w dół', 'Jednym zjazdem z Aiguille Rouge do Villaroger', '−2000', 'k', 1, d => +d.aiguille),
      su('lod', 'Lodowiec Bellecôte', 'Wjedź gondolą Glaciers na ponad 3000 m', '3000', 'n', 1, D => ile(wsio(D, d => d.wyciagi), w => w === 'Glaciers 2')),
      su('mio', 'Roche de Mio', 'Wjedź gondolą na Roche de Mio', '2739', 'c', 1, D => ile(wsio(D, d => d.wyciagi), w => w === 'Roche de Mio 2')),
      su('cham', 'Południowy stok', 'Dotrzyj do Champagny-en-Vanoise', 'S', 'o', 1, D => ile(D, d => d.miejsca.includes('Champagny-en-Vanoise'))),
      su('guerre', 'Mont de la Guerre', 'Zalicz najdłuższą czerwoną w La Plagne', 'MG', 'c', 1, D => uniq(wsio(D, d => d.trasy.filter(i => T[i].n === 'Mont de la Guerre')))),
      dn('arki', 'Cztery Arki', 'Arc 1600, 1800, 1950 i 2000 w jeden dzień', '4', 'n', 4, M('Arc 1600', 'Arc 1800', 'Arc 1950', 'Arc 2000')),
      su('plagne', 'Obchód La Plagne', 'Odwiedź siedem stacji La Plagne', '7', 'z', 7, D => ile(['Plagne Centre', 'Plagne Soleil', 'Plagne Villages', 'Belle Plagne', 'Plagne Bellecôte', 'Plagne 1800', 'Aime 2000'], m => D.some(d => d.miejsca.includes(m)))),
      dn('wskros', 'Od krańca do krańca', 'Champagny i Villaroger tego samego dnia', 'C–V', 'k', 2, M('Champagny-en-Vanoise', 'Villaroger')),
    ] },
    { gr: 'Trasy', l: [
      su('czarna', 'Pierwsza czarna', 'Zalicz dowolną czarną trasę', '1', 'k', 1, D => uniq(wsio(D, d => d.trasy.filter(i => T[i].z && T[i].d === 'k')))),
      dn('kolory', 'Komplet kolorów', 'Zielona, niebieska, czerwona i czarna w jeden dzień', '4/4', 'z', 4, d => uniq(d.trasy.map(i => T[i].d).filter(k => 'znck'.includes(k)))),
      su('czarny', 'Czarny pas', 'Zalicz 10 różnych czarnych', '10', 'k', 10, D => uniq(wsio(D, d => d.trasy.filter(i => T[i].z && T[i].d === 'k')))),
      ...[[25, 'n', 'Kolekcjoner'], [50, 'c', 'Pół setki'], [100, 'k', 'Setka tras']].map(([c, k, n]) => su('kol' + c, n, `Zalicz ${c} różnych tras`, '' + c, k, c, D => uniq(wsio(D, d => d.trasy.filter(i => T[i].z))))),
      su('allP', 'Cała La Plagne', 'Zalicz każdą trasę z listy La Plagne', 'LP', 'o', kol('plagne'), D => uniq(wsio(D, d => d.trasy.filter(i => T[i].z && T[i].r === 'plagne')))),
      su('allA', 'Całe Les Arcs', 'Zalicz każdą trasę z listy Les Arcs', 'LA', 'o', kol('arcs'), D => uniq(wsio(D, d => d.trasy.filter(i => T[i].z && T[i].r === 'arcs')))),
    ] },
    { gr: 'Zjazdy i metry', l: [
      su('raz', 'Pierwszy ślad', 'Zrób pierwszy zjazd', '1', 'z', 1, D => D.reduce((s, d) => s + d.zjazdy, 0)),
      dn('dyszka', 'Dziesiątka', '10 zjazdów w jeden dzień', '10', 'n', 10, d => d.zjazdy),
      dn('dwie', 'Do zamknięcia', '20 zjazdów w jeden dzień', '20', 'c', 20, d => d.zjazdy),
      dn('blanc', 'Mont Blanc', '4806 m w dół w jeden dzień', '4806', 'c', 4806, d => d.spadek, 'm'),
      dn('eve', 'Everest', '8849 m w dół w jeden dzień', '8849', 'k', 8849, d => d.spadek, 'm'),
      su('kosmos', 'Stratosfera', '30 000 m w dół łącznie', '30k', 'n', 30000, D => D.reduce((s, d) => s + d.spadek, 0), 'm'),
      dn('maraton', 'Maraton', '42,2 km zjazdów w jeden dzień', '42,2', 'n', 42195, d => d.dyst, 'km'),
      dn('dlugi', 'Długi oddech', 'Jeden zjazd dłuższy niż 6 km', '6 km', 'c', 6000, d => d.najDl, 'km'),
    ] },
    { gr: 'Dzień na stoku', l: [
      dn('rano', 'Pierwsze krzesło', 'Na wyciągu przed 9:10', '9:10', 'z', 1, d => +(d.pierwszy != null && d.pierwszy < 550)),
      dn('koniec', 'Ostatnie krzesło', 'Na wyciągu po 16:15', '16:15', 'c', 1, d => +(d.ostatni != null && d.ostatni >= 975)),
      dn('wyc12', 'Skoczek', '12 różnych wyciągów w jeden dzień', '12', 'n', 12, d => uniq(d.wyciagi)),
      su('wyc50', 'Zna każdą linę', '50 różnych wyciągów', '50', 'k', 50, D => uniq(wsio(D, d => d.wyciagi))),
      su('trzy', 'Trzy dni z rzędu', 'Jeździj trzy dni pod rząd', '3', 'o', 3, D => { let b = 0, c = 0, p = 0; for (const s of [...new Set(D.filter(d => d.zjazdy).map(d => d.dzien))].sort()) { const n = Date.parse(s) / 864e5; c = n - p === 1 ? c + 1 : 1; p = n; b = Math.max(b, c); } return b; }),
    ] },
  ];
}
// dni: podsumowania; zwraca grupy z postępem i dniem zdobycia
export function policz(grupy, dni) {
  const D = [...dni].filter(d => d.dzien).sort((a, b) => a.t0 - b.t0);
  return grupy.map(g => ({ gr: g.gr, l: g.l.map(o => {
    const v = o.f(D), ma = v >= o.cel; let kiedy = null;
    if (ma) for (let i = 1; i <= D.length; i++) if (o.f(D.slice(0, i)) >= o.cel) { kiedy = D[i - 1].dzien; break; }
    return { ...o, v, ma, kiedy };
  }) }));
}
export function gpx(pts, nazwa) {
  const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Sztruks" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${e(nazwa)}</name><trkseg>\n` +
    pts.map(p => `<trkpt lat="${p[2]}" lon="${p[1]}"><time>${new Date(p[0]).toISOString()}</time></trkpt>`).join('\n') + '\n</trkseg></trk></gpx>';
}
