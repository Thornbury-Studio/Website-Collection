/* Mango Umbra: the horizon at totality.
   For a few minutes the sky is dark overhead and a band of sunset light runs all the way round, because the
   edge of the moon's shadow is out past the horizon in every direction. The 360 degree strip is painted in code,
   far to near, each layer lighter and softer the farther away it is (tools/horizon/paint.js), and saved once as
   img/horizon*.webp. Two copies sit side by side in a track that the compositor slides, so turning it costs the
   page nothing; a grain layer over it gives the look of a three-second exposure. Drag, arrow keys, or let it
   turn slowly by itself. */
(() => {
  'use strict';
  const view = document.getElementById('pano');
  if (!view) return;
  const track = view.querySelector('.pano-track'), grainCv = view.querySelector('.pano-grain');
  const degEl = document.getElementById('pano-deg');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const FILES = [[760, 'img/horizon-sm.webp'], [1150, 'img/horizon.webp']];      // strip heights; each is 6.6 times as wide
  let span = 0, ratio = 6.6, w = 0, h = 0, src = '', lastX = '';
  let off = 0.07, vel = 0, drag = null, running = false, visible = false, last = 0, quietUntil = 0, opened = false;

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function lay() {                                      // film grain, a little brighter in places, never darker
    const k = Math.min(window.devicePixelRatio || 1, 2), T = 256, tile = document.createElement('canvas');
    tile.width = tile.height = T;
    const tg = tile.getContext('2d'), id = tg.createImageData(T, T), rn = rng(3);
    for (let i = 0; i < id.data.length; i += 4) { const v = rn() * rn() * 21; id.data[i] = v; id.data[i + 1] = v * 0.88; id.data[i + 2] = v * 0.92; id.data[i + 3] = 255; }
    tg.putImageData(id, 0, 0);
    grainCv.width = Math.round(w * k); grainCv.height = Math.round(h * k);
    const g = grainCv.getContext('2d'); g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, grainCv.width, grainCv.height);
  }

  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  let lastDir = '';
  function draw() {
    if (!span) return;
    const o = ((off % 1) + 1) % 1, x = (-o * span).toFixed(1);
    if (x !== lastX) { lastX = x; track.style.transform = `translate3d(${x}px, 0, 0)`; }
    const centre = ((o + (w / 2) / span) % 1) * 360;
    const d = DIRS[Math.round(centre / 45) % 8];
    if (d !== lastDir && degEl) { lastDir = d; degEl.textContent = d; }
  }

  async function resize() {
    const b = view.getBoundingClientRect();
    const nw = Math.round(b.width), nh = Math.round(b.height);
    if (nw === w && nh === h) return;
    w = nw; h = nh;
    const H = h * Math.min(window.devicePixelRatio || 1, 2);
    const [, file] = FILES.find(([fh]) => fh >= H * 0.95) || FILES[FILES.length - 1];
    if (file !== src) {
      src = file;
      const img = new Image(); img.alt = ''; img.src = file;
      try { await img.decode(); } catch { return; }       // no picture: the section stays dark, the words still read
      if (src !== file) return;
      ratio = img.naturalWidth / img.naturalHeight;
      track.replaceChildren(img, img.cloneNode());
    }
    span = h * ratio; lay();
    if (!opened) { opened = true; off = ((262 / 360 - (w / 2) / span) % 1 + 1) % 1; }      // open facing west: the Nile and el-Qurn
    lastX = ''; draw(); view.classList.add('is-built');
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!drag) {
      const drift = reduce.matches || now < quietUntil ? 0 : 0.0045;           // one slow turn every few minutes
      vel += (drift - vel) * (1 - Math.exp(-dt * 1.6));
      off += vel * dt;
    }
    draw();
    requestAnimationFrame(frame);
  }
  function start() { if (running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(frame); }

  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, off, t: performance.now(), v: 0, axis: e.pointerType === 'mouse' ? 'x' : null, id: e.pointerId };
    if (drag.axis) { view.setPointerCapture(e.pointerId); view.classList.add('is-drag'); }
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) {                                  // touch: a sideways swipe turns, an upright one scrolls the page
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      drag.axis = 'x'; view.setPointerCapture(drag.id); view.classList.add('is-drag');
    }
    const n = drag.off - dx / span, now = performance.now(), dts = Math.max(0.001, (now - drag.t) / 1000);
    drag.v = (n - off) / dts * 0.5 + drag.v * 0.5; drag.t = now; off = n;
    view.classList.add('was-dragged'); if (!running) draw();
  });
  const end = () => { if (!drag) return; vel = reduce.matches ? 0 : Math.max(-0.25, Math.min(0.25, drag.v)); drag = null; quietUntil = performance.now() + 2500; view.classList.remove('is-drag'); };
  view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
  view.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); const step = (e.key === 'ArrowLeft' ? -1 : 1) * 0.025;
    if (reduce.matches || !running) { off += step; draw(); } else { vel = step * 4; }
    quietUntil = performance.now() + 2500; view.classList.add('was-dragged');
  });

  // fetched and decoded once the page has loaded, well before anyone scrolls this far
  const early = () => setTimeout(() => { if (!w) resize(); }, 300);
  document.readyState === 'complete' ? early() : window.addEventListener('load', early, { once: true });
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible) resize();
    visible ? start() : (running = false);
  }, { rootMargin: '1000px 0px' }).observe(view);
  document.addEventListener('visibilitychange', () => (document.hidden ? (running = false) : start()));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (w) resize(); }, 150); });
})();
