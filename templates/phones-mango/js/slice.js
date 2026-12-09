/* MANGO — the slice.
   The mango is a signed distance field and so is the phone inside it. Every stroke through the
   fruit adds one plane to the field; the part on the far side becomes a rigid piece and falls
   away. A blade that would pass through the phone turns along it instead, so the fruit comes
   off around the phone and never through it. One full-screen pass draws all of it (no three.js),
   a second pass puts juice on the glass. Shader sources live in slice-shaders.js. */
(function () {
  'use strict';

  var K = window.MANGO_CONST, G = window.MANGO_GLSL;
  var stage = document.getElementById('stage');
  var hero = document.getElementById('slice');
  if (!stage || !hero || !K || !G) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var U = K.U, MAXC = K.MAXC, MAXP = K.MAXP, MR = K.MR, PH = K.PH, PR = K.PR;
  var CUTS_TO_FINISH = 8, FLESH_DONE = 0.2, REVEAL = 0.004;

  /* ------------------------------------------------------------------ math */
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function norm(a) { var l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  // mat3, column-major (m[c*3+r]) so it uploads straight to uniformMatrix3fv
  function mMul(a, b) {
    var o = new Array(9);
    for (var c = 0; c < 3; c++) for (var r = 0; r < 3; r++)
      o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
    return o;
  }
  function mV(m, p) { return [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]]; }
  function mTV(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]]; }
  function mAxis(ax, a) {
    var c = Math.cos(a), s = Math.sin(a), t = 1 - c, x = ax[0], y = ax[1], z = ax[2];
    return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c];
  }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rand = rng(20261205);
  function gauss() { return (rand() + rand() + rand() - 1.5) / 1.5; }

  /* ------------------------------------------- the same fields as the shader */
  function smin(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
  function sdMango(x, y, z) {
    var v = clamp(y, -1.25, 1.25);
    var qx = x - K.BEND * MR[0] * (v * v - 0.35);
    var tw = 1 + K.TAPER * v; qx /= tw; var qz = z / tw;
    var k0 = Math.hypot(qx / MR[0], y / MR[1], qz / MR[2]);
    var k1 = Math.max(Math.hypot(qx / (MR[0] * MR[0]), y / (MR[1] * MR[1]), qz / (MR[2] * MR[2])), 1e-4);
    var d = k0 * (k0 - 1) / k1;
    d = smin(d, Math.hypot(x - K.BEAK[0], y - K.BEAK[1], z - K.BEAK[2]) - K.BEAK_R, 0.2);
    d = -smin(-d, Math.hypot(x - K.DIMPLE[0], y - K.DIMPLE[1], z - K.DIMPLE[2]) - K.DIMPLE_R, 0.06);
    return d;
  }
  function sdRR(x, y, bx, by, r) { var qx = Math.abs(x) - (bx - r), qy = Math.abs(y) - (by - r); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; }
  function sdPhone(x, y, z) {
    var d2 = sdRR(x, y, PH[0], PH[1], PR);
    var d = Math.hypot(Math.max(d2 + PH[2], 0), z) - PH[2];
    var rr = Math.hypot(x - K.CAMX, y - K.CAMY);
    var wx = rr - (K.RING_R - 0.003), wy = Math.abs(z - (PH[2] + K.RING_H * 0.5 - 0.003)) - K.RING_H * 0.5;
    return Math.min(d, Math.min(Math.max(wx, wy), 0) + Math.hypot(Math.max(wx, 0), Math.max(wy, 0)) - 0.003);
  }
  // how far the phone reaches along a unit direction (local space)
  function phoneSupport(n) {
    var lxy = Math.hypot(n[0], n[1]);
    var b = Math.abs(n[0]) * (PH[0] - PR) + Math.abs(n[1]) * (PH[1] - PR) + (PR - PH[2]) * lxy + PH[2];
    var r = n[0] * K.CAMX + n[1] * K.CAMY + K.RING_R * lxy + n[2] * (PH[2] + (n[2] > 0 ? K.RING_H : 0));
    return Math.max(b, r);
  }

  /* ----------------------------------------------------------------- state */
  var planes = [];                      // [nx, ny, nz, w] in fruit space; flesh is where n.p + w <= 0
  var fleshOn = true, erode = 0;
  var phase = 'play';                   // play -> melt -> turn -> orbit
  var phaseT = 0;
  var pieces = [], beads = [], drops = [];
  var body = {
    yaw: -0.62, pitch: 0.0, lean: -0.1, P: [0, 0, 0], R: mAxis([0, 1, 0], -0.62), rad: 1.12,
    off: [0, 0, 0], offV: [0, 0, 0], wob: [0, 0, 0], wobV: [0, 0, 0], yawV: 0, pitchV: 0, orbT: 0
  };
  var cam = { z: 5.4, tanF: 0.3, baseTan: 0.3, zoom: 1, aspect: 1, shift: [0, 0], w: 1, h: 1 };
  var ptr = { x: 0.5, y: 0.5, sx: 0, sy: 0, down: false, id: -1 };
  var stroke = { anchor: null, entered: false, last: null, trail: [] };
  var fx = { stop: 0, shake: 0, flash: 0, halo: 0, screen: 0, seam: null };
  var gauge = { value: 0, shown: 0, start: 0 };
  var cutCount = 0, lastCutAt = -1, hinted = false;
  var pts, alive, nTotal = 0, nAlive = 0;

  function seedPoints() {
    var target = 5200, n = 0, r = rng(7);
    pts = new Float32Array(target * 3); alive = new Uint8Array(target);
    while (n < target) {
      var x = (r() * 2 - 1) * 0.8, y = (r() * 2 - 1) * 1.1, z = (r() * 2 - 1) * 0.58;
      if (sdMango(x, y, z) < -0.004 && sdPhone(x, y, z) > 0.002) { pts[n * 3] = x; pts[n * 3 + 1] = y; pts[n * 3 + 2] = z; n++; }
    }
    alive.fill(1); nTotal = nAlive = target;
  }
  // 96 directions on a hemisphere, for the caliper reading
  var DIRS = (function () { var a = [], n = 96; for (var i = 0; i < n; i++) { var y = 1 - (i + 0.5) / n, r = Math.sqrt(1 - y * y), ph = i * 2.399963; a.push([Math.cos(ph) * r, Math.sin(ph) * r, y]); } return a; })();
  function caliperMm() {
    // the thinnest dimension of what is left, as a caliper would read it
    var best = 1e9;
    for (var d = 0; d < DIRS.length; d++) {
      var n = DIRS[d], lo = -phoneSupport([-n[0], -n[1], -n[2]]), hi = phoneSupport(n);
      if (fleshOn) for (var i = 0; i < nTotal; i++) { if (!alive[i]) continue; var v = pts[i * 3] * n[0] + pts[i * 3 + 1] * n[1] + pts[i * 3 + 2] * n[2]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi - lo < best) best = hi - lo;
    }
    return Math.max(best / U, 5.4);
  }
  function boundRadius() {
    var m = 0.74 * 0.74;
    if (fleshOn) for (var i = 0; i < nTotal; i++) { if (!alive[i]) continue; var x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2], d = x * x + y * y + z * z; if (d > m) m = d; }
    return Math.sqrt(m) + 0.07;
  }

  /* ---------------------------------------------------------------- camera */
  function layout() {
    var w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    cam.w = w; cam.h = h; cam.aspect = w / h;
    var portrait = cam.aspect < 0.8;
    var viewH = Math.max(2.0 / (portrait ? 0.43 : 0.58), (1.3 / 0.66) / cam.aspect);
    cam.baseTan = viewH / (2 * cam.z); cam.tanF = cam.baseTan * cam.zoom;
    cam.shift = [0, portrait ? -0.05 : 0.05];
  }
  function viewScale() { return [cam.tanF * cam.aspect, cam.tanF]; }
  function rayAt(x, y) {
    var vs = viewScale(), nx = x / cam.w * 2 - 1, ny = 1 - y / cam.h * 2;
    return norm([(nx - cam.shift[0] - fx.sx) * vs[0], (ny - cam.shift[1] - fx.sy) * vs[1], -1]);
  }
  function project(p) {
    var vs = viewScale(), dz = cam.z - p[2];
    var nx = cam.shift[0] + p[0] / (dz * vs[0]), ny = cam.shift[1] + p[1] / (dz * vs[1]);
    return [(nx * 0.5 + 0.5) * cam.w, (0.5 - ny * 0.5) * cam.h, dz];
  }
  function pxPerUnit(dz) { return cam.h / (2 * cam.tanF * dz); }
  fx.sx = 0; fx.sy = 0;

  /* --------------------------------------------------------------- picking */
  function castBody(x, y) {
    var rd = rayAt(x, y), ro = [0, 0, cam.z];
    var lo = mTV(body.R, sub(ro, body.P)), ld = mTV(body.R, rd);
    var R = body.rad, b = dot(lo, ld), c = dot(lo, lo) - R * R, h = b * b - c;
    if (h < 0) return null;
    h = Math.sqrt(h);
    var t = Math.max(-b - h, 0), tF = -b + h;
    for (var i = 0; i < 90; i++) {
      var px = lo[0] + ld[0] * t, py = lo[1] + ld[1] * t, pz = lo[2] + ld[2] * t;
      var dp = sdPhone(px, py, pz), d = dp, mat = 1;
      if (fleshOn) {
        var df = sdMango(px, py, pz);
        for (var k = 0; k < planes.length; k++) { var pv = planes[k][0] * px + planes[k][1] * py + planes[k][2] * pz + planes[k][3]; if (pv > df) df = pv; }
        df += erode;
        if (df < dp) { d = df; mat = 0; }
      }
      if (d < 0.0015) return { t: t, mat: mat, pl: [px, py, pz], pw: add(ro, mul(rd, t)), rd: rd };
      t += d * 0.9;
      if (t > tF) return null;
    }
    return null;
  }

  /* ------------------------------------------------------------------- cut */
  // returns 'cut' | 'turned' (the blade slid along the phone) | 'block' | 'air' | 'miss'
  function strokeCut(ax, ay, bx, by, dry) {
    if (phase !== 'play' || planes.length >= MAXC) return dry ? 0 : 'miss';
    var n = 30, first = -1, lastI = -1, hits = new Array(n + 1), i;
    for (i = 0; i <= n; i++) {
      var t = i / n, h = castBody(ax + (bx - ax) * t, ay + (by - ay) * t);
      hits[i] = h; if (h) { if (first < 0) first = i; lastI = i; }
    }
    if (first < 0) return dry ? 0 : 'miss';
    var mid = (first + lastI) / 2, best = null, bd = 1e9;
    for (i = first; i <= lastI; i++) if (hits[i] && hits[i].mat === 0 && Math.abs(i - mid) < bd) { bd = Math.abs(i - mid); best = hits[i]; }
    var e0 = [ax + (bx - ax) * first / n, ay + (by - ay) * first / n], e1 = [ax + (bx - ax) * lastI / n, ay + (by - ay) * lastI / n];
    if (!best) { if (dry) return 0; blocked(hits[Math.round(mid)] || hits[first], e0, e1); return 'block'; }

    var sW = norm([bx - ax, -(by - ay), 0]);                 // the stroke, parallel to the picture plane
    var Hl = best.pl, sl = mTV(body.R, sW);
    var n0 = norm(cross(sl, mTV(body.R, best.rd)));           // default: straight through, along the view ray
    var bl = norm(cross(sl, n0));
    var found = null, turned = 0;
    for (var kdeg = 0; kdeg <= 88 && !found; kdeg++) {
      for (var sgn = 1; sgn >= -1 && !found; sgn -= 2) {
        var th = sgn * kdeg * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
        var nn = [n0[0] * cs + bl[0] * sn, n0[1] * cs + bl[1] * sn, n0[2] * cs + bl[2] * sn];
        for (var flip = 0; flip < 2; flip++) {
          var q = flip ? [-nn[0], -nn[1], -nn[2]] : nn;
          if (phoneSupport(q) - dot(q, Hl) <= REVEAL) { found = [q[0], q[1], q[2], -dot(q, Hl)]; turned = kdeg; break; }
        }
        if (kdeg === 0) break;
      }
    }
    if (!found) { if (dry) return 0; blocked(best, e0, e1); return 'block'; }

    var cnt = 0, cx = 0, cy = 0, cz = 0;
    for (i = 0; i < nTotal; i++) {
      if (!alive[i]) continue;
      var x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
      if (found[0] * x + found[1] * y + found[2] * z + found[3] > 0) { cnt++; cx += x; cy += y; cz += z; }
    }
    if (dry) return cnt;
    if (cnt < 8) return 'air';
    cx /= cnt; cy /= cnt; cz /= cnt;
    var r2 = 0;
    for (i = 0; i < nTotal; i++) {
      if (!alive[i]) continue;
      var x2 = pts[i * 3], y2 = pts[i * 3 + 1], z2 = pts[i * 3 + 2];
      if (found[0] * x2 + found[1] * y2 + found[2] * z2 + found[3] > 0) { alive[i] = 0; var dd = (x2 - cx) * (x2 - cx) + (y2 - cy) * (y2 - cy) + (z2 - cz) * (z2 - cz); if (dd > r2) r2 = dd; }
    }
    nAlive -= cnt;
    planes.push(found);
    cutCount++;

    var nW = mV(body.R, [found[0], found[1], found[2]]);
    var c = [cx, cy, cz];
    var push = reduce ? 0.35 : 1.0;
    var piece = {
      cut: planes.length - 1, R: body.R.slice(), c: c, cw: add(body.P, mV(body.R, c)),
      vel: add(add(mul(nW, 0.95 * push), mul(sW, 0.55 * push)), [0, 0.55 * push, 0.25 * push]),
      axis: norm(add(cross(nW, [0, 1, 0]), [gauss() * 0.4, gauss() * 0.4, gauss() * 0.4])),
      spin: reduce ? 0.3 : (2.2 + rand() * 2.4) * (rand() < 0.5 ? -1 : 1),
      age: 0, life: reduce ? 0.7 : 2.3, rad: Math.sqrt(r2) + 0.13, fade: 1
    };
    if (pieces.length >= MAXP) pieces.shift();
    pieces.push(piece);

    // the fruit answers the blade
    var frac = cnt / nTotal;
    body.offV = add(body.offV, mul(nW, -(1.4 + 5 * frac)));
    var arm = sub(best.pw, body.P);
    body.wobV = add(body.wobV, mul(cross(arm, mul(nW, -1)), 5.5 + 16 * frac));
    body.rad = boundRadius();

    if (!reduce) { fx.stop = 0.075; fx.shake = 1; }
    fx.flash = 1;
    fx.seam = { a: e0, b: e1, t: 0 };
    spray(best, sW, nW, e0, e1, 0.6 + frac * 2.2);
    sfxSlice(0.5 + frac * 1.6, turned > 2);
    if (turned > 2) { sparkAt(best.pw); }
    buzz(turned > 2 ? [6, 30, 10] : 12);
    lastCutAt = now;
    gauge.value = caliperMm();
    onProgress(turned > 2);
    return turned > 2 ? 'turned' : 'cut';
  }

  function blocked(hit, e0, e1) {
    if (!hit) return;
    fx.seam = { a: e0, b: e1, t: 0, dull: true };
    if (!reduce) { fx.shake = 0.6; body.wobV = add(body.wobV, [gauss() * 1.2, gauss() * 1.2, gauss() * 1.2]); }
    sparkAt(hit.pw); sfxTink(); buzz([4, 24, 4]);
    say('That is the phone. It does not cut.');
  }

  function spray(hit, sW, nW, e0, e1, power) {
    var dz = cam.z - hit.pw[2], ppu = pxPerUnit(dz);
    var mid = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2], hm = project(hit.pw);
    var half = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) / 2 / ppu;
    var count = Math.round((reduce ? 10 : 34) * clamp(power, 0.5, 2.2));
    for (var i = 0; i < count && beads.length < 260; i++) {
      var u = (rand() * 2 - 1) * half;
      var p = add(hit.pw, mul(sW, u + (mid[0] - hm[0]) / ppu * 0));
      var side = rand() < 0.72 ? 1 : -1;
      var vel = add(add(mul(nW, side * (0.25 + rand() * 1.5) * power), mul(sW, gauss() * 0.9)), [gauss() * 0.3, 0.5 + rand() * 1.5, 0.3 + rand() * 1.7]);
      beads.push({ p: p, v: vel, r: 0.008 + rand() * rand() * 0.03, age: 0, life: 0.7 + rand() * 0.9 });
    }
    if (reduce) return;
    var nd = 2 + Math.round(rand() * 3 * power);
    for (var k = 0; k < nd && drops.length < 36; k++) {
      var t = rand(), sx = lerp(e0[0], e1[0], t) + gauss() * 90, sy = lerp(e0[1], e1[1], t) + gauss() * 90;
      var rr = 5 + rand() * rand() * 22;
      drops.push({ x: sx, y: sy, r: rr, vy: 0, born: now + 0.08 + rand() * 0.22, life: 4.5 + rand() * 4, wob: rand() * 6.28, slide: rr > 16 ? 1 : 0 });
    }
  }
  function sparkAt(pw) {
    for (var i = 0; i < 10 && beads.length < 260; i++)
      beads.push({ p: pw.slice(), v: [gauss() * 1.6, 0.4 + rand() * 1.6, 0.6 + rand() * 1.4], r: 0.004 + rand() * 0.006, age: 0, life: 0.25 + rand() * 0.25, spark: 1 });
  }

  function onProgress(turned) {
    var left = nAlive / nTotal;
    if (!hinted) { hinted = true; hero.classList.add('is-cut'); }
    hero.classList.add('is-started'); loadSway();
    if (turned) say('The blade turned along the phone. ' + gauge.value.toFixed(0) + ' millimetres thick now.');
    else say('Sliced. ' + gauge.value.toFixed(0) + ' millimetres thick now.');
    if (left < FLESH_DONE || cutCount >= CUTS_TO_FINISH) finish();
  }
  function finish() {
    if (phase !== 'play') return;
    phase = 'melt'; phaseT = 0;
    hero.classList.add('is-melting'); loadSway();
    sfxMelt();
  }

  /* ---------------------------------------------------------- the photograph */
  // Once the phone has come to rest, the live phone hands over to photographs of the same pose:
  // 35 rendered frames across the idle sway (img/sway), drawn on a small canvas over the stage and
  // blended between neighbours. Take hold of the phone and the live one is back under your finger;
  // let go and it turns home to the photograph. If the frames never arrive, the live phone stays.
  var REST = 0.4, TWO_PI = Math.PI * 2;
  // how far the camera comes in once the phone is found: it should stand about two thirds of the screen tall
  var ZOOM_FOUND = 0.57;
  // ...and by then it has stopped hovering and stands on the ground: 0 while it floats, 1 once it has landed
  var FOOT_Y = 0.04 - PH[1];
  function landed() { var k = phase === 'turn' ? clamp(phaseT / (reduce ? 0.01 : 1.9), 0, 1) : phase === 'orbit' ? 1 : 0; return k * k * (3 - 2 * k); }
  var photo = document.getElementById('photo'), pctx = photo && photo.getContext ? photo.getContext('2d') : null;
  var SW = { n: 35, y0: 0.186, y1: 0.614, w: 660, h: 1200, pxmm: 6.8, imgs: [], ready: false, asked: false, a: 0, f: -9, cssW: 0, cssH: 0, drawnA: -1, lastHeld: -9 };
  function loadSway() {
    if (SW.asked || !pctx) return; SW.asked = true;
    var left = SW.n;
    function one(i) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () {
        var done = function () { SW.imgs[i] = im; if (--left === 0) { SW.ready = true; sizePhoto(); } };
        if (im.decode) im.decode().then(done, done); else done();
      };
      im.src = 'img/sway/s_' + (i < 10 ? '0' : '') + i + '.webp';
    }
    for (var i = 0; i < SW.n; i++) one(i);
  }
  function restYaw() { var y = body.yaw + ptr.sx * 0.22 * 0.4; return y - Math.round((y - REST) / TWO_PI) * TWO_PI; }
  function photoScale() { return pxPerUnit(cam.z - body.P[2]) * U / SW.pxmm; }   // CSS px per frame px
  function sizePhoto() {
    if (!pctx) return;
    var s = photoScale(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    SW.cssW = SW.w * s; SW.cssH = SW.h * s;
    var bw = Math.max(2, Math.round(SW.cssW * dpr)), bh = Math.max(2, Math.round(SW.cssH * dpr));
    if (photo.width !== bw || photo.height !== bh) { photo.width = bw; photo.height = bh; SW.f = -9; }
    photo.style.width = SW.cssW.toFixed(2) + 'px'; photo.style.height = SW.cssH.toFixed(2) + 'px';
  }
  function paintFrames(c, f, x, y, w, h) {
    var i0 = Math.floor(f), k = f - i0;
    c.globalAlpha = 1; c.drawImage(SW.imgs[i0], x, y, w, h);
    if (k > 0.02 && i0 + 1 < SW.n) { c.globalAlpha = k; c.drawImage(SW.imgs[i0 + 1], x, y, w, h); c.globalAlpha = 1; }
  }
  function updatePhoto(dtReal) {
    if (!pctx) return;
    var ry = restYaw(), ok = SW.ready && !ptr.down && (phase === 'orbit' || (phase === 'turn' && phaseT > (reduce ? 0.3 : 1.9))) &&
      ry > SW.y0 - 0.006 && ry < SW.y1 + 0.006 && Math.abs(body.pitch) < 0.012 && Math.abs(body.yawV) < 0.06 && len(body.wob) < 0.004;
    SW.a = ok ? Math.min(1, SW.a + dtReal / 0.65) : Math.max(0, SW.a - dtReal / 0.1);
    if (SW.a <= 0) { if (SW.drawnA !== 0) { photo.style.opacity = '0'; SW.drawnA = 0; } return; }
    if (Math.abs(photoScale() * SW.w - SW.cssW) > 0.5) sizePhoto();
    var f = clamp((ry - SW.y0) / (SW.y1 - SW.y0), 0, 1) * (SW.n - 1);
    if (Math.abs(f - SW.f) > 0.015) {
      SW.f = f; pctx.imageSmoothingQuality = 'high';
      pctx.clearRect(0, 0, photo.width, photo.height); paintFrames(pctx, f, 0, 0, photo.width, photo.height);
    }
    var c = project(body.P), e = SW.a * SW.a * (3 - 2 * SW.a);
    photo.style.transform = 'translate3d(' + (c[0] - SW.cssW / 2).toFixed(2) + 'px,' + (c[1] - SW.cssH / 2).toFixed(2) + 'px,0)';
    if (Math.abs(e - SW.drawnA) > 0.004 || (e === 1 && SW.drawnA !== 1)) { photo.style.opacity = e.toFixed(3); SW.drawnA = e; }
  }
  // the frame the share card keeps: the stage, with the photograph on it when that is what is showing
  function stillOf() {
    if (!pctx || SW.a < 0.5 || SW.f < 0) return stage;
    var k = document.createElement('canvas'); k.width = stage.width; k.height = stage.height;
    var kc = k.getContext('2d'), r = stage.width / cam.w, c = project(body.P);
    kc.drawImage(stage, 0, 0); kc.imageSmoothingQuality = 'high';
    paintFrames(kc, SW.f, (c[0] - SW.cssW / 2) * r, (c[1] - SW.cssH / 2) * r, SW.cssW * r, SW.cssH * r);
    return k;
  }

  /* ------------------------------------------------------------------- DOM */
  var elGauge = document.getElementById('gauge'), elLive = document.getElementById('live');
  var elAuto = document.getElementById('autoSlice'), elSound = document.getElementById('soundBtn'), elAgain = document.getElementById('againBtn');
  function say(t) { if (elLive) elLive.textContent = t; }
  var snapCb = null;
  function emit(name, detail) { try { document.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (err) { /* no listeners is fine */ } }
  /* the rule up the right edge: one tick a millimetre, 0 at the bottom, 120 at the top */
  (function () {
    var el = document.getElementById('ruleTicks'); if (!el) return;
    for (var d = '', m = 0; m <= 120; m++) d += 'M16 ' + (120 - m) + 'h-' + (m % 10 === 0 ? 14 : m % 5 === 0 ? 8 : 4);
    el.setAttribute('d', d);
  })();
  var gShown = -1;
  function paintGauge(v) {
    if (!elGauge) return;
    var k = clamp((v - 5.4) / Math.max(gauge.start - 5.4, 1), 0, 1);
    var g = Math.round(clamp(v / 120, 0, 1) * 2000) / 2000;
    if (g !== gShown) { gShown = g; hero.style.setProperty('--g', g); }
    elGauge.textContent = v >= 9.95 ? v.toFixed(0) : v.toFixed(1);   // whole millimetres of fruit; the decimal only matters at 5.4
    elGauge.style.fontVariationSettings = '"wdth" ' + (75 + 50 * k).toFixed(1) + ', "wght" ' + (300 + 250 * (1 - k)).toFixed(0);
  }
  var gestured = false;
  function buzz(p) { if (gestured && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* not allowed, fine */ } } }

  /* ----------------------------------------------------------------- sound */
  var soundOn = false, ac = null, master = null, noiseBuf = null;
  function ensureAudio() {
    if (ac) return true;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ac = new AC(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function noise(dur, f0, f1, q, gain, type, at) {
    var t = ac.currentTime + (at || 0), s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function tone(freq, dur, gain, at, type, bend) {
    var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t); if (bend) o.frequency.exponentialRampToValueAtTime(freq * bend, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function sfxSlice(power, turned) {
    if (!soundOn || !ac) return;
    noise(0.13, 5200, 900, 1.2, 0.5, 'bandpass');                    // the blade
    noise(0.22, 900, 180, 0.8, 0.35 * power, 'lowpass', 0.03);       // wet flesh
    tone(150, 0.16, 0.22 * power, 0.02, 'sine', 0.45);               // the weight of the piece
    if (turned) sfxTink(0.05);
  }
  function sfxTink(at) {
    if (!soundOn || !ac) return;
    tone(2090, 0.32, 0.16, at || 0); tone(3140, 0.22, 0.09, at || 0); tone(4710, 0.12, 0.05, at || 0);
  }
  function sfxMelt() { if (!soundOn || !ac) return; noise(0.9, 300, 2400, 0.7, 0.22, 'bandpass'); }
  function sfxReveal() { if (!soundOn || !ac) return; tone(392, 1.6, 0.10, 0); tone(587.3, 1.6, 0.08, 0.08); tone(880, 1.8, 0.06, 0.16); }

  /* -------------------------------------------------------------------- GL */
  var gl = stage.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { hero.classList.add('no-gl'); return; }
  var P = {}, vaoTri, vaoStamp, vaoBead, vaoBlade, bufStamp, bufBead, bufBeadJ, bufBlade, texMark, texScreen;
  var fboScene = null, fboA = null, fboB = null, backW = 0, backH = 0, ss = 1, lost = false;

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('MANGO shader', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function program(vs, fs) {
    var a = shader(gl.VERTEX_SHADER, vs), b = shader(gl.FRAGMENT_SHADER, fs); if (!a || !b) return null;
    var p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('MANGO link', gl.getProgramInfoLog(p)); return null; }
    var u = {}; return { p: p, u: function (n) { if (!(n in u)) u[n] = gl.getUniformLocation(p, n); return u[n]; } };
  }
  function target(w, h) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { f: f, t: t, w: w, h: h };
  }
  function freeTarget(t) { if (t) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); } }
  function canvasTexture(cv) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  var MARK_D = 'M42.35,6.56c13.80,-2.95 25.63,5.91 31.55,19.72c3.94,8.87 5.91,18.73 7.88,26.62c1.18,4.93 2.95,7.88 4.93,10.84c2.46,3.94 1.97,7.88 0,11.83c-1.47,2.95 -1.97,4.93 -3.94,7.88c-5.42,7.88 -15.77,11.33 -27.60,10.35c-17.74,-1.47 -35.49,-13.31 -42.89,-32.04c-0.23,-0.61 -0.45,-1.23 -0.66,-1.86c5.87,-0.53 10.79,-5.10 11.54,-11.20l0.72,-5.87c0.86,-7.02 -4.13,-13.42 -11.16,-14.28l-0.51,-0.06c0.94,-2.49 2.12,-4.88 3.52,-7.13c5.91,-9.36 15.77,-13.31 26.62,-14.79z';
  function markCanvas() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 512; var c = cv.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.scale(5.12, 5.12); c.fillStyle = '#fff'; c.fill(new Path2D(MARK_D));
    return cv;
  }
  function screenCanvas() {
    // the lock screen: a cut face of the fruit for a wallpaper, the visitor's own time on top
    var w = 512, h = 1088, cv = document.createElement('canvas'); cv.width = w; cv.height = h; var c = cv.getContext('2d');
    var g = c.createRadialGradient(w * 0.5, h * 0.62, 20, w * 0.5, h * 0.62, h * 0.72);
    g.addColorStop(0, '#fff0b8'); g.addColorStop(0.18, '#ffd24a'); g.addColorStop(0.5, '#f7a315'); g.addColorStop(0.8, '#e2531f'); g.addColorStop(1, '#7c2413');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.16; c.strokeStyle = '#fff6d0'; c.lineWidth = 2;
    for (var i = 0; i < 80; i++) { var a = i / 80 * Math.PI * 2 + Math.sin(i * 7.3) * 0.05, r0 = 60 + (i * 37 % 50), r1 = 380 + (i * 53 % 380); c.beginPath(); c.moveTo(w * 0.5 + Math.cos(a) * r0, h * 0.62 + Math.sin(a) * r0 * 1.25); c.lineTo(w * 0.5 + Math.cos(a) * r1, h * 0.62 + Math.sin(a) * r1 * 1.25); c.stroke(); }
    c.globalAlpha = 1;
    var d = new Date(), hh = d.getHours(), mm = d.getMinutes();
    var fam = '"Mona Sans", system-ui, sans-serif';
    c.fillStyle = 'rgba(255,252,240,0.96)'; c.textAlign = 'center';
    c.font = '500 30px ' + fam;
    c.fillText(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), w / 2, 196);
    c.font = '300 190px ' + fam;
    c.fillText((hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, w / 2, 370);
    c.fillStyle = 'rgba(255,252,240,0.9)'; c.fillRect(w / 2 - 70, h - 34, 140, 8);
    return cv;
  }

  function initGL() {
    P.scene = program(G.quadVS, G.sceneFS); P.decay = program(G.quadVS, G.decayFS); P.stamp = program(G.stampVS, G.stampFS);
    P.comp = program(G.quadVS, G.compFS); P.bead = program(G.beadVS, G.beadFS); P.blade = program(G.bladeVS, G.bladeFS);
    for (var k in P) if (!P[k]) { hero.classList.add('no-gl'); return false; }
    vaoTri = gl.createVertexArray();
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    function inst(n, extra) {
      var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, n * 16, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
      var b2 = null;
      if (extra) { b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.bufferData(gl.ARRAY_BUFFER, n * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1); }
      gl.bindVertexArray(null); return [vao, b, b2];
    }
    var a = inst(64); vaoStamp = a[0]; bufStamp = a[1];
    var b = inst(280, true); vaoBead = b[0]; bufBead = b[1]; bufBeadJ = b[2];
    vaoBlade = gl.createVertexArray(); gl.bindVertexArray(vaoBlade);
    bufBlade = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufBlade); gl.bufferData(gl.ARRAY_BUFFER, 4 * 4 * 96, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    texMark = canvasTexture(markCanvas()); texScreen = canvasTexture(screenCanvas());
    fboScene = fboA = fboB = null; backW = backH = 0;
    return true;
  }
  function resize() {
    layout();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(2, Math.round(cam.w * dpr)), h = Math.max(2, Math.round(cam.h * dpr));
    if (stage.width !== w || stage.height !== h) { stage.width = w; stage.height = h; }
    var sw = Math.max(2, Math.round(cam.w * ss)), sh = Math.max(2, Math.round(cam.h * ss));
    if (!fboScene || fboScene.w !== sw || fboScene.h !== sh) { freeTarget(fboScene); fboScene = target(sw, sh); }
    var dw = Math.max(2, Math.round(cam.w * 0.5)), dh = Math.max(2, Math.round(cam.h * 0.5));
    if (!fboA || fboA.w !== dw || fboA.h !== dh) { freeTarget(fboA); freeTarget(fboB); fboA = target(dw, dh); fboB = target(dw, dh); }
    backW = w; backH = h;
    if (SW.ready) sizePhoto();
  }

  /* ------------------------------------------------------------------ loop */
  var now = 0, last = 0, raf = 0, visible = true, frames = 0, accMs = 0, accN = 0, lastTune = 0;
  var f32 = function (a) { return new Float32Array(a); };

  function update(dt, dtReal) {
    var i;
    // pointer parallax and the idle turn
    ptr.sx += (ptr.x - 0.5 - ptr.sx) * Math.min(1, dtReal * 4); ptr.sy += (ptr.y - 0.5 - ptr.sy) * Math.min(1, dtReal * 4);
    if (phase === 'play') {
      if (!reduce) body.yaw += dt * 0.26;
    } else if (phase === 'melt') {
      phaseT += dtReal; erode = Math.pow(clamp(phaseT / 0.85, 0, 1), 2.2) * 0.34;
      if (!reduce && beads.length < 240 && fleshOn) for (i = 0; i < 6; i++) { var j = (rand() * nTotal) | 0; if (alive[j]) beads.push({ p: add(body.P, mV(body.R, [pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2]])), v: [gauss() * 1.2, 0.3 + rand() * 1.4, gauss() * 1.2 + 0.6], r: 0.008 + rand() * 0.02, age: 0, life: 0.6 + rand() * 0.6 }); }
      if (phaseT > 0.85) {
        fleshOn = false; erode = 0; alive.fill(0); nAlive = 0; body.rad = boundRadius(); gauge.value = 5.4;
        phase = 'turn'; phaseT = 0; hero.classList.remove('is-melting'); hero.classList.add('is-found');
        body.turnFrom = body.yaw; var twoPi = Math.PI * 2;
        body.turnTo = Math.round((body.yaw - 0.4) / twoPi) * twoPi + 0.4 + twoPi * (reduce ? 0 : 1);
        if (body.turnTo - body.yaw < Math.PI) body.turnTo += twoPi * (reduce ? 0 : 0);
        for (i = 0; i < drops.length; i++) drops[i].life = Math.min(drops[i].life, now - drops[i].born + 0.3 + rand() * 0.9);
        sfxReveal(); say('Mango, a phone 5.4 millimetres thick. Thinner than the stone it replaced.'); emit('mango:found', { cuts: cutCount });
      }
    } else if (phase === 'turn') {
      phaseT += dtReal; var k = clamp(phaseT / (reduce ? 0.01 : 1.9), 0, 1), e = 1 - Math.pow(1 - k, 4);
      body.yaw = lerp(body.turnFrom, body.turnTo, e); cam.zoom = lerp(1, ZOOM_FOUND, e); cam.tanF = cam.baseTan * cam.zoom;
      fx.screen = clamp((phaseT - 0.5) / 0.8, 0, 1); fx.halo = Math.max(0, Math.sin(clamp((phaseT - 0.9) / 1.2, 0, 1) * Math.PI));
      if (k >= 1 && phaseT > 2.2) { phase = 'orbit'; body.yawV = 0; body.orbT = 0; }
    } else if (phase === 'orbit') {
      fx.screen = 1;
      if (!ptr.down) {
        body.yaw += body.yawV * dtReal; body.pitch += body.pitchV * dtReal; body.yawV *= Math.exp(-dtReal * 2.2); body.pitchV *= Math.exp(-dtReal * 4); body.pitch += (0 - body.pitch) * Math.min(1, dtReal * 1.2);
        if (!reduce) { var s0 = Math.sin(body.orbT * 0.45); body.orbT += dtReal; body.yaw += (Math.sin(body.orbT * 0.45) - s0) * 0.17; }
        // left alone for a moment, it turns home to the rest pose, where the photograph is
        if (now - SW.lastHeld > 1.6) { var sw = reduce ? 0 : Math.sin(body.orbT * 0.45) * 0.17, home = body.yaw - sw; home = Math.round((home - REST) / TWO_PI) * TWO_PI + REST - home; body.yaw += home * Math.min(1, dtReal * 2.6); }
      } else SW.lastHeld = now;
    }
    // springs: recoil and wobble
    for (i = 0; i < 3; i++) {
      body.offV[i] += (-body.off[i] * 90 - body.offV[i] * 11) * dt; body.off[i] += body.offV[i] * dt;
      body.wobV[i] += (-body.wob[i] * 70 - body.wobV[i] * 8) * dt; body.wob[i] += body.wobV[i] * dt;
    }
    var bob = reduce ? 0 : Math.sin(now * 0.9) * 0.018 * (1 - landed());
    body.P = [body.off[0], 0.04 + bob + body.off[1], body.off[2]];
    var par = phase === 'orbit' ? 0.4 : 1;
    var R = mMul(mAxis([0, 1, 0], body.yaw + ptr.sx * 0.22 * par), mAxis([0, 0, 1], phase === 'play' || phase === 'melt' ? body.lean : body.lean * (1 - clamp(phaseT / 1.2, 0, 1)) * (phase === 'turn' ? 1 : 0)));
    R = mMul(mAxis([1, 0, 0], body.pitch + ptr.sy * 0.14 * par + 0.04), R);
    var wl = len(body.wob); if (wl > 1e-5) R = mMul(mAxis(mul(body.wob, 1 / wl), wl), R);
    body.R = R;

    for (i = pieces.length - 1; i >= 0; i--) {
      var pc = pieces[i]; pc.age += dt;
      pc.vel[1] -= (reduce ? 1.2 : 7.2) * dt; pc.cw = add(pc.cw, mul(pc.vel, dt));
      pc.R = mMul(mAxis(pc.axis, pc.spin * dt), pc.R);
      pc.P = sub(pc.cw, mV(pc.R, pc.c));
      pc.fade = clamp((pc.life - pc.age) / (reduce ? 0.5 : 0.45), 0, 1);
      if (pc.age > pc.life) pieces.splice(i, 1);
    }
    for (i = beads.length - 1; i >= 0; i--) {
      var bd = beads[i]; bd.age += dt; bd.v[1] -= 6.5 * dt; bd.p = add(bd.p, mul(bd.v, dt));
      if (bd.age > bd.life) beads.splice(i, 1);
    }
    for (i = drops.length - 1; i >= 0; i--) {
      var dr = drops[i], a = now - dr.born; if (a < 0) continue;
      if (dr.slide && a > 0.5) { dr.vy = Math.min(dr.vy + (20 + dr.r * 5) * dtReal, 60 + dr.r * 7); dr.y += dr.vy * dtReal * (0.6 + 0.4 * Math.sin(now * 2.3 + dr.wob)); dr.x += Math.sin(now * 1.7 + dr.wob) * 6 * dtReal; }
      if (a > dr.life || dr.y > cam.h + 40) drops.splice(i, 1);
    }
    fx.stop = Math.max(0, fx.stop - dtReal); fx.shake *= Math.exp(-dtReal * 14); fx.flash *= Math.exp(-dtReal * 16);
    if (fx.seam) { fx.seam.t += dtReal; if (fx.seam.t > 0.22) fx.seam = null; }
    fx.sx = reduce ? 0 : gauss() * 0.006 * fx.shake; fx.sy = reduce ? 0 : gauss() * 0.006 * fx.shake;
    // the reading follows the fruit
    var gk = Math.min(1, dtReal * 9); gauge.shown += (gauge.value - gauge.shown) * gk;
    if (Math.abs(gauge.shown - gauge.value) < 0.04) gauge.shown = gauge.value;
    paintGauge(gauge.shown);
    updatePhoto(dtReal);
  }

  function draw() {
    var vs = viewScale(), i, n;
    /* 1. the scene */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene.f); gl.viewport(0, 0, fboScene.w, fboScene.h); gl.disable(gl.BLEND);
    var s = P.scene; gl.useProgram(s.p); gl.bindVertexArray(vaoTri);
    gl.uniform2f(s.u('uRes'), fboScene.w, fboScene.h); gl.uniform1f(s.u('uTime'), now);
    gl.uniform3f(s.u('uCamPos'), 0, 0, cam.z); gl.uniform2f(s.u('uView'), vs[0], vs[1]);
    gl.uniform2f(s.u('uShift'), cam.shift[0] + fx.sx, cam.shift[1] + fx.sy);
    var pl = new Float32Array(MAXC * 4); for (i = 0; i < planes.length; i++) pl.set(planes[i], i * 4);
    gl.uniform4fv(s.u('uPlane[0]'), pl); gl.uniform1i(s.u('uNCut'), planes.length);
    gl.uniformMatrix3fv(s.u('uBodyR'), false, f32(body.R)); gl.uniform3fv(s.u('uBodyP'), f32(body.P)); gl.uniform1f(s.u('uBodyRad'), SW.a >= 1 ? 0 : body.rad);   // under the photograph there is no live phone to draw
    gl.uniform1f(s.u('uErode'), erode); gl.uniform1f(s.u('uFlesh'), fleshOn ? 1 : 0);
    n = Math.min(pieces.length, MAXP);
    var pr = new Float32Array(MAXP * 9), pp = new Float32Array(MAXP * 3), pb = new Float32Array(MAXP * 4), pf = new Float32Array(MAXP), pcI = new Int32Array(MAXP);
    for (i = 0; i < n; i++) { var pc = pieces[i]; pr.set(pc.R, i * 9); pp.set(pc.P || sub(pc.cw, mV(pc.R, pc.c)), i * 3); pb.set([pc.c[0], pc.c[1], pc.c[2], pc.rad], i * 4); pf[i] = pc.fade; pcI[i] = pc.cut; }
    gl.uniform1i(s.u('uNPiece'), n); gl.uniformMatrix3fv(s.u('uPcR[0]'), false, pr); gl.uniform3fv(s.u('uPcP[0]'), pp);
    gl.uniform4fv(s.u('uPcB[0]'), pb); gl.uniform1fv(s.u('uPcFade[0]'), pf); gl.uniform1iv(s.u('uPcCut[0]'), pcI);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texMark); gl.uniform1i(s.u('uMark'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texScreen); gl.uniform1i(s.u('uScreen'), 1);
    gl.uniform1f(s.u('uScreenOn'), fx.screen); gl.uniform1f(s.u('uHalo'), fx.halo);
    gl.uniform3f(s.u('uBg0'), 0.975, 0.965, 0.94); gl.uniform3f(s.u('uBg1'), 0.957, 0.945, 0.918);
    // the ground comes up to meet the phone as the camera comes in: the wide soft shadow shrinks to the
    // phone's footprint and a tight one appears where its foot stands
    var land = landed();
    gl.uniform4f(s.u('uSh'), lerp(0, 0.05, land), lerp(-1.44, FOOT_Y - 0.04, land), lerp(0.66, 0.3, land), lerp(0.075, 0.034, land));
    gl.uniform4f(s.u('uCt'), 0.01, FOOT_Y - 0.012, 0.25, 0.014); gl.uniform1f(s.u('uContact'), land);
    gl.uniform1f(s.u('uShadow'), 1); gl.uniform1f(s.u('uExposure'), 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* 2. juice on the glass: decay the trails, then stamp the live drops */
    var tmp = fboA; fboA = fboB; fboB = tmp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboA.f); gl.viewport(0, 0, fboA.w, fboA.h);
    var d = P.decay; gl.useProgram(d.p); gl.bindVertexArray(vaoTri);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fboB.t); gl.uniform1i(d.u('uPrev'), 0);
    gl.uniform1f(d.u('uDecay'), 0.93); gl.uniform2f(d.u('uPx'), 1 / fboA.w, 1 / fboA.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    n = 0; var sd = new Float32Array(64 * 4);
    for (i = 0; i < drops.length && n < 64; i++) {
      var dr = drops[i], a = now - dr.born; if (a < 0) continue;
      var grow = a < 0.14 ? 1.25 * Math.sin(a / 0.14 * Math.PI * 0.5) : 1 + 0.25 * Math.exp(-(a - 0.14) * 9);
      var out = clamp((dr.life - a) / 0.8, 0, 1);
      sd.set([dr.x, dr.y, dr.r * grow * (0.4 + 0.6 * out), out], n * 4); n++;
    }
    if (n) {
      var st = P.stamp; gl.useProgram(st.p); gl.bindVertexArray(vaoStamp);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufStamp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sd.subarray(0, n * 4));
      gl.uniform2f(st.u('uInv'), 1 / cam.w, 1 / cam.h);
      gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      gl.colorMask(true, false, false, false); gl.uniform1f(st.u('uScale'), 0.42); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.colorMask(false, true, false, false); gl.uniform1f(st.u('uScale'), 1.0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.colorMask(true, true, true, true); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    }

    /* 3. to the screen */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, backW, backH);
    var c = P.comp; gl.useProgram(c.p); gl.bindVertexArray(vaoTri);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fboScene.t); gl.uniform1i(c.u('uScene'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fboA.t); gl.uniform1i(c.u('uDrops'), 1);
    gl.uniform2f(c.u('uScenePx'), 1 / fboScene.w, 1 / fboScene.h); gl.uniform2f(c.u('uDropPx'), 1 / fboA.w, 1 / fboA.h);
    gl.uniform1f(c.u('uTime'), now); gl.uniform1f(c.u('uFlash'), reduce ? 0 : fx.flash);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* 4. juice in the air */
    n = Math.min(beads.length, 280);
    if (n) {
      var bi = new Float32Array(n * 4), bj = new Float32Array(n * 4);
      for (i = 0; i < n; i++) {
        var b = beads[i], q = project(b.p), ppu = pxPerUnit(q[2]);
        var q2 = project(add(b.p, mul(b.v, 0.016))), vx = q2[0] - q[0], vy = q2[1] - q[1], sp = Math.hypot(vx, vy);
        var al = clamp((b.life - b.age) / 0.18, 0, 1) * clamp(b.age / 0.03, 0, 1);
        bi.set([q[0], q[1], Math.max(b.r * ppu, 1.2), b.spark ? al * 0.9 : al], i * 4);
        bj.set([vx, vy, Math.min(sp * 0.09, 2.2), 0], i * 4);
      }
      var bp = P.bead; gl.useProgram(bp.p); gl.bindVertexArray(vaoBead);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufBead); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bi);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufBeadJ); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bj);
      gl.uniform2f(bp.u('uInv'), 1 / cam.w, 1 / cam.h);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    /* 5. the blade */
    drawBlade();
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  function drawBlade() {
    var tr = stroke.trail, verts = [], i;
    while (tr.length && now - tr[0].t > 0.16) tr.shift();
    function ribbon(ptsArr, widthAt, alphaAt) {
      for (var j = 0; j < ptsArr.length; j++) {
        var a = ptsArr[Math.max(j - 1, 0)], b = ptsArr[Math.min(j + 1, ptsArr.length - 1)];
        var dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = widthAt(j), al = alphaAt(j);
        verts.push(ptsArr[j].x + nx * w, ptsArr[j].y + ny * w, 1, al, ptsArr[j].x - nx * w, ptsArr[j].y - ny * w, -1, al);
      }
    }
    var bp = P.blade; gl.useProgram(bp.p); gl.bindVertexArray(vaoBlade); gl.uniform2f(bp.u('uInv'), 1 / cam.w, 1 / cam.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufBlade);
    if (tr.length > 1) {
      verts = []; var m = Math.min(tr.length, 40), from = tr.length - m, sub2 = tr.slice(from);
      ribbon(sub2, function (j) { return 1 + 5.5 * (j / (m - 1)); }, function (j) { return clamp(1 - (now - sub2[j].t) / 0.16, 0, 1) * (j / (m - 1)); });
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(verts)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, verts.length / 4);
    }
    if (fx.seam && !reduce) {
      verts = []; var s = fx.seam, k = s.t / 0.22, ex = (s.b[0] - s.a[0]) * 0.35, ey = (s.b[1] - s.a[1]) * 0.35, seg = [];
      for (i = 0; i <= 12; i++) { var u = i / 12; seg.push({ x: lerp(s.a[0] - ex, s.b[0] + ex, u), y: lerp(s.a[1] - ey, s.b[1] + ey, u) }); }
      ribbon(seg, function (j) { return (s.dull ? 1.5 : 3.4) * Math.sin(j / 12 * Math.PI) * (1 - k) + 0.4; }, function (j) { return (1 - k) * (1 - k) * Math.sin(j / 12 * Math.PI); });
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(verts)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, verts.length / 4);
    }
  }

  var probe = null, tuneLock = 0;
  function tune(dms) {
    // Quality ladder on the delivered frame time (PATTERNS.md: skip throttled-tab samples).
    // A downgrade is a probe: if the frame time does not improve, the fill rate was never the
    // limit (a background tab, a 30 Hz panel), so the resolution goes back up and stays there.
    if (dms > 250) return; accMs += dms; accN++;
    if (accN < 45 || now - lastTune < 1.2) return;
    var avg = accMs / accN; accMs = 0; accN = 0; lastTune = now;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), top = Math.min(Math.max(dpr, 1) * 1.25, 2), prev = ss;
    if (probe) {
      if (avg > probe.avg * 0.93) { ss = probe.ss; tuneLock = now + 20; }
      probe = null;
    } else if (avg > 21 && ss > 0.5 && now > tuneLock) { probe = { ss: ss, avg: avg }; ss = Math.max(0.5, ss * 0.8); }
    else if (avg < 12.5 && ss < top) ss = Math.min(top, ss * 1.12);
    if (Math.abs(ss - prev) > 0.01) resize();
    window.__mango.avg = avg; window.__mango.ss = ss;
  }

  function frame(tms) {
    raf = requestAnimationFrame(frame);
    var t = tms / 1000, dtReal = Math.min(t - last, 0.1); if (!last) dtReal = 0.016; last = t; now = t;
    if (!visible || lost) return;
    tune(dtReal * 1000);
    var dt = Math.min(dtReal, 0.05) * (fx.stop > 0 ? 0.06 : 1);
    update(dt, dtReal); draw();
    // a still of this exact frame, taken before the browser composites it (no preserved buffer needed)
    if (snapCb) { var cb = snapCb; snapCb = null; try { cb(stillOf()); } catch (err) { /* a failed still must not stop the loop */ } }
    if (++frames === 2) hero.classList.add('is-live');
  }

  /* ----------------------------------------------------------------- input */
  function local(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  stage.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var p = local(e); ptr.down = true; ptr.id = e.pointerId; ptr.lx = p[0]; ptr.ly = p[1]; gestured = true;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    stroke.trail = [{ x: p[0], y: p[1], t: now }]; stroke.anchor = p; stroke.entered = !!castBody(p[0], p[1]); stroke.start = p;
  });
  stage.addEventListener('pointermove', function (e) {
    var p = local(e); ptr.x = p[0] / cam.w; ptr.y = p[1] / cam.h;
    if (!ptr.down || e.pointerId !== ptr.id) return;
    if (phase === 'orbit') {
      var dx = p[0] - ptr.lx, dy = p[1] - ptr.ly; body.yaw += dx * 0.008; body.pitch = clamp(body.pitch + dy * 0.005, -0.7, 0.7);
      body.yawV = dx * 0.008 * 60 * 0.5; body.pitchV = 0; ptr.lx = p[0]; ptr.ly = p[1]; return;
    }
    if (phase !== 'play') return;
    var lastP = stroke.trail[stroke.trail.length - 1];
    if (Math.hypot(p[0] - lastP.x, p[1] - lastP.y) < 2) return;
    stroke.trail.push({ x: p[0], y: p[1], t: now });
    var inside = !!castBody(p[0], p[1]);
    if (inside) { stroke.entered = true; }
    else if (stroke.entered) {
      if (now - lastCutAt > 0.09) strokeCut(stroke.anchor[0], stroke.anchor[1], p[0], p[1]);
      stroke.entered = false; stroke.anchor = p;
    } else { stroke.anchor = p; }
  });
  function endStroke(e) {
    if (e.pointerId !== ptr.id) return;
    var p = local(e); ptr.down = false;
    if (phase === 'play' && stroke.entered && stroke.anchor) {
      var dx = p[0] - stroke.anchor[0], dy = p[1] - stroke.anchor[1], l = Math.hypot(dx, dy);
      if (l > 36 && e.type !== 'pointercancel') { var k = (l + Math.max(cam.w, cam.h)) / l; strokeCut(stroke.anchor[0] - dx * 0.2, stroke.anchor[1] - dy * 0.2, stroke.anchor[0] + dx * k, stroke.anchor[1] + dy * k); }
    }
    stroke.entered = false; stroke.anchor = null;
  }
  stage.addEventListener('pointerup', endStroke); stage.addEventListener('pointercancel', endStroke);
  window.addEventListener('pointermove', function (e) { if (!ptr.down) { var r = stage.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / cam.w; ptr.y = (e.clientY - r.top) / cam.h; } }, { passive: true });

  // the same cut without a pointer: a button, so the keyboard and a switch can do it too
  function autoSlice() {
    if (phase !== 'play') return;
    var c = project(body.P), ppu = pxPerUnit(c[2]), best = null, bestN = 0, L = 1.7 * ppu;
    for (var t = 0; t < 12; t++) {
      var ang = rand() * Math.PI, off = gauss() * 0.3 * ppu;
      var dx = Math.cos(ang), dy = Math.sin(ang), ox = c[0] - dy * off, oy = c[1] + dx * off;
      var cand = [ox - dx * L, oy - dy * L, ox + dx * L, oy + dy * L];
      var got = strokeCut(cand[0], cand[1], cand[2], cand[3], true);
      if (got > bestN) { bestN = got; best = cand; }
    }
    if (!best || bestN < 8) { finish(); return; }
    strokeCut(best[0], best[1], best[2], best[3]);
    if (!reduce) { stroke.trail = []; for (var i = 0; i <= 10; i++) stroke.trail.push({ x: lerp(best[0], best[2], i / 10), y: lerp(best[1], best[3], i / 10), t: now - 0.1 + i * 0.01 }); }
  }
  if (elAuto) elAuto.addEventListener('click', autoSlice);
  if (elSound) elSound.addEventListener('click', function () {
    soundOn = !soundOn; if (soundOn) { if (!ensureAudio()) { soundOn = false; } else if (ac.state === 'suspended') ac.resume(); }
    elSound.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); elSound.querySelector('[data-label]').textContent = soundOn ? 'Sound: on' : 'Sound: off';
    if (soundOn) sfxTink();
  });
  function reset() {
    planes = []; pieces = []; beads = []; drops = []; fleshOn = true; erode = 0; phase = 'play'; phaseT = 0; cutCount = 0;
    alive.fill(1); nAlive = nTotal; body.rad = 1.12; body.yaw = -0.62; body.pitch = 0; fx.screen = 0; fx.halo = 0; cam.zoom = 1; cam.tanF = cam.baseTan; hinted = true;
    SW.a = 0; SW.lastHeld = -9; if (photo) { photo.style.opacity = '0'; SW.drawnA = 0; }
    gauge.value = gauge.start; hero.classList.remove('is-found', 'is-melting', 'is-started');
    say('A whole mango again.'); emit('mango:reset', {});
  }
  if (elAgain) elAgain.addEventListener('click', reset);

  /* ------------------------------------------------------------- lifecycle */
  stage.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });
  stage.addEventListener('webglcontextrestored', function () { lost = false; if (initGL()) resize(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting && !document.hidden; }, { threshold: 0.02 }).observe(hero);
  document.addEventListener('visibilitychange', function () { if (document.hidden) visible = false; else { var r = hero.getBoundingClientRect(); visible = r.bottom > 0 && r.top < window.innerHeight; last = 0; } });
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(resize, 120); });

  window.__mango = { cut: strokeCut, auto: autoSlice, finish: finish, reset: reset, state: function () { return { phase: phase, cuts: cutCount, left: nAlive / nTotal, mm: gauge.value, ss: ss, pieces: pieces.length, beads: beads.length, drops: drops.length, size: [cam.w, cam.h, backW, backH] }; }, avg: 0, ss: 1, snap: function (cb) { snapCb = cb; } };

  seedPoints();
  if (!initGL()) return;
  ss = Math.min(window.devicePixelRatio || 1, 1.5);
  resize();
  gauge.start = gauge.value = gauge.shown = caliperMm();
  paintGauge(gauge.shown);
  function startFonts() { if (!lost && texScreen) { gl.deleteTexture(texScreen); texScreen = canvasTexture(screenCanvas()); } }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(startFonts);
  setInterval(startFonts, 30000);
  raf = requestAnimationFrame(frame);
})();
