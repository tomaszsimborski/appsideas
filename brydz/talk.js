// Rozmowa po rozdaniu. Odpowiedzi powstają z tego, co bot naprawdę rozważał:
// z reguł licytacji i z notatki G.why zapisanej w chwili zagrania.
(function (root) {
  const node = typeof module !== 'undefined';
  const R = node ? require('./rules.js') : root.Rules, B = node ? require('./bidding.js') : root.Bidding, P = node ? require('./play.js') : root.Play;
  const { PASS, DBL, RDBL, suit, rank, side } = R, G4 = ['♣', '♦', '♥', '♠'], GEN = ['trefli', 'kar', 'kierów', 'pików'];
  const ONE = ['trefl', 'karo', 'kier', 'pik'], FEW = ['trefle', 'kara', 'kiery', 'piki'], cnt = (n, s) => n + ' ' + (n === 1 ? ONE : n > 1 && n < 5 ? FEW : GEN)[s];
  let label = r => 'A';
  const card = c => G4[suit(c)] + label(rank(c));
  const callT = c => c === PASS ? 'pas' : c === DBL ? 'kontra' : c === RDBL ? 'rekontra' : R.level(c) + B.SYM[R.strain(c)];
  const lew = n => n + ' ' + (n === 1 ? 'lewa' : n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? 'lewy' : 'lew');
  const dec = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
  const avgT = x => Number.isInteger(Math.round(x * 10) / 10) ? lew(Math.round(x)) : dec(x) + ' lewy';
  const low = t => /^[A-ZŁŚŻ][a-ząćęłńóśźż]/.test(t) && !/^Blackwood/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  const before = (g, i) => P.replay(g.hands, g.contract, g.plays.slice(0, i));

  // ---------- Licytacja ----------
  const callCtx = (g, i) => { const x = B.analyse(g.dealer, g.calls.slice(0, i)); return { x, e: B.evaluate(g.hands[x.me]) }; };
  const pts = (r, e) => r.fit !== undefined ? e.fit(r.fit) : e.hcp;
  const shape = e => [3, 2, 1, 0].map(s => e.len[s]).join('-');
  const found = (g, i, x, e) => { const rules = B.rulesFor(x), k = rules.findIndex(r => B.matches(r, e)); return { rules, k, r: rules[k] }; };

  function whyCall(g, i) {
    const { x, e } = callCtx(g, i), { r } = found(g, i, x, e), c = g.calls[i];
    let t = `Mam ${e.hcp} PC i skład ${shape(e)} (piki, kiery, kara, trefle). `;
    if (!r || r.call !== c) return t + 'Nic w systemie lepiej nie pasuje.';
    if (r.fit !== undefined && e.fit(r.fit) !== e.hcp) t += `Mamy wspólny kolor ${G4[r.fit]}, więc za krótkie kolory i długie atuty doliczam sobie punkty i wychodzi ${e.fit(r.fit)}. `;
    t += c === PASS ? `Pasuję. W tym miejscu pas znaczy: ${low(r.text)}.` : `${callT(c)[0].toUpperCase() + callT(c).slice(1)} w naszym systemie znaczy: ${low(r.text)}. To pasuje do mojej ręki.`;
    if (r.f === 2) t += ' Po tej odzywce partner nie może spasować przed dograną.';
    else if (r.f === 1) t += ' Partner nie może teraz spasować.';
    return t;
  }
  function altCall(g, i) {
    const { x, e } = callCtx(g, i), { rules } = found(g, i, x, e), c = g.calls[i], seen = new Set([c]), near = [];
    for (const r of rules) {
      if (seen.has(r.call)) continue;
      if (B.matches(r, e)) { if (r.call !== PASS && !r.weak) { seen.add(r.call); near.push({ d: .5, t: `${callT(r.call)}: też by uszło, ale ${callT(c)} lepiej opisuje moją rękę` }); } continue; }
      const p = pts(r, e), f = []; let d = 0;
      if (p < r.h[0]) { f.push(`trzeba od ${r.h[0]} punktów, a mam ${p}`); d += r.h[0] - p; }
      if (p > r.h[1]) { f.push(`to ręka do ${r.h[1]} punktów, a mam ${p}`); d += p - r.h[1]; }
      for (const s in r.l) {
        if (e.len[s] < r.l[s][0]) { f.push(`trzeba co najmniej ${cnt(r.l[s][0], s)}, a mam ${e.len[s]}`); d += 1.5 * (r.l[s][0] - e.len[s]); }
        if (e.len[s] > r.l[s][1]) { f.push(`to obiecuje najwyżej ${cnt(r.l[s][1], s)}, a mam ${e.len[s]}`); d += 1.5 * (e.len[s] - r.l[s][1]); }
      }
      if (r.bal && !e.bal) { f.push('skład nie jest zrównoważony'); d += 1; }
      if (f.length && d <= 6) near.push({ d, call: r.call, t: `${callT(r.call)}: ${f.join(', ')}` });
    }
    near.sort((a, b) => a.d - b.d);
    const out = [], used = new Set(); for (const n of near) { const k = n.t.split(':')[0]; if (used.has(k)) continue; used.add(k); out.push(n.t); if (out.length === 3) break; }
    return out.length ? 'Najbliżej były te odzywki:\n' + out.map(t => '• ' + t + '.').join('\n') : 'Nic innego nie było blisko. Ta odzywka jest tu jedyna rozsądna.';
  }

  function describe(f) {
    const t = [], [a, b] = f.h;
    if (a > 0 && b < 30) t.push(a === b ? `${a} PC` : `${a}–${b} PC`); else if (a > 0) t.push(`od ${a} PC`); else if (b < 30) t.push(`do ${b} PC`);
    for (const s of [3, 2, 1, 0]) { const [m, x] = f.l[s]; if (m >= 4) t.push(m === x ? cnt(m, s) : `co najmniej ${cnt(m, s)}`); else if (x <= 3) t.push(x === 0 ? `bez ${GEN[s]}` : `najwyżej ${cnt(x, s)}`); }
    return t.join(', ');
  }
  function know(g, i, isCall, names, me) {
    const x = B.analyse(g.dealer, isCall ? g.calls.slice(0, i) : g.calls), st = isCall ? null : before(g, i);
    const eyes = isCall ? x.me : actorSeat(g, st.turn), rows = [];
    for (const s of [0, 1, 2, 3]) {
      if (s === eyes || st && s === st.dummy && i > 0) continue;
      const d = describe(x.info[s]), v = st ? [3, 2, 1, 0].filter(k => st.voids[s][k]).map(k => GEN[k]) : [];
      const t = [d && 'z licytacji ' + d, v.length && 'z zagrań wiadomo, że nie ma już ' + v.join(' ani ')].filter(Boolean).join('; ');
      rows.push(`• ${s === me ? 'Ty' : names[s]}: ${t || 'jeszcze nic pewnego'}.`);
    }
    return `Widzę tylko ${st && i > 0 ? 'swoje karty i stół' : 'swoje karty'}. O pozostałych wiem tyle:\n` + rows.join('\n');
  }

  // ---------- Rozgrywka ----------
  const actorSeat = (g, seat) => seat === (g.contract.declarer ^ 2) ? g.contract.declarer : seat;
  const LEAD = {
    seq: 'To szczyt sekwensu: wybijam wysokie karty przeciwników, a sama lewa mało kosztuje.', fourth: 'To czwarta najlepsza z długiego koloru. Liczę, że wyrobią się w nim lewy.',
    dbl: 'Wychodzę wyższą z krótkiego koloru, żeby pokazać partnerowi, że mam ich mało.', single: 'To singel. Liczę, że partner odda mi przebitkę.', ak: 'Mam asa i króla, więc bezpiecznie biorę lewę i oglądam stół.',
    trump: 'Wychodzę w atu, bo każdy inny kolor coś przeciwnikom daje.', low: 'Wychodzę nisko spod figury, żeby partner wiedział, że coś tam mam.', small: 'To bezpieczny wist z koloru bez figur.', ace: 'Inne kolory wyglądają jeszcze gorzej, więc zaczynam od asa.',
  };
  function situation(g, i) {
    const st = before(g, i), c = g.plays[i], tr = g.contract.strain, h = st.hands[st.turn], legal = R.legalCards(h, st.trick), table = st.turn === st.dummy ? 'Ze stołu. ' : '';
    if (legal.length === 1) return table + (h.length === 1 ? 'To moja ostatnia karta.' : 'Nie mam wyboru, to jedyna karta, którą wolno tu zagrać.');
    if (!st.trick.length) return table + `Wychodzę w ${G4[suit(c)]}.`;
    const led = suit(st.trick[0].card), w = R.trickWinner(st.trick, tr), win = st.trick.find(p => p.seat === w).card, ours = side(w) === side(st.turn);
    const takes = k => R.trickWinner([...st.trick, { seat: st.turn, card: k }], tr) === st.turn, last = st.trick.length === 3, lowest = !legal.some(k => suit(k) === suit(c) && k < c);
    if (suit(c) !== led) {
      const no = `Nie mam już ${GEN[led]}, więc `;
      if (suit(c) === tr) return table + no + (takes(c) ? 'przebijam atutem.' : 'dokładam atut, choć lewy nie biorę.');
      return table + no + `zrzucam ${card(c)}. ` + (ours ? 'Lewa jest na razie nasza.' : 'Szukam karty, której najmniej mi szkoda.');
    }
    if (takes(c)) {
      const cheap = !legal.some(k => k < c && takes(k));
      if (last) return table + (cheap ? 'Biorę lewę najtaniej, jak się da.' : 'Biorę lewę wyższą kartą, bo niższa przyda się później.');
      return table + (ours ? `Lewa była nasza, ale kładę wyżej niż ${card(win)}, bo ktoś za mną może jeszcze przebić.` : `Kładę wyżej niż ${card(win)} i walczę o lewę.`);
    }
    if (ours) return table + (lowest ? 'Lewa jest na razie nasza, więc dokładam najniższą i oszczędzam figury.' : 'Lewa jest na razie nasza, więc nie muszę przebijać.');
    if (!legal.some(takes)) return table + `Karty ${card(win)} nie przebiję, więc ${lowest ? 'dokładam najniższą.' : 'pozbywam się tej.'}`;
    return table + `Mogę przebić ${card(win)}, ale wstrzymuję się i zostawiam wyższą kartę na później.`;
  }
  const chance = (w, k) => w.decl ? `kontrakt wygrywamy w ${k} z ${w.n}` : `kładziemy kontrakt w ${k} z ${w.n}`;
  // karty z tym samym wynikiem mówią to samo, więc podaję po jednej z grupy
  const groups = w => { const out = []; for (const o of w.opts) { const g = out.find(q => q.avg === o.avg && q.ok === o.ok && suit(q.c) === suit(o.c)); if (g) g.same.push(o.c); else out.push({ ...o, same: [o.c] }); } return out; };
  function whyCard(g, i) {
    const w = g.why && g.why[i], c = g.plays[i];
    let t = situation(g, i);
    if (!w) return t + ' Nie mam zapisanych myśli z tego zagrania, bo to rozdanie zaczęło się przed aktualizacją gry.';
    if (w.k === 'only') return t;
    if (w.k === 'claim') return 'Reszta lew była już pewna, więc dogrywamy bez zastanowienia.';
    if (w.k === 'lead') return t + ' ' + LEAD[w.why] + (w.pa ? ' Do tego to kolor partnera.' : '');
    if (w.k === 'simple') return t + ' Zabrakło mi czasu na liczenie, więc gram z przyzwyczajenia.';
    const me = w.opts.find(o => o.c === c), rest = groups(w).filter(o => !o.same.includes(c));
    t += w.n === 1 ? ' Nie liczę długo: wyobrażam sobie jeden możliwy układ kart. ' : ` Wyobrażam sobie układy kart zgodne z licytacją i z tym, co już spadło. Liczba sprawdzonych: ${w.n}. `;
    t += `Po tej karcie bierzemy ${w.n > 1 ? 'średnio ' : ''}${dec(me.avg)} z ${w.left} pozostałych lew` + (w.n > 1 ? `, a ${chance(w, me.ok)}.` : '.');
    if (rest.length && rest.every(o => Math.abs(o.avg - me.avg) < .06 && o.ok === me.ok)) t += ' Inne karty dają to samo, więc decyduje zwyczaj.';
    return t;
  }
  function altCard(g, i) {
    const w = g.why && g.why[i], c = g.plays[i];
    if (w && w.k === 'lead') return w.alt.length ? 'Rozważam też:\n' + w.alt.map(a => `• ${card(a.c)}. ${LEAD[a.why]}`).join('\n') + `\nWist ${card(c)} wydaje mi się z tego najlepszy.` : 'Inny wist nie wchodzi w grę.';
    if (!w || w.k !== 'calc') return !w ? 'Tego już nie pamiętam.' : w.k === 'only' ? 'Żadnych, tylko ta karta była dozwolona.' : 'Nie rozważam tu innych kart.';
    const me = w.opts.find(o => o.c === c), rest = groups(w).filter(o => !o.same.includes(c)).slice(0, 3);
    if (!rest.length) return 'Pozostałe dozwolone karty są warte dokładnie tyle samo.';
    return `Moja karta daje ${w.n > 1 ? 'średnio ' : ''}${avgT(me.avg)}. Dla porównania:\n` + rest.map(o => `• ${card(o.c)}: ${avgT(o.avg)}` + (w.n > 1 ? `, ${chance(w, o.ok)}` : '')).join('\n') + (w.n > 1 && w.opts.some(o => o.avg > me.avg + .05) ? '\nWolę częściej osiągnąć cel w tym kontrakcie niż wziąć średnio więcej lew.' : '');
  }
  function verdict(j) {
    if (!j) return 'Tego nie umiem teraz policzyć.';
    if (!j.loss) return 'Tak. Teraz, gdy widzę wszystkie karty, ta karta nic nie kosztuje.';
    return `Po czasie, w otwarte karty: nie. To kosztuje ${j.loss === 1 ? 'jedną lewę' : lew(j.loss)}. Lepiej zagrać ${j.best.slice(0, 3).map(card).join(' albo ')}. Przy stole nie widać wszystkich rąk, więc nie zawsze da się to odgadnąć.`;
  }
  function review(g, js, mine) {
    if (!js) return 'Tego nie umiem teraz policzyć.';
    const bad = js.filter(j => j.loss);
    if (!bad.length) return mine ? 'Żadne. Nawet w otwarte karty nie dało się zagrać lepiej. Gratulacje!' : 'Tym razem nic. Nawet w otwarte karty każda moja karta była dobra.';
    return 'Patrzę na wszystkie cztery ręce i widzę tyle:\n' + bad.slice(0, 5).map(j => `• Lewa ${(j.i >> 2) + 1}: ${card(g.plays[j.i])} kosztuje ${j.loss === 1 ? 'jedną lewę' : lew(j.loss)}, lepiej ${card(j.best[0])}.`).join('\n') + '\nPrzy stole tych kart nie widać, więc część z tego to zwykły pech.';
  }
  const api = { whyCall, altCall, know, whyCard, altCard, verdict, review, actorSeat, callT, card, setLabel: f => { label = f; } };
  if (node) module.exports = api;
  root.Talk = api;
})(typeof self !== 'undefined' ? self : globalThis);
