/* The pinhole lab. A gap in the leaves h metres up draws a picture of the sun h/108 across (the sun is 0.53 degrees
   wide), upside down. The gap itself blurs the edge by its own width: the spot is the sun's picture convolved with
   the shape of the gap, which is drawn here literally, by stamping the sharp picture once per point inside the gap. */
(() => {
  'use strict';
  const cv = document.getElementById('lab-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const inH = $('lab-h'), inG = $('lab-g'), inE = $('lab-e'), oH = $('o-h'), oG = $('o-g'), oE = $('o-e'), read = $('lab-read');
  const panel = cv.parentElement, bar = panel.querySelector('.lab-scale i'), trueLab = panel.querySelector('.lab-true');
  const MOON_R = 1.035, PX_MM = 96 / 25.4;
  let w = 0, h = 0, dpr = 1, plaster = null, sun = document.createElement('canvas'), queued = false, sayT = 0;
  // the other gaps in the same canopy: higher and lower (bigger and smaller pictures), wider and narrower (softer and
  // sharper), all bitten the same way. [x, y, height factor, gap factor, brightness]
  const field = [];
  { let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 34; i++) field.push([rnd(), rnd(), 0.5 + rnd() * 1.0, 0.25 + rnd() * 2.2, 0.3 + rnd() * 0.45]); }

  function overlap(d, r1, r2) {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    return a + b - 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  }
  function moonOffset(cover) {                       // how far apart the centres are when this much of the sun is covered
    if (cover <= 0) return 3; if (cover >= 1) return 0;
    let lo = 0, hi = 1 + MOON_R;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; overlap(m, 1, MOON_R) / Math.PI > cover ? (lo = m) : (hi = m); }
    return (lo + hi) / 2;
  }

  function buildPlaster() {
    plaster = document.createElement('canvas'); plaster.width = cv.width; plaster.height = cv.height;
    const g = plaster.getContext('2d');
    const grd = g.createRadialGradient(cv.width * 0.5, cv.height * 0.45, 0, cv.width * 0.5, cv.height * 0.5, Math.max(cv.width, cv.height) * 0.75);
    grd.addColorStop(0, '#5a2f10'); grd.addColorStop(1, '#2c160a');
    g.fillStyle = grd; g.fillRect(0, 0, cv.width, cv.height);
    const img = g.getImageData(0, 0, cv.width, cv.height), d = img.data;
    let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 14; d[i] += n; d[i + 1] += n * 0.8; d[i + 2] += n * 0.5; }
    g.putImageData(img, 0, 0);
  }

  function resize() {
    const b = panel.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.round(b.width); h = Math.round(b.height);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    buildPlaster(); draw();
  }

  function draw() {
    queued = false;
    const H = +inH.value, G = +inG.value, E = +inE.value / 100;
    const D = H * 1000 / 108;                                   // picture diameter, mm
    const scale = Math.min(PX_MM, (Math.min(w, h) * 0.78) / (D + G + 8));   // px per mm; true size where it fits
    trueLab.hidden = scale < PX_MM * 0.98;
    bar.style.width = `${50 * scale}px`;
    const R = D / 2 * scale * dpr, gr = G / 2 * scale * dpr;
    // the sharp picture: the sun's disc with the moon's bite, turned upside down by the hole
    const S = Math.ceil(2 * R + 4); sun.width = S; sun.height = S;
    const s = sun.getContext('2d'); s.clearRect(0, 0, S, S);
    const limb = s.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, R);
    limb.addColorStop(0, 'rgba(255, 226, 168, 1)'); limb.addColorStop(0.8, 'rgba(250, 196, 116, 0.95)'); limb.addColorStop(1, 'rgba(236, 160, 80, 0.8)');
    s.fillStyle = limb; s.beginPath(); s.arc(S / 2, S / 2, R, 0, Math.PI * 2); s.fill();
    if (E > 0) {
      const off = moonOffset(E) * R, dir = [-0.62, 0.78];        // the moon arrives from the upper right; the picture shows it lower left
      s.globalCompositeOperation = 'destination-out'; s.fillStyle = '#000';        // opaque, or a ghost of the covered rim stays
      s.beginPath(); s.arc(S / 2 + dir[0] * off, S / 2 + dir[1] * off, R * MOON_R, 0, Math.PI * 2); s.fill();
      s.globalCompositeOperation = 'source-over';
    }
    // stamp it once per point of the gap (a Vogel spiral fills the disc evenly)
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(plaster, 0, 0);
    const bright = Math.min(1, 0.45 + 0.55 * Math.min(1, (G / D) * 5));
    const wide = w >= 900;                              // full-bleed lab: the measured spot sits between the words and the dock
    const mx = cv.width * (wide ? 0.57 : 0.5), my = cv.height * (wide ? 0.44 : 0.47);
    const spot = (x, y, k, gap, alpha, most) => {
      const n = gap < 1 ? 1 : Math.min(most, Math.max(6, Math.round(gap * 1.4))), size = S * k;
      ctx.globalAlpha = alpha / n;
      for (let i = 0; i < n; i++) { const r = gap * Math.sqrt((i + 0.5) / n), a = i * 2.39996; ctx.drawImage(sun, x - size / 2 + Math.cos(a) * r, y - size / 2 + Math.sin(a) * r, size, size); }
    };
    ctx.globalCompositeOperation = 'lighter';
    for (const [fx, fy, k, gk, al] of field) {          // the rest of the ground, kept clear of the one being measured
      const x = fx * cv.width, y = fy * cv.height, gap = gr * gk + R * 0.03;
      if (Math.hypot(x - mx, y - my) < R * (1 + k) + gr + gap + 6 * dpr) continue;
      spot(x, y, k, gap, al * bright * 0.8, 24);
    }
    spot(mx, my, 1, gr, bright * 0.92, 90);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (E < 1) {                                        // a thin ring marks the spot the readout describes
      ctx.strokeStyle = 'rgba(246, 236, 220, 0.4)'; ctx.lineWidth = dpr; ctx.setLineDash([3 * dpr, 4 * dpr]);
      ctx.beginPath(); ctx.arc(mx, my, R + gr + 9 * dpr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    oH.textContent = `${H} m`; oG.textContent = `${G} mm`; oE.textContent = `${Math.round(E * 100)}%`;
    clearTimeout(sayT);
    sayT = setTimeout(() => {
      read.textContent = E >= 1 ? 'Totality: every spot of light on the ground goes out at the same moment.'
        : G > D ? `The gap is wider than the picture (${Math.round(D)} mm), so the spot takes the shape of the gap, not the sun. Climb higher, or find a smaller gap.`
        : `From ${H} m up, each spot of light is a ${Math.round(D)} mm picture of the sun, with a ${G} mm soft edge.`;
    }, 350);
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  [inH, inG, inE].forEach((el) => el.addEventListener('input', queue));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 150); });
  resize();
})();
