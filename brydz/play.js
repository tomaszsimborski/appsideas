// Rozgrywka botów: losują układy zgodne z licytacją i dotychczasowymi zagraniami,
// rozwiązują je w otwarte karty i wybierają kartę dobrą w większości z nich.
// Bot dostaje tylko to, co widzi przy stole (patrz view()).
(function (root) {
  const node = typeof module !== 'undefined';
  const R = node ? require('./rules.js') : root.Rules, D = node ? require('./dds.js') : root.DDS, B = node ? require('./bidding.js') : root.Bidding;
  const { suit, rank, side } = R;
  const HCP = r => Math.max(0, r - 8);

  /** Stan rozgrywki wyliczony z listy zagranych kart. */
  function replay(hands, con, plays) {
    const h = hands.map(x => x.slice()), won = [0, 0], tricks = [], voids = [0, 1, 2, 3].map(() => [false, false, false, false]);
    let turn = (con.declarer + 1) & 3, trick = [], leader = turn;
    for (const c of plays) {
      if (trick.length && suit(c) !== suit(trick[0].card)) voids[turn][suit(trick[0].card)] = true;
      h[turn] = h[turn].filter(x => x !== c); trick.push({ seat: turn, card: c });
      if (trick.length === 4) { const w = R.trickWinner(trick, con.strain); won[side(w)]++; tricks.push({ cards: trick, winner: w }); trick = []; turn = leader = w; }
      else turn = (turn + 1) & 3;
    }
    return { hands: h, won, tricks, trick, turn, leader, voids, dummy: con.declarer ^ 2, over: tricks.length === 13 };
  }
  /** Co widzi gracz na ruchu. Kart zakrytych tu nie ma. */
  function view(g, seatOverride) {
    const st = replay(g.hands, g.contract, g.plays), seat = seatOverride ?? st.turn;
    const eyes = seat === st.dummy ? g.contract.declarer : seat;
    const open = [0, 1, 2, 3].map(s => s === eyes || s === st.dummy && g.plays.length > 0 ? g.hands[s] : null);
    return { seat, open, contract: g.contract, dealer: g.dealer, calls: g.calls, plays: g.plays };
  }

  // Losowy układ kart zakrytych, możliwie zgodny z licytacją.
  function makeSampler(v, st, info) {
    const played = [[], [], [], []]; { let t = (v.contract.declarer + 1) & 3; st.tricks.forEach(k => k.cards.forEach(p => played[p.seat].push(p.card))); st.trick.forEach(p => played[p.seat].push(p.card)); }
    const seen = new Set(v.plays); v.open.forEach(h => h && h.forEach(c => seen.add(c)));
    const rest = []; for (let c = 0; c < 52; c++) if (!seen.has(c)) rest.push(c);
    const hid = [0, 1, 2, 3].filter(s => !v.open[s]), room = hid.map(s => 13 - played[s].length);
    const base = hid.map(s => { const len = [0, 0, 0, 0]; let p = 0; played[s].forEach(c => { len[suit(c)]++; p += HCP(rank(c)); }); return { len, p }; });
    const can = (i, c) => !st.voids[hid[i]][suit(c)];
    // karty z jedynym możliwym właścicielem idą pierwsze
    const forced = rest.filter(c => hid.filter((_, i) => can(i, c)).length === 1), free = rest.filter(c => !forced.includes(c));
    function once() {
      const out = hid.map(() => []);
      for (const c of forced) out[hid.findIndex((_, i) => can(i, c))].push(c);
      for (const c of R.shuffle(free.slice())) {
        let tot = 0; const w = hid.map((_, i) => { const r = can(i, c) ? Math.max(0, room[i] - out[i].length) : 0; tot += r; return r; });
        if (!tot) return null;
        let x = Math.random() * tot, i = 0; while ((x -= w[i]) >= 0 && i < w.length - 1) i++;
        out[i].push(c);
      }
      return out.every((o, i) => o.length === room[i]) ? out : null;
    }
    function cost(out) {
      let k = 0;
      out.forEach((cards, i) => {
        const f = info[hid[i]], len = base[i].len.slice(); let p = base[i].p;
        for (const c of cards) { len[suit(c)]++; p += HCP(rank(c)); }
        k += Math.max(0, f.h[0] - p) + Math.max(0, p - f.h[1]);
        for (let s = 0; s < 4; s++) k += 2 * (Math.max(0, f.l[s][0] - len[s]) + Math.max(0, len[s] - f.l[s][1]));
      });
      return k;
    }
    return () => {
      let best = null, bk = 1e9;
      for (let t = 0; t < 300 && bk > 0; t++) { const o = once(); if (!o) continue; const k = cost(o); if (k < bk) { bk = k; best = o; } }
      if (!best) return null;
      const hands = st.hands.map((_, s) => v.open[s] ? v.open[s].filter(c => !v.plays.includes(c)) : best[hid.indexOf(s)]);
      return hands;
    };
  }

  // Pierwszy wist według zwyczajów: sekwens, czwarta najlepsza, singel do koloru.
  function openingLead(hand, v, info) {
    const tr = v.contract.strain, me = v.seat, pa = me ^ 2, by = [0, 1, 2, 3].map(s => hand.filter(c => suit(c) === s).sort((a, b) => b - a));
    const nt = tr === 4, all = [];
    by.forEach((cs, s) => {
      if (!cs.length) return;
      const r = cs.map(rank), n = cs.length, paLen = info[pa].l[s][0], opp = Math.max(info[(me + 1) & 3].l[s][0], info[(me + 3) & 3].l[s][0]);
      let v = 0, card = cs[n - 1], why = 'low';
      const seq = n > 1 && r[0] >= 8 && r[0] - r[1] === 1, seq3 = seq && n > 2 && r[1] - r[2] <= 2;
      if (nt) {
        v = n * 2 + r.reduce((a, x) => a + Math.max(0, x - 8), 0) * .5 - Math.max(0, opp - 3) * 2.5 + (paLen >= 5 ? 8 : paLen >= 4 ? 3 : 0);
        if (seq3) { v += 3; card = cs[0]; why = 'seq'; } else if (n >= 4) { card = cs[3]; why = 'fourth'; } else if (n === 2 || n === 3 && r[0] < 8) { card = cs[0]; why = n === 2 ? 'dbl' : 'small'; }
        else { card = cs[n - 1]; if (n === 1) why = 'small'; }
      } else if (s === tr) { v = 1.5 - (r[0] >= 9 ? 4 : 0); card = cs[n - 1]; why = 'trump'; }
      else {
        const trumps = by[tr].length;
        if (n === 1) { why = trumps ? 'single' : 'small'; v = trumps && trumps < 5 ? 6.5 : 2; if (r[0] >= 10) v -= 3; }
        else if (r[0] === 12 && r[1] === 11) { v = 8; card = cs[0]; why = 'ak'; }
        else if (seq) { v = 5 + (r[0] - 8) * .5 + (seq3 ? 1 : 0); card = cs[0]; why = 'seq'; if (r[0] === 12) v = 1; }
        else if (r[0] === 12) { v = -1; card = cs[0]; why = 'ace'; }
        else if (n === 2) { v = r[0] >= 9 ? 0 : 3; card = cs[0]; why = 'dbl'; }
        else { v = r[0] >= 9 ? 2 : 3; card = n >= 4 ? cs[3] : cs[r[0] >= 8 ? n - 1 : 0]; why = r[0] >= 9 ? 'low' : 'small'; }
        v += (paLen >= 5 ? 4.5 : paLen >= 4 ? 2 : 0) - Math.max(0, opp - 3) * 1.5;
      }
      all.push({ v, c: card, why, pa: paLen >= 4 });
    });
    all.sort((a, b) => b.v - a.v);
    return { card: all[0].c, why: { k: 'lead', why: all[0].why, pa: all[0].pa, alt: all.slice(1, 3).map(a => ({ c: a.c, why: a.why })) } };
  }

  // Prosta zasada, gdy zabrakło czasu na liczenie.
  function simple(legal, st, tr) {
    const lo = legal.slice().sort((a, b) => rank(a) - rank(b));
    if (!st.trick.length) return lo.find(c => suit(c) !== tr) ?? lo[0];
    const w = R.trickWinner(st.trick, tr), me = st.turn;
    const winners = lo.filter(c => R.trickWinner([...st.trick, { seat: me, card: c }], tr) === me);
    if (side(w) === side(me) && st.trick.length === 3) return lo[0];
    if (st.trick.length === 1) return lo[0];
    return side(w) !== side(me) && winners.length ? winners[0] : lo[0];
  }

  const LEVELS = { easy: { ms: 250, max: 1 }, normal: { ms: 800, max: 14 }, hard: { ms: 2200, max: 45 } };
  /** Karta dla gracza na ruchu. Zwraca {card, why}; why to notatka do rozmowy po rozdaniu. */
  function pick(v, lvl = 'normal') {
    const L = LEVELS[lvl] || LEVELS.normal, con = v.contract, tr = con.strain;
    const dummyHands = v.open.map(h => h || []), st = replay(dummyHands, con, v.plays);
    const mine = st.hands[v.seat], legal = R.legalCards(mine, st.trick);
    if (legal.length === 1) return { card: legal[0], why: { k: 'only' } };
    const info = B.analyse(v.dealer, v.calls).info;
    if (!v.plays.length) return openingLead(mine, v, info);
    const sample = makeSampler(v, st, info), t0 = Date.now();
    const us = side(v.seat), decl = side(con.declarer) === us;
    const goal = decl ? 6 + con.level : 8 - con.level;       // ile lew chce wziąć nasza strona
    const left = Math.max(...st.hands.map(h => h.length), 0), have = st.won[us];
    const total = mine.length;
    const acc = new Map(legal.map(c => [c, 0])), wins = new Map(acc); let n = 0, guess;
    while (n < L.max && (Date.now() - t0 < L.ms)) {
      const h = sample(); if (!h) break;
      const res = D.solve(D.masks(h), tr, st.leader, st.trick.map(p => p.card), { guess, deadline: t0 + (n ? L.ms * 1.3 : L.ms * 3) });
      if (!res) break;
      n++;
      for (const { card, ns } of res) { const t = us ? total - ns : ns; guess = ns; const ok = have + t >= goal; acc.set(card, acc.get(card) + t + (ok ? 6 : 0)); if (ok) wins.set(card, wins.get(card) + 1); }
    }
    if (!n) return { card: simple(legal, st, tr), why: { k: 'simple' } };
    // przy równych szansach decyduje zwyczaj: do lewy najniższa, na wist najwyższa z sekwensu
    const lead = !st.trick.length;
    const pref = c => { const r = rank(c), seq = lead && r >= 8 && mine.includes(c - 1); return lead ? (seq ? r * .004 : -r * .002) : -r * .003 - (suit(c) === tr && suit(st.trick[0].card) !== tr ? .02 : 0); };
    let best = null;
    for (const c of legal) { const u = acc.get(c) / n + pref(c); if (!best || u > best.u) best = { card: c, u }; }
    const opts = legal.map(c => ({ c, avg: Math.round((acc.get(c) - 6 * wins.get(c)) / n * 100) / 100, ok: wins.get(c), u: acc.get(c) })).sort((a, b) => b.u - a.u).map(({ u, ...o }) => o);
    return { card: best.card, samples: n, why: { k: 'calc', n, left: total, decl, opts } };
  }
  /** Czy strona wychodzącego bierze wszystkie pozostałe lewy bez względu na zagrania? */
  function sureRest(st, tr) {
    if (st.trick.length || st.over) return -1;
    const l = st.turn, me = st.hands[l], out = st.hands.filter((_, s) => s !== l);
    const opp = st.hands.filter((_, s) => side(s) !== side(l));
    if (tr < 4 && opp.some(h => h.some(c => suit(c) === tr)) && !me.every(c => suit(c) === tr)) return -1;
    return me.every(c => out.every(h => h.every(o => suit(o) !== suit(c) || o < c))) ? side(l) : -1;
  }
  /** Ile lew kosztowały zagrania o podanych numerach, licząc w otwarte karty. */
  function judge(g, idx, ms = 25000) {
    const end = Date.now() + ms, out = [];
    for (const i of idx) {
      const st = replay(g.hands, g.contract, g.plays.slice(0, i)), us = side(st.turn);
      const res = D.solve(D.masks(st.hands), g.contract.strain, st.leader, st.trick.map(p => p.card), { deadline: end });
      if (!res) return null;
      const val = o => us ? -o.ns : o.ns, top = Math.max(...res.map(val)), mine = val(res.find(o => o.card === g.plays[i]));
      out.push({ i, loss: top - mine, best: res.filter(o => val(o) === top).map(o => o.card).sort((a, b) => rank(a) - rank(b)) });
    }
    return out;
  }
  const api = { judge, replay, view, pick, sureRest, LEVELS };
  if (node) module.exports = api;
  root.Play = api;
})(typeof self !== 'undefined' ? self : globalThis);
