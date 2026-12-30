// Pogoda na 7 dni z Open-Meteo (dane CC BY 4.0, bez klucza). Prosto z telefonu, ostatnia prognoza zostaje w pamięci.
export const MIEJSCA = { plagne: { n: 'La Plagne', g: 'Grande Rochette', c: [6.685, 45.492], a: 2500 }, arcs: { n: 'Les Arcs', g: 'Arpette', c: [6.812, 45.572], a: 2400 } };
export const PORY = [['Rano', 6, 11], ['Południe', 11, 16], ['Wieczór', 16, 22], ['Noc', 22, 30]];
const M = Object.values(MIEJSCA), ADRES = `https://api.open-meteo.com/v1/forecast?latitude=${M.map(m => m.c[1])}&longitude=${M.map(m => m.c[0])}&elevation=${M.map(m => m.a)}&hourly=temperature_2m,snowfall,rain,showers,cloud_cover,weather_code,wind_gusts_10m&timezone=Europe%2FParis,Europe%2FParis&forecast_days=8`;
const CHM = '<path d="M7 18.500h10a4 4 0 0 0 .6-7.950A5.500 5.500 0 0 0 7 9.500a4.500 4.500 0 0 0 0 9z"/>', CHG = '<g transform="translate(0 -4)">' + CHM + '</g>', SL = '#e08a00', KS = '#5a6fa8', WO = '#1767c9';
const slonce = (x, y, r) => `<g stroke="${SL}"><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd25e"/>${[...Array(8)].map((_, i) => { const a = i * Math.PI / 4, p = q => `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; return `<path d="M${p(r + 2.2)}L${p(r + 4.4)}"/>`; }).join('')}</g>`, ksiezyc = t => `<path transform="${t}" stroke="${KS}" fill="#dfe5f5" d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>`;
const platki = x => x.map(i => `<path stroke="${WO}" d="M${i - 1.6} 19.500h3.200M${i} 17.900v3.200"/>`).join(''), krople = x => x.map(i => `<path stroke="${WO}" d="M${i} 17.500l-1.200 3.500"/>`).join('');
const RYS = {
  slonce: slonce(12, 12, 4.5), ksiezyc: ksiezyc(''), slch: slonce(9, 8, 3.2) + `<g fill="#fff" transform="translate(4.5 6.500) scale(.8)">${CHM}</g>`, kch: ksiezyc('translate(1 -2) scale(.7)') + `<g fill="#fff" transform="translate(4.5 6.500) scale(.8)">${CHM}</g>`,
  chmury: `<g fill="#dfe5ea">${CHM}</g>`, mgla: '<path d="M4 8h16M6 12h12M4 16h16"/>', snieg: `<g fill="#dfe5ea">${CHG}</g>` + platki([8, 12.5, 17]), deszcz: `<g fill="#dfe5ea">${CHG}</g>` + krople([8.5, 12.5, 16.5]), mix: `<g fill="#dfe5ea">${CHG}</g>` + platki([8.5]) + krople([13, 16.5]), burza: `<g fill="#dfe5ea">${CHG}</g><path stroke="${SL}" d="M13 13.500l-2.500 4h3l-2 4"/>`,
};
const ik = k => `<svg class="pik" viewBox="0 0 24 24" aria-hidden="true">${RYS[k]}</svg>`, pl = (x, d = 0) => x.toLocaleString('pl-PL', { maximumFractionDigits: d });
const suma = (t, a, b) => t.slice(a, b).reduce((s, v) => s + (v || 0), 0);

// jedna pora dnia: opad liczy się za poprzednią godzinę, więc pora 6–11 to pomiary z godzin 7–11
export function pora(h, i, noc) {
  const a = i[0], b = i[1], T = h.temperature_2m.slice(a, b + 1).filter(v => v != null), Ch = h.cloud_cover.slice(a, b).filter(v => v != null); if (T.length < 2 || !Ch.length) return null;
  const sn = suma(h.snowfall, a + 1, b + 1), de = suma(h.rain, a + 1, b + 1) + suma(h.showers, a + 1, b + 1), ch = suma(Ch, 0, Ch.length) / Ch.length, kod = h.weather_code.slice(a + 1, b + 1), wiatr = Math.max(...h.wind_gusts_10m.slice(a + 1, b + 1).map(v => v || 0));
  const burza = kod.some(k => k >= 95), mgla = kod.filter(k => k === 45 || k === 48).length * 2 > kod.length, S = sn >= .1, D = de >= .1;
  const niebo = mgla ? 'Mgła' : ch < 25 ? noc ? 'Bezchmurnie' : 'Słonecznie' : ch < 60 ? noc ? 'Trochę chmur' : 'Słońce i chmury' : 'Pochmurno';
  const opad = [S && (sn < 1 ? 'śnieg poniżej 1 cm' : `śnieg ${pl(sn)} cm`), D && (de < 1 ? 'deszcz poniżej 1 mm' : `deszcz ${pl(de)} mm`)].filter(Boolean).join(', ') || 'bez opadów';
  return { sn, de, tmin: Math.min(...T), tmax: Math.max(...T), wiatr, burza, opis: `${niebo}${burza ? ', burza' : ''}`, opad, ma: S || D, ik: burza ? 'burza' : sn >= .5 && de >= .5 ? 'mix' : sn >= .5 ? 'snieg' : de >= .5 ? 'deszcz' : mgla ? 'mgla' : ch < 25 ? noc ? 'ksiezyc' : 'slonce' : ch < 60 ? noc ? 'kch' : 'slch' : S ? 'snieg' : D ? 'deszcz' : 'chmury' };
}
export function dni(m, teraz = Date.now()) { // siedem dni od dzisiaj, licząc czasem ośrodka
  const h = m.hourly, t = new Date(teraz + m.utc_offset_seconds * 1e3).toISOString(), dzis = t.slice(0, 10), g = +t.slice(11, 13), wy = [];
  for (let i = 0; i + 23 < h.time.length && wy.length < 7; i += 24) {
    const d = h.time[i].slice(0, 10); if (d < dzis) continue;
    const p = PORY.map(([n, a, b], j) => ({ n, ...pora(h, [i + a, i + b], j > 1), jest: h.time.length >= i + b, bylo: d === dzis && g >= b })).filter(x => x.jest && x.opis); if (p.length) wy.push({ d, dzis: d === dzis, p });
  }
  return wy;
}

export function pogoda({ $, esc, PODGLAD, wid }) {
  let P = null, stan = '', miejsce = 'plagne'; try { P = JSON.parse(localStorage.getItem('sztruks-pogoda')); miejsce = localStorage.getItem('sztruks-pogoda-m') === 'arcs' ? 'arcs' : 'plagne'; } catch {}
  const dobre = d => Array.isArray(d) && d.length === M.length && d.every(x => x?.hourly?.time?.length >= 24 && Array.isArray(x.hourly.snowfall)), wToku = () => stan === 'laduje';
  async function pobierz() {
    if (PODGLAD || wToku()) return; stan = 'laduje'; rysuj();
    try { const r = await fetch(ADRES, { signal: AbortSignal.timeout?.(15000) }); if (!r.ok) throw 0; const d = await r.json(); if (!dobre(d)) throw 0; P = { czas: Date.now(), d }; stan = ''; try { localStorage.setItem('sztruks-pogoda', JSON.stringify(P)); } catch {} } catch { stan = 'blad'; }
    rysuj();
  }
  const rysuj = () => { if (wid() === 'pogoda') { const el = $('#widok'), y = el.scrollTop; tresc(el); el.scrollTop = y; } };
  const temp = (a, b) => { a = Math.round(a) + 0; b = Math.round(b) + 0; const z = x => String(x).replace('-', '−'); return a === b ? `${z(a)}°` : `${z(a)} do ${z(b)}°`; };
  function tresc(el) {
    const m = MIEJSCA[miejsce], L = P ? dni(P.d[miejsce === 'arcs' ? 1 : 0]) : [], kiedy = P && new Date(P.czas).toLocaleString('pl-PL', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    el.innerHTML = `<h1>Pogoda</h1><p class="pod">Prognoza na 7 dni dla wysokości ${m.a.toLocaleString('pl-PL')} m, okolice ${m.g}.</p>
      <div class="filtr">${Object.entries(MIEJSCA).map(([k, x]) => `<button data-m="${k}" aria-pressed="${k === miejsce}">${x.n}</button>`).join('')}</div>
      ${PODGLAD ? '<p class="uwaga">W podglądzie pogoda nie działa. Zobaczysz ją w apce na telefonie.</p>' : stan === 'blad' ? `<p class="uwaga">Nie udało się pobrać nowej prognozy.${L.length ? ` Poniżej ostatnia zapisana, ${esc(kiedy)}.` : ' Sprawdź internet i spróbuj jeszcze raz.'}</p><div class="rzad"><button class="g" id="jeszcze">Spróbuj ponownie</button></div>` : !L.length ? '<p class="uwaga">Pobieram prognozę…</p>' : ''}
      ${L.map((x, i) => { const sn = x.p.reduce((s, p) => s + p.sn, 0); return `<section class="pdz"><h2>${x.dzis ? 'Dzisiaj' : i === 1 && L[0].dzis ? 'Jutro' : ''}${x.dzis || i === 1 && L[0].dzis ? ', ' : ''}${esc(new Date(x.d + 'T12:00').toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>${sn >= 1 ? `<p class="psn">Razem ${pl(sn)} cm śniegu</p>` : ''}
        ${x.p.map(p => `<div class="por${p.bylo ? ' bylo' : ''}"><b>${p.n}</b>${ik(p.ik)}<span>${p.opis}<small class="${p.ma ? 'ma' : ''}">${p.opad}${p.wiatr >= 60 ? `<br><em>porywy ${pl(Math.round(p.wiatr / 5) * 5)} km/h</em>` : ''}</small></span><i>${temp(p.tmin, p.tmax)}</i></div>`).join('')}</section>`; }).join('')}
      <p class="uwaga">${P && stan !== 'blad' ? `Pobrano: ${esc(kiedy)}. ` : ''}Dane: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>. Im dalszy dzień, tym mniej pewna prognoza.</p>`;
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { miejsce = b.dataset.m; try { localStorage.setItem('sztruks-pogoda-m', miejsce); } catch {} rysuj(); }); $('#jeszcze') && ($('#jeszcze').onclick = pobierz);
  }
  const odswiez = () => { if (!P || Date.now() - P.czas > 36e5) pobierz(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wid() === 'pogoda') odswiez(); });
  return { widok: el => { tresc(el); odswiez(); } };
}
