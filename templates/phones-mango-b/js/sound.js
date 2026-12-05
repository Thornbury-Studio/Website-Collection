// Mango Umbra ambience, synthesised in the page: no audio files, nothing plays until the visitor turns sound on.
// Noon under a mango tree: wind in the leaves, a cicada chorus, a bulbul now and then. As the moon covers the sun
// the cicadas thin out and stop, a low air settles in, and at totality the night insects start, the way they do in a
// real eclipse. The diamond ring rings once.
//   createSound(ctx, { sun: () => 0..1 })   ctx is created by the click handler so it starts inside the gesture
export function createSound(ctx, { sun = () => 1 } = {}) {
  const now = () => ctx.currentTime;
  const out = ctx.createGain(); out.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
  out.connect(comp).connect(ctx.destination);

  // one shared pinkish noise buffer, read from different offsets
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.55; }
  }
  const noise = () => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 3.5); return s; };
  const gain = (v, dest = out) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filter = (type, f, q, dest) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
  const pan = (x, dest) => { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = x; p.connect(dest); return p; };
  const lfo = (rate, depth, param, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = rate; const g = ctx.createGain(); g.gain.value = depth; o.connect(g).connect(param); o.start(); return o; };

  // wind: low rolling air
  const windG = gain(0.16); const windF = filter('lowpass', 520, 0.4, windG); noise().connect(windF);
  lfo(0.061, 260, windF.frequency); lfo(0.043, 0.05, windG.gain);

  // leaves: bright rustle in gusts
  const leavesG = gain(0.0); const leavesF = filter('bandpass', 3400, 0.55, pan(0.2, leavesG)); noise().connect(filter('highpass', 1600, 0.5, leavesF));
  function gust() {
    const t = now(), a = 0.02 + Math.random() * 0.05 * day, d = 1.2 + Math.random() * 2.6;
    leavesG.gain.cancelScheduledValues(t); leavesG.gain.setTargetAtTime(a, t, d * 0.3); leavesG.gain.setTargetAtTime(0.006, t + d, d * 0.4);
    (timers.gust = setTimeout(gust, (d + 1 + Math.random() * 3) * 1000));
  }

  // cicadas: two voices, band-limited noise pulsed at ~40 Hz, singing in long swells
  const cicadaBus = gain(0.0);
  const cicadas = [[4300, 41, -0.55], [5150, 47, 0.6]].map(([f, rate, x]) => {
    const swell = gain(0, pan(x, cicadaBus));
    const am = ctx.createGain(); am.gain.value = 0.5; am.connect(swell);
    lfo(rate, 0.5, am.gain, 'triangle');
    const bp = filter('bandpass', f, 7, am); noise().connect(bp);
    return swell;
  });
  function song(i) {
    const g = cicadas[i].gain, t = now(), rise = 2 + Math.random() * 2, hold = 3 + Math.random() * 7, fall = 1.5 + Math.random() * 2;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.9, t + rise); g.setValueAtTime(0.9, t + rise + hold); g.linearRampToValueAtTime(0.0, t + rise + hold + fall);
    (timers['song' + i] = setTimeout(() => song(i), (rise + hold + fall + 1 + Math.random() * 5) * 1000));
  }

  // bulbul: three short whistled notes
  function bird() {
    if (day > 0.45 && Math.random() < 0.8) {
      const t = now() + 0.05, p = pan(Math.random() * 1.6 - 0.8, gain(0.05 + Math.random() * 0.04));
      const notes = Math.random() < 0.5 ? [[1850, 2650, 0.09], [2300, 2250, 0.07], [2950, 2350, 0.14]] : [[2400, 3100, 0.07], [2600, 2100, 0.12]];
      let s = t;
      for (const [f0, f1, d] of notes) {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
        o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + d);
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(1, s + 0.012); g.gain.exponentialRampToValueAtTime(0.001, s + d);
        o.connect(g).connect(p); o.start(s); o.stop(s + d + 0.02); s += d + 0.05;
      }
    }
    (timers.bird = setTimeout(bird, (4 + Math.random() * 8) * 1000));
  }

  // the low air of totality: a soft open fifth under everything
  const droneG = gain(0); const droneF = filter('lowpass', 380, 0.3, droneG);
  for (const [f, type, v] of [[73.42, 'sine', 0.55], [110.0, 'sine', 0.4], [146.83, 'triangle', 0.12]]) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = v; o.connect(g).connect(droneF); o.start();
    lfo(0.07 + Math.random() * 0.05, f * 0.0025, o.frequency);
  }

  // night insects: crickets, three pulses per chirp
  const cricketG = gain(0); const cricket = ctx.createOscillator(); cricket.frequency.value = 4650;
  const cricketAm = ctx.createGain(); cricketAm.gain.value = 0; cricket.connect(cricketAm).connect(pan(0.35, cricketG)); cricket.start();
  function chirp() {
    if (night > 0.02) {
      const t = now() + 0.02;
      for (let k = 0; k < 3; k++) { const s = t + k * 0.046; cricketAm.gain.setValueAtTime(0, s); cricketAm.gain.linearRampToValueAtTime(1, s + 0.006); cricketAm.gain.linearRampToValueAtTime(0, s + 0.028); }
    }
    (timers.chirp = setTimeout(chirp, 640 + Math.random() * 160));
  }

  // the diamond ring: a struck bell with a hint of air
  function bell() {
    const t = now() + 0.01, bus = gain(0.0001);
    bus.gain.setValueAtTime(0.0001, t); bus.gain.exponentialRampToValueAtTime(0.22, t + 0.01); bus.gain.exponentialRampToValueAtTime(0.0001, t + 5.5);
    for (const [r, v, d] of [[1, 1, 5], [2.0, 0.45, 3.2], [2.76, 0.32, 2.6], [4.07, 0.2, 1.8], [5.4, 0.12, 1.2]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1046.5 * r;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(bus); o.start(t); o.stop(t + d + 0.05);
    }
    const air = gain(0.0001); const hp = filter('highpass', 6500, 0.4, air); const n = noise(); n.connect(hp);
    air.gain.setValueAtTime(0.0001, t); air.gain.exponentialRampToValueAtTime(0.06, t + 0.03); air.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); n.stop(t + 1);
  }

  // follow the eclipse
  let day = 1, night = 0, running = false, raf = 0;
  const timers = {};
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  function follow() {
    const f = sun(); const t = now();
    day = smooth(0.12, 0.55, f); night = 1 - smooth(0.0, 0.03, f);
    cicadaBus.gain.setTargetAtTime(0.075 * day, t, 0.4);
    droneG.gain.setTargetAtTime(0.11 * Math.pow(1 - f, 2.2), t, 0.5);
    cricketG.gain.setTargetAtTime(0.022 * night, t, 0.6);
    windG.gain.setTargetAtTime(0.13 + 0.05 * (1 - f), t, 0.8);
    raf = requestAnimationFrame(follow);
  }
  const onDiamond = () => running && bell();
  document.addEventListener('umbra:diamond', onDiamond);

  return {
    start() {
      if (running) return; running = true; ctx.resume();
      const t = now(); out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0.9, t + 1.6);
      if (!Object.keys(timers).length) { gust(); song(0); timers.song1 = setTimeout(() => song(1), 2500); bird(); chirp(); }
      follow();
    },
    stop() {
      if (!running) return; running = false; cancelAnimationFrame(raf);
      const t = now(); out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 0.5);
      setTimeout(() => { if (!running) { ctx.suspend(); for (const k in timers) { clearTimeout(timers[k]); delete timers[k]; } } }, 650);
    },
  };
}
