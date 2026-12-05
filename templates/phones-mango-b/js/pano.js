/* Mango Umbra: the horizon at totality.
   For a few minutes the sky is dark overhead and a band of sunset light runs all the way round, because the
   edge of the moon's shadow is out past the horizon in every direction. The 360 degree strip is drawn once into
   an offscreen canvas (sky, far hills, roofs, mango trees with light through the gaps, palms, wires), then
   dragged around. Drag, arrow keys, or let it turn slowly by itself. */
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
    const r = rng(23);
    SH = Math.round(h * dpr); SW = Math.max(Math.round(SH * 6.6), Math.round(w * dpr * 2));
    strip = document.createElement('canvas'); strip.width = SW; strip.height = SH;
    const g = strip.getContext('2d');
    const hy = Math.round(SH * 0.77), U = SH / 100;                // horizon line; U = 1% of the strip height
    const TAU = Math.PI * 2;
    const wave = (x, parts) => parts.reduce((s, [k, a, ph]) => s + a * Math.sin(TAU * k * x / SW + ph), 0);   // periodic: wraps at 360 degrees
    const twice = (x, span, fn) => { fn(x); if (x - span < 0) fn(x + SW); if (x + span > SW) fn(x - SW); };

    // sky: near black overhead, plum, rust, then the bright band on the horizon
    const sky = g.createLinearGradient(0, 0, 0, hy);
    [[0, '#08060a'], [0.3, '#130d16'], [0.52, '#2a1622'], [0.68, '#5a2530'], [0.8, '#a3473c'], [0.9, '#e2844e'], [0.96, '#f8b46e'], [1, '#ffd394']].forEach(([s, c]) => sky.addColorStop(s, c));
    g.fillStyle = sky; g.fillRect(0, 0, SW, hy + 1);
    // the band is brighter where the shadow's edge is farther away
    for (let i = 0; i < 4; i++) {
      const rad = SW * (0.1 + r() * 0.08);
      twice(r() * SW, rad, (cx) => {
        g.save(); g.translate(cx, hy); g.scale(1, 0.32);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad); gr.addColorStop(0, 'rgba(255, 196, 120, 0.30)'); gr.addColorStop(1, 'rgba(255, 196, 120, 0)');
        g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad); g.restore();
      });
    }
    // stars and two planets come out
    for (let i = 0; i < 90; i++) { const x = r() * SW, y = r() * hy * 0.55, a = 0.15 + r() * 0.5; g.fillStyle = `rgba(255, 244, 228, ${a})`; g.fillRect(x, y, Math.max(1, dpr * 0.9), Math.max(1, dpr * 0.9)); }
    for (const [x, y] of [[0.18, 0.22], [0.64, 0.16]]) { const gr = g.createRadialGradient(x * SW, y * SH, 0, x * SW, y * SH, U * 0.9); gr.addColorStop(0, 'rgba(255, 250, 238, 0.95)'); gr.addColorStop(1, 'rgba(255, 250, 238, 0)'); g.fillStyle = gr; g.fillRect(x * SW - U, y * SH - U, 2 * U, 2 * U); }
    // thin cloud bars across the bright band
    for (let i = 0; i < 9; i++) {
      const len = SW * (0.03 + r() * 0.07), y = hy - U * (3 + r() * 10), th = U * (0.25 + r() * 0.5), al = 0.25 + r() * 0.35;
      twice(r() * SW, len / 2, (cx) => { g.fillStyle = `rgba(40, 18, 22, ${al})`; g.beginPath(); g.ellipse(cx, y, len / 2, th, 0, 0, TAU); g.fill(); });
    }
    // far hills, a little lighter than the near black
    g.fillStyle = '#1a1015'; g.beginPath(); g.moveTo(0, hy + 1);
    for (let x = 0; x <= SW; x += 4) g.lineTo(x, hy - U * (1.6 + wave(x, [[3, 1.1, 0.4], [7, 0.7, 2.1], [19, 0.35, 1.0], [41, 0.18, 4.0]])));
    g.lineTo(SW, hy + 1); g.closePath(); g.fill();
    // Luxor: the Theban hills on the west bank, a long flat ridge with el-Qurn rising to a natural pyramid
    const th0 = 0.6 * SW, th1 = 0.9 * SW, qx = 0.745 * SW;
    g.fillStyle = '#1d1017'; g.beginPath(); g.moveTo(th0, hy + 1);
    for (let x = th0; x <= th1; x += 3) {
      const t = (x - th0) / (th1 - th0), ends = Math.min(1, t * 7, (1 - t) * 7);
      const ridge = U * (5.6 + 0.5 * Math.sin(x / (U * 21)) + 0.25 * Math.sin(x / (U * 5.3))) * ends;
      g.lineTo(x, hy - ridge - U * 6.2 * Math.max(0, 1 - Math.abs(x - qx) / (U * 12)));
    }
    g.lineTo(th1, hy + 1); g.closePath(); g.fill();    // a distant tree line in the haze, lower across the river: lighter than the near silhouettes, so the horizon has depth
    const bump = (x, k, ph) => Math.abs(Math.sin(Math.PI * k * x / SW + ph));          // periodic for whole k, so it wraps
    g.fillStyle = '#22111a'; g.beginPath(); g.moveTo(0, hy + 1);
    for (let x = 0; x <= SW; x += 2) {
      const river = x > 0.6 * SW && x < 0.9 * SW ? 0.55 : 1;
      g.lineTo(x, hy - U * river * (0.9 + 0.7 * bump(x, 233, 0) * bump(x, 61, 1.3) + 0.5 * bump(x, 97, 0.4) + 0.35 * Math.sin(2 * Math.PI * 9 * x / SW + 0.7)));
    }
    g.lineTo(SW, hy + 1); g.closePath(); g.fill();    // ground
    const gd = g.createLinearGradient(0, hy, 0, SH); gd.addColorStop(0, '#0b0709'); gd.addColorStop(1, '#030203');
    g.fillStyle = gd; g.fillRect(0, hy, SW, SH - hy);

    // the Nile, to the west: it holds the bright band upside down, broken by ripples
    const n0 = 0.62 * SW, n1 = 0.88 * SW, wTop = hy + U * 1.3, wBot = hy + U * 12;
    const sky2 = document.createElement('canvas'); sky2.width = Math.ceil(n1 - n0); sky2.height = Math.ceil(wBot - wTop);
    sky2.getContext('2d').drawImage(strip, n0, wTop - (wBot - wTop), n1 - n0, wBot - wTop, 0, 0, n1 - n0, wBot - wTop);
    g.save();
    g.beginPath(); g.moveTo(n0, wTop); g.lineTo(n1, wTop); g.lineTo(n1 - U * 9, wBot); g.lineTo(n0 + U * 7, wBot); g.closePath(); g.clip();
    g.setTransform(1, 0, 0, -1, 0, wTop * 2 + 0.5); g.globalAlpha = 0.62; g.drawImage(sky2, n0, wTop - (wBot - wTop));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    const wd = g.createLinearGradient(0, wTop, 0, wBot); wd.addColorStop(0, 'rgba(12, 6, 9, 0.15)'); wd.addColorStop(1, 'rgba(6, 3, 5, 0.85)');
    g.fillStyle = wd; g.fillRect(n0, wTop, n1 - n0, wBot - wTop);
    const r3 = rng(5);
    for (let i = 0; i < 260; i++) {
      const y = wTop + Math.pow(r3(), 1.6) * (wBot - wTop), len = U * (0.6 + r3() * 4) * (1 + (y - wTop) / U * 0.12), x = n0 + r3() * (n1 - n0);
      g.fillStyle = r3() < 0.22 ? `rgba(255, 196, 128, ${0.1 + r3() * 0.2})` : `rgba(6, 3, 5, ${0.35 + r3() * 0.4})`;
      g.fillRect(x, y, len, Math.max(1, U * (0.08 + (y - wTop) / U * 0.012)));
    }
    g.restore();    // silhouettes on their own layer, so the trees can have light through their gaps
    const M = Math.round(40 * U), s = document.createElement('canvas'); s.width = SW + 2 * M; s.height = SH; const c = s.getContext('2d'); c.translate(M, 0);
    const base = hy + U * 1.2;
    // roofs, a water tank or two, one mast with its light
    c.fillStyle = '#0a0609';
    for (let x = r() * 60 * U; x < SW; x += U * (6 + r() * 22)) {
      if (r() < 0.35 || (x > n0 - U * 4 && x < n1)) continue;           // open water to the west: nothing built across it
      const wd = U * (6 + r() * 10), ht = U * (3 + r() * 5), kind = r();
      ((X) => {
        c.fillRect(X, base - ht, wd, ht + U);
        if (kind < 0.45) { c.beginPath(); c.moveTo(X - U * 0.5, base - ht); c.lineTo(X + wd * 0.5, base - ht - wd * 0.28); c.lineTo(X + wd + U * 0.5, base - ht); c.fill(); }
        else if (kind < 0.7) { c.fillRect(X + wd * 0.6, base - ht - U * 1.9, U * 1.6, U * 1.9); c.fillRect(X + wd * 0.6 - U * 0.2, base - ht - U * 2.1, U * 2, U * 0.4); }
      })(x);
    }
    const mastX = SW * 0.43;
    c.fillRect(mastX, base - U * 17, U * 0.35, U * 17);
    for (let i = 1; i < 6; i++) { c.fillRect(mastX - U * 0.9 * (1 - i / 7), base - U * 17 * i / 6, U * 1.8 * (1 - i / 7) + U * 0.35, U * 0.2); }
    // Karnak, east-north-east: a pylon gate, an obelisk in front of it, and a row of papyrus columns
    c.fillStyle = '#060305';
    const py0 = 0.2 * SW;
    for (const side of [-1, 1]) {
      const cx0 = py0 + side * U * 5.2;
      c.beginPath(); c.moveTo(cx0 - U * 3.8, base); c.lineTo(cx0 - U * 2.9, base - U * 14); c.lineTo(cx0 + U * 2.9, base - U * 14); c.lineTo(cx0 + U * 3.8, base); c.fill();
      c.fillRect(cx0 - U * 3.2, base - U * 14.6, U * 6.4, U * 0.7);
    }
    c.fillRect(py0 - U * 1.5, base - U * 6.2, U * 3, U * 6.2);
    const ob = 0.186 * SW;
    c.beginPath(); c.moveTo(ob - U * 0.75, base); c.lineTo(ob - U * 0.5, base - U * 21); c.lineTo(ob, base - U * 22.2); c.lineTo(ob + U * 0.5, base - U * 21); c.lineTo(ob + U * 0.75, base); c.fill();
    for (let i = 0; i < 5; i++) { const cx0 = 0.218 * SW + i * U * 2.6; c.fillRect(cx0 - U * 0.65, base - U * 7, U * 1.3, U * 7); c.beginPath(); c.ellipse(cx0, base - U * 7.2, U * 1.15, U * 0.55, 0, 0, TAU); c.fill(); }
    c.fillRect(0.218 * SW - U * 1.2, base - U * 7.9, U * 2.6 * 4 + U * 2.4, U * 0.6);    // mango trees: a dense dome of leaf clumps on a short trunk
    const crowns = [];
    const mango = (X, R) => {
      c.fillStyle = '#040203';
      c.beginPath(); c.moveTo(X - R * 0.09, base); c.lineTo(X - R * 0.05, base - R * 0.6); c.lineTo(X + R * 0.06, base - R * 0.6); c.lineTo(X + R * 0.1, base); c.fill();
      c.lineWidth = R * 0.05; c.strokeStyle = '#040203';
      c.beginPath(); c.moveTo(X, base - R * 0.5); c.lineTo(X - R * 0.4, base - R * 0.85); c.moveTo(X, base - R * 0.55); c.lineTo(X + R * 0.35, base - R * 0.9); c.stroke();
      const cy = base - R * 1.0;
      for (let i = 0; i < 70; i++) {
        const a = r() * TAU, d = Math.sqrt(r());
        const px = X + Math.cos(a) * d * R * 1.08, py = cy + Math.sin(a) * d * R * (Math.sin(a) < 0 ? 0.66 : 0.42);
        c.beginPath(); c.arc(px, py, R * (0.12 + r() * 0.18) * (1.15 - 0.5 * d), 0, TAU); c.fill();
      }
      for (let i = 0; i < 46; i++) {                       // the leafy edge
        const a = Math.PI + r() * Math.PI, px = X + Math.cos(a) * R * (1.02 + r() * 0.1), py = cy + Math.sin(a) * R * (0.68 + r() * 0.08);
        c.beginPath(); c.arc(px, py, R * (0.05 + r() * 0.07), 0, TAU); c.fill();
      }
      crowns.push([X, cy, R]);
    };
    // coconut palms: a leaning trunk and a ragged crown of fronds
    const palm = (X, Ht) => {
      const lean = (r() - 0.5) * 0.5 * Ht, tx = X + lean, ty = base - Ht;
      c.fillStyle = '#040203'; c.strokeStyle = '#040203';
      c.beginPath(); c.moveTo(X - Ht * 0.024, base); c.quadraticCurveTo(X + lean * 0.2, base - Ht * 0.5, tx - Ht * 0.011, ty);
      c.lineTo(tx + Ht * 0.011, ty); c.quadraticCurveTo(X + lean * 0.2 + Ht * 0.03, base - Ht * 0.5, X + Ht * 0.024, base); c.fill();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i - 4.5) * 0.36 + (r() - 0.5) * 0.25, L = Ht * (0.28 + r() * 0.12);
        const ex = tx + Math.cos(a) * L, ey = ty + Math.abs(Math.cos(a)) * L * 0.5 - Math.max(0, -Math.sin(a)) * L * 0.25;
        const mx = tx + Math.cos(a) * L * 0.55, my = ty - L * 0.22 * (1 - Math.abs(Math.cos(a)) * 0.4);
        c.lineWidth = Ht * 0.009; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
        c.lineWidth = Math.max(1, Ht * 0.0035);
        for (let t = 0.12; t < 1; t += 0.05) {
          const qx = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * mx + t * t * ex, qy = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * my + t * t * ey;
          const dx = 2 * (1 - t) * (mx - tx) + 2 * t * (ex - mx), dy = 2 * (1 - t) * (my - ty) + 2 * t * (ey - my), dl = Math.hypot(dx, dy) || 1;
          const nx = -dy / dl, ny = dx / dl, ll = L * 0.17 * (1 - t * 0.55);
          c.beginPath();
          c.moveTo(qx, qy); c.lineTo(qx + (nx * 0.7 + dx / dl * 0.5) * ll, qy + (ny * 0.7 + dy / dl * 0.5) * ll + ll * 0.35);
          c.moveTo(qx, qy); c.lineTo(qx + (-nx * 0.7 + dx / dl * 0.5) * ll, qy + (-ny * 0.7 + dy / dl * 0.5) * ll + ll * 0.35);
          c.stroke();
        }
      }
    };
    let x = r() * 20 * U;
    while (x < SW) {
      const k = r();
      if ((x > 0.165 * SW && x < 0.262 * SW) || (x > n0 + U * 6 && x < n1 - U * 6)) { x += U * 6; continue; }   // the temple and the river stand clear
      if (k < 0.5) mango(x, U * (9 + r() * 8));
      else if (k < 0.8) palm(x, U * (26 + r() * 16));
      x += U * (k < 0.5 ? 16 + r() * 38 : 9 + r() * 30);
    }
    // a few people stop and look up; one holds a phone up to it, its screen the only warm light on the ground
    const person = (X, hh, pose) => {
      const top = base - hh, hr = hh * 0.075;
      c.fillStyle = '#030203'; c.strokeStyle = '#030203'; c.lineCap = 'round';
      c.beginPath(); c.arc(X, top + hr, hr, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(X - hh * 0.11, top + hh * 0.2); c.lineTo(X + hh * 0.11, top + hh * 0.2); c.lineTo(X + hh * 0.09, top + hh * 0.56);
      c.lineTo(X + hh * 0.085, base); c.lineTo(X + hh * 0.02, base); c.lineTo(X, top + hh * 0.62); c.lineTo(X - hh * 0.02, base);
      c.lineTo(X - hh * 0.085, base); c.lineTo(X - hh * 0.09, top + hh * 0.56); c.closePath(); c.fill();
      c.lineWidth = hh * 0.055; c.beginPath();
      if (pose === 1) { c.moveTo(X + hh * 0.09, top + hh * 0.22); c.lineTo(X + hh * 0.3, top - hh * 0.1); c.moveTo(X - hh * 0.1, top + hh * 0.22); c.lineTo(X - hh * 0.13, top + hh * 0.5); }
      else if (pose === 2) { c.moveTo(X + hh * 0.09, top + hh * 0.22); c.lineTo(X + hh * 0.2, top - hh * 0.02); c.moveTo(X - hh * 0.09, top + hh * 0.22); c.lineTo(X + hh * 0.14, top - hh * 0.03); }
      else { c.moveTo(X + hh * 0.1, top + hh * 0.22); c.lineTo(X + hh * 0.13, top + hh * 0.5); c.moveTo(X - hh * 0.1, top + hh * 0.22); c.lineTo(X - hh * 0.13, top + hh * 0.5); }
      c.stroke();
      if (pose === 2) { c.save(); c.translate(X + hh * 0.17, top - hh * 0.07); c.rotate(-0.35); c.fillRect(-hh * 0.05, -hh * 0.09, hh * 0.1, hh * 0.18); c.restore(); screens.push([X + hh * 0.17, top - hh * 0.07, hh]); }
    };
    const screens = [];
    [[0.115, 10.5, 1], [0.135, 9.6, 0], [0.555, 10.2, 2], [0.57, 7.0, 0], [0.935, 10.8, 1]].forEach(([px, hh, pose]) => person(SW * px, U * hh, pose));    // light through the gaps in the leaves: little holes punched in each crown
    c.globalCompositeOperation = 'destination-out';
    for (const [X, cy, R] of crowns) for (let i = 0; i < 16; i++) {
      const a = r() * TAU, d = 0.25 + r() * 0.6;
      c.beginPath(); c.arc(X + Math.cos(a) * d * R * 0.95, cy + Math.sin(a) * d * R * 0.5, U * (0.12 + r() * 0.22), 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // poles and sagging wires
    const poles = []; for (let px = U * 9; px < SW - U * 5; px += U * (24 + r() * 14)) if (px < n0 - U * 4 || px > n1 + U * 4) poles.push(px);
    c.fillStyle = '#060305'; c.strokeStyle = 'rgba(6, 3, 5, 0.9)'; c.lineWidth = Math.max(1, dpr);
    for (const px of poles) { c.fillRect(px, base - U * 13, U * 0.45, U * 13); c.fillRect(px - U * 1.6, base - U * 12.2, U * 3.6, U * 0.35); }
    for (let i = 0; i < poles.length; i++) {
      const a = poles[i], b = i + 1 < poles.length ? poles[i + 1] : poles[0] + SW;
      if (a < n0 && b > n1) continue;                     // no wires over the Nile
      for (const dy of [-12.0, -11.0]) for (const dx of [-1.4, 1.6]) {
        c.beginPath(); c.moveTo(a + dx * U, base + dy * U); c.quadraticCurveTo((a + b) / 2 + dx * U, base + (dy + 2.6) * U, b + dx * U, base + dy * U); c.stroke();
      }
    }
    g.drawImage(s, -M, 0); g.drawImage(s, -M - SW, 0); g.drawImage(s, SW - M, 0);      // the margins wrap round to the other end
    // the bright band bleeds into everything near the horizon: air between us and the trees
    g.globalCompositeOperation = 'screen';
    const haze = g.createLinearGradient(0, hy - U * 16, 0, hy + U * 4);
    haze.addColorStop(0, 'rgba(255, 150, 90, 0)'); haze.addColorStop(0.78, 'rgba(255, 160, 96, 0.13)'); haze.addColorStop(1, 'rgba(255, 150, 90, 0)');
    g.fillStyle = haze; g.fillRect(0, hy - U * 16, SW, U * 20);
    g.globalCompositeOperation = 'source-over';
    // the far bank lies upside down in the water, and two feluccas are out on it
    const water = () => { g.beginPath(); g.moveTo(n0, wTop); g.lineTo(n1, wTop); g.lineTo(n1 - U * 9, wBot); g.lineTo(n0 + U * 7, wBot); g.closePath(); };
    g.save(); water(); g.clip();
    g.globalAlpha = 0.45; g.setTransform(1, 0, 0, -1, 0, wTop * 2); g.drawImage(s, -M, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    const felucca = (X, Y, k, flip) => {
      g.save(); if (flip) { g.setTransform(1, 0, 0, -0.9, 0, Y * 1.9); g.globalAlpha = 0.32; }
      g.fillStyle = '#050304'; g.strokeStyle = '#050304'; g.lineWidth = Math.max(1, U * 0.16 * k);
      g.beginPath(); g.moveTo(X - U * 2.7 * k, Y - U * 0.7 * k); g.lineTo(X + U * 2.9 * k, Y - U * 0.9 * k); g.lineTo(X + U * 2.2 * k, Y); g.lineTo(X - U * 2.1 * k, Y); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(X - U * 0.3 * k, Y - U * 0.7 * k); g.lineTo(X - U * 0.3 * k, Y - U * 6.8 * k); g.stroke();
      g.beginPath(); g.moveTo(X + U * 2.7 * k, Y - U * 1.4 * k); g.lineTo(X - U * 3.1 * k, Y - U * 9.6 * k); g.lineTo(X - U * 0.2 * k, Y - U * 1.1 * k); g.closePath(); g.fill();
      g.restore();
    };
    for (const [fx, fy, fk] of [[0.69, 4.4, 0.95], [0.815, 7.0, 1.3]]) { felucca(fx * SW, wTop + U * fy, fk, true); }
    const r4 = rng(9);
    for (let i = 0; i < 120; i++) { const y = wTop + r4() * (wBot - wTop), x = n0 + r4() * (n1 - n0); g.fillStyle = `rgba(6, 3, 5, ${0.3 + r4() * 0.4})`; g.fillRect(x, y, U * (0.8 + r4() * 3), Math.max(1, U * 0.1)); }
    g.restore();
    for (const [fx, fy, fk] of [[0.69, 4.4, 0.95], [0.815, 7.0, 1.3]]) felucca(fx * SW, wTop + U * fy, fk, false);    // the mast keeps its red light on
    const lg = g.createRadialGradient(mastX + U * 0.17, base - U * 17.4, 0, mastX + U * 0.17, base - U * 17.4, U * 1.1);
    lg.addColorStop(0, 'rgba(255, 70, 50, 0.95)'); lg.addColorStop(1, 'rgba(255, 70, 50, 0)'); g.fillStyle = lg; g.fillRect(mastX - U, base - U * 18.6, U * 2.4, U * 2.4);
    for (const [sx2, sy2, hh] of screens) {          // the phone screen faces the person; a little of its light spills on them
      const sg = g.createRadialGradient(sx2, sy2, 0, sx2, sy2, hh * 0.5); sg.addColorStop(0, 'rgba(255, 190, 120, 0.35)'); sg.addColorStop(1, 'rgba(255, 190, 120, 0)');
      g.fillStyle = sg; g.fillRect(sx2 - hh * 0.5, sy2 - hh * 0.5, hh, hh);
    }
    built = true;  }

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
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const nw = Math.round(b.width), nh = Math.round(b.height);
    if (nw === w && nh === h && built) return;
    w = nw; h = nh; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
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

  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !built) resize();
    visible ? start() : (running = false);
  }, { rootMargin: '200px 0px' }).observe(view);
  document.addEventListener('visibilitychange', () => (document.hidden ? (running = false) : start()));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (built) resize(); }, 150); });
})();
