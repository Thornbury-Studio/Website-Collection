/* Mango Umbra: the horizon at totality.
   For a few minutes the sky is dark overhead and a band of sunset light runs all the way round, because the
   edge of the moon's shadow is out past the horizon in every direction. The 360 degree strip is painted in code,
   far to near, each layer lighter and softer the farther away it is (tools/horizon/paint.js), and saved once as
   img/horizon*.webp. Two copies sit side by side in a track that the compositor slides, so turning it costs the
   page nothing; a grain layer over it gives the look of a three-second exposure. Drag, arrow keys, or let it
   turn slowly by itself.
   The cue to turn it is the view itself: the first time it comes into sight it swings a few degrees and settles,
   and a small compass tape under it slides with every turn. No "drag to look around" line.
   Dragging never starts a native drag: the mouse press is cancelled, nothing in the view can be selected, and the
   strips are not draggable. (Before, a double-click selected the strips, and the next drag carried the selected
   images out of the page, where Chrome offered to search them.) */
(() => {
  'use strict';
  const view = document.getElementById('pano');
  if (!view) return;
  const track = view.querySelector('.pano-track'), grainCv = view.querySelector('.pano-grain');
  const tape = view.querySelector('.pc-tape'), win = view.querySelector('.pc-win');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const FILES = [[760, 'img/horizon-sm.webp'], [1150, 'img/horizon.webp']];      // strip heights; each is 6.6 times as wide
  let span = 0, ratio = 6.6, w = 0, h = 0, src = '', lastX = '';
  let off = 0.07, vel = 0, drag = null, running = false, visible = false, last = 0, quietUntil = 0, opened = false;
  let nudgeAt = 0, nudged = false, nudge = 0;
  const U = 26;                                         // compass tape: one step per 22.5 degrees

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
  if (tape) {                                           // three turns of the compass, so the window never runs off the end
    const f = document.createDocumentFragment();
    for (let k = 0; k < 48; k++) { const i = document.createElement('i'); if (k % 2 === 0) i.textContent = DIRS[(k / 2) % 8]; f.appendChild(i); }
    tape.appendChild(f);
  }
  let winW = 0, lastT = '';
  function draw() {
    if (!span) return;
    const o = (((off + nudge) % 1) + 1) % 1, x = (-o * span).toFixed(1);
    if (x !== lastX) { lastX = x; track.style.transform = `translate3d(${x}px, 0, 0)`; }
    if (tape) {
      const centre = ((o + (w / 2) / span) % 1) * 360;
      const t = (winW / 2 - (16 + centre / 22.5 + 0.5) * U).toFixed(1);
      if (t !== lastT) { lastT = t; tape.style.transform = `translate3d(${t}px, 0, 0)`; }
    }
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
      const img = new Image(); img.alt = ''; img.draggable = false; img.src = file;
      try { await img.decode(); } catch { return; }       // no picture: the section stays dark, the words still read
      if (src !== file) return;
      ratio = img.naturalWidth / img.naturalHeight;
      const twin = img.cloneNode(); twin.draggable = false;
      track.replaceChildren(img, twin);
    }
    span = h * ratio; lay(); winW = win ? win.clientWidth : 0; lastT = '';
    if (!opened) { opened = true; off = ((262 / 360 - (w / 2) / span) % 1 + 1) % 1; }      // open facing west: the Nile and el-Qurn
    lastX = ''; draw(); view.classList.add('is-built');
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (nudgeAt) {                                     // the first look: a few degrees one way, back, and settle
      const k = (now - nudgeAt) / 1900;
      nudge = k >= 1 ? 0 : 0.016 * Math.sin(k * Math.PI * 2) * (1 - k) * (1 - k);
      if (k >= 1) nudgeAt = 0;
    }
    if (!drag) {
      const drift = reduce.matches || now < quietUntil ? 0 : 0.0045;           // one slow turn every few minutes
      vel += (drift - vel) * (1 - Math.exp(-dt * 1.6));
      off += vel * dt;
    }
    draw();
    requestAnimationFrame(frame);
  }
  function start() { if (running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(frame); }

  view.addEventListener('dragstart', (e) => e.preventDefault());
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.pointerType === 'mouse') e.preventDefault();  // no text selection and no native image drag from a mouse press
    nudgeAt = 0; off += nudge; nudge = 0;             // stop the first-look swing where it is, no jump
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
  new IntersectionObserver((es) => {
    if (nudged || !es[0].isIntersecting || reduce.matches || view.classList.contains('was-dragged')) return;
    nudged = true; setTimeout(() => { if (!drag && !view.classList.contains('was-dragged')) { nudgeAt = performance.now(); start(); } }, 700);
  }, { threshold: 0.55 }).observe(view);
  document.addEventListener('visibilitychange', () => (document.hidden ? (running = false) : start()));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (w) resize(); }, 150); });
})();
