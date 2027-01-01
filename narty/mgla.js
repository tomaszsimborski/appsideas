// Tryb odkrywania jak w grach RPG: ciemna mgła nad całą mapą, wytarta tam, gdzie prowadzą ślady z zapisanych dni i z trwającej jazdy.
const W = 1536, PROMIEN = 300, M = y => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)), B = [6.56, 45.41, 6.95, 45.67], Y0 = M(B[3]), Y1 = M(B[1]), H = Math.round(W * (Y0 - Y1) / ((B[2] - B[0]) * Math.PI / 180));
const KOLOR = '#0b141d', MPX = (B[2] - B[0]) * 111320 * Math.cos(45.54 * Math.PI / 180) / W, px = (lo, la) => [(lo - B[0]) / (B[2] - B[0]) * W, (Y0 - M(la)) / (Y0 - Y1) * H];
export const MGLA_ZRODLA = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d', { willReadFrequently: true }); MGLA_ZRODLA.c = c; const [a, b, d, e] = B, S = [5.5, 44.7, 8, 46.4], Z = .004; // ramka zachodzi na obrazek, żeby nie było szwu
  return { mgla: { type: 'canvas', canvas: c, animate: false, coordinates: [[a, e], [d, e], [d, b], [a, b]] }, mglapoza: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[S[0], S[1]], [S[2], S[1]], [S[2], S[3]], [S[0], S[3]], [S[0], S[1]]], [[a + Z, b + Z], [a + Z, e - Z], [d - Z, e - Z], [d - Z, b + Z], [a + Z, b + Z]]] } } } }; };
export const MGLA_WARSTWY = [{ id: 'mglapoza', type: 'fill', source: 'mglapoza', layout: { visibility: 'none' }, paint: { 'fill-color': KOLOR, 'fill-antialias': false } }, { id: 'mgla', type: 'raster', source: 'mgla', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0 } }];

export function mgla(map, siec) {
  const c = MGLA_ZRODLA.c, g = c.getContext('2d', { willReadFrequently: true }); let podpis = null, alfa = null;
  // kłęby na mgle; przy brzegach znikają, żeby nie było widać końca obrazka
  const tlo = document.createElement('canvas'); tlo.width = W; tlo.height = H;
  { const t = tlo.getContext('2d'); t.fillStyle = KOLOR; t.fillRect(0, 0, W, H); let z = 7; const los = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { const r = 50 + los() * 170, x = r + los() * (W - 2 * r), y = r + los() * (H - 2 * r), q = t.createRadialGradient(x, y, 0, x, y, r), j = los() < .6; q.addColorStop(0, j ? 'rgba(74,104,130,.13)' : 'rgba(2,6,10,.20)'); q.addColorStop(1, j ? 'rgba(74,104,130,0)' : 'rgba(2,6,10,0)'); t.fillStyle = q; t.fillRect(x - r, y - r, 2 * r, 2 * r); } }
  function rysuj(slady, klucz) { // slady: tablice punktów [czas, lon, lat, dokładność]
    if (klucz === podpis) return; podpis = klucz; alfa = null;
    g.globalCompositeOperation = 'copy'; g.drawImage(tlo, 0, 0); g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round';
    const p = new Path2D(); for (const s of slady) { let o = null; for (const q of s) { if (q[3] > 80) continue; const [x, y] = px(q[1], q[2]); if (o && q[0] - o[0] < 180000 && Math.hypot(x - o[1], y - o[2]) * MPX < 900) { if (Math.hypot(x - o[1], y - o[2]) < 1.5) continue; p.lineTo(x, y); } else { p.moveTo(x, y); p.lineTo(x + .01, y); } o = [q[0], x, y]; } }
    for (const [r, a] of [[1, .22], [.9, .3], [.8, .4], [.7, .6], [.6, 1]]) { g.lineWidth = 2 * PROMIEN * r / MPX; g.strokeStyle = `rgba(0,0,0,${a})`; g.stroke(p); }
    const z = map.getSource('mgla'); z.play(); z.pause(); map.triggerRepaint();
  }
  const jasno = (lo, la) => { alfa ??= g.getImageData(0, 0, W, H).data; const [x, y] = px(lo, la).map(Math.floor); return x >= 0 && y >= 0 && x < W && y < H && alfa[(y * W + x) * 4 + 3] < 128; };
  const procent = () => { let w = 0, o = 0; for (const p of siec.pistes) if (p.z) for (const s of p.s) for (let i = 1; i < s.length; i++) { const d = Math.hypot((s[i][0] - s[i - 1][0]) * .7, s[i][1] - s[i - 1][1]); w += d; if (jasno((s[i][0] + s[i - 1][0]) / 2, (s[i][1] + s[i - 1][1]) / 2)) o += d; } return 100 * o / w; };
  return { rysuj, jasno, procent };
}
