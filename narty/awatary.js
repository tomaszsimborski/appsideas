// 20 narciarzy rysowanych z klocków: 0–9 męskie, 10–19 damskie. Numer trafia do bazy, więc kolejności nie zmieniaj.
const SK = ['#f6d3b8', '#e9b48f', '#c98a5e', '#8c5a3a', '#fbe0cc'];
// [tło, skóra, włosy, fryzura, nakrycie, kolor nakrycia, gogle, zarost, kurtka]
const M = [
  ['#ffd9a8', 0, '#5b3a22', 'k', 'kask', '#d9202e', '#1b2a3a', '', '#1767c9'], ['#bfe3f7', 1, '#2b1d14', 'k', 'czapka', '#1c9a4b', '', 'broda', '#ff5312'],
  ['#d8f0c8', 4, '#c9762b', 'k', 'pompon', '#1767c9', '', 'broda', '#d9202e'], ['#ffe3e0', 0, '#d8b25a', 'k', 'opaska', '#16181b', '', '', '#1c9a4b'],
  ['#e4dcf7', 3, '#15110e', 'afro', '', '', '', 'wąsy', '#ffc21a'], ['#fff0b8', 2, '#1b1410', 'k', 'kask', '#16181b', '#ff5312', '', '#7a5a9e'],
  ['#d3ecec', 0, '#b9bec3', 'k', 'czapka', '#7a5a9e', '', 'broda', '#16181b'], ['#ffdcc2', 1, '#3a2416', 'czub', '', '', '', '', '#1767c9'],
  ['#cfe0ff', 4, '#7a4a25', 'k', 'uszanka', '#8a5a34', '', 'wąsy', '#d9202e'], ['#dff5e6', 3, '#15110e', 'k', 'kask', '#ffc21a', '#16181b', 'broda', '#ff5312'],
];
const F = [
  ['#ffd3dd', 0, '#8a4b22', 'długie', 'kask', '#fff', '#d9202e', '', '#d9202e'], ['#cfeaf9', 4, '#e3bd62', 'warkocze', 'pompon', '#d9202e', '', '', '#1767c9'],
  ['#e8dcfa', 2, '#1d1410', 'długie', 'opaska', '#ff5312', '', '', '#1c9a4b'], ['#d9f2d0', 0, '#c4531d', 'kręcone', '', '', '', '', '#7a5a9e'],
  ['#fff0b8', 3, '#15110e', 'afro', 'opaska', '#1767c9', '', '', '#d9202e'], ['#ffe0c9', 1, '#2b1d14', 'warkocze', 'kask', '#1c9a4b', '#16181b', '', '#ffc21a'],
  ['#d5e2ff', 4, '#6a3a1d', 'bob', 'czapka', '#7a5a9e', '', '', '#ff5312'], ['#ffd9d2', 2, '#15110e', 'kok', '', '', '', '', '#1767c9'],
  ['#d3eeea', 0, '#b9bec3', 'bob', 'pompon', '#1767c9', '', '', '#16181b'], ['#f3e3cf', 1, '#e3bd62', 'długie', 'uszanka', '#d9202e', '', '', '#1c9a4b'],
];
export const awatar = nr => {
  const [tlo, s, w, fr, nak, kol, gog, zar, kur] = [...M, ...F][nr] || M[0], sk = SK[s], kob = nr > 9, p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const tyl = { długie: p('M17 28Q16 12 32 12t15 16l2 22q-5 4-9 2H24q-4 2-9-2z', w), warkocze: p('M18 30Q17 13 32 13t14 17l-2 8H20z', w) + p('M17 34q-5 8-1 19l5-1q-2-9 2-16zM47 34q5 8 1 19l-5-1q2-9-2-16z', w), kręcone: `<g fill="${w}"><circle cx="20" cy="22" r="8"/><circle cx="32" cy="15" r="9"/><circle cx="44" cy="22" r="8"/><circle cx="17" cy="34" r="7"/><circle cx="47" cy="34" r="7"/><circle cx="19" cy="44" r="6"/><circle cx="45" cy="44" r="6"/></g>`, afro: `<circle cx="32" cy="24" r="${kob ? 19 : 17}" fill="${w}"/>`, bob: p('M17 27Q17 12 32 12t15 15v14q-3 3-7 2H24q-4 1-7-2z', w), kok: `<circle cx="32" cy="9" r="6" fill="${w}"/>` + p('M18 30Q17 12 32 12t14 18z', w) }[fr] || p('M19 32q-2-19 13-19t13 19z', w);
  const przod = nak ? '' : fr === 'czub' ? p('M20 27q0-15 15-17 10 0 10 9-2 5-12 4-8 0-13 4z', w) : fr === 'afro' ? p('M20 27q3-9 12-9t12 9q-12-6-24 0z', w) : p('M20 28q1-13 12-13 11 0 12 13-3-7-10-8-6 6-14 8z', w);
  const czapa = { kask: p('M17 28Q16 9 32 9t15 19q-2-1-4-1H21q-2 0-4 1z', kol) + p('M17 27h4v11q-4-1-4-5zM47 27h-4v11q4-1 4-5z', kol) + p('M30 10h4v11h-4z', '#00000026'), czapka: p('M18 26Q18 10 32 10t14 16z', kol) + `<rect x="16.500" y="21" width="31" height="7" rx="3.500" fill="${kol}"/><rect x="16.500" y="21" width="31" height="7" rx="3.500" fill="#00000030"/>`, opaska: p('M18.500 24q13.500-6 27 0v5q-13.500-6-27 0z', kol) + (kob ? '' : p('M20 22q3-9 12-9t12 9q-12-5-24 0z', w)), uszanka: p('M17 25Q18 10 32 10t15 15l2 13q-3 4-6 0V27H21v11q-3 4-6 0z', kol) + `<rect x="18" y="19" width="28" height="8" rx="4" fill="#fff3df"/>` }; czapa.pompon = czapa.czapka + `<circle cx="32" cy="8" r="5" fill="#fff"/>`;
  const oczy = gog ? `<rect x="19.500" y="27" width="25" height="10" rx="5" fill="${gog}" stroke="#fff" stroke-width="1.500"/><path d="M24 30l5-1" stroke="#ffffff99" stroke-width="2" stroke-linecap="round"/>` : `<circle cx="27" cy="33" r="1.800" fill="#1b1410"/><circle cx="37" cy="33" r="1.800" fill="#1b1410"/>` + (kob ? `<path d="M24 31.500l-1.500-1.500M40 31.500l1.500-1.500" stroke="#1b1410" stroke-width="1.300" stroke-linecap="round"/>` : '') + `<path d="M25 29q2-1.500 4 0M35 29q2-1.500 4 0" stroke="${w}" stroke-width="1.300" fill="none" stroke-linecap="round"/>`;
  const broda = zar === 'broda' ? p('M20.500 35q1 13 11.500 13t11.500-13q-3 4-6 3-5.500-2-11 0-3 1-6-3z', w) : zar === 'wąsy' ? p('M25.500 40q3-3.500 6.500-1 3.500-2.500 6.500 1-3.500 2-6.500 0-3 2-6.500 0z', w) : '';
  return `<svg class="aw" viewBox="0 0 64 64" stroke="none" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${tlo}"/><g>${tyl}${p('M10 66q1-15 16-16h12q15 1 16 16z', kur)}<path d="M27 42h10v8q-5 5-10 0z" fill="${sk}"/><path d="M27 45q5 4 10 0v2q-5 4-10 0z" fill="#00000022"/><rect x="24" y="48" width="16" height="5" rx="2.500" fill="#ffffff55"/><path d="M20 30q0-12 12-12t12 12q0 16-12 16T20 30z" fill="${sk}"/>${kob ? `<g fill="#e8604c40"><circle cx="24" cy="38" r="2.500"/><circle cx="40" cy="38" r="2.500"/></g>` : ''}${przod}${czapa[nak] || ''}${oczy}${broda}<path d="M28.500 41q3.500 2.800 7 0" fill="none" stroke="${kob ? '#b8323a' : zar === 'broda' ? '#fff' : '#6b3324'}" stroke-width="1.700" stroke-linecap="round"/></g></svg>`;
};
