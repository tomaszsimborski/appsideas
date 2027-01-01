// Samouczek: rysuje lekcje z lessons.js i pilnuje postępu.
const Tutor = { create(d) {
  const { sheet, open, rows, rich, nm, tut, save, set } = d, { suit, rank, side } = Rules, L = Lessons.LESSONS, { hand, cd } = Lessons;
  const $ = q => sheet.querySelector(q);
  let les = null, i = 0, S = null, timer = 0;   // S: stan bieżącego kroku
  const parse = t => t === 'pas' ? 0 : t === '×' ? 1 : t === '××' ? 2 : Rules.bid(+t[0], t.slice(1) === 'BA' ? 4 : '♣♦♥♠'.indexOf(t[1]));
  // imiona z ustawień i oznaczenia figur wybrane przez gracza
  const who = { Halina: 0, Krysia: 1, Zbyszek: 3 };
  const tx = t => rich(t.replace(/([♣♦♥♠])([AKQJT])(?![a-z])/g, (_, s, r) => s + Art.label('TJQKA'.indexOf(r) + 8))).replace(/Halina|Krysia|Zbyszek/g, m => nm(who[m]));
  const pic = s => `<span class="pic"><svg viewBox="0 0 100 100">${Art.port[s]}</svg></span>`;
  const cardEl = (c, x, y, w, o = {}) => `<button class="card lt ${o.cls || ''}" ${o.tap ? `data-t="${c}"` : 'tabindex="-1"'} aria-label="${Art.label(rank(c))} ${Art.NAMES[suit(c)]}" style="--w:${w}px;left:${x}px;top:${y}px;z-index:${o.z || 1}">${Art.face(c, w < 66)}</button>`;

  const word = n => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'krótkie lekcje' : 'krótkich lekcji';
  function list(adv) {
    clearTimeout(timer); les = null; const now = L.find(l => !tut.done[l.id]);
    open(`<h2>Samouczek</h2><p>${L.length} ${word(L.length)}, od pierwszej lewy do szlemika. Możesz przerwać w każdej chwili i wrócić w to samo miejsce.</p>
      ${[0, 1].map(a => `<h3 class="${a ? 'adv' : ''}">${a ? 'Dla zaawansowanych' : 'Podstawy'}</h3>${a ? '<p>Dla osób, które znają podstawy. Kolejność jest dowolna.</p>' : ''}<div class="lessons">${L.map((l, k) => !!l.adv !== !!a ? '' : `<button data-les="${k}" class="${tut.done[l.id] ? 'done' : ''}${l === now ? ' now' : ''}"><i>${tut.done[l.id] ? '✓' : k + 1}</i><span><b>${l.title}</b><small>${l.sub}${!tut.done[l.id] && tut.at[l.id] ? ', w trakcie' : ''}</small></span></button>`).join('')}</div>`).join('')}
      <div class="btns"><button class="btn main" data-tu="menu">Wróć do menu</button></div>`);
    if (adv) sheet.querySelector('.adv').scrollIntoView();
  }
  function start(k, at) { les = L[k]; i = Math.min(at ?? (tut.done[les.id] ? 0 : tut.at[les.id] || 0), les.steps.length - 1); step(); }
  function step() {
    clearTimeout(timer); const s = les.steps[i]; tut.at[les.id] = i; save();
    S = { s, ok: s.k === 'say' || s.k === 'deal', fb: '', bad: false, wrong: [] };
    if (s.k === 'count') { S.hand = Rules.deal()[0]; const p = Bidding.evaluate(S.hand).hcp, o = new Set([p]); while (o.size < 4) { const v = p + Math.floor(Math.random() * 7) - 3; if (v >= 0) o.add(v); } S.p = p; S.o = [...o].sort((a, b) => a - b); }
    if (s.k === 'play') reset();
    draw(true);
  }
  function next() {
    if (i < les.steps.length - 1) { i++; step(); return; }
    tut.done[les.id] = 1; delete tut.at[les.id]; save(); const k = L.indexOf(les);
    open(`<h2>Lekcja „${les.title}” za Tobą</h2><p>${k < L.length - 1 ? `Następna: ${L[k + 1].title}. ${L[k + 1].sub}.` : 'To była ostatnia lekcja. Reszta przyjdzie z grą.'}</p><div class="btns">${k < L.length - 1 ? `<button class="btn main" data-les="${k + 1}">Następna lekcja</button>` : '<button class="btn main" data-tu="menu">Wróć do menu</button>'}<button class="btn" data-tu="list">Wszystkie lekcje</button></div>`);
  }

  // ---------- Małe zadania przy stole ----------
  function reset() {
    const s = S.s; clearTimeout(timer);
    S.P = { h: [s.N, s.E, s.S, s.W].map(t => hand(t)), trick: [], from: s.from ?? 2, won: [0, 0], over: false };
    S.fb = ''; S.bad = false; (s.led || []).forEach(c => put(cd(c))); auto();
  }
  const turn = P => (P.from + P.trick.length) & 3;
  function put(c) { const P = S.P, t = turn(P); P.h[t] = P.h[t].filter(x => x !== c); P.trick.push({ seat: t, card: c }); d.noise.card(); }
  function auto() {
    const P = S.P, tr = S.s.tr, my = S;
    if (P.trick.length === 4) {
      timer = setTimeout(() => {
        if (S !== my) return; const w = Rules.trickWinner(P.trick, tr); P.won[side(w)]++; P.trick = []; P.from = w;
        if (!P.h[0].length) { P.over = true; const g = P.won[0] >= S.s.goal; S.ok = S.ok || g; S.bad = !g; S.fb = g ? S.s.good : `Masz ${P.won[0]} z ${S.s.goal}. ${S.s.bad}`; }
        else auto();
        draw(); if (P.over) sheet.scrollTop = 0;
      }, 1100); return;
    }
    if (side(turn(P)) === 1) timer = setTimeout(() => {
      if (S !== my) return;
      const r = DDS.solve(DDS.masks(P.h), tr, P.from, P.trick.map(p => p.card)).sort((a, b) => a.ns - b.ns || rank(a.card) - rank(b.card));
      put(r[0].card); auto(); draw();
    }, 650);
  }

  // ---------- Rysunki ----------
  function trickBox(cards, from, o) {
    const w = o.small ? Math.min(54, Math.max(44, o.W / 7)) : o.big ? 92 : 66, W = Math.min(o.W, o.big ? 440 : 330), h = w * 1.42, H = h * 1.95 + 42, cx = W / 2, cy = H / 2, at = [[0, -h * .46], [w * .95, 0], [0, h * .46], [-w * .95, 0]];
    let x = '';
    const win = o.win ? Rules.trickWinner(cards.map((c, k) => ({ seat: (from + k) & 3, card: c })), o.atu ?? 4) : -1;
    cards.forEach((c, k) => { const s = (from + k) & 3; x += cardEl(c, cx - w / 2 + at[s][0], cy - h / 2 + at[s][1], w, { tap: o.tap, z: 10 + k, cls: (s === win || S.pick === c ? 'sel' : '') + (S.wrong.includes(c) ? ' err' : '') }); });
    const tag = (s, l, t) => `<span class="tag" style="left:${l}px;top:${t}px">${s === 2 ? 'Ty' : nm(s)}</span>`;
    return `<div class="lay" style="width:${W}px;height:${H}px">${x}${tag(0, cx, 10)}${tag(2, cx, H - 10)}${tag(3, 32, cy - h / 2 - 12)}${tag(1, W - 32, cy - h / 2 - 12)}</div>`;
  }
  function handBox(h, W, o = {}) {
    const cw = o.cw || (W < 480 ? 54 : 78), r = rows(h, 0, W, cw, o.min || 34, true), ch = cw * 1.42;
    return `<div class="lay" style="width:${W}px;height:${ch + (r.n - 1) * ch * .62}px">${r.list.map((k, z) => cardEl(k.c, k.x, k.r * ch * .62, cw, { z: z + 1, tap: o.tap && (!o.can || o.can.includes(k.c)), cls: (S.pick === k.c ? 'sel' : '') + (S.wrong.includes(k.c) || o.can && !o.can.includes(k.c) ? ' err' : '') })).join('')}</div>`;
  }
  const atuCap = t => t === undefined ? '' : `<div class="cap">${t === 4 ? 'Bez atu' : `Atu: <span class="chip lt">${Art.ic(t)}</span>`}</div>`;
  const callB = c => `<span class="call ${c === 0 ? 'pas' : c === 1 ? 'x' : c === 2 ? 'xx' : ''}">${c === 0 ? 'Pas' : c < 3 ? '×' : Rules.level(c) + Art.ic(Rules.strain(c))}</span>`;
  const auction = ([dl, calls], q) => `<div class="auc lt">${[3, 0, 1, 2].map(s => `<b>${s === 2 ? 'Ty' : nm(s)}</b>`).join('')}${'<i></i>'.repeat([3, 0, 1, 2].indexOf(dl))}${calls.map(c => callB(parse(c))).join('')}${q ? '<span class="call q">?</span>' : ''}</div>`;
  function stage(W, H) {
    const s = S.s, o = s.show || {}; let x = '';
    if (s.k === 'play') return playBox(W, H);
    if (o.seats) { const w = Math.min(W, 340); x += `<div class="lay" style="width:${w}px;height:210px"><span class="tag" style="left:50%;top:26px">${pic(0)}${nm(0)}<br>partner</span><span class="tag" style="left:24%;top:105px">${pic(3)}${nm(3)}</span><span class="tag" style="left:76%;top:105px">${pic(1)}${nm(1)}</span><span class="tag" style="left:50%;top:184px"><span class="chip">Ty</span></span></div>`; }
    if (o.ladder) x += `<div class="ladder lt">${[4, 3, 2, 1, 0].map((k, n) => `<span style="width:${150 + n * 22}px">1${Art.ic(k)}</span>`).join('')}</div>`;
    const a = o.auction || s.before; if (a) x += auction(a, !!s.before);
    const t = s.trick || o.trick; if (t) x += atuCap(s.atu ?? o.atu) + trickBox(t.map(cd), s.from ?? o.from, { W, win: o.win || S.ok && s.trick && !s.hand, tap: s.k === 'tap' && !s.hand && !S.ok, atu: s.atu ?? o.atu, small: !!s.hand || H < 300, big: !s.hand && W > 500 && H > 360 });
    if (o.two) x += `<div class="cap">Dziadek</div>${handBox(two(o.two[0]), Math.min(W, 420), { min: 20 })}<div class="cap">Twoja ręka</div>${handBox(two(o.two[1]), Math.min(W, 420), { min: 20 })}`;
    const h = s.hand ? hand(s.hand) : o.hand ? hand(o.hand) : S.hand; if (h) x += handBox(h, W, { tap: s.k === 'tap' && !S.ok });
    return x;
  }
  const two = t => hand(t + '..');
  function playBox(W, H) {
    const P = S.P, t = turn(P), mine = !P.over && P.trick.length < 4 && side(t) === 0, big = W > 500 && H > 420, w = Math.min(W, big ? 540 : 420), cw = big ? 80 : H < 325 ? 42 : 56, ch = cw * 1.42;
    const legal = mine ? Rules.legalCards(P.h[t], P.trick) : [], mid = Math.max(ch * 1.45, 100), HH = ch * 2 + mid + 12, cx = w / 2, cy = ch + 6 + mid / 2, tw = cw * .95, th = tw * 1.42, at = [[0, -th * .2], [tw * .8, 0], [0, th * .2], [-tw * .8, 0]];
    const line = (s, y) => { const h = P.h[s], st = Math.min(cw + 6, (w - 90 - cw) / Math.max(1, h.length - 1)), x0 = cx - (cw + st * (h.length - 1)) / 2; return rows(h, 0, w, cw, 1, false).list.map((k, n) => cardEl(k.c, x0 + n * st, y, cw, { z: n + 1, tap: t === s && legal.includes(k.c), cls: t === s && mine && !legal.includes(k.c) ? 'err' : '' })).join(''); };
    let x = line(0, 0) + line(2, HH - ch) + P.trick.map((p, n) => cardEl(p.card, cx - tw / 2 + at[p.seat][0], cy - th / 2 + at[p.seat][1], tw, { z: 20 + n })).join('');
    x += `<span class="tag" style="left:32px;top:${cy - th * .62}px">${nm(3)}</span><span class="tag" style="left:${w - 32}px;top:${cy - th * .62}px">${nm(1)}</span>`;
    const cap = P.over ? `Lewy: ${P.won[0]} z ${S.s.goal}` : `${mine ? t === 0 ? 'Grasz z góry, ręką partnera' : 'Grasz z dołu, swoją ręką' : 'Chwila'}. Lewy: ${P.won[0]} z ${S.s.goal}`;
    return `<div class="cap">${S.s.tr === 4 ? 'Bez atu' : `Atu <span class="chip lt">${Art.ic(S.s.tr)}</span>`}. ${cap}</div><div class="lay" style="width:${w}px;height:${HH}px">${x}</div>`;
  }

  function draw(fresh) {
    if (!les) return; const s = S.s, last = i === les.steps.length - 1;
    if (fresh || !$('#tut')) { open('<div id="tut"></div>'); sheet.firstChild.classList.add('chat', 'tutor'); }
    const box = $('#tut'); box.classList.toggle('wide', innerHeight <= 480 && innerWidth > 600);
    let opts = '';
    const b = (attr, t, k, right) => `<button ${attr} class="${S.wrong.includes(k) ? 'wrong' : ''}${S.ok && right ? ' right' : ''}" ${S.ok || S.wrong.includes(k) ? 'disabled' : ''}>${t}</button>`;
    if (s.k === 'quiz') opts = `<div class="opts">${s.o.map((o, k) => b(`data-q="${k}"`, tx(o.t), k, o.ok)).join('')}</div>`;
    if (s.k === 'bid') opts = `<div class="opts bids">${s.opts.map(o => b(`data-b="${o}"`, o === 'pas' ? 'Pas' : o === '×' ? 'Kontra' : tx(o), o, o === s.ok)).join('')}</div>`;
    if (s.k === 'count') opts = `<div class="opts bids">${S.o.map(o => b(`data-n="${o}"`, o, o, o === S.p)).join('')}</div>`;
    box.innerHTML = `<div class="top"><button data-tu="list">Lekcje</button><b>${L.indexOf(les) + 1}. ${les.title}</b></div><div class="bar">${les.steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="coach ${S.fb ? S.bad ? 'bad' : 'ok' : ''}">${pic(0)}<p aria-live="polite">${tx(s.x)}${S.fb ? `<span class="fb">${tx(S.fb)}</span>` : ''}</p></div>
      <div class="stage"></div>${opts}
      <div class="btns">${i ? '<button class="btn" data-tu="prev">Wstecz</button>' : ''}${s.k === 'play' ? '<button class="btn" data-tu="reset">Od nowa</button>' : ''}${s.k === 'deal' ? '<button class="btn main" data-tu="deal">Siadam do stołu</button><button class="btn" data-tu="next">Pomiń</button>' : `<button class="btn main" data-tu="next" ${S.ok ? '' : 'disabled'}>${last ? 'Zakończ lekcję' : 'Dalej'}</button>`}</div>`;
    const st = $('.stage'), html = stage(st.clientWidth - 20, st.clientHeight - 20); if (html) st.innerHTML = html; else st.innerHTML = `<div class="lay" style="width:260px;height:150px">${[51, 37, 23, 9].map((c, k) => cardEl(c, 20 + k * 48, 20, 74, { z: k + 1 })).join('')}</div>`;
  }
  function answer(ok, key, fb) { S.bad = !ok; S.fb = fb; if (ok) { S.ok = true; S.pick = key; } else S.wrong.push(key); d.noise[ok ? 'bid' : 'pass'](); draw(); sheet.scrollTop = 0; }
  function explain(e) { const l = e.ranks.map((r, s) => ({ s, p: r.reduce((a, x) => a + Math.max(0, x - 8), 0) })).reverse(); return l.map(k => '♣♦♥♠'[k.s] + ' ' + k.p).join(', '); }

  sheet.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const t = b.dataset;
    if (t.les) { start(+t.les); return; }
    if (t.tu === 'menu') { les = null; sheet.classList.remove('open'); d.back(); return; }
    if (t.tu === 'list') { list(); return; }
    if (!les || !$('#tut')) return; const s = S.s;
    if (t.tu === 'next') next(); if (t.tu === 'prev') { i--; step(); }
    if (t.tu === 'reset') { reset(); draw(); }
    if (t.tu === 'deal') { sheet.classList.remove('open'); d.startDeal(s.id); return; }
    if (t.q) { const o = s.o[+t.q]; answer(!!o.ok, +t.q, o.f); }
    if (t.b) answer(t.b === s.ok, t.b, t.b === s.ok ? s.good : s.bad);
    if (t.n) answer(+t.n === S.p, +t.n, (+t.n === S.p ? 'Dobrze. ' : 'Policz jeszcze raz: as 4, król 3, dama 2, walet 1. ') + (+t.n === S.p ? 'Kolorami: ' + explain(Bidding.evaluate(S.hand)) + '.' : ''));
    if (t.t) {
      const c = +t.t;
      if (s.k === 'play') { const P = S.P; if (P.trick.length < 4 && side(turn(P)) === 0 && Rules.legalCards(P.h[turn(P)], P.trick).includes(c)) { put(c); auto(); draw(); } }
      else { const k = s.ok.find(x => cd(x) === c), g = s.good; answer(!!k, c, k ? typeof g === 'string' ? g : g[k] || g['*'] : s.bad); }
    }
  });
  addEventListener('resize', () => { if (les && sheet.classList.contains('open') && $('#tut')) draw(); });
  return { list, afterDeal() { const k = L.findIndex(l => l.id === (les && les.id)); if (k < 0) { list(); return; } i = Math.min(i + 1, les.steps.length - 1); step(); }, get state() { return { les, i, S }; }, start };
} };
