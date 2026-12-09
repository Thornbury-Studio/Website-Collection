/* MANGO, Ripen.
   One still, one gesture: press the phone and the next finish soaks out from your finger.
   Four renders from the identical camera are mixed by a soft front, a distance field bent by
   slow noise, kept inside the phone by a mask. No particles and nothing that sparkles: it is a
   wash of colour with one thin pale line on its leading edge. Nothing animates unless a finish
   is changing, so the page draws on demand and costs nothing at rest. Raw WebGL2, no library. */
(function () {
  'use strict';

  var FIN = [
    { id: 'stone', name: 'Stone', line: 'Pale ivory, like the stone inside a mango.', look: 'pale ivory all over' },
    { id: 'unripe', name: 'Unripe', line: 'Deep green, going lime. Picked early.', look: 'deep green at the foot, rising to lime at the top' },
    { id: 'ripe', name: 'Ripe', line: 'Gold, with a blush where the sun was.', look: 'gold, with leaf green at the foot and a blush across the top' },
    { id: 'night', name: 'Night', line: 'Nearly black. Left in the bowl too long.', look: 'nearly black, warming to a dark ember at the top' }
  ];
  var DIR = 'img/ripen/', DUR = 1.6, FLAT = 0.15, STRETCH = 1.22, DWELL = 240;

  /* the group photograph lower down: if it cannot load, it steps aside instead of leaving a hole */
  var four = document.querySelector('.rp-four img');
  if (four) {
    var dropFour = function () { var s = four.closest('figure'); if (s) s.hidden = true; };
    if (four.complete && !four.naturalWidth && four.currentSrc) dropFour(); else four.addEventListener('error', dropFour);
  }

  var stage = document.querySelector('.rp-stage'), view = document.getElementById('rpView');
  if (!stage || !view) return;
  var img = document.getElementById('rpImg'), cv = document.getElementById('rpGL');
  var elLive = document.getElementById('rpLive'), elStops = document.getElementById('rpStops');
  var radios = stage.querySelectorAll('input[name="finish"]');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null, reduce = !!(mq && mq.matches);
  if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { reduce = e.matches; });

  /* cur is the finish at rest; target is where a running change is going */
  var cur = 2, target = 2, shown = 2, active = false, p = 0, dur = DUR, flat = false, rush = false;
  var pending = null, waiting = null, hold = null, holdTimer = 0, press = null;
  var origin = [0.5, 0.5], reachR = 1, bgK = 1.5, seed = [0, 0];
  var gl = null, prog = null, U = {}, tex = [null, null, null, null], texMask = null, texWhite = null, glOK = false, lost = false;
  var pics = [null, null, null, null], ready = [false, false, false, false], maskPic = null;
  var visible = true, raf = 0, last = 0;
  var small = Math.min(window.innerWidth, window.innerHeight) <= 520;
  /* the phone in the picture: centre, long axis and a coarse map of where it is, read from the mask */
  var geo = { cx: 0.5, cy: 0.5, ax: 0, ay: 1, on: null, w: 0, h: 0 };

  /* ----------------------------------------------------------------- mask */
  function readMask(im) {
    var w = 160, h = 200, c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true }); if (!x) return;
    x.drawImage(im, 0, 0, w, h);
    var d; try { d = x.getImageData(0, 0, w, h).data; } catch (e) { return; }
    var on = new Uint8Array(w * h), n = 0, sx = 0, sy = 0, i, j;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (d[(j * w + i) * 4] > 127) { on[j * w + i] = 1; n++; sx += i; sy += j; }
    if (n < 160) return;
    var cx = sx / n, cy = sy / n, xx = 0, yy = 0, xy = 0, dx, dy;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++) if (on[j * w + i]) { dx = (i - cx) / w * 0.8; dy = (j - cy) / h; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
    var th = 0.5 * Math.atan2(2 * xy, xx - yy);
    geo = { cx: (cx + 0.5) / w, cy: (cy + 0.5) / h, ax: Math.cos(th), ay: Math.sin(th), on: on, w: w, h: h };
    /* the press cue sits on the middle of the phone, wherever the render puts it */
    view.style.setProperty('--tx', (geo.cx * 100).toFixed(2) + '%'); view.style.setProperty('--ty', (geo.cy * 100 + 2).toFixed(2) + '%');
  }
  function onPhone(u, v) {
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
    if (!geo.on) return u > 0.2 && u < 0.8 && v > 0.12 && v < 0.9;
    return !!geo.on[Math.floor(v * geo.h) * geo.w + Math.floor(u * geo.w)];
  }
  /* the same metric the shader uses: image space, a little shorter along the phone's length */
  function metric(u, v, ou, ov) {
    var qx = (u - ou) * 0.8, qy = v - ov, al = (qx * geo.ax + qy * geo.ay) / STRETCH, ac = -qx * geo.ay + qy * geo.ax;
    return Math.sqrt(al * al + ac * ac);
  }
  function measure(ou, ov) {
    var far = 0, i, j, d;
    if (geo.on) { for (j = 0; j < geo.h; j++) for (i = 0; i < geo.w; i++) if (geo.on[j * geo.w + i]) { d = metric((i + 0.5) / geo.w, (j + 0.5) / geo.h, ou, ov); if (d > far) far = d; } }
    else far = 0.8;
    reachR = far + 0.15 + 0.11;                                   /* how far the noise can bend the front, then the width of its soft edge */
    var c = 0; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (k) { c = Math.max(c, Math.hypot((k[0] - ou) * 0.8, k[1] - ov)); });
    bgK = 1 + 0.45 * c;
  }

  /* ------------------------------------------------------------------- GL */
  var VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=vec2(a.x*0.5+0.5,0.5-a.y*0.5);gl_Position=vec4(a,0.0,1.0);}';
  var FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 v; out vec4 o;',
    'uniform sampler2D uA,uB,uM;',
    'uniform vec2 uO,uAxis,uSeed; uniform float uR,uP,uBgK,uFlat,uOn;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}',
    'float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<3;i++){s+=a*vn(p);p=p*2.03+17.1;a*=0.5;}return s;}',
    'void main(){',
    '  vec3 A=texture(uA,v).rgb;',
    '  if(uOn<0.5){o=vec4(A,1.0);return;}',
    '  vec3 B=texture(uB,v).rgb;',
    '  if(uFlat>0.5){o=vec4(mix(A,B,uP),1.0);return;}',
    '  vec2 q=(v-uO)*vec2(0.8,1.0);',
    '  float al=dot(q,uAxis)/' + STRETCH.toFixed(2) + ', ac=dot(q,vec2(-uAxis.y,uAxis.x));',
    '  float d=length(vec2(al,ac)), dIso=length(q);',
    /* slow, broad noise only: the colour gets to some patches early and some late, with no fine grain to glitter */
    '  vec2 np=v*vec2(0.8,1.0)+uSeed;',
    '  float dd=d+(fbm(np*2.6)-0.44)*0.20+(fbm(np*7.5+3.7)-0.44)*0.055;',
    '  float mk=texture(uM,v).r;',
    /* a pale stain runs well ahead, the body of the colour comes through a wide soft edge, and the rest
       soaks in behind it; the last of it settles everywhere at once, so the change always ends whole */
    '  float lead=smoothstep(uR+0.20,uR,dd);',
    '  float body=smoothstep(uR+0.035,uR-0.075,dd);',
    '  float soak=smoothstep(uR-0.04,uR-0.42,dd);',
    '  float m=0.16*lead*lead+0.49*body+0.35*soak;',
    '  m=mix(m,1.0,smoothstep(0.70,1.0,uP));',
    '  float bg=smoothstep(0.0,1.0,uP*uBgK-0.45*dIso);',
    '  vec3 col=mix(A,B,mix(bg,m,mk));',
    '  float live=smoothstep(0.0,0.06,uP)*(1.0-smoothstep(0.78,0.96,uP));',
    /* the sugar line: one thin pale line on the leading edge, even and unbroken */
    '  col+=vec3(1.0,0.95,0.82)*0.14*exp(-pow((dd-uR)/0.0045,2.0))*mk*live;',
    /* a little warmth just behind it */
    '  col+=vec3(1.0,0.88,0.62)*0.035*smoothstep(uR+0.02,uR-0.02,dd)*smoothstep(uR-0.16,uR-0.02,dd)*mk*live;',
    /* and a soft answer under the finger as it lands */
    '  col+=vec3(1.0,0.93,0.80)*0.07*exp(-dIso*dIso/0.004)*(1.0-smoothstep(0.0,0.30,uP))*mk;',
    '  o=vec4(col,1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('ripen shader', gl.getShaderInfoLog(s)); gl.deleteShader(s); return null; }
    return s;
  }
  function initGL() {
    if (!gl) { try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' }); } catch (e) { gl = null; } }
    if (!gl || gl.isContextLost()) return false;
    var vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return false;
    prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    ['uA', 'uB', 'uM', 'uO', 'uAxis', 'uSeed', 'uR', 'uP', 'uBgK', 'uFlat', 'uOn'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    texWhite = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texWhite);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return true;
  }
  function makeTex(src) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function upload() {
    for (var i = 0; i < 4; i++) if (pics[i] && !tex[i]) tex[i] = makeTex(pics[i]);
    if (maskPic && !texMask) texMask = makeTex(maskPic);
  }
  function draw() {
    if (!glOK || lost || !tex[cur]) return;
    var b = active && tex[target] ? target : cur;
    gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[cur]); gl.uniform1i(U.uA, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[b]); gl.uniform1i(U.uB, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texMask || texWhite); gl.uniform1i(U.uM, 2);
    var e = 1 - Math.pow(1 - p, 1.3);                               /* off quickly, arriving gently */
    gl.uniform2f(U.uO, origin[0], origin[1]); gl.uniform2f(U.uAxis, geo.ax, geo.ay);
    gl.uniform1f(U.uR, e * reachR - 0.02); gl.uniform1f(U.uP, flat ? p : e); gl.uniform1f(U.uBgK, bgK);
    gl.uniform1f(U.uFlat, flat ? 1 : 0); gl.uniform1f(U.uOn, active ? 1 : 0);
    gl.uniform2f(U.uSeed, seed[0], seed[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function size() {
    var r = view.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(2, Math.min(small ? 1024 : 1600, Math.round(r.width * dpr))), h = Math.round(w * 1.25);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    draw();
  }

  /* ------------------------------------------------------------- the loop */
  function tick(tms) {
    raf = 0;
    var dt = Math.min(Math.max((tms - last) / 1000, 0), 0.05); last = tms;
    if (active) { p += dt / dur * (rush ? 5 : 1); if (p >= 1) settle(); }
    draw();
    if (active && visible && !raf) raf = requestAnimationFrame(tick);   /* settle() may already have started the next one */
  }
  function kick() { if (!raf && visible && active) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  /* ---------------------------------------------------------------- state */
  function altFor(i) { return 'The back of Mango lying on pale paper in the ' + FIN[i].name + ' finish: ' + FIN[i].look + '. One lens top left, the mark bottom right.'; }
  function say(i) { return FIN[i].name + '. ' + FIN[i].line; }
  function show(i) {
    if (shown === i) return; shown = i;
    if (radios[i]) radios[i].checked = true;
    if (elLive) elLive.textContent = say(i);
  }
  function syncImg(fade) {
    var src = DIR + FIN[cur].id + '.webp';
    if (img.getAttribute('src') === src) return;
    img.alt = altFor(cur);
    if (!fade) { img.src = src; return; }
    /* the plain path, without WebGL: one short cross-fade and nothing else */
    var pre = new Image(); pre.onload = pre.onerror = function () {
      view.classList.add('is-fading'); img.style.opacity = '0';
      setTimeout(function () { img.src = src; img.style.opacity = '1'; setTimeout(function () { view.classList.remove('is-fading'); }, 180); }, 150);
    }; pre.src = src;
  }
  function begin(to, o) {
    if (to === cur) return;
    show(to);
    if (!glOK) { cur = target = to; syncImg(true); return; }
    if (!ready[to]) { waiting = { to: to, o: o }; return; }
    waiting = null; target = to; origin = o; flat = reduce; dur = flat ? FLAT : DUR; rush = false; p = 0; active = true;
    seed = [Math.random() * 40, Math.random() * 40];                 /* its own noise each time, so one spot never draws the same edge twice */
    measure(o[0], o[1]); kick(); if (!raf) draw();
  }
  function request(to, o, hurry) {
    if (active) { show(to); if (to === target) { pending = null; return; } pending = { to: to, o: o }; if (hurry) rush = true; return; }
    begin(to, o);
  }
  function settle() {
    cur = target; active = false; p = 0; rush = false; syncImg(false);
    if (pending) { var q = pending; pending = null; if (q.to !== cur) { begin(q.to, q.o); return; } }
    if (hold) { clearTimeout(holdTimer); holdTimer = setTimeout(function () { if (hold && !active) begin((cur + 1) % 4, hold); }, DWELL); }
  }
  function next(o) { request(((active ? target : cur) + 1) % 4, o, false); }

  /* ---------------------------------------------------------------- input */
  function uvOf(e) { var r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  function fire() {
    if (!press || press.fired) return;
    press.fired = true; hold = press.uv; stage.classList.add('is-touched'); next(press.uv);
  }
  function release() { if (press) clearTimeout(press.timer); press = null; hold = null; clearTimeout(holdTimer); }
  view.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var uv = uvOf(e); if (!onPhone(uv[0], uv[1])) return;
    release();
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, uv: uv, fired: false, touch: e.pointerType !== 'mouse', timer: 0 };
    if (!press.touch) { fire(); try { view.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ } }
    else press.timer = setTimeout(fire, 140);                       /* a finger that starts to scroll never gets here */
  });
  view.addEventListener('pointermove', function (e) {
    var uv = uvOf(e), inside = onPhone(uv[0], uv[1]);
    if (e.pointerType === 'mouse') view.style.cursor = inside ? 'pointer' : '';
    if (!press || e.pointerId !== press.id) return;
    if (!press.fired && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { release(); return; }
    if (press.fired && inside) { press.uv = uv; hold = uv; }
  });
  view.addEventListener('pointerup', function (e) {
    if (!press || e.pointerId !== press.id) return;
    if (!press.fired && Math.hypot(e.clientX - press.x, e.clientY - press.y) <= 10) fire();
    release();
  });
  view.addEventListener('pointercancel', function (e) { if (press && e.pointerId === press.id) release(); });
  view.addEventListener('contextmenu', function (e) { if (press || e.pointerType === 'touch') e.preventDefault(); });
  view.addEventListener('dragstart', function (e) { e.preventDefault(); });
  Array.prototype.forEach.call(radios, function (r, i) {
    r.addEventListener('change', function () { if (r.checked) { stage.classList.add('is-touched'); request(i, [geo.cx, geo.cy], true); } });
  });

  /* -------------------------------------------------------------- loading */
  function got(i, pic) {
    pics[i] = pic; ready[i] = true;
    if (glOK && !lost) { tex[i] = makeTex(pic); if (i === cur && !active) draw(); }
    if (waiting && waiting.to === i && !active) { var q = waiting; waiting = null; shown = -1; begin(q.to, q.o); }
  }
  function load(src, done) {
    var im = new Image(); im.decoding = 'async';
    im.onload = function () {
      var w = im.naturalWidth, lim = small ? 1024 : 1600;
      if (window.createImageBitmap) {
        var opt = w > lim ? { resizeWidth: lim, resizeHeight: Math.round(lim * im.naturalHeight / w), resizeQuality: 'high' } : undefined;
        var pr; try { pr = opt ? createImageBitmap(im, opt) : createImageBitmap(im); } catch (e) { pr = null; }
        if (pr && pr.then) { pr.then(function (bm) { done(bm, im); }, function () { done(im, im); }); return; }
      }
      done(im, im);
    };
    im.onerror = function () { done(null, null); };
    im.src = src;
  }
  function start() {
    /* the picture you are looking at and the mask first; the finish a press leads to next; then the other two */
    load(DIR + 'mask.png', function (pic, im) {
      if (im) readMask(im);
      maskPic = pic;
      load(DIR + FIN[2].id + '.webp', function (pic2) {
        if (!pic2) return;                                           /* no picture, no stage: the img and its alt text stand */
        pics[2] = pic2; ready[2] = true;
        glOK = initGL();
        if (glOK) { upload(); size(); view.classList.add('is-gl'); }
        var rest = [3, 0, 1];
        (function more() { var i = rest.shift(); if (i === undefined) return; load(DIR + FIN[i].id + '.webp', function (p3) { if (p3) got(i, p3); more(); }); })();
      });
    });
  }

  /* ------------------------------------------------------------ lifecycle */
  cv.addEventListener('webglcontextlost', function (e) {
    e.preventDefault(); lost = true; glOK = false; view.classList.remove('is-gl');
    if (active) { cur = target; active = false; p = 0; } pending = null; waiting = null;
    tex = [null, null, null, null]; texMask = null; syncImg(false);
  });
  cv.addEventListener('webglcontextrestored', function () {
    lost = false; glOK = initGL();
    if (glOK) { upload(); size(); view.classList.add('is-gl'); }
  });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (glOK) size(); }).observe(view);
  else window.addEventListener('resize', function () { if (glOK) size(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting && !document.hidden; if (visible) kick(); }, { threshold: 0.02 }).observe(view);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { visible = false; release(); }
    else { var r = view.getBoundingClientRect(); visible = r.bottom > 0 && r.top < window.innerHeight; kick(); }
  });

  window.__ripen = {
    go: function (i, u, v) { request(i, [u === undefined ? geo.cx : u, v === undefined ? geo.cy : v], false); },
    next: function (u, v) { next([u === undefined ? geo.cx : u, v === undefined ? geo.cy : v]); },
    /* hold one frame of a change still, for captures: pose(finish, u, v, progress), then pose() to let go */
    pose: function (i, u, v, k) {
      if (i === undefined) { active = false; p = 0; target = cur; show(cur); draw(); return; }
      if (!ready[i] || raf) return; show(i); target = i; origin = [u, v]; seed = [7.3, 2.1]; flat = false; active = true; p = k; measure(u, v); draw();
    },
    state: function () { return { cur: FIN[cur].id, target: FIN[target].id, active: active, p: +p.toFixed(3), gl: glOK, lost: lost, ready: ready.slice(), size: [cv.width, cv.height], geo: [geo.cx, geo.cy, geo.ax, geo.ay], reach: reachR }; }
  };

  start();
})();
