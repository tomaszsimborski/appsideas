// Najszybsza droga po ośrodku: graf z tras (w dół), wyciągów (w górę) i krótkich przejść, a na nim Dijkstra. Bez DOM-u, sprawdza to test/droga.mjs.
const hyp = Math.hypot, KROK = 25;
export const RANGA = { l: 0, z: 0, n: 1, c: 2, k: 3, f: 3 };
// średnie prędkości z krótkimi postojami [m/s] i czas czekania w kolejce [s]
const JAZDA = { z: 4.5, n: 6.5, c: 6.5, k: 5, f: 4, l: 4 }, LINA = { krzesło: 3.8, gondola: 5, kolej: 8, orczyk: 2.8, taśma: .8 }, CZEKA = { krzesło: 120, gondola: 180, kolej: 420, orczyk: 60, taśma: 40 }, PIESZO = 1.1;
export const czasLiftu = l => l.min ? l.min * 60 : l.len / (LINA[l.k] || 3);

export function siecDrog(S) {
  const W = [], E = [], siatka = new Map(), key = (x, y) => Math.floor(x / 60) * 4096 + Math.floor(y / 60);
  const wezel = (x, y, a, o) => { W.push({ x, y, a, ...o }); E.push([]); return W.length - 1; }, kr = (a, b, t, o) => E[a].push({ b, t, ...o });
  S.siec.pistes.forEach((p, id) => p.s.forEach((seg, si) => {
    let q = seg.map(c => ({ x: S.X(c[0]), y: S.Y(c[1]), a: S.alt(c[0], c[1]) })); if (q.length < 2) return;
    if (q[0].a < q.at(-1).a - 8) q = q.reverse(); // trasa biegnie z góry na dół, nawet gdy ktoś narysował ją odwrotnie
    const pk = [q[0]]; for (let i = 1; i < q.length; i++) { const u = q[i - 1], v = q[i], n = Math.max(1, Math.ceil(hyp(v.x - u.x, v.y - u.y) / KROK)); for (let k = 1; k <= n; k++) pk.push({ x: u.x + (v.x - u.x) * k / n, y: u.y + (v.y - u.y) * k / n, a: u.a + (v.a - u.a) * k / n }); }
    let m = 0; const sm = pk.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(pk.length - 1, i + 2); j++) { s += pk[j].a; n++; } return s / n; }), ids = pk.map((r, i) => { if (i) m += hyp(r.x - pk[i - 1].x, r.y - pk[i - 1].y); return wezel(r.x, r.y, r.a, { p: id, si, m }); });
    const plaska = m > 0 && Math.abs(sm[0] - sm.at(-1)) / m < .035;
    for (let i = 1; i < ids.length; i++) { const d = hyp(pk[i].x - pk[i - 1].x, pk[i].y - pk[i - 1].y), sp = (sm[i - 1] - sm[i]) / (d || 1), v = sp > .05 ? JAZDA[p.d] : sp > .015 ? 3.5 : sp > -.02 ? 1.8 : sp > -.08 ? .9 : .5;
      kr(ids[i - 1], ids[i], d / v, { typ: 'p', id }); if (plaska) kr(ids[i], ids[i - 1], d / (-sp > .015 ? 3 : -sp > -.02 ? 1.6 : -sp > -.08 ? .8 : .4), { typ: 'p', id }); }
  }));
  const nP = W.length; for (let i = 0; i < nP; i++) { const k = key(W[i].x, W[i].y); (siatka.get(k) || siatka.set(k, []).get(k)).push(i); }
  const blisko = (x, y, r) => { const o = [], n = Math.ceil(r / 60), gx = Math.floor(x / 60), gy = Math.floor(y / 60); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const w of siatka.get((gx + i) * 4096 + gy + j) || []) { const d = hyp(W[w].x - x, W[w].y - y); if (d <= r) o.push([d, w]); } return o.sort((a, b) => a[0] - b[0]); };
  // przejście pieszo albo z rozpędu: w dół łatwiej, pod górę tylko kawałek
  const pieszo = (d, da) => da > Math.max(10, d * .22) || da < -Math.max(12, d * .5) ? null : 4 + d / (da > d * .06 ? .6 : da < -d * .04 ? 2.5 : PIESZO);
  // najbliższy punkt każdej innej trasy w promieniu r
  const doTras = (x, y, r, bez) => { const b = new Map(); for (const [d, w] of blisko(x, y, r)) { const k = W[w].p * 64 + W[w].si; if (k !== bez && !b.has(k)) b.set(k, [d, w]); } return [...b.values()]; };
  for (let i = 0; i < nP; i++) for (const [d, w] of doTras(W[i].x, W[i].y, 35, W[i].p * 64 + W[i].si)) { const t = pieszo(d, W[w].a - W[i].a); if (t != null) kr(i, w, d < 15 ? 6 : t, { typ: 'x', d }); }
  const st = [];
  S.siec.lifts.forEach((l, i) => { if (l.len < 60) return; const K = [l.c[0], l.c.at(-1)].map((c, g) => { const x = S.X(c[0]), y = S.Y(c[1]), w = wezel(x, y, S.alt(c[0], c[1]), { l: i, g }); st.push(w); return w; });
    kr(K[0], K[1], czasLiftu(l) + (CZEKA[l.k] || 60), { typ: 'l', id: i }); if (l.k === 'gondola' || l.k === 'kolej') kr(K[1], K[0], czasLiftu(l) + CZEKA[l.k], { typ: 'l', id: i, dol: true }); });
  for (const s of st) { const w = W[s]; let c = doTras(w.x, w.y, 90); if (c.length < 2) c = doTras(w.x, w.y, 220);
    for (const [d, v] of c) { const a = pieszo(d, W[v].a - w.a), b = pieszo(d, w.a - W[v].a); if (a != null) kr(s, v, a, { typ: 'x', d }); if (b != null) kr(v, s, b, { typ: 'x', d }); }
    for (const z of st) if (z !== s && W[z].l !== w.l) { const d = hyp(W[z].x - w.x, W[z].y - w.y), t = d < 260 ? pieszo(d, W[z].a - w.a) : null; if (t != null) kr(s, z, t, { typ: 'x', d }); } }
  return { S, W, E, blisko, doTras, pieszo, st };
}

/** od, do: [lon, lat]. o: { limit: 0–3, zamkTrasa(id), zamkLift(i), lift: i, post } (lift, gdy właśnie nim jedziesz). Zwraca { t, kroki, linia } albo null. */
export function droga(D, od, doo, o = {}) {
  const { S, W, E, doTras, pieszo, st } = D, lim = o.limit ?? 3, ok = id => RANGA[S.siec.pistes[id].d] <= lim && !o.zamkTrasa?.(id), okL = i => !o.zamkLift?.(i);
  const P = ([lon, lat]) => ({ x: S.X(lon), y: S.Y(lat), a: S.alt(lon, lat) }), A = P(od), B = P(doo);
  const styk = (q, r, wPrzod) => { for (const R of [40, r / 3, r]) { const k = [...doTras(q.x, q.y, R).filter(([, w]) => ok(W[w].p)), ...st.map(w => [hyp(W[w].x - q.x, W[w].y - q.y), w]).filter(([d, w]) => d <= R && okL(W[w].l))].map(([d, w]) => { const da = wPrzod ? W[w].a - q.a : q.a - W[w].a; return [d, w, pieszo(d, da) ?? (4 + d / .35 + Math.abs(da) * 2)]; }); if (k.length) return k; } return []; };
  const T = new Float64Array(W.length).fill(Infinity), skad = new Int32Array(W.length).fill(-1), kraw = Array(W.length), H = [], kon = new Map();
  const push = (t, w) => { let i = H.length; H.push([t, w]); while (i) { const r = (i - 1) >> 1; if (H[r][0] <= H[i][0]) break; [H[r], H[i]] = [H[i], H[r]]; i = r; } };
  const pop = () => { const g = H[0], z = H.pop(); if (H.length) { H[0] = z; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return g; };
  if (o.lift != null) { const w = st.find(s => W[s].l === o.lift && W[s].g === (o.dol ? 0 : 1)); if (w == null) return null; T[w] = czasLiftu(S.siec.lifts[o.lift]) * (1 - (o.post || 0)); kraw[w] = { typ: 'l', id: o.lift, t: T[w], start: true, dol: o.dol }; push(T[w], w); }
  else for (const [d, w, t] of styk(A, 500, true)) if (t < T[w]) { T[w] = t; kraw[w] = { typ: 'x', d, t, start: true }; push(t, w); }
  for (const [d, w, t] of styk(B, 500, false)) kon.set(w, [d, t]);
  let naj = Infinity, kw = -1; const dl = hyp(A.x - B.x, A.y - B.y); if (o.lift == null && dl < 120 && Math.abs(B.a - A.a) < 25) { const t = pieszo(dl, B.a - A.a); if (t != null) naj = t; }
  while (H.length) { const [t, w] = pop(); if (t > T[w]) continue; if (t >= naj) break; const k = kon.get(w); if (k && t + k[1] < naj) { naj = t + k[1]; kw = w; }
    for (const e of E[w]) { if (e.typ === 'p' ? !ok(e.id) : e.typ === 'l' ? !okL(e.id) : W[e.b].p != null ? !ok(W[e.b].p) : !okL(W[e.b].l)) continue; const n = t + e.t; if (n < T[e.b]) { T[e.b] = n; skad[e.b] = w; kraw[e.b] = e; push(n, e.b); } } }
  if (naj === Infinity) return null; if (kw < 0) return { t: naj, kroki: [{ typ: 'x', t: naj, m: dl, c: [od, doo] }], linia: [[od, doo]] };
  const sc = []; for (let w = kw; w >= 0; w = skad[w]) sc.push(w); sc.reverse();
  const LL = w => S.odXY(W[w].x, W[w].y), kroki = []; let cur = null, zK = od;
  const dod = (typ, id, t, m, a, b) => { const p = typ === 'p' ? S.siec.pistes[id] : null, gr = typ === 'p' ? `p${p.n || 'x'}${p.d}` : typ + (id ?? ''); if (!cur || cur.gr !== gr) kroki.push(cur = { gr, typ, id, t: 0, m: 0, c: [a] }); cur.t += t; cur.m += m; cur.c.push(b); };
  sc.forEach((w, i) => { const e = kraw[w], z = i ? LL(sc[i - 1]) : od, m = i ? hyp(W[w].x - W[sc[i - 1]].x, W[w].y - W[sc[i - 1]].y) : e.d || 0; if (e.typ === 'l') { const l = S.siec.lifts[e.id], c = e.dol ? [...l.c].reverse() : l.c; dod('l', e.id, e.t, l.len, z, c[0]); c.slice(1).forEach(q => cur.c.push(q)); cur.dol = e.dol; } else dod(e.typ, e.id, e.t, m, z, LL(w)); zK = LL(w); });
  const [kd, kt] = kon.get(kw); dod('x', undefined, kt, kd, zK, doo);
  // drobne przeskoki między trasami wchłania poprzedni albo następny krok
  const out = []; for (const k of kroki) { const p = out.at(-1); if (p && (k.typ === 'x' && k.m < 60 || k.typ === 'p' && k.m < 60 && p.typ === 'p' || p.gr === k.gr)) { p.t += k.t; p.m += k.gr === p.gr ? k.m : 0; p.c.push(...k.c); } else out.push(k); }
  if (out.length > 1 && out[0].typ === 'x' && out[0].m < 60) { out[1].t += out[0].t; out[1].c.unshift(...out[0].c); out.shift(); }
  return { t: naj, kroki: out, linia: out.map(k => k.c) };
}
/** Najłagodniejszy limit koloru, przy którym da się dojechać, albo null. */
export const potrzebnyLimit = (D, od, doo, o) => [0, 1, 2, 3].find(limit => droga(D, od, doo, { ...o, limit })) ?? null;
