/* Thrown light.
 *
 * One fixed WebGL2 canvas over the page. Every element marked [data-stone]
 * is a real stone in a real photograph or film; this layer draws only the
 * light such a stone throws onto what lies under it:
 *   paper  - small spectral flecks (fire) on white, drawn with normal blending
 *   shadow - the same flecks, plus caustic points, glowing additively in shadow
 * The pointer is the lamp. The fan of light always falls on the far side of
 * the stone from the lamp, and each fleck only shows for a narrow range of
 * lamp angles, which is why moving the lamp makes the light scintillate.
 * Phones: the lamp follows the last touch, the scroll, and tilt once allowed.
 * No light lands on type: the words in a stone's own section are kept clear.
 */
(function () {
  'use strict';

  var canvas = document.querySelector('canvas.light');
  if (!canvas) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var DPR_CAP = coarse ? 1.5 : 2;

  var gl = null, prog = null, loc = {}, lost = false;
  var sources = [];
  var onScreen = new Set();
  var raf = 0, last = 0, clock = 0;
  var W = 0, H = 0, dpr = 1;

  /* --- the lamp ------------------------------------------------------- */
  var lamp = { x: 0, y: 0, tx: 0, ty: 0, moved: false, tilt: null };
  function defaultLamp() {
    lamp.tx = window.innerWidth * 0.14;
    lamp.ty = window.innerHeight * 0.12;
  }
  defaultLamp();
  lamp.x = lamp.tx; lamp.y = lamp.ty;

  window.addEventListener('pointermove', function (e) {
    if (lamp.tilt) return;
    lamp.tx = e.clientX; lamp.ty = e.clientY; lamp.moved = true;
    wake();
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (lamp.tilt || !e.touches[0]) return;
    lamp.tx = e.touches[0].clientX; lamp.ty = e.touches[0].clientY * 0.6; lamp.moved = true;
    wake();
  }, { passive: true });
  window.addEventListener('scroll', function () { wake(); }, { passive: true });

  function onTilt(e) {
    if (e.gamma == null || e.beta == null) return;
    var g = Math.max(-40, Math.min(40, e.gamma)) / 40;
    var b = Math.max(-40, Math.min(40, e.beta - 45)) / 40;
    lamp.tilt = true;
    lamp.tx = window.innerWidth * (0.5 - g * 0.9);
    lamp.ty = window.innerHeight * (0.35 - b * 0.9);
    wake();
  }
  function listenTilt() { window.addEventListener('deviceorientation', onTilt, { passive: true }); }

  /* --- sources -------------------------------------------------------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function buildFlecks(n, kind, seed) {
    var r = rng(seed), data = new Float32Array(n * 8);
    for (var i = 0; i < n; i++) {
      var o = i * 8;
      var wide = r() < 0.18;
      data[o] = (r() - 0.5) * (wide ? 3.6 : 1.7);               // angle off the fan centre
      data[o + 1] = kind === 1 ? 0.5 + r() * 2.2                 // caustics stay close
        : (r() < 0.16 ? 2.0 + r() * 1.4 : 0.85 + Math.pow(r(), 1.5) * 2.2); // distance, in radii
      data[o + 2] = 3 + r() * 11;                                // how fast it scintillates
      data[o + 3] = r() * 6.2832;                                // phase
      data[o + 4] = r() < 0.35 ? 0.03 + r() * 0.05 : 0.07 + Math.pow(r(), 1.4) * 0.26; // length, in radii
      data[o + 5] = 0.07 + r() * 0.1;                            // width / length
      data[o + 6] = r();                                         // brightness
      data[o + 7] = r();                                         // spare
    }
    return data;
  }

  function scan() {
    var before = new Map();
    sources.forEach(function (s) {
      before.set(s.el, s.ignite);
      if (s.vao && gl) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.buf); }
    });
    sources = [];
    var els = document.querySelectorAll('[data-stone]');
    els.forEach(function (el, ei) {
      var spec = (el.getAttribute('data-stone') || '').trim();
      if (!spec) return;
      spec.split(';').forEach(function (part, pi) {
        var v = part.split(',').map(parseFloat);
        if (v.length < 2 || isNaN(v[0])) return;
        var kind = el.getAttribute('data-kind') === 'caustic' ? 1 : 0;
        var n = parseInt(el.getAttribute('data-n') || '60', 10);
        var s = {
          el: el, fx: v[0], fy: v[1],
          r: v[2] || parseFloat(el.getAttribute('data-r') || '0.1'),
          mode: el.getAttribute('data-mode') === 'shadow' ? 1 : 0,
          kind: kind, n: n,
          flat: parseFloat(el.getAttribute('data-flat') || '0.6'),
          reach: parseFloat(el.getAttribute('data-reach') || '1'),
          aspect: parseFloat(el.getAttribute('data-aspect') || '0'),
          data: buildFlecks(n, kind, 7919 * (ei + 1) + 104729 * (pi + 1)),
          ignite: before.has(el) ? before.get(el) : 0, igniteFrom: 0, igniteTo: before.has(el) ? before.get(el) : 0,
          igniteAt: -1, igniteDur: 1400, vao: null, buf: null,
          words: [].slice.call((el.closest('section') || document.body).querySelectorAll('h1, h2, h3, p, .link, button'))
        };
        sources.push(s);
      });
    });
    if (gl) sources.forEach(upload);
    watch();
  }

  /* where the stone is on screen, honouring object-fit: cover */
  function place(s) {
    var b = s.el.getBoundingClientRect();
    var bx = b.left, by = b.top, bw = b.width, bh = b.height;
    if (s.aspect) {
      var ea = bw / bh;
      if (ea > s.aspect) { var nh = bw / s.aspect; by -= (nh - bh) / 2; bh = nh; }
      else { var nw = bh * s.aspect; bx -= (nw - bw) / 2; bw = nw; }
    }
    return { x: bx + s.fx * bw, y: by + s.fy * bh, r: s.r * bw, top: b.top, bottom: b.bottom, left: b.left, right: b.right };
  }

  /* --- visibility: render only while a stone is on screen -------------- */
  var io = null;
  function watch() {
    if (io) io.disconnect();
    onScreen.clear();
    if (!('IntersectionObserver' in window)) { sources.forEach(function (s) { onScreen.add(s.el); }); return; }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target);
      });
      wake();
    }, { rootMargin: '25% 0px' });
    var seen = new Set();
    sources.forEach(function (s) { if (!seen.has(s.el)) { seen.add(s.el); io.observe(s.el); } });
  }

  /* --- GL ------------------------------------------------------------- */
  var VS = [
    '#version 300 es',
    'precision highp float;',
    'layout(location=0) in vec4 aA;',   // angle off, distance, scint, phase
    'layout(location=1) in vec4 aB;',   // length, width, brightness, spare
    'uniform vec2 uRes;',
    'uniform vec2 uCenter;',
    'uniform float uR, uFan, uNear, uIgnite, uFlat, uReach, uKind, uTime, uMode, uPx;',
    'out vec2 vUV; out float vI; out float vPad; out float vBlob;',
    'void main(){',
    '  float wob = 0.06 * sin(aA.w + uFan * aA.z * 0.5);',
    '  float ang = uFan + aA.x + wob;',
    '  float grow = 1.0 - pow(1.0 - clamp(uIgnite, 0.0, 1.0), 3.0);',
    '  float d = uR * aA.y * uReach * (0.6 + 0.4 * uNear) * grow;',
    '  vec2 dir = vec2(cos(ang), sin(ang) * uFlat);',
    '  vec2 c = uCenter + dir * d;',
    '  float s = cos(aA.w * 3.0 + uFan * aA.z + uNear * aA.z * 0.7 + 0.12 * sin(uTime * 0.8 + aA.w));',
    '  float vis = smoothstep(0.34, 0.95, s);',
    '  vI = vis * (0.5 + 0.5 * aB.z) * smoothstep(0.0, 0.3, uIgnite);',
    '  vBlob = (uMode > 0.5 && aB.w < 0.42) ? 1.0 : 0.0;',
    '  float len = max(uR * aB.x * (0.7 + 0.5 * aA.y / 3.0), 7.0 * uPx);',
    '  float wid = max(len * aB.y, 1.4 * uPx);',
    '  if (vBlob > 0.5) { len = max(uR * (0.045 + 0.09 * aB.z), 4.0 * uPx); wid = len * 0.6; vI *= 1.9; c = uCenter + dir * d * 0.55; }',
    '  vPad = uMode > 0.5 ? 3.0 : 2.2;',
    '  vec2 corner = vec2(float(gl_VertexID & 1) * 2.0 - 1.0, float((gl_VertexID >> 1) & 1) * 2.0 - 1.0);',
    '  vec2 ax = normalize(dir + 1e-4);',
    '  vec2 ay = vec2(-ax.y, ax.x);',
    '  float lenPad = len + (vPad - 1.0) * wid;',
    '  vec2 p = c + ax * corner.x * lenPad + ay * corner.y * wid * vPad;',
    '  vUV = vec2(corner.x * lenPad / len, corner.y * vPad);',
    '  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUV; in float vI; in float vPad; in float vBlob;',
    'uniform float uMode, uKind, uFeather;',
    'uniform vec4 uKeep[8];',
    'uniform int uKeepN;',
    'out vec4 o;',
    // how far this pixel is from every block of words, faded to nothing near them
    'float clear_(){',
    '  float k = 1.0;',
    '  for (int i = 0; i < 8; i++) {',
    '    if (i >= uKeepN) break;',
    '    vec4 r = uKeep[i];',
    '    vec2 d = max(max(r.xy - gl_FragCoord.xy, gl_FragCoord.xy - r.zw), 0.0);',
    '    k *= smoothstep(0.0, uFeather, length(d));',
    '  }',
    '  return k;',
    '}',
    // visible spectrum, 400 nm (0) to 700 nm (1)
    'vec3 bump(vec3 x){ vec3 y = 1.0 - x * x; return max(y, 0.0); }',
    'vec3 spectrum(float w){',
    '  return clamp(bump(vec3(3.54541723, 2.86670055, 2.29421995) * (w - vec3(0.69548916, 0.49416934, 0.28269708))) - vec3(0.02320775, 0.15936245, 0.53520021), 0.0, 1.0);',
    '}',
    'void main(){',
    '  float keep = clear_();',
    '  if (keep < 0.002) discard;',
    '  float u = vUV.x, v = vUV.y;',
    '  float t = 1.0 - u * u;',
    // a sliver: widest in the middle, pointed at both ends
    '  float half_ = 0.5 * sqrt(max(t, 0.0)) + 0.015;',
    '  float q = v / half_;',
    '  float body = exp(-q * q * 2.4) * smoothstep(0.0, 0.18, t);',
    '  vec3 fire = spectrum(clamp(0.5 + 0.5 * u, 0.0, 1.0) * 0.86 + 0.07);',
    '  fire = fire / max(max(fire.r, max(fire.g, fire.b)), 0.25);',
    '  if (vBlob > 0.5) {',
    // a caustic: light folded back together, a bright warm spot with a faint coloured rim
    '    float r2 = u * u + v * v * 3.3;',
    '    float spot = exp(-r2 * 7.0);',
    '    float rim = exp(-pow(sqrt(r2) - 0.42, 2.0) * 40.0) * 0.35;',
    '    float halo = exp(-r2 * 1.4) * 0.22;',
    '    vec3 c = vec3(1.0, 0.96, 0.88) * (spot * 1.5 + halo * 1.3) + spectrum(clamp(sqrt(r2) * 1.4, 0.0, 1.0)) * rim * 1.4;',
    '    o = vec4(c * vI * keep, 0.0);',
    '    return;',
    '  }',
    '  if (uMode > 0.5) {',
    '    float r2 = u * u * 0.6 + v * v;',
    '    float halo = exp(-r2 * 0.9) * 0.18;',
    '    float core = exp(-q * q * 9.0) * smoothstep(0.2, 0.8, t);',
    '    vec3 c = fire * body * 1.5 + vec3(1.0, 0.98, 0.94) * core * 0.8 + mix(vec3(0.85, 0.9, 1.0), fire, 0.35) * halo * 1.4;',
    '    o = vec4(c * vI * keep, 0.0);',
    '  } else {',
    // on paper: the sliver, and a faint coloured spill around it
    '    float spill = exp(-(u * u * 0.8 + v * v * 0.9) * 2.2) * 0.075;',
    '    float a = (body * 0.9 + spill) * vI * keep;',
    '    if (a < 0.003) discard;',
    '    vec3 c = mix(fire, vec3(1.0), 0.06);',
    '    o = vec4(c * a, a);',
    '  }',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }

  function init() {
    gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) { document.documentElement.classList.add('no-light'); return false; }
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    ['uRes', 'uCenter', 'uR', 'uFan', 'uNear', 'uIgnite', 'uFlat', 'uReach', 'uKind', 'uTime', 'uMode', 'uPx', 'uFeather', 'uKeep', 'uKeepN'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    sources.forEach(upload);
    return true;
  }

  function upload(s) {
    s.vao = gl.createVertexArray();
    gl.bindVertexArray(s.vao);
    s.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
    gl.bufferData(gl.ARRAY_BUFFER, s.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    W = canvas.clientWidth; H = canvas.clientHeight;
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!lamp.moved && !lamp.tilt) defaultLamp();
  }

  /* --- frame ---------------------------------------------------------- */
  function draw(now) {
    if (!gl || lost) return;
    resize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniform2f(loc.uRes, canvas.width, canvas.height);
    gl.uniform1f(loc.uTime, reduced ? 0 : clock);
    gl.uniform1f(loc.uPx, dpr);
    gl.uniform1f(loc.uFeather, 18 * dpr);
    var drift = reduced ? 0 : 1;
    var lx = lamp.x + drift * Math.sin(clock * 0.37) * W * 0.012;
    var ly = lamp.y + drift * Math.cos(clock * 0.29) * H * 0.012;
    var diag = Math.hypot(W, H);
    /* each stone's light stays inside its own photograph */
    gl.enable(gl.SCISSOR_TEST);
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      if (!onScreen.has(s.el) || s.ignite <= 0.001) continue;
      var p = place(s);
      if (p.bottom < -H * 0.2 || p.top > H * 1.2) continue;
      var x0 = Math.max(0, Math.floor(p.left * dpr)), x1 = Math.min(canvas.width, Math.ceil(p.right * dpr));
      var y0 = Math.max(0, Math.floor((H - p.bottom) * dpr)), y1 = Math.min(canvas.height, Math.ceil((H - p.top) * dpr));
      if (x1 <= x0 || y1 <= y0) continue;
      gl.scissor(x0, y0, x1 - x0, y1 - y0);
      var fan = Math.atan2(p.y - ly, p.x - lx);
      var near = 1 - Math.min(1, Math.hypot(p.x - lx, p.y - ly) / diag);
      gl.uniform2f(loc.uCenter, p.x * dpr, p.y * dpr);
      gl.uniform1f(loc.uR, p.r * dpr);
      gl.uniform1f(loc.uFan, fan);
      gl.uniform1f(loc.uNear, near);
      gl.uniform1f(loc.uIgnite, s.ignite);
      gl.uniform1f(loc.uFlat, s.flat);
      gl.uniform1f(loc.uReach, s.reach);
      gl.uniform1f(loc.uKind, s.kind);
      gl.uniform1f(loc.uMode, s.mode);
      keepOut(s);
      gl.bindVertexArray(s.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.n);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindVertexArray(null);
  }

  /* the blocks of words in the stone's section, in drawing-buffer pixels */
  var KEEP = new Float32Array(32);
  function keepOut(s) {
    var n = 0, pad = 8;
    for (var i = 0; i < s.words.length && n < 8; i++) {
      var b = s.words[i].getBoundingClientRect();
      if (!b.width || b.bottom < 0 || b.top > H) continue;
      KEEP[n * 4] = (b.left - pad) * dpr;
      KEEP[n * 4 + 1] = (H - b.bottom - pad) * dpr;
      KEEP[n * 4 + 2] = (b.right + pad) * dpr;
      KEEP[n * 4 + 3] = (H - b.top + pad) * dpr;
      n++;
    }
    gl.uniform4fv(loc.uKeep, KEEP);
    gl.uniform1i(loc.uKeepN, n);
  }

  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    clock += dt;
    var k = 1 - Math.pow(0.0009, dt);           // eased lamp, frame-rate independent
    lamp.x += (lamp.tx - lamp.x) * k;
    lamp.y += (lamp.ty - lamp.y) * k;
    var busy = false;
    sources.forEach(function (s) {
      if (s.igniteAt >= 0) {
        var f = Math.min(1, Math.max(0, (now - s.igniteAt) / s.igniteDur));
        s.ignite = s.igniteFrom + (s.igniteTo - s.igniteFrom) * f;
        if (f >= 1) s.igniteAt = -1; else busy = true;
      }
    });
    draw(now);
    if (!reduced && onScreen.size && !document.hidden && !lost) raf = requestAnimationFrame(tick);
    else if (busy) raf = requestAnimationFrame(tick);
    else last = 0;
  }

  function wake() {
    if (!raf && gl && !lost) raf = requestAnimationFrame(tick);
  }

  /* --- context loss --------------------------------------------------- */
  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); lost = true;
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }, false);
  canvas.addEventListener('webglcontextrestored', function () {
    lost = false; prog = null; loc = {};
    sources.forEach(function (s) { s.vao = null; s.buf = null; });
    if (init()) wake();
  }, false);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
  window.addEventListener('resize', function () { wake(); });

  function fade(el, to, ms) {
    sources.forEach(function (s) {
      if (s.el !== el || s.igniteTo === to) return;
      s.igniteTo = to;
      if (reduced) { s.ignite = to; s.igniteAt = -1; return; }
      s.igniteFrom = s.ignite; s.igniteAt = performance.now(); s.igniteDur = ms;
    });
    wake();
  }

  /* --- public --------------------------------------------------------- */
  window.Light = {
    /* light a stone: the flecks fly out from it */
    ignite: function (el, ms) { fade(el, 1, ms || 1400); },
    douse: function (el, ms) { fade(el, 0, ms || 700); },
    lit: function (el) { return sources.some(function (s) { return s.el === el && s.igniteTo > 0.5; }); },
    rescan: function () { scan(); wake(); },
    tilt: listenTilt,
    lamp: lamp,
    state: function () {
      return { gl: !!gl, lost: lost, w: canvas.width, h: canvas.height, sources: sources.length,
        onScreen: onScreen.size, lit: sources.filter(function (s) { return s.ignite > 0; }).length, running: !!raf };
    }
  };

  scan();
  try { if (init()) { resize(); wake(); } }
  catch (err) { gl = null; document.documentElement.classList.add('no-light'); }

  /* stones marked data-lit="auto" light up as they come on screen */
  if ('IntersectionObserver' in window) {
    var autoIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        window.Light.ignite(e.target, 1800);
        autoIo.unobserve(e.target);
      });
    }, { threshold: 0.35 });
    document.querySelectorAll('[data-stone][data-lit="auto"]').forEach(function (el) { autoIo.observe(el); });
  }
})();
