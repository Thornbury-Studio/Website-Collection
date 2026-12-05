// Dappled light for the Shade OS sections: pinhole pictures of the bitten sun, thrown by gaps in the leaves and
// moving in a slow wind. Crescent sprites are drawn once per phase, then stamped onto a 2D canvas each frame.
// The page's eclipse ticker sends 'shade:phase' events: the crescents thin as totality nears and go out during it.
// Still for reduced motion; drawn only while the section is on screen.
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOON = [-0.62, 0.78], PH = 16, P0 = 0.55;

  function sprite(p, size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), m = size / 2, R = size * 0.42;
    const gr = x.createRadialGradient(m, m, 0, m, m, R);
    gr.addColorStop(0, 'rgba(255,250,236,1)'); gr.addColorStop(0.8, 'rgba(255,238,196,1)'); gr.addColorStop(1, 'rgba(255,212,146,0.92)');
    x.fillStyle = gr; x.beginPath(); x.arc(m, m, R, 0, Math.PI * 2); x.fill();
    const d = 2 * R * (1 - p);
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(m + MOON[0] * d, m + MOON[1] * d, R * 1.035, 0, Math.PI * 2); x.fill();
    return c;
  }
  // sharp sprites for most spots, tiny ones (upscaled, so blurred) for the few from high, wide gaps
  const sharp = [], soft = [];
  for (let i = 0; i < PH; i++) { const p = P0 + (1 - P0) * i / (PH - 1); sharp.push(sprite(p, 72)); soft.push(sprite(p, 14)); }

  document.querySelectorAll('canvas.dapple').forEach((cv) => {
    const sec = cv.parentElement, g = cv.getContext('2d');
    if (!g) return;
    let W = 0, H = 0, dpr = 1, spots = [], glows = [], on = false, raf = 0;
    let phase = 0.7, target = 0.7, light = 1, tLight = 1;

    function layout() {
      const b = sec.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = b.width; H = b.height;
      cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
      const wide = W >= 900, side = sec.dataset.light === 'right' ? 1 : 0;
      let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      spots = []; glows = [];
      const scale = W < 600 ? 0.7 : 1, n = Math.round((W * H) / 120000) + 4;
      for (let c = 0; c < n; c++) {
        // canopy gaps cluster on the phone's side; the words stay in the shade
        const cx = wide ? (side ? W * (0.4 + r() * 0.62) : W * (r() * 0.62 - 0.02)) : r() * W;
        const cy = wide ? r() * H : H * (0.4 + r() * 0.62);      // stacked: the phone sits under the words
        const hgt = 0.6 + r() * 0.8, count = 3 + Math.floor(r() * 9), spread = (60 + r() * 140) * scale, ph = r() * 6.283;
        glows.push({ x: cx, y: cy, r: spread * 1.5, a: 0.1 + r() * 0.1 });
        for (let i = 0; i < count; i++) {
          const a = r() * 6.283, d = Math.sqrt(r()) * spread, big = r() < 0.05;
          spots.push({
            x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.8,
            r: (big ? 60 : 34) * hgt * (0.85 + r() * 0.35) * scale, soft: big,
            a: big ? 0.22 + r() * 0.18 : (r() < 0.16 ? 1 : 0.42 + r() * 0.36),
            ph: ph + r() * 0.5, amp: 1.2 + r() * 3.2
          });
        }
      }
    }
    function draw(t) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      if (light < 0.01) return;
      g.globalCompositeOperation = 'lighter';
      for (const o of glows) {   // the warm haze each gap in the canopy throws round its crescents
        const gr = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        gr.addColorStop(0, `rgba(255,186,96,${o.a * light})`); gr.addColorStop(1, 'rgba(255,186,96,0)');
        g.fillStyle = gr; g.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
      }
      const k = Math.round((Math.min(Math.max(phase, P0), 1) - P0) / (1 - P0) * (PH - 1)), tt = t / 1000;
      for (const s of spots) {
        const w = Math.sin(tt * 0.55 + s.ph) * s.amp + Math.sin(tt * 1.6 + s.ph * 2.3) * s.amp * 0.3;
        g.globalAlpha = Math.min(1, s.a * (0.86 + 0.14 * Math.sin(tt * 0.8 + s.ph * 3.1)) * light);
        g.drawImage((s.soft ? soft : sharp)[k], s.x + w - s.r, s.y + w * 0.6 - s.r, s.r * 2, s.r * 2);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    function frame(t) {
      raf = 0;
      if (!on) return;
      phase += (target - phase) * 0.05; light += (tLight - light) * 0.045;
      draw(t);
      raf = requestAnimationFrame(frame);
    }
    layout(); draw(0);
    new ResizeObserver(() => { layout(); draw(performance.now()); }).observe(sec);
    sec.addEventListener('shade:phase', (e) => { target = e.detail.p; tLight = e.detail.light; });
    if (reduce) return;
    new IntersectionObserver((es) => {
      on = es[0].isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: '80px 0px' }).observe(sec);
  });
})();
