/* MANGO · Nectar: the software page.
   The liquid lives only inside the screen of the phone drawn in the hero. Underneath: a small real fluid (semi-Lagrangian
   advection and a pressure solve on a coarse grid) that carries the pattern of a thick, lit nectar. On top: a few
   ordinary DOM elements, the pieces of glass. Each one is measured every frame and drawn as a lens in the composite
   shader: its rim bends the liquid, its body magnifies it a little, and nothing is blurred. There is no
   backdrop-filter on this page. Raw WebGL2, no libraries. */
(function () {
  'use strict';
  var stage = document.getElementById('nectar'), scr = document.getElementById('screen'), cv = document.getElementById('liquid');
  if (!stage || !scr || !cv) return;

  var RIM_BEND = 22;     // CSS px: the most a piece of glass bends the liquid at its rim
  var SETTLE = 4;        // seconds for a stirred wake to die away at the default thickness
  var EDGE = 7;          // CSS px a piece of glass keeps from the edge of the display
  var SIM_W = 128, JACOBI = 12, LIQ_SCALE = 0.75;
  /* shared by the shader and by contrast(): the milk in frosted glass, and the warm shadow glass throws on liquid */
  var CREAM = [0.984, 0.976, 0.957], SHADOW = [0.9, 0.74, 0.6], SHADOW_K = 0.5;

  var mq = window.matchMedia('(prefers-reduced-motion: reduce)'), reduce = mq.matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ================================================================== the DOM half */
  var elNote = document.getElementById('liquidNote'), elTilt = document.getElementById('tiltBtn'), elTidy = document.getElementById('tidyBtn');
  var lensEls = [].slice.call(scr.querySelectorAll('[data-lens]'));
  var switches = [].slice.call(document.querySelectorAll('[data-sw]'));
  var opt = { thick: 1, pour: 1, pulp: 0 }, cur = {};
  switches.forEach(function (b) { opt[b.getAttribute('data-sw')] = b.getAttribute('aria-checked') === 'true' ? 1 : 0; });   // the markup holds the defaults
  if (reduce) opt.pour = 0;
  cur.thick = opt.thick; cur.pour = opt.pour; cur.pulp = opt.pulp;
  var dirty = true, flat = false;   // flat: no liquid at all, only the still CSS picture

  /* one plain line, shown only when the liquid cannot move, so a dead switch has a reason next to it */
  function sayWhy() {
    if (!elNote) return;
    var s = flat ? 'This browser cannot run the liquid, so this is a still picture.' : reduce ? 'Your device asks for less motion, so the liquid holds still.' : '';
    elNote.textContent = s; elNote.hidden = !s;
  }
  sayWhy();

  var still = document.querySelector('.nx-still img');
  if (still) { var miss = function () { still.parentNode.classList.add('is-missing'); }; still.addEventListener('error', miss); if (still.complete && !still.naturalWidth) miss(); }

  function paintSwitches() {
    switches.forEach(function (b) {
      var k = b.getAttribute('data-sw'), off = flat || (k === 'pour' && reduce);   // with no liquid there is nothing for a switch to change
      b.disabled = off;
      b.setAttribute('aria-checked', opt[k] && !off ? 'true' : 'false');
    });
  }
  switches.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-sw'); if (b.disabled) return;
      opt[k] = opt[k] ? 0 : 1; paintSwitches(); dirty = true; kick();
    });
  });
  paintSwitches();

  /* ---- the glass can be picked up: a pointer carries a piece, arrow keys nudge it, Escape puts it back.
     The piece with the line on it always lies on top, so the others slide under the words and never over them. */
  var drag = null, loose = lensEls.filter(function (el) { return !el.hasAttribute('data-top'); });
  lensEls.forEach(function (el) {
    el._off = [0, 0];
    el._frost = parseFloat(el.getAttribute('data-frost')) || 0;
    el._zoom = parseFloat(el.getAttribute('data-zoom')) || 0;
    el._z = el.hasAttribute('data-top') ? 99 : loose.indexOf(el) + 1;
  });
  function lift(el) {
    var i = loose.indexOf(el); if (i < 0) return;
    loose.splice(i, 1); loose.push(el);
    loose.forEach(function (o, j) { o._z = j + 1; o.style.zIndex = String(j + 2); });
  }
  function setOff(el, x, y) {
    var sr = scr.getBoundingClientRect(), r = el.getBoundingClientRect(), o = el._off;
    var hx = r.left - sr.left - o[0], hy = r.top - sr.top - o[1];
    x = clamp(x, Math.min(0, EDGE - hx), Math.max(0, sr.width - EDGE - r.width - hx));
    y = clamp(y, Math.min(0, EDGE - hy), Math.max(0, sr.height - EDGE - r.height - hy));
    el._off = [x, y];
    el.style.translate = (x || y) ? x.toFixed(1) + 'px ' + y.toFixed(1) + 'px' : '';
    var any = lensEls.some(function (m) { return m._off[0] || m._off[1]; });
    if (elTidy && elTidy.hidden === any) elTidy.hidden = !any;
    dirty = true; kick();
  }
  function home(el, animate) {
    if (animate && !reduce) { el.classList.add('is-back'); setTimeout(function () { el.classList.remove('is-back'); }, 620); }
    setOff(el, 0, 0);
  }
  lensEls.forEach(function (el) {
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = { el: el, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: el._off[0], oy: el._off[1] };
      lift(el);
      el.classList.remove('is-back'); el.classList.add('is-held');
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || drag.el !== el || drag.id !== e.pointerId) return;
      setOff(el, drag.ox + e.clientX - drag.sx, drag.oy + e.clientY - drag.sy);
    });
    function drop(e) { if (drag && drag.el === el && drag.id === e.pointerId) { drag = null; el.classList.remove('is-held'); } }
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    el.addEventListener('keydown', function (e) {
      if (e.target !== el) return;
      var s = e.shiftKey ? 48 : 16, o = el._off, k = e.key;
      if (k.indexOf('Arrow') === 0) lift(el);
      if (k === 'ArrowLeft') setOff(el, o[0] - s, o[1]);
      else if (k === 'ArrowRight') setOff(el, o[0] + s, o[1]);
      else if (k === 'ArrowUp') setOff(el, o[0], o[1] - s);
      else if (k === 'ArrowDown') setOff(el, o[0], o[1] + s);
      else if (k === 'Escape' || k === 'Home') home(el, true);
      else return;
      e.preventDefault();
    });
  });
  if (elTidy) elTidy.addEventListener('click', function () {
    lensEls.forEach(function (m) { home(m, true); });
    if (lensEls[0]) lensEls[0].focus({ preventScroll: true });   // the button is about to hide, so focus goes to the glass
  });

  /* ---- the pointer stirs; tilt pours */
  var ptr = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, has: false, fresh: false };
  function ptrAt(e) { var r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width; ptr.y = 1 - (e.clientY - r.top) / r.height; }
  scr.addEventListener('pointerdown', function (e) { ptrAt(e); ptr.px = ptr.x; ptr.py = ptr.y; ptr.has = true; }, { passive: true });
  scr.addEventListener('pointermove', function (e) { ptrAt(e); if (!ptr.has) { ptr.px = ptr.x; ptr.py = ptr.y; ptr.has = true; } ptr.fresh = true; }, { passive: true });
  scr.addEventListener('pointerleave', function () { ptr.has = false; });
  scr.addEventListener('pointercancel', function () { ptr.has = false; });

  var tilt = { on: false, x: 0, y: -1 }, grav = [0, -1];
  function onTilt(e) {
    if (e.beta == null || e.gamma == null || reduce) return;
    tilt.on = true; tilt.x = clamp(e.gamma / 40, -1, 1); tilt.y = -clamp(e.beta / 40, -1, 1);
  }
  if ('DeviceOrientationEvent' in window && elTilt) {
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      // this browser asks first, so we only ask when the visitor presses the button
      elTilt.hidden = reduce || !(navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches);
      elTilt.addEventListener('click', function () {
        window.DeviceOrientationEvent.requestPermission().then(function (s) {
          if (s === 'granted') { window.addEventListener('deviceorientation', onTilt); elTilt.textContent = 'Tilting pours it'; elTilt.disabled = true; }
          else elTilt.textContent = 'Tilt was not allowed';
        }).catch(function () { elTilt.textContent = 'Tilt is not available'; });
      });
    } else window.addEventListener('deviceorientation', onTilt);
  }

  /* ---- the contrast claim, computed rather than asserted: ink on each piece of glass with pure black under the
     frost, which is far darker than anything the liquid shader can produce, in the deepest shadow two other
     pieces can throw on it. Only the piece with the line on it carries text. */
  function lin(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function contrast() {
    var ink = [26 / 255, 23 / 255, 18 / 255], out = {};
    var s = 1 - (1 - Math.pow(1 - SHADOW_K, Math.max(0, lensEls.length - 1))) * 0.15;   // the shader lifts shadow by 85% inside a lens
    lensEls.forEach(function (el) {
      var c = CREAM.map(function (v, i) { return Math.max(0, v * el._frost * (SHADOW[i] + (1 - SHADOW[i]) * s) - 0.5 / 255); });
      out[el.className.replace('nx-glass ', '')] = { ratio: +((lum(c) + 0.05) / (lum(ink) + 0.05)).toFixed(2), text: !!el.textContent.trim() };
    });
    return out;
  }

  /* ================================================================== the WebGL half */
  var gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  var lost = false, raf = 0, last = 0, visible = true, frames = 0;
  var P = {}, vao = null, zeroTex = null, sim = null, liq = null, liqA = null, floatOK = false, simOK = false;
  var ss = 1, bw = 0, bh = 0, cssW = 2, cssH = 2, time = 14, flow = [0, 0];
  var RECT = new Float32Array(32), RP = new Float32Array(32), RQ = new Float32Array(32), nRect = 0;
  var SEG = new Float32Array(12), SEGV = new Float32Array(12);
  var holdPos = null, idle = 0;
  var LEVELS = [2, 1.5, 1.25, 1.0, 0.8, 0.65, 0.5], lvl = 0, top = 0, ema = 16.7, warm = 0, slowT = 0, fastT = 0, probeT = 0, banT = 0;

  window.__nectar = {
    contrast: contrast,
    state: function () { return { gl: !!gl, sim: simOK && sim ? [sim.w, sim.h] : null, ss: ss, level: lvl, ema: +(ema || 0).toFixed(2), flat: flat, back: [bw, bh], css: [Math.round(cssW), Math.round(cssH)], rects: nRect, reduce: reduce, opt: opt, tilt: tilt.on }; }
  };

  function kick() { if (gl && !raf && !lost) raf = requestAnimationFrame(frame); }
  function goFlat() { flat = true; stage.classList.add('no-gl'); stage.classList.remove('gl-live'); paintSwitches(); sayWhy(); }
  if (!gl) { goFlat(); return; }

  var VS = '#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
  var HEAD = '#version 300 es\nprecision highp float;\nin vec2 vUv;out vec4 o;\n';
  var NOISE = [
    'float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.0-15.0)+10.0);',
    '  return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}',
    /* each octave is turned a little, so no two octaves share a grid direction */
    'float fbm3(vec2 p){float a=0.5,s=0.0;for(int i=0;i<3;i++){s+=a*vn(p);p=mat2(0.8,-0.6,0.6,0.8)*p*2.03+vec2(17.1,9.3);a*=0.5;}return s/0.875;}'
  ].join('\n') + '\n';
  var SEGFN = 'float sdSeg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-7),0.0,1.0);return length(pa-ba*h);}\n';
  function v3(a) { return 'vec3(' + a.map(function (v) { return v.toFixed(3); }).join(',') + ')'; }

  /* velocity, in grid cells per second: carry itself along, slow down, feel the stirrers, sink where it is dense */
  var FS_VEL = HEAD + NOISE + SEGFN + [
    'uniform sampler2D uVel,uField;uniform vec2 uTexel,uGrav,uFlow;uniform float uDt,uDamp,uTime,uAspect,uBuoy,uScale;',
    'uniform vec4 uSeg[3];uniform vec4 uSegV[3];',
    'void main(){',
    '  vec2 v=texture(uVel,vUv).xy;',
    '  vec2 nv=texture(uVel,vUv-v*uTexel*uDt).xy*uDamp;',
    '  vec2 asp=vec2(uAspect,1.0);',
    '  vec2 m=((vUv+texture(uField,vUv).xy)*asp-uFlow)*uScale;',
    '  nv+=uGrav*(vn(m*1.8+vec2(0.0,uTime*0.05))-0.5)*uBuoy*uDt;',
    '  for(int i=0;i<3;i++){',
    '    float r=uSegV[i].z; if(r<=0.0) continue;',
    '    float d=sdSeg(vUv*asp,uSeg[i].xy*asp,uSeg[i].zw*asp);',
    '    nv=mix(nv,uSegV[i].xy,clamp(exp(-d*d/(r*r))*uSegV[i].w,0.0,1.0));',
    '  }',
    '  nv*=step(uTexel*1.5,vUv)*step(vUv,1.0-uTexel*1.5);',
    '  o=vec4(clamp(nv,-90.0,90.0),0.0,1.0);',
    '}'].join('\n');
  var FS_DIV = HEAD + [
    'uniform sampler2D uVel;uniform vec2 uTexel;',
    'void main(){vec2 x=vec2(uTexel.x,0.0),y=vec2(0.0,uTexel.y);',
    '  o=vec4(0.5*(texture(uVel,vUv+x).x-texture(uVel,vUv-x).x+texture(uVel,vUv+y).y-texture(uVel,vUv-y).y),0.0,0.0,1.0);}'].join('\n');
  var FS_JAC = HEAD + [
    'uniform sampler2D uP,uDiv;uniform vec2 uTexel;',
    'void main(){vec2 x=vec2(uTexel.x,0.0),y=vec2(0.0,uTexel.y);',
    '  o=vec4((texture(uP,vUv+x).x+texture(uP,vUv-x).x+texture(uP,vUv+y).x+texture(uP,vUv-y).x-texture(uDiv,vUv).x)*0.25,0.0,0.0,1.0);}'].join('\n');
  var FS_GRAD = HEAD + [
    'uniform sampler2D uP,uVel;uniform vec2 uTexel;',
    'void main(){vec2 x=vec2(uTexel.x,0.0),y=vec2(0.0,uTexel.y);',
    '  vec2 v=texture(uVel,vUv).xy-0.5*vec2(texture(uP,vUv+x).x-texture(uP,vUv-x).x,texture(uP,vUv+y).x-texture(uP,vUv-y).x);',
    '  o=vec4(v,0.0,1.0);}'].join('\n');
  /* what the flow carries: xy = how far the liquid at this point has been displaced (it heals), z = the wake */
  var FS_FIELD = HEAD + SEGFN + [
    'uniform sampler2D uVel,uField;uniform vec2 uTexel;uniform float uDt,uRelax,uDecay,uAspect;',
    'uniform vec4 uSeg[3];uniform vec4 uSegV[3];',
    'void main(){',
    '  vec2 v=texture(uVel,vUv).xy*uTexel;',
    '  vec2 b=vUv-v*uDt;',
    '  vec4 f=texture(uField,b);',
    '  vec2 av=0.25*(texture(uField,b+vec2(uTexel.x,0.0)).xy+texture(uField,b-vec2(uTexel.x,0.0)).xy+texture(uField,b+vec2(0.0,uTexel.y)).xy+texture(uField,b-vec2(0.0,uTexel.y)).xy);',
    '  vec2 D=(mix(f.xy,av,0.12)-v*uDt)*uRelax;',
    '  float dye=f.z*uDecay;',
    '  vec2 asp=vec2(uAspect,1.0);',
    '  for(int i=0;i<3;i++){',
    '    float r=uSegV[i].z; if(r<=0.0) continue;',
    '    float d=sdSeg(vUv*asp,uSeg[i].xy*asp,uSeg[i].zw*asp);',
    '    dye+=exp(-d*d/(r*r*0.55))*uSegV[i].w*min(length(uSegV[i].xy)*0.022,1.4)*uDt*3.2;',
    '  }',
    '  o=vec4(clamp(D,-0.4,0.4),min(dye,1.2),1.0);',
    '}'].join('\n');

  /* The nectar, in two passes. First the colour: warped folds of cream, gold and apricot, a little coral in the
     hollows, leaf as a rare thread, with the height kept in alpha. Then one light from above. Slopes facing away
     from it turn warmer, never darker, which is what keeps the liquid from reading as brown. */
  var FS_LIQ = HEAD + NOISE + [
    'uniform sampler2D uField;uniform vec2 uFlow;uniform float uAspect,uTime,uPulp,uThick,uScale;',
    'const vec3 CORAL=vec3(0.945,0.510,0.275),APRICOT=vec3(0.992,0.680,0.360),GOLD=vec3(0.980,0.765,0.245),CREAM=vec3(1.0,0.932,0.745),LEAF=vec3(0.561,0.682,0.227);',
    'float bits(vec2 p,float dens){',                      // pulp: at most one soft grain per cell, each with its own size and lean
    '  vec2 i=floor(p),d=fract(p)-(0.3+0.4*vec2(h21(i+7.1),h21(i+3.7)));',
    '  float a=6.283*h21(i+1.3),c=cos(a),s=sin(a),r=0.08+0.1*h21(i+9.9);',
    '  d=vec2(d.x*c+d.y*s,(d.y*c-d.x*s)*2.1);',
    '  return step(h21(i),dens)*(1.0-smoothstep(r*0.55,r,length(d)));',
    '}',
    'void main(){',
    '  vec4 f=texture(uField,vUv);',
    '  vec2 m=((vUv+f.xy)*vec2(uAspect,1.0)-uFlow)*uScale;',
    '  float t=uTime;',
    '  vec2 w1=vec2(fbm3(m+vec2(0.0,t*0.045)),fbm3(m+vec2(5.2,1.3)-vec2(t*0.035,0.0)));',
    '  vec2 m2=m+1.9*w1;',
    '  vec2 w2=vec2(fbm3(m2+vec2(1.7,9.2)+t*0.028),fbm3(m2+vec2(8.3,2.8)-t*0.022));',
    '  vec2 pw=m+mix(3.0,2.0,uThick)*w2;',                    // thin nectar folds tighter
    '  float h=fbm3(pw)+f.z*0.09;',
    '  float x=smoothstep(0.15,0.88,h);',
    '  vec3 col=mix(CORAL,APRICOT,smoothstep(0.0,0.14,x));',
    '  col=mix(col,GOLD,smoothstep(0.1,0.44,x));',
    '  col=mix(col,CREAM,smoothstep(0.44,0.94,x));',
    '  float lf=smoothstep(0.7,0.78,w2.x)*(1.0-smoothstep(0.78,0.86,w2.x))*smoothstep(0.25,0.5,x)*(1.0-smoothstep(0.7,0.9,x));',
    '  col=mix(col,mix(LEAF,GOLD,0.4),lf*0.38);',
    '  vec2 q=m+0.35*w1;',                                    // it rides a coordinate that is barely warped, so grains stay grains
    '  col=mix(col,CREAM,bits(q*30.0+9.7,0.62)*0.7*uPulp);',
    '  col=mix(col,CORAL,bits(q*19.0+41.3,0.3)*0.5*uPulp);',
    '  col=mix(col,mix(col,CREAM,0.7),clamp(f.z,0.0,1.0)*0.3);',
    '  col=mix(col,col*1.04+0.012,1.0-uThick);',
    '  o=vec4(clamp(col,0.0,1.0),h);',
    '}'].join('\n');
  var FS_LIGHT = HEAD + [
    'uniform sampler2D uA;uniform vec2 uTexel;uniform float uThick,uSlope,uBump;',
    'void main(){',
    '  vec4 a=texture(uA,vUv);',
    '  vec2 x=vec2(uTexel.x,0.0),y=vec2(0.0,uTexel.y);',
    '  vec2 g=vec2(texture(uA,vUv+x).a-texture(uA,vUv-x).a,texture(uA,vUv+y).a-texture(uA,vUv-y).a)*0.5*uSlope;',
    '  vec3 n=normalize(vec3(-g*mix(0.05,0.12,uThick)*uBump,1.0));',
    '  vec3 L=normalize(vec3(0.0,0.74,0.67));',
    '  float d=dot(n,L)-0.67;',
    '  vec3 lit=mix(vec3(0.94,0.76,0.62),vec3(1.03,1.02,1.0),smoothstep(-0.28,0.04,d));',
    '  float nh=max(dot(n,normalize(L+vec3(0.0,0.0,1.0))),0.0);',
    '  float spec=(pow(nh,mix(150.0,60.0,uThick))*mix(0.42,0.3,uThick)+pow(nh,12.0)*0.07)*uBump;',
    '  o=vec4(clamp(a.rgb*lit+vec3(1.0,0.97,0.9)*spec,0.0,1.0),1.0);',
    '}'].join('\n');

  /* the glass: every [data-lens] element arrives as a rounded rectangle and is drawn as a lens over the liquid */
  var FS_COMP = HEAD + [
    'uniform sampler2D uLiquid;uniform vec2 uRes;uniform float uPx;uniform int uN;',
    'uniform vec4 uRect[8];uniform vec4 uRectP[8];uniform vec4 uRectQ[8];',
    'const vec3 CREAM=' + v3(CREAM) + ',SHADOW=' + v3(SHADOW) + ';',
    'float sdRR(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}',
    'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'void main(){',
    '  vec2 p=gl_FragCoord.xy,sp=p,disp=vec2(0.0);',
    '  float frost=0.0,shade=1.0,glow=0.0,lift=0.0;',
    '  for(int i=0;i<8;i++){',
    '    if(i>=uN) break;',
    '    vec4 R=uRect[i],A=uRectP[i],Q=uRectQ[i];',
    '    vec2 lp=p-R.xy;',
    '    float d=sdRR(lp,R.zw,A.x);',
    '    vec2 n=vec2(0.0);float edge=0.0;',
    '    if(d<1.5*uPx){',
    '      n=vec2(sdRR(lp+vec2(1.0,0.0),R.zw,A.x)-sdRR(lp-vec2(1.0,0.0),R.zw,A.x),sdRR(lp+vec2(0.0,1.0),R.zw,A.x)-sdRR(lp-vec2(0.0,1.0),R.zw,A.x));',
    '      n/=max(length(n),1e-4);',
    '      edge=Q.z*(0.16+0.62*max(n.y,0.0)+0.06*max(-n.y,0.0));',
    '    }',
    '    if(d<0.0){',
    '      shade=mix(shade,1.0,0.85);',
    '      float rim=clamp(1.0+d/A.w,0.0,1.0);',
    '      vec2 b=n*A.z*rim*rim;',                       // the rim shows what is just outside it, squeezed in
    '      sp+=b; disp+=b;',
    '      sp=R.xy+(sp-R.xy)*(1.0-Q.x);',               // and the body magnifies
    '      frost=frost+(1.0-frost)*A.y*mix(0.3,1.0,smoothstep(0.0,1.0,1.0-rim));',
    '      glow+=edge*(1.0-smoothstep(0.0,1.5*uPx,-d))+Q.z*(0.07*max(n.y,0.0)*(1.0-smoothstep(0.0,30.0*uPx,-d))+0.1*max(-n.y,0.0)*(1.0-smoothstep(0.0,16.0*uPx,-d)));',
    '      lift+=Q.w;',
    '    }else{',
    '      glow+=edge*(1.0-smoothstep(0.0,1.2*uPx,d));',
    '      float ds=sdRR(lp+vec2(0.0,7.0*uPx),R.zw,A.x);',   // the light is above, so the shadow sits lower
    '      shade*=1.0-Q.y*exp(-max(ds,0.0)/(11.0*uPx));',
    '    }',
    '  }',
    '  vec2 uv=sp/uRes;',
    '  vec3 col=texture(uLiquid,uv).rgb;',
    '  if(dot(disp,disp)>0.25){',                       // a trace of dispersion where the rim bends hardest
    '    vec2 du=disp/uRes*0.16;',
    '    col.r=mix(col.r,texture(uLiquid,uv+du).r,0.85);',
    '    col.b=mix(col.b,texture(uLiquid,uv-du).b,0.85);',
    '  }',
    '  col=mix(col,CREAM,frost);',
    '  col+=lift;',
    '  col*=mix(SHADOW,vec3(1.0),shade);',
    '  col+=vec3(1.0,0.985,0.95)*glow;',
    '  col+=(h21(p+0.37)-0.5)/255.0;',
    '  o=vec4(col,1.0);',
    '}'].join('\n');

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('nectar shader', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  function program(fs) {
    var v = shader(gl.VERTEX_SHADER, VS), f = shader(gl.FRAGMENT_SHADER, fs); if (!v || !f) return null;
    var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
    return { p: p, u: u };
  }
  function target(w, h, isFloat) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, isFloat ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, isFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok) { gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t: t, f: f, w: w, h: h, ok: ok };
  }
  function free(t) { if (t) { gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); } }
  function pair(w, h) { return { a: target(w, h, true), b: target(w, h, true), swap: function () { var x = this.a; this.a = this.b; this.b = x; } }; }
  function freeSim() { if (!sim) return; free(sim.vel.a); free(sim.vel.b); free(sim.prs.a); free(sim.prs.b); free(sim.fld.a); free(sim.fld.b); free(sim.div); sim = null; }
  function simH() { return clamp(Math.round(SIM_W * cssH / cssW), 48, 448); }
  function makeSim() {
    freeSim();
    var w = SIM_W, h = simH();
    sim = { w: w, h: h, vel: pair(w, h), prs: pair(w, h), fld: pair(w, h), div: target(w, h, true) };
    if (!(sim.vel.a.ok && sim.fld.a.ok && sim.div.ok)) { freeSim(); simOK = false; }
  }
  function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function run(t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : bw, t ? t.h : bh); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  function initGL() {
    P.vel = program(FS_VEL); P.div = program(FS_DIV); P.jac = program(FS_JAC); P.grad = program(FS_GRAD); P.field = program(FS_FIELD); P.liq = program(FS_LIQ); P.light = program(FS_LIGHT); P.comp = program(FS_COMP);
    for (var k in P) if (!P[k]) return false;
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    simOK = floatOK && !reduce;
    zeroTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, zeroTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    sim = null; liq = null; liqA = null; bw = bh = 0;
    return true;
  }

  /* ---- sizes and the quality ladder. The canvas is only the phone's screen, so it can start as sharp as the
     display (up to 2 backing pixels per CSS pixel) and steps down only if frames run long. */
  function pickStart() {
    var r = scr.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), i = 0;
    while (i < LEVELS.length - 1 && (LEVELS[i] > dpr + 0.01 || r.width * r.height * LEVELS[i] * LEVELS[i] > 1.5e6)) i++;
    top = lvl = i; ss = LEVELS[i];
  }
  function setLevel(i) { lvl = clamp(i, top, LEVELS.length - 1); ss = LEVELS[lvl]; resize(); }
  function tune(ms) {
    if (ms > 90) return;                // a throttled background tab or a hitch, not a slow GPU
    warm += ms; ema += (ms - ema) * 0.08;
    if (warm < 1500) return;
    if (banT > 0) banT -= ms;
    if (probeT > 0) { probeT -= ms; if (ema > 20.5) { probeT = 0; banT = 40000; setLevel(lvl + 1); slowT = fastT = 0; } return; }
    if (ema > 21) { slowT += ms; fastT = 0; if (slowT > 700 && lvl < LEVELS.length - 1) { slowT = 0; setLevel(lvl + 1); } }
    else if (ema < 17.6) { fastT += ms; slowT = 0; if (fastT > 5000 && lvl > top && banT <= 0) { fastT = 0; probeT = 2000; setLevel(lvl - 1); } }
    else { slowT = 0; fastT = 0; }
  }
  function resize() {
    var r = scr.getBoundingClientRect(); cssW = Math.max(2, r.width); cssH = Math.max(2, r.height);
    var w = Math.max(2, Math.round(cssW * ss)), h = Math.max(2, Math.round(cssH * ss));
    if (w !== bw || h !== bh) {
      bw = w; bh = h; cv.width = w; cv.height = h;
      var lw = Math.max(2, Math.round(w * LIQ_SCALE)), lh = Math.max(2, Math.round(h * LIQ_SCALE));
      free(liq); free(liqA); liq = target(lw, lh, false); liqA = target(lw, lh, floatOK);
      if (!liqA.ok) { free(liqA); liqA = target(lw, lh, false); floatOK = false; simOK = false; }
    }
    if (simOK && (!sim || Math.abs(sim.h - simH()) > 2)) makeSim();
    lensEls.forEach(function (el) { el._rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; });
    dirty = true;
  }

  /* ---- read the glass off the page, lowest piece first */
  function pushRect(l, t, w, h, r, frost, zoom, lift) {
    if (nRect >= 8 || w < 2 || h < 2) return;
    var i = nRect * 4, kx = bw / cssW, ky = bh / cssH, half = Math.min(w, h) / 2;
    RECT[i] = (l + w / 2) * kx; RECT[i + 1] = (cssH - (t + h / 2)) * ky; RECT[i + 2] = w / 2 * kx; RECT[i + 3] = h / 2 * ky;
    RP[i] = Math.min(r, half) * ss; RP[i + 1] = frost; RP[i + 2] = RIM_BEND * ss; RP[i + 3] = Math.min(18, half * 0.62) * ss;   // how wide the bent rim is
    RQ[i] = zoom; RQ[i + 1] = SHADOW_K; RQ[i + 2] = 1; RQ[i + 3] = lift; nRect++;
  }
  function measure() {
    var c = cv.getBoundingClientRect(), list = lensEls.slice().sort(function (a, b) { return a._z - b._z; }), i, el, r; nRect = 0;
    for (i = 0; i < list.length; i++) {
      el = list[i]; if (el.hidden || !el.offsetParent) continue;
      r = el.getBoundingClientRect();
      pushRect(r.left - c.left, r.top - c.top, r.width, r.height, el._rad || 0, el._frost, el._zoom, el._frost < 0.15 ? 0.02 : 0);
    }
  }

  /* ---- one step of the fluid */
  function setSeg(i, ax, ay, bx, by, vx, vy, rad, strength) {
    var j = i * 4; SEG[j] = ax; SEG[j + 1] = ay; SEG[j + 2] = bx; SEG[j + 3] = by; SEGV[j] = vx; SEGV[j + 1] = vy; SEGV[j + 2] = rad; SEGV[j + 3] = strength;
  }
  function stirrers(dt, tNow) {
    var sw = sim.w, sh = sim.h, i; for (i = 0; i < 12; i++) { SEG[i] = 0; SEGV[i] = 0; }
    // 0: the pointer
    if (ptr.has && ptr.fresh && !drag) {
      var dx = ptr.x - ptr.px, dy = ptr.y - ptr.py, sp = Math.hypot(dx * cssW, dy * cssH) / dt;     // CSS px per second
      if (sp > 30) {
        var k = Math.min(1, 70 / Math.max(Math.hypot(dx * sw, dy * sh) / dt, 1e-3));
        setSeg(0, ptr.px, ptr.py, ptr.x, ptr.y, dx * sw / dt * k, dy * sh / dt * k, 0.05, clamp(sp / 700, 0.1, 1));
        idle = 0;
      }
    }
    ptr.px = ptr.x; ptr.py = ptr.y; ptr.fresh = false;
    // 1: a piece of glass being carried pushes the liquid under it
    if (drag) {
      var r = drag.el.getBoundingClientRect(), c = cv.getBoundingClientRect(), cx = (r.left + r.width / 2 - c.left) / c.width, cy = 1 - (r.top + r.height / 2 - c.top) / c.height;
      if (holdPos) {
        var hx = cx - holdPos[0], hy = cy - holdPos[1], hs = Math.hypot(hx * cssW, hy * cssH) / dt;
        if (hs > 20) { var hk = Math.min(1, 50 / Math.max(Math.hypot(hx * sw, hy * sh) / dt, 1e-3)); setSeg(1, holdPos[0], holdPos[1], cx, cy, hx * sw / dt * hk, hy * sh / dt * hk, 0.08, clamp(hs / 500, 0.1, 0.9)); idle = 0; }
      }
      holdPos = [cx, cy];
    } else holdPos = null;
    // 2: left alone, something slow keeps turning it over
    idle += dt;
    if (idle > 2.5 && cur.pour > 0.5) {
      var a = tNow * 0.21, b2 = tNow * 0.17 + 1.3, gx = 0.5 + 0.3 * Math.sin(a), gy = 0.5 + 0.34 * Math.sin(b2);
      var gvx = 0.3 * 0.21 * Math.cos(a) * sw, gvy = 0.34 * 0.17 * Math.cos(b2) * sh;
      setSeg(2, gx, gy, gx, gy, gvx * 2.2, gvy * 2.2, 0.1, 0.3);
    }
  }
  function patScale() { return cssH / 260; }     // how many folds fit down the screen
  function step(dt, tNow) {
    var s = sim, tx = 1 / s.w, ty = 1 / s.h, asp = cssW / cssH, u, i;
    var tauV = lerp(3.2, SETTLE / 3.2, cur.thick), tauD = lerp(6.0, SETTLE / 1.8, cur.thick), tauDye = lerp(2.2, SETTLE / 3, cur.thick);
    stirrers(dt, tNow);
    gl.useProgram(P.vel.p); u = P.vel.u; bind(0, s.vel.a.t); bind(1, s.fld.a.t);
    gl.uniform1i(u.uVel, 0); gl.uniform1i(u.uField, 1); gl.uniform2f(u.uTexel, tx, ty); gl.uniform2f(u.uGrav, grav[0], grav[1]); gl.uniform2f(u.uFlow, flow[0], flow[1]);
    gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uDamp, Math.exp(-dt / tauV)); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uAspect, asp);
    gl.uniform1f(u.uBuoy, 20 * cur.pour * lerp(1.5, 1, cur.thick)); gl.uniform1f(u.uScale, patScale());
    gl.uniform4fv(u.uSeg, SEG); gl.uniform4fv(u.uSegV, SEGV);
    run(s.vel.b); s.vel.swap();
    gl.useProgram(P.div.p); u = P.div.u; bind(0, s.vel.a.t); gl.uniform1i(u.uVel, 0); gl.uniform2f(u.uTexel, tx, ty); run(s.div);
    gl.useProgram(P.jac.p); u = P.jac.u; bind(1, s.div.t); gl.uniform1i(u.uDiv, 1); gl.uniform1i(u.uP, 0); gl.uniform2f(u.uTexel, tx, ty);
    for (i = 0; i < JACOBI; i++) { bind(0, s.prs.a.t); run(s.prs.b); s.prs.swap(); }
    gl.useProgram(P.grad.p); u = P.grad.u; bind(0, s.prs.a.t); bind(1, s.vel.a.t); gl.uniform1i(u.uP, 0); gl.uniform1i(u.uVel, 1); gl.uniform2f(u.uTexel, tx, ty);
    run(s.vel.b); s.vel.swap();
    gl.useProgram(P.field.p); u = P.field.u; bind(0, s.vel.a.t); bind(1, s.fld.a.t);
    gl.uniform1i(u.uVel, 0); gl.uniform1i(u.uField, 1); gl.uniform2f(u.uTexel, tx, ty); gl.uniform1f(u.uDt, dt);
    gl.uniform1f(u.uRelax, Math.exp(-dt / tauD)); gl.uniform1f(u.uDecay, Math.exp(-dt / tauDye)); gl.uniform1f(u.uAspect, asp);
    gl.uniform4fv(u.uSeg, SEG); gl.uniform4fv(u.uSegV, SEGV);
    run(s.fld.b); s.fld.swap();
  }
  function drawLiquid() {
    var u = P.liq.u, scale = patScale(); gl.useProgram(P.liq.p); bind(0, simOK && sim ? sim.fld.a.t : zeroTex);
    gl.uniform1i(u.uField, 0); gl.uniform2f(u.uFlow, flow[0], flow[1]); gl.uniform1f(u.uAspect, cssW / cssH); gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uPulp, cur.pulp); gl.uniform1f(u.uThick, cur.thick); gl.uniform1f(u.uScale, scale);
    run(liqA);
    u = P.light.u; gl.useProgram(P.light.p); bind(0, liqA.t);
    gl.uniform1i(u.uA, 0); gl.uniform2f(u.uTexel, 1 / liq.w, 1 / liq.h); gl.uniform1f(u.uThick, cur.thick); gl.uniform1f(u.uSlope, liq.h / scale);
    gl.uniform1f(u.uBump, floatOK ? 1 : 0);          // an 8-bit height is too coarse to light from, so that fallback stays flat
    run(liq);
  }
  function composite() {
    var u = P.comp.u; gl.useProgram(P.comp.p); bind(0, liq.t);
    gl.uniform1i(u.uLiquid, 0); gl.uniform2f(u.uRes, bw, bh); gl.uniform1f(u.uPx, ss); gl.uniform1i(u.uN, nRect);
    gl.uniform4fv(u.uRect, RECT); gl.uniform4fv(u.uRectP, RP); gl.uniform4fv(u.uRectQ, RQ);
    run(null);
  }

  function frame(tms) {
    raf = 0;
    var t = tms / 1000, dtReal = last ? Math.min(t - last, 0.1) : 0.016; last = t;
    if (lost) return;
    if (reduce) {                      // one still frame, drawn again only when something on the page changed
      last = 0;
      if (dirty) { dirty = false; cur.thick = opt.thick; cur.pulp = opt.pulp; cur.pour = 0; measure(); drawLiquid(); composite(); stage.classList.add('gl-live'); }
      return;
    }
    if (!visible) { last = 0; return; }
    tune(dtReal * 1000);
    var dt = Math.min(dtReal, 1 / 30), k = Math.min(1, dt * 3.5);
    cur.thick += (opt.thick - cur.thick) * k; cur.pour += (opt.pour - cur.pour) * k; cur.pulp += (opt.pulp - cur.pulp) * k;
    var tx = tilt.on ? tilt.x : 0, ty = tilt.on ? tilt.y : -1;
    grav[0] += (tx - grav[0]) * Math.min(1, dt * 3); grav[1] += (ty - grav[1]) * Math.min(1, dt * 3);
    time += dt * lerp(1.7, 1, cur.thick) * (0.08 + 0.92 * cur.pour);      // switched to still, the folds all but stop
    var pourSpeed = 0.034 * cur.pour * lerp(1.9, 1, cur.thick);
    flow[0] += grav[0] * pourSpeed * dt; flow[1] += grav[1] * pourSpeed * dt;
    if (simOK && sim) step(dt, t);
    measure(); drawLiquid(); composite();
    if (++frames === 2) stage.classList.add('gl-live');
    dirty = false;
    raf = requestAnimationFrame(frame);
  }

  /* ---- lifecycle */
  /* a lost context blanks the canvas, so the still CSS picture comes back until it is restored */
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; if (raf) { cancelAnimationFrame(raf); raf = 0; } stage.classList.remove('gl-live'); });
  cv.addEventListener('webglcontextrestored', function () { lost = false; last = 0; frames = 0; if (initGL()) { resize(); dirty = true; kick(); } else { gl = null; goFlat(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting && !document.hidden; if (visible) { last = 0; dirty = true; kick(); } }, { threshold: 0.01 }).observe(scr);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { visible = false; return; }
    var r = scr.getBoundingClientRect(); visible = r.bottom > 0 && r.top < window.innerHeight; last = 0; dirty = true; if (visible) kick();
  });
  var rz = 0; function onResize() { if (rz) return; rz = requestAnimationFrame(function () { rz = 0; if (lost) return; resize(); lensEls.forEach(function (m) { if (m._off[0] || m._off[1]) setOff(m, m._off[0], m._off[1]); }); kick(); }); }
  window.addEventListener('resize', onResize);
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(scr);
  function onMotion() {
    reduce = mq.matches; simOK = floatOK && !reduce; opt.pour = reduce ? 0 : 1; paintSwitches(); sayWhy();
    if (reduce) { tilt.on = false; if (elTilt) elTilt.hidden = true; }
    last = 0; dirty = true; if (!lost) { resize(); kick(); }
  }
  if (mq.addEventListener) mq.addEventListener('change', onMotion); else if (mq.addListener) mq.addListener(onMotion);

  if (!initGL()) { gl = null; goFlat(); return; }
  pickStart(); resize(); kick();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
})();
