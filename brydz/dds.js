// Rozwiązywanie rozdania w otwarte karty: alfa-beta z zerowym oknem i tablicą
// pozycji, która pamięta tylko te rangi, od których zależał wynik.
(function (root) {
  const H = new Int32Array(16);            // karty: miejsce * 4 + kolor, 13 bitów
  const AG = new Int32Array(4);            // wszystkie pozostałe karty w kolorze
  const OWN = [0, 1, 2, 3].map(() => new Int32Array(8192)); // właściciele od najwyższej, po 2 bity
  const TOP = new Int8Array(8192), POP = new Int8Array(8192);
  for (let i = 1; i < 8192; i++) { TOP[i] = 31 - Math.clz32(i); POP[i] = POP[i >> 1] + (i & 1); }
  const HB = 1 << 16, CAP = 1 << 18;
  const head = new Int32Array(HB), next = new Int32Array(CAP);
  const K1 = new Int32Array(CAP), K2 = new Int32Array(CAP), CNT = new Int32Array(CAP);
  const EO = new Int32Array(CAP * 4), LO = new Int8Array(CAP), HI = new Int8Array(CAP);
  const R = new Int8Array(4);              // próg istotnych rang z ostatniego wywołania
  const ACC = new Int8Array(60 * 4);       // progi zbierane na każdym poziomie
  const MV = new Int32Array(60 * 16);
  const SC = new Int32Array(60 * 16);
  let used = 1, trump = 4, nodes = 0, deadline = 0, aborted = false;
  const topMask = Array.from({ length: 14 }, (_, k) => k === 0 ? 0 : ((1 << 26) - 1) ^ ((1 << (26 - 2 * k)) - 1));

  function clear() { head.fill(0); used = 1; }
  function setup(hands, tr) {              // hands: Int32Array(16) lub tablica masek
    trump = tr; clear();
    for (let s = 0; s < 4; s++) AG[s] = 0;
    for (let i = 0; i < 16; i++) { H[i] = hands[i]; AG[i & 3] |= hands[i]; }
    for (let s = 0; s < 4; s++) prepOwn(s, AG[s]);
  }
  function prepOwn(s, all) {
    const o = OWN[s], who = new Int8Array(13);
    for (let p = 0; p < 4; p++) for (let r = 0; r < 13; r++) if (H[p * 4 + s] >> r & 1) who[r] = p;
    o[0] = 0;
    for (let m = 1; m < 8192; m++) if ((m & all) === m) { const t = TOP[m]; o[m] = (who[t] << 24) | (o[m ^ (1 << t)] >>> 2); }
  }
  const kth = (mask, k) => { let r = 13; while (k-- > 0) { r = TOP[mask]; mask ^= 1 << r; } return r; };

  // Pewne lewy strony, która wychodzi. Progi rang trafiają do R.
  function quick(ld, left) {
    const pa = ld ^ 2, o1 = (ld + 1) & 3, o2 = (ld + 3) & 3;
    const t1 = trump < 4 ? H[o1 * 4 + trump] : 0, t2 = trump < 4 ? H[o2 * 4 + trump] : 0;
    let q = 0, p = 0, entry = false;
    R[0] = R[1] = R[2] = R[3] = 13;
    for (let s = 0; s < 4; s++) {
      const a = AG[s]; if (!a) continue;
      const l1 = POP[H[o1 * 4 + s]], l2 = POP[H[o2 * 4 + s]];
      const mine = H[ld * 4 + s], his = H[pa * 4 + s];
      const top = TOP[a], own = mine >> top & 1 ? mine : his >> top & 1 ? his : 0;
      if (!own) continue;
      let n = 0, m = a, low = 13;
      while (m) { const t = TOP[m]; if (!(own >> t & 1)) break; n++; low = t; m ^= 1 << t; }
      if (own === his && !mine) { if (!t1 && !t2) { /* partner sam nie dojdzie w tym kolorze */ } }
      const len = POP[own], other = POP[own === mine ? his : mine];
      let c = n;
      if (n >= l1 && n >= l2 && n >= other) c = len;
      if (s !== trump) { if (t1 && l1 < c) c = l1; if (t2 && l2 < c) c = l2; }
      if (!c) continue;
      if (own === mine) { q += c; if (low < R[s]) R[s] = low; }
      else { p += c; if (mine) entry = true; ACC[59 * 4 + s] = low; if (low < R[s]) R[s] = low; }
    }
    if (entry) q += p;
    return q > left ? left : q;
  }

  // Czy NS weźmie co najmniej need z left pozostałych lew?
  function trick(ld, left, need, ply) {
    if (need <= 0) { R[0] = R[1] = R[2] = R[3] = 13; return true; }
    if (need > left) { R[0] = R[1] = R[2] = R[3] = 13; return false; }
    if ((++nodes & 4095) === 0 && deadline && Date.now() > deadline) { aborted = true; }
    if (aborted) return false;
    const ns = (ld & 1) === 0;
    // atuty, których przeciwnicy wychodzącego nie mogą stracić
    if (trump < 4 && AG[trump]) {
      const a = AG[trump], t = TOP[a];
      for (let o = (ld + 1) & 3, i = 0; i < 2; i++, o ^= 2) {
        const h = H[o * 4 + trump];
        if (h >> t & 1) {
          let n = 0, m = a, low = 13;
          while (m) { const x = TOP[m]; if (!(h >> x & 1)) break; n++; low = x; m ^= 1 << x; }
          if (ns ? left - n < need : n >= need) { R[0] = R[1] = R[2] = R[3] = 13; R[trump] = low; return !ns; }
        }
      }
    }
    const qt = quick(ld, left);
    if (ns ? qt >= need : left - qt < need) return ns;
    if (left === 1) { // ostatnia lewa bez wyboru
      let ws = ld, cs = 0; const at = p => { for (let s = 0; s < 4; s++) if (H[p * 4 + s]) { cs = s; return TOP[H[p * 4 + s]]; } return -1; };
      let br = at(ld), bs = cs, same = 1;
      for (let i = 1; i < 4; i++) {
        const p = (ld + i) & 3, r = at(p);
        if (cs === bs) { same++; if (r > br) { br = r; ws = p; } }
        else if (cs === trump) { bs = cs; br = r; ws = p; same = 1; }
      }
      R[0] = R[1] = R[2] = R[3] = 13; if (same > 1) R[bs] = br;
      return (ws & 1) === 0;
    }
    // tablica pozycji
    let k1 = ld, k2 = 0;
    for (let s = 0; s < 3; s++) { k1 = k1 << 4 | POP[H[s]]; k1 = k1 << 4 | POP[H[4 + s]]; k2 = k2 << 4 | POP[H[8 + s]]; k2 = k2 << 4 | POP[H[12 + s]]; }
    k2 |= left << 24;
    const o0 = OWN[0][AG[0]], o1 = OWN[1][AG[1]], o2 = OWN[2][AG[2]], o3 = OWN[3][AG[3]];
    let hsh = Math.imul(k1 ^ Math.imul(k2, 0x9E3779B1), 0x85EBCA6B); hsh = (hsh ^ hsh >>> 15) & (HB - 1);
    for (let e = head[hsh]; e; e = next[e]) {
      if (K1[e] !== k1 || K2[e] !== k2) continue;
      const lo = LO[e] >= need, hi = HI[e] < need;
      if (!lo && !hi) continue;
      const c = CNT[e], b = e * 4;
      if ((o0 ^ EO[b]) & topMask[c & 15] || (o1 ^ EO[b + 1]) & topMask[c >> 4 & 15] || (o2 ^ EO[b + 2]) & topMask[c >> 8 & 15] || (o3 ^ EO[b + 3]) & topMask[c >> 12 & 15]) continue;
      R[0] = kth(AG[0], c & 15); R[1] = kth(AG[1], c >> 4 & 15); R[2] = kth(AG[2], c >> 8 & 15); R[3] = kth(AG[3], c >> 12 & 15);
      return lo;
    }
    const res = node(ld, 0, left, need, ply, -1, 0, 0, 0, 0);
    if (aborted) return false;
    if (used >= CAP) clear();
    const e = used++; let c = 0;
    for (let s = 3; s >= 0; s--) c = c << 4 | (R[s] > 12 ? 0 : POP[AG[s] >> R[s]]);
    K1[e] = k1; K2[e] = k2; CNT[e] = c; LO[e] = res ? need : 0; HI[e] = res ? 13 : need - 1;
    EO[e * 4] = o0; EO[e * 4 + 1] = o1; EO[e * 4 + 2] = o2; EO[e * 4 + 3] = o3;
    next[e] = head[hsh]; head[hsh] = e;
    return res;
  }

  // Ruch gracza na pozycji pos w lewie. ws, wsu, wr: kto teraz wygrywa, czym. wc: ile kart w kolorze wygrywającym.
  // Maski usuniętych w tej lewie kart trzyma PL.
  const PL = new Int32Array(60 * 4);
  function node(ld, pos, left, need, ply, led, ws, wsu, wr, wc) {
    const p = (ld + pos) & 3, ns = (p & 1) === 0, base = ply * 16, ab = ply * 4;
    let n = 0;
    const follow = pos && H[p * 4 + led];
    const from = follow ? led : 0, to = follow ? led : 3;
    for (let s = from; s <= to; s++) {
      let m = H[p * 4 + s]; if (!m) continue;
      const a = AG[s];
      let prev = -1;
      while (m) {
        const r = TOP[m]; m ^= 1 << r;
        // równoważne: między tą kartą a poprzednią nie ma cudzej
        if (prev >= 0 && !((a & ((1 << prev) - 1)) >> (r + 1))) { prev = r; continue; }
        prev = r;
        MV[base + n] = s * 13 + r; SC[base + n] = value(p, pos, ld, led, ws, wsu, wr, s, r); n++;
      }
    }
    ACC[ab] = ACC[ab + 1] = ACC[ab + 2] = ACC[ab + 3] = 13;
    for (let i = 0; i < n; i++) {
      let bi = i;
      for (let j = i + 1; j < n; j++) if (SC[base + j] > SC[base + bi]) bi = j;
      const mv = MV[base + bi];
      if (bi !== i) { MV[base + bi] = MV[base + i]; SC[base + bi] = SC[base + i]; }
      const s = (mv / 13) | 0, r = mv - s * 13;
      let nws = ws, nwsu = wsu, nwr = wr, nwc = wc;
      if (!pos) { nws = p; nwsu = s; nwr = r; nwc = 1; }
      else if (s === wsu) { nwc++; if (r > wr) { nws = p; nwr = r; } }
      else if (s === trump) { nws = p; nwsu = s; nwr = r; nwc = 1; }
      H[p * 4 + s] ^= 1 << r;
      let res;
      const tp = (ply - pos) * 4 + pos; PL[tp] = mv;
      if (pos < 3) res = node(ld, pos + 1, left, need, ply + 1, pos ? led : s, nws, nwsu, nwr, nwc);
      else {
        const b = (ply - 3) * 4, a0 = AG[0], a1 = AG[1], a2 = AG[2], a3 = AG[3];
        for (let k = 0; k < 4; k++) { const c = PL[b + k], cs = (c / 13) | 0; AG[cs] &= ~(1 << (c - cs * 13)); }
        res = trick(nws, left - 1, (nws & 1) === 0 ? need - 1 : need, ply + 1);
        AG[0] = a0; AG[1] = a1; AG[2] = a2; AG[3] = a3;
        if (nwc > 1 && nwr < R[nwsu]) R[nwsu] = nwr;
      }
      H[p * 4 + s] ^= 1 << r;
      if (aborted) return false;
      if (res === ns) return res;          // R zostaje z tego ruchu
      for (let k = 0; k < 4; k++) if (R[k] < ACC[ab + k]) ACC[ab + k] = R[k];
    }
    for (let k = 0; k < 4; k++) R[k] = ACC[ab + k];
    return !ns;
  }

  // Kolejność sprawdzania ruchów: im wyższa ocena, tym wcześniej.
  function value(p, pos, ld, led, ws, wsu, wr, s, r) {
    const pa = p ^ 2, a = AG[s], top = TOP[a];
    if (pos === 0) {
      const l = (p + 1) & 3, rr = (p + 3) & 3;
      let v = 0;
      const ph = H[pa * 4 + s], lh = H[l * 4 + s], rh = H[rr * 4 + s];
      if (trump < 4 && s !== trump) {
        if (!lh && H[l * 4 + trump] || !rh && H[rr * 4 + trump]) v -= 25;
        if (!ph && H[pa * 4 + trump]) v += 30;
      }
      if (s === trump) v += 8;
      if (r === top) v += 28; else if (ph >> top & 1) v += 22 - (r >> 1);
      else {
        // impas przez przeciwnika z lewej jest lepszy niż pod honor z prawej
        v += (lh >> top & 1 ? 6 : -4) - (r >> 1);
        if (ph && lh && TOP[ph] > TOP[lh]) v += 6;
      }
      if (trump === 4) v += POP[H[p * 4 + s]] + POP[ph];
      return v;
    }
    const wins = s === wsu ? r > wr : s === trump;
    const paWin = pos >= 2 && ws === pa;
    if (pos === 3) {
      if (paWin) return wins ? -20 - r : 40 - r - (r === top ? 15 : 0) - (s === trump && led !== trump ? 30 : 0);
      return wins ? 60 - r : 30 - r - (r === top ? 10 : 0);
    }
    // czy gracze za mną mogą przebić
    const nx = (p + 1) & 3;
    const beat = (q, su, rk) => { const f = H[q * 4 + led]; if (su === led) return f ? TOP[f] > rk : trump < 4 && led !== trump && H[q * 4 + trump] !== 0; return f ? false : TOP[H[q * 4 + trump]] > rk && H[q * 4 + trump] !== 0; };
    if (pos === 2) {
      if (paWin && !beat(nx, wsu, wr)) return wins ? -10 - r : 40 - r;
      if (wins) return beat(nx, s, r) ? 5 - r : 60 - r;
      return 25 - r - (r === top ? 10 : 0);
    }
    // druga ręka
    if (wins) { const b = beat(nx, s, r); return b ? 3 - r : 45 - r; }
    const pw = beat(pa, wsu, wr);
    return (pw ? 48 : 25) - r;
  }

  // Lewy NS od pozycji z niedokończoną lewą po dołożeniu kart z cards (tablica {seat, card}).
  // Zwraca liczbę lew NS (razem z bieżącą). guess przyspiesza szukanie.
  function value0(ld, cards, left, guess) {
    let lo = 0, hi = left, g = Math.max(0, Math.min(left, guess));
    while (lo < hi) {
      const need = g === lo ? g + 1 : g;
      if (run(ld, cards, left, need)) { lo = need; g = lo; } else { hi = need - 1; g = hi; }
      if (aborted) return -1;
    }
    return lo;
  }
  // cards są już zdjęte z H, ale nadal w AG.
  function run(ld, cards, left, need) {
    if (!cards.length) return trick(ld, left, need, 0);
    let ws = ld, wsu = 0, wr = 0, wc = 0, led = -1;
    cards.forEach((c, i) => {
      const s = (c / 13) | 0, r = c - s * 13, p = (ld + i) & 3; PL[i] = c;
      if (!i) { led = s; wsu = s; wr = r; wc = 1; }
      else if (s === wsu) { wc++; if (r > wr) { ws = p; wr = r; } }
      else if (s === trump) { ws = p; wsu = s; wr = r; wc = 1; }
    });
    if (cards.length === 4) {
      const sv = [AG[0], AG[1], AG[2], AG[3]];
      for (const c of cards) { const s = (c / 13) | 0; AG[s] &= ~(1 << (c - s * 13)); }
      const res = trick(ws, left - 1, (ws & 1) === 0 ? need - 1 : need, 4);
      for (let s = 0; s < 4; s++) AG[s] = sv[s];
      return res;
    }
    return node(ld, cards.length, left, need, cards.length, led, ws, wsu, wr, wc);
  }

  /** Wartość każdej legalnej karty gracza na ruchu.
   *  hands: maski pozostałych kart (bez kart leżących w lewie), table: karty w lewie od wychodzącego. */
  function solve(hands, tr, ld, table, opts = {}) {
    deadline = opts.deadline || 0; aborted = false; nodes = 0;
    const full = Array.from(hands);
    table.forEach((c, i) => { full[((ld + i) & 3) * 4 + ((c / 13) | 0)] |= 1 << (c % 13); });
    setup(full, tr);
    table.forEach((c, i) => { H[((ld + i) & 3) * 4 + ((c / 13) | 0)] ^= 1 << (c % 13); });
    const p = (ld + table.length) & 3; let left = 0;
    for (let s = 0; s < 4; s++) left += POP[H[p * 4 + s]];
    const out = []; let g = opts.guess ?? Math.ceil(left / 2);
    const led = table.length ? (table[0] / 13) | 0 : -1, f = led >= 0 && H[p * 4 + led];
    for (let s = 0; s < 4; s++) {
      if (f && s !== led) continue;
      let m = H[p * 4 + s], prev = -1, pv = 0;
      while (m) {
        const r = TOP[m]; m ^= 1 << r;
        if (prev >= 0 && !((AG[s] & ((1 << prev) - 1)) >> (r + 1))) { out.push({ card: s * 13 + r, ns: pv }); prev = r; continue; }
        H[p * 4 + s] ^= 1 << r;
        const v = value0(ld, [...table, s * 13 + r], left, g);
        H[p * 4 + s] ^= 1 << r;
        if (aborted) return null;
        g = v; pv = v; prev = r; out.push({ card: s * 13 + r, ns: v });
      }
    }
    return out;
  }
  /** Lewy NS w otwarte karty od początku lewy. */
  function tricks(hands, tr, ld, opts = {}) {
    deadline = opts.deadline || 0; aborted = false; nodes = 0; setup(hands, tr);
    let left = 0; for (let s = 0; s < 4; s++) left += POP[H[ld * 4 + s]];
    const v = value0(ld, [], left, opts.guess ?? 7);
    return aborted ? -1 : v;
  }
  /** Lewy strony rozgrywającej dla pięciu mian i czterech rozgrywających: [miano][miejsce]. */
  function table(hands, opts = {}) {
    const out = [];
    for (let t = 4; t >= 0; t--) {
      out[t] = []; aborted = false; nodes = 0; deadline = opts.deadline || 0; setup(hands, t);
      let g = [7, 7];
      for (const d of [0, 1, 2, 3]) { const v = value0((d + 1) & 3, [], 13, g[d & 1]); if (aborted) return null; g[d & 1] = v; out[t][d] = d & 1 ? 13 - v : v; }
    }
    return out;
  }
  function masks(hands) {
    const m = new Array(16).fill(0);
    hands.forEach((h, p) => h.forEach(c => { m[p * 4 + ((c / 13) | 0)] |= 1 << (c % 13); }));
    return m;
  }
  const api = { solve, tricks, table, masks, stats: () => ({ nodes, used }) };
  if (typeof module !== 'undefined') module.exports = api;
  root.DDS = api;
})(typeof self !== 'undefined' ? self : globalThis);
