/* Larrow: films, pause, pointer depth, reveal, wind. No dependencies. */
(() => {
  const doc = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = () => matchMedia('(max-width: 860px) and (orientation: portrait)').matches;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  let paused = store.get('larrow-film') === 'paused';

  /* ---- films ----------------------------------------------------------- */
  // Every <video> carries data-src (16:9) and, for heroes, data-src-phone (9:16). Nothing loads until we say so,
  // so reduced-motion visitors and hidden tabs never download a byte of film; the poster <img> is the first paint.
  const films = [...document.querySelectorAll('[data-film]')].map(box => ({ box, v: box.querySelector('video'), seen: false, near: false }));
  const load = f => {
    if (f.v.dataset.loaded) return;
    const src = (phone() && f.v.dataset.srcPhone) || f.v.dataset.src;
    f.v.preload = 'auto'; f.v.src = src; f.v.dataset.loaded = '1';
    f.v.addEventListener('playing', () => f.box.classList.add('is-playing'), { once: true });
  };
  const want = f => !reduce.matches && !paused && !document.hidden && f.seen;
  const sync = f => {
    if (want(f)) { load(f); const p = f.v.play(); if (p) p.catch(() => {}); }
    else if (f.v.dataset.loaded && !f.v.paused) f.v.pause();
  };
  const syncAll = () => films.forEach(sync);

  const near = new IntersectionObserver(es => es.forEach(e => {
    const f = films.find(x => x.box === e.target);
    if (e.isIntersecting && !reduce.matches) load(f);
  }), { rootMargin: '60% 0px' });
  const vis = new IntersectionObserver(es => es.forEach(e => {
    const f = films.find(x => x.box === e.target);
    f.seen = e.isIntersecting; sync(f);
  }), { threshold: 0.12 });
  films.forEach(f => { if (!f.box.hasAttribute('data-hero')) near.observe(f.box); vis.observe(f.box); });
  document.addEventListener('visibilitychange', syncAll);
  reduce.addEventListener?.('change', syncAll);

  /* ---- pause / play ------------------------------------------------------ */
  const pauseBtn = document.querySelector('[data-pause]');
  const setPauseUi = () => {
    if (!pauseBtn) return;
    pauseBtn.querySelector('.lbl').textContent = paused ? 'Play film' : 'Pause film';
    pauseBtn.querySelector('.i-pause').style.display = paused ? 'none' : '';
    pauseBtn.querySelector('.i-play').style.display = paused ? '' : 'none';
  };
  if (pauseBtn) {
    if (reduce.matches) pauseBtn.hidden = true;
    setPauseUi();
    pauseBtn.addEventListener('click', () => { paused = !paused; store.set('larrow-film', paused ? 'paused' : 'playing'); setPauseUi(); syncAll(); });
  }

  /* ---- pointer depth on the hero film (never scroll-driven) --------------- */
  const hero = document.querySelector('[data-hero]');
  if (hero && matchMedia('(pointer: fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const step = () => {
      x += (tx - x) * 0.06; y += (ty - y) * 0.06;
      hero.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', e => {
      if (reduce.matches) return;
      tx = (e.clientX / innerWidth - 0.5) * -14; ty = (e.clientY / innerHeight - 0.5) * -9;
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
  }

  /* ---- header: clear over the film, glass once the film has scrolled away ---- */
  const bar = document.querySelector('.top'), heroSec = document.querySelector('.hero');
  if (bar && heroSec && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => bar.classList.toggle('is-glass', !e.isIntersecting), { rootMargin: '-68px 0px 0px 0px' }).observe(heroSec);
  }

  /* ---- reveal --------------------------------------------------------------- */
  const rv = document.querySelectorAll('.rv');
  if (reduce.matches || !('IntersectionObserver' in window)) rv.forEach(n => n.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(n => io.observe(n));
  }

  /* ---- wind, synthesised, off by default --------------------------------------- */
  // Brown noise through a slowly wandering band-pass, plus a low bed. Per-page character comes from data-wind on <body>.
  const soundBtn = document.querySelector('[data-sound]');
  let ac = null, out = null, soundOn = false;  // the button names the action (Play wind / Stop wind), so no aria-pressed
  const wind = () => {
    const cfg = (document.body.dataset.wind || '520,0.5,0.22').split(',').map(Number); // centre Hz, gust depth, level
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const len = ac.sampleRate * 4, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; } }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = cfg[0]; bp.Q.value = 0.7;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const gust = ac.createOscillator(); gust.frequency.value = 0.07; const gd = ac.createGain(); gd.gain.value = cfg[0] * cfg[1];
    gust.connect(gd).connect(bp.frequency);
    const amp = ac.createGain(); amp.gain.value = 0.6;
    const sway = ac.createOscillator(); sway.frequency.value = 0.045; const sd = ac.createGain(); sd.gain.value = 0.35;
    sway.connect(sd).connect(amp.gain);
    out = ac.createGain(); out.gain.value = 0;
    src.connect(bp).connect(lp).connect(amp).connect(out).connect(ac.destination);
    src.start(); gust.start(); sway.start();
    out.gain.setTargetAtTime(cfg[2], ac.currentTime, 0.8);
  };
  if (soundBtn) soundBtn.addEventListener('click', () => {
    const on = (soundOn = !soundOn);
    soundBtn.querySelector('.lbl').textContent = on ? 'Stop wind' : 'Play wind';
    if (on) { if (!ac) wind(); else { ac.resume(); out.gain.setTargetAtTime(+(document.body.dataset.wind || '0,0,0.22').split(',')[2], ac.currentTime, 0.8); } }
    else if (ac) { out.gain.setTargetAtTime(0, ac.currentTime, 0.3); setTimeout(() => ac && ac.suspend(), 1200); }
  });
  document.addEventListener('visibilitychange', () => { if (ac && soundOn) document.hidden ? ac.suspend() : ac.resume(); });
})();
