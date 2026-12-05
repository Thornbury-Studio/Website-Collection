/* Mango Umbra: the bitten sun.
   Under a tree every spot of light is a pinhole image of the sun. Each sprite here is one of those images:
   a limb-darkened disc with the moon's disc taken out of it, so hundreds of them become crescents together.
   The phone is two Blender renders of the same frame (direct sun + sky, and sky only), relit per pixel by the
   dapple field, so a crescent of light that crosses the phone lights it exactly as it lights the ground.
   Press and hold pushes the moon to totality; letting go brings the sun back through a diamond ring. */
(() => {
  'use strict';
  const canvas = document.getElementById('eclipse');
  if (!canvas) return;
  const hero = canvas.closest('.hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const readout = document.getElementById('covered');
  const live = document.getElementById('eclipse-live');
  const holdBtn = document.getElementById('hold');
  const IMG = canvas.dataset.img || 'img/hero/';
  const FINISH = canvas.dataset.finish || 'noon';

  // ---- phone bible numbers the renders were made with (tools/phone/build_phone.py)
  const FRAME_W = 178 * 1120 / 1800, FRAME_H = 178, PHONE_H = 148.4;
  const P_REST = 0.80;                 // resting state: a deep partial eclipse, every spot a crescent
  const MOON_R = 1.035;                // in sun radii; > 1 so totality is total
  const MOON_DIR = norm([0.79, 0.61]); // bite toward lower right: the same crescent as the camera module

  let gl = null, progs = {}, tex = {}, fbo = null, quad = null, spriteVao = null, spriteBuf = null;
  let spriteCount = 0, W = 0, H = 0, dpr = 1, lay = null, ready = false, running = false, visible = true;
  let p = 1.0, holding = false, wasTotal = true, glint = 0, flash = 0, introAt = 0, t0 = performance.now(), last = t0;
  let announced = '', lastDark = -1;

  function norm(v) { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }

  // ------------------------------------------------------------------ shaders
  const SPRITE_VS = `#version 300 es
  layout(location=0) in vec2 aCorner;
  layout(location=1) in vec4 aA;   // centre.xy mm, radius mm, softness mm
  layout(location=2) in vec4 aB;   // intensity, phase, sway amplitude mm, rate
  uniform vec2 uView;              // css px
  uniform vec2 uOrigin;            // css px of field origin (phone centre)
  uniform float uPxPerMm, uT, uWind, uGlint;
  out vec2 vLocal; out float vR, vSoft, vI;
  void main() {
    float ph = aB.y, rate = 0.6 + aB.w;
    vec2 sway = vec2(sin(uT * 0.83 * rate + ph) + 0.45 * sin(uT * 2.1 * rate + ph * 2.3),
                     cos(uT * 0.67 * rate + ph * 1.3) + 0.45 * sin(uT * 1.7 * rate + ph * 0.7));
    vec2 c = aA.xy + sway * aB.z * uWind;
    float ext = aA.z * (1.06 + 1.4 * uGlint) + aA.w * 1.5;
    vec2 mm = c + aCorner * ext;
    vec2 px = uOrigin + mm * uPxPerMm;
    gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
    vLocal = aCorner * ext; vR = aA.z; vSoft = aA.w;
    float flick = 0.8 + 0.2 * sin(uT * (1.3 + aB.w * 1.7) + ph * 3.0);
    float gap = smoothstep(-0.95, -0.6, sin(uT * 0.23 * rate + ph * 5.0));   // leaves close a gap now and then
    vI = aB.x * mix(1.0, flick * gap, uWind);
  }`;
  const SPRITE_FS = `#version 300 es
  precision highp float;
  in vec2 vLocal; in float vR, vSoft, vI;
  uniform vec2 uMoon; uniform float uMoonR, uGlint;
  out vec4 o;
  void main() {
    vec2 q = vLocal / vR;
    float s = max(vSoft / vR, 0.012);
    float d = length(q);
    float disc = 1.0 - smoothstep(1.0 - s, 1.0 + s, d);
    float mu = sqrt(max(0.0, 1.0 - min(d * d, 1.0)));
    float limb = 1.0 - 0.6 * (1.0 - mu);
    // soft boolean: blurred sun minus the blurred overlap, so a centred moon leaves no ring of light
    float moonDisc = 1.0 - smoothstep(uMoonR - s, uMoonR + s, length(q - uMoon));
    float light = max(disc - moonDisc, 0.0) * limb;
    // diamond ring: the first bead of sun on the limb, with the four-point glare a lens puts on a point of light
    if (uGlint > 0.001) {
      vec2 b = q + normalize(uMoon) * 0.98;
      float core = exp(-dot(b, b) * 90.0);
      float spikes = exp(-abs(b.x) * 2.6) * exp(-b.y * b.y * 900.0) + exp(-abs(b.y) * 2.6) * exp(-b.x * b.x * 900.0);
      light += uGlint * (core * 7.0 + spikes * 0.12 + exp(-dot(b, b) * 14.0) * 0.5);
    }
    o = vec4(light * vI, 0.0, 0.0, 1.0);
  }`;
  const QUAD_VS = `#version 300 es
  layout(location=0) in vec2 aP; void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;
  const COMP_FS = `#version 300 es
  precision highp float;
  uniform sampler2D uDapple, uSunTex, uShadeTex, uGround;
  uniform vec2 uRes;          // device px
  uniform float uDpr, uPxPerMm, uT;
  uniform vec2 uOrigin;       // css px
  uniform vec2 uFrameMm;      // frame size mm
  uniform vec3 uAlbedo, uSkyCol;
  uniform float uSun, uSky, uCorona, uBands, uExposure, uMotion;
  out vec4 o;
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main() {
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;        // css px, top-left origin
    vec2 mm = (px - uOrigin) / uPxPerMm;                                   // field mm, phone centre = 0
    vec2 fuv = mm / uFrameMm + 0.5;
    float inF = step(0.0, fuv.x) * step(0.0, fuv.y) * step(fuv.x, 1.0) * step(fuv.y, 1.0);
    vec4 gr = mix(vec4(1.0, 1.0, 0.0, 1.0), texture(uGround, fuv), inF);
    vec2 suv = gl_FragCoord.xy / uRes;
    float dap = texture(uDapple, suv).r;
    float halo = textureLod(uDapple, suv, 3.0).r;          // light scattered in air and lens
    float bounce = textureLod(uDapple, suv, 6.0).r;        // sunlit plaster lighting the shade around it
    float ao = gr.g * gr.g;
    // limewashed plaster: slow mottling, fine grain
    float mott = fbm(mm * 0.035) * 0.6 + fbm(mm * 0.16 + 7.0) * 0.4;
    vec3 alb = uAlbedo * (0.86 + 0.22 * mott) * (0.975 + 0.05 * h21(floor(mm * 6.0)));
    vec3 sunCol = vec3(1.0, 0.95, 0.86);
    vec3 ground = alb * (uSkyCol * uSky * 0.30 * ao + sunCol * uSun * (dap * 0.49 * gr.r + bounce * 0.10 * ao));
    vec4 ps = texture(uSunTex, fuv), sh = texture(uShadeTex, fuv);
    float a = ps.a * inF;
    vec3 direct = max(ps.rgb - sh.rgb, 0.0);
    vec3 warm = mix(vec3(1.0), uAlbedo * 1.6, 0.22);         // the gold plaster bounces into the ceramic
    vec3 phone = sh.rgb * uSkyCol * warm * (uSky + bounce * 0.55 * uSun) + direct * sunCol * uSun * dap;
    vec3 col = mix(ground, phone, a);
    col += sunCol * halo * 0.07 * uSun;
    col += vec3(1.0, 0.88, 0.72) * gr.b * uCorona * 0.42;
    float band = sin(dot(mm, vec2(0.19, 0.12)) - uT * 3.6 + 1.6 * sin(dot(mm, vec2(-0.035, 0.05)) + uT * 0.9));
    col *= 1.0 + uBands * 0.16 * band * uMotion;
    col = aces(col * uExposure);
    o = vec4(toSrgb(col) + (h21(gl_FragCoord.xy + fract(uT)) - 0.5) / 255.0, 1.0);
  }`;

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const pr = gl.createProgram();
    gl.attachShader(pr, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(pr, i); u[info.name] = gl.getUniformLocation(pr, info.name); }
    return { pr, u };
  }

  // ------------------------------------------------------------------ dapple layout
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function zone(x, y) { // broad light and shade zones, the shape of the canopy overhead
    return 0.5 + 0.28 * Math.sin(x * 0.021 + 1.3) * Math.cos(y * 0.027 - 0.4) + 0.22 * Math.sin((x + y) * 0.034 + 2.1) + 0.12 * Math.cos(x * 0.061 - y * 0.047);
  }
  function buildSprites() {
    const r = rng(7);
    const fx0 = (-lay.ox) / lay.k - 14, fx1 = (W / dpr - lay.ox) / lay.k + 14;
    const fy0 = (-lay.oy) / lay.k - 14, fy1 = (H / dpr - lay.oy) / lay.k + 14;
    const copyRect = lay.copy;   // keep the field under the headline mostly in shade
    const R0 = 8.4, cell = lay.mobile ? 9.5 : 8.2, out = [];
    for (let y = fy0; y < fy1; y += cell) for (let x = fx0; x < fx1; x += cell) {
      const jx = x + r() * cell, jy = y + r() * cell;
      let z = zone(jx, jy);
      const px = lay.ox + jx * lay.k, py = lay.oy + jy * lay.k;
      if (copyRect && px > copyRect[0] && px < copyRect[2] && py > copyRect[1] && py < copyRect[3]) z -= 0.42;
      if (r() > Math.min(1, Math.max(0, (z - 0.40) * 2.3))) continue;
      const big = r() < 0.12;
      const rad = R0 * (big ? 1.2 + r() * 0.6 : 0.76 + r() * 0.5);
      const soft = big ? rad * (0.3 + r() * 0.4) : rad * (0.02 + 0.22 * Math.pow(r(), 3));
      const inten = big ? 0.2 + r() * 0.22 : 0.26 + r() * 0.5;
      out.push(jx, jy, rad, soft, inten, r() * 6.283, 0.25 + r() * 1.3, r());
    }
    spriteCount = out.length / 8;
    gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  }

  // ------------------------------------------------------------------ layout
  function computeLayout() {
    const w = W / dpr, h = H / dpr, mobile = w < 760;
    const phonePx = mobile ? Math.min(h * 0.50, w * 1.05) : Math.min(h * 0.80, w * 0.62);
    const k = phonePx / PHONE_H;
    const ox = mobile ? w * 0.5 : w * 0.70, oy = mobile ? h * 0.66 : h * 0.54;
    const c = document.querySelector('.hero-copy');
    let copy = null;
    if (c) { const b = c.getBoundingClientRect(), hb = hero.getBoundingClientRect(); copy = [b.left - hb.left - 30, b.top - hb.top - 30, b.right - hb.left + 30, b.bottom - hb.top + 30]; }
    return { k, ox, oy, copy, mobile };
  }

  function resize() {
    const r = hero.getBoundingClientRect();
    const cap = r.width < 760 ? 1.5 : 1.75;
    dpr = Math.min(window.devicePixelRatio || 1, cap);
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    canvas.width = W; canvas.height = H;
    lay = computeLayout();
    // dapple field at half resolution: the crescents are soft-edged anyway
    const fw = Math.max(1, W >> 1), fh = Math.max(1, H >> 1);
    if (fbo) { gl.deleteFramebuffer(fbo.fb); gl.deleteTexture(fbo.tex); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, fw, fh, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    fbo = { fb, tex: t, w: fw, h: fh };
    buildSprites();
  }

  // ------------------------------------------------------------------ textures
  async function loadTex(url) {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    bmp.close && bmp.close();
    return t;
  }

  async function init() {
    gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) { hero.classList.add('no-gl'); return; }
    try {
      progs.sprite = program(SPRITE_VS, SPRITE_FS);
      progs.comp = program(QUAD_VS, COMP_FS);
    } catch (e) { console.warn(e); hero.classList.add('no-gl'); return; }
    quad = gl.createVertexArray(); gl.bindVertexArray(quad);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    spriteVao = gl.createVertexArray(); gl.bindVertexArray(spriteVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    spriteBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    resize();
    const sm = (W > 1300 || H > 1300) ? '' : '-sm';
    try {
      [tex.sun, tex.shade, tex.ground] = await Promise.all([
        loadTex(`${IMG}phone-${FINISH}-sun${sm}.webp`), loadTex(`${IMG}phone-${FINISH}-shade${sm}.webp`), loadTex(`${IMG}ground-${FINISH}${sm}.webp`)]);
    } catch (e) { console.warn(e); hero.classList.add('no-gl'); return; }
    ready = true; hero.classList.add('gl-ready');
    p = reduce.matches ? P_REST : 1.0; wasTotal = !reduce.matches;
    introAt = performance.now() + (reduce.matches ? 0 : 900);
    start();
  }

  // ------------------------------------------------------------------ eclipse model
  function overlap(d, r1, r2) {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
    const b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    const c = 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
    return a + b - c;
  }
  const sunLeft = (pp) => 1 - overlap((1 - pp) * (1 + MOON_R), 1, MOON_R) / Math.PI;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function step(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const motion = reduce.matches ? 0 : 1;
    const introDone = now > introAt;
    const target = holding ? 1 : (introDone ? P_REST : 1);
    const rate = (holding ? 1.5 : 2.0) * (motion ? 1 : 3.5);
    p += (target - p) * (1 - Math.exp(-dt * rate));
    if (holding && p > 0.9985) p = 1;
    const total = p > 0.9935;
    if (wasTotal && !total) { glint = motion; flash = motion; document.dispatchEvent(new CustomEvent('umbra:diamond')); }
    if (!wasTotal && total) document.dispatchEvent(new CustomEvent('umbra:totality'));
    wasTotal = total;
    glint = Math.max(0, glint - dt / 1.25); flash = Math.max(0, flash - dt / 0.35);
    return { motion, f: sunLeft(p) };
  }

  function render(now) {
    const { motion, f } = step(now);
    const t = (now - t0) / 1000;
    const m = (1 - p) * (1 + MOON_R);
    const g = glint > 0 ? Math.pow(glint, 1.6) : 0;
    // 1) dapple field
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fb); gl.viewport(0, 0, fbo.w, fbo.h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const S = progs.sprite; gl.useProgram(S.pr);
    gl.uniform2f(S.u.uView, W / dpr, H / dpr); gl.uniform2f(S.u.uOrigin, lay.ox, lay.oy);
    gl.uniform1f(S.u.uPxPerMm, lay.k); gl.uniform1f(S.u.uT, t); gl.uniform1f(S.u.uWind, motion ? 1 : 0);
    gl.uniform2f(S.u.uMoon, MOON_DIR[0] * m, MOON_DIR[1] * m); gl.uniform1f(S.u.uMoonR, MOON_R); gl.uniform1f(S.u.uGlint, g);
    gl.bindVertexArray(spriteVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, spriteCount);
    gl.disable(gl.BLEND);
    // 2) composite
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const C = progs.comp; gl.useProgram(C.pr);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fbo.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(C.u.uDapple, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.sun); gl.uniform1i(C.u.uSunTex, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.shade); gl.uniform1i(C.u.uShadeTex, 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex.ground); gl.uniform1i(C.u.uGround, 3);
    gl.uniform2f(C.u.uRes, W, H); gl.uniform1f(C.u.uDpr, dpr); gl.uniform1f(C.u.uPxPerMm, lay.k);
    gl.uniform2f(C.u.uOrigin, lay.ox, lay.oy); gl.uniform2f(C.u.uFrameMm, FRAME_W, FRAME_H); gl.uniform1f(C.u.uT, t);
    gl.uniform3f(C.u.uAlbedo, 0.86, 0.40, 0.045);
    const dusk = smooth(0.35, 0.0, f);
    gl.uniform3f(C.u.uSkyCol, 0.96 + 0.04 * dusk, 0.92 - 0.36 * dusk, 0.84 - 0.46 * dusk);
    gl.uniform1f(C.u.uSun, 1.0);
    gl.uniform1f(C.u.uSky, 0.46 * (0.035 + 0.965 * Math.pow(f, 0.8)));
    gl.uniform1f(C.u.uCorona, smooth(0.965, 0.999, p));
    gl.uniform1f(C.u.uBands, smooth(0.925, 0.975, p) * (1 - smooth(0.990, 0.997, p)));
    gl.uniform1f(C.u.uExposure, 1.35 * (1 + 1.2 * (1 - f)) * (1 + 0.5 * flash));
    gl.uniform1f(C.u.uMotion, motion);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // readout + one polite announcement per state change
    const pct = Math.round((1 - f) * 100);
    if (readout && readout.textContent !== String(pct)) readout.textContent = pct;
    const state = p > 0.9935 ? 'Totality. The phone is the only light.' : (holding ? '' : (now > introAt ? `${pct}% of the sun covered.` : ''));
    if (live && state && state !== announced) { announced = state; live.textContent = state; }
    const dk = Math.round((1 - f) * 50) / 50;
    if (dk !== lastDark) { lastDark = dk; hero.style.setProperty('--dark', dk); }
  }

  function loop(now) {
    if (!running) return;
    render(now);
    requestAnimationFrame(loop);
  }
  function start() { if (!ready || running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  function stop() { running = false; }

  // ------------------------------------------------------------------ input: press and hold anywhere on the hero
  let pendingHold = 0, downAt = null;
  function press() { holding = true; hero.classList.add('is-holding'); holdBtn && holdBtn.setAttribute('aria-pressed', 'true'); document.dispatchEvent(new CustomEvent('umbra:hold')); }
  function release() { clearTimeout(pendingHold); downAt = null; if (!holding) return; holding = false; hero.classList.remove('is-holding'); holdBtn && holdBtn.setAttribute('aria-pressed', 'false'); document.dispatchEvent(new CustomEvent('umbra:release')); }
  hero.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, .site-nav, .sound')) return;
    if (e.target.closest('#hold')) { e.preventDefault(); press(); return; }
    downAt = [e.clientX, e.clientY];
    pendingHold = setTimeout(press, e.pointerType === 'touch' ? 140 : 0);   // touch: let a scroll declare itself first
  });
  hero.addEventListener('pointermove', (e) => { if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10 && !holding) { clearTimeout(pendingHold); downAt = null; } });
  ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach((ev) => hero.addEventListener(ev, release));
  window.addEventListener('blur', release);
  hero.addEventListener('contextmenu', (e) => { if (holding || downAt) e.preventDefault(); });
  if (holdBtn) {
    holdBtn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
    holdBtn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    holdBtn.addEventListener('blur', release);
    holdBtn.addEventListener('click', (e) => e.preventDefault());
  }

  // ------------------------------------------------------------------ lifecycle
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (gl && ready) resize(); }, 120); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); ready = false; });
  canvas.addEventListener('webglcontextrestored', () => { progs = {}; tex = {}; fbo = null; init(); });
  window.MangoEclipse = { press, release, get p() { return p; }, set p(v) { p = v; } };
  init();
})();
