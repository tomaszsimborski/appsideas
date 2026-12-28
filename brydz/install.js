// Instalacja na ekranie telefonu: rozpoznaje przeglądarkę i pokazuje właściwe kroki.
const Install = { create({ open, set, save, refresh }) {
  const ua = navigator.userAgent, android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || /Mac/.test(ua) && navigator.maxTouchPoints > 1;
  const kind = /; wv\)|FBA[NV]|FB_IAB|Instagram|Messenger/i.test(ua) ? 'app' : /SamsungBrowser/i.test(ua) ? 'samsung' : android ? 'chrome' : ios ? 'ios' : 'inne';
  const standalone = () => ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
  let prompt = null, done = false;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; redraw(); });
  addEventListener('appinstalled', () => { done = true; prompt = null; redraw(); refresh(); });

  // ---------- Obrazki do kroków ----------
  const box = (h, x) => `<svg viewBox="0 0 220 ${h}" aria-hidden="true"><rect x="1" y="1" width="218" height="${h - 2}" rx="12" fill="#fff" stroke="#2a1c1755" stroke-width="2"/>${x}</svg>`;
  const tx = (x, y, t, o = '') => `<text x="${x}" y="${y}" ${o}>${t}</text>`;
  const ring = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="none" stroke="#c1242d" stroke-width="4"/>`;
  const lines = (x, y) => [0, 7, 14].map(d => `<path d="M${x} ${y + d}h20" stroke="#2a1c17" stroke-width="3" stroke-linecap="round"/>`).join('');
  const dots = (x, y) => [0, 8, 16].map(d => `<circle cx="${x}" cy="${y + d}" r="2.7" fill="#2a1c17"/>`).join('');
  const list = (a, on) => box(a.length * 34 + 14, a.map((t, i) => tx(18, 30 + i * 34, t, i === on ? 'font-weight="800"' : 'opacity=".45"')).join('') + ring(8, 9 + on * 34, 204, 32));
  const felt = h => `<path d="M2 ${h}V13A11 11 0 0 1 13 2h194a11 11 0 0 1 11 11v${h - 13}z" fill="#1f6b57"/>`;
  const bottom = box(86, felt(44) + '<path d="M24 58l-8 8 8 8M70 58l8 8-8 8" fill="none" stroke="#2a1c1788" stroke-width="3" stroke-linecap="round"/><path d="M108 74V64l9-7 9 7v10z" fill="none" stroke="#2a1c1788" stroke-width="3"/><path d="M152 57h13v18l-6.500-5-6.500 5z" fill="none" stroke="#2a1c1788" stroke-width="3"/>' + lines(187, 59) + ring(178, 49, 37, 34));
  const top = box(86, '<rect x="12" y="11" width="160" height="26" rx="13" fill="#e9dcc0"/>' + tx(26, 29, 'tomaszsimborski…', 'font-size="14"') + dots(200, 16) + ring(185, 6, 30, 36) + '<path d="M2 48h216v25a11 11 0 0 1-11 11H13A11 11 0 0 1 2 73z" fill="#1f6b57"/>');
  const share = box(70, '<path d="M101 28H94v28h32V28h-7M110 44V14M102 21l8-8 8 8" fill="none" stroke="#2a1c17" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' + ring(82, 5, 56, 58));
  const add = t => box(56, tx(62, 34, 'Anuluj', 'opacity=".45" text-anchor="middle"') + tx(160, 34, t, 'font-weight="800" text-anchor="middle"') + ring(112, 11, 96, 35));
  const icon = '<img src="icon-192.png" alt="" width="72" height="72">';

  const last = ['Zamknij przeglądarkę i otwórz grę ikoną „Brydż” na ekranie telefonu.', icon];
  const HOW = {
    samsung: [['Dotknij menu z trzema kreskami. Zwykle jest w prawym dolnym rogu. Jeśli go nie widać, przesuń stronę palcem w dół.', bottom], ['Wybierz „Dodaj stronę do”.', list(['Zapisane strony', 'Dodaj stronę do', 'Udostępnij'], 1)], ['Wybierz „Ekran startowy”.', list(['Zakładki', 'Ekran startowy'], 1)], ['Potwierdź. Przycisk nazywa się „Dodaj” albo „Zainstaluj”.', add('Dodaj')], last],
    chrome: [['Dotknij trzech kropek w prawym górnym rogu.', top], ['Wybierz „Zainstaluj aplikację”. Czasem nazywa się to „Dodaj do ekranu głównego”.', list(['Nowa karta', 'Zainstaluj aplikację', 'Ustawienia'], 1)], ['Potwierdź przyciskiem „Zainstaluj” lub „Dodaj”.', add('Zainstaluj')], last],
    ios: [['W Safari dotknij ikony udostępniania, czyli kwadratu ze strzałką w górę.', share], ['Przewiń listę i wybierz „Do ekranu początkowego”.', list(['Kopiuj', 'Do ekranu początk.', 'Drukuj'], 1)], ['Potwierdź przyciskiem „Dodaj” u góry.', add('Dodaj')], last],
    inne: [['Otwórz menu przeglądarki.', top], ['Wybierz „Zainstaluj” albo „Dodaj do ekranu głównego”.', list(['Nowa karta', 'Zainstaluj', 'Ustawienia'], 1)], last],
    app: [['Ta strona jest otwarta wewnątrz innej aplikacji. Dotknij trzech kropek w rogu ekranu.', top], ['Wybierz „Otwórz w przeglądarce”.', list(['Odśwież', 'Otwórz w przegl.', 'Kopiuj link'], 1)], ['W przeglądarce ta instrukcja pokaże dalsze kroki.', icon]],
  };
  const TABS = { samsung: 'Przeglądarka Samsung', chrome: 'Chrome' };
  let tab = kind;
  const shown = () => document.querySelector('#sheet.open #inst');
  function html() {
    if (done) return `<h2>Gotowe</h2><p>Gra jest zainstalowana. Zamknij przeglądarkę i otwórz ją ikoną „Brydż”.</p><p class="ico">${icon}</p><div class="btns"><button class="btn main" data-in="close">Zamknij</button></div>`;
    const tabs = android && kind !== 'app' ? `<div class="tabs">${Object.keys(TABS).map(k => `<button data-in="${k}" class="${k === tab ? 'sel' : ''}">${TABS[k]}</button>`).join('')}</div>` : '';
    return `<h2>Gra jako aplikacja</h2><p>Dodaj grę do ekranu telefonu. Znikną paski przeglądarki, więc karty będą miały więcej miejsca.</p>
      ${prompt ? '<div class="btns"><button class="btn main" data-in="go">Zainstaluj teraz</button></div><p class="muted">Jeśli przycisk nie zadziała, zrób to ręcznie:</p>' : ''}${tabs}
      <ol class="steps">${HOW[tab].map(([t, p], i) => `<li><i>${i + 1}</i><span>${t}</span><div>${p}</div></li>`).join('')}</ol>
      <div class="btns"><button class="btn" data-in="close">Na razie gram w przeglądarce</button></div><p class="muted">Tę instrukcję znajdziesz potem w menu.</p>`;
  }
  function redraw() { const e = shown(); if (e) e.innerHTML = html(); }
  function show() { set.instSeen = true; save(); open(`<div id="inst">${html()}</div>`); }
  document.querySelector('#sheet').addEventListener('click', async e => {
    const b = e.target.closest('[data-in]'); if (!b) return; const a = b.dataset.in;
    if (a === 'close') document.querySelector('#sheet').classList.remove('open');
    else if (a === 'go') { const p = prompt; prompt = null; if (p) { p.prompt(); try { await p.userChoice; } catch (_) { /* przeglądarka zamknęła okno */ } } redraw(); }
    else { tab = a; redraw(); }
  });
  return { show, needed: () => !standalone() && !done, auto: () => { if (android && !standalone() && !set.instSeen) show(); }, kind };
} };
