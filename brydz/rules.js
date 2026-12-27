// Zasady brydża: karty, legalność odzywek i zagrań, zapis.
// Kolory: 0 trefl, 1 karo, 2 kier, 3 pik, 4 bez atu. Miejsca: 0 N, 1 E, 2 S, 3 W.
// Karta = kolor * 13 + ranga (0 to dwójka, 12 to as).
// Odzywka: 0 pas, 1 kontra, 2 rekontra, od 3 w górę 3 + (szczebel - 1) * 5 + miano.
(function (root) {
  const PASS = 0, DBL = 1, RDBL = 2;
  const bid = (level, strain) => 3 + (level - 1) * 5 + strain;
  const isBid = c => c >= 3;
  const level = c => Math.floor((c - 3) / 5) + 1;
  const strain = c => (c - 3) % 5;
  const suit = c => Math.floor(c / 13);
  const rank = c => c % 13;
  const side = s => s & 1;

  function shuffle(a, rnd = Math.random) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function deal(rnd) {
    const d = shuffle([...Array(52).keys()], rnd);
    return [0, 1, 2, 3].map(s => d.slice(s * 13, s * 13 + 13).sort((a, b) => b - a));
  }

  // Stan licytacji wyliczony z listy odzywek.
  function auction(dealer, calls) {
    let last = -1, lastBy = -1, dbl = 0, passes = 0;
    calls.forEach((c, i) => {
      const by = (dealer + i) & 3;
      if (c === PASS) { passes++; return; }
      passes = 0;
      if (c === DBL) dbl = 1;
      else if (c === RDBL) dbl = 2;
      else { last = c; lastBy = by; dbl = 0; }
    });
    const over = last < 0 ? calls.length >= 4 && passes >= 4 : passes >= 3;
    const st = { last, lastBy, dbl, passes, over, turn: (dealer + calls.length) & 3, contract: null };
    if (over && last >= 0) {
      const str = strain(last);
      let decl = lastBy;
      for (let i = 0; i < calls.length; i++) {
        const by = (dealer + i) & 3;
        if (isBid(calls[i]) && strain(calls[i]) === str && side(by) === side(lastBy)) { decl = by; break; }
      }
      st.contract = { level: level(last), strain: str, dbl, declarer: decl };
    }
    return st;
  }
  function legalCall(st, c) {
    if (st.over) return false;
    if (c === PASS) return true;
    if (c === DBL) return st.last >= 0 && st.dbl === 0 && side(st.lastBy) !== side(st.turn);
    if (c === RDBL) return st.last >= 0 && st.dbl === 1 && side(st.lastBy) === side(st.turn);
    return c > st.last && c <= 37;
  }

  function legalCards(hand, trick) {
    if (!trick.length) return hand.slice();
    const led = suit(trick[0].card);
    const f = hand.filter(c => suit(c) === led);
    return f.length ? f : hand.slice();
  }
  function trickWinner(trick, trump) {
    let best = trick[0];
    for (const p of trick) {
      const sb = suit(best.card), sp = suit(p.card);
      if (sp === sb ? p.card > best.card : sp === trump) best = p;
    }
    return best.seat;
  }

  // Zapis za jeden kontrakt według Prawa 77 (brydż sportowy). Dodatni dla rozgrywającego.
  const trickValue = (str, lvl) => (str < 2 ? 20 : 30) * lvl + (str === 4 ? 10 : 0);
  function undertricks(down, dbl, vul) {
    if (!dbl) return down * (vul ? 100 : 50);
    let p = 0;
    for (let i = 1; i <= down; i++) p += vul ? (i === 1 ? 200 : 300) : i === 1 ? 100 : i <= 3 ? 200 : 300;
    return p * dbl;
  }
  function score(con, tricks, vul) {
    const made = tricks - 6 - con.level;
    if (made < 0) return { total: -undertricks(-made, con.dbl, vul), lines: [['Wpadka bez ' + -made, -undertricks(-made, con.dbl, vul)]] };
    const mult = 1 << con.dbl, lines = [];
    const base = trickValue(con.strain, con.level) * mult;
    lines.push(['Lewy zapowiedziane', base]);
    if (base >= 100) lines.push(['Premia za końcówkę', vul ? 500 : 300]);
    else lines.push(['Premia za częściówkę', 50]);
    if (con.level === 6) lines.push(['Premia za szlemika', vul ? 750 : 500]);
    if (con.level === 7) lines.push(['Premia za szlema', vul ? 1500 : 1000]);
    if (made) lines.push(['Nadróbki: ' + made, overtricks(con, made, vul)]);
    if (con.dbl) lines.push([con.dbl === 1 ? 'Za wygraną z kontrą' : 'Za wygraną z rekontrą', 50 * con.dbl]);
    return { total: lines.reduce((a, l) => a + l[1], 0), lines };
  }
  function overtricks(con, n, vul) {
    return con.dbl ? n * (vul ? 200 : 100) * con.dbl : n * (con.strain < 2 ? 20 : 30);
  }

  // Robber: punkty pod kreską dają końcówkę, reszta idzie nad kreskę.
  function newRubber() { return { games: [0, 0], below: [0, 0], above: [0, 0], under: [0, 0], done: false }; }
  function honours(hands, con) {
    const out = [];
    for (let s = 0; s < 4; s++) {
      if (con.strain === 4) { if ([12, 25, 38, 51].every(c => hands[s].includes(c))) out.push({ seat: s, pts: 150 }); }
      else {
        const n = hands[s].filter(c => suit(c) === con.strain && rank(c) >= 8).length;
        if (n >= 4) out.push({ seat: s, pts: n === 5 ? 150 : 100 });
      }
    }
    return out;
  }
  function rubberScore(rub, con, tricks, hands) {
    const r = JSON.parse(JSON.stringify(rub)), lines = [];
    const us = side(con.declarer), them = 1 - us, vul = r.games[us] > 0, made = tricks - 6 - con.level;
    const add = (sd, txt, pts) => { r.above[sd] += pts; lines.push([txt, pts, sd]); };
    for (const h of honours(hands, con)) add(side(h.seat), 'Honory', h.pts);
    if (made < 0) add(them, 'Wpadka bez ' + -made, undertricks(-made, con.dbl, vul));
    else {
      const base = trickValue(con.strain, con.level) * (1 << con.dbl);
      r.below[us] += base; r.under[us] += base;
      lines.push(['Pod kreską', base, us]);
      if (made) add(us, 'Nadróbki: ' + made, overtricks(con, made, vul));
      if (con.level === 6) add(us, 'Szlemik', vul ? 750 : 500);
      if (con.level === 7) add(us, 'Szlem', vul ? 1500 : 1000);
      if (con.dbl) add(us, 'Za wygraną z kontrą', 50 * con.dbl);
      if (r.below[us] >= 100) {
        r.games[us]++; r.below = [0, 0];
        lines.push(['Partia zamknięta', 0, us]);
        if (r.games[us] === 2) { add(us, 'Premia za robra', r.games[them] ? 500 : 700); r.done = true; }
      }
    }
    return { rubber: r, lines };
  }
  const rubberTotal = (r, sd) => r.above[sd] + r.under[sd];

  const api = { PASS, DBL, RDBL, bid, isBid, level, strain, suit, rank, side, shuffle, deal, auction, legalCall, legalCards, trickWinner, score, newRubber, rubberScore, rubberTotal };
  if (typeof module !== 'undefined') module.exports = api;
  root.Rules = api;
})(typeof self !== 'undefined' ? self : globalThis);
