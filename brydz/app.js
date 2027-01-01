// Stół: rysowanie, kolejność ruchów, zapis i ustawienia.
{
  const { PASS, DBL, RDBL, bid, isBid, level, strain, suit, rank, side } = Rules;
  const $ = s => document.querySelector(s), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const table = $('#table'), ME = 2;
  document.body.insertAdjacentHTML('afterbegin', Art.defs);

  // ---------- Pamięć urządzenia ----------
  const KEY = 'brydz1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const saved = load();
  const set = { level: 'normal', names: ['Halina', 'Krysia', 'Ty', 'Zbyszek'], ranks: 'KDW', four: false, sound: true, voice: false, points: true, partner: 'me', slow: true, ...saved.set };
  const stats = { deals: 0, declared: 0, made: 0, ...saved.stats };
  let M = saved.M || null, G = saved.G || null, stash = saved.stash || null; // stash: zwykła gra odłożona na czas lekcji
  if (M && M.lesson) { M = stash && stash.M || null; G = stash && stash.G || null; stash = null; }
  const tut = { done: {}, at: {}, ...saved.tut };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ set, stats, M, G, stash, tut })); } catch { /* prywatne okno: gramy bez zapisu */ } };

  // ---------- Dźwięk ----------
  let ac = null;
  const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch { ac = null; } };
  addEventListener('pointerdown', wake, true);
  function noise(len, freq, vol, at = 0) {
    if (!set.sound || !ac || ac.state !== 'running') return;
    const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.5;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + at);
  }
  const snd = {
    card: () => { noise(.07, 2400 + Math.random() * 600, .5); noise(.05, 500, .5, .02); },
    bid: () => noise(.05, 1500, .5), pass: () => { noise(.06, 260, 1.1); noise(.06, 240, .9, .13); },
    deal: () => { for (let i = 0; i < 12; i++) noise(.05, 2300 + i * 50, .3, i * .055); },
    take: () => { for (let i = 0; i < 3; i++) noise(.05, 1700, .25, i * .05); },
  };
  const SPOKEN = ['trefl', 'karo', 'kier', 'pik', 'bez atu'], MANY = ['trefle', 'kara', 'kiery', 'piki', 'bez atu'], GEN = ['trefli', 'kar', 'kierów', 'pików', 'bez atu'], NUM = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem'];
  const spoken = c => c === PASS ? 'Pas' : c === DBL ? 'Kontra' : c === RDBL ? 'Rekontra' : (t => t[0].toUpperCase() + t.slice(1))(NUM[level(c)] + ' ' + (level(c) === 1 ? SPOKEN : level(c) < 5 ? MANY : GEN)[strain(c)]);
  function voice(txt, seat) {
    if (!set.voice || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(txt); u.lang = 'pl-PL'; u.pitch = [1.15, 1.35, 1, .75][seat]; u.rate = 1.05;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }

  // ---------- Liczenie w tle ----------
  let worker = null, wid = 0; const waits = new Map();
  function startWorker() {
    try {
      worker = new Worker('worker.js');
      worker.onmessage = e => { const w = waits.get(e.data.id); waits.delete(e.data.id); if (w) w.done(e.data.out); };
      worker.onerror = () => { worker = null; for (const w of waits.values()) w.done(w.local()); waits.clear(); };
    } catch { worker = null; }
  }
  startWorker();
  const local = (type, d) => type === 'pick' ? Play.pick(d.view, d.level === 'easy' ? 'easy' : 'normal') : null;
  const ask = (type, data) => new Promise(done => {
    if (!worker) { setTimeout(() => done(local(type, data)), 20); return; }
    const id = ++wid; waits.set(id, { done, local: () => local(type, data) }); worker.postMessage({ id, type, data });
  });
  const cancelWork = () => { if (waits.size && worker) { worker.terminate(); waits.clear(); startWorker(); } };

  // ---------- Rozdanie i mecz ----------
  const MODES = { chicago: 'Czterorozdaniówka', robber: 'Robber', free: 'Bez końca' };
  const VUL16 = [0, 1, 2, 3, 1, 2, 3, 0, 2, 3, 0, 1, 3, 0, 1, 2];
  function newMatch(mode) { M = { mode, no: 0, dealer: Math.floor(Math.random() * 4), score: [0, 0], log: [], rubber: Rules.newRubber(), done: false }; nextDeal(); }
  function vulFor() {
    if (M.mode === 'robber') return M.rubber.games.map(g => g > 0);
    if (M.mode === 'chicago') return M.no === 1 ? [false, false] : M.no === 4 ? [true, true] : [side(M.dealer) === 0, side(M.dealer) === 1];
    const v = VUL16[(M.no - 1) % 16]; return [!!(v & 1), !!(v & 2)];
  }
  function nextDeal(again) {
    stop(); closeSheets();
    if (!again) { M.no++; if (M.no > 1) M.dealer = (M.dealer + 1) & 3; }
    G = { hands: again ? G.hands : Rules.deal(), dealer: M.dealer, vul: vulFor(), calls: [], plays: [], why: [], contract: null, phase: 'bid', again: !!again };
    if (again) G.vul = again.vul, G.dealer = again.dealer;
    ui = fresh(); save(); snd.deal(); drawAll(true);
    run(900);
  }
  const fresh = () => ({ sel: null, hint: null, note: '', bubbles: {}, holding: null, dd: null, lastSeen: false });
  let ui = fresh(), timer = 0, token = 0;
  const stop = () => { clearTimeout(timer); token++; cancelWork(); };

  const human = seat => {
    if (G.phase === 'bid') return seat === ME;
    const ours = side(G.contract.declarer) === 0;
    if (!ours || side(seat)) return seat === ME;
    if (G.contract.declarer === ME) return true;            // gram z ręki i ze stołu
    return set.partner === 'me'; // partner rozgrywa: ja albo on
  };
  const play = () => Play.replay(G.hands, G.contract, G.plays);
  const nm = s => esc(set.names[s]);

  function run(wait) {
    clearTimeout(timer); const my = ++token; save();
    if (!G || G.phase === 'done') return;
    const pace = set.slow ? 1 : .5;
    if (G.phase === 'bid') {
      const x = Bidding.analyse(G.dealer, G.calls);
      if (human(x.me)) { ui.busy = false; draw(); return; }
      ui.busy = true; draw();
      timer = setTimeout(() => { if (my === token) call(Bidding.choose(G.hands[x.me], x).call); }, wait ?? 850 * pace);
      return;
    }
    const st = play();
    if (human(st.turn)) { ui.busy = false; draw(); return; }
    ui.busy = true; draw();
    const t0 = Date.now(), partner = side(st.turn) === 0;
    ask('pick', { view: Play.view(G), level: partner && set.level === 'easy' ? 'normal' : set.level }).then(r => {
      if (my !== token || !r) return;
      timer = setTimeout(() => { if (my === token) put(r.card, r.why); }, Math.max(0, (wait ?? 650 * pace) - (Date.now() - t0)));
    });
  }

  function call(c) {
    const st = Rules.auction(G.dealer, G.calls);
    if (!Rules.legalCall(st, c)) return;
    G.calls.push(c); ui.sel = null; ui.hint = null; ui.note = '';
    c === PASS ? snd.pass() : snd.bid(); voice(spoken(c), st.turn); bubble(st.turn, spoken(c), 1900);
    const now = Rules.auction(G.dealer, G.calls);
    if (now.over) {
      if (!now.contract) { G.phase = 'done'; draw(); timer = setTimeout(finishDeal, 900); save(); return; }
      G.contract = now.contract; G.phase = 'play';
      draw(); const my = ++token; save();
      timer = setTimeout(() => { if (my === token) { ui.bubbles = {}; run(500); } }, 1300); return;
    }
    run();
  }

  function put(card, why = null) {        // why: notatka bota, null przy moim ruchu
    const st = play(), seat = st.turn;
    if (!Rules.legalCards(st.hands[seat], st.trick).includes(card)) return;
    if (st.trick.length === 3) ui.holding = [...st.trick, { seat, card }];
    if (G.why && G.why.length === G.plays.length) G.why.push(why);
    G.plays.push(card); ui.hint = null; ui.note = ''; snd.card();
    if (G.plays.length === 1 && G.contract.declarer !== ME) bubble(st.dummy, st.dummy === ME ? 'Gram za parę' : 'Wykładam karty', 1500);
    if (!ui.holding) { run(); return; }
    draw(); save();
    const my = ++token;
    timer = setTimeout(() => { if (my === token) collect(); }, set.slow ? 1250 : 700);
  }
  function collect() {
    clearTimeout(timer); ui.holding = null; snd.take();
    const st = play();
    if (st.over) { endPlay(st); return; }
    run();
  }
  function claim() {                       // reszta lew jest pewna, dogrywamy bez klikania
    stop();
    while (true) {
      const st = play(); if (st.over) { ui.holding = null; endPlay(st); return; }
      const leg = Rules.legalCards(st.hands[st.turn], st.trick);
      if (G.why && G.why.length === G.plays.length) G.why.push({ k: 'claim' });
      G.plays.push(st.trick.length ? leg.reduce((a, b) => rank(b) < rank(a) ? b : a) : leg.reduce((a, b) => rank(b) > rank(a) ? b : a));
    }
  }
  function endPlay(st) { G.phase = 'done'; draw(); save(); const my = ++token; timer = setTimeout(() => { if (my === token) finishDeal(st); }, 700); }

  function finishDeal() {
    if (!G.result) {
      const con = G.contract; let res = { text: 'Cztery pasy', lines: [], us: 0 };
      if (con) {
        const st = play(), sd = side(con.declarer), tr = st.won[sd], made = tr >= 6 + con.level;
        res = { tricks: tr, made };
        if (M.mode === 'robber') {
          const r = Rules.rubberScore(M.rubber, con, tr, G.hands);
          res.lines = r.lines.map(l => [l[0], l[1], l[2]]);
          if (!G.again) M.rubber = r.rubber;
          res.us = r.lines.reduce((a, l) => a + (l[2] === 0 ? l[1] : -l[1]), 0);
        } else {
          const s = Rules.score(con, tr, G.vul[sd]);
          res.lines = s.lines.map(l => l[1] < 0 ? [l[0], -l[1], 1 - sd] : [l[0], l[1], sd]);
          res.us = sd === 0 ? s.total : -s.total;
          if (!G.again) { if (res.us > 0) M.score[0] += res.us; else M.score[1] -= res.us; }
        }
        if (!G.again) { stats.deals++; if (sd === 0) { stats.declared++; if (made) stats.made++; } }
      }
      G.result = res;
      if (!G.again) {
        M.log.push({ no: M.no, con: con && { ...con }, tricks: res.tricks, us: res.us });
        M.done = M.mode === 'chicago' && M.no >= 4 || M.mode === 'robber' && M.rubber.done;
      }
      save();
    }
    showResult();
  }

  function undo() {
    if (!G || G.result && !G.again || M.done && !G.again) return;
    stop(); ui = fresh();
    // cofnij do mojej ostatniej decyzji
    let k = G.plays.length;
    if (G.contract) {
      const seats = []; { let g = { ...G, plays: [] }; for (const c of G.plays) { seats.push(Play.replay(G.hands, G.contract, g.plays).turn); g.plays.push(c); } }
      const ph = G.phase; G.phase = 'play';
      while (k > 0 && !human(seats[k - 1])) k--;
      G.phase = ph;
      if (k > 0) { G.plays.length = k - 1; if (G.why) G.why.length = Math.min(G.why.length, k - 1); G.phase = 'play'; delete G.result; draw(); run(); return; }
    }
    let n = G.calls.length;
    while (n > 0 && ((G.dealer + n - 1) & 3) !== ME) n--;
    if (n > 0) { G.calls.length = n - 1; G.plays = []; G.why = []; G.contract = null; G.phase = 'bid'; delete G.result; }
    draw(); run();
  }

  async function hint() {
    if (G.phase === 'bid') {
      const x = Bidding.analyse(G.dealer, G.calls), c = Bidding.choose(G.hands[ME], x);
      ui.sel = c.call; ui.selText = c.text; ui.tip = true; draw(); return;
    }
    const my = token; ui.note = 'Zastanawiam się…'; draw();
    const r = await ask('pick', { view: Play.view(G), level: 'hard' });
    if (my !== token || !r) return;
    ui.hint = r.card; ui.note = ''; draw();
  }

  // ---------- Rysowanie ----------
  const cards = []; let built = '';
  function buildCards(small) {
    const k = small + set.ranks; if (built === k) return; built = k; Art.setRanks(set.ranks);
    cards.forEach((c, i) => { c.svg = Art.face(i, small); if (c.up) c.innerHTML = c.svg; });
  }
  for (let i = 0; i < 52; i++) {
    const c = el('div', 'card back'); c.up = false; c.svg = Art.face(i, false); c.addEventListener('click', () => tapCard(i)); cards.push(c); table.append(c);
  }
  const who = [0, 1, 2, 3].map(s => { const w = el('div', 'who'); table.append(w); return w; });
  const mid = el('div'); mid.id = 'mid'; const auctionEl = el('div', 'lt'), boxEl = el('div', 'lt'); auctionEl.id = 'auction'; boxEl.id = 'box'; mid.append(auctionEl, boxEl);
  const say = el('div'); say.id = 'say'; const piles = [el('button', 'pile'), el('button', 'pile r')];
  const tea = el('div', 'tea', Art.tea);
  table.append(tea, mid, say, ...piles);
  piles.forEach(p => p.addEventListener('click', () => { ui.lastSeen = !ui.lastSeen; draw(); }));
  auctionEl.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { ui.look = ui.look === +b.dataset.i ? null : +b.dataset.i; ui.sel = null; draw(); } });
  boxEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.a === 'tip') { hint(); return; }
    if (b.dataset.a === 'ok') { if (ui.sel !== null) call(ui.sel); return; }
    if (b.dataset.l) { ui.lvl = +b.dataset.l; ui.sel = null; ui.look = null; draw(); return; }
    const c = +b.dataset.c;
    if (ui.sel === c) { call(c); return; }
    ui.sel = c; ui.selText = null; ui.tip = false; ui.look = null; draw();
  });
  say.addEventListener('click', e => { const a = e.target.dataset.a; if (a === 'tip') hint(); if (a === 'claim') claim(); if (a === 'res') finishDeal(); });

  function tapCard(c) {
    if (!G || G.phase !== 'play') return;
    if (ui.holding) { stop(); collect(); return; }
    const st = play();
    if (!human(st.turn) || ui.busy || !st.hands[st.turn].includes(c)) return;
    if (!Rules.legalCards(st.hands[st.turn], st.trick).includes(c)) { ui.note = 'Trzeba dołożyć do koloru: ' + MANY[suit(st.trick[0].card)] + '.'; draw(); return; }
    put(c);
  }
  table.addEventListener('click', e => { if (e.target === table && ui.holding) { stop(); collect(); } });

  function bubble(seat, txt, ms) { ui.bubbles[seat] = txt; setTimeout(() => { if (ui.bubbles[seat] === txt) { delete ui.bubbles[seat]; drawBubbles(); } }, ms); }
  let spots = [];
  function drawBubbles() {
    table.querySelectorAll('.bub').forEach(b => { if (ui.bubbles[b.dataset.s] !== b.textContent) b.remove(); });
    for (const s in ui.bubbles) {
      let b = table.querySelector(`.bub[data-s="${s}"]`); if (!b) { b = el('div', 'bub'); b.dataset.s = s; b.textContent = ui.bubbles[s]; table.append(b); }
      b.style.left = spots[s].x + 'px'; b.style.top = spots[s].y + 'px';
    }
  }

  const sortSuits = () => { const t = G && G.contract && G.contract.strain < 4 ? G.contract.strain : -1; const o = [3, 2, 0, 1]; if (t >= 0) { const alt = { 3: [3, 2, 0, 1], 2: [2, 3, 1, 0], 1: [1, 3, 2, 0], 0: [0, 2, 3, 1] }; return alt[t]; } return o; };
  const sorted = h => { const o = sortSuits(); return h.slice().sort((a, b) => o.indexOf(suit(a)) - o.indexOf(suit(b)) || b - a); };
  // układa odkrytą rękę w jednym albo dwóch rzędach
  function rows(h, x0, width, cw, minStep, twoOk) {
    const s = sorted(h), n = s.length; let parts = [s];
    if (twoOk && n > 1 && (width - cw) / (n - 1) < minStep) {
      let best = Math.ceil(n / 2), bd = 99;
      for (let i = 4; i <= n - 1; i++) if (suit(s[i]) !== suit(s[i - 1]) && Math.max(i, n - i) <= 8 && Math.abs(i - n / 2) < bd) { bd = Math.abs(i - n / 2); best = i; }
      parts = [s.slice(0, best), s.slice(best)];
    }
    const out = [];
    parts.forEach((p, r) => { const step = Math.min(cw * .86, (width - cw) / Math.max(1, p.length - 1)), w = cw + step * (p.length - 1); p.forEach((c, i) => out.push({ c, x: x0 + (width - w) / 2 + i * step, r })); });
    return { list: out, n: parts.length };
  }

  function callHTML(c, cls = '', attr = '') {
    const k = c === PASS ? 'pas' : c === DBL ? 'x' : c === RDBL ? 'xx' : '';
    return `<button class="call ${k} ${cls}" ${attr}>${c === PASS ? 'Pas' : c === DBL ? '×' : c === RDBL ? '××' : level(c) + Art.ic(strain(c))}</button>`;
  }
  const conHTML = c => `${c.level}${Art.ic(c.strain)}${c.dbl ? (c.dbl === 1 ? '×' : '××') : ''}`;
  const rich = t => esc(t).replace(/[♣♦♥♠]/g, g => Art.ic('♣♦♥♠'.indexOf(g)));

  function drawAll(deal) {
    if (deal) { table.classList.add('still'); draw(true); void table.offsetWidth; table.classList.remove('still'); }
    draw();
  }

  function draw(stack) {
    if (!G) return;
    document.body.classList.toggle('four', set.four); table.classList.toggle('quick', !set.slow);
    const W = table.clientWidth, H = table.clientHeight, phone = W < 600 || H < 430, short = H < 430 && W >= 560;
    // tight: telefon w pionie, na którym zwykły układ licytacji się nie mieści; bare: brakuje miejsca nawet na partnera
    const tight = phone && !short && H < 565, bare = tight && H < 425 || short && H < 330;
    const pad = 14, st = G.contract ? play() : null, bidding = G.phase === 'bid', done = G.phase === 'done';
    const cw = short ? 58 : tight ? Math.min(52, (W - 28) / 6) : phone ? Math.min(62, (W - 28) / 6) : Math.max(74, Math.min(108, W / 9.2, H / 6.4)), ch = cw * 1.42;
    buildCards(phone);
    const hands = st ? st.hands : G.hands, dummy = st && G.plays.length ? st.dummy : -1;
    const partnerOpen = st && (dummy === 0 || side(G.contract.declarer) === 0 && human(0) && G.phase !== 'bid');
    const open = s => s === ME || s === dummy || s === 0 && partnerOpen && (dummy === 0 || G.contract.declarer === 0) || done;
    const pos = {};
    const place = (c, x, y, w, z, up, o = {}) => { pos[c] = { x, y, w, z, up, ...o }; };

    // moja ręka
    const mine = rows(hands[ME], pad, W - 2 * pad, cw, phone && !short ? 40 : 30, phone && !short);
    const rowH = ch * .6; let sTop = H - pad - 4 - ch - (mine.n - 1) * rowH + (short ? 22 : tight ? 14 : 0);
    if (bidding && phone) {                  // pudełko z odzywkami nigdy nie zasłania ręki, najwyżej dół kart chowa się za krawędzią
      const head = bare ? 6 : short ? 42 : tight ? 52 : 100, need = head + (short ? 8 : 78) + (tight || short && H < 340 ? 182 : 214) + 14;
      sTop = Math.min(Math.max(sTop, need), H - 48 - (mine.n - 1) * rowH);
    }
    mine.list.forEach((k, i) => place(k.c, k.x, sTop + k.r * rowH, cw, 20 + i, true));
    const myTop = hands[ME].length ? sTop : H - pad - 60;

    // partner
    const f = short || tight ? 34 : phone ? 42 : 62, nY = pad; let nBottom;
    if (open(0) && hands[0].length) {
      const w = short || tight ? 46 : phone ? Math.min(52, cw * .86) : cw * .84, h = w * 1.42;
      const nx = short ? 190 : pad, nw = W - (short ? 380 : 2 * pad), r = rows(hands[0], nx, nw, w, phone && !short ? 36 : 24, phone && !short);
      const y0 = short ? 8 : bare ? 14 : nY + f + 6;
      r.list.forEach((k, i) => place(k.c, k.x, y0 + k.r * h * .6, w, 20 + i, true));
      nBottom = y0 + h + (r.n - 1) * h * .6;
    } else {
      const w = phone ? 24 : 40, step = phone ? 7 : 13, n = hands[0].length;
      const side0 = short || tight, y0 = side0 ? (bidding && bare ? -60 : 8) : nY + f + 5; hands[0].forEach((c, i) => place(c, W / 2 - (w + step * (n - 1)) / 2 + i * step + (side0 ? 70 : 0), y0, w, 20 + i, false));
      nBottom = bidding && bare ? 4 : y0 + (n ? w * 1.42 : 0);
    }
    // boki
    const boxH = tight ? 184 : 216, stackBid = bidding && phone && !short, midY = stackBid ? nBottom + 8 + Math.max(60, (myTop - nBottom - boxH - 24) / 2) : (nBottom + myTop) / 2, sideW = { 1: 0, 3: 0 };
    for (const s of [1, 3]) {
      const n = hands[s].length, L = s === 3;
      if (open(s) && n) {
        const w = short ? 38 : phone ? 44 : cw * .72, o = sortSuits(), by = o.map(k => hands[s].filter(c => suit(c) === k).sort((a, b) => b - a)).filter(a => a.length);
        const vs = Math.min(phone ? 38 : w * .56, (myTop - nBottom - 30 - (short ? 0 : f) - w * 1.42) / Math.max(1, by.length - 1)), maxW = phone ? Math.min(150, W * .38) : W * .24;
        const tot = vs * (by.length - 1) + w * 1.42, y0 = Math.max(nBottom + (short ? 4 : f + 42), midY - tot / 2 + (phone ? 14 : 24));
        const long = Math.max(...by.map(a => a.length)), step = Math.min(w * (phone ? .5 : .42), (maxW - w) / Math.max(1, long - 1));
        by.forEach((a, r) => a.forEach((c, i) => { const rw = w + step * (a.length - 1); place(c, L ? pad + i * step : W - pad - rw + i * step, y0 + r * vs, w, 20 + r * 14 + i, true); }));
        sideW[s] = w + step * (long - 1) + 6; sideW['y' + s] = y0;
      } else {
        const w = phone ? 24 : 40, step = Math.min(phone ? 7 : 13, Math.max(3, (stackBid ? (midY - nBottom) * 2 - 40 : myTop - nBottom - 40) / 16)), h0 = w * 1.42 + step * (n - 1);
        hands[s].forEach((c, i) => place(c, L ? 12 - w * .35 : W - 12 - w * .65, midY - h0 / 2 + i * step, w, 20 + i, false));
        sideW[s] = phone ? 62 : 118;
      }
    }
    // środek stołu
    const cx = (pad + sideW[3] + W - pad - sideW[1]) / 2, sayH = 46, cy = (nBottom + 6 + myTop - sayH) / 2;
    const tw = short ? 46 : phone ? Math.min(58, cw) : cw * .92, th = tw * 1.42;
    const free = W - 2 * pad - sideW[1] - sideW[3], dx = Math.min(tw * .82, (free - tw) / 2), dy = Math.min(th * .52, Math.max(10, (myTop - sayH - nBottom - th) / 2 - 2));
    const off = [[0, -dy], [dx, 0], [0, dy], [-dx, 0]];
    const show = ui.holding || (ui.lastSeen && st && st.tricks.length ? st.tricks[st.tricks.length - 1].cards : st ? st.trick : []);
    const pw = phone ? 22 : 34;
    if (st) {
      let k = [0, 0];
      st.tricks.forEach((t, i) => {
        const sd = side(t.winner), hold = ui.holding && i === st.tricks.length - 1, n = k[sd]++;
        const x = sd === 0 ? pad + 4 + n * (phone ? 7 : 12) : W - pad - 4 - pw - n * (phone ? 7 : 12), y = sd === 0 ? myTop - pw * 1.42 - (phone ? 6 : 10) : nBottom + (phone ? 6 : 10);
        t.cards.forEach((p, j) => { if (!hold) place(p.card, x, y, pw, 5 + i, false, { o: j ? 0 : 1 }); });
      });
      const wn = ui.holding ? st.tricks[st.tricks.length - 1].winner : -1;
      show.forEach((p, i) => place(p.card, cx - tw / 2 + off[p.seat][0], cy - th / 2 + off[p.seat][1], tw, 40 + i + (p.seat === wn ? 5 : 0), true, { rot: [2, -4, -2, 4][p.seat], dim: ui.holding && p.seat !== wn }));
      k.forEach((n, sd) => {
        const p = piles[sd]; p.style.display = n && !done ? '' : 'none'; p.textContent = sd ? `Oni ${n}` : `My ${n}`;
        if (sd === 0) { p.style.left = pad + 4 + 'px'; p.style.top = myTop - pw * 1.42 - (phone ? 6 : 10) - 23 + 'px'; p.style.right = 'auto'; }
        else { p.style.right = pad + 4 + 'px'; p.style.top = nBottom + (phone ? 6 : 10) + pw * 1.42 + 2 + 'px'; }
      });
    } else piles.forEach(p => { p.style.display = 'none'; });

    const turnHuman = st && !done && !ui.holding && human(st.turn), legal = turnHuman ? Rules.legalCards(st.hands[st.turn], st.trick) : [];
    for (let c = 0; c < 52; c++) {
      const e = cards[c]; let p = pos[c]; if (!p) { e.style.opacity = 0; continue; }
      if (stack) p = { x: W / 2 - 20, y: H / 2 - 28, w: 40, z: c, up: false };
      if (e.up !== p.up) { e.up = p.up; e.classList.toggle('back', !p.up); e.innerHTML = p.up ? e.svg : ''; }
      e.style.setProperty('--w', p.w + 'px'); e.style.zIndex = p.z; e.style.opacity = p.o ?? 1;
      const inTurn = turnHuman && st.hands[st.turn].includes(c), ok = legal.includes(c);
      e.style.transform = `translate(${p.x}px,${p.y - (ui.hint === c ? 14 : 0)}px) rotate(${p.rot || 0}deg)`;
      e.classList.toggle('can', ok); e.classList.toggle('no', !!(p.dim || inTurn && !ok && st.trick.length)); e.classList.toggle('hint', ui.hint === c);
      if (p.up) e.setAttribute('aria-label', Art.label(rank(c)) + ' ' + Art.NAMES[suit(c)]); else e.removeAttribute('aria-label');
    }

    // gracze
    const turn = done ? -1 : bidding ? Rules.auction(G.dealer, G.calls).turn : ui.holding ? -1 : st.turn;
    const sy = s => open(s) && hands[s].length ? sideW['y' + s] - (phone ? f + 40 : f + 44) : midY - f / 2 - 18;
    const at = [[short || tight && !open(0) ? W / 2 - 40 : W / 2, (short || tight) && !open(0) ? 9 : short ? 6 : nY - 3], [W - pad - (phone ? 34 : 78), sy(1)], [0, 0], [pad + (phone ? 34 : 78), sy(3)]];
    if (short && open(0)) at[0] = [130, 8];
    [0, 1, 3].forEach(s => {
      const w = who[s], v = G.vul[side(s)];
      w.className = `who${s ? ' side' : ''}${v ? ' vul' : ''}${turn === s ? ' on' : ''}`; w.style.setProperty('--f', f + 'px'); w.style.left = at[s][0] + 'px'; w.style.top = at[s][1] + 'px';
      const role = st && G.contract.declarer === s ? 'rozgrywa' : st && st.dummy === s ? 'dziadek' : bidding && G.dealer === s ? 'rozdaje' : '';
      const h = `<div class="face"><svg viewBox="0 0 100 100">${Art.port[s]}</svg></div><div><b>${nm(s)}</b>${role ? `<small class="${role === 'dziadek' ? '' : 'd'}">${role}</small>` : ''}</div>`;
      if (w.h !== h) { w.h = h; w.innerHTML = h; }
    });
    who[2].style.display = 'none'; who[0].style.display = bare && (bidding || !short && open(0)) ? 'none' : '';
    spots = [{ x: at[0][0] + (phone ? 100 : 150), y: at[0][1] + f / 2 }, { x: Math.min(at[1][0], W - 80) - (phone ? 20 : 0), y: at[1][1] + (phone ? f + 38 : -24) }, { x: W / 2, y: myTop - 24 }, { x: Math.max(at[3][0], 80) + (phone ? 20 : 0), y: at[3][1] + (phone ? f + 38 : -24) }];
    drawBubbles();
    tea.style.display = phone || W < 700 || open(0) ? 'none' : ''; tea.style.right = '26px'; tea.style.top = '20px';

    drawBid(bidding, { W, H, nBottom, myTop, phone, short, tight, pad, sideW });
    drawSay(st, turnHuman, myTop - sayH, done);
    drawStatus(st);
  }

  function drawBid(on, g) {
    mid.style.display = on ? '' : 'none'; if (!on) return;
    const x = Bidding.analyse(G.dealer, G.calls), my = x.me === ME, y0 = g.nBottom + (g.phone ? 5 : 8), y1 = g.myTop - (g.phone ? 5 : 8), room = y1 - y0, inner = g.W - 2 * g.pad - (g.short ? 130 : g.phone ? 0 : 280);
    const row = g.short || inner > 820; mid.className = (row ? 'row' : '') + (g.tight || g.short && g.H < 340 ? ' compact' : '');
    // na telefonie kartka i pudełko zajmują całą szerokość między partnerem a moją ręką
    const wide = g.phone && !g.short, w = wide ? g.W - 2 * g.pad - 6 : Math.min(inner, row ? 900 : 440);
    mid.style.left = (g.W - w) / 2 + 'px'; mid.style.width = w + 'px'; mid.style.top = y0 + 'px'; mid.style.height = room + 'px';
    auctionEl.style.width = wide ? w - 118 + 'px' : ''; mid.style.justifyContent = wide ? 'space-between' : '';
    const order = [3, 0, 1, 2], first = order.indexOf(G.dealer); let h = '<div class="g">' + order.map(s => `<div class="h${G.vul[side(s)] ? ' v' : ''}">${nm(s)}</div>`).join('') + '<i></i>'.repeat(first);
    h += G.calls.map((c, i) => callHTML(c, ui.look === i ? 'sel' : '', `data-i="${i}" aria-label="${spoken(c)}"`)).join('');
    if (!x.st.over) h += `<div class="call q">?</div>`;
    auctionEl.innerHTML = h + '</div>'; auctionEl.scrollTop = 1e4;

    const legal = c => my && Rules.legalCall(x.st, c), big = !g.phone && (row ? room > 300 : room > 470);
    let txt = '', okBtn = false;
    if (ui.look != null && G.calls[ui.look] !== undefined) { const s = (G.dealer + ui.look) & 3, m = x.mean[ui.look]; txt = `<b>${nm(s)}, ${rich(callTxt(G.calls[ui.look]))}:</b> ${rich(m.text)}`; }
    else if (my && ui.sel !== null) { const m = Bidding.interpret(x, ui.sel); txt = (ui.tip ? '<b>Podpowiedź.</b> ' : '') + rich(ui.selText || m.text) + (m.free ? '. Poza systemem.' : ''); okBtn = true; }
    else if (my && M.lesson) { const c = Bidding.choose(G.hands[ME], x); txt = `Masz ${pc(G.hands[ME])} PC, skład ${shape(G.hands[ME])}. Proponuję <b class="prop lt">${rich(callTxt(c.call))}</b>: ${rich(c.text)}.`; }
    else txt = my ? 'Twoja kolej. ' + (set.points ? `Masz ${pc(G.hands[ME])} PC, skład ${shape(G.hands[ME])}.` : 'Dotknij odzywki, żeby zobaczyć, co znaczy.') : `Licytuje ${nm(x.me)}…`;
    let b = `<div class="mean"><span>${txt}</span>${okBtn ? '<button data-a="ok">Licytuję</button>' : ''}</div>`;
    const btn = c => `<button data-c="${c}" ${legal(c) ? '' : 'disabled'} class="${ui.sel === c ? 'sel' : ''}" aria-label="${spoken(c)}">${level(c)}${Art.ic(strain(c))}</button>`;
    if (big) { b += '<div class="grid">'; for (let s = 4; s >= 0; s--) for (let l = 1; l <= 7; l++) b += btn(bid(l, s)); b += '</div>'; }
    else {
      const lo = x.last < 0 ? 1 : strain(x.last) === 4 ? level(x.last) + 1 : level(x.last);
      if (!ui.lvl || ui.lvl < lo) ui.lvl = Math.min(7, lo); if (ui.sel > 2) ui.lvl = level(ui.sel);
      b += '<div class="lv">' + [1, 2, 3, 4, 5, 6, 7].map(l => `<button data-l="${l}" ${my && l >= lo ? '' : 'disabled'} class="${ui.lvl === l && my ? 'sel' : ''}">${l}</button>`).join('') + '</div><div class="st">' + [0, 1, 2, 3, 4].map(s => btn(bid(ui.lvl, s))).join('') + '</div>';
    }
    const act = (c, k, t) => `<button class="${k} ${ui.sel === c ? 'sel' : ''}" data-c="${c}" ${legal(c) ? '' : 'disabled'}>${t}</button>`;
    b += `<div class="ac">${act(PASS, 'pas', 'Pas')}${act(DBL, 'x', 'Kontra')}${act(RDBL, 'xx', 'Rekontra')}<button class="tip" data-a="tip" ${my ? '' : 'disabled'}>Pomóż</button></div>`;
    boxEl.innerHTML = b; boxEl.className = 'lt' + (my ? '' : ' wait');
  }
  const callTxt = c => c === PASS ? 'pas' : c === DBL ? 'kontra' : c === RDBL ? 'rekontra' : level(c) + Bidding.SYM[strain(c)];
  const pc = h => Bidding.evaluate(h).hcp, shape = h => { const l = Bidding.evaluate(h).len; return [3, 2, 1, 0].map(s => l[s]).join('-'); };

  function drawSay(st, mine, y, done) {
    say.style.display = st ? '' : 'none'; if (!st) return;
    say.style.bottom = table.clientHeight - y - 46 + 'px'; let h = '';
    if (done) h = G.result ? '<button data-a="res">Wynik</button>' : '';
    else if (ui.note) h = `<span>${rich(ui.note)}</span>`;
    else if (ui.lastSeen && st.tricks.length) h = '<span>Ostatnia lewa</span>';
    else if (mine) {
      const sure = Play.sureRest(st, G.contract.strain), pair = side(G.contract.declarer) === 0;
      const c = M.lesson && G.plays.length && !(st.trick.length && table.clientHeight < 425) ? coach(st) : ''; // na najniższych ekranach rada zasłoniłaby lewę
      h = `<span>${c ? rich(c) + ' ' : ''}${c && pair ? '<b>' : ''}${pair ? (st.turn === ME ? (st.dummy === ME ? 'Grasz ze swojej ręki (dziadek)' : 'Grasz z ręki') : st.dummy === 0 ? 'Grasz ze stołu' : 'Grasz ręką partnera') : 'Twój ruch'}${c && pair ? '.</b>' : ''}</span>`;
      h += sure >= 0 && G.plays.length ? `<button data-a="claim">Reszta lew ${sure ? 'dla nich' : 'dla nas'}</button>` : '<button data-a="tip">Pomóż</button>';
    }
    say.innerHTML = h;
  }
  // Rada trenera w rozdaniu z samouczka. Korzysta tylko z tego, co widać ze strony gracza.
  function coach(st) {
    const tr = G.contract.strain, mine = st.hands[st.turn], pair = side(G.contract.declarer) === 0, need = 6 + G.contract.level;
    if (st.trick.length) {
      const led = suit(st.trick[0].card), w = Rules.trickWinner(st.trick, tr);
      if (!mine.some(c => suit(c) === led)) return tr < 4 && mine.some(c => suit(c) === tr) ? 'Tu brakuje koloru wyjścia, więc możesz przebić atutem albo coś zrzucić.' : 'Tu brakuje koloru wyjścia. Zrzuć coś niepotrzebnego.';
      if (side(w) === 0) return 'Lewa jest na razie wasza, więc zwykle wystarczy dołożyć nisko.';
      return st.trick.length === 3 ? 'Grasz jako ostatni gracz. Weź lewę najtaniej, jak się da, albo dołóż nisko.' : 'Zastanów się, z której ręki najtaniej wziąć tę lewę.';
    }
    if (!pair) return 'Wychodzisz. Dobry jest kolor, w który grał partner, albo szczyt sekwensu.';
    const both = [...st.hands[0], ...st.hands[2]];
    if (tr < 4) {
      const n = 13 - both.filter(c => suit(c) === tr).length - G.plays.filter(c => suit(c) === tr).length;
      return n ? `Przeciwnicy mają jeszcze ${n} ${n === 1 ? 'atut' : n < 5 ? 'atuty' : 'atutów'}. Zwykle warto ${n === 1 ? 'go' : 'je'} ściągnąć.` : 'Przeciwnicy nie mają już atutów. Bierz pewne lewy i wyrabiaj długi kolor.';
    }
    let sure = 0; const gone = new Set([...G.plays, ...both]);
    for (let s = 0; s < 4; s++) { let k = 0; for (let r = 12; r >= 0 && gone.has(s * 13 + r); r--) if (both.includes(s * 13 + r)) k++; sure += Math.min(k, Math.max(...[0, 2].map(p => st.hands[p].filter(c => suit(c) === s).length))); }
    return st.won[0] >= need ? 'Kontrakt już wygrany. Reszta to nadróbki.' : st.won[0] + sure >= need ? `Masz ${st.won[0]} z ${need} lew, a pewnych widać dość na resztę. Bierz je, ale pilnuj, z której ręki wychodzisz.` : `Masz ${st.won[0]} z ${need} lew. Pewnych jeszcze nie starczy, więc wyrabiaj najdłuższy wspólny kolor.`;
  }
  function drawStatus(st) {
    const s = $('#status'), v = G.vul[0] && G.vul[1] ? 'obie po partii' : G.vul[0] ? 'my po partii' : G.vul[1] ? 'oni po partii' : 'przed partią';
    if (!st) s.innerHTML = `<small>${M.lesson ? 'Rozdanie z trenerem' : `Rozdanie ${M.no}, ${v}`}</small>`;
    else { const c = G.contract, sd = side(c.declarer); s.innerHTML = `<b class="con lt">${conHTML(c)}</b> <small>${nm(c.declarer)}, ${sd ? 'mają' : 'mamy'} ${st.won[sd]} z ${6 + c.level}</small>`; }
    $('#bUndo').disabled = !!(G.result && !G.again); $('#bUndo').style.opacity = $('#bUndo').disabled ? .35 : 1;
  }

  // ---------- Kartki ----------
  const sheet = $('#sheet'), menu = $('#menu');
  function openSheet(html) { sheet.innerHTML = `<div class="paper">${html}</div>`; sheet.classList.add('open'); sheet.scrollTop = 0; }
  function closeSheets() { sheet.classList.remove('open'); menu.classList.remove('open'); }
  const btns = (...b) => `<div class="btns">${b.filter(Boolean).map(([a, t, m]) => `<button class="btn${m ? ' main' : ''}" data-a="${a}">${t}</button>`).join('')}</div>`;
  const pts = n => n < 0 ? '−' + -n : String(n);

  function scoreTable() {
    if (M.mode === 'robber') {
      const r = M.rubber, t = [0, 1].map(s => Rules.rubberTotal(r, s));
      return `<table class="note"><tr><th></th><th class="n">My</th><th class="n">Oni</th></tr><tr><td>Partie</td><td class="n">${r.games[0]}</td><td class="n">${r.games[1]}</td></tr><tr><td>Pod kreską teraz</td><td class="n">${r.below[0]}</td><td class="n">${r.below[1]}</td></tr><tr class="sum"><td>Razem</td><td class="n">${t[0]}</td><td class="n">${t[1]}</td></tr></table>`;
    }
    return `<table class="note"><tr><th>Rozdanie</th><th class="n">My</th><th class="n">Oni</th></tr>${M.log.slice(-12).map(l => `<tr><td>${l.no}. ${l.con ? conHTML(l.con) + ' ' + nm(l.con.declarer) : 'cztery pasy'}</td><td class="n">${l.us > 0 ? l.us : ''}</td><td class="n">${l.us < 0 ? -l.us : ''}</td></tr>`).join('')}<tr class="sum"><td>Razem</td><td class="n">${M.score[0]}</td><td class="n">${M.score[1]}</td></tr></table>`;
  }
  function headline() {
    const c = G.contract, r = G.result; if (!c) return 'Cztery pasy';
    const d = r.tricks - 6 - c.level;
    return `${conHTML(c)} ${d < 0 ? 'bez ' + -d : d ? 'wygrane z nadróbką ' + d : 'wygrane'}`;
  }
  function comment() {
    const c = G.contract, r = G.result; if (!c) return 'Nikt nie miał na otwarcie.';
    const us = side(c.declarer) === 0;
    if (r.made) return us ? (c.level >= 6 ? `${nm(0)}: „${c.level === 7 ? "Szlem" : "Szlemik"}! To trzeba oblać herbatą.”` : `${nm(0)}: „Ładnie poszło.”`) : `${nm(c.declarer)}: „Tym razem nasze.”`;
    return us ? `${nm(0)}: „Trudno, odbijemy się.”` : `${nm(0)}: „Dobra obrona!”`;
  }
  function showResult() {
    const c = G.contract, r = G.result;
    openSheet(`<h2>${headline()}</h2><p>${comment()}</p>
      ${c ? `<p class="muted">Rozgrywa ${nm(c.declarer)}, ${r.tricks} lew. <span id="dd1">W otwarte karty: liczę…</span></p><table>${r.lines.filter(l => l[1]).map(l => `<tr><td>${l[0]}</td><td class="n">${l[2] ? 'oni' : 'my'} ${l[1]}</td></tr>`).join('')}</table>` : ''}
      ${G.again ? `<p class="muted">${M.lesson ? 'To rozdanie z samouczka, poza zapisem.' : 'To była powtórka, więc nie trafia do zapisu.'}</p>` : `<h3>Zapis</h3>${scoreTable()}`}
      ${M.done && !G.again ? `<h3>${finalText()}</h3>` : ''}
      ${btns(M.lesson ? ['lesson', 'Dalej w samouczku', 1] : M.done ? ['new', 'Nowa gra', 1] : ['next', 'Następne rozdanie', 1], ['talk', 'Zapytaj graczy'], ['review', 'Karty i licytacja'], ['again', 'Zagraj to jeszcze raz'])}`);
    if (c) ask('tricks', { hands: G.hands, contract: c }).then(t => { const e = $('#dd1'); if (e) e.textContent = t == null ? '' : `W otwarte karty, przy bezbłędnej grze obu stron: ${t}.`; });
  }
  function finalText() {
    const [a, b] = M.mode === 'robber' ? [0, 1].map(s => Rules.rubberTotal(M.rubber, s)) : M.score;
    return a === b ? `Remis, ${a} do ${b}` : a > b ? `Wygrywamy ${a} do ${b}` : `Wygrywają oni, ${b} do ${a}`;
  }
  function handText(h) { const e = [3, 2, 1, 0].map(s => { const c = h.filter(x => suit(x) === s).sort((a, b) => b - a); return `<i>${Art.ic(s)} ${c.length ? c.map(x => Art.label(rank(x))).join(' ') : '–'}</i>`; }); return e.join('<br>'); }
  function showReview() {
    const x = Bidding.analyse(G.dealer, G.calls), done = G.phase === 'done';
    openSheet(`<h2>Karty i licytacja</h2>
      ${done ? `<div class="deal">${[0, 3, 1, 2].map(s => `<div><b>${nm(s)} (${pc(G.hands[s])})</b>${handText(G.hands[s])}</div>`).join('')}</div>` : ''}
      <h3>Licytacja</h3><table>${G.calls.map((c, i) => c === PASS && i && !x.mean[i].text ? '' : `<tr><td>${nm((G.dealer + i) & 3)}</td><td><b>${rich(callTxt(c))}</b></td><td>${rich(x.mean[i].text)}</td></tr>`).join('')}</table>
      ${done ? '<h3>Ile lew można wziąć</h3><p class="muted" id="dd">Liczę wszystkie kontrakty w otwarte karty…</p>' : ''}
      ${btns(G.result ? ['res', 'Wróć do wyniku', 1] : ['close', 'Wróć do stołu', 1])}`);
    if (done) {
      const show = t => { const e = $('#dd'); if (!e) return; if (!t) { e.textContent = 'Tym razem liczenie trwało za długo.'; return; } ui.dd = t; e.outerHTML = `<table class="dd"><tr><th></th>${[0, 1, 2, 3, 4].map(s => `<th>${Art.ic(s)}</th>`).join('')}</tr>${[0, 2, 3, 1].map(p => `<tr><td>${nm(p)}</td>${[0, 1, 2, 3, 4].map(s => `<td>${t[s][p]}</td>`).join('')}</tr>`).join('')}</table>`; };
      if (ui.dd) show(ui.dd); else ask('table', { hands: G.hands }).then(show);
    }
  }
  // ---------- Rozmowa po rozdaniu ----------
  const HELLO = ['Śmiało, pytaj. Karty już leżą na stole.', 'No dobrze, zdradzę, co mi chodzi po głowie.', '', 'Proszę bardzo, nie mam nic do ukrycia.'];
  let talk = null;
  // czyje to było zagranie: moje albo tego gracza
  function byWhom() {
    const old = !G.why || G.why.length !== G.plays.length;
    return G.plays.map((_, i) => { const t = Play.replay(G.hands, G.contract, G.plays.slice(0, i)).turn; return !old && G.why[i] === null || old && human(t) ? ME : Talk.actorSeat(G, t); });
  }
  function showTalk() {
    if (!talk || talk.G !== G) { const by = G.contract ? byWhom() : []; talk = { G, who: G.contract && by.includes(G.contract.declarer) && G.contract.declarer !== ME ? G.contract.declarer : by.includes(3) || !by.length ? 3 : 0, logs: {}, by, pick: null, wait: 0 }; }
    openSheet('<div id="talk"></div>'); sheet.firstChild.classList.add('chat'); drawTalk();
  }
  function drawTalk() {
    const box = $('#talk'); if (!box) return; Talk.setLabel(Art.label);
    const T = talk, w = T.who, log = T.logs[w] || (T.logs[w] = [{ t: HELLO[w] + ' Wybierz odzywkę albo kartę poniżej.' }]);
    const mv = (k, i, html, name) => `<button class="mv${T.pick && T.pick.k === k && T.pick.i === i ? ' sel' : ''}" data-mv="${k}${i}" aria-label="${name}">${html}</button>`;
    const calls = G.calls.map((c, i) => ((G.dealer + i) & 3) === w ? mv('c', i, rich(callTxt(c).replace('kontra', '×')), spoken(c)) : '').join('');
    const plays = G.plays.map((c, i) => T.by[i] === w ? mv('p', i, `<small>${(i >> 2) + 1}.</small> ${Art.ic(suit(c))}${Art.label(rank(c))}`, `Lewa ${(i >> 2) + 1}, ${Art.label(rank(c))} ${Art.NAMES[suit(c)]}`) : '').join('');
    const ask = T.pick ? (T.pick.k === 'c' ? [['alt', 'Czemu nie inaczej?'], ['know', 'Co wtedy wiesz o innych?']] : [['alt', 'Jakie były inne pomysły?'], ['know', 'Co wtedy wiesz o innych?'], ['ok', 'Czy to dobry ruch?']])
      : G.plays.length ? [['mine', 'Które moje zagrania kosztowały lewy?'], ...(plays ? [['his', 'A co można poprawić u Ciebie?']] : [])] : [];
    box.innerHTML = `<div class="ppl">${[3, 0, 1].map(s => `<button data-who="${s}" class="${s === w ? 'sel' : ''}"><span class="pic"><svg viewBox="0 0 100 100">${Art.port[s]}</svg></span>${nm(s)}</button>`).join('')}</div>
      <div class="msgs" aria-live="polite">${log.map(m => `<div class="${m.me ? 'q' : 'a'}">${rich(m.t).replace(/\n/g, '<br>')}</div>`).join('')}${T.wait ? '<div class="a">Chwila, patrzę na karty…</div>' : ''}</div>
      <div class="asks">${ask.map(([a, t]) => `<button data-ask="${a}" ${T.wait ? 'disabled' : ''}>${t}</button>`).join('')}</div>
      <div class="mvs">${calls ? `<div><b>Licytacja</b>${calls}</div>` : ''}${plays ? `<div><b>Karty</b>${plays}</div>` : G.contract ? `<div class="muted">${G.contract.declarer === (w ^ 2) || w === 0 && T.by.length ? 'Tutaj kart nie zagrywa: to dziadek albo ręka, którą grasz Ty.' : ''}</div>` : ''}</div>
      <div class="btns">${T.pick && G.plays.length ? '<button class="btn" data-all="1">Całe rozdanie</button>' : ''}<button class="btn main" data-a="res">Wróć do wyniku</button></div>`;
    const m = box.querySelector('.msgs'); const q = [...m.querySelectorAll('.q')].pop(); m.scrollTop = q ? Math.min(m.scrollHeight, q.offsetTop - m.offsetTop - 8) : 0;
  }
  function tellTalk(q, a) { const l = talk.logs[talk.who]; l.push({ me: 1, t: q }); if (a) l.push({ t: a }); drawTalk(); }
  async function judgeTalk(q, idx, say) {
    const T = talk, l = T.logs[T.who]; l.push({ me: 1, t: q }); T.wait++; drawTalk();
    const r = await ask('judge', { game: { hands: G.hands, contract: G.contract, plays: G.plays }, idx });
    T.wait--; l.push({ t: say(r) }); if (talk === T) drawTalk();
  }
  sheet.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !$('#talk') || !talk) return; const d = b.dataset, T = talk;
    if (d.who) { T.who = +d.who; T.pick = null; drawTalk(); }
    if (d.all) { T.pick = null; drawTalk(); }
    if (d.mv) {
      const k = d.mv[0], i = +d.mv.slice(1), scroll = $('#talk .mvs').scrollTop; T.pick = { k, i };
      tellTalk(k === 'c' ? `Dlaczego ${callTxt(G.calls[i])}?` : `Lewa ${(i >> 2) + 1}: dlaczego ${Talk.card(G.plays[i])}?`, k === 'c' ? Talk.whyCall(G, i) : Talk.whyCard(G, i)); $('#talk .mvs').scrollTop = scroll;
    }
    if (d.ask) {
      const p = T.pick, c = p && p.k === 'c', all = who => T.by.map((x, i) => x === who ? i : -1).filter(i => i >= 0);
      if (d.ask === 'alt') tellTalk(b.textContent, c ? Talk.altCall(G, p.i) : Talk.altCard(G, p.i));
      if (d.ask === 'know') tellTalk(b.textContent, Talk.know(G, p.i, c, set.names, ME));
      if (d.ask === 'ok') judgeTalk(b.textContent, [p.i], r => Talk.verdict(r && r[0]));
      if (d.ask === 'mine') judgeTalk(b.textContent, all(ME), r => Talk.review(G, r, true));
      if (d.ask === 'his') judgeTalk(b.textContent, all(T.who), r => Talk.review(G, r, false));
    }
  });
  function showScore() { if (M) openSheet(`<h2>Zapis</h2><p class="muted">${MODES[M.mode]}</p>${scoreTable()}<p class="muted">Rozdań ogółem: ${stats.deals}. Rozgrywane przez naszą parę: ${stats.declared}, z tego wygranych: ${stats.made}.</p>${btns(['close', 'Wróć do stołu', 1], G.calls.length ? ['review', 'Licytacja z opisem'] : null)}`); }
  function showHelp() { openSheet($('#help').innerHTML.replace(/[♣♦♥♠]/g, g => Art.ic('♣♦♥♠'.indexOf(g))) + btns(['back', 'Zamknij', 1])); }
  function showSettings() {
    const sel = (k, o) => `<select id="set-${k}" data-k="${k}">${o.map(([v, t]) => `<option value="${v}" ${String(set[k]) === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const chk = (k, t, s = '') => `<label class="set"><span>${t}${s ? `<small>${s}</small>` : ''}</span><input type="checkbox" id="set-${k}" data-k="${k}" ${set[k] ? 'checked' : ''}></label>`;
    openSheet(`<h2>Ustawienia</h2>
      <label class="set"><span>Przeciwnicy</span>${sel('level', [['easy', 'Spokojni'], ['normal', 'Klubowi'], ['hard', 'Mocni']])}</label>
      <label class="set"><span>Gdy partner rozgrywa</span>${sel('partner', [['me', 'Gram za parę'], ['bot', 'Patrzę']])}</label>
      <label class="set"><span>Figury na kartach</span>${sel('ranks', [['KDW', 'K D W'], ['KQJ', 'K Q J']])}</label>
      ${chk('points', 'Licz mi punkty', 'Pokazuje PC i skład w licytacji')}${chk('four', 'Cztery kolory kart', 'Zielone trefle, niebieskie kara')}${chk('slow', 'Spokojne tempo')}${chk('sound', 'Dźwięki')}${chk('voice', 'Odzywki na głos', 'Korzysta z głosu urządzenia')}
      <label class="set"><span>Partner</span><input type="text" id="n0" data-n="0" maxlength="10" value="${nm(0)}"></label>
      <label class="set"><span>Gracz z lewej</span><input type="text" id="n3" data-n="3" maxlength="10" value="${nm(3)}"></label>
      <label class="set"><span>Gracz z prawej</span><input type="text" id="n1" data-n="1" maxlength="10" value="${nm(1)}"></label>
      ${btns(['back', 'Gotowe', 1])}`);
  }
  sheet.addEventListener('change', e => {
    const t = e.target, k = t.dataset.k;
    if (k) set[k] = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.n) set.names[t.dataset.n] = t.value.trim() || ['Halina', 'Krysia', '', 'Zbyszek'][t.dataset.n];
    save(); if (k === 'voice' && set.voice) voice('Trzy bez atu', 0); if (G) draw();
  });

  // ---------- Samouczek ----------
  const L = Lessons.LESSONS;
  const tutor = Tutor.create({ sheet, open: openSheet, rows, rich, nm, tut, save, set, startDeal, back: showMenu, noise: snd });
  function startDeal(id) {
    stop(); stash = { M, G }; closeSheets();
    M = { mode: 'free', lesson: id, no: 1, dealer: ME, score: [0, 0], log: [], rubber: Rules.newRubber(), done: false };
    G = { hands: Lessons.DEALS[id].map(t => Lessons.hand(t).sort((a, b) => b - a)), dealer: ME, vul: [false, false], calls: [], plays: [], why: [], contract: null, phase: 'bid', again: true };
    ui = fresh(); snd.deal(); drawAll(true); run(900);
  }
  function endLesson() { if (!M || !M.lesson) return; stop(); M = stash && stash.M || null; G = stash && stash.G || null; stash = null; ui = fresh(); save(); }

  const install = Install.create({ open: openSheet, set, save, refresh: () => { if (menu.classList.contains('open')) showMenu(); } });
  function showMenu() {
    stop(); endLesson(); if (ui.holding) ui.holding = null;
    const n = L.filter(l => tut.done[l.id]).length, can = M && G && !(M.done && G.result);
    Art.setRanks(set.ranks);
    const fan = [36, 24, 11, 49, 51].map((c, i) => `<div class="card" style="--w:100px;transform:rotate(${(i - 2) * 13}deg)">${Art.face(c, false)}</div>`).join('');
    menu.innerHTML = `<div class="paper"><div class="fan">${fan}</div><h1>Brydż przy stole</h1><p>Ty, ${nm(0)} naprzeciwko i dwoje rywali. Wszystko dzieje się na Twoim urządzeniu.</p>
      <div class="opt">${can ? `<button class="btn main" data-a="resume">Wróć do stołu<small>${MODES[M.mode]}, rozdanie ${M.no}</small></button>` : ''}
      <button class="btn${can ? '' : ' main'}" data-m="chicago">Czterorozdaniówka<small>Cztery rozdania i koniec, około 20 minut</small></button>
      <button class="btn" data-m="robber">Robber<small>Do dwóch wygranych partii, zapis pod kreską</small></button>
      <button class="btn" data-m="free">Bez końca<small>Rozdanie za rozdaniem, do treningu</small></button>
      <button class="btn learn" data-a="tutor">Samouczek<small>${n ? n < L.length ? `Podstawy i lekcje dla zaawansowanych, za Tobą ${n} z ${L.length}` : 'Wszystkie lekcje za Tobą. Możesz je powtórzyć' : 'Brydż od podstaw i lekcje dla zaawansowanych'}</small></button></div>
      ${install.needed() ? '<button class="btn inst" data-a="install">Dodaj grę do ekranu telefonu</button>' : ''}
      ${btns(['help', 'Zasady i system'], ['settings', 'Ustawienia'])}<div class="ver" id="ver"></div></div>`;
    menu.classList.add('open'); menu.scrollTop = 0; drawVer();
    if (pendingReload) location.reload();
  }
  let asked = false;
  function act(e) {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, m = b.dataset.m;
    if (m) { if (M && G && !(M.done && G.result) && M.log.length + G.calls.length > 0 && asked !== m) { asked = m; b.querySelector('small').textContent = 'Obecna gra przepadnie. Dotknij jeszcze raz, żeby zacząć.'; return; } asked = false; newMatch(m); return; }
    if (a === 'resume') { closeSheets(); ui = fresh(); drawAll(); if (G.phase === 'done') finishDeal(); else if (G.phase === 'play' && play().over) endPlay(); else run(); }
    if (a === 'next') nextDeal();
    if (a === 'tutor') tutor.list();
    if (a === 'install') install.show();
    if (a === 'newsGo') tutor.list(true);
    if (a === 'newsNo') { sheet.classList.remove('open'); install.auto(); }
    if (a === 'lesson') { endLesson(); showMenu(); tutor.afterDeal(); }
    if (a === 'new') { sheet.classList.remove('open'); showMenu(); }
    if (a === 'again') { const g = G; nextDeal({ vul: g.vul, dealer: g.dealer }); }
    if (a === 'talk') showTalk(); if (a === 'review') showReview(); if (a === 'res') showResult(); if (a === 'help') showHelp(); if (a === 'settings') showSettings();
    if (a === 'close' || a === 'back') sheet.classList.remove('open');
  }
  sheet.addEventListener('click', act); menu.addEventListener('click', act);
  $('#bMenu').addEventListener('click', showMenu); $('#bScore').addEventListener('click', showScore); $('#bUndo').addEventListener('click', undo);
  let rs = 0; new ResizeObserver(() => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { if (G) { table.classList.add('still'); draw(); void table.offsetWidth; table.classList.remove('still'); } }); }).observe(table);

  // ---------- Offline i nowe wydania ----------
  let pendingReload = false, offline = '';
  function drawVer() { const v = $('#ver'); if (v) v.textContent = `Wydanie ${self.VERSION}${offline}`; }
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
      navigator.serviceWorker.ready.then(() => { offline = ', gotowe do gry offline'; drawVer(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (menu.classList.contains('open') && !sheet.classList.contains('open')) location.reload(); else pendingReload = true; });
  }
  // Powitanie z nowością: raz na urządzeniu, potem dopiero instrukcja instalacji.
  const NEWS = '2027-01-lekcje', newCount = L.filter(l => l.adv).length;
  function welcome() {
    set.news = NEWS; save();
    openSheet(`<div id="news"><span class="pic"><svg viewBox="0 0 100 100">${Art.port[0]}</svg></span><h2>Witaj przy stole!</h2><p>W Samouczku są nowe lekcje dla zaawansowanych. Jest ich ${newCount}, a w nich:</p>
      <ul><li>Stayman, teksasy i silny trefl</li><li>droga do szlemika i pytanie o asy</li><li>przepuszczanie, impasy, wpustka i przymus</li><li>obrona z liczeniem kart</li><li>dwa całe rozdania z trenerem</li></ul>
      <p>Jeśli dopiero zaczynasz, podstawy czekają w tym samym miejscu.</p>${btns(['newsGo', 'Zobacz nowe lekcje', 1], ['newsNo', 'Przejdź do gry'])}</div>`);
  }
  showMenu(); if (set.news !== NEWS) welcome(); else install.auto();
  self.__brydz = { tutor, get G() { return G; }, get M() { return M; }, set, call, put, ui: () => ui, draw, load: (m, g) => { stop(); M = m; G = g; ui = fresh(); closeSheets(); drawAll(); run(); } };
}
