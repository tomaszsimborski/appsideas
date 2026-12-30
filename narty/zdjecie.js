// Zdjęcie do profilu: wybór z telefonu, przesuwanie i przybliżanie w kółku, wynik to JPEG 224 px bez danych EXIF (np. bez miejsca zrobienia).
const BOK = 224, LIMIT = 30000;
export function kadrownik({ plotno, suwak, zmiana }) {
  let zr = null, z = 1, x = 0, y = 0; const palce = new Map(), g = plotno.getContext('2d');
  const rysuj = (c, w) => { const s = w / Math.min(zr.width, zr.height) * z, a = zr.width * s, b = zr.height * s; c.imageSmoothingQuality = 'high'; c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.drawImage(zr, (w - a) / 2 + x * w, (w - b) / 2 + y * w, a, b); };
  const odsw = () => { if (!zr) return; const m = Math.min(zr.width, zr.height), gx = (zr.width / m * z - 1) / 2, gy = (zr.height / m * z - 1) / 2; x = Math.max(-gx, Math.min(gx, x)); y = Math.max(-gy, Math.min(gy, y)); rysuj(g, plotno.width); };
  const zoom = n => { const s = z; z = Math.max(1, Math.min(4, n)); x *= z / s; y *= z / s; suwak.value = z; odsw(); };
  suwak.oninput = () => zoom(+suwak.value);
  const rozstaw = () => { const [a, b] = [...palce.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  plotno.onpointerdown = e => { if (!zr) return; plotno.setPointerCapture(e.pointerId); palce.set(e.pointerId, [e.clientX, e.clientY]); };
  plotno.onpointermove = e => {
    const p = palce.get(e.pointerId); if (!p) return; const w = plotno.clientWidth, dwa = palce.size === 2, r = dwa && rozstaw(), n = palce.size;
    x += (e.clientX - p[0]) / w / n; y += (e.clientY - p[1]) / w / n; palce.set(e.pointerId, [e.clientX, e.clientY]); if (dwa && r > 10) zoom(z * rozstaw() / r); else odsw();
  };
  plotno.onpointerup = plotno.onpointercancel = e => palce.delete(e.pointerId);
  return {
    async wczytaj(plik) { // duże zdjęcie najpierw zmniejszamy, żeby telefon nie trzymał go w pamięci
      const u = URL.createObjectURL(plik), i = new Image(); try { i.src = u; await i.decode(); if (!i.naturalWidth) throw 0; const s = Math.min(1, 1200 / Math.min(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); zr = c; } finally { URL.revokeObjectURL(u); }
      z = 1; x = y = 0; suwak.value = 1; odsw(); zmiana();
    },
    jest: () => !!zr,
    wynik() { const c = document.createElement('canvas'); c.width = c.height = BOK; rysuj(c.getContext('2d'), BOK); for (const q of [.86, .75, .6, .45, .3]) { const d = c.toDataURL('image/jpeg', q).split(',')[1]; if (d.length * .75 <= LIMIT) return d; } throw Error('zle_zdjecie'); },
  };
}
