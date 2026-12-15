/* Courrières, 1906. One fixed pane of frosted glass behind the whole story.
   Scrolling moves through it: the chapter in the middle of the screen says how
   dark it is, how dirty, and whether a hand is behind it. The photographs sit in
   front and come clear as they arrive. Native scrolling only. */
(function () {
  "use strict";

  var root = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");
  if (still) root.classList.add("reduced");

  var $ = function (s, from) { return Array.prototype.slice.call((from || document).querySelectorAll(s)); };
  var canvas = document.getElementById("behind"), dot = document.getElementById("dot");
  var chapters = $(".ch"), photos = $(".photo"), sides = $(".side");
  var bleeds = $(".bleed"), rail = $(".rail a"), pin = document.querySelector(".pin");
  var out = document.querySelector(".out"), depth = document.getElementById("depth");
  var countCh = document.querySelector(".count"), tally = document.querySelector(".tally");

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }

  /* ---------- credits ---------- */
  var list = document.getElementById("credits");
  (window.CREDITS || []).forEach(function (c) {
    var li = document.createElement("li"), a = document.createElement("a");
    a.href = c[1]; a.textContent = c[0]; a.rel = "noopener"; a.target = "_blank";
    li.appendChild(a); list.appendChild(li);
  });

  /* ---------- what the glass is like in each chapter ---------- */
  var BASE = { here: 0, night: 0, soot: 0.1, lamp: 1, lift: 0, clear: 0 };
  function state(o) { var s = {}, k; for (k in BASE) s[k] = k in o ? o[k] : BASE[k]; return s; }
  var LOOK = {
    cover:   state({ here: 1, soot: 0.06 }),
    eve:     state({ night: 1, soot: 0.45, lamp: 0.5 }),
    morning: state({ soot: 0.05 }),
    map:     state({ soot: 0.3 }),
    pit:     state({ soot: 0.24 }),
    pit2:    state({ soot: 0.3 }),
    gate:    state({ soot: 0.14 }),
    germans: state({ soot: 0.16 }),
    funeral: state({ soot: 0.04 }),
    below:   state({ night: 1, soot: 0.4, lamp: 0.72 }),
    j3:      state({ night: 1, here: 1, soot: 0.34, lamp: 1.05 }),
    j8:      state({ night: 1, here: 0.66, soot: 0.62, lamp: 0.74, lift: -0.34 }),
    j14:     state({ night: 1, here: 0.46, soot: 0.74, lamp: 0.6, lift: -0.56 }),
    out:     state({ soot: 0, clear: 1 }),
    count:   state({ soot: 0, clear: 0.6 }),
    berthou: state({ soot: 0.05 }),
    after:   state({ soot: 0.1 }),
    roll:    state({ soot: 0, clear: 1 }),
    last:    state({ soot: 0, clear: 1 })
  };

  /* ---------- the glass ---------- */
  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}";
  var FRAG = [
    "#version 300 es",
    "precision highp float;",
    "uniform vec2 uRes, uFade; uniform vec4 uBox, uCalm, uLamp; uniform float uDpr, uHere, uSoot, uClear, uNight, uGlide, uDim;",
    "uniform sampler2D uHand;",
    "uniform float uTime, uVoice;",
    "out vec4 o;",
    "float h(vec2 p){uvec2 q=uvec2(ivec2(floor(p))+8192); uint n=(q.x*1597334677u)^(q.y*3812015801u); n=(n^(n>>16))*2246822519u; return float(n>>8)/16777216.0;}",
    "float soft(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);",
    "  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y);}",
    "float cloudy(vec2 p){float v=0.0, a=0.5; for(int k=0;k<4;k++){v+=a*soft(p); p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(11.3,7.9); a*=0.5;} return v/0.9375;}",
    "vec3 seen(vec2 uv){ if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0) return vec3(1.0);",
    "  return min(textureLod(uHand,uv,0.0).rgb/0.985, 1.0); }",
    "void main(){",
    "  vec2 px=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);",
    "  vec2 css=px/uDpr;",
    "  vec2 q=px/uRes-vec2(0.52,0.44);",
    "  float edge=smoothstep(0.08,0.80,length(q*vec2(1.15,1.0)));",
    "  vec3 col=mix(vec3(0.918,0.922,0.922), vec3(0.862,0.866,0.868), edge);",
    "  col=mix(col, vec3(0.972,0.968,0.958), uClear*0.9);",
    /* a hand going away sinks back into the frost: softer as well as fainter */
    "  if(uHere>0.002){",
    "    vec2 uv=(px-uBox.xy)/uBox.zw;",
    "    uv+=(vec2(soft(vec2(uTime*0.55,3.0)), soft(vec2(uTime*0.45,11.0)))-0.5)*vec2(0.022,0.013);",
    "    float spread=max((1.0-uHere)*0.075+0.009+0.004*sin(uTime*1.2)-0.022*uVoice, 0.0);",   // it presses closer as the voice speaks
    "    vec3 through=seen(uv);",
    "    if(spread>0.001){",
    "      vec3 sum=through; float turn=h(css)*6.2832;",
    "      for(int k=1;k<24;k++){float r=sqrt(float(k)/24.0)*spread, a=float(k)*2.39996+turn;",
    "        sum+=seen(uv+vec2(cos(a), sin(a)*uBox.z/uBox.w)*r);}",
    "      through=sum/24.0;",
    "    }",
    /* on a phone the arm is lost in the frost before it reaches the words */
    "    through=mix(through, vec3(1.0), smoothstep(uFade.x, uFade.x+uFade.y, css.y));",
    "    col*=mix(vec3(1.0),through,smoothstep(0.0,0.6,uHere));",
    "  }",
    /* coal dust on the pane: heavy at the edges and foot, thin where the words are */
    "  if(uSoot>0.002){",
    "    float cloud=cloudy(css*0.007+vec2(3.0+uTime*0.028, uTime*0.013));",
    "    float speck=smoothstep(0.90-0.05*uSoot, 0.95, soft(mat2(0.8,0.6,-0.6,0.8)*css*0.42))*soft(css*0.017+vec2(5.0))*1.6;",
    "    float calm=1.0-smoothstep(0.55,1.35,length((css-uCalm.xy)/uCalm.zw));",
    "    float low=smoothstep(0.55,1.0,px.y/uRes.y);",
    "    float amt=uSoot*(0.08+0.30*edge*edge+0.14*low+0.34*smoothstep(0.42,0.74,cloud)*(0.35+0.65*edge));",
    "    amt=mix(amt, min(amt,0.13), calm);",
    "    col=mix(col, vec3(0.31,0.29,0.27), clamp(amt,0.0,0.62));",
    "    col=mix(col, vec3(0.13,0.12,0.11), speck*uSoot*0.45*(1.0-0.8*calm));",
    "  }",
    /* below ground: everything goes out except one lamp, behind the hand */
    "  if(uNight>0.002){",
    "    vec2 d=(css-uLamp.xy)/uLamp.zw;",
    "    float flick=1.0+0.18*(soft(vec2(uTime*5.5,0.5))-0.5)+0.05*sin(uTime*1.3)+0.40*uVoice;",
    "    float pool=exp(-dot(d,d)*1.6/(1.0+0.2*uVoice))*(0.86+0.28*cloudy(css*0.006+vec2(21.0,uTime*0.16)))*flick;",
    "    vec3 lit=col*vec3(0.96,0.86,0.70)*pool*uDim + vec3(0.052,0.046,0.042)*(1.0-0.5*edge)*(0.3+0.7*uDim);",
    "    col=mix(col, lit, uNight);",
    "  }",
    "  float band=css.x*0.74+css.y*0.67-uGlide;",
    "  float shine=exp(-pow((mod(band,1500.0)-750.0)/130.0,2.0))+0.55*exp(-pow((mod(band+330.0,1500.0)-750.0)/28.0,2.0));",
    "  col+=shine*0.055*(1.0-0.75*uNight)*(1.0-0.6*uHere);",
    "  col+=(soft(css*0.55)-0.5)*0.030+(h(floor(css))-0.5)*0.024;",
    "  o=vec4(col,1.0);",
    "}"
  ].join("\n");

  var CUT = { w: 780, h: 1170, cx: 450, cy: 450 };   // the sheet, and the middle of the hand on it
  function clip(data, rest) {
    var v = document.createElement("video");
    var bytes = Uint8Array.from(atob(data), function (c) { return c.charCodeAt(0); });
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.src = URL.createObjectURL(new Blob([bytes], { type: "video/mp4" }));
    v.rest = rest;
    v.load();
    return v;
  }
  var strong = clip(window.TOUCH, 0.02), weak = clip(window.WEAK, 2.5), now = null;

  var gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  var U = {}, ready = false, handTex = null;

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function texture(unit) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function setup() {
    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    ["uRes", "uFade", "uBox", "uCalm", "uLamp", "uDpr", "uHere", "uSoot", "uClear", "uNight", "uGlide", "uDim", "uHand", "uTime", "uVoice"]
      .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uHand, 0);
    handTex = texture(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
    var loaded = [strong, weak].map(function (v) {
      return v.readyState >= 2 ? Promise.resolve() : new Promise(function (ok, no) {
        v.addEventListener("loadeddata", ok, { once: true });
        v.addEventListener("error", no, { once: true });
      });
    });
    [strong, weak].forEach(function (v) { v.addEventListener("seeked", function () { dirty = true; }); });
    return Promise.all(loaded).then(function () { now = null; ready = true; dirty = true; });
  }

  /* ---------- sizes, and where each chapter sits ---------- */
  var W = 0, H = 0, DPR = 1, narrow = false, stops = [], tops = {}, runs = [];

  function top(el) { return el.getBoundingClientRect().top + window.scrollY; }

  function measure() {
    runs = sides.map(function (s) {
      var track = s.querySelector(".track");
      if (still) { s.style.height = ""; return 0; }
      var run = Math.max(0, track.scrollWidth - W);
      s.style.height = H + run + "px";
      return run;
    });
    stops = [];
    chapters.forEach(function (s) {
      var id = s.getAttribute("data-ch"), t = top(s), tall = s.offsetHeight, half = Math.min(H, tall) / 2;
      var a = t + half, b = t + tall - half;
      tops[id] = t;
      // the weak hand takes over while neither is there
      if (id === "j8") stops.push([t, state({ night: 1, soot: 0.5, lamp: 0.85 })]);
      stops.push([a, LOOK[id]]);
      if (b > a + 1) stops.push([b, LOOK[id]]);
    });
  }

  function lookAt(y) {
    var i = 1, k, s = {};
    if (y <= stops[0][0]) return stops[0][1];
    while (i < stops.length && y > stops[i][0]) i++;
    if (i === stops.length) return stops[i - 1][1];
    var a = stops[i - 1], b = stops[i], f = smooth(0.18, 0.82, (y - a[0]) / (b[0] - a[0]));
    for (k in BASE) s[k] = a[1][k] + (b[1][k] - a[1][k]) * f;
    return s;
  }

  function resize() {
    var w = root.clientWidth, h = window.innerHeight;
    // phones change height as the address bar moves; keep the layout still
    if (w !== W || Math.abs(h - H) > 120 || !H) { H = h; root.style.setProperty("--screen", h + "px"); }
    W = w; narrow = W <= 820;
    DPR = Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.75);
    [canvas].forEach(function (c) {
      c.style.width = W + "px";
      c.style.height = H + "px";
      c.width = Math.round(W * DPR);
      c.height = Math.round(H * DPR);
    });
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    measure();
    counted = -1;
    seenY = -1;
  }

  /* ---------- 1,099 marks: lights in three shafts that settle into rows and go out ---------- */
  var counted = -1;
  function count(f) {
    f = Math.round(f * 500) / 500;
    if (f === counted) return;
    counted = f;
    var px = narrow ? 8 : 17;
    var wide = Math.min(1300, W - (narrow ? 56 : 250));
    var cols = Math.floor(wide / px), rows = Math.ceil(1099 / cols);
    var py = Math.min(narrow ? 16 : 34, H * (narrow ? 0.55 : 0.6) / rows);
    var c = tally.getContext("2d"), tw = cols * px, th = rows * py;
    tally.width = Math.round(tw * DPR);
    tally.height = Math.round(th * DPR);
    tally.style.width = tw + "px";
    tally.style.height = th + "px";
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (var i = 0; i < 1099; i++) {
      var j = Math.sin(i * 12.9898) * 43758.5453; j -= Math.floor(j);
      var k = Math.sin(i * 78.233) * 24634.6345; k -= Math.floor(k);
      var gx = (i % cols) * px + 3 + j * 2, gy = Math.floor(i / cols) * py + 1 + (j - 0.5) * 2;
      // the top rows settle first
      var p = smooth(0, 1, (f - (i / 1099) * 0.45 - k * 0.1) / 0.45);
      var sx = tw * [0.3, 0.5, 0.7][i % 3] + (k - 0.5) * (narrow ? 14 : 30), sy = j * (th - 4);
      var x = sx + (gx - sx) * p, y = sy + (gy - sy) * p;
      if (p < 1) {
        c.globalAlpha = 1 - p;
        c.fillStyle = "#c9741c";
        c.beginPath(); c.arc(x, y + 3, narrow ? 1.5 : 2.4, 0, 6.29); c.fill();
      }
      c.globalAlpha = p;
      c.fillStyle = "#15120f";
      var tall = py * 0.72, arm = narrow ? 5 : 10, thick = narrow ? 1.2 : 2.2;
      c.fillRect(x + (arm - thick) / 2, y, thick, tall);
      c.fillRect(x, y + tall * 0.24, arm, thick);
    }
    c.globalAlpha = 1;
  }

  /* ---------- everything that follows the scroll ---------- */
  var look = BASE, seenY = -1, dirty = true;

  function read(time) {
    var y = window.scrollY;
    if (y === seenY) return false;
    seenY = y;
    var mid = y + H / 2;
    look = lookAt(mid);
    // the header turns pale over the dark, whether that is the pit or a full-width photograph
    var covered = bleeds.some(function (s) { var r = s.getBoundingClientRect(); return r.top <= 30 && r.bottom > 60; });
    root.classList.toggle("night", look.night > 0.5 || covered);

    // sideways stretches
    var sideways = false;
    sides.forEach(function (s, i) {
      if (still) return;
      var r = s.getBoundingClientRect(), gone = Math.max(0, Math.min(runs[i], -r.top));
      if (r.top <= 2 && r.bottom >= H - 2) sideways = true;
      s.querySelector(".track").style.transform = "translate3d(" + -gone + "px,0,0)";
    });
    root.classList.toggle("sideways", sideways);

    // photographs come clear from behind the frost
    photos.forEach(function (p) {
      var v = 1;
      if (!still) {
        var r = p.getBoundingClientRect();
        if (p.closest(".side") && !narrow) v = Math.min(1 - smooth(0.86, 1.22, (r.left + r.width / 2) / W), 1 - smooth(0.55, 0.95, (r.top + r.height / 2) / H));
        else if (p.closest(".side")) v = Math.min(1 - smooth(0.95, 1.35, (r.left + r.width / 2) / W), 1 - smooth(0.55, 0.95, (r.top + r.height / 2) / H));
        else v = 1 - smooth(0.68, 1.04, (r.top + Math.min(r.height, H * 0.6) / 2) / H);
      }
      p.style.setProperty("--p", v.toFixed(3));
    });

    depth.textContent = still ? 340 : Math.round(340 * smooth(-0.55, 0.05, (mid - tops.below - H / 2) / H));

    var cr = countCh.getBoundingClientRect();
    count(still ? 1 : smooth(0.8, -0.02, cr.top / H));

    // the side rail
    var on = 0;
    rail.forEach(function (a, i) {
      var el = document.querySelector(a.getAttribute("href"));
      if (top(el) <= mid) on = i;
    });
    rail.forEach(function (a, i) { a.classList.toggle("on", i === on); });
    var max = root.scrollHeight - H;
    pin.style.top = clamp(y / max) * 100 + "%";
    return true;
  }

  /* ---------- the hand ---------- */
  function hand() {
    var scale = narrow ? Math.min(H / 1080 * 0.72, W / 1080 * 1.5) : Math.min(H / 1080, W / 1440);
    var mx = W * (narrow ? 0.66 : 0.68), my = H * (narrow ? 0.35 : 0.54);
    var x = mx - CUT.cx * scale, y = my - CUT.cy * scale;
    // the blackout after 06:34 borrows the glass: dark, one lamp, one hand, centred
    var P = window.PRESS, L = look, dim = 1;
    if (P && P.on) {
      var want0 = { night: 1, here: P.hand, soot: 0.3, lamp: 0.86, lift: 0, clear: 0 };
      L = {};
      for (var key in BASE) L[key] = look[key] + (want0[key] - look[key]) * P.w;
      dim = 1 - P.w * (1 - P.lamp);
      mx += (W * 0.5 - mx) * P.w; my += (H * 0.55 - my) * P.w;
      x = mx - CUT.cx * scale; y = my - CUT.cy * scale;
    }
    var here = L.here;

    var want = window.scrollY + H / 2 >= tops.j8 && window.scrollY + H / 2 < tops.out ? weak : strong;
    if (want !== now) {
      if (now) now.pause();
      now = want;
      now.currentTime = still ? now.rest : 0;
    }
    if (still || here <= 0.002) { if (!now.paused) now.pause(); }
    else if (now.paused) now.play().catch(function () {});

    var tremor = still ? 0 : Math.sin(now.currentTime * Math.PI * 4 / 7) * 1.2;
    var up = L.lift * H * 0.4;
    var calm = narrow ? [0.45, 0.76, 0.75, 0.2] : [0.24, 0.62, 0.3, 0.32];
    gl.uniform4f(U.uCalm, calm[0] * W, calm[1] * H, calm[2] * W, calm[3] * H);
    gl.uniform4f(U.uLamp, mx, my - up * 0.5, (narrow ? W * 0.7 : H * 0.66) * L.lamp, H * (narrow ? 0.38 : 0.66) * L.lamp);
    gl.uniform2f(U.uFade, narrow && !(P && P.on) ? H * 0.46 : H * 4, H * 0.16);
    gl.uniform1f(U.uDim, dim);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform4f(U.uBox, x * DPR, (y + tremor - up) * DPR, CUT.w * scale * DPR, CUT.h * scale * DPR);
    gl.uniform1f(U.uDpr, DPR);
    gl.uniform1f(U.uHere, here);
    gl.uniform1f(U.uSoot, L.soot);
    gl.uniform1f(U.uClear, L.clear);
    gl.uniform1f(U.uNight, L.night);
    var clock = still ? 0 : (performance.now() / 1000) % 900, air = window.AIR;
    gl.uniform1f(U.uTime, clock);
    gl.uniform1f(U.uVoice, air ? air.voice + air.music * 0.3 : 0);     // the light moves with what is heard
    gl.uniform1f(U.uGlide, window.scrollY * 0.42 + clock * 16);
    if (here > 0.002 && now.readyState >= 2 && !now.seeking) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, handTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, now);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- pointer: a small dot ---------- */
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    root.classList.add("live");
    dot.classList.add("on");
    dot.classList.toggle("link", !!(e.target.closest && e.target.closest("a, summary")));
    dot.style.transform = "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
  }, { passive: true });
  document.addEventListener("mouseleave", function () { dot.classList.remove("on"); });
  // some phones only start a muted clip after a touch
  window.addEventListener("pointerdown", function () {
    if (ready && now && now.paused && !still && look.here > 0.002) now.play().catch(function () {});
  });


  function frame(time) {
    requestAnimationFrame(frame);
    var changed = read(time);
    // the glass is never a still picture: soot and reflections keep moving
    if (ready && (!still || changed || dirty)) { hand(); dirty = false; }
  }

  window.addEventListener("resize", resize);
  window.addEventListener("load", resize);
  if (document.fonts) document.fonts.ready.then(function () { measure(); seenY = -1; });
  $("details").forEach(function (d) { d.addEventListener("toggle", function () { measure(); seenY = -1; }); });
  resize();

  function quiet() { root.classList.add("nogl"); canvas.remove(); requestAnimationFrame(frame); }
  if (!gl) { quiet(); return; }
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ready = false; });
  canvas.addEventListener("webglcontextrestored", function () { setup().then(resize); });
  requestAnimationFrame(frame);
  setup().then(function () { root.dataset.hand = "ready"; });
})();
