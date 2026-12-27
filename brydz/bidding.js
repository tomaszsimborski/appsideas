// Licytacja: uproszczony Wspólny Język. Każda odzywka to reguła z warunkami
// (punkty, długości) i opisem, więc te same reguły służą botom do wyboru,
// graczowi do podpowiedzi, a rozgrywce do odgadywania rąk.
(function (root) {
  const R = typeof module !== 'undefined' ? require('./rules.js') : root.Rules;
  const { PASS, DBL, RDBL, bid, isBid, level, strain, side } = R;
  const HCP = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4];
  const C = 0, D = 1, H = 2, S = 3, N = 4;
  const SYM = ['♣', '♦', '♥', '♠', 'BA'];
  const major = s => s === H || s === S;

  function evaluate(hand) {
    const len = [0, 0, 0, 0], ranks = [[], [], [], []]; let hcp = 0;
    for (const c of hand) { const s = R.suit(c); len[s]++; ranks[s].push(R.rank(c)); hcp += HCP[R.rank(c)]; }
    ranks.forEach(r => r.sort((a, b) => b - a));
    const srt = len.slice().sort((a, b) => b - a);
    const has = (s, r) => ranks[s].includes(r);
    const e = { hcp, len, ranks, srt, has };
    e.bal = srt[3] >= 2 && srt[0] <= 5 && srt[2] >= 3;
    e.semi = srt[3] >= 2 && srt[0] <= 6;
    e.stop = s => has(s, 12) || has(s, 11) && len[s] > 1 || has(s, 10) && len[s] > 2 || has(s, 9) && len[s] > 3;
    e.top = s => ranks[s].filter(r => r >= 10).length;      // A K D
    e.good = s => e.top(s) >= 2 || e.top(s) === 1 && (has(s, 9) || has(s, 8));
    e.fit = s => {
      let p = hcp; const big = len[s] >= 4;
      for (let x = 0; x < 4; x++) if (x !== s) p += len[x] === 0 ? (big ? 4 : 3) : len[x] === 1 ? (big ? 3 : 2) : len[x] === 2 && big ? 1 : 0;
      return p + Math.max(0, len[s] - 5);
    };
    e.keys = t => [C, D, H, S].filter(s => has(s, 12)).length + (t < 4 && has(t, 11) ? 1 : 0);
    e.best = (set = [S, H, D, C]) => set.slice().sort((a, b) => len[b] - len[a] || b - a)[0];
    return e;
  }

  // Reguła: call, opis, warunki. h: punkty, l: {kolor: [min, max]}, fit: licz z układem,
  // f: 1 forsuje na okrążenie, 2 forsuje do dogranej, tag: jak partner ma odpowiadać.
  const rule = (call, text, o = {}) => ({ call, text, h: o.h || [0, 40], l: o.l || {}, ...o });
  function matches(r, e) {
    const p = r.fit !== undefined ? e.fit(r.fit) : e.hcp;
    if (p < r.h[0] || p > r.h[1]) return false;
    for (const s in r.l) if (e.len[s] < r.l[s][0] || e.len[s] > r.l[s][1]) return false;
    if (r.bal && !e.bal) return false;
    return !r.t || r.t(e);
  }
  const min = n => [n, 13];

  // ---------- Otwarcia ----------
  function openings(seatNo) {
    const light = e => e.hcp >= 12 || e.hcp + e.srt[0] + e.srt[1] >= 20;
    const out = [
      rule(bid(1, C), 'Silne 18+ PC w dowolnym układzie', { h: [18, 40], f: 1, tag: '1C' }),
      rule(bid(1, N), '15–17 PC, skład zrównoważony', { h: [15, 17], bal: true, l: { 2: [2, 4], 3: [2, 4], 0: [2, 5], 1: [2, 5] }, tag: '1N' }),
      rule(bid(1, S), '11–17 PC, co najmniej 5 pików', { h: [11, 17], l: { 3: min(5) }, t: e => light(e) && e.len[S] >= e.len[H] && e.len[S] >= Math.max(e.len[C], e.len[D]), tag: '1M' }),
      rule(bid(1, H), '11–17 PC, co najmniej 5 kierów', { h: [11, 17], l: { 2: min(5) }, t: e => light(e) && e.len[H] >= Math.max(e.len[C], e.len[D]), tag: '1M' }),
      rule(bid(1, D), '11–17 PC, co najmniej 4 kara', { h: [11, 17], l: { 1: min(4) }, t: e => light(e) && (e.len[D] >= e.len[C] || e.hcp < 15 && e.len[C] === 5 && e.len[D] === 4), tag: '1D' }),
      rule(bid(1, C), '15–17 PC z co najmniej 5 treflami', { h: [15, 17], l: { 0: min(5) }, f: 1, tag: '1C' }),
      rule(bid(2, C), '11–14 PC, 6 trefli albo 5 trefli i starsza czwórka', { h: [11, 14], l: { 0: min(5) }, t: e => light(e) && (e.len[C] >= 6 || !e.bal), tag: '2C' }),
      rule(bid(1, C), '12–14 PC, skład zrównoważony bez starszej piątki', { h: [12, 14], l: { 2: [0, 4], 3: [0, 4] }, f: 1, tag: '1C' }),
      rule(bid(1, S), '11–17 PC, co najmniej 5 pików', { h: [12, 17], l: { 3: min(5) }, tag: '1M' }),
      rule(bid(1, H), '11–17 PC, co najmniej 5 kierów', { h: [12, 17], l: { 2: min(5) }, tag: '1M' }),
    ];
    for (const s of [S, H]) out.push(rule(bid(4, s), 'Blok, 5–10 PC i 8 kart ' + SYM[s], { h: [5, 10], l: { [s]: min(8) }, tag: 'P' }));
    for (const s of [S, H, D, C]) out.push(rule(bid(3, s), 'Blok, 5–10 PC i 7 kart ' + SYM[s], { h: [5, 10], l: { [s]: min(7) }, t: e => e.top(s) >= 1, tag: 'P' }));
    if (seatNo < 3) {
      for (const s of [S, H, D]) out.push(rule(bid(2, s), 'Słabe dwa: 6–10 PC i 6 kart ' + SYM[s], { h: [6, 10], l: { [s]: [6, 6] }, t: e => e.good(s) && (s === S || e.len[S] < 4), tag: 'W2' }));
      out.push(rule(bid(2, N), '6–10 PC, co najmniej 5-5 na treflach i karach', { h: [6, 10], l: { 0: min(5), 1: min(5) }, tag: '2N' }));
    }
    out.push(rule(PASS, 'Za mało na otwarcie', { h: [0, 12] }));
    return out;
  }

  // ---------- Odpowiedzi na otwarcie partnera ----------
  const RESP = {
    '1C': () => [
      rule(bid(1, S), '7+ PC, co najmniej 4 piki', { h: [7, 40], l: { 3: min(4) }, t: e => e.len[S] > e.len[H] || e.len[S] >= 5 && e.len[S] === e.len[H], f: 1, tag: '1C1M' }),
      rule(bid(1, H), '7+ PC, co najmniej 4 kiery', { h: [7, 40], l: { 2: min(4) }, f: 1, tag: '1C1M' }),
      rule(bid(2, N), '12+ PC, skład zrównoważony bez starszej czwórki', { h: [12, 40], bal: true, l: { 2: [2, 3], 3: [2, 3] }, f: 2 }),
      rule(bid(2, D), '12+ PC, co najmniej 5 kar, forsuje do dogranej', { h: [12, 40], l: { 1: min(5), 2: [0, 3], 3: [0, 3] }, t: e => e.len[D] >= e.len[C], f: 2 }),
      rule(bid(2, C), '12+ PC, co najmniej 5 trefli, forsuje do dogranej', { h: [12, 40], l: { 0: min(5), 2: [0, 3], 3: [0, 3] }, f: 2 }),
      rule(bid(2, D), '12+ PC, co najmniej 4 kara, forsuje do dogranej', { h: [12, 40], l: { 1: min(4), 2: [0, 3], 3: [0, 3] }, f: 2 }),
      rule(bid(1, N), '9–11 PC, bez starszej czwórki', { h: [9, 11], l: { 2: [0, 3], 3: [0, 3] } }),
      rule(bid(1, D), 'Słabość: 0–6 PC albo 7–8 PC bez starszej czwórki', { h: [0, 8], tag: '1C1D', art: 1 }),
    ],
    '1D': () => [
      rule(bid(1, S), '6+ PC, co najmniej 4 piki', { h: [6, 40], l: { 3: min(4) }, t: e => e.len[S] > e.len[H] || e.len[S] >= 5 && e.len[S] === e.len[H], f: 1, tag: 'NS' }),
      rule(bid(1, H), '6+ PC, co najmniej 4 kiery', { h: [6, 40], l: { 2: min(4) }, f: 1, tag: 'NS' }),
      rule(bid(3, N), '13–15 PC, skład zrównoważony bez starszej czwórki', { h: [13, 15], bal: true, l: { 2: [2, 3], 3: [2, 3] } }),
      rule(bid(2, C), '11+ PC, trefle, forsuje', { h: [13, 40], l: { 0: min(3), 2: [0, 3], 3: [0, 3] }, f: 1, tag: '21' }),
      rule(bid(3, D), '10–12 PC z fitem karowym, inwit', { h: [10, 12], l: { 1: min(5), 2: [0, 3], 3: [0, 3] }, t: e => !e.bal }),
      rule(bid(2, C), '11+ PC, trefle, forsuje', { h: [11, 40], l: { 0: min(5), 2: [0, 3], 3: [0, 3] }, t: e => !e.bal, f: 1, tag: '21' }),
      rule(bid(2, N), '11–12 PC, inwit bez starszej czwórki', { h: [11, 12], l: { 2: [0, 3], 3: [0, 3] } }),
      rule(bid(2, D), '6–10 PC, co najmniej 4 kara', { h: [6, 10], l: { 1: min(4), 2: [0, 3], 3: [0, 3] }, t: e => !e.bal || e.hcp < 8 }),
      rule(bid(1, N), '6–10 PC, bez starszej czwórki', { h: [6, 10], l: { 2: [0, 3], 3: [0, 3] }, tag: '1XN' }),
      rule(bid(2, C), '11+ PC, trefle, forsuje', { h: [13, 40], f: 1, tag: '21' }),
      rule(PASS, 'Słaba ręka', { h: [0, 5] }),
    ],
    '1M': x => {
      const m = strain(x.open), o = [];
      o.push(rule(bid(4, m), 'Do gry: długi fit i słaba karta', { h: [0, 9], l: { [m]: min(5) }, t: e => e.srt[3] <= 1 }));
      o.push(rule(bid(2, N), '13+ PC z fitem ' + SYM[m] + ', forsuje do dogranej', { h: [14, 40], fit: m, l: { [m]: min(3) }, f: 2, tr: m }));
      o.push(rule(bid(3, m), 'Inwit z fitem, 11–13 punktów z układem', { h: [11, 13], fit: m, l: { [m]: min(3) }, tr: m }));
      o.push(rule(bid(2, m), 'Fit co najmniej 3 karty, 6–10 punktów', { h: [6, 10], fit: m, l: { [m]: min(3) }, tr: m }));
      if (m === H) o.push(rule(bid(1, S), '6+ PC, co najmniej 4 piki', { h: [6, 40], l: { 3: min(4) }, f: 1, tag: 'NS' }));
      if (m === S) o.push(rule(bid(2, H), '11+ PC, co najmniej 5 kierów, forsuje', { h: [11, 40], l: { 2: min(5) }, f: 1, tag: '21' }));
      o.push(rule(bid(2, D), '11+ PC, co najmniej 4 kara, forsuje', { h: [11, 40], l: { 1: min(4) }, t: e => e.len[D] >= e.len[C] && (e.hcp > 11 || e.len[D] > 4), f: 1, tag: '21' }));
      o.push(rule(bid(2, C), '11+ PC, trefle, forsuje', { h: [11, 40], l: { 0: min(3) }, t: e => e.hcp > 11 || e.len[C] > 4, f: 1, tag: '21' }));
      o.push(rule(bid(2, D), '11+ PC, co najmniej 4 kara, forsuje', { h: [12, 40], l: { 1: min(4) }, f: 1, tag: '21' }));
      o.push(rule(bid(1, N), '6–11 PC bez fitu', { h: [6, 12], l: { [m]: [0, 2] }, tag: '1XN' }));
      o.push(rule(bid(2, C), '11+ PC, trefle, forsuje', { h: [12, 40], f: 1, tag: '21' }));
      o.push(rule(PASS, 'Słaba ręka', { h: [0, 5] }));
      return o;
    },
    '1N': x => {
      const lo = x.info[x.pa].h[0], g = 25 - lo, inv = [g - 2, g - 1], nt = level(x.last); // 15–17: inwit 8–9, dograna 10+
      if (nt > 1) return generic(x);
      const o = [];
      const five = e => e.len[H] >= 5 || e.len[S] >= 5;
      o.push(rule(bid(2, H), 'Teksas: co najmniej 5 pików, dowolna siła', { l: { 3: min(5) }, t: e => e.len[S] >= e.len[H], f: 1, tag: 'TX', art: 1, tx: S }));
      o.push(rule(bid(2, D), 'Teksas: co najmniej 5 kierów, dowolna siła', { l: { 2: min(5) }, f: 1, tag: 'TX', art: 1, tx: H }));
      o.push(rule(bid(2, C), 'Stayman: pytanie o starszą czwórkę, od ' + inv[0] + ' PC', { h: [inv[0], 40], t: e => !five(e) && (e.len[H] === 4 || e.len[S] === 4) && e.srt[3] !== 3, f: 1, tag: 'ST', art: 1 }));
      o.push(rule(bid(6, N), 'Szlemik bez atu', { h: [33 - lo, 21], }));
      o.push(rule(bid(4, N), 'Inwit do szlemika bez atu', { h: [31 - lo, 32 - lo], quant: 1 }));
      o.push(rule(bid(3, N), 'Do gry', { h: [g, 30 - lo] }));
      o.push(rule(bid(2, N), 'Inwit do 3BA', { h: inv, t: e => e.semi }));
      o.push(rule(bid(3, N), 'Do gry', { h: inv, t: e => e.srt[0] >= 6 }));
      o.push(rule(bid(2, S), 'Teksas na trefle: 6 trefli, słaba karta', { h: [0, g - 2], l: { 0: min(6) }, f: 1, tag: 'TX', art: 1, tx: C }));
      o.push(rule(bid(3, C), 'Teksas na kara: 6 kar, słaba karta', { h: [0, g - 2], l: { 1: min(6) }, f: 1, tag: 'TX', art: 1, tx: D }));
      o.push(rule(PASS, 'Za mało na dograną', { h: [0, g - 1] }));
      return o;
    },
    '2C': () => [
      rule(bid(2, D), 'Pytanie, od 11 PC', { h: [11, 40], f: 1, tag: '2C2D', art: 1 }),
      rule(bid(2, S), '7–10 PC, co najmniej 5 pików, bez forsingu', { h: [7, 10], l: { 3: min(5) } }),
      rule(bid(2, H), '7–10 PC, co najmniej 5 kierów, bez forsingu', { h: [7, 10], l: { 2: min(5) } }),
      rule(bid(3, C), '8–10 PC z fitem treflowym', { h: [8, 10], l: { 0: min(3) } }),
      rule(PASS, 'Bez szans na dograną', { h: [0, 10] }),
    ],
    W2: x => {
      const m = strain(x.open), o = [];
      if (major(m)) {
        o.push(rule(bid(4, m), 'Dograna z fitem', { h: [16, 40], fit: m, l: { [m]: min(2) } }));
        o.push(rule(bid(4, m), 'Podniesienie bloku', { h: [0, 15], l: { [m]: min(4) }, t: e => e.srt[3] <= 1 }));
      }
      o.push(rule(bid(3, N), 'Do gry', { h: [16, 40], t: e => e.semi && [C, D, H, S].every(s => s === m || e.stop(s)) }));
      for (const s of [S, H, D, C]) if (s !== m) o.push(rule(x.cheap(s), '16+ PC, co najmniej 5 kart ' + SYM[s] + ', forsuje', { h: [16, 40], l: { [s]: min(5) }, f: 1 }));
      o.push(rule(bid(3, N), 'Do gry', { h: [17, 40] }));
      o.push(rule(bid(3, m), 'Podniesienie bloku', { h: [0, 15], l: { [m]: min(3) } }));
      o.push(rule(PASS, 'Bez szans na dograną', { h: [0, 15] }));
      return o;
    },
    P: x => {
      const m = strain(x.open), o = [];
      if (level(x.open) > 3) return generic(x);
      if (major(m)) {
        o.push(rule(bid(4, m), 'Do gry', { h: [15, 40], fit: m, l: { [m]: min(1) } }));
        o.push(rule(bid(4, m), 'Podniesienie bloku', { h: [0, 14], l: { [m]: min(3) } }));
      }
      o.push(rule(bid(3, N), 'Do gry', { h: [16, 40], t: e => [C, D, H, S].every(s => s === m || e.stop(s)) && (e.len[m] >= 2) }));
      if (!major(m)) o.push(rule(bid(5, m), 'Do gry', { h: [18, 40], fit: m, l: { [m]: min(2) } }));
      o.push(rule(PASS, 'Bez szans na dograną'));
      return o;
    },
    '2N': () => [
      rule(bid(5, D), 'Do gry', { h: [15, 40], l: { 1: min(4) } }), rule(bid(5, C), 'Do gry', { h: [15, 40], l: { 0: min(4) } }),
      rule(bid(3, N), 'Do gry', { h: [17, 40] }),
      rule(bid(3, D), 'Wybór koloru', { t: e => e.len[D] > e.len[C] }), rule(bid(3, C), 'Wybór koloru'),
    ],
  };

  // ---------- Dalszy ciąg znanych sekwencji ----------
  const NEXT = {
    '1C1D': x => {
      const o = [
        rule(bid(2, N), '21–23 PC, skład zrównoważony', { h: [21, 23], bal: true }),
        rule(bid(1, N), '18–20 PC, skład zrównoważony', { h: [18, 20], bal: true }),
        rule(bid(2, S), '18–20 PC, co najmniej 5 pików', { h: [18, 20], l: { 3: min(5) }, t: e => e.len[S] >= e.len[H] }),
        rule(bid(2, H), '18–20 PC, co najmniej 5 kierów', { h: [18, 20], l: { 2: min(5) } }),
        rule(bid(3, D), '18–20 PC, co najmniej 6 kar', { h: [18, 20], l: { 1: min(6) } }),
        rule(bid(3, C), '18–20 PC, co najmniej 6 trefli', { h: [18, 20], l: { 0: min(6) } }),
        rule(bid(2, D), 'Bardzo silna ręka, sztuczne, forsuje', { h: [18, 40], f: 1, art: 1, tag: '1C1D2D' }),
        rule(bid(2, C), '15–17 PC, co najmniej 5 trefli', { h: [15, 17], l: { 0: min(5) }, t: e => e.len[C] >= 6 || e.len[H] < 4 && e.len[S] < 4 }),
        rule(bid(1, H), '12–17 PC, kiery (możliwe 3 karty)', { h: [12, 17], l: { 2: min(4) } }),
        rule(bid(1, S), '12–17 PC, piki (możliwe 3 karty)', { h: [12, 17], l: { 3: min(4) } }),
        rule(bid(1, H), '12–17 PC, kiery (możliwe 3 karty)', { h: [12, 17], l: { 2: min(3) } }),
        rule(bid(1, S), '12–17 PC, piki (możliwe 3 karty)', { h: [12, 17], l: { 3: min(3) } }),
        rule(bid(1, H), '12–17 PC, kiery (możliwe 3 karty)', { h: [12, 17] }),
      ];
      return o;
    },
    '1C1D2D': () => [
      rule(bid(2, S), '5–8 PC, co najmniej 5 pików', { h: [5, 8], l: { 3: min(5) }, f: 2 }),
      rule(bid(3, H), '5–8 PC, co najmniej 5 kierów', { h: [5, 8], l: { 2: min(5) }, f: 2 }),
      rule(bid(3, D), '5–8 PC, co najmniej 5 kar', { h: [5, 8], l: { 1: min(5) }, f: 2 }),
      rule(bid(3, C), '5–8 PC, co najmniej 5 trefli', { h: [5, 8], l: { 0: min(5) }, f: 2 }),
      rule(bid(2, N), '5–8 PC, bez piątki', { h: [5, 8], f: 2 }),
      rule(bid(2, H), '0–4 PC, sztuczne', { h: [0, 4], f: 1, art: 1 }),
    ],
    '1C1M': x => {
      const m = strain(x.lastOf(x.pa)), o = [];
      o.push(rule(bid(2, N), '18–20 PC, skład zrównoważony, forsuje do dogranej', { h: [18, 20], bal: true, l: { [m]: [2, 3] }, f: 2 }));
      o.push(rule(bid(2, D), '18+ PC, sztuczne, forsuje do dogranej', { h: [18, 40], f: 2, art: 1 }));
      o.push(rule(bid(3, m), '15–17 PC z fitem, inwit', { h: [15, 17], l: { [m]: min(4) }, tr: m }));
      o.push(rule(bid(2, m), '12–14 PC z fitem', { h: [12, 14], l: { [m]: min(4) }, tr: m }));
      if (m === H) o.push(rule(bid(1, S), '12–17 PC, 4 piki', { h: [12, 17], l: { 3: min(4) } }));
      o.push(rule(bid(2, C), '15–17 PC, co najmniej 5 trefli', { h: [15, 17], l: { 0: min(5) } }));
      o.push(rule(bid(1, N), '12–14 PC, skład zrównoważony', { h: [12, 14] }));
      return o;
    },
    // rebid po naturalnym otwarciu i odpowiedzi nowym kolorem
    NS: x => {
      const op = strain(x.open), m = strain(x.lastOf(x.pa)), o = [];
      o.push(rule(bid(4, m), 'Dograna z fitem', { h: [19, 40], fit: m, l: { [m]: min(4) }, tr: m }));
      o.push(rule(bid(3, m), 'Inwit z fitem, 16–18 punktów', { h: [16, 18], fit: m, l: { [m]: min(4) }, tr: m }));
      o.push(rule(bid(2, m), 'Fit, 11–15 punktów', { h: [11, 15], fit: m, l: { [m]: min(4) }, tr: m }));
      if (op === D && m === H) o.push(rule(bid(1, S), '11–17 PC, 4 piki', { h: [11, 17], l: { 3: min(4) } }));
      o.push(rule(bid(3, op), '15–17 PC, co najmniej 6 kart ' + SYM[op], { h: [15, 17], l: { [op]: min(6) } }));
      for (let s = op + 1; s < 4; s++) if (s !== m && !(op === D && m === H && s === S)) o.push(rule(x.cheap(s), '15–17 PC, 4 karty ' + SYM[s] + ', forsuje', { h: [16, 17], l: { [s]: min(4), [op]: min(5) }, f: 1 }));
      o.push(rule(bid(2, N), '16–17 PC, skład zrównoważony', { h: [16, 17], t: e => e.semi && e.len[op] === 5 }));
      o.push(rule(bid(2, op), '11–14 PC, co najmniej 6 kart ' + SYM[op], { h: [11, 14], l: { [op]: min(6) } }));
      for (let s = op - 1; s >= 0; s--) o.push(rule(bid(2, s), '11–17 PC, co najmniej 4 karty ' + SYM[s], { h: [11, 17], l: { [s]: min(4) }, t: e => !e.bal || e.len[s] >= 5 }));
      o.push(rule(bid(1, N), '11–15 PC, skład zrównoważony', { h: [11, 15], t: e => e.semi || e.len[m] <= 1 }));
      o.push(rule(bid(2, op), '11–17 PC, co najmniej 5 kart ' + SYM[op], { h: [11, 17], l: { [op]: min(5) } }));
      o.push(rule(bid(1, N), '11–15 PC, skład zrównoważony', { h: [11, 17] }));
      return o;
    },
    // rebid po odpowiedzi 1BA
    '1XN': x => {
      const op = strain(x.open), o = [];
      o.push(rule(bid(3, op), '15–17 PC, co najmniej 6 kart ' + SYM[op], { h: [15, 17], l: { [op]: min(6) } }));
      for (let s = op - 1; s >= 0; s--) o.push(rule(bid(3, s), '16–17 PC, dwa kolory co najmniej 5-5', { h: [16, 17], l: { [s]: min(5), [op]: min(5) } }));
      for (let s = op + 1; s < 4; s++) o.push(rule(bid(2, s), '16–17 PC, co najmniej 4 karty ' + SYM[s], { h: [16, 17], l: { [s]: min(4), [op]: min(5) } }));
      o.push(rule(bid(2, N), 'Inwit, 16–17 PC', { h: [16, 17], t: e => e.semi }));
      o.push(rule(bid(2, op), '11–14 PC, co najmniej 6 kart ' + SYM[op], { h: [11, 14], l: { [op]: min(6) } }));
      for (let s = op - 1; s >= 0; s--) o.push(rule(bid(2, s), '11–17 PC, co najmniej 4 karty ' + SYM[s], { h: [11, 17], l: { [s]: min(4) }, t: e => !e.bal }));
      o.push(rule(PASS, 'Bez dodatków', { h: [11, 15] })); o.push(rule(PASS, 'Bez dodatków'));
      return o;
    },
    21: x => {
      const op = strain(x.open), r = strain(x.lastOf(x.pa)), o = [];
      if (r === H) o.push(rule(bid(4, H), 'Fit kierowy, 11–14 PC', { h: [11, 14], l: { 2: min(3) }, tr: H }), rule(bid(3, H), 'Fit kierowy z nadwyżką, forsuje', { h: [15, 17], l: { 2: min(3) }, f: 2, tr: H }));
      if (major(op)) o.push(rule(bid(3, op), '15–17 PC, co najmniej 6 kart ' + SYM[op] + ', forsuje', { h: [15, 17], l: { [op]: min(6) }, f: 2 }));
      if (op === S) o.push(rule(bid(2, H), '11–17 PC, co najmniej 4 kiery', { h: [11, 17], l: { 2: min(4) }, f: 1 }));
      if (major(op)) o.push(rule(bid(2, op), '11–14 PC, co najmniej 6 kart ' + SYM[op], { h: [11, 14], l: { [op]: min(6) }, f: 1 }));
      if (r === C && op !== D) o.push(rule(bid(2, D), '11–17 PC, co najmniej 4 kara', { h: [11, 17], l: { 1: min(4) }, f: 1 }));
      if (r < 2) o.push(rule(bid(3, r), 'Fit ' + SYM[r] + ', co najmniej 4 karty', { h: [13, 17], l: { [r]: min(4) }, f: 1 }));
      if (op === D) o.push(rule(bid(2, H), '11–17 PC, 4 kiery', { h: [11, 17], l: { 2: min(4) }, f: 1 }), rule(bid(2, S), '11–17 PC, 4 piki', { h: [11, 17], l: { 3: min(4) }, f: 1 }));
      o.push(rule(bid(3, N), '15–17 PC, skład zrównoważony', { h: [15, 17], t: e => e.semi }));
      o.push(rule(bid(2, N), '11–14 PC, skład zrównoważony', { h: [11, 14], t: e => e.semi, f: 1 }));
      o.push(rule(bid(2, op), '11–14 PC, bez dodatków', { h: [11, 17], f: 1 }));
      return o;
    },
    '2C2D': () => [
      rule(bid(2, H), '4 kiery', { l: { 2: min(4) }, f: 1 }), rule(bid(2, S), '4 piki', { l: { 3: min(4) }, f: 1 }),
      rule(bid(2, N), '13–14 PC, 6 trefli bez starszej czwórki', { h: [13, 14], l: { 0: min(6) } }),
      rule(bid(3, C), '11–12 PC, 6 trefli bez starszej czwórki', { h: [11, 12], l: { 0: min(5) } }),
      rule(bid(3, C), '6 trefli bez starszej czwórki'),
    ],
    ST: () => [
      rule(bid(2, H), '4 kiery', { l: { 2: [4, 5] }, tag: 'STA' }), rule(bid(2, S), '4 piki, bez 4 kierów', { l: { 3: [4, 5], 2: [0, 3] }, tag: 'STA' }),
      rule(bid(2, D), 'Bez starszej czwórki', { l: { 2: [0, 3], 3: [0, 3] }, tag: 'STA', art: 1 }),
    ],
    STA: x => {
      const a = strain(x.lastOf(x.pa)), lo = x.info[x.pa].h[0], g = 25 - lo, o = [];
      if (major(a)) {
        o.push(...slam(x, a));
        o.push(rule(bid(4, a), 'Dograna z fitem', { h: [g, 40], fit: a, l: { [a]: min(4) }, tr: a }), rule(bid(3, a), 'Inwit z fitem', { h: [0, g - 1], fit: a, l: { [a]: min(4) }, tr: a }));
      }
      const oth = a === H ? { 3: [4, 4] } : {};
      o.push(rule(bid(6, N), 'Szlemik bez atu', { h: [33 - lo, 40] }), rule(bid(4, N), 'Inwit do szlemika bez atu', { h: [31 - lo, 32 - lo], quant: 1 }));
      o.push(rule(bid(3, N), a === H ? 'Do gry, 4 piki' : 'Do gry', { h: [g, 40], l: oth, tag: 'STB' }), rule(bid(2, N), a === H ? 'Inwit, 4 piki' : 'Inwit', { h: [0, g - 1], l: oth, tag: 'STB' }));
      return o;
    },
    STB: x => {
      const e = [], hi = x.info[x.me].h[1], first = x.lastOf(x.me);
      const inv = level(x.last) === 2;
      if (strain(first) === H) {
        if (inv) e.push(rule(bid(4, S), 'Fit pikowy, przyjęty inwit', { h: [hi, 40], l: { 3: min(4) } }), rule(bid(3, S), 'Fit pikowy', { l: { 3: min(4) } }));
        else e.push(rule(bid(4, S), 'Fit pikowy', { l: { 3: min(4) } }));
      }
      if (inv) e.push(rule(bid(3, N), 'Przyjęty inwit', { h: [hi - 1, 40] }));
      e.push(rule(PASS, inv ? 'Minimum' : 'Koniec licytacji'));
      return e;
    },
    TX: x => {
      const t = x.meaning(x.pa).tx, o = [];
      if (major(t)) o.push(rule(bid(3, t), 'Przyjęty teksas: maksimum i 4 karty ' + SYM[t], { h: [17, 17], l: { [t]: min(4) }, tag: 'TXA', tr: t }));
      o.push(rule(t === D ? bid(3, D) : x.cheap(t), 'Przyjęty teksas', { tag: 'TXA' }));
      return o;
    },
    TXA: x => {
      const t = x.meaning(x.me).tx, lo = x.info[x.pa].h[0], g = 25 - lo, o = [];
      if (!major(t)) return [rule(PASS, 'Koniec licytacji')];
      o.push(...slam(x, t, 6));
      const top = level(x.last) === 3;
      o.push(rule(bid(4, t), 'Dograna, co najmniej 6 kart ' + SYM[t], { h: [g, 40], fit: t, l: { [t]: min(top ? 5 : 6) } }));
      if (!top) o.push(rule(bid(3, t), 'Inwit, co najmniej 6 kart ' + SYM[t], { h: [g - 2, g - 1], fit: t, l: { [t]: min(6) } }));
      o.push(rule(bid(6, N), 'Szlemik bez atu', { h: [33 - lo, 40] }));
      o.push(rule(bid(3, N), 'Wybór dogranej: 3BA albo 4' + SYM[t], { h: [g, 40], l: { [t]: [5, 5] }, tag: 'TXB' }));
      if (!top) o.push(rule(bid(2, N), 'Inwit, 5 kart ' + SYM[t], { h: [g - 2, g - 1], l: { [t]: [5, 5] }, tag: 'TXB' }));
      o.push(rule(PASS, 'Za mało na inwit', { h: [0, g - 1] }));
      return o;
    },
    TXB: x => {
      const t = strain(x.lastOf(x.me)), hi = x.info[x.me].h[1];
      if (level(x.last) === 3) return [rule(bid(4, t), 'Fit, co najmniej 3 karty ' + SYM[t], { l: { [t]: min(3) } }), rule(PASS, 'Koniec licytacji')];
      return [
        rule(bid(4, t), 'Fit i przyjęty inwit', { h: [hi - 1, 40], l: { [t]: min(3) } }), rule(bid(3, N), 'Przyjęty inwit', { h: [hi - 1, 40] }),
        rule(bid(3, t), 'Fit, minimum', { l: { [t]: min(3) } }), rule(PASS, 'Minimum'),
      ];
    },
    BW: x => {
      const t = x.trump(), k = (n, q) => e => { const a = e.keys(t); return n.includes(a) && (q === undefined || (t < 4 && (e.has(t, 10) || e.len[t] + x.info[x.pa].l[t][0] >= 10)) === q); };
      return [
        rule(bid(5, C), '0 lub 3 wartości (asy i król atutowy)', { t: k([0, 3]), tag: 'BWA', f: 1, art: 1 }),
        rule(bid(5, D), '1 lub 4 wartości (asy i król atutowy)', { t: k([1, 4]), tag: 'BWA', f: 1, art: 1 }),
        rule(bid(5, H), '2 wartości bez damy atutowej', { t: k([2, 5], false), tag: 'BWA', f: 1, art: 1 }),
        rule(bid(5, S), '2 wartości i dama atutowa', { t: k([2, 5]), tag: 'BWA', f: 1, art: 1 }),
      ];
    },
    BWA: x => {
      const t = x.trump(), a = strain(x.last), strong = x.info[x.pa].h[0] >= 11, P = x.info[x.pa].h[0] + 1;
      const all = e => { const k = e.keys(t), v = a === C ? (k <= 2 && strong ? 3 : 0) : a === D ? (k <= 1 && strong ? 4 : 1) : 2; return k + v; };
      const five = x.cheap(t), o = [];
      o.push(rule(bid(7, t), 'Szlem, mamy wszystkie wartości', { t: e => all(e) >= 5 && e.fit(t) + P >= 38 }));
      o.push(rule(bid(6, t), 'Szlemik', { t: e => all(e) >= 4 }));
      if (level(five) === 5) o.push(rule(five, 'Brakuje dwóch wartości, koniec', { sign: 1 }));
      if (five > x.last && t === a) o.push(rule(PASS, 'Brakuje dwóch wartości, koniec'));
      if (t === a) return [o[0], o[1], rule(PASS, 'Brakuje dwóch wartości, koniec')];
      o.push(rule(bid(6, t), 'Szlemik'));
      return o;
    },
    ADV: x => advance(x),
  };

  // ---------- Obrona ----------
  const unbid = x => [S, H, D, C].filter(s => !x.oppSuits.includes(s));
  function defend(x) {                     // pierwsza odzywka po otwarciu przeciwnika
    const o = [], last = x.last, lv = level(last), os = strain(last), re = x.passes === 2 && lv <= 2 ? 3 : 0;
    if (os === N) {
      if (lv === 1) {
        o.push(rule(DBL, 'Karna, 15+ PC', { h: [15, 40] }));
        for (const s of [S, H, D, C]) o.push(rule(bid(2, s), '10–14 PC, dobry kolor ' + SYM[s], { h: [10, 14], l: { [s]: min(5) }, t: e => e.good(s) && (e.len[s] >= 6 || !e.bal) }));
      }
      o.push(rule(PASS, 'Brak dobrego długiego koloru i układu do kontry')); return o;
    }
    const others = [S, H, D, C].filter(s => s !== os), len3 = e => others.every(s => e.len[s] >= 3 || !major(s) && e.len[s] >= 2 && !major(os));
    const real = !(last === bid(1, C)); // 1 trefl może być na dwóch kartach
    if (lv === 1) {
      o.push(rule(DBL, 'Silna ręka, 18+ PC', { h: [18 - re, 40], tag: 'ADV', f: 1, x: 1 }));
      o.push(rule(bid(1, N), '15–18 PC z zatrzymaniem', { h: [15 - re, 18 - re], bal: true, t: e => e.stop(os), tag: '1N' }));
    }
    if (lv === 2) o.push(rule(DBL, 'Silna ręka, 18+ PC', { h: [18, 40], tag: 'ADV', f: 1, x: 1 }), rule(bid(2, N), '15–18 PC z zatrzymaniem', { h: [15 - re, 18 - re], bal: true, t: e => e.stop(os) }));
    if (lv === 3) o.push(rule(bid(3, N), 'Do gry, 16+ PC z zatrzymaniem', { h: [16, 40], t: e => e.stop(os) && e.semi }));
    for (const s of [S, H, D, C]) {
      if (s === os && real) continue;
      const c = x.cheap(s), l = level(c); if (l > 4) continue;
      if (l === 1) o.push(rule(c, '8–17 PC, co najmniej 5 kart ' + SYM[s], { h: [8, 17], l: { [s]: min(5) }, t: e => s === e.best() && (e.good(s) || e.hcp >= 11) }));
      else if (l === 2) o.push(rule(c, '11–17 PC, co najmniej 5 kart ' + SYM[s], { h: [11 - re, 17], l: { [s]: min(5) }, t: e => s === e.best() && e.good(s) && (e.len[s] >= 6 || e.hcp >= 13 - re && !e.bal) }));
      else o.push(rule(c, '13–17 PC, co najmniej 5 kart ' + SYM[s], { h: [13, 17], l: { [s]: min(l === 3 ? 5 : 6) }, t: e => s === e.best() && e.good(s) && (e.len[s] >= 6 || e.hcp >= 15) }));
      if (lv === 1 && !re) { const j = c + 5; if (level(j) <= 3) o.push(rule(j, 'Blok, 5–10 PC i ' + (level(j) + 4) + ' kart ' + SYM[s], { h: [5, 10], l: { [s]: min(level(j) + 4) }, t: e => e.good(s) })); }
    }
    if (last < bid(4, H)) o.push(rule(DBL, 'Wywoławcza: od ' + (12 - re + (lv > 1 ? 1 : 0)) + ' PC, krótko w ' + SYM[os], { h: [12 - re + (lv > 1 ? 1 : 0), 40], l: real ? { [os]: [0, 2] } : {}, t: e => len3(e), tag: 'ADV', f: 1, x: 1 }));
    o.push(rule(PASS, 'Brak dobrego długiego koloru i układu do kontry', { h: [0, 17] }));
    return o;
  }
  // odpowiedź na kontrę wywoławczą partnera
  function advance(x) {
    const os = strain(x.last), lv = level(x.last), o = [], sets = unbid(x);
    const free = x.lastBy !== x.lastBidBeforeDouble && x.rhoBid;
    if (os === N) return [rule(PASS, 'Zgoda')];
    if (lv <= 3) o.push(rule(PASS, 'Karnie: długie atuty przeciwnika', { h: [5, 40], l: { [os]: min(5) }, t: e => e.top(os) >= 2 && e.stop(os) }));
    for (const s of [S, H]) if (sets.includes(s) && x.cheap(s) < bid(4, s)) o.push(rule(bid(4, s), 'Dograna', { h: [12, 40], l: { [s]: min(5) } }));
    o.push(rule(x.cheap(os), 'Silna karta, pytanie o kolor', { h: [12, 40], t: e => [H, S].some(s => sets.includes(s) && e.len[s] === 4) && x.cheap(os) <= bid(3, D), f: 1, art: 1 }));
    const nt = x.cheap(N), nl = level(nt);
    if (nl <= 3) o.push(rule(bid(3, N), 'Do gry', { h: [13, 40], t: e => e.stop(os) }));
    for (const s of sets) {
      const c = x.cheap(s), l = level(c);
      if (l < 3) o.push(rule(c + 5, '9–12 PC, co najmniej 4 karty ' + SYM[s], { h: [9, 12], l: { [s]: min(4) }, t: e => e.best(sets) === s && (major(s) || !e.stop(os)) }));
    }
    if (nl === 1) o.push(rule(nt, '7–10 PC z zatrzymaniem', { h: [7, 10], t: e => e.stop(os) && !sets.some(s => major(s) && e.len[s] >= 4) }));
    if (nl <= 2) o.push(rule(bid(2, N), '11–12 PC z zatrzymaniem', { h: [11, 12], t: e => e.stop(os) }));
    for (const s of sets) { const c = x.cheap(s); if (level(c) <= (free ? 3 : 7)) o.push(rule(c, (free ? '6–10' : '0–8') + ' PC, najlepszy kolor ' + SYM[s], { h: free ? [6 + (level(c) > 2 ? 2 : 0), 11] : [0, 11], l: { [s]: min(4) }, t: e => { const m = sets.filter(major).sort((a, b) => e.len[b] - e.len[a])[0]; const b = m !== undefined && e.len[m] >= 4 ? m : e.best(sets); return b === s && (!free || e.len[s] >= 4); } })); }
    if (free) o.push(rule(PASS, 'Bez wartości', { h: [0, 10] }));
    for (const s of sets) o.push(rule(x.cheap(s), 'Najlepszy kolor', { l: { [s]: min(3) }, t: e => e.best(sets) === s }));
    return o;
  }
  // partner wszedł kolorem
  function supportOvercall(x) {
    const t = strain(x.lastOf(x.pa)), o = [], pLen = x.info[x.pa].l[t][0], need = 8 - pLen, c = x.cheap(t), l = level(c), os = x.oppSuits;
    if (t < 4) {
      if (major(t)) o.push(rule(bid(4, t), 'Dograna z fitem', { h: [14, 40], fit: t, l: { [t]: min(Math.max(2, need)) }, tr: t }));
      if (l <= 2) o.push(rule(c + (l === 1 ? 5 : 0) + 5, 'Inwit z fitem', { h: [11, 13], fit: t, l: { [t]: min(Math.max(2, need)) }, tr: t }));
      if (l <= 2) o.push(rule(l === 1 ? c + 5 : c, 'Fit, 6–10 punktów', { h: [6, 10], fit: t, l: { [t]: min(Math.max(2, need)) }, tr: t }));
      if (l === 3) o.push(rule(c, 'Fit, 8–13 punktów', { h: [8, 13], fit: t, l: { [t]: min(need + 1) }, tr: t }));
    }
    const nt = x.cheap(N), stops = e => os.every(s => e.stop(s));
    o.push(rule(bid(3, N), 'Do gry z zatrzymaniem', { h: [14, 40], t: stops }));
    if (nt <= bid(2, N)) o.push(rule(bid(2, N), 'Inwit, 12–13 PC z zatrzymaniem', { h: [12, 13], t: stops }));
    for (const s of unbid(x)) if (s !== t) { const b = x.cheap(s), bl = level(b); if (bl <= 3) o.push(rule(b, 'Co najmniej 5 kart ' + SYM[s] + ', od ' + (6 + bl * 2) + ' PC', { h: [6 + bl * 2, 40], l: { [s]: min(5) }, t: e => e.good(s) || e.len[s] > 5, f: 1 })); }
    if (nt === bid(1, N)) o.push(rule(nt, '8–11 PC z zatrzymaniem', { h: [8, 11], t: stops }));
    if (os.length && x.cheap(os[0]) < bid(3, N)) o.push(rule(x.cheap(os[0]), 'Silna karta, forsuje', { h: [14, 40], f: 1, art: 1 }));
    o.push(rule(PASS, 'Bez wartości do licytacji', { h: [0, 13] }));
    return o;
  }
  // partner otworzył, przeciwnik wszedł
  function compete(x) {
    const op = strain(x.open), lv1 = level(x.open), os = strain(x.last), ol = level(x.last), o = [], stop = e => os === N || e.stop(os);
    if (x.openTag === '1N') {
      o.push(rule(bid(3, N), 'Do gry z zatrzymaniem', { h: [10, 40], t: stop }));
      for (const s of [S, H, D, C]) if (s !== os) {
        const c = x.cheap(s);
        if (level(c) === 2) o.push(rule(c, 'Co najmniej 5 kart ' + SYM[s] + ', bez forsingu', { h: [4, 9], l: { [s]: min(5) } }));
        if (level(c) <= 3) o.push(rule(bid(3, s), 'Co najmniej 5 kart ' + SYM[s] + ', forsuje do dogranej', { h: [10, 40], l: { [s]: min(5) }, f: 2 }));
      }
      o.push(rule(DBL, 'Siłowa, od 9 PC', { h: [9, 40] }), rule(PASS, 'Bez wartości', { h: [0, 9] })); return o;
    }
    if (lv1 > 1) {
      if (op < 4) { const c = x.cheap(op), n = level(c) + 6 - x.info[x.pa].l[op][0]; if (level(c) <= 4) o.push(rule(c, 'Podniesienie bloku', { l: { [op]: min(Math.max(2, n)) } })); }
      o.push(rule(PASS, 'Bez dodatków')); return o;
    }
    if (op !== C) {
      const c = x.cheap(op), l = level(c);
      if (major(op) && c <= bid(4, op)) o.push(rule(bid(4, op), 'Dograna z fitem', { h: [13, 40], fit: op, l: { [op]: min(l === 4 ? 4 : 3) }, tr: op }));
      if (l <= 3 && os < 4) o.push(rule(bid(3, op), 'Inwit z fitem', { h: [11, 12], fit: op, l: { [op]: min(3) }, tr: op }));
      if (l <= 2) o.push(rule(c, 'Fit, 6–10 punktów', { h: [6, 10], fit: op, l: { [op]: min(op === D ? 4 : 3) }, tr: op }));
      if (l === 3) o.push(rule(c, 'Fit, 8–12 punktów', { h: [8, 12], fit: op, l: { [op]: min(4) }, tr: op }));
    }
    const free = [S, H, D, C].filter(s => s !== os && (s !== op || op === C));
    for (const s of free) { const c = x.cheap(s), l = level(c), h = l === 1 ? 7 : l === 2 ? 10 : 13; if (l <= 3) o.push(rule(c, h + '+ PC, co najmniej 5 kart ' + SYM[s] + ', forsuje', { h: [h, 40], l: { [s]: min(5) }, t: e => s === e.best(free), f: 1 })); }
    if (os < 4 && ol <= 3) { const ms = [S, H].filter(s => s !== os && s !== op); if (ms.length) o.push(rule(DBL, 'Negatywna: od ' + (5 + ol * 2) + ' PC i starsza czwórka', { h: [5 + ol * 2, 40], l: ms.length === 1 ? { [ms[0]]: min(4) } : {}, t: e => ms.some(s => e.len[s] >= 4), f: 1, x: 1 })); }
    const nt = x.cheap(N), nl = level(nt);
    if (nl <= 3) o.push(rule(bid(3, N), 'Do gry z zatrzymaniem', { h: [13, 40], t: stop }));
    if (nl <= 2) o.push(rule(bid(2, N), 'Inwit z zatrzymaniem', { h: [11, 12], t: stop }));
    if (nl === 1) o.push(rule(nt, '8–10 PC z zatrzymaniem', { h: [8, 10], t: stop }));
    if (os < 4 && ol <= 3) o.push(rule(DBL, 'Siłowa, od 11 PC', { h: [11, 40], f: 1, x: 1 }));
    if (os === N) o.push(rule(DBL, 'Karna, od 9 PC', { h: [9, 40] }));
    o.push(rule(PASS, 'Bez wartości do licytacji', { h: [0, 11] }));
    return o;
  }

  // ---------- Ogólne zasady, gdy skończyły się tabele ----------
  const partnerPts = i => Math.min(i.h[0] + 1, i.h[1]);
  function slam(x, t, mine = 0) {
    const P = partnerPts(x.info[x.pa]), o = [];
    const extra = mine ? { [t]: min(mine) } : {};
    if (x.cheap(N) <= bid(4, N) && !x.asked) o.push(rule(bid(4, N), 'Pytanie o asy (Blackwood), atu ' + SYM[t], { h: [33 - P, 40], fit: t, l: extra, tag: 'BW', f: 1, tr: t, art: 1 }));
    return o;
  }
  function generic(x) {
    const said = x.meaning(x.pa);
    if (said && said.sign && x.lastBy === x.pa) return [rule(PASS, 'Koniec licytacji')];
    const o = [], P = x.info[x.pa], M = x.info[x.me], p = partnerPts(P), last = x.last, ours = side(x.lastBy) === side(x.me);
    const g = 25 - p, lastStr = strain(last), lv = level(last);
    const pm = x.meaning(x.pa), forced = pm && pm.f && x.rhoPass && !(ours && last >= bid(3, N) && !pm.art && pm.f === 2);
    const gf = x.gf && last < bid(3, N);
    const inGame = ours && (last >= bid(4, H) || last === bid(3, N) || last >= bid(5, C));
    const need = s => Math.max(0, 8 - P.l[s][0]);
    const suits = [S, H, D, C].filter(s => !x.oppSuits.includes(s) || P.l[s][0] >= 5);
    const known = suits.filter(s => P.l[s][0] >= 3 || M.l[s][0] + P.l[s][0] >= 7);
    const maj = known.filter(major).sort((a, b) => (M.l[b][0] + P.l[b][0]) - (M.l[a][0] + P.l[a][0]));
    const minr = known.filter(s => !major(s));
    const stops = e => x.oppSuits.every(s => e.stop(s));
    const invite = [Math.max(0, g - 2), g - 1], room = P.h[1] + g - 2 >= 25 && P.h[1] > P.h[0];
    const len = (s, n) => ({ [s]: min(Math.max(M.l[s][0], n)) });

    // szlemik
    for (const s of maj) if (last < bid(4, N)) o.push(...slam(x, s).map(r => ({ ...r, l: len(s, need(s)) })));
    for (const s of minr) if (last < bid(4, N) && P.l[s][0] >= 4) o.push(...slam(x, s).map(r => ({ ...r, l: len(s, need(s)) })));
    if (last < bid(6, N) && ours) o.push(rule(bid(6, N), 'Szlemik bez atu', { h: [34 - p, 40], t: e => stops(e) && e.semi }));

    if (inGame) {
      if (last === bid(3, N) && x.lastBy === x.pa) for (const s of maj) if (P.l[s][0] >= 5 || M.l[s][0] < 3) o.push(rule(bid(4, s), 'Fit, lepsza dograna', { l: { [s]: min(need(s)) }, t: e => e.len[s] >= 4 ? e.srt[0] > 4 || e.srt[3] < 3 : P.l[s][0] >= 5 && !e.bal }));
      o.push(rule(PASS, 'Koniec licytacji')); return o;
    }
    // dograna w kolorze starszym
    for (const s of maj) if (x.cheap(s) <= bid(4, s)) o.push(rule(bid(4, s), 'Dograna z fitem', { h: [g, 40], fit: s, l: len(s, need(s)), tr: s }));
    if (gf || forced || p >= 6) for (const s of [S, H]) if (!maj.includes(s) && suits.includes(s) && P.l[s][1] >= 3 && x.cheap(s) < bid(3, N) && M.l[s][0] < 5)
      o.push(rule(x.cheap(s), 'Co najmniej 5 kart ' + SYM[s] + ', forsuje do dogranej', { h: [g, 40], l: { [s]: min(5) }, f: 2 }));
    for (const s of [S, H]) if (M.l[s][0] >= 4 && M.l[s][0] < 6 && !maj.includes(s)) {
      if (x.cheap(s) <= bid(4, s)) o.push(rule(bid(4, s), 'Dograna, długi własny kolor', { h: [g, 40], l: { [s]: min(7) } }));
      if (x.cheap(s) < bid(3, N) && P.l[s][1] >= 3) o.push(rule(x.cheap(s) + (!gf && !forced && level(x.cheap(s)) === 2 ? 5 : 0), 'Co najmniej ' + (M.l[s][0] + 1) + ' kart ' + SYM[s] + ', forsuje do dogranej', { h: [g, 40], l: { [s]: min(M.l[s][0] + 1) }, f: 2 }));
    }
    const oppRun = !ours && lv >= 3;
    // kontra karna
    if (!ours && last >= bid(2, H) && lastStr < 5 && x.dbl === 0 && x.weBid) o.push(rule(DBL, 'Karna', {
      t: e => { const tr = lastStr === N ? 0 : e.len[lastStr]; const pw = e.hcp + p; return (lastStr === N ? pw >= 24 : tr >= 4 && e.top(lastStr) >= 1 && pw >= 21 + (lv < 3 ? 2 : 0) || lv >= 4 && pw >= 25 && !maj.some(s => e.len[s] >= need(s) && x.cheap(s) <= bid(4, s))); } }));
    // 3BA i dograna w młodszym
    if (last < bid(3, N)) o.push(rule(bid(3, N), 'Do gry', { h: [g, 40], t: e => stops(e) && (e.semi || e.srt[3] === 1) }));
    for (const s of minr) if (x.cheap(s) <= bid(5, s)) o.push(rule(bid(5, s), 'Dograna z fitem', { h: [28 - p, 40], fit: s, l: len(s, need(s)) }));
    if (last < bid(3, N) && ours) o.push(rule(bid(3, N), 'Do gry', { h: [g + 1, 40] }));
    // inwit
    if (room && !gf) {
      for (const s of maj) if (x.cheap(s) <= bid(3, s)) o.push(rule(bid(3, s), 'Inwit z fitem', { h: invite, fit: s, l: len(s, need(s)), tr: s }));
      if (last < bid(2, N) && ours) o.push(rule(bid(2, N), 'Inwit do 3BA', { h: invite, t: e => stops(e) && e.semi }));
      for (const s of suits) if (M.l[s][0] >= 4 && x.cheap(s) < bid(3, s)) o.push(rule(bid(3, s), 'Inwit, co najmniej 6 kart ' + SYM[s], { h: invite, l: { [s]: min(6) } }));
      for (const s of minr) if (x.cheap(s) <= bid(3, s) && P.l[s][0] >= 4) o.push(rule(bid(3, s), 'Inwit z fitem', { h: invite, fit: s, l: len(s, need(s)) }));
    }
    // walka o częściówkę: tyle lew, ile razem atutów
    if (!ours) {
      for (const s of [...maj, ...minr]) { const c = x.cheap(s), l = level(c); if (l <= 3 && l + 6 - P.l[s][0] <= 7) o.push(rule(c, 'Walka o kontrakt z fitem', { h: [Math.max(0, 17 + l * 1 - p), 40], l: len(s, Math.max(need(s), l + 6 - P.l[s][0])) })); }
      for (const s of suits) if (M.l[s][0] >= 5 && level(x.cheap(s)) <= 3) o.push(rule(x.cheap(s), 'Co najmniej ' + (level(x.cheap(s)) + 4) + ' kart ' + SYM[s], { h: [M.h[0] + (level(x.cheap(s)) > 2 ? 2 : 0), 40], l: { [s]: min(level(x.cheap(s)) + 4) } }));
      if (x.passes === 2 && x.opener === x.me && lv <= 2 && lastStr < 4 && x.dbl === 0) o.push(rule(DBL, 'Wznawiająca, krótko w ' + SYM[lastStr], { h: [13, 40], l: { [lastStr]: [0, 2] }, tag: 'ADV', f: 1, x: 1 }));
      if (!forced) { o.push(rule(PASS, 'Bez dodatków')); return o; }
    }
    // nasz kontrakt: pas, zgoda na kolor partnera albo ucieczka
    const acts = ours && x.lastBy === x.pa && !forced && !gf;
    if (acts && lastStr === N) {
      for (const s of [S, H]) if (x.cheap(s) <= bid(2, s) && M.l[s][0] < 5 && x.info[x.me].h[1] < 12) o.push(rule(x.cheap(s), 'Do gry, co najmniej 5 kart ' + SYM[s], { sign: 1, l: { [s]: min(5) }, t: e => !e.bal }));
      for (const s of suits) if (level(x.cheap(s)) <= 2 && M.l[s][0] >= 4) o.push(rule(x.cheap(s), 'Do gry, długi kolor ' + SYM[s], { sign: 1, l: { [s]: min(M.l[s][0] >= 5 ? 6 : 5) }, t: e => !e.bal || e.len[s] >= 6 }));
      o.push(rule(PASS, 'Zgoda na bez atu'));
    } else if (acts) {
      const real = P.l[lastStr][0];
      // lepszy kolor partnera
      for (const s of known) if (s !== lastStr && P.l[s][0] > real && level(x.cheap(s)) <= Math.min(3, lv + 1) && P.l[s][0] >= 5) o.push(rule(x.cheap(s), 'Wybór koloru, bez dodatków', { l: { [s]: min(2) }, t: e => e.len[s] + P.l[s][0] > e.len[lastStr] + real }));
      for (const s of suits) if (s !== lastStr && level(x.cheap(s)) <= (lv >= 2 ? 2 : lv + 1) && M.l[s][0] >= 4) o.push(rule(x.cheap(s), 'Do gry, co najmniej 6 kart ' + SYM[s], { sign: 1, l: { [s]: min(6) }, t: e => e.len[lastStr] <= 2 }));
      if (lv === 1 && x.cheap(N) === bid(1, N)) o.push(rule(bid(1, N), 'Bez fitu, bez dodatków', { h: [5, 11], l: { [lastStr]: [0, 3] }, t: e => e.semi || e.len[lastStr] <= 1 }));
      o.push(rule(PASS, 'Bez dodatków'));
    } else if (ours && !forced && !gf) o.push(rule(PASS, 'Koniec licytacji'));
    // trzeba coś powiedzieć
    for (const s of maj) if (x.cheap(s) <= bid(4, s)) o.push(rule(x.cheap(s), 'Fit ' + SYM[s], { l: len(s, need(s)), tr: s }));
    for (const s of suits) if (M.l[s][0] < 4 && x.cheap(s) < bid(3, N) && P.l[s][1] >= 4) o.push(rule(x.cheap(s), 'Co najmniej 4 karty ' + SYM[s], { l: { [s]: min(4) }, f: gf ? 2 : 0 }));
    for (const s of suits) if (M.l[s][0] >= 4 && x.cheap(s) < bid(3, N)) o.push(rule(x.cheap(s), 'Co najmniej ' + (M.l[s][0] + 1) + ' kart ' + SYM[s], { l: { [s]: min(M.l[s][0] + 1) } }));
    if (x.cheap(N) <= bid(3, N)) o.push(rule(x.cheap(N), 'Bez dodatków', { t: stops }));
    for (const s of suits) if (P.l[s][0] >= 4 && x.cheap(s) <= bid(5, s)) o.push(rule(x.cheap(s), 'Kolor partnera', { weak: 1, l: { [s]: min(3) } }));
    if (x.cheap(N) <= bid(3, N)) o.push(rule(x.cheap(N), 'Bez dodatków'));
    for (const s of suits) if (M.l[s][0] >= 5) o.push(rule(x.cheap(s), 'Powtórzony kolor ' + SYM[s], { weak: 1, l: { [s]: min(M.l[s][0]) } }));
    o.push(rule(PASS, 'Koniec licytacji'));
    return o;
  }

  // ---------- Kontekst ----------
  const wide = () => ({ h: [0, 37], l: [[0, 13], [0, 13], [0, 13], [0, 13]] });
  const cut = (a, b) => { const lo = Math.max(a[0], b[0]), hi = Math.min(a[1], b[1]); return lo <= hi ? [lo, hi] : [Math.min(b[0], 37), Math.min(b[1], 37)]; };

  function context(dealer, calls, known) {
    // known: kontekst dla calls bez ostatniej odzywki, żeby nie liczyć od nowa
    const x = known ? { ...known, calls: calls, mean: known.mean, info: known.info } : { info: [wide(), wide(), wide(), wide()], mean: [], calls };
    return finish(x, dealer, calls);
  }
  function finish(x, dealer, calls) {
    const st = R.auction(dealer, calls), n = calls.length;
    const by = i => (dealer + i) & 3;
    x.dealer = dealer; x.me = st.turn; x.pa = x.me ^ 2; x.st = st; x.last = st.last; x.lastBy = st.lastBy; x.dbl = st.dbl; x.passes = st.passes;
    x.cheap = s => { const l = x.last < 0 ? 1 : s > strain(x.last) ? level(x.last) : level(x.last) + 1; return bid(l, s); };
    x.lastOf = p => { for (let i = n - 1; i >= 0; i--) if (by(i) === p && isBid(calls[i])) return calls[i]; return -1; };
    x.meaning = p => { for (let i = n - 1; i >= 0; i--) if (by(i) === p) return calls[i] === PASS ? null : x.mean[i]; return null; };
    const fi = calls.findIndex(isBid);
    x.open = fi < 0 ? -1 : calls[fi]; x.opener = fi < 0 ? -1 : by(fi); x.openTag = fi < 0 ? null : x.mean[fi] && x.mean[fi].tag;
    x.rhoPass = !n || calls[n - 1] === PASS || calls[n - 1] === DBL && true;
    x.rhoBid = n && isBid(calls[n - 1]);
    x.acted = calls.some((c, i) => by(i) === x.me && c !== PASS);
    x.paActed = calls.some((c, i) => by(i) === x.pa && c !== PASS);
    x.weBid = x.acted || x.paActed;
    x.oppSuits = [0, 1, 2, 3].filter(s => calls.some((c, i) => side(by(i)) !== side(x.me) && isBid(c) && strain(c) === s && x.mean[i] && !x.mean[i].art && (x.info[by(i)].l[s][0] >= 4 || c !== bid(1, C))));
    x.gf = calls.some((c, i) => side(by(i)) === side(x.me) && x.mean[i] && x.mean[i].f === 2);
    x.asked = x.mean.some((m, i) => m && m.tag === 'BW' && side(by(i)) === side(x.me));
    x.trump = () => { for (let i = n - 1; i >= 0; i--) if (side(by(i)) === side(x.me) && x.mean[i] && x.mean[i].tr !== undefined) return x.mean[i].tr; return strain(x.last); };
    return x;
  }
  function rulesFor(x) {
    let o;
    const seatNo = x.calls.length + 1;
    if (x.last < 0) o = openings(seatNo);
    else {
      const pm = x.meaning(x.pa), quiet = x.rhoPass;
      const weOpened = side(x.opener) === side(x.me);
      if (pm && quiet && pm.tag && NEXT[pm.tag]) o = NEXT[pm.tag](x);
      else if (pm && pm.tag === 'ADV' && x.rhoBid) o = advance(x);
      else if (weOpened && x.opener === x.pa && !x.acted) {
        if (quiet && x.lastBy === x.pa && RESP[x.openTag]) {
          o = RESP[x.openTag](x);
          if (x.dbl === 1 && x.openTag !== '1N' && level(x.open) === 1) o = [rule(RDBL, 'Siłowa, od 10 PC', { h: [10, 40], t: e => x.open === bid(1, C) || e.len[strain(x.open)] < 3 }), ...o];
          else if (x.dbl === 1 && x.openTag === '1N') o = o.filter(r => r.call !== bid(2, N));
        }
        else if (!quiet && x.calls.filter(isBid).length === 2) o = compete(x);
        else o = generic(x);
      }
      else if (!weOpened && !x.acted && !x.paActed) o = defend(x);
      else if (!weOpened && !x.acted && x.paActed) {
        if (pm && pm.tag === '1N' && quiet && x.lastBy === x.pa) o = RESP['1N'](x);
        else if (pm && !pm.x && isBid(x.lastOf(x.pa)) && strain(x.lastOf(x.pa)) < 4 && level(x.last) <= 3) o = supportOvercall(x);
        else o = generic(x);
      }
      else o = generic(x);
    }
    return o.filter(r => R.legalCall(x.st, r.call));
  }
  /** Znaczenie odzywki w danym miejscu licytacji: opis i przedziały. */
  function interpret(x, c, rules = rulesFor(x)) {
    let rs = rules.filter(r => r.call === c);
    const cur = x.info[x.me];
    // odrzuć znaczenia sprzeczne z tym, co ten gracz już pokazał
    const ok = rs.filter(r => r.h[0] <= cur.h[1] && r.h[1] >= cur.h[0] && Object.keys(r.l).every(s => r.l[s][0] <= cur.l[s][1] && r.l[s][1] >= cur.l[s][0]));
    if (ok.length) rs = ok;
    if (rs.some(r => !r.weak)) rs = rs.filter(r => !r.weak);
    if (!rs.length) {
      if (c === PASS) return { call: c, text: 'Bez dodatków', h: [0, 40], l: {} };
      if (c === DBL) return { call: c, text: x.last >= 0 && level(x.last) <= 2 && strain(x.last) < 4 && !x.paActed ? 'Wywoławcza' : 'Karna', h: [10, 40], l: {}, ...(level(x.last) <= 2 && strain(x.last) < 4 && !x.paActed ? { tag: 'ADV', f: 1 } : {}) };
      if (c === RDBL) return { call: c, text: 'Siłowa', h: [10, 40], l: {} };
      const s = strain(c), l = level(c);
      return { call: c, text: s === N ? 'Naturalna, do gry' : 'Naturalna, długi kolor ' + SYM[s], h: x.acted ? cur.h.slice() : [l * 4, 40], l: s === N ? {} : { [s]: min(Math.min(6, 3 + l)) }, free: 1 };
    }
    const texts = [...new Set(rs.map(r => r.text))];
    const l = {};
    for (const s of [0, 1, 2, 3]) if (rs.every(r => r.l[s])) l[s] = [Math.min(...rs.map(r => r.l[s][0])), Math.max(...rs.map(r => r.l[s][1]))];
    const lo = r => r.fit !== undefined ? Math.max(0, r.h[0] - 1) : r.h[0];
    const top = rs[0];
    return { ...top, text: texts.join(', albo: '), h: [Math.min(...rs.map(lo)), Math.max(...rs.map(r => r.h[1]))], l, bal: rs.every(r => r.bal), t: undefined, fit: undefined };
  }
  function push(x, c) {                     // dołóż odzywkę do kontekstu
    const m = interpret(x, c), info = x.info.map(i => ({ h: i.h.slice(), l: i.l.map(a => a.slice()) })), me = info[x.me];
    me.h = cut(me.h, m.h);
    for (const s in m.l) me.l[s] = cut(me.l[s], m.l[s]);
    if (m.bal) for (let s = 0; s < 4; s++) me.l[s] = cut(me.l[s], [2, 5]);
    // 13 kart: długości się uzupełniają
    for (let s = 0; s < 4; s++) { const oth = me.l.reduce((a, b, i) => i === s ? a : a + b[0], 0); if (13 - oth >= me.l[s][0]) me.l[s][1] = Math.min(me.l[s][1], 13 - oth); }
    return finish({ info, mean: [...x.mean, m], calls: [...x.calls, c] }, x.dealer, [...x.calls, c]);
  }
  function analyse(dealer, calls) {
    let x = finish({ info: [wide(), wide(), wide(), wide()], mean: [], calls: [] }, dealer, []);
    for (const c of calls) x = push(x, c);
    return x;
  }
  function choose(hand, x) {
    const e = evaluate(hand), rules = rulesFor(x);
    const r = rules.find(r => matches(r, e)) || rule(PASS, 'Bez dodatków');
    return { call: r.call, text: r.text };
  }
  const api = { evaluate, matches, analyse, push, choose, interpret, rulesFor, SYM };
  if (typeof module !== 'undefined') module.exports = api;
  root.Bidding = api;
})(typeof self !== 'undefined' ? self : globalThis);
