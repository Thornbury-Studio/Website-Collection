/* Mango Umbra: the horizon at totality.
   For a few minutes the sky is dark overhead and a band of sunset light runs all the way round, because the
   edge of the moon's shadow is out past the horizon in every direction. The 360 degree strip is painted once into
   an offscreen canvas, far to near, each layer lighter and softer the farther away it is: the sky and its clouds,
   low hills all round, the Theban hills over the river, the far bank and Karnak, the Nile holding the glow upside
   down, then the near trees, roofs, reeds and people. Last, what the photograph itself adds: halation round the
   bright band and the grain of a three-second exposure. Drag, arrow keys, or let it turn slowly by itself. */
(() => {
  'use strict';
  const view = document.getElementById('pano');
  if (!view) return;
  const cv = view.querySelector('canvas'), ctx = cv.getContext('2d', { alpha: false });
  const degEl = document.getElementById('pano-deg');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let strip = null, SW = 0, SH = 0, dpr = 1, w = 0, h = 0;
  let off = 0.07, vel = 0, drag = null, running = false, visible = false, last = 0, quietUntil = 0, built = false;

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function build() {
    const TAU = Math.PI * 2, r = rng(23);
    SH = Math.round(h * dpr); SW = Math.max(Math.round(SH * 6.6), Math.round(w * dpr * 2));
    const hy = Math.round(SH * 0.74), U = SH / 100, M = Math.ceil(U * 34), px = dpr;   // horizon line; U = 1% of the strip height
    strip = document.createElement('canvas'); strip.width = SW; strip.height = SH;
    const g = strip.getContext('2d');
    // each layer is drawn on a work canvas whose margins carry the wrap, then laid on the strip, softened by its distance
    const work = document.createElement('canvas'); work.width = SW + 2 * M; work.height = SH;
    const c = work.getContext('2d'); c.translate(M, 0);
    const put = (blur, op) => {
      g.save(); if (op) g.globalCompositeOperation = op;
      if (blur) g.filter = `blur(${(blur * px).toFixed(2)}px)`;
      g.drawImage(work, -M, 0); g.restore();
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, work.width, SH); c.restore();
    };
    const each = (x, fn) => { fn(x); if (x < M) fn(x + SW); if (x > SW - M) fn(x - SW); };       // near either end: drawn in both margins
    const thrice = (x, fn) => { fn(x - SW); fn(x); fn(x + SW); };
    // periodic fractal noise: whole cycles per 360 degrees, so every profile meets itself
    const fbm = (seed, k0, oct, H) => {
      const rr = rng(seed), T = []; let k = k0, a = 1, n = 0;
      for (let i = 0; i < oct; i++) { T.push(Math.max(1, Math.round(k)), a, rr() * TAU); n += a; k *= 2.03; a *= Math.pow(2.03, -H); }
      return (x) => { let s = 0; for (let i = 0; i < T.length; i += 3) s += T[i + 1] * Math.sin(TAU * T[i] * x / SW + T[i + 2]); return s / n; };
    };
    const skyline = (fn, x0 = -M, x1 = SW + M) => {
      c.beginPath(); c.moveTo(x0, SH);
      for (let x = x0; x <= x1; x += 2) c.lineTo(x, fn(x));
      c.lineTo(x1, SH); c.closePath();
    };
    const vgrad = (y0, y1, c0, c1) => { const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };

    // ---- the sky: near black overhead, plum, rust, then the bright band on the horizon
    const sky = g.createLinearGradient(0, 0, 0, hy);
    [[0, '#07050a'], [0.3, '#110b14'], [0.5, '#22121c'], [0.65, '#43202a'], [0.77, '#83383a'], [0.87, '#c96a45'], [0.94, '#eea062'], [0.985, '#ffca88'], [1, '#ffd79a']]
      .forEach(([s, col]) => sky.addColorStop(s, col));
    g.fillStyle = sky; g.fillRect(0, 0, SW, SH);
    // the band is brighter where the shadow's edge is farther away, dimmer where it is near
    const rb = rng(4), patch = (cx, rad, rgba) => thrice(cx, (X) => {
      c.save(); c.translate(X, hy); c.scale(1, 0.28);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, rgba(1)); gr.addColorStop(1, rgba(0));
      c.fillStyle = gr; c.fillRect(-rad, -rad, rad * 2, rad); c.restore();
    });
    for (let i = 0; i < 5; i++) { const a = 0.14 + rb() * 0.16; patch(rb() * SW, SW * (0.05 + rb() * 0.08), (k) => `rgba(255, 196, 124, ${a * k})`); }
    put(0, 'screen');
    for (let i = 0; i < 4; i++) { const a = 0.22 + rb() * 0.22; patch(rb() * SW, SW * (0.04 + rb() * 0.06), (k) => `rgba(22, 9, 16, ${a * k})`); }
    put(0, 'multiply');
    // thin cloud bars across the band, dark on top and lit from underneath
    const rc = rng(12), clouds = [];
    for (let i = 0; i < 12; i++) {
      const cx = rc() * SW, len = SW * (0.012 + rc() * 0.04), y = hy - U * (5 + rc() * 15), th = U * (0.18 + rc() * 0.4), a = 0.3 + rc() * 0.35, parts = [];
      for (let j = 0; j < 5; j++) parts.push([(rc() - 0.5) * len * 0.7, (rc() - 0.5) * th * 1.2, len * (0.22 + rc() * 0.3), th * (0.5 + rc() * 0.6)]);
      clouds.push([cx, y, a, parts]);
    }
    for (const lit of [0, 1]) for (const [cx, y, a, parts] of clouds) thrice(cx, (X) => {
      c.fillStyle = lit ? `rgba(255, 170, 110, ${a * 0.32})` : `rgba(40, 17, 25, ${a})`;
      for (const [dx, dy, lx, ly] of parts) { c.beginPath(); c.ellipse(X + dx + (lit ? lx * 0.05 : 0), y + dy + (lit ? ly * 0.6 : 0), lit ? lx * 0.8 : lx, lit ? ly * 0.4 : ly, 0, 0, TAU); c.fill(); }
    });
    put(3);
    // a few stars, and two planets
    for (let i = 0; i < 26; i++) { const x = r() * SW, y = r() * hy * 0.5, s = Math.max(1, px * (0.7 + r() * 0.6)); g.fillStyle = `rgba(255, 244, 228, ${0.12 + r() * 0.4})`; g.fillRect(x, y, s, s); }
    for (const [x, y] of [[0.18, 0.22], [0.64, 0.16]]) { const gr = g.createRadialGradient(x * SW, y * SH, 0, x * SW, y * SH, U * 0.7); gr.addColorStop(0, 'rgba(255, 250, 238, 0.95)'); gr.addColorStop(1, 'rgba(255, 250, 238, 0)'); g.fillStyle = gr; g.fillRect(x * SW - U, y * SH - U, 2 * U, 2 * U); }

    // ---- low hills all round, far off in the haze: lightest and softest
    const fA = fbm(31, 3, 9, 0.72);
    skyline((x) => hy + U * 0.3 - U * (0.6 + 1.2 * (0.5 + 0.5 * fA(x))));
    c.fillStyle = vgrad(hy - U * 2.2, hy + U * 0.3, '#5a292e', '#7c3b34'); c.fill();
    put(2.4);
    // ---- the Theban hills over the west bank: a long cliff-topped ridge, with el-Qurn rising to a natural pyramid
    const t0 = 0.56 * SW, t1 = 0.95 * SW, qx = 0.745 * SW, fT = fbm(57, 20, 10, 0.6), fT2 = fbm(58, 3, 3, 1);
    const hills = (x) => {
      const t = (x - t0) / (t1 - t0); if (t <= 0 || t >= 1) return 0;
      const ends = Math.pow(Math.min(1, t / 0.13, (1 - t) / 0.1), 0.7), q = Math.max(0, 1 - Math.abs(x - qx) / (U * 15));
      return U * (4.6 + 1.4 * fT2(x) + 0.9 * fT(x) + 6.2 * Math.pow(q, 1.3)) * ends;
    };
    skyline((x) => hy + U * 0.4 - hills(x), t0 - U * 2, t1 + U * 2);
    c.fillStyle = vgrad(hy - U * 12, hy + U * 0.4, '#31161e', '#4c2228'); c.fill();
    put(1.7);

    // ---- palms: a leaning trunk and a ragged crown of fronds (used near and far)
    const palm = (X, base, Ht, col, rr) => {
      const lean = (rr() - 0.5) * 0.5 * Ht, tx = X + lean, ty = base - Ht, fine = Ht > U * 9;
      c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
      c.beginPath(); c.moveTo(X - Ht * 0.024, base); c.quadraticCurveTo(X + lean * 0.2, base - Ht * 0.5, tx - Ht * 0.011, ty);
      c.lineTo(tx + Ht * 0.011, ty); c.quadraticCurveTo(X + lean * 0.2 + Ht * 0.03, base - Ht * 0.5, X + Ht * 0.024, base); c.fill();
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI / 2 + (i - 5) * 0.33 + (rr() - 0.5) * 0.25, L = Ht * (0.26 + rr() * 0.12);
        const ex = tx + Math.cos(a) * L, ey = ty + Math.abs(Math.cos(a)) * L * 0.55 - Math.max(0, -Math.sin(a)) * L * 0.2;
        const mx = tx + Math.cos(a) * L * 0.55, my = ty - L * 0.24 * (1 - Math.abs(Math.cos(a)) * 0.4);
        c.lineWidth = Math.max(px * 0.6, Ht * 0.008); c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
        c.lineWidth = Math.max(px * 0.5, Ht * 0.0032); c.beginPath();
        for (let t = 0.1; t < 1; t += fine ? 0.045 : 0.09) {
          const qx2 = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * mx + t * t * ex, qy2 = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * my + t * t * ey;
          const dx = 2 * (1 - t) * (mx - tx) + 2 * t * (ex - mx), dy = 2 * (1 - t) * (my - ty) + 2 * t * (ey - my), dl = Math.hypot(dx, dy) || 1;
          const nx = -dy / dl, ny = dx / dl, ll = L * 0.17 * (1 - t * 0.55) * (0.75 + rr() * 0.5);
          c.moveTo(qx2, qy2); c.lineTo(qx2 + (nx * 0.7 + dx / dl * 0.5) * ll, qy2 + (ny * 0.7 + dy / dl * 0.5) * ll + ll * 0.35);
          c.moveTo(qx2, qy2); c.lineTo(qx2 + (-nx * 0.7 + dx / dl * 0.5) * ll, qy2 + (-ny * 0.7 + dy / dl * 0.5) * ll + ll * 0.35);
        }
        c.stroke();
      }
    };

    // ---- the far bank: a tree line with palms standing out of it, lower across the river; Karnak to the east-north-east
    const n0 = 0.585 * SW, n1 = 0.915 * SW;                          // the Nile, to the west
    const across = (x) => { const t = (x - n0) / (n1 - n0); return t > 0 && t < 1 ? Math.pow(Math.sin(Math.PI * t), 0.6) : 0; };
    const fM = fbm(77, 60, 8, 0.5), fM2 = fbm(78, 7, 5, 0.8);
    skyline((x) => hy + U * 0.45 - U * (1.2 + 0.6 * fM2(x) + 1.6 * Math.abs(fM(x))) * (1 - 0.5 * across(x)));
    c.fillStyle = vgrad(hy - U * 4, hy + U * 0.5, '#200e16', '#2c141c'); c.fill();
    for (let i = 0; i < 46; i++) {
      const x = r() * SW, s = 1 - 0.5 * across(x), ht = U * (3.2 + r() * 3) * s, seed = 100 + i;
      each(x, (X) => palm(X, hy + U * 0.3, ht, '#200e16', rng(seed)));
    }
    const kx = 0.205 * SW, kb = hy + U * 0.3, kr = rng(33);
    c.fillStyle = '#1c0b13';
    for (const sd of [-1, 1]) {                                        // the first pylon: two towers, the top never finished
      const cx0 = kx + sd * U * 3.4, hh = U * (6.8 + (sd > 0 ? 0.6 : 0));
      c.beginPath(); c.moveTo(cx0 - U * 2.6, kb); c.lineTo(cx0 - U * 1.95, kb - hh);
      for (let t = 0; t <= 1.001; t += 0.05) c.lineTo(cx0 - U * 1.95 + t * U * 3.9, kb - hh - U * (0.25 * Math.sin(t * 7 + sd) + kr() * 0.2));
      c.lineTo(cx0 + U * 2.6, kb); c.closePath(); c.fill();
    }
    c.fillRect(kx - U * 1.0, kb - U * 4.4, U * 2.0, U * 4.4);
    const ob = kx - U * 8.5;                                           // an obelisk in front of it
    c.beginPath(); c.moveTo(ob - U * 0.5, kb); c.lineTo(ob - U * 0.34, kb - U * 9.2); c.lineTo(ob, kb - U * 10.1); c.lineTo(ob + U * 0.34, kb - U * 9.2); c.lineTo(ob + U * 0.5, kb); c.fill();
    put(1.1);
    // ---- the ground, near black, a little lifted by the glow in the distance
    c.fillStyle = vgrad(hy, SH, '#140a0d', '#020102'); c.fillRect(-M, hy + U * 0.4, SW + 2 * M, SH);
    put(0.8);

    // ---- the Nile holds everything above it upside down, broken into slivers by the ripples
    const wTop = hy + U * 0.5, fW = fbm(91, 40, 6, 0.6);
    const wBot = (x) => wTop + U * (8.5 * across(x) + 0.7 * fW(x) * across(x));
    const Hr = Math.ceil(U * 12), rx0 = Math.floor(n0), rw0 = Math.ceil(n1 - n0);
    const ref = document.createElement('canvas'); ref.width = rw0; ref.height = Hr;
    const rf = ref.getContext('2d'); rf.translate(0, Hr); rf.scale(1, -1); rf.drawImage(strip, rx0, wTop - Hr, rw0, Hr, 0, 0, rw0, Hr);
    c.save(); c.beginPath(); c.moveTo(n0, wTop);
    for (let x = n0; x <= n1; x += 2) c.lineTo(x, Math.max(wTop, wBot(x)));
    c.lineTo(n1, wTop); c.closePath(); c.clip();
    const rw = rng(8);
    for (let y = wTop; y < wTop + U * 10;) {
      const d = (y - wTop) / U, hh = Math.max(1, U * (0.1 + d * 0.06)), dx = (rw() - 0.5) * U * (0.2 + d * 0.3);
      c.globalAlpha = Math.max(0.3, 0.85 - d * 0.05);
      c.drawImage(ref, 0, Math.min(Hr - 1, y - wTop), rw0, hh, rx0 + dx, y, rw0, hh);
      y += hh;
    }
    c.globalAlpha = 1;
    c.fillStyle = vgrad(wTop, wTop + U * 9, 'rgba(16, 8, 11, 0.15)', 'rgba(6, 3, 5, 0.8)'); c.fillRect(n0, wTop, n1 - n0, U * 10);
    for (let i = 0; i < 240; i++) {
      const d = Math.pow(rw(), 1.4) * 9, y = wTop + d * U, x = n0 + rw() * (n1 - n0), len = U * (0.6 + rw() * 3.5) * (1 + d * 0.15);
      c.fillStyle = rw() < 0.25 ? `rgba(255, 200, 140, ${0.08 + rw() * 0.16})` : `rgba(6, 3, 5, ${0.3 + rw() * 0.45})`;
      c.fillRect(x, y, len, Math.max(1, U * (0.05 + d * 0.012)));
    }
    c.restore();
    put(0.5);

    // ---- near: mango trees, palms, flat roofs, reeds and people, all but black
    const near = '#070405', screens = [];
    const mango = (X, base, R, rr) => {          // a dense dome of leaves on a short trunk, with light through the gaps
      c.fillStyle = near; c.strokeStyle = near; c.lineCap = 'round';
      c.lineWidth = R * 0.075;
      c.beginPath(); c.moveTo(X - R * 0.02, base + U * 0.2); c.quadraticCurveTo(X + R * 0.05, base - R * 0.3, X - R * 0.01, base - R * 0.58); c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI / 2 + (i - 1.5) * 0.55 + (rr() - 0.5) * 0.3, L = R * (0.45 + rr() * 0.25);
        c.lineWidth = R * (0.03 + rr() * 0.02);
        c.beginPath(); c.moveTo(X, base - R * 0.5); c.quadraticCurveTo(X + Math.cos(a) * L * 0.4, base - R * 0.5 + Math.sin(a) * L * 0.6, X + Math.cos(a) * L, base - R * 0.55 + Math.sin(a) * L * 0.75); c.stroke();
      }
      const cy = base - R, K = [];
      for (let j = 2; j < 34; j++) K.push(j, (0.6 + rr() * 0.8) / Math.pow(j, 1.05), rr() * TAU);
      const rad = (a) => { let s = 1; for (let k = 0; k < K.length; k += 3) s += 0.16 * K[k + 1] * Math.sin(K[k] * a + K[k + 2]); return s; };
      const at = (a, d) => [X + Math.cos(a) * R * 1.05 * d, cy + Math.sin(a) * R * (Math.sin(a) < 0 ? 0.72 : 0.36) * d];
      c.beginPath();
      for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, [sx, sy] = at(a, rad(a)); i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); }
      c.fill();
      for (let i = 0; i < 320; i++) {             // leaves standing proud of the outline, thickest along the top
        const a = Math.PI + (rr() * 1.2 - 0.1) * Math.PI, [sx, sy] = at(a, rad(a) * (0.94 + rr() * 0.12)), s = R * (0.018 + rr() * 0.03);
        c.beginPath(); c.ellipse(sx, sy, s * 1.8, s, rr() * TAU, 0, TAU); c.fill();
      }
      c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 18; i++) { const [sx, sy] = at(rr() * TAU, 0.2 + rr() * 0.6); c.beginPath(); c.ellipse(sx, sy, U * (0.1 + rr() * 0.2), U * (0.07 + rr() * 0.12), rr() * TAU, 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'source-over';
    };
    const house = (X, base, wd, ht, rr) => {    // flat roofs, a water tank, the steel left standing for the next floor
      c.fillStyle = near; c.strokeStyle = near;
      c.fillRect(X, base - ht, wd, ht + U * 3); c.fillRect(X - U * 0.12, base - ht - U * 0.3, wd + U * 0.24, U * 0.34);
      if (rr() < 0.45) { const tx = X + wd * (0.15 + rr() * 0.55); c.fillRect(tx, base - ht - U * 1.6, U * 1.3, U * 1.3); c.fillRect(tx + U * 0.1, base - ht - U * 0.4, U * 0.15, U * 0.4); c.fillRect(tx + U * 1.05, base - ht - U * 0.4, U * 0.15, U * 0.4); }
      if (rr() < 0.6) {
        const n = 2 + Math.floor(rr() * 3); c.lineWidth = Math.max(px * 0.6, U * 0.07); c.beginPath();
        for (let i = 0; i < n; i++) { const sx = X + U * 0.3 + (wd - U * 0.6) * i / (n - 1); c.moveTo(sx, base - ht); c.lineTo(sx + (rr() - 0.5) * U * 0.25, base - ht - U * (0.8 + rr() * 0.9)); }
        c.stroke();
      }
      if (rr() < 0.25) { const dx = X + wd * (0.2 + rr() * 0.6); c.beginPath(); c.ellipse(dx, base - ht - U * 1.0, U * 0.6, U * 0.32, -0.6, 0, TAU); c.fill(); c.fillRect(dx - U * 0.05, base - ht - U * 1.0, U * 0.1, U * 1.0); }
    };
    const person = (X, base, hh, pose) => {     // people stop and look up; one holds a phone up to it
      const top = base - hh, hr = hh * 0.075;
      c.fillStyle = near; c.strokeStyle = near; c.lineCap = 'round';
      c.beginPath(); c.arc(X, top + hr, hr, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(X - hh * 0.11, top + hh * 0.2); c.quadraticCurveTo(X, top + hh * 0.16, X + hh * 0.11, top + hh * 0.2); c.lineTo(X + hh * 0.09, top + hh * 0.56);
      c.lineTo(X + hh * 0.085, base); c.lineTo(X + hh * 0.02, base); c.lineTo(X, top + hh * 0.62); c.lineTo(X - hh * 0.02, base);
      c.lineTo(X - hh * 0.085, base); c.lineTo(X - hh * 0.09, top + hh * 0.56); c.closePath(); c.fill();
      c.lineWidth = hh * 0.055; c.beginPath();
      if (pose === 1) { c.moveTo(X + hh * 0.09, top + hh * 0.22); c.lineTo(X + hh * 0.3, top - hh * 0.1); c.moveTo(X - hh * 0.1, top + hh * 0.22); c.lineTo(X - hh * 0.13, top + hh * 0.5); }
      else if (pose === 2) { c.moveTo(X + hh * 0.09, top + hh * 0.22); c.lineTo(X + hh * 0.2, top - hh * 0.02); c.moveTo(X - hh * 0.09, top + hh * 0.22); c.lineTo(X + hh * 0.14, top - hh * 0.03); }
      else { c.moveTo(X + hh * 0.1, top + hh * 0.22); c.lineTo(X + hh * 0.13, top + hh * 0.5); c.moveTo(X - hh * 0.1, top + hh * 0.22); c.lineTo(X - hh * 0.13, top + hh * 0.5); }
      c.stroke();
      if (pose === 2) { c.save(); c.translate(X + hh * 0.17, top - hh * 0.07); c.rotate(-0.35); c.fillRect(-hh * 0.05, -hh * 0.09, hh * 0.1, hh * 0.18); c.restore(); screens.push([X + hh * 0.17, top - hh * 0.07, hh]); }
    };
    // the near bank of the river: reeds against the bright water, and three palms leaning over it
    const rd = rng(61); c.strokeStyle = near; c.fillStyle = near; c.lineCap = 'round';
    for (let x = n0 + U; x < n1 - U; x += U * (0.12 + rd() * 0.3)) {
      const b = Math.max(wTop, wBot(x)) + U * 0.25, hgt = U * (0.5 + rd() * 1.8) * (0.4 + 0.6 * across(x)), bend = (rd() - 0.5) * hgt * 0.35;
      c.lineWidth = Math.max(px * 0.6, U * 0.05); c.beginPath(); c.moveTo(x, b); c.quadraticCurveTo(x + bend * 0.3, b - hgt * 0.6, x + bend, b - hgt); c.stroke();
      if (rd() < 0.15) { c.beginPath(); c.ellipse(x + bend, b - hgt, U * 0.12, U * 0.35, bend / hgt, 0, TAU); c.fill(); }
    }
    for (const [t, ht, seed] of [[0.07, 34, 401], [0.34, 29, 402], [0.94, 37, 403]]) { const x = n0 + t * (n1 - n0); palm(x, Math.max(wTop, wBot(x)) + U * 0.6, U * ht, near, rng(seed)); }
    // the land: groves, palms and flat roofs; the temple and the river stand clear
    let x = r() * 20 * U;
    while (x < SW) {
      const k = r(), z = r(), base = hy + U * (1.0 + 2.2 * z), s = 0.75 + 0.55 * z, seed = 1000 + Math.floor(x);
      if ((x > n0 - U * 3 && x < n1 + U * 3) || (x > 0.17 * SW && x < 0.245 * SW)) { x += U * 5; continue; }
      const town = 0.5 + 0.5 * Math.sin(TAU * x / SW * 2 + 1.1);                 // the town thickens to the south and north-east
      if (k < 0.3 + 0.25 * town) { const wd = U * (5 + r() * 9) * s, ht = U * (2.6 + r() * 4) * s; each(x, (X) => house(X, base, wd, ht, rng(seed))); x += wd + U * r() * 5; }
      else if (k < 0.75 + 0.1 * town) { const R = U * (7.5 + r() * 7) * s; each(x, (X) => mango(X, base, R, rng(seed))); x += U * (10 + r() * 24); }
      else { const ht = U * (22 + r() * 14) * s; each(x, (X) => palm(X, base, ht, near, rng(seed))); x += U * (6 + r() * 20); }
    }
    [[0.115, 10.5, 1], [0.135, 9.6, 0], [0.555, 10.2, 2], [0.57, 7.0, 0], [0.935, 10.8, 1]].forEach(([p, hh, pose]) => person(SW * p, hy + U * 3.6, U * hh, pose));
    put(0.6);

    // ---- what the photograph adds: air between us and the trees, halation round the bright band, grain
    g.save(); g.globalCompositeOperation = 'screen';
    const haze = g.createLinearGradient(0, hy - U * 16, 0, hy + U * 4);
    haze.addColorStop(0, 'rgba(255, 150, 90, 0)'); haze.addColorStop(0.78, 'rgba(255, 160, 96, 0.12)'); haze.addColorStop(1, 'rgba(255, 150, 90, 0)');
    g.fillStyle = haze; g.fillRect(0, hy - U * 16, SW, U * 20);
    for (const [sx2, sy2, hh] of screens) {      // the phone screen, the only warm light on the ground
      const sg = g.createRadialGradient(sx2, sy2, 0, sx2, sy2, hh * 0.5); sg.addColorStop(0, 'rgba(255, 190, 120, 0.4)'); sg.addColorStop(1, 'rgba(255, 190, 120, 0)');
      g.fillStyle = sg; g.fillRect(sx2 - hh * 0.5, sy2 - hh * 0.5, hh, hh);
    }
    g.restore();
    const hs = 6, hm = Math.ceil(M / hs), small = document.createElement('canvas'), hal = document.createElement('canvas');
    small.width = hal.width = Math.ceil(SW / hs) + 2 * hm; small.height = hal.height = Math.ceil(SH / hs);
    for (const dx of [-SW, 0, SW]) small.getContext('2d').drawImage(strip, hm + dx / hs, 0, SW / hs, SH / hs);       // wrapped first, then blurred: no seam
    const hg = hal.getContext('2d'); hg.filter = 'blur(2.4px)'; hg.drawImage(small, 0, 0);
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.3; g.drawImage(hal, -hm * hs, 0, hal.width * hs, hal.height * hs); g.restore();
    const T = 512, tile = document.createElement('canvas'); tile.width = tile.height = T;
    const tg = tile.getContext('2d'), id = tg.createImageData(T, T), rn = rng(3);
    for (let i = 0; i < id.data.length; i += 4) { const v = rn() * rn() * 21; id.data[i] = v; id.data[i + 1] = v * 0.88; id.data[i + 2] = v * 0.92; id.data[i + 3] = 255; }
    tg.putImageData(id, 0, 0);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, SW, SH); g.restore();
    built = true;
  }

  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  let lastDir = '';
  function draw() {
    if (!built) return;
    const o = ((off % 1) + 1) % 1, sx = Math.round(o * SW), W2 = cv.width;
    const first = Math.min(SW - sx, W2);
    ctx.drawImage(strip, sx, 0, first, SH, 0, 0, first, SH);
    if (first < W2) ctx.drawImage(strip, 0, 0, W2 - first, SH, first, 0, W2 - first, SH);
    const centre = ((o + (w / 2) / (SW / dpr)) % 1) * 360;
    const d = DIRS[Math.round(centre / 45) % 8];
    if (d !== lastDir && degEl) { lastDir = d; degEl.textContent = d; }
  }

  function resize() {
    const b = view.getBoundingClientRect();
    const nw = Math.round(b.width), nh = Math.round(b.height);
    if (nw === w && nh === h && built) return;
    w = nw; h = nh;
    dpr = Math.min(window.devicePixelRatio || 1, 1.25, 1150 / Math.max(1, h));      // the strip stays under about 9 megapixels
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const first = !built;
    build();
    if (first) off = ((262 / 360 - (w / 2) / (SW / dpr)) % 1 + 1) % 1;     // open facing west: the Nile and el-Qurn
    draw();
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
    const n = drag.off - dx / (SW / dpr), now = performance.now(), dts = Math.max(0.001, (now - drag.t) / 1000);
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

  // painted a little before it scrolls into view, so the cost lands between frames that matter less
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !built) resize();
    visible ? start() : (running = false);
  }, { rootMargin: '600px 0px' }).observe(view);
  document.addEventListener('visibilitychange', () => (document.hidden ? (running = false) : start()));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (built) resize(); }, 150); });
})();
