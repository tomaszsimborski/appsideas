(() => {
  const root = document.documentElement;
  const header = document.querySelector('header');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- Napisy pocięte na literki ----------
  for (const el of document.querySelectorAll('[data-letters]')) {
    const text = el.textContent;
    el.replaceChildren();
    const sr = document.createElement('span');
    sr.textContent = text;
    sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    el.append(sr);
    text.split(' ').forEach((word, i) => {
      if (i) el.append(' ');
      const w = document.createElement('span');
      w.className = 'word';
      w.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        const l = document.createElement('span');
        l.className = 'l';
        l.textContent = ch;
        // „to masz” zamienia się w „ToMasz”: małe t i m czekają, aż spadną na nie duże.
        if (word === 'ToMasz' && (ch === 'T' || ch === 'M')) {
          l.classList.add('big');
          const s = document.createElement('span');
          s.className = 'small';
          s.textContent = ch.toLowerCase();
          l.append(s);
        }
        w.append(l);
      }
      el.append(w);
    });
  }
  const title = [...document.querySelectorAll('h1 .l')];
  const motto = [...document.querySelectorAll('.motto .l')];
  const bigs = [...document.querySelectorAll('.l.big')];

  // ---------- Spadanie: grawitacja, odbicia i zgniecenie przy lądowaniu ----------
  function fallFrames(height, size, tilt, bounce) {
    const dt = 1 / 60, g = 5200 * Math.max(.7, innerHeight / 820), frames = [];
    let y = -height, v = 0, rot = tilt, squash = 0, hits = 0, land = 0;
    for (let t = 0; t < 2.4; t += dt) {
      v += g * dt; y += v * dt;
      if (y >= 0) {
        y = 0; hits++;
        if (hits === 1) land = frames.length;
        squash = Math.min(.34, v / 9000); tilt *= -.28;
        v = hits > 3 || v < 160 ? 0 : -v * bounce;
      }
      rot += (tilt * (y < 0 ? 1 : 0) - rot) * (hits ? .2 : .02);
      frames.push({ transform: `translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${(1 + squash * .6).toFixed(3)}, ${(1 - squash).toFixed(3)})` });
      squash *= .8;
      if (hits && !v && squash < .004 && Math.abs(rot) < .1) break;
    }
    frames.push({ transform: 'none' });
    return { frames, duration: frames.length * 1000 / 60, land: land * 1000 / 60 };
  }
  function drop(el, delay, tilt = rnd(-70, 70)) {
    const r = el.getBoundingClientRect();
    const f = fallFrames(r.bottom + rnd(20, 160), r.height, tilt, rnd(.26, .4));
    el.style.transformOrigin = '50% 82%';
    const a = el.animate(f.frames, { duration: f.duration, delay, fill: 'backwards' });
    return { done: a.finished, land: delay + f.land };
  }
  const hop = (el, h, delay = 0) => {
    el.style.transformOrigin = '50% 82%';
    return el.animate([
      { transform: 'none', easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translateY(${-h}em) rotate(${rnd(-12, 12)}deg)`, easing: 'cubic-bezier(.6,0,.8,.4)', offset: .45 },
      { transform: 'scale(1.12,.84)', offset: .78 },
      { transform: 'none' },
    ], { duration: 430, delay });
  };

  // ---------- Scena ----------
  let run = 0, leaving = false;
  async function intro() {
    const me = ++run;
    leaving = false;
    root.className = 'intro';
    header.classList.remove('ready');
    scrollTo(0, 0);
    await Promise.race([document.fonts.load('40px Dela', 'Studio'), wait(1500)]).catch(() => {});
    if (me !== run || leaving) return;

    const shuffled = title.map((l) => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const falls = shuffled.map((l, i) => drop(l, i * 62));
    const start = 62 * title.length + 260;
    // Litera T i M wchodzą najpierw jako małe; duża jest jeszcze niewidoczna.
    for (const b of bigs) b.style.color = 'transparent';
    falls.push(...motto.map((l, i) => drop(l, start + i * 48, rnd(-40, 40))));
    header.classList.add('ready');
    await wait(Math.max(...falls.map((f) => f.land)) + 620);
    let last;
    for (const b of bigs) {
      if (me !== run || leaving) return;
      const small = b.querySelector('.small');
      // Duża litera spada osobno, żeby mała została na miejscu do chwili zderzenia.
      const ghost = document.createElement('span');
      ghost.textContent = b.firstChild.textContent;
      ghost.style.cssText = 'position:absolute;left:0;top:0;color:var(--red)';
      b.append(ghost);
      const f = drop(ghost, 0, rnd(-25, 25));
      await wait(f.land);
      if (me !== run || leaving) return;
      small.animate([{ transform: 'none' }, { transform: 'scale(1.7,.08)' }], { duration: 70, fill: 'forwards' });
      setTimeout(() => { small.style.visibility = 'hidden'; }, 70);
      const at = motto.indexOf(b);
      motto.forEach((l, i) => { if (l !== b && !bigs.includes(l)) hop(l, .34 / (1 + Math.abs(i - at) * .35), Math.abs(i - at) * 22); });
      // Druga litera rusza, zanim pierwsza się uspokoi.
      last = f.done.then(() => { if (me === run && !leaving) { b.style.color = ''; ghost.remove(); } }, () => {});
      await wait(180);
    }
    await Promise.race([last, wait(600)]);
    await wait(350);
    if (me === run && !leaving) leave(true);
  }

  function leave(fly) {
    if (leaving || !root.classList.contains('intro')) return;
    leaving = true;
    const all = [...title, ...motto];
    header.classList.add('ready');
    for (const b of bigs) { b.style.color = ''; b.querySelectorAll('span:not(.small)').forEach((g) => g.remove()); }
    const from = all.map((l) => l.getBoundingClientRect());
    for (const l of all) l.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    root.className = '';
    bigs.forEach((b) => { b.querySelector('.small').style.visibility = ''; });
    // Każda literka sama leci ze sceny na swoje miejsce w nagłówku.
    all.forEach((l, i) => {
      const to = l.getBoundingClientRect();
      const a = from[i];
      l.style.transformOrigin = '0 0';
      l.animate([
        { transform: `translate(${a.left - to.left}px, ${a.top - to.top}px) scale(${a.width / to.width}, ${a.height / to.height})` },
        { transform: 'none' },
      ], { duration: fly ? 720 : 380, delay: fly ? i * 9 : 0, easing: 'cubic-bezier(.65,0,.12,1)', fill: 'backwards' });
    });
    const base = fly ? 420 : 120;
    document.querySelectorAll('main h2, .tile, .series-head').forEach((el, i) => {
      el.animate([{ opacity: 0, transform: 'translateY(70px)' }, { opacity: 1, transform: 'none' }],
        { duration: 620, delay: base + Math.min(i, 8) * 65, easing: 'cubic-bezier(.16,.9,.3,1)', fill: 'backwards' });
    });
    document.querySelectorAll('.series, .apps, footer').forEach((el) => {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: base, fill: 'backwards' });
    });
  }

  addEventListener('pointerdown', () => leave(false));
  addEventListener('keydown', (e) => { if (['Escape', 'Enter', ' '].includes(e.key) && root.classList.contains('intro')) { e.preventDefault(); leave(false); } });
  document.querySelector('.skip').addEventListener('click', () => leave(false));

  // W menu literki podskakują po dotknięciu.
  if (!reduced) for (const l of [...title, ...motto]) l.addEventListener('pointerdown', () => { if (!root.classList.contains('intro')) hop(l, .5); });
  const replay = document.getElementById('replay');
  replay.hidden = reduced;
  replay.addEventListener('click', intro);
  if (root.classList.contains('intro')) intro();

  // ---------- Zapis na ekranie, kroki zależne od systemu ----------
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1);
  const kind = /; wv\)|FBA[NV]|FB_IAB|Instagram|Messenger/i.test(ua) ? 'app' : /SamsungBrowser/i.test(ua) ? 'samsung' : android ? 'chrome' : ios ? 'ios' : 'inne';
  const last = 'Otwórz studio ikoną „Studio” na ekranie.';
  const STEPS = {
    ios: ['W Safari dotknij ikony udostępniania, czyli kwadratu ze strzałką w górę.', 'Wybierz „Do ekranu początkowego”.', 'Potwierdź przyciskiem „Dodaj”.', last],
    chrome: ['Dotknij trzech kropek w prawym górnym rogu.', 'Wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.', 'Potwierdź.', last],
    samsung: ['Dotknij menu z trzema kreskami na dole ekranu.', 'Wybierz „Dodaj stronę do”, a potem „Ekran startowy”.', 'Potwierdź.', last],
    app: ['Ta strona jest otwarta wewnątrz innej aplikacji. Otwórz menu w rogu ekranu.', 'Wybierz „Otwórz w przeglądarce”.', 'Tam dotknij tego przycisku jeszcze raz, a zobaczysz dalsze kroki.'],
    inne: ['Otwórz menu przeglądarki.', 'Wybierz „Zainstaluj”, „Dodaj do Docka” albo „Utwórz skrót”.', last],
  };
  const installBtn = document.getElementById('install');
  const now = document.getElementById('install-now');
  const how = document.getElementById('how');
  how.querySelector('ol').append(...STEPS[kind].map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  installBtn.hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  installBtn.addEventListener('click', () => how.showModal());
  how.addEventListener('click', (e) => { if (e.target === how) how.close(); });
  let prompt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; now.hidden = false; });
  addEventListener('appinstalled', () => { installBtn.hidden = true; how.close(); });
  now.addEventListener('click', () => { const p = prompt; prompt = null; now.hidden = true; if (p) p.prompt(); });
})();
