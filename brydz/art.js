// Rysunki: symbole kolorów, twarze kart, figury, portrety i drobiazgi na stole.
const Art = (() => {
  const P = [
    '<path d="M50 6a21 21 0 0 1 17 33 21 21 0 1 1-12 36c0 9 3 15 10 19H35c7-4 10-10 10-19a21 21 0 1 1-12-36A21 21 0 0 1 50 6z"/>',
    '<path d="M50 4c9 17 19 32 33 46-14 14-24 29-33 46-9-17-19-32-33-46C31 36 41 21 50 4z"/>',
    '<path d="M50 93C38 73 8 56 8 32 8 17 19 8 30 8c9 0 16 5 20 14C54 13 61 8 70 8c11 0 22 9 22 24 0 24-30 41-42 61z"/>',
    '<path d="M50 5c10 20 40 34 40 56 0 13-10 21-20 21-6 0-11-2-15-7 0 9 3 15 10 19H35c7-4 10-10 10-19-4 5-9 7-15 7-10 0-20-8-20-21C10 39 40 25 50 5z"/>',
  ];
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${P.map((p, i) => `<symbol id="s${i}" viewBox="0 0 100 100">${p}</symbol>`).join('')}</defs></svg>`;
  const NAMES = ['trefl', 'karo', 'kier', 'pik', 'bez atu'];
  const ic = s => s === 4 ? '<b class="nt">BA</b>' : `<svg class="su s${s}" role="img" aria-label="${NAMES[s]}"><use href="#s${s}"/></svg>`;
  const use = (s, x, y, z, flip) => `<use href="#s${s}" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}"${flip ? ` transform="rotate(180 ${x} ${y})"` : ''}/>`;
  let ranks = 'KDW';
  const label = r => r < 9 ? String(r + 2) : r === 12 ? 'A' : (ranks === 'KQJ' ? 'JQK' : 'WDK')[r - 9];
  const PIPS = { 2: [[50, 28], [50, 112]], 3: [[50, 28], [50, 70], [50, 112]], 4: [[34, 28], [66, 28], [34, 112], [66, 112]] };
  PIPS[5] = [...PIPS[4], [50, 70]]; PIPS[6] = [...PIPS[4], [34, 70], [66, 70]]; PIPS[7] = [...PIPS[6], [50, 49]]; PIPS[8] = [...PIPS[7], [50, 91]];
  PIPS[9] = [[34, 28], [66, 28], [34, 56], [66, 56], [34, 84], [66, 84], [34, 112], [66, 112], [50, 70]]; PIPS[10] = [...PIPS[9].slice(0, 8), [50, 42], [50, 98]];

  function half(r, s) {
    const red = s === 1 || s === 2, a = red ? '#b3202c' : '#23365f', b = red ? '#23365f' : '#b3202c', g = '#e2ad3b', sk = '#f3cfae', ink = '#2b1d1a';
    const hair = r === 11 ? (red ? '#d99a3d' : '#5a3220') : r === 10 ? (red ? '#c9772f' : '#3b2418') : '#6d655f';
    const robe = `<path d="M22 70V64c2-9 12-13 20-15h16c8 2 18 6 20 15v6z" fill="${a}"/><path d="M42 49l8 21 8-21z" fill="${g}"/><path d="M46 49l4 11 4-11z" fill="#fffdf6"/><path d="M22 66c6-5 10-3 14 4H22zM78 66c-6-5-10-3-14 4h14z" fill="${b}"/>`;
    const face = `<path d="M45 40h10v11q-5 5-10 0z" fill="#e4b48f"/><ellipse cx="50" cy="35" rx="9.5" ry="11" fill="${sk}"/><circle cx="46.300" cy="34" r="1.100" fill="${ink}"/><circle cx="53.700" cy="34" r="1.100" fill="${ink}"/><path d="M50 35l-1 4h2" fill="none" stroke="#c98f6c" stroke-width=".9"/>`;
    if (r === 11) return robe + `<path d="M39 32q-2 16 5 18h12q7-2 5-18z" fill="${hair}"/>` + face + `<path d="M40.500 36q1 13 9.500 14 8.500-1 9.500-14-3 4-6 4h-7q-3 0-6-4z" fill="${hair}"/><path d="M47.500 42.500h5" stroke="#8d2f2a" stroke-width="1.300"/><path d="M38 27l-2-13 7 6 7-9 7 9 7-6-2 13z" fill="${g}" stroke="${ink}" stroke-width=".8"/><circle cx="50" cy="20.500" r="2" fill="${b}"/><path d="M38 27h24" stroke="${b}" stroke-width="2"/>`;
    if (r === 10) return `<path d="M37 34q-4 20 2 24h22q6-4 2-24z" fill="${hair}"/>` + robe + face + `<path d="M40 36q-1-15 10-15t10 15q-3-8-10-9-7 1-10 9z" fill="${hair}"/><path d="M47.500 41.500q2.500 1.800 5 0" stroke="#b3202c" stroke-width="1.500" fill="none"/><path d="M41 23l2-7 4 4 3-6 3 6 4-4 2 7q-9-4-18 0z" fill="${g}" stroke="${ink}" stroke-width=".7"/><circle cx="40.500" cy="42" r="1.300" fill="${g}"/><circle cx="59.500" cy="42" r="1.300" fill="${g}"/>`;
    return `<path d="M39 32q-2 13 2 16h18q4-3 2-16z" fill="${hair}"/>` + robe + face + `<path d="M47.500 41.500h5" stroke="#8d2f2a" stroke-width="1.200"/><path d="M36 28q2-13 16-13 11 0 13 10l-4 4q-12-5-25-1z" fill="${b}" stroke="${ink}" stroke-width=".7"/><path d="M38 28q12-4 24 0" stroke="${g}" stroke-width="2.200" fill="none"/><path d="M61 22q10-4 12-15-9 2-15 11z" fill="${g}"/>`;
  }
  function face(c, small) {
    const s = (c / 13) | 0, r = c % 13, col = `s${s}`, l = label(r), ten = l === '10';
    if (small) return `<svg viewBox="0 0 100 142" class="${col}"><text x="${ten ? 3 : 7}" y="44" font-size="46" ${ten ? 'textLength="37" lengthAdjust="spacingAndGlyphs"' : ''}>${l}</text>${use(s, 22, 66, 32)}${use(s, 66, 102, 56)}</svg>`;
    const idx = `<text x="${ten ? 3 : 5}" y="23" font-size="25" ${ten ? 'textLength="20" lengthAdjust="spacingAndGlyphs"' : ''}>${l}</text>${use(s, 13, 34, 16)}`;
    let mid;
    if (r === 12) mid = use(s, 50, 71, s === 3 ? 58 : 44);
    else if (r > 8) mid = `<rect x="22" y="13" width="56" height="116" rx="3" fill="#fbf3df" stroke="#b9a27a" stroke-width=".8"/><g><svg x="22" y="13" width="56" height="58" viewBox="22 12 56 58">${half(r, s)}</svg><g transform="rotate(180 50 71)"><svg x="22" y="13" width="56" height="58" viewBox="22 12 56 58">${half(r, s)}</svg></g></g><path d="M22 71h56" stroke="#e2ad3b" stroke-width="1.600"/>${use(s, 31, 22, 12)}${use(s, 69, 120, 12, 1)}`;
    else mid = PIPS[r + 2].map(([x, y]) => use(s, x, y + 1, 21, y > 70)).join('');
    return `<svg viewBox="0 0 100 142" class="${col}">${mid}${idx}<g transform="rotate(180 50 71)">${idx}</g></svg>`;
  }

  // Portrety: H partnerka przy stole naprzeciwko, K z prawej, Z z lewej.
  const port = {
    0: `<rect width="100" height="100" fill="#8fb0a3"/><path d="M8 100q4-28 30-31h24q26 3 30 31z" fill="#7b3f61"/><path d="M38 70q12 14 24 0l-4 18H42z" fill="#f3e6d3"/><circle cx="50" cy="15" r="11" fill="#cfcac4"/><path d="M25 44q-2-30 25-30t25 30q0 14-6 18H31q-6-4-6-18z" fill="#dcd7d1"/><path d="M43 58h14v14q-7 7-14 0z" fill="#e0ac88"/><ellipse cx="50" cy="45" rx="18.500" ry="21" fill="#f2caa8"/><path d="M31 42q3-17 19-18 16 1 19 18-8-9-19-10-11 1-19 10z" fill="#dcd7d1"/><g fill="none" stroke="#5b2f49" stroke-width="2.200"><circle cx="42" cy="45" r="6.200"/><circle cx="58" cy="45" r="6.200"/><path d="M48.200 45h3.600"/></g><circle cx="42" cy="45.500" r="1.900" fill="#2b1d1a"/><circle cx="58" cy="45.500" r="1.900" fill="#2b1d1a"/><path d="M43 56q7 5.500 14 0" stroke="#a8433f" stroke-width="2.400" fill="none" stroke-linecap="round"/><g fill="#f7efdc"><circle cx="38" cy="74" r="2.600"/><circle cx="43" cy="78" r="2.600"/><circle cx="50" cy="80" r="2.600"/><circle cx="57" cy="78" r="2.600"/><circle cx="62" cy="74" r="2.600"/></g>`,
    1: `<rect width="100" height="100" fill="#d9a45b"/><path d="M8 100q4-27 30-30h24q26 3 30 30z" fill="#1f5b63"/><path d="M40 69l10 15 10-15z" fill="#eab894"/><path d="M20 58q-7-10 1-19-3-14 10-17 6-13 20-9 14-3 19 10 13 4 9 17 8 10 0 19-1 12-14 11H35q-14 1-15-12z" fill="#a83c22"/><path d="M43 58h14v13q-7 6-14 0z" fill="#dda37c"/><ellipse cx="50" cy="45" rx="17" ry="20" fill="#f4cba9"/><path d="M32 41q2-13 12-15 14 0 24 15-2-19-18-19t-18 19z" fill="#bd4a2b"/><circle cx="43" cy="45" r="2.100" fill="#2b1d1a"/><circle cx="57" cy="45" r="2.100" fill="#2b1d1a"/><path d="M39 40q4-3 7-1M54 39q4-2 7 1" stroke="#7c2b18" stroke-width="1.800" fill="none"/><path d="M42 55q8 7 16 0-8-2-16 0z" fill="#b3202c"/><circle cx="32.500" cy="54" r="2.600" fill="#e2ad3b"/><circle cx="67.500" cy="54" r="2.600" fill="#e2ad3b"/>`,
    3: `<rect width="100" height="100" fill="#7f8fae"/><path d="M6 100q4-28 31-31h26q27 3 31 31z" fill="#5f6b3a"/><path d="M38 69l12 13 12-13 3 6-15 25-15-25z" fill="#f7efdc"/><path d="M47 82h6l3 18H44z" fill="#9c2a30"/><path d="M42 58h16v13q-8 7-16 0z" fill="#cf9871"/><path d="M29 44q-1-24 21-24t21 24z" fill="#5a4a40"/><ellipse cx="50" cy="45" rx="19" ry="21.500" fill="#e9b992"/><path d="M31 41q0-15 19-17 19 2 19 17-4-9-8-10-11 3-22 0-4 1-8 10z" fill="#5a4a40"/><circle cx="42.500" cy="44" r="2" fill="#2b1d1a"/><circle cx="57.500" cy="44" r="2" fill="#2b1d1a"/><path d="M37 38.500q5-3 9-.500M54 38q5-2 9 .500" stroke="#43362e" stroke-width="2.600" fill="none"/><path d="M50 45l-3 7h5" stroke="#b97e58" stroke-width="1.600" fill="none"/><path d="M36 58q2-7 14-5 12-2 14 5-7 2-14-2-7 4-14 2z" fill="#4b3c33"/>`,
  };
  const tea = `<svg viewBox="0 0 90 110"><ellipse cx="46" cy="98" rx="38" ry="10" fill="#0004"/><path d="M18 20h48l-4 74q-20 7-40 0z" fill="#f7efdc33" stroke="#fff6" stroke-width="1.500"/><path d="M20 34h44l-3 58q-19 6-38 0z" fill="#b5561c"/><ellipse cx="42" cy="34" rx="22" ry="4.500" fill="#d97a2c"/><circle cx="50" cy="35" r="6" fill="#f3cf4a" stroke="#f8e9a5" stroke-width="1.500"/><path d="M19 58h46l-3 35q-20 7-40 0z" fill="#a9acb3"/><path d="M19 58h46l-.6 6H19.500zM23 88q19 6 38 0" fill="#d5d8dd" stroke="#d5d8dd"/><path d="M64 62q17 0 15 14t-18 12" fill="none" stroke="#a9acb3" stroke-width="5"/><g fill="#d5d8dd"><circle cx="30" cy="76" r="4"/><circle cx="42" cy="77" r="4"/><circle cx="54" cy="76" r="4"/></g></svg>`;
  return { defs, ic, face, label, port, tea, NAMES, setRanks: v => { ranks = v; } };
})();
