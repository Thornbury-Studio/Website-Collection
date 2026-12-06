/* Mango Umbra: the bitten sun.
   Under a tree every spot of light is a pinhole image of the sun; in an eclipse each one is a crescent.
   One lit scene: a perspective camera over limewashed plaster, the phone put down at an angle, its Blender passes
   relit per pixel by the light that falls on it (crisp on glass, soft on plaster), and a tiny upright image of the
   sun in each lens. Hold: the moon covers the sun. At totality the camera pushes in until the gold ring of the camera
   module is the corona. Let go: the first bead of sun (the diamond ring) lands on the main lens, the moon carries on,
   and the crescents come back facing the other way. */
(() => {
  'use strict';
  const canvas = document.getElementById('eclipse');
  if (!canvas) return;
  const hero = canvas.closest('.hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const readout = document.getElementById('covered'), clock = document.getElementById('clock');
  const live = document.getElementById('eclipse-live');
  const holdBtn = document.getElementById('hold');
  const holdLabel = holdBtn && holdBtn.querySelector('.hold-label');
  const IMG = canvas.dataset.img || 'img/hero/';
  const FINISH = canvas.dataset.finish || 'umbra';

  // ---- phone bible numbers (tools/phone/build_phone.py), phone-local mm, y pointing down the screen
  const FRAME = [178 * 1120 / 1800, 178], PHONE_H = 148.4;
  const MOD = [0, -48.7], DIA = [10.265, -57.313];
  const SUN_TOWARD = [0.7071, -0.7071];            // the renders are lit from the upper right
  const P_REST = 0.80, MOON_R = 1.035, POOL_R = 19;
  const MOON_DIR = norm([0.79, 0.61]);

  let gl = null, progs = {}, tex = {}, fbo = null, quad = null, spriteVao = null, spriteBuf = null, hasCrop = 0;
  let spriteCount = 0, W = 0, H = 0, dpr = 1, fr = null, ready = false, running = false, visible = true;
  let p = 0.62, holding = false, latched = false, wasTotal = false, side = 1, glint = 0, flash = 0, zoom = 0;
  let totalAt = -1e9, flashAt = -1e9, zoomHoldUntil = 0, sunNow = 1, state = 'rest', copyRect = [0, 0, 0, 0], seenAfter = false, cor = 0, isFull = false;
  let t0 = performance.now(), last = t0, announced = '', lastDark = -1;
  let ema = 16.7, nFrames = 0, lastLoop = 0, qScale = 1, dropFrom = 0, capped = false, ups = 0;          // adaptive resolution, see loop()

  function norm(v) { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }
  const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  // ------------------------------------------------------------------ shaders
  const SPRITE_VS = `#version 300 es
  layout(location=0) in vec2 aCorner;
  layout(location=1) in vec4 aA;   // centre.xy mm on the ground, radius mm, softness mm
  layout(location=2) in vec4 aB;   // intensity, phase, sway amplitude mm, rate
  uniform vec2 uBoxMin, uBoxSize;  // ground mm covered by the light buffer this frame
  uniform float uT, uWind, uGlint;
  out vec2 vLocal; out float vR, vSoft, vI;
  void main() {
    float ph = aB.y, rate = 0.6 + aB.w;
    vec2 sway = vec2(sin(uT * 0.83 * rate + ph) + 0.45 * sin(uT * 2.1 * rate + ph * 2.3),
                     cos(uT * 0.67 * rate + ph * 1.3) + 0.45 * sin(uT * 1.7 * rate + ph * 0.7));
    vec2 c = aA.xy + sway * aB.z * uWind;
    float ext = aA.z * (1.06 + 1.2 * uGlint) + aA.w * 1.5;
    vec2 mm = c + aCorner * ext;
    gl_Position = vec4((mm - uBoxMin) / uBoxSize * 2.0 - 1.0, 0.0, 1.0);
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
    float moonDisc = 1.0 - smoothstep(uMoonR - s, uMoonR + s, length(q - uMoon));
    float light = max(disc - moonDisc, 0.0) * limb;
    if (uGlint > 0.001) {     // third contact: every pinhole image is one bead on the moon's edge
      vec2 b = q + normalize(uMoon + 1e-5) * 0.98;
      light += uGlint * (exp(-dot(b, b) * 70.0) * 3.0 + exp(-dot(b, b) * 12.0) * 0.3);
    }
    o = vec4(light * vI, 0.0, 0.0, 1.0);
  }`;
  const QUAD_VS = `#version 300 es
  layout(location=0) in vec2 aP; void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;
  const COMP_FS = `#version 300 es
  precision highp float;
  uniform sampler2D uDapple, uSunTex, uShadeTex, uGround, uCropSun, uCropShade;
  uniform vec2 uRes; uniform float uDpr, uT;
  uniform vec3 uCamPos, uCamF, uCamU; uniform float uFocal; uniform vec2 uAnchor;
  uniform vec2 uBoxMin, uBoxSize, uRot, uFrameMm, uStrips, uMoonVec, uBeadPx;
  uniform vec4 uCopy, uPool;
  uniform vec3 uAlbedo, uSkyCol;
  uniform float uNight, uSun, uSky, uCorona, uChromo, uBands, uExposure, uMotion, uGlint, uBloom, uMoonR, uHasCrop, uZoom;
  out vec4 o;
  const vec2 MOD = vec2(0.0, -48.7), DIA = vec2(10.265, -57.313), WIDE = vec2(-4.2, -45.3), CROPC = vec2(2.6, -51.1);
  const vec2 SUNDIR = vec2(0.7071, -0.7071);
  const float RING_IN = 12.4, RING_OUT = 14.4, CROPS = 48.0;
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
  vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  float rbox(vec2 p, vec4 r, float feather) {
    vec2 c = (r.xy + r.zw) * 0.5, h = max((r.zw - r.xy) * 0.5, vec2(0.0)); vec2 q = abs(p - c) - h;
    return 1.0 - smoothstep(0.0, feather, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
  }
  vec2 groundAt(vec2 px) {
    vec2 d = px - uAnchor;
    vec3 dir = uCamF * uFocal + vec3(d.x, 0.0, 0.0) + uCamU * d.y;
    return uCamPos.xy + dir.xy * (-uCamPos.z / dir.z);
  }
  // the corona without its fine rays, for what the black glass and the gold mirror back
  float coronaSoft(float x, float a2) {
    float lx = log(x), wa = a2 + 0.3 * sin(2.0 * a2) * lx;
    float k = (1.25 * pow(x, -9.0) + 0.22 * pow(x, -3.2)) * (0.5 + 0.5 * cos(a2) * cos(a2));
    for (int i = 0; i < 4; i++) {
      vec3 S = i == 0 ? vec3(0.32, 0.25, 1.0) : i == 1 ? vec3(-0.55, 0.21, 0.75) : i == 2 ? vec3(2.95, 0.28, 0.9) : vec3(-2.5, 0.18, 0.6);
      float d = abs(mod(wa - S.x + 3.14159, 6.28318) - 3.14159), w = S.y * (0.28 + 0.72 * exp(-(x - 1.0) * 1.4));
      k += 0.36 * S.z * exp(-d * d / (w * w)) * pow(x, -2.6);
    }
    return k;
  }
  // the sun right now, as a curved mirror shows it: upright, so the bite is on the sky's side
  float sunImage(vec2 q) {
    float disc = 1.0 - smoothstep(0.9, 1.1, length(q));
    float moon = 1.0 - smoothstep(uMoonR - 0.1, uMoonR + 0.1, length(q + uMoonVec));
    return max(disc - moon, 0.0);
  }
  void main() {
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;      // css px, top-left origin
    vec2 g = groundAt(px);                                               // ground mm, phone centre = 0
    vec2 L = vec2(uRot.x * g.x + uRot.y * g.y, -uRot.y * g.x + uRot.x * g.y);   // phone-local mm
    vec2 fuv = L / uFrameMm + 0.5;
    float inF = step(0.0, fuv.x) * step(0.0, fuv.y) * step(fuv.x, 1.0) * step(fuv.y, 1.0);
    vec4 gr = mix(vec4(1.0, 1.0, 0.0, 1.0), texture(uGround, fuv), inF);
    vec4 ps = texture(uSunTex, fuv), sh = texture(uShadeTex, fuv);
    vec2 cuv = (L - CROPC) / CROPS + 0.5;
    if (uHasCrop > 0.5 && cuv.x > 0.0 && cuv.y > 0.0 && cuv.x < 1.0 && cuv.y < 1.0) {
      vec4 cs = texture(uCropSun, cuv), cd = texture(uCropShade, cuv);
      vec2 e = min(cuv, 1.0 - cuv) * CROPS;
      float w = smoothstep(0.6, 2.4, min(e.x, e.y)) * step(0.99, cs.a);
      ps = mix(ps, cs, w); sh = mix(sh, cd, w);
    }
    float a = ps.a * inF;
    vec2 duv = (g - uBoxMin) / uBoxSize;
    // keep the light off the words and the UI strips: shade there, never a hole
    float keep = 1.0 - 0.86 * rbox(px, uCopy, 70.0);
    float hpx = uRes.y / uDpr;
    keep *= 1.0 - 0.85 * (1.0 - smoothstep(uStrips.x * 0.5, uStrips.x * 1.7, px.y));
    keep *= 1.0 - 0.85 * smoothstep(hpx - uStrips.y * 1.7, hpx - uStrips.y * 0.5, px.y);
    float dSharp = texture(uDapple, duv).r * keep, dSoft = textureLod(uDapple, duv, 1.3).r * keep;
    // one high gap in the leaves throws a bigger picture of the sun, and its brightest part lands on the camera
    vec2 qp = (g - uPool.xy) / uPool.z; float pd = length(qp);
    float pool = (1.0 - smoothstep(0.97, 1.03, pd)) - (1.0 - smoothstep(uMoonR - 0.03, uMoonR + 0.03, length(qp - uMoonVec)));
    pool = max(pool, 0.0) * (0.4 + 0.6 * sqrt(max(0.0, 1.0 - min(pd * pd, 1.0)))) * keep * uPool.w;
    dSharp += pool; dSoft += pool;
    // the bounce light comes from a 1/64 mip: read it on a rotated four-tap grid, or its texels show as soft crosses on glossy glass
    vec2 t6 = 1.0 / vec2(textureSize(uDapple, 6));
    float bounce = (textureLod(uDapple, duv + t6 * vec2(0.5, 0.25), 6.0).r + textureLod(uDapple, duv + t6 * vec2(-0.25, 0.5), 6.0).r
                  + textureLod(uDapple, duv + t6 * vec2(-0.5, -0.25), 6.0).r + textureLod(uDapple, duv + t6 * vec2(0.25, -0.5), 6.0).r) * 0.25 * keep;
    vec2 t3 = 1.0 / vec2(textureSize(uDapple, 3));
    float halo = (textureLod(uDapple, duv + t3 * vec2(0.5, 0.25), 3.0).r + textureLod(uDapple, duv + t3 * vec2(-0.25, 0.5), 3.0).r
                + textureLod(uDapple, duv + t3 * vec2(-0.5, -0.25), 3.0).r + textureLod(uDapple, duv + t3 * vec2(0.25, -0.5), 3.0).r) * 0.25 * keep;
    vec3 sunCol = vec3(1.0, 0.95, 0.86);
    // limewashed plaster: slow mottling, and a sand grain that only shows where the sun strikes it
    float ao = gr.g * gr.g;
    float mott = fbm(g * 0.035) * 0.6 + fbm(g * 0.16 + 7.0) * 0.4;
    float sand = vnoise(g * 3.3) * 0.6 + vnoise(g * 8.1 + 3.0) * 0.4;
    vec3 alb = uAlbedo * (0.86 + 0.22 * mott);
    vec3 ground = alb * (uSkyCol * uSky * 0.30 * ao + sunCol * uSun * (dSoft * 0.49 * gr.r * (0.82 + 0.36 * sand) + bounce * 0.10 * ao));
    ground += alb * vec3(1.0, 0.62, 0.34) * 0.008 * ao * uNight * (0.8 + 0.4 * mott);          // the horizon glow at totality
    // the phone: shade pass under the sky and the bounce, plus the direct pass where crisp light lands on glass
    vec3 direct = max(ps.rgb - sh.rgb, 0.0);
    vec3 warm = mix(vec3(1.0), uAlbedo * 1.6, 0.22);
    // sunlight on the glass is warm, and where a spot is brightest it goes hot
    // black glass takes most of the sun in: a spot on the back is a dim warm patch, and only the gold ring and the
    // lens give the light back at full strength
    float hw = max(1.0 - smoothstep(RING_OUT + 0.3, RING_OUT + 1.2, length(L - MOD)), 1.0 - smoothstep(6.6, 7.4, length(L - DIA)));
    vec3 onGlass = mix(vec3(1.0, 0.6, 0.28) * 0.3, vec3(1.0, 0.84, 0.62), hw);
    vec3 phone = sh.rgb * uSkyCol * warm * (uSky + bounce * 0.55 * uSun) * (1.0 - 0.85 * uCorona) + direct * onGlass * uSun * (1.3 * dSharp + 0.9 * dSharp * dSharp);
    // where the glass curves down into the frame it mirrors the lit ground beside it: a warm sheen along the edge
    vec2 qe = abs(L) - vec2(35.6, 74.2) + 11.0;
    float sde = length(max(qe, 0.0)) + min(max(qe.x, qe.y), 0.0) - 11.0;
    float sheen = smoothstep(-6.5, -1.4, sde) * (1.0 - smoothstep(-1.4, -0.5, sde));
    phone += vec3(1.0, 0.72, 0.42) * sheen * (uSky * 0.22 + (bounce * 0.6 + halo * 0.5) * uSun) * 0.32 * (1.0 - uCorona);
    // v3, realism: what a real satin back and a polished frame show that a clean render does not
    vec2 en = abs(L) - vec2(35.6, 74.2) + 11.0;                                        // outward normal of the outline
    vec2 nrm = sign(L + 1e-4) * (en.x > 0.0 && en.y > 0.0 ? normalize(en) : (en.x > en.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0)));
    float facing = dot(nrm, SUNDIR);
    float onBack = a * (1.0 - smoothstep(-1.9, -1.0, sde)) * smoothstep(RING_OUT + 0.5, RING_OUT + 1.4, length(L - MOD));
    // the back mirrors the sky through the canopy: one broad soft gradient, brighter toward the sun, broken by leaves,
    // with a faint haze of handling marks where the coating is thinner
    vec2 rq = L / vec2(35.6, 74.2);
    float skyGrad = smoothstep(-1.3, 1.1, dot(rq, vec2(0.62, -0.78))) * (0.55 + 0.45 * smoothstep(0.32, 0.62, fbm(L * 0.045 + vec2(4.0, 9.0))));
    float marks = 0.75 + 0.5 * smoothstep(0.45, 0.8, fbm(L * vec2(0.28, 0.5) + 11.0)) * fbm(L * 1.7);
    phone += vec3(1.0, 0.9, 0.78) * onBack * skyGrad * marks * uSky * 0.06 * (1.0 - uNight);
    // dust: a few specks on the glass that only show where a crisp spot of sun lands on them
    vec2 dc = floor(L * 2.2); float dh = h21(dc + 17.0);
    float speck = step(0.995, dh) * (1.0 - smoothstep(0.08, 0.2, length(fract(L * 2.2) - 0.5 - (h21(dc) - 0.5) * 0.4)));
    phone += vec3(1.0, 0.92, 0.8) * speck * onBack * dSharp * 0.4 * uSun;
    // the polished chamfer: one crisp line all the way round, bright on the side facing the light, never gone
    float chamf = exp(-pow((sde + 0.42) / 0.2, 2.0)) * a;
    phone += vec3(1.0, 0.88, 0.7) * chamf * (uSky * (0.16 + 0.22 * max(facing, 0.0)) + halo * 0.25 * uSun) * (1.0 - uNight);
    // at totality the only light left is the sunset on every horizon and the corona overhead: the frame keeps a thin
    // warm line all round (brightest on the side away from the module, where it sees the most horizon), the back
    // glass keeps a dim gradient from the dark sky above to the orange band low down, and the ground beside it stays a
    // shade lighter than the phone, so the outline never sinks into the dark
    float lowSide = 0.45 + 0.55 * smoothstep(-0.6, 0.9, dot(nrm, vec2(-0.3, 0.95)));
    phone += vec3(1.0, 0.56, 0.24) * chamf * lowSide * 0.05 * uNight;
    phone += vec3(1.0, 0.62, 0.3) * sheen * lowSide * 0.008 * uNight;
    phone += onBack * uNight * (vec3(0.05, 0.055, 0.07) * 0.012 + vec3(1.0, 0.5, 0.2) * 0.0045 * smoothstep(-0.2, 1.0, length(rq * vec2(1.0, 0.7))) * marks);
    // the frame's edge catches the light on the side facing the sun
    float behind = texture(uSunTex, (L + SUNDIR * 0.8) / uFrameMm + 0.5).a, rim = a * (1.0 - behind);
    phone += vec3(1.0, 0.86, 0.66) * rim * (dSharp * 2.2 + uSky * 0.5) * uSun;
    // in totality the only other light is the sunset all round the horizon: it warms the frame on the far side
    float hb = texture(uSunTex, (L + vec2(0.5, -0.85) * 1.1) / uFrameMm + 0.5).a;
    phone += vec3(1.0, 0.48, 0.17) * a * (1.0 - hb) * (0.35 + 0.65 * smoothstep(-30.0, 30.0, L.x)) * 0.014 * uCorona;
    vec3 col = mix(ground, phone, a);
    col += sunCol * halo * 0.07 * uSun * (1.0 - 0.8 * a);              // light scatters in the plaster, not in the glass
    // a tiny image of the sun in each lens, only where light reaches it
    for (int i = 0; i < 2; i++) {
      vec2 c = i == 0 ? DIA + SUNDIR * 0.95 : WIDE + SUNDIR * 0.55;
      float r = i == 0 ? 0.62 : 0.42;
      vec2 q = (L - c) / r;
      float lit = smoothstep(0.04, 0.35, dSharp);
      col += sunCol * (sunImage(q) * 7.0 + exp(-dot(q, q) * 0.5) * 0.04) * lit * uSun;
    }
    // totality: the corona fills the sky round the black glass moon; the ring and the lens are metal and glass it lights
    if (uCorona > 0.001) {
      vec2 v = L - MOD; float rr = length(v); vec2 dir = v / max(rr, 1e-3);
      float ang = atan(v.y, v.x), x = max(rr / RING_OUT, 1.0), lx = log(x);   // the corona starts where the gold ends
      float a2 = ang - 0.45;                                                  // the sun's equator, tilted
      float wa = a2 + 0.3 * sin(2.0 * a2) * lx;                               // streamers bend toward the equator with height
      // the K-corona: steep off the limb, brighter over the equator than the poles
      float base = (1.25 * pow(x, -9.0) + 0.22 * pow(x, -3.2)) * (0.5 + 0.5 * cos(a2) * cos(a2));
      // helmet streamers: broad bulbs at the limb that taper into long thin stalks
      float strm = 0.0;
      for (int i = 0; i < 4; i++) {
        vec3 S = i == 0 ? vec3(0.32, 0.25, 1.0) : i == 1 ? vec3(-0.55, 0.21, 0.75) : i == 2 ? vec3(2.95, 0.28, 0.9) : vec3(-2.5, 0.18, 0.6);
        float d = abs(mod(wa - S.x + 3.14159, 6.28318) - 3.14159);
        float w = S.y * (0.28 + 0.72 * exp(-(x - 1.0) * 1.4));
        strm += S.z * exp(-d * d / (w * w)) * pow(x, -2.6);
      }
      // fine rays: plumes over the poles only, a faint grain of striation everywhere else (noise read round a circle: no seam)
      vec2 cw = vec2(cos(wa), sin(wa));
      float rays = vnoise(cw * 64.0 + vec2(lx * 0.6, 3.0));
      float plumes = pow(abs(sin(a2)), 8.0) * rays * rays * 0.9 * pow(x, -5.0);
      float fine = 0.92 + 0.16 * vnoise(cw * 22.0 + vec2(lx * 1.2 - uT * 0.01 * uMotion, 7.0));
      float kk = (base + strm * 0.36) * fine + plumes;
      float outside = smoothstep(RING_OUT - 0.05, RING_OUT + 0.3, rr);
      float onRing = smoothstep(RING_IN - 0.08, RING_IN + 0.06, rr) * (1.0 - smoothstep(RING_OUT - 0.06, RING_OUT + 0.08, rr));
      vec2 dl = L - DIA; float dlen = length(dl); vec2 dn = dl / max(dlen, 1e-3);
      float glass = smoothstep(6.25, 6.5, dlen), lensM = 1.0 - glass;
      // the moon is black: the flash and the ultra-wide go out with the sun
      col *= 1.0 - 0.97 * (1.0 - smoothstep(RING_IN - 0.12, RING_IN + 0.04, rr)) * glass * uCorona;
      vec3 pearl = mix(vec3(1.0, 0.95, 0.88), vec3(0.93, 0.93, 0.92), smoothstep(1.2, 2.8, x));
      col += pearl * kk * outside * glass * uCorona;
      // black glass, not a hole: near its rim it mirrors the corona, folded inward and fading toward the middle,
      // with one thin line where the edge of the glass turns down to the ring
      float inMoon = (1.0 - smoothstep(RING_IN - 0.12, RING_IN + 0.04, rr)) * glass, rm = clamp(rr / RING_IN, 0.0, 1.0);
      float km = coronaSoft(max(RING_IN / max(rr, 0.5), 1.0), a2);
      float fres = 0.02 + 0.13 * pow(rm, 8.0);
      float bevel = exp(-pow((rr - (RING_IN - 0.18)) / 0.06, 2.0)) * (0.1 + 0.25 * clamp(kk * 0.5, 0.0, 1.0));
      col += (vec3(0.98, 0.94, 0.88) * km * fres + vec3(1.0, 0.95, 0.88) * bevel) * inMoon * uCorona;
      // the ring is polished gold lit from all round: a dim brushed body, a bright chamfer on the inner edge,
      // the outer shoulder rolling away into shadow, and one specular streak that slides as the camera moves in
      vec3 gold = vec3(1.0, 0.58, 0.2);
      float rt = clamp((rr - RING_IN) / (RING_OUT - RING_IN), 0.0, 1.0);
      float sd = abs(mod(ang + 2.45 - 0.55 * uZoom + 3.14159, 6.28318) - 3.14159);
      float streak = (0.45 * exp(-sd * sd / 0.03) + 1.3 * exp(-sd * sd / 0.008)) * smoothstep(0.1, 0.3, rt) * (1.0 - smoothstep(0.62, 0.92, rt));
      float sd2 = abs(mod(ang + 2.45 - 0.55 * uZoom + 3.14159 + 3.14159, 6.28318) - 3.14159);   // the chamfer flares opposite it too
      float chamfer = exp(-pow((rt - 0.05) / 0.045, 2.0)) * (0.03 + 0.7 * exp(-sd * sd / 0.12) + 0.35 * exp(-sd2 * sd2 / 0.2));
      // the render's own brushed metal, pulled toward clean gold so it never reads olive
      vec3 metal = mix(sh.rgb, gold * dot(sh.rgb, vec3(0.3, 0.55, 0.15)) * 1.5, 0.82) * 0.95 + gold * 0.04;
      // polished gold shows what it faces: the outer shoulder faces the corona, so it goes white-gold wherever a
      // streamer stands beside it; the flat top faces the dark sky and keeps only its brushed grain; the inner bevel
      // faces the black moon
      float shoulder = smoothstep(0.48, 0.86, rt) * (1.0 - 0.55 * smoothstep(0.94, 1.0, rt));
      float top = smoothstep(0.08, 0.22, rt) * (1.0 - smoothstep(0.5, 0.8, rt));
      float lumM = dot(metal, vec3(0.3, 0.55, 0.15));
      vec3 ring = gold * lumM * (0.12 + 0.5 * top) + vec3(1.0, 0.8, 0.52) * shoulder * kk * 0.42
                + mix(gold, vec3(1.0, 0.86, 0.66), 0.35) * streak + vec3(1.0, 0.86, 0.66) * chamfer;
      // polished edges mirror the corona itself: a hard near-white line on the inner bevel, a fainter one on the outer lip
      float hard = exp(-pow((rt - 0.035) / 0.02, 2.0)) * (0.3 + 1.7 * exp(-sd * sd / 0.05) + 0.7 * exp(-sd2 * sd2 / 0.09));
      float lip = exp(-pow((rt - 0.965) / 0.022, 2.0)) * (0.12 + 0.55 * exp(-sd2 * sd2 / 0.25)) * (0.6 + 0.4 * fine);
      ring += vec3(1.0, 0.97, 0.92) * (hard + lip);
      col += ring * onRing * glass * uCorona;
      // the main lens: gold bezel, black barrel, and near-black glass that catches the corona in a thin arc at its edge
      float outward = dot(dn, normalize(DIA - MOD));
      float bt = clamp((dlen - 5.45) / 0.95, 0.0, 1.0), onBez = smoothstep(5.38, 5.5, dlen) * lensM;
      vec3 bez = metal * (0.35 + 0.65 * smoothstep(0.0, 0.3, bt) * (1.0 - smoothstep(0.6, 1.0, bt)))
               + vec3(1.0, 0.86, 0.66) * exp(-pow((bt - 0.08) / 0.07, 2.0)) * (0.06 + 0.7 * pow(max(outward, 0.0), 2.0));
      float arc = exp(-pow((dlen - 4.85) / 0.07, 2.0)) * pow(smoothstep(0.2, 0.95, outward), 1.5);
      float arc2 = exp(-pow((dlen - 2.4) / 0.08, 2.0)) * smoothstep(0.5, 0.95, outward) * 0.12;
      vec3 lens = sh.rgb * 0.12 + vec3(1.0, 0.95, 0.88) * (arc * 0.45 + arc2);
      col += mix(lens * (1.0 - smoothstep(5.38, 5.5, dlen)), bez, onBez) * lensM * uCorona;
      // the chromosphere: a thin pink edge on the moon, only where the light will come back
      float edge = exp(-pow((rr - RING_IN + 0.14) / 0.12, 2.0));
      float toward = smoothstep(0.5, 0.97, dot(dir, normalize(DIA - MOD)));
      col += vec3(1.0, 0.3, 0.4) * edge * toward * uChromo * 1.4 * glass * uCorona;
    }
    // shadow bands: faint ripples racing over the ground in the last seconds before totality
    float band = sin(dot(g, vec2(0.19, 0.12)) - uT * 3.6 + 1.6 * sin(dot(g, vec2(-0.035, 0.05)) + uT * 0.9));
    col *= 1.0 + uBands * 0.14 * band * uMotion;
    // the diamond: one bead on the main lens, with the six-point glare of a camera aperture
    if (uGlint > 0.001) {
      vec2 b = px - uBeadPx; float r2 = dot(b, b);
      float bead = exp(-r2 / 14.0) * 6.0 + exp(-r2 / 300.0) * 0.7 + exp(-r2 / 5000.0) * 0.14;
      float spikes = 0.0;
      for (int i = 0; i < 3; i++) {
        float an = float(i) * 1.0472 + 0.35; vec2 n = vec2(cos(an), sin(an));
        float across = dot(b, vec2(-n.y, n.x));
        spikes += exp(-abs(dot(b, n)) / 75.0) * exp(-across * across / 2.5);
      }
      bead += exp(-r2 / 26000.0) * 2.4 * uBloom;                          // for a moment the bead outshines the corona
      col += vec3(1.0, 0.96, 0.9) * (bead + spikes * 0.32) * uGlint;
    }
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

  // ------------------------------------------------------------------ camera: perspective over the ground plane
  function cam(c) {
    const s = Math.sin(c.pitch), co = Math.cos(c.pitch);
    return { pos: [c.tx, c.ty + c.D * s, c.D * co], F: [0, -s, -co], U: [0, co, -s], f: c.f, ax: c.ax, ay: c.ay };
  }
  function unproject(k, x, y) {
    const dx = x - k.ax, dy = y - k.ay;
    const dir = [dx, k.F[1] * k.f + k.U[1] * dy, k.F[2] * k.f + k.U[2] * dy];
    const t = -k.pos[2] / dir[2];
    return [k.pos[0] + dir[0] * t, k.pos[1] + dir[1] * t];
  }
  function project(k, gx, gy) {
    const v = [gx - k.pos[0], gy - k.pos[1], -k.pos[2]];
    const zf = v[1] * k.F[1] + v[2] * k.F[2];
    return [k.ax + k.f * v[0] / zf, k.ay + k.f * (v[1] * k.U[1] + v[2] * k.U[2]) / zf];
  }
  function footprint(k, w, h, m) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, 0]]) {
      const g = unproject(k, x, y); x0 = Math.min(x0, g[0]); y0 = Math.min(y0, g[1]); x1 = Math.max(x1, g[0]); y1 = Math.max(y1, g[1]);
    }
    return [x0 - m, y0 - m, x1 + m, y1 + m];
  }
  function framing() {
    const w = W / dpr, h = H / dpr, mobile = w < 760;
    const k = (mobile ? Math.min(h * 0.47, w * 1.0) : Math.min(h * 0.84, w * 0.62)) / PHONE_H;
    const D = 620, f = k * D;
    const phi = (mobile ? -9 : -14) * Math.PI / 180;
    const mg = rot(MOD, phi);
    return {
      w, h, mobile, phi,
      rest: { tx: 0, ty: 0, D, pitch: 0.34, f, ax: mobile ? w * 0.5 : w * 0.665, ay: mobile ? h * 0.67 : h * 0.54 },
      close: { tx: mg[0], ty: mg[1], D: D / (mobile ? 2.2 : 2.6), pitch: 0.15, f, ax: mobile ? w * 0.5 : w * 0.64, ay: mobile ? h * 0.52 : h * 0.5 },
    };
  }
  function camAt(z) {
    const a = fr.rest, b = fr.close, e = ease(z);
    return cam({ tx: mix(a.tx, b.tx, e), ty: mix(a.ty, b.ty, e), D: a.D * Math.pow(b.D / a.D, e), pitch: mix(a.pitch, b.pitch, e),
                 f: a.f, ax: mix(a.ax, b.ax, e), ay: mix(a.ay, b.ay, e) });
  }

  // ------------------------------------------------------------------ dapple layout, generated on the ground
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function zone(x, y) { // broad light and shade zones, the shape of the canopy overhead
    return 0.5 + 0.28 * Math.sin(x * 0.021 + 1.3) * Math.cos(y * 0.027 - 0.4) + 0.22 * Math.sin((x + y) * 0.034 + 2.1) + 0.12 * Math.cos(x * 0.061 - y * 0.047);
  }
  function buildSprites() {
    const r = rng(7);
    const [fx0, fy0, fx1, fy1] = footprint(camAt(0), fr.w, fr.h, 18);
    const R0 = 8.4, cell = fr.mobile ? 9.5 : 8.2, out = [];
    const layer = (x, y) => 0.5 + 0.5 * Math.sin(x * 0.013 + 0.7) * Math.cos(y * 0.017 + 1.9);   // how high the gaps are: higher leaves, bigger suns
    for (let y = fy0; y < fy1; y += cell) for (let x = fx0; x < fx1; x += cell) {
      const jx = x + r() * cell, jy = y + r() * cell;
      const z = zone(jx, jy) + (Math.hypot(jx, jy * 0.8) < 70 ? 0.08 : 0);   // a little more light over the phone
      if (r() > Math.min(1, Math.max(0, (z - 0.57) * 2.5))) continue;          // most of the ground lies in deep shade
      // size follows the height of the gap, softness its width: a wide gap draws a blurred sun, a pinprick a sharp one
      const big = r() < 0.07, hgt = layer(jx, jy), wide = r() < 0.3;
      const rad = R0 * (0.5 + hgt) * (big ? 1.5 + r() * 0.4 : 0.72 + r() * 0.56);
      const soft = big ? rad * (0.25 + r() * 0.3) : wide ? rad * (0.1 + 0.22 * r()) : rad * (0.012 + 0.06 * Math.pow(r(), 2));
      const inten = big ? 0.22 + r() * 0.2 : (r() < 0.16 ? 1.1 + r() * 0.7 : 0.35 + r() * 0.45);
      out.push(jx, jy, rad, soft, inten, r() * 6.283, 0.25 + r() * 1.3, r());
    }
    spriteCount = out.length / 8;
    gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  }

  function measureCopy() {
    const c = hero.querySelector('.hc-stack') || hero.querySelector('.hero-copy'); if (!c) return;
    const b = c.getBoundingClientRect(), hb = hero.getBoundingClientRect();
    copyRect = [b.left - hb.left - 10, b.top - hb.top - 10, b.right - hb.left + 10, b.bottom - hb.top + 10];
  }

  function resize() {
    const r = hero.getBoundingClientRect();
    const cap = r.width < 760 ? 1.5 : 1.75;
    dpr = Math.max(0.6, Math.min(window.devicePixelRatio || 1, cap) * qScale);
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    canvas.width = W; canvas.height = H;
    fr = framing(); measureCopy();
    const fs = Math.min(1, 2048 / Math.max(W, H)), fw = Math.max(1, Math.round(W * fs)), fh = Math.max(1, Math.round(H * fs));   // light at device pixels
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
    p = reduce.matches ? P_REST : 0.62;
    start();
    // the module close-up loads after first paint; it only matters for the push-in
    Promise.all([loadTex(`${IMG}crop-${FINISH}-sun${sm}.webp`), loadTex(`${IMG}crop-${FINISH}-shade${sm}.webp`)])
      .then(([a, b]) => { tex.cropSun = a; tex.cropShade = b; hasCrop = 1; }).catch(() => {});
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

  function setState(s) {
    if (s === state) return;
    state = s; hero.dataset.state = s;
    if (holdLabel) holdLabel.textContent = s === 'after' ? 'Hold again' : (s === 'total' ? (isFull ? 'Let go' : 'Keep holding') : 'Hold to finish the bite');
    requestAnimationFrame(measureCopy);
  }

  function step(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const motion = reduce.matches ? 0 : 1;
    const target = holding ? 1 : P_REST;
    // into the dark at a walk; back out over a second or more (no snap, no flash pair)
    const rate = (holding ? 1.5 : 1.05) * (motion ? 1 : 3.5);
    p += (target - p) * (1 - Math.exp(-dt * rate));
    if (holding && p > 0.9985) p = 1;
    const total = p > 0.9935;
    if (!wasTotal && total) { totalAt = now; setState('total'); document.dispatchEvent(new CustomEvent('umbra:totality')); }
    if (wasTotal && !total) {
      side = -side;                                     // the moon carries on: third contact, crescents face the other way
      if (now - totalAt > 400 && now - flashAt > 1600) {
        glint = 1; flash = motion; flashAt = now; zoomHoldUntil = now + 1400;
        document.dispatchEvent(new CustomEvent('umbra:diamond'));
      }
      seenAfter = true; setState('after');
    }
    if (!total && holding && state !== 'holding') setState('holding');
    if (!total && !holding && state === 'holding') setState(seenAfter ? 'after' : 'rest');
    wasTotal = total;
    glint = Math.max(0, glint - dt / (motion ? 1.6 : 2.4)); flash = Math.max(0, flash - dt / 0.9);
    const zt = motion && (total && now - totalAt > 250 || now < zoomHoldUntil) ? 1 : 0;
    zoom += (zt - zoom) * (1 - Math.exp(-dt * (zt ? 1.6 : 0.7)));
    // ask people to let go only once the push-in has arrived, so the steady corona is what everyone sees
    const full = state === 'total' && (zoom > 0.8 || !motion);
    if (full !== isFull) {
      isFull = full; hero.classList.toggle('is-full', full);
      if (holdLabel && state === 'total') holdLabel.textContent = full ? 'Let go' : 'Keep holding';
    }
    cor = Math.max(smooth(0.965, 0.999, p), cor - dt / 1.3);            // the ring keeps its light a moment after third contact
    sunNow = sunLeft(p);
    return { motion, f: sunNow };
  }

  function render(now) {
    const { motion, f } = step(now);
    const t = (now - t0) / 1000;
    const m = (1 - p) * (1 + MOON_R);
    const k = camAt(zoom);
    const box = footprint(k, fr.w, fr.h, 14);
    const boxSize = [box[2] - box[0], box[3] - box[1]];
    const g = glint > 0 ? Math.pow(glint, 1.4) : 0;
    const mv = [MOON_DIR[0] * m * side, MOON_DIR[1] * m * side];
    // 1) the light on the ground: one pinhole image of the sun per gap in the leaves
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fb); gl.viewport(0, 0, fbo.w, fbo.h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const S = progs.sprite; gl.useProgram(S.pr);
    gl.uniform2f(S.u.uBoxMin, box[0], box[1]); gl.uniform2f(S.u.uBoxSize, boxSize[0], boxSize[1]);
    gl.uniform1f(S.u.uT, t); gl.uniform1f(S.u.uWind, motion);
    gl.uniform2f(S.u.uMoon, mv[0], mv[1]); gl.uniform1f(S.u.uMoonR, MOON_R); gl.uniform1f(S.u.uGlint, g * 0.6);
    gl.bindVertexArray(spriteVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, spriteCount);
    gl.disable(gl.BLEND);
    // 2) the scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const C = progs.comp; gl.useProgram(C.pr);
    const bind = (unit, t2, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t2); gl.uniform1i(C.u[name], unit); };
    bind(0, fbo.tex, 'uDapple'); gl.generateMipmap(gl.TEXTURE_2D);
    bind(1, tex.sun, 'uSunTex'); bind(2, tex.shade, 'uShadeTex'); bind(3, tex.ground, 'uGround');
    bind(4, tex.cropSun || tex.sun, 'uCropSun'); bind(5, tex.cropShade || tex.shade, 'uCropShade');
    gl.uniform2f(C.u.uRes, W, H); gl.uniform1f(C.u.uDpr, dpr); gl.uniform1f(C.u.uT, t);
    gl.uniform3f(C.u.uCamPos, k.pos[0], k.pos[1], k.pos[2]); gl.uniform3f(C.u.uCamF, k.F[0], k.F[1], k.F[2]);
    gl.uniform3f(C.u.uCamU, k.U[0], k.U[1], k.U[2]); gl.uniform1f(C.u.uFocal, k.f); gl.uniform2f(C.u.uAnchor, k.ax, k.ay);
    gl.uniform2f(C.u.uBoxMin, box[0], box[1]); gl.uniform2f(C.u.uBoxSize, boxSize[0], boxSize[1]);
    gl.uniform2f(C.u.uRot, Math.cos(fr.phi), Math.sin(fr.phi)); gl.uniform2f(C.u.uFrameMm, FRAME[0], FRAME[1]);
    gl.uniform4f(C.u.uCopy, copyRect[0], copyRect[1], copyRect[2], copyRect[3]);
    gl.uniform2f(C.u.uStrips, 64, fr.mobile ? 90 : 56);
    gl.uniform2f(C.u.uMoonVec, MOON_DIR[0] * m * side, MOON_DIR[1] * m * side); gl.uniform1f(C.u.uMoonR, MOON_R);
    // the big spot keeps the middle of its crescent on the main lens, so the last light and the first light back are there
    const dg = rot(DIA, fr.phi), po = POOL_R * (1 + MOON_R - m) / 2;
    gl.uniform4f(C.u.uPool, dg[0] + MOON_DIR[0] * side * po, dg[1] + MOON_DIR[1] * side * po, POOL_R, 0.9);
    gl.uniform1f(C.u.uZoom, zoom);
    const bead = rot([DIA[0] + SUN_TOWARD[0] * 0.95, DIA[1] + SUN_TOWARD[1] * 0.95], fr.phi), bp = project(k, bead[0], bead[1]);
    gl.uniform2f(C.u.uBeadPx, bp[0], bp[1]); gl.uniform1f(C.u.uGlint, g * motion);
    gl.uniform3f(C.u.uAlbedo, 0.86, 0.40, 0.045);
    const dusk = smooth(0.35, 0.0, f);
    gl.uniform3f(C.u.uSkyCol, 0.96 + 0.04 * dusk, 0.92 - 0.36 * dusk, 0.84 - 0.46 * dusk);
    gl.uniform1f(C.u.uSun, 1.0);
    gl.uniform1f(C.u.uNight, smooth(0.2, 0.0, f));
    gl.uniform1f(C.u.uSky, 0.46 * (0.03 + 0.97 * Math.pow(f, 0.8)));
    gl.uniform1f(C.u.uCorona, cor * (0.35 + 0.65 * zoom)); gl.uniform1f(C.u.uChromo, state === 'total' ? 0.6 : g);
    gl.uniform1f(C.u.uBands, smooth(0.925, 0.975, p) * (1 - smooth(0.990, 0.997, p)));
    gl.uniform1f(C.u.uExposure, 1.35 * (1 + 1.1 * (1 - f)) * (1 + 0.45 * flash * flash)); gl.uniform1f(C.u.uBloom, Math.pow(flash, 5));
    gl.uniform1f(C.u.uMotion, motion); gl.uniform1f(C.u.uHasCrop, hasCrop);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // readout and one polite announcement per state change
    const pct = state === 'total' ? 100 : Math.min(99, Math.floor((1 - f) * 100));     // 100 only once totality has begun
    // the clock at Luxor on 2 August 2027 (summer time, UTC+3): second contact at 13:03, third at 13:09. The moon
    // crosses the sun's width in about 78 minutes; inside totality each second stands for a minute.
    if (clock) {
      const away = Math.max(0, m - (MOON_R - 1)) * 39;
      const mins = state === 'total' ? 783 + Math.min(6.3, (now - totalAt) / 1000) : state === 'after' ? 789.3 + away : 783 - away;
      const txt = `${Math.floor(mins / 60)}:${String(Math.floor(mins % 60)).padStart(2, '0')}`;
      if (clock.textContent !== txt) clock.textContent = txt;
    }
    if (readout && readout.textContent !== String(pct)) readout.textContent = pct;
    const say = state === 'total' ? (isFull ? 'Totality. Let go to bring the sun back.' : 'Totality. Keep holding.')
      : state === 'after' ? 'The diamond ring: the first light back lands on the main camera.'
      : (holding ? '' : `${pct}% of the sun covered.`);
    if (live && say && say !== announced && (state !== 'rest' || now - t0 > 2500)) { announced = say; live.textContent = say; }
    const dk = Math.round((1 - f) * 50) / 50;
    if (dk !== lastDark) { lastDark = dk; hero.style.setProperty('--dark', dk); hero.style.setProperty('--dim', Math.max(0, (dk - 0.8) / 0.2).toFixed(2)); }
  }

  // a slow GPU gets fewer pixels: if frames stay slower than ~50 fps for a second or so, drop the resolution a step,
  // and keep the drop only if it helped; after five steady seconds, try a step back up (three times a visit at most)
  function loop(now) {
    if (!running) return;
    if (lastLoop) { const d = now - lastLoop; if (d < 100) { ema += (d - ema) * 0.05; nFrames++; } }
    lastLoop = now;
    if (nFrames > 60 && dropFrom) {                     // the second after a drop: did fewer pixels help?
      if (ema > dropFrom * 0.9) { capped = true; qScale = Math.min(1, qScale / 0.8); nFrames = 0; ema = 16.7; resize(); }   // no: the frame rate is capped (a 30 Hz power saver), not the GPU slow
      dropFrom = 0;
    } else if (nFrames > 60 && ema > 20 && qScale > 0.55 && !capped) { dropFrom = ema; qScale *= 0.8; nFrames = 0; ema = 16.7; resize(); }
    else if (nFrames > 300 && ema < 17.6 && qScale < 1 && ups < 3) { ups++; qScale = Math.min(1, qScale / 0.8); nFrames = 0; ema = 16.7; resize(); }   // five steady seconds: try a step back up
    render(now);
    requestAnimationFrame(loop);
  }
  function start() { if (!ready || running || !visible || document.hidden) return; running = true; last = performance.now(); lastLoop = 0; requestAnimationFrame(loop); }
  function stop() { running = false; }

  // ------------------------------------------------------------------ input
  // Mouse: press and hold anywhere on the scene. Touch: the button only, so the page still scrolls.
  // The button also latches: a quick tap holds until the next tap (for anyone who cannot keep a finger down).
  let pendingHold = 0, downAt = null, btnDownAt = 0;
  function press() { holding = true; hero.classList.add('is-holding'); document.dispatchEvent(new CustomEvent('umbra:hold')); }
  function release() { clearTimeout(pendingHold); downAt = null; latched = false; if (!holding) return; holding = false; hero.classList.remove('is-holding'); document.dispatchEvent(new CustomEvent('umbra:release')); }
  function btnDown() { btnDownAt = performance.now(); if (latched) return; press(); }
  function btnUp() {
    if (latched) { release(); return; }
    if (performance.now() - btnDownAt < 280) { latched = true; return; }   // a tap: stay held
    release();
  }
  hero.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, .site-nav, .sound')) return;
    if (e.target.closest('#hold')) { e.preventDefault(); holdBtn.setPointerCapture && holdBtn.setPointerCapture(e.pointerId); btnDown(); return; }
    if (e.pointerType !== 'mouse') return;
    if (latched) { release(); return; }
    downAt = [e.clientX, e.clientY];
    pendingHold = setTimeout(press, 0);
  });
  hero.addEventListener('pointermove', (e) => { if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10 && !holding) { clearTimeout(pendingHold); downAt = null; } });
  if (holdBtn) {
    holdBtn.addEventListener('pointerup', (e) => { e.stopPropagation(); btnUp(); });
    holdBtn.addEventListener('pointercancel', release);
    holdBtn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); btnDown(); } });
    holdBtn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); btnUp(); } });
    holdBtn.addEventListener('blur', release);
    holdBtn.addEventListener('click', (e) => e.preventDefault());
  }
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => hero.addEventListener(ev, (e) => { if (!latched && !(e.target.closest && e.target.closest('#hold'))) release(); }));
  window.addEventListener('blur', release);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && holding) release(); });
  hero.addEventListener('contextmenu', (e) => { if (holding || downAt) e.preventDefault(); });

  // ------------------------------------------------------------------ lifecycle
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (gl && ready) resize(); }, 120); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); ready = false; });
  canvas.addEventListener('webglcontextrestored', () => { progs = {}; tex = {}; fbo = null; hasCrop = 0; init(); });
  window.MangoEclipse = { press, release, get p() { return p; }, set p(v) { p = v; }, get sun() { return sunNow; }, get state() { return state; }, get zoom() { return zoom; } };
  hero.dataset.state = 'rest';
  init();
})();
