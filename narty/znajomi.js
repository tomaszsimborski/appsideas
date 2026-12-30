// Ekipa: konta bez hasła, link z zaproszeniem i pozycje znajomych. Baza: Supabase, tylko funkcje ekipa_* (baza/001_ekipa.sql).
import { Marker } from './vendor/maplibre-gl.mjs';
import * as A from './analiza.js';
import { awatar, dekoduj, koduj, losowy, OPCJE, BARWY } from './awatary.js';
const API = 'https://zucojauffxaqhjolxhee.supabase.co/rest/v1/rpc/', KLUCZ_API = 'sb_publishable_5YLnnddET0HO9eTRt2Od7g_vMcJdCE1'; // klucz publiczny, z założenia jawny
import { kadrownik } from './zdjecie.js';
import { IOS, IKONA, pokazInstalacje } from './instalacja.js';
const BLEDY = { zle_imie: 'Wpisz imię, do 20 znaków', brak_zdjecia: 'Najpierw wybierz zdjęcie albo przełącz na awatar', zla_nazwa: 'Wpisz nazwę ekipy, do 30 znaków', zly_awatar: 'Wybierz awatar', zle_zdjecie: 'Tego zdjęcia nie da się użyć, wybierz inne', zly_link: 'To zaproszenie już nie działa. Poproś o nowy link', pelna_ekipa: 'Ekipa jest pełna, ma już 30 osób', za_duzo_ekip: 'Dziś nie można już zakładać ekip, spróbuj jutro', tylko_zalozyciel: 'Może to zrobić tylko założyciel ekipy', brak_konta: 'Nie ma Cię już w tej ekipie', siec: 'Brak połączenia, spróbuj za chwilę' };
async function rpc(f, a) {
  let r; try { r = await fetch(API + 'ekipa_' + f, { method: 'POST', headers: { apikey: KLUCZ_API, 'Content-Type': 'application/json' }, body: JSON.stringify(a), signal: AbortSignal.timeout(12000) }); } catch { throw Error('siec'); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  if (!r.ok) throw Error(BLEDY[j?.message] ? j.message : 'siec'); return j;
}

export function ekipa(c) { // c: uchwyty z app.js
  const { $, esc, dymek } = c;
  let E = null, stan = null, wziety = 0, blad = false, zapr = null, wybor = Math.floor(Math.random() * 20), nadaje = false, wid = null, fix = null, bufor = [], wyslany = 0, wyslFix = null, pytany = 0, zajety = false, wys = false;
  const znaczniki = new Map(), dzis = () => A.dzien(Date.now());
  const kom = e => dymek(BLEDY[e.message] || BLEDY.siec);
  const wiek = o => o.kiedy ? Math.max(0, (Date.parse(stan.teraz) - Date.parse(o.kiedy) + Date.now() - wziety) / 1000) : null;
  const temu = s => s < 60 ? 'przed chwilą' : s < 3600 ? `${Math.round(s / 60)} min temu` : `${Math.floor(s / 3600)} h temu`;
  const naMapie = o => o.lon > 6.6 && o.lon < 6.9 && o.lat > 45.45 && o.lat < 45.637;
  const opis = o => o.kiedy == null ? 'nie nadaje' : `${naMapie(o) ? o.opis || 'na stoku' : 'poza ośrodkiem'}, ${temu(wiek(o))}`;
  // zdjęcia: stan ekipy niesie tylko skrót, a sam obrazek pobieramy raz i trzymamy w telefonie
  let fotki = {}, ciagnie = false; const FOT = /^[A-Za-z0-9+/]+=*$/, src = d => `data:image/jpeg;base64,${d}`, maFote = o => !!o.zdj && fotki[o.id]?.w === o.zdj;
  const buzia = o => maFote(o) ? `<img class="aw" src="${src(fotki[o.id].d)}" alt="" draggable="false">` : awatar(o.awatar);
  async function dociagnij() {
    if (ciagnie || !E || !stan) return; ciagnie = true; const k = E.klucz; let nowe = false;
    try { for (const o of stan.osoby) if (o.zdj && !maFote(o)) { const d = await rpc('fotka', { p_klucz: k, p_osoba: o.id }); if (E?.klucz !== k) return; if (d && FOT.test(d)) { fotki[o.id] = { w: o.zdj, d }; nowe = true; } } } catch {} finally { ciagnie = false; }
    for (const id of Object.keys(fotki)) if (!stan?.osoby.some(o => o.id === id && o.zdj)) { delete fotki[id]; nowe = true; }
    if (nowe && E?.klucz === k) { await c.zapisz('fotki', fotki); rysuj(); if (c.wid() === 'znajomi') lista(); if (c.zazn()?.t === 'osoba') c.panel(); }
  }
  const os = id => stan?.osoby.find(o => o.id === id);

  // ---- pobieranie i wysyłanie ----
  async function pobierz() {
    if (!E || zajety) return; zajety = true; pytany = Date.now(); const k = E.klucz;
    try { const s = await rpc('stan', { p_klucz: k }); if (E?.klucz !== k) return; stan = s; wziety = Date.now(); blad = false; await c.zapisz('ekipa', { ...E, stan, wziety }); }
    catch (e) { if (E?.klucz !== k) return; if (e.message === 'brak_konta') { await koniec(); dymek(BLEDY.brak_konta); c.odswiez(); return; } blad = true; }
    finally { zajety = false; }
    rysuj(); if (c.wid() === 'znajomi') lista(); if (c.zazn()?.t === 'osoba') c.panel(); dociagnij();
  }
  async function wyslij() {
    if (!E || !nadaje || !fix || wys) return; wys = true; const f = fix; wyslany = Date.now();
    const pts = c.rec()?.pts.length ? c.rec().pts : bufor, w = naMapie({ lon: f[1], lat: f[2] }) && A.teraz(c.S(), pts);
    const o = !w ? null : w.lift ? `na wyciągu ${w.lift.n}` : w.trasa?.n ? (w.v < 1 ? `postój, ${w.trasa.n}` : `jedzie ${w.trasa.n}`) : w.v < 1 ? 'postój' : 'w ruchu';
    try { await rpc('nadaj', { p_klucz: E.klucz, p_lon: f[1], p_lat: f[2], p_v: w ? +w.v.toFixed(1) : null, p_opis: o }); wyslFix = f; if (!nadaje) await rpc('cisza', { p_klucz: E.klucz }); } catch {} finally { wys = false; }
  }
  setInterval(() => {
    if (!E || document.hidden) return; const t = Date.now();
    if (nadaje && fix && t - wyslany > 15000 && t - fix[0] < 600000 && (fix !== wyslFix || t - wyslany > 45000)) wyslij();
    if (t - pytany > 12000 && $('#kieszen').hidden && ['mapa', 'znajomi'].includes(c.wid())) pobierz();
  }, 3000);
  function gps(n) { fix = n; if (!c.rec()) { bufor.push(n); if (bufor.length > 60) bufor.shift(); if (nadaje) c.ustaw('ja', [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [n[1], n[2]] } }]); } if (nadaje && !wyslany) wyslij(); }
  function sluch() { // własny GPS, gdy dzień nie jest nagrywany
    if (wid != null) { navigator.geolocation.clearWatch(wid); wid = null; }
    if (!nadaje || c.rec() || document.hidden) return;
    wid = navigator.geolocation.watchPosition(g => { const q = g.coords; if (q.accuracy <= 100) gps([Date.now(), +q.longitude.toFixed(6), +q.latitude.toFixed(6), Math.round(q.accuracy), q.speed == null || q.speed < 0 ? null : +q.speed.toFixed(1)]); }, e => { if (e.code === 1) { dymek('Brak zgody na lokalizację', 'Włącz ją w ustawieniach telefonu dla tej strony'); ustawNadawanie(false); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
  }
  async function ustawNadawanie(tak) {
    if (tak && !navigator.geolocation) return dymek('Ta przeglądarka nie ma GPS');
    nadaje = tak; wyslany = 0; if (c.wid() === 'znajomi') lista(); await (tak ? c.zapisz('nadaje', dzis()) : c.usun('nadaje'));
    if (tak) { sluch(); c.ekran(); if (c.rec()?.pts.length) gps(c.rec().pts.at(-1)); }
    else { sluch(); fix = null; bufor = []; if (!c.rec()) c.ustaw('ja', []); if (E) try { await rpc('cisza', { p_klucz: E.klucz }); } catch { dymek('Brak połączenia', 'Ostatnia pozycja zniknie sama w ciągu 12 godzin'); } }
    if (c.wid() === 'znajomi') lista(); pobierz();
  }
  document.addEventListener('visibilitychange', () => { sluch(); if (!document.hidden && E) { if (nadaje) c.ekran(); pobierz(); } });

  // ---- mapa ----
  function rysuj() {
    const zywi = new Set();
    for (const o of stan?.osoby || []) {
      if (o.ja || o.kiedy == null || !naMapie(o)) continue; zywi.add(o.id); let m = znaczniki.get(o.id);
      if (!m) { const el = document.createElement('button'); el.className = 'zn'; el.addEventListener('click', e => { e.stopPropagation(); pokaz(o.id); }); m = new Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '1' }).setLngLat([o.lon, o.lat]).addTo(c.map()); znaczniki.set(o.id, m); }
      const el = m.getElement(), w = `${o.awatar}|${o.imie}|${maFote(o) ? o.zdj : ''}`; if (el.dataset.w !== w) { el.dataset.w = w; el.innerHTML = `${buzia(o)}<b>${esc(o.imie)}</b>`; el.setAttribute('aria-label', `Znajomy: ${o.imie}`); }
      el.classList.toggle('dawno', wiek(o) > 600); m.setLngLat([o.lon, o.lat]);
    }
    for (const [id, m] of znaczniki) if (!zywi.has(id)) { m.remove(); znaczniki.delete(id); }
  }
  function pokaz(id) { const o = os(id); if (!o || o.kiedy == null) return; if (!naMapie(o)) return dymek(`${o.imie} jest poza ośrodkiem`, 'Mapa obejmuje La Plagne i Les Arcs'); c.pokazOsobe(id, [o.lon, o.lat]); }
  function karta(id) { const o = os(id); return o ? `<div class="teraz">${buzia(o)}<div><h2>${esc(o.imie)}</h2><p>${esc(opis(o))}</p></div></div><div class="licz"><div><b>${o.v != null && wiek(o) < 120 ? Math.round(o.v * 3.6) : '–'}<small> km/h</small></b>prędkość</div><div><b>${o.lon != null && naMapie(o) ? Math.round(c.S().alt(o.lon, o.lat)) : '–'}<small> m</small></b>wysokość</div></div>` : ''; }

  // ---- zakładka ----
  // kreator awatara: sześć wyborów, podgląd na górze, a zestawy i twarze od razu na wybranej postaci
  const NAZWY = { plec: 'Płeć', sprzet: 'Na czym jeździsz', zestaw: 'Czapka i gogle', twarz: 'Twarz', wlosy: 'Włosy', kolor: 'Kolor włosów', broda: 'Broda' };
  const wybierak = nr => { const a = dekoduj(nr ?? losowy()), radio = (p, i, w, k = '') => `<label class="${k}"><input type="radio" name="aw-${p}" value="${i}" ${a[p] === i ? 'checked' : ''} aria-label="${esc(OPCJE[p][i])}">${w}</label>`;
    const co = { zestaw: i => radio('zestaw', i, '<i data-p="zestaw"></i>'), twarz: i => radio('twarz', i, '<i data-p="twarz"></i>'), kolor: i => radio('kolor', i, `<i class="barwa" style="background:${BARWY[i]}"></i>`), broda: i => i ? radio('broda', i, `<i class="barwa" style="background:${BARWY[i - 1]}"></i>`) : radio('broda', 0, '<span>Brak</span>', 'tekst') };
    return `<div class="kreator"><div class="podg" id="podg"></div>${Object.keys(OPCJE).map(p => `<fieldset class="wyb w-${p}" data-f="${p}"><legend>${NAZWY[p]}</legend>${OPCJE[p].map((t, i) => co[p] ? co[p](i) : radio(p, i, `<span>${t}</span>`, 'tekst')).join('')}</fieldset>`).join('')}</div>`; };
  const zKreatora = el => Object.fromEntries(Object.keys(OPCJE).map(p => [p, +(el.querySelector(`[name=aw-${p}]:checked`)?.value ?? 0)]));
  function kreator(el) { const k = el.querySelector('.kreator'), odsw = () => { const a = zKreatora(el); $('#podg').innerHTML = awatar(koduj(a)); k.querySelector('[data-f=broda]').hidden = !!a.plec; k.querySelectorAll('i[data-p]').forEach(i => { i.innerHTML = awatar(koduj({ ...a, [i.dataset.p]: +i.previousElementSibling.value })); }); }; k.onchange = odsw; odsw(); }
  // profil to awatar albo zdjęcie; awatar zapisujemy zawsze, bo widać go, zanim zdjęcie się pobierze
  let foto = false, kadr = null, byloF = null;
  const twarze = o => { foto = !!o?.zdj; byloF = o?.zdj ? o : null; return `<div class="taby" role="tablist"><button type="button" role="tab" data-tw="0">Awatar</button><button type="button" role="tab" data-tw="1">Zdjęcie</button></div>
    <div class="foto" id="foto"><div class="kolo" id="kolo">${byloF && maFote(o) ? buzia(o) : '<span>Wybierz zdjęcie z telefonu</span>'}<canvas id="kadr" width="400" height="400" hidden aria-label="Kadr zdjęcia, przesuń palcem"></canvas></div>
      <label class="przyb" id="przyb" hidden>Przybliżenie<input type="range" id="zoom" min="1" max="4" step=".01" value="1"></label><button type="button" class="g" id="wybf">${byloF ? 'Wybierz inne zdjęcie' : 'Wybierz zdjęcie'}</button><input type="file" id="plikf" accept="image/*" hidden><p class="uwaga">Zdjęcie zobaczy tylko Twoja ekipa.</p></div>${wybierak(o?.awatar ?? wybor)}`; };
  function profil(el) {
    kreator(el); const odsw = () => { el.querySelectorAll('[data-tw]').forEach(b => b.setAttribute('aria-selected', !!+b.dataset.tw === foto)); $('#foto').hidden = !foto; el.querySelector('.kreator').hidden = foto; };
    kadr = kadrownik({ plotno: $('#kadr'), suwak: $('#zoom'), zmiana: () => { $('#kadr').hidden = $('#przyb').hidden = false; $('#kolo').querySelectorAll('span,img').forEach(x => x.remove()); $('#wybf').textContent = 'Wybierz inne zdjęcie'; } });
    el.querySelectorAll('[data-tw]').forEach(b => b.onclick = () => { foto = !!+b.dataset.tw; odsw(); }); $('#wybf').onclick = () => $('#plikf').click();
    $('#plikf').onchange = async e => { const p = e.target.files[0]; e.target.value = ''; if (p) try { await kadr.wczytaj(p); } catch { kom(Error('zle_zdjecie')); } }; odsw();
  }
  const gotoweF = () => { if (foto && !kadr.jest() && !byloF) throw Error('brak_zdjecia'); return foto ? kadr.jest() ? kadr.wynik() : undefined : byloF ? null : undefined; }; // undefined = bez zmian, null = usuń
  const wyslijF = async (klucz, d) => { if (d !== undefined) await rpc('zdjecie', { p_klucz: klucz, p_dane: d }); };
  const zeZdjeciem = async (d, klucz) => { let zle = false; try { await wyslijF(klucz, d); } catch { zle = true; } await wejdz(klucz); if (zle) dymek('Zdjęcie się nie wysłało', 'Spróbuj jeszcze raz przyciskiem „Zmień profil”'); };
  const pole = (id, n, v, max, x = '') => `<label class="pole" for="${id}">${n}<input id="${id}" value="${esc(v)}" maxlength="${max}" autocomplete="off" ${x}></label>`;
  const jaki = el => koduj(zKreatora(el));
  const praca = async (b, f) => { if (b.disabled) return; b.disabled = true; try { await f(); } catch (e) { kom(e); } b.disabled = false; };
  const pewne = (b, f) => { if (b.dataset.p) return f(); const t = b.textContent; b.dataset.p = 1; b.textContent = 'Na pewno?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.p; b.textContent = t; } }, 3000); };
  async function wejdz(klucz) { const st = E, sId = stan?.osoby.find(o => o.ja)?.id; if (nadaje) await ustawNadawanie(false); if (st && sId) rpc('usun', { p_klucz: st.klucz, p_osoba: sId }).catch(() => {}); E = { klucz }; stan = null; zapr = null; await c.zapisz('ekipa', E); if (!IOS || IKONA) history.replaceState(null, '', location.pathname); await pobierz(); c.widok('znajomi'); }
  async function koniec() { E = null; stan = null; nadaje = false; sluch(); fotki = {}; await c.usun('ekipa'); await c.usun('fotki'); await c.usun('nadaje'); rysuj(); if (!c.rec()) c.ustaw('ja', []); }
  function kod(s) { const m = String(s).trim().match(/(?:[?&]g=|^)([0-9a-f]{12})\b/i); return m && m[1].toLowerCase(); }
  async function zaproszenie(k) { const n = await rpc('podglad', { p_kod: k }); if (!n) throw Error('zly_link'); zapr = { kod: k, nazwa: n }; }

  function widok(el) {
    if (c.PODGLAD) { el.innerHTML = '<h1>Znajomi</h1><p class="pod">Ekipa działa tylko w apce na stronie, bo ten podgląd nie ma dostępu do internetu ani GPS.</p>'; return; }
    if (zapr) {
      el.innerHTML = `<h1>${esc(zapr.nazwa)}</h1><p class="pod">Zaproszenie do ekipy. ${E ? 'Dołączenie oznacza wyjście z obecnej ekipy.' : 'Wpisz imię, wybierz awatar lub zdjęcie i gotowe.'}</p>${IOS && !IKONA ? '<p class="uwaga">Najpierw zainstaluj apkę i dołącz dopiero z jej ikony. Safari i ikona mają osobną pamięć, więc inaczej trzeba będzie dołączać drugi raz.</p><div class="rzad"><button class="g" id="jakinst2">Pokaż, jak zainstalować</button></div>' : ''}
        ${pole('fimie', 'Imię', '', 20)}${twarze()}<div class="rzad"><button class="g start" id="dolacz">Dołącz</button><button class="g" id="nie">Nie teraz</button></div>`;
      $('#jakinst2') && ($('#jakinst2').onclick = pokazInstalacje); profil(el); $('#dolacz').onclick = e => praca(e.target, async () => zeZdjeciem(gotoweF(), await rpc('dolacz', { p_kod: zapr.kod, p_imie: $('#fimie').value, p_awatar: jaki(el) })));
      $('#nie').onclick = () => { zapr = null; history.replaceState(null, '', location.pathname); c.widok(E ? 'znajomi' : 'mapa'); }; return;
    }
    if (!E) {
      el.innerHTML = `<h1>Znajomi</h1><p class="pod">Załóż ekipę, wyślij znajomym link i zobaczcie się na mapie.</p>${pole('fnazwa', 'Nazwa ekipy', '', 30, 'placeholder="np. Paradiski 2027"')}${pole('fimie', 'Twoje imię', '', 20)}${twarze()}<div class="rzad"><button class="g start" id="zaloz">Załóż ekipę</button></div>
        <h2>Mam zaproszenie</h2>${pole('flink', 'Wklej link od znajomego', '', 200)}<div class="rzad"><button class="g" id="zlinku">Dalej</button></div>`;
      profil(el); $('#zaloz').onclick = e => praca(e.target, async () => zeZdjeciem(gotoweF(), await rpc('zaloz', { p_nazwa: $('#fnazwa').value, p_imie: $('#fimie').value, p_awatar: jaki(el) })));
      $('#zlinku').onclick = e => praca(e.target, async () => { const k = kod($('#flink').value); if (!k) throw Error('zly_link'); await zaproszenie(k); c.widok('znajomi'); }); return;
    }
    el.innerHTML = `<h1 id="ename">${esc(stan?.nazwa || 'Znajomi')}</h1><p class="pod" id="est"></p>
      <button class="nadaj" id="nadaj" role="switch"><span><b>Pokazuj mnie ekipie</b><small>Widzi Cię tylko ekipa i tylko, gdy apka jest na ekranie, także w trybie „Do kieszeni”.</small></span><i></i></button>
      <div class="lista" id="osoby"></div><div class="rzad"><button class="g start" id="zapros">Wyślij zaproszenie</button><button class="g" id="profil2">Zmień profil</button></div>
      <div class="rzad"><button class="g maly" id="nowylink" hidden>Unieważnij stary link</button><button class="g maly" id="wyjdz">Opuść ekipę</button></div>`;
    $('#nadaj').onclick = () => ustawNadawanie(!nadaje);
    $('#zapros').onclick = async () => {
      if (!stan) return kom(Error('siec')); const url = `${location.origin}${location.pathname}?g=${stan.kod}`, text = `Dołącz do ekipy „${stan.nazwa}” w Sztruksie, zobaczymy się na mapie`;
      if (navigator.share) { try { await navigator.share({ title: 'Sztruks', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); dymek('Link skopiowany', 'Wklej go w wiadomości do znajomych'); } catch { dymek('Link do ekipy', url); }
    };
    $('#profil2').onclick = () => { const o = stan?.osoby.find(x => x.ja); if (!o) return; el.innerHTML = `<h1>Twój profil</h1>${pole('fimie', 'Imię', o.imie, 20)}${twarze(o)}<div class="rzad"><button class="g start" id="zapiszp">Zapisz</button><button class="g" id="anuluj">Anuluj</button></div>`; profil(el); $('#anuluj').onclick = () => c.widok('znajomi'); $('#zapiszp').onclick = e => praca(e.target, async () => { const d = gotoweF(); await wyslijF(E.klucz, d); await rpc('profil', { p_klucz: E.klucz, p_imie: $('#fimie').value, p_awatar: jaki(el) }); await pobierz(); c.widok('znajomi'); }); };
    $('#nowylink').onclick = e => pewne(e.target, () => praca(e.target, async () => { await rpc('nowy_link', { p_klucz: E.klucz }); await pobierz(); dymek('Stary link już nie działa', 'Nowy wyślesz przyciskiem „Wyślij zaproszenie”'); c.widok('znajomi'); }));
    $('#wyjdz').onclick = e => pewne(e.target, () => praca(e.target, async () => { const id = stan?.osoby.find(o => o.ja)?.id; if (!id) throw Error('siec'); await rpc('usun', { p_klucz: E.klucz, p_osoba: id }); await koniec(); c.widok('znajomi'); }));
    lista(); pobierz();
  }
  function lista() { // odświeża się co kilkanaście sekund, więc rusza tylko listę
    const l = $('#osoby'); if (!l) return; const pyt = l.querySelector('[data-p]'); $('#nadaj').setAttribute('aria-checked', nadaje); if (pyt) return;
    $('#est').textContent = blad ? `Brak połączenia${wziety ? `, stan z ${A.godz(wziety)}` : ''}` : stan ? `${stan.osoby.length} ${c.odm(stan.osoby.length, 'osoba', 'osoby', 'osób')}` : 'Wczytuję…';
    if (!stan) return; $('#ename').textContent = stan.nazwa; $('#nowylink').hidden = !stan.admin;
    l.innerHTML = [...stan.osoby].sort((a, b) => b.ja - a.ja || (b.kiedy || '').localeCompare(a.kiedy || '')).map(o => `<div class="poz os">${buzia(o)}<span><b>${esc(o.imie)}${o.ja ? ' (Ty)' : ''}</b><small>${esc(opis(o))}</small></span>${!o.ja && o.kiedy ? `<button class="g maly" data-gdzie="${esc(o.id)}">Na mapie</button>` : ''}${!o.ja && stan.admin ? `<button class="usos" data-usun="${esc(o.id)}" aria-label="Usuń z ekipy: ${esc(o.imie)}">Usuń</button>` : ''}</div>`).join('') + (stan.osoby.length < 2 ? '<p class="uwaga">Na razie jesteś tu bez towarzystwa. Wyślij znajomym zaproszenie.</p>' : '');
    l.querySelectorAll('[data-gdzie]').forEach(b => b.onclick = () => pokaz(b.dataset.gdzie));
    l.querySelectorAll('[data-usun]').forEach(b => b.onclick = () => pewne(b, () => praca(b, async () => { await rpc('usun', { p_klucz: E.klucz, p_osoba: b.dataset.usun }); delete b.dataset.p; await pobierz(); })));
  }
  async function start() {
    if (c.PODGLAD) return; const m = c.mem.get('ekipa'); if (m?.klucz) { E = { klucz: m.klucz }; stan = m.stan || null; fotki = c.mem.get('fotki') || {}; wziety = m.wziety || 0; rysuj(); pobierz(); }
    if (E && c.mem.get('nadaje') === dzis()) { nadaje = true; sluch(); c.ekran(); }
    const k = kod(location.search); if (k && k !== stan?.kod) try { await zaproszenie(k); c.widok('znajomi'); } catch (e) { if (!E) kom(e); }
  }
  return { gdzie: id => { const o = os(id); return o?.lon != null ? [o.lon, o.lat] : null; }, imie: id => os(id)?.imie || 'znajomy', start, widok, karta, gps, sluch, nadaje: () => nadaje };
}
