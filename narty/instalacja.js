// Instrukcja „jak zainstalować” dobrana do urządzenia i przeglądarki. Stan w localStorage „sztruks-inst”: nie = schowana, jest = zainstalowana.
const K = 'sztruks-inst', UA = navigator.userAgent, stan = v => { try { if (v) localStorage.setItem(K, v); return localStorage.getItem(K); } catch { return null; } };
export const IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.maxTouchPoints > 1 && /Mac/.test(UA)), IKONA = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
const IPAD = IOS && !/iPhone|iPod/.test(UA), AND = /Android/.test(UA), WAPCE = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|Snapchat|; wv\)/.test(UA) || (IOS && !/Safari\//.test(UA));
const i = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ZNAK = i('<path d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 7v8M8.500 12l3.500 3.500 3.500-3.500"/>');
const UDO = i('<path d="M8 9H5v12h14V9h-3M12 15V3M8 6.500L12 3l4 3.500"/>'), PLUS = i('<path d="M4 4h16v16H4zM12 8v8M8 12h8"/>'), KROP = i('<path d="M12 5v.1M12 12v.1M12 19v.1" stroke-width="3.500"/>'), KROPW = i('<path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="3.500"/>'), KRESKI = i('<path d="M4 6h16M4 12h16M4 18h16"/>'), OK = i('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), KOMP = i('<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>');
const EKRAN = [PLUS, 'Wybierz <b>„Do ekranu początkowego”</b>. Jeśli tego nie widać, przewiń listę niżej.'], DODAJ = [OK, 'Stuknij <b>„Dodaj”</b>. Jeśli jest przełącznik otwierania jako aplikacja, zostaw go włączonego.'];
function kroki() {
  if (WAPCE) return { gdzie: 'Strona otworzyła się wewnątrz innej aplikacji', k: [[KROPW, 'Otwórz menu tej aplikacji, zwykle trzy kropki w rogu.'], [KOMP, `Wybierz otwarcie w ${IOS ? '<b>Safari</b>' : '<b>Chrome</b>'} albo w przeglądarce. Tam pokażę dalsze kroki.`]] };
  if (IOS && /CriOS|EdgiOS|FxiOS|OPT\//.test(UA)) return { gdzie: IPAD ? 'iPad' : 'iPhone', k: [[UDO, `Stuknij <b>„Udostępnij”</b>${/CriOS/.test(UA) ? ' obok adresu strony' : ' w menu przeglądarki'}.`], EKRAN, DODAJ] };
  if (IPAD) return { gdzie: 'iPad, Safari', k: [[UDO, 'Stuknij <b>„Udostępnij”</b> na górnym pasku Safari.'], EKRAN, DODAJ] };
  if (IOS) return { gdzie: 'iPhone, Safari', k: +(UA.match(/Version\/(\d+)/)?.[1]) >= 26 ? [[KROPW, 'Stuknij <b>trzy kropki</b> obok adresu strony. Jeśli od razu widać „Udostępnij”, użyj tego.'], [UDO, 'Wybierz <b>„Udostępnij”</b>.'], EKRAN, DODAJ] : [[UDO, 'Stuknij <b>„Udostępnij”</b> na dolnym pasku Safari.'], EKRAN, DODAJ] };
  if (AND && /SamsungBrowser/.test(UA)) return { gdzie: 'Samsung, przeglądarka Samsung Internet', k: [[KRESKI, 'Otwórz <b>menu</b> na dolnym pasku.'], [PLUS, 'Wybierz <b>dodanie strony</b>, a potem <b>ekran startowy</b>.'], [OK, 'Potwierdź dodanie.']] };
  if (AND) return { gdzie: 'Android', k: [[KROP, 'Otwórz <b>menu z trzema kropkami</b> w rogu przeglądarki.'], [PLUS, 'Wybierz <b>„Zainstaluj aplikację”</b> albo <b>„Dodaj do ekranu głównego”</b>.'], [OK, 'Potwierdź instalację.']] };
  if (/Mac/.test(UA) && /Version\/.*Safari/.test(UA)) return { gdzie: 'Mac, Safari', k: [[UDO, 'Kliknij <b>„Udostępnij”</b> na pasku Safari.'], [PLUS, 'Wybierz <b>„Dodaj do Docka”</b>.'], [OK, 'Potwierdź przyciskiem <b>„Dodaj”</b>.']] };
  return { gdzie: 'Komputer', k: [[UDO, 'Wyślij sobie adres tej strony na telefon. To tam apka rejestruje jazdę.'], [PLUS, 'Otwórz go na telefonie, a pokażę, jak dodać apkę do ekranu.']] };
}
let odsw = () => {};
/** Czy na tym urządzeniu jest jeszcze co instalować (steruje ikonką przy tytule). */
export const doInstalacji = () => !IKONA && stan() !== 'jest';
export function pokazInstalacje() {
  document.querySelector('#inst')?.remove(); const d = document.createElement('dialog'); d.id = 'inst'; d.setAttribute('aria-labelledby', 'insth'); document.body.append(d);
  const zam = v => { if (stan() !== 'jest') stan(v); d.close(); };
  const rysuj = () => { const s = kroki(), e = self.__inst;
    d.innerHTML = `<button class="x" id="instx" aria-label="Zamknij">×</button><img src="icon-180.png" alt="" width="64" height="64"><h2 id="insth">Zainstaluj Sztruks</h2><p>Otworzysz go jednym dotknięciem, na pełnym ekranie i bez internetu.</p>
      ${e ? '<div class="rzad"><button class="g start" id="instal">Zainstaluj</button></div>' : `<p class="gdzie">${s.gdzie}</p><ol>${s.k.map(([z, t]) => `<li><i>${z}</i><span>${t}</span></li>`).join('')}</ol>`}
      <div class="rzad"><button class="g" id="instnie">Nie teraz</button><button class="g" id="instjest">Mam już apkę</button></div>`;
    d.querySelector('#instx').onclick = d.querySelector('#instnie').onclick = () => zam('nie'); d.querySelector('#instjest').onclick = () => zam('jest');
    if (e) d.querySelector('#instal').onclick = async () => { self.__inst = null; e.prompt(); const w = await e.userChoice; zam(w.outcome === 'accepted' ? 'jest' : 'nie'); }; };
  d.onclick = e => { if (e.target === d) zam('nie'); }; d.oncancel = () => { if (stan() !== 'jest') stan('nie'); }; d.onclose = () => { d.remove(); odsw(); }; d.odswiez = rysuj; rysuj(); d.tabIndex = -1; d.showModal(); d.focus();
}
/** Przy pierwszym otwarciu pokazuje instrukcję sama; f odświeża ikonkę przy tytule. */
export function instalacja(f, cicho) {
  odsw = f; if (IKONA) return;
  addEventListener('sztruks-inst', () => { if (stan() === 'jest') { stan('nie'); f(); } document.querySelector('#inst')?.odswiez?.(); }); // przeglądarka znów proponuje instalację, więc apki już nie ma
  addEventListener('appinstalled', () => { stan('jest'); self.__inst = null; document.querySelector('#inst')?.close(); f(); });
  if (!cicho && !stan()) pokazInstalacje();
}
