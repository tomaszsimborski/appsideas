// Awatar składany z sześciu wyborów. Do bazy trafia jedna liczba: 100 + kod, więc kolejności opcji nie zmieniaj i nowych nie wstawiaj w środek.
// Numery 0–19 to pierwsze, gotowe awatary sprzed kreatora; pokazują się jako podobne z nowych klocków.
const KW = [['blond', '#e2bb5f'], ['jasny brąz', '#9a6536'], ['ciemny brąz', '#4b2d1b'], ['czarny', '#1c1613'], ['rudy', '#c4561f'], ['siwy', '#b4bac0']];
// [nazwa, nakrycie, kolor, oprawka gogli, szkło, kurtka, tło]
const ZEST = [
  ['czerwony kask, czarne gogle', 'kask', '#d9202e', '#16181b', '#4f7fa8', '#1767c9', '#cfe6f7'], ['czarny kask, pomarańczowe gogle', 'kask', '#23272b', '#fff', '#ff7a2e', '#ff5312', '#ffe6bf'],
  ['biały kask, różowe gogle', 'kask', '#ffffff', '#16181b', '#f0719a', '#7a5a9e', '#e6dcf7'], ['zielona czapka, żółte gogle', 'czapka', '#1c9a4b', '#16181b', '#ffc21a', '#d9202e', '#dcf2d3'],
  ['niebieska czapka z pomponem, białe gogle', 'pompon', '#1767c9', '#fff', '#9fb4c4', '#ffc21a', '#ffdfd8'], ['czerwona czapka z pomponem, turkusowe gogle', 'pompon', '#d9202e', '#fff', '#22b3b0', '#1c9a4b', '#fff0b8'],
  ['fioletowa opaska, zielone gogle', 'opaska', '#7a5a9e', '#fff', '#3fbf74', '#1767c9', '#d3eeea'], ['uszanka, czarne gogle', 'uszanka', '#8a5a34', '#16181b', '#5b6b78', '#1c9a4b', '#ffe0c9'],
];
const TW = ['uśmiech', 'szeroki uśmiech', 'oczko', 'piegi', 'pełny luz'];
export const OPCJE = { plec: ['Mężczyzna', 'Kobieta'], sprzet: ['Narty', 'Snowboard'], zestaw: ZEST.map(z => z[0]), twarz: TW, wlosy: ['Krótkie', 'Długie'], kolor: KW.map(k => k[0]), broda: ['brak', ...KW.map(k => k[0])] };
export const BARWY = KW.map(k => k[1]);
const POLA = Object.keys(OPCJE);
export const koduj = a => 100 + POLA.reduce((s, p) => s * OPCJE[p].length + (p === 'broda' && a.plec ? 0 : a[p]), 0);
export const dekoduj = nr => {
  if (!(nr >= 100)) return { plec: nr > 9 ? 1 : 0, sprzet: nr % 2, zestaw: nr % 8 || 0, twarz: nr % 5 || 0, wlosy: nr > 9 ? 1 : 0, kolor: nr % 6 || 0, broda: [1, 2, 6, 9].includes(nr) ? nr % 6 + 1 : 0 };
  let k = nr - 100; const a = {}; for (const p of [...POLA].reverse()) { a[p] = k % OPCJE[p].length; k = Math.floor(k / OPCJE[p].length); } return a;
};
export const losowy = () => koduj(Object.fromEntries(POLA.map(p => [p, p === 'broda' ? 0 : Math.floor(Math.random() * OPCJE[p].length)])));

const SK = '#f9d8c0', T = '#2a1c16';
export const awatar = nr => {
  const a = dekoduj(nr), [, nak, kol, opr, szk, kur, tlo] = ZEST[a.zestaw], w = KW[a.kolor][1], kob = !!a.plec, dl = !!a.wlosy, p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, l = (d, k, s, x = '') => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${s}" stroke-linecap="round" ${x}/>`;
  const sprzet = a.sprzet ? `<g transform="rotate(14 52 34)"><rect x="46" y="5" width="13" height="62" rx="6.500" fill="${T}"/><rect x="47.500" y="6.500" width="10" height="59" rx="5" fill="#ff5312"/>${p('M47.500 20l10 6v7l-10-6zM47.500 32l10 6v4l-10-6z', '#fff')}</g>` : `<g transform="rotate(14 52 34)">${[46, 53].map(x => `<rect x="${x}" y="4" width="5.500" height="62" rx="2.750" fill="${T}"/><rect x="${x + 1}" y="5" width="3.500" height="60" rx="1.750" fill="#ffc21a"/><rect x="${x + 1}" y="16" width="3.500" height="7" fill="#d9202e"/>`).join('')}</g>`;
  const tyl = dl ? kob ? p('M14.500 30Q14 11 30 11t15.500 19q0 14 3 22-7 5-12 1H23q-5 4-12-1 3-8 3.500-22z', w) : p('M15.500 28Q15 12 30 12t14.500 16l1 17q-4 3-8 1h-15q-4 2-8-1z', w) : kob ? p('M14.500 28Q14 12 30 12t15.500 16v11q-3 4-7 2H22q-4 2-7.500-2z', w) : p('M16.500 34q-3-21 13.500-21t13.500 21z', w);
  const twarz = kob ? p('M18 30q0-12 12-12t12 12q0 9-5 13-4 4-7 4t-7-4q-5-4-5-13z', SK) : p('M17.500 29q0-11 12.500-11t12.500 11v7q0 11-12.500 11T17.500 36z', SK);
  const uszy = !kob && !dl ? `<g fill="${SK}"><circle cx="17.500" cy="34" r="2.500"/><circle cx="42.500" cy="34" r="2.500"/></g>` : '';
  const boki = nak === 'uszanka' ? '' : dl ? kob ? p('M18 27q-2 11 0 20-5 0-6-3 2-9 2-17zM42 27q2 11 0 20 5 0 6-3-2-9-2-17z', w) : p('M18.500 27l-1 13-2.500-1-.500-12zM41.500 27l1 13 2.500-1 .500-12z', w) : kob ? p('M19 26q-3 6-1 14-3 1-4-1l.500-13zM41 26q3 6 1 14 3 1 4-1l-.500-13z', w) : p('M17 25h3l-1 7h-2zM43 25h-3l1 7h2z', w);
  const grzywka = kob ? p('M18 29q2-5 13-5 9 0 11 5-5-3-9-2.500-9 1-15 2.500z', w) : p('M18 28.500q3-4 12-4t12 4q-4-1.500-8-1.500l-3 2-3-2-3 1.500-2-1.500z', w);
  const wzor = '#00000024', czapka = p('M15.500 25Q15.500 7 30 7t14.500 18z', kol) + `<rect x="14" y="19" width="32" height="7.500" rx="3.700" fill="${kol}"/><rect x="14" y="19" width="32" height="7.500" rx="3.700" fill="${wzor}"/>`;
  const czapa = { kask: p('M14 27Q13 6 30 6t16 21l-2-1.500H16z', kol) + p('M14 26h4v9q-4-.500-4-4.500zM46 26h-4v9q4-.500 4-4.500z', kol) + p('M14 26h4v9q-4-.500-4-4.500zM46 26h-4v9q4-.500 4-4.500z', wzor) + l('M24 9.500q6-2 12 0', '#00000030', 1.800), czapka, pompon: czapka + '<circle cx="30" cy="6.500" r="4.500" fill="#fff"/><circle cx="30" cy="6.500" r="4.500" fill="#00000010"/>', opaska: p('M17.500 22Q18 10 30 10t12.500 12z', w) + p('M16 19.500q14-5 28 0v7q-14-5-28 0z', kol), uszanka: p('M14 25Q14 7 30 7t16 18l1.500 16q-3.500 4-6.500 0l-.500-15h-21L19 41q-3 4-6.500 0z', kol) + '<rect x="14.500" y="18" width="31" height="8.500" rx="4.200" fill="#fff3df"/>' }[nak];
  const gogle = `<path d="M14.500 18.500h31" stroke="${opr}" stroke-width="3"/><rect x="18" y="13" width="24" height="10.500" rx="5" fill="${opr}" stroke="#00000030" stroke-width=".700"/><rect x="19.800" y="14.800" width="20.400" height="6.900" rx="3.400" fill="${szk}"/>${l('M23.500 17.500l4-1', '#ffffffb0', 1.600)}`;
  const oko = x => `<circle cx="${x}" cy="33.500" r="2" fill="${T}"/><circle cx="${x + .7}" cy="32.800" r=".600" fill="#fff"/>`, luk = x => l(`M${x - 2.500} 34q2.500-3 5 0`, T, 1.600), pol = x => l(`M${x - 2.700} 32.700h5.400`, T, 1.500) + p(`M${x - 2} 33h4q-.500 2.400-2 2.400t-2-2.400z`, T);
  const oczy = [oko(25) + oko(35), luk(25) + luk(35), oko(25) + l('M32.500 34l4.500-1', T, 1.700), oko(25) + oko(35), pol(25) + pol(35)][a.twarz];
  const rzesy = kob ? l('M22.300 32.500l-1.600-1.200M37.700 32.500l1.600-1.200', T, 1.200) : '', brwi = a.twarz === 2 ? 'M22.500 29.500q2.500-2 5-.500M32.500 30.500q2.500-1.200 5 0' : 'M22.500 30q2.500-1.800 5-.300M32.500 29.700q2.500-1.500 5 .300';
  const bk = a.broda && !kob ? KW[a.broda - 1][1] : '', broda = bk ? p('M17.500 33q1 3 3.500 4.500 3 1 5-.500 4-1.500 8 0 2 1.500 5 .500 2.500-1.500 3.500-4.500v5q-.500 12-12.500 12T17.500 38z', bk) : '';
  const war = kob ? '#c23b45' : '#7a3a2a', usta = [l('M26.500 41q3.500 3 7 0', bk ? '#fff' : war, 1.800), p('M25 39.500h10q-.500 5.500-5 5.500t-5-5.500z', '#7a2028') + p('M25.700 39.500h8.600l-.400 1.800h-7.800z', '#fff'), l('M26.500 41q4 2.500 7-1', bk ? '#fff' : war, 1.800), l('M27 41q3 2.200 6 0', bk ? '#fff' : war, 1.800), l('M27 41.500q4 .500 6.500-1.700', bk ? '#fff' : war, 1.800)][a.twarz];
  const pol2 = a.twarz === 3 ? `<g fill="#c9784f">${[[21.5, 37], [23.5, 38.3], [24.8, 36.6], [35.2, 36.6], [36.5, 38.3], [38.5, 37]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".800"/>`).join('')}</g>` : '', rumien = `<g fill="#ee7a6640"><circle cx="21.500" cy="38" r="2.600"/><circle cx="38.500" cy="38" r="2.600"/></g>`;
  return `<svg class="aw" viewBox="0 0 64 64" stroke="none" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${tlo}"/>${sprzet}<g transform="translate(-1 3)">${tyl}${p(kob ? 'M9 66q0-14 14-16h14q14 2 14 16z' : 'M6 66q0-15 16-17h16q16 2 16 17z', kur)}<path d="M25 42h10v9q-5 4-10 0z" fill="${SK}"/><path d="M25 46q5 4 10 0v2.500q-5 4-10 0z" fill="#00000020"/><rect x="21.500" y="49" width="17" height="5" rx="2.500" fill="#ffffff66"/>${uszy}${twarz}${rumien}${boki}${broda}${pol2}${grzywka}${l('M30 35.500l-1 2.300h1.800', '#d9a080', 1.200)}${oczy}${rzesy}${l(brwi, a.kolor === 0 ? '#a87f2c' : w, 1.400)}${usta}${czapa}${gogle}</g></svg>`;
};
