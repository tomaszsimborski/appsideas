// Nawigacja: cel wskazany na mapie, limit koloru trasy, lista kroków i przeliczanie w ruchu. Samo szukanie drogi jest w droga.js.
import * as A from './analiza.js';
import { siecDrog, droga, potrzebnyLimit } from './droga.js';
const BARWY = ['z', 'n', 'c', 'k'], DO = ['zielonych', 'niebieskich', 'czerwonych', 'czarnych'], PIES = '<svg viewBox="0 0 24 24"><circle cx="13" cy="4" r="2"/><path d="M12.500 8l-1.500 6 4 3 1 5M11 14l-3 7M12.500 8l-4 2-1 4M12.500 8l2.500 3 3 1"/></svg>';
export function nawigacja(c) { // c: uchwyty z app.js
  const { $, esc, lb, km, mn, dymek } = c; let D = null, N = null, wid = null, bufor = [], liczony = 0;
  let limit = 2; try { const l = localStorage.getItem('sztruks-limit'); if (l != null && +l >= 0 && +l <= 3) limit = +l; } catch {}
  const pts = () => c.pts() || bufor, wOsr = q => q[1] > 6.6 && q[1] < 6.9 && q[2] > 45.45 && q[2] < 45.637;
  const opcje = () => ({ limit, zamkTrasa: c.zamkTrasa, zamkLift: c.zamkLift });
  function start() { // skąd: wskazany punkt albo ostatnia pozycja, a na wyciągu jego górna stacja
    if (N.od) return { od: N.od }; const p = pts(), q = p.at(-1); if (!q || !wOsr(q)) return null;
    const t = A.teraz(c.S(), p), o = { od: [q[1], q[2]] }; if (t?.lift) { const s = p.at(-Math.min(p.length, 12)); o.lift = c.S().siec.lifts.indexOf(t.lift); o.post = t.post; o.dol = c.S().alt(q[1], q[2]) < c.S().alt(s[1], s[2]); } return o;
  }
  function licz() {
    D ??= siecDrog(c.S()); liczony = Date.now(); const s = start(); N.skad = s; N.w = s ? droga(D, s.od, N.cel, { ...opcje(), ...s }) : null; N.potrzeba = null; N.przezZamk = false;
    if (s && !N.w) { const p = potrzebnyLimit(D, s.od, N.cel, { ...opcje(), ...s }); if (p != null) N.potrzeba = p; else N.przezZamk = !!droga(D, s.od, N.cel, { ...s, limit: 3 }); }
    rysuj();
  }
  const F = (g, p) => ({ type: 'Feature', properties: p, geometry: g });
  function rysuj() {
    c.ustaw('droga', !N ? [] : [...(N.w?.kroki || []).map(k => F({ type: 'LineString', coordinates: k.c }, { t: k.typ })), F({ type: 'Point', coordinates: N.cel }, { t: 'cel' }), ...(N.od ? [F({ type: 'Point', coordinates: N.od }, { t: 'od' })] : [])]);
  }
  const pokazCala = () => { const l = N.w?.linia.flat(); if (l?.length) { c.wolna(); c.dopasuj(l); } };
  const ik = k => k.typ === 'l' ? `<span class="kr w">${c.WYC}</span>` : k.typ === 'p' ? c.krTrasa(c.S().siec.pistes[k.id]) : `<span class="kr pies">${PIES}</span>`;
  const co = k => k.typ === 'l' ? `${k.dol ? 'W dół' : 'Wjedź'}: ${c.S().siec.lifts[k.id].n || c.S().siec.lifts[k.id].k}` : k.typ === 'p' ? c.nazwa(c.S().siec.pistes[k.id]) : `Przejdź ${lb(Math.max(10, Math.round(k.m / 10) * 10))} m`;
  const ile = k => `${mn(k.t)}${k.typ === 'p' ? `, ${k.m < 950 ? lb(Math.round(k.m / 10) * 10) + ' m' : km(k.m) + ' km'}` : k.typ === 'l' ? ', z kolejką' : ''}`;
  const krok = (k, i) => `<button class="poz krok" data-k="${i}">${ik(k)}<span><b>${esc(co(k))}</b><small>${ile(k)}</small></span></button>`;
  function panel(el) {
    const w = N.w, lista = el.querySelector('.kroki')?.scrollTop || 0; let sr;
    if (!N.skad) sr = N.odmowa || N.czeka === false ? `<p class="uwaga">${N.odmowa ? 'Nie mam dostępu do Twojej pozycji.' : 'Jesteś poza ośrodkiem.'} Dotknij na mapie miejsca, z którego ruszasz.</p>` : '<p class="uwaga">Szukam Twojej pozycji. Możesz też dotknąć na mapie miejsca, z którego ruszasz.</p>';
    else if (w) sr = `<div class="lista kroki">${(N.wszystkie ? w.kroki : w.kroki.slice(0, 1)).map(krok).join('')}</div>`;
    else sr = N.potrzeba != null ? `<p class="uwaga">Bez tras ${DO[N.potrzeba]} nie da się tam dojechać.</p><div class="rzad"><button class="g start" id="ndopusc">Dopuść trasy do ${DO[N.potrzeba]}</button></div>` : `<p class="uwaga">${N.przezZamk ? 'Dzisiejsze zamknięcia odcinają to miejsce.' : 'Nie znalazłem drogi do tego miejsca. Wskaż punkt bliżej trasy albo wyciągu.'}</p>`;
    const nWyc = w?.kroki.filter(k => k.typ === 'l').length, zj = w?.kroki.reduce((s, k) => s + (k.typ === 'p' ? k.m : 0), 0);
    el.innerHTML = `<div class="nag"><h2>Do: ${esc(N.nazwa)}</h2><p>${w ? `<b>${mn(w.t)}</b>, na miejscu około ${A.godz(Date.now() + w.t * 1000)}. ${km(zj)} km tras${nWyc ? `, ${nWyc} ${c.odm(nWyc, 'wyciąg', 'wyciągi', 'wyciągów')}` : ''}` : N.wybieram ? 'Dotknij na mapie, skąd ruszasz' : N.skad ? 'Brak drogi przy tych ustawieniach' : 'Szukam drogi'}</p></div>
      <div class="limit" role="radiogroup" aria-label="Najtrudniejszy kolor trasy"><span>Najtrudniej</span>${BARWY.map((d, i) => `<button role="radio" data-l="${i}" aria-checked="${i === limit}" aria-label="Najtrudniejsza trasa: ${A.KOLORY[d]}" class="kr ${d} ${i > limit ? 'poza' : ''}">${i === limit ? '<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : ''}</button>`).join('')}</div>
      ${sr}<div class="rzad pol">${w && w.kroki.length > 1 ? `<button class="g" id="nkroki">${N.wszystkie ? 'Tylko następny krok' : `Wszystkie kroki (${w.kroki.length})`}</button>` : ''}${N.wybieram ? '' : `<button class="g" id="nskad">${N.od ? 'Od mojej pozycji' : 'Zmień start'}</button>`}</div><button class="x" id="nkoniec" aria-label="Zakończ nawigację">×</button>`;
    const kl = el.querySelector('.kroki'); if (kl) kl.scrollTop = lista;
    $('#nkoniec').onclick = koniec; $('#nkroki') && ($('#nkroki').onclick = () => { N.wszystkie = !N.wszystkie; c.panel(); });
    $('#nskad') && ($('#nskad').onclick = () => { if (N.od) { N.od = null; nasluch(); licz(); } else { N.wybieram = true; dymek('Dotknij na mapie, skąd ruszasz'); } c.panel(); });
    el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => ustawLimit(+b.dataset.l)); $('#ndopusc') && ($('#ndopusc').onclick = () => ustawLimit(N.potrzeba));
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = N.w?.kroki[+b.dataset.k]; if (k) { c.wolna(); c.dopasuj(k.c); } });
  }
  function ustawLimit(l) { limit = l; try { localStorage.setItem('sztruks-limit', l); } catch {} licz(); c.panel(); if (N.w) pokazCala(); }
  function nasluch() { // własny GPS, gdy dnia nikt nie nagrywa
    if (wid != null) { navigator.geolocation.clearWatch(wid); wid = null; } if (!N || N.od || c.pts() || document.hidden || !navigator.geolocation) { if (N && !navigator.geolocation) N.odmowa = true; return; }
    wid = navigator.geolocation.watchPosition(g => { const q = g.coords; if (!N || q.accuracy > 100) return; bufor.push([Date.now(), q.longitude, q.latitude, Math.round(q.accuracy), q.speed == null || q.speed < 0 ? null : q.speed]); if (bufor.length > 60) bufor.shift(); if (!c.pts()) { c.ustaw('ja', [F({ type: 'Point', coordinates: [q.longitude, q.latitude] }, {})]); ruch(); } }, e => { if (e.code === 1 && N) { N.odmowa = true; N.wybieram = true; c.panel(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
  }
  /** Wołane po każdej nowej pozycji. */
  function ruch() {
    if (!N || N.od) return; const q = pts().at(-1); if (!q) return; const S = c.S();
    if (!wOsr(q)) { if (N.czeka !== false) { N.czeka = false; N.wybieram = true; c.panel(); } return; }
    if (Math.hypot(S.X(q[1]) - S.X(N.cel[0]), S.Y(q[2]) - S.Y(N.cel[1])) < 45) { dymek('Jesteś na miejscu', N.nazwa); return koniec(); }
    if (N.skad && Date.now() - liczony < 4000) return; const pierwszy = !N.skad; N.czeka = true; N.wybieram = false; licz(); c.odswiez(); if (pierwszy) pokazCala();
  }
  function prowadz(cel, nazwa) { const od = N?.od || null; N = { cel, nazwa, od, w: null, skad: null }; bufor = c.pts() ? [] : bufor.filter(q => Date.now() - q[0] < 20000); licz(); nasluch(); if (!N.skad) N.wybieram = N.odmowa || false; c.pokaz(); pokazCala(); c.ekran(); }
  function koniec() { N = null; nasluch(); rysuj(); if (!c.pts() && !c.nadaje()) c.ustaw('ja', []); bufor = []; c.panel(); }
  /** Dotknięcie mapy: gdy wybierany jest start, zużywa je nawigacja. */
  function klik(q) { if (!N || (!N.wybieram && N.skad)) return false; N.od = q; N.wybieram = false; nasluch(); licz(); c.panel(); pokazCala(); return true; }
  document.addEventListener('visibilitychange', () => { if (N) { nasluch(); if (!document.hidden) c.ekran(); } });
  return { prowadz, koniec, panel, ruch, klik, nasluch, aktywna: () => !!N, stan: () => N };
}
