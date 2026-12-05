// Shared page behaviour: nav shade on scroll, quiet reveals, and the sound toggle (off until the visitor asks).
(() => {
  const nav = document.getElementById('nav');
  const onScroll = () => nav && nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reveals = document.querySelectorAll('[data-reveal]');
  if (!reduce.matches && 'IntersectionObserver' in window && reveals.length) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    reveals.forEach((el) => io.observe(el));
  }

  // Small screens: the four pages fold into a menu.
  const menuBtn = document.querySelector('.menu-btn');
  if (menuBtn && nav) {
    const setOpen = (o) => { nav.classList.toggle('is-open', o); menuBtn.setAttribute('aria-expanded', String(o)); menuBtn.textContent = o ? 'Close' : 'Menu'; };
    menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); menuBtn.focus(); } });
    nav.querySelectorAll('#nav-links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    matchMedia('(min-width: 760px)').addEventListener('change', (m) => m.matches && setOpen(false));
  }

  // Finishes: a tab list; arrow keys move between tabs, the picked phone crossfades in and the room takes its colour.
  const fin = document.querySelector('.finishes');
  if (fin) {
    const tabs = [...fin.querySelectorAll('[role="tab"]')], panel = fin.querySelector('[role="tabpanel"]');
    const notes = {
      noon: 'Limewash white, the colour of the wall the light falls on, with a pale gold frame.',
      dusk: 'The orange of a mango’s shoulder at five in the afternoon, with a copper frame.',
      umbra: 'The moon itself. Black satin glass, a black glass disc, and the gold ring.',
    };
    const pick = (t, focus) => {
      const f = t.dataset.f;
      tabs.forEach((b) => { const on = b === t; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      fin.dataset.finish = f; panel.setAttribute('aria-labelledby', t.id); panel.textContent = notes[f];
      fin.querySelectorAll('.fin-stage img').forEach((im) => im.classList.toggle('is-on', im.dataset.f === f));
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); pick(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); pick(tabs[tabs.length - 1], true); }
      });
    });
  }

  // Design: the module comes apart in layers (once by itself when it first comes into view, then on the button).
  const ex = document.querySelector('.explode'), xt = ex && ex.querySelector('.x-toggle');
  if (ex && xt) {
    let touched = false;
    const set = (o) => { ex.classList.toggle('is-open', o); xt.setAttribute('aria-pressed', String(o)); };
    xt.addEventListener('click', () => { touched = true; set(!ex.classList.contains('is-open')); });
    if (!reduce.matches && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); setTimeout(() => { if (!touched) set(true); }, 700); } }, { threshold: 0.55 });
      io.observe(ex.querySelector('.x-stage'));
    }
  }

  // Days to the next total eclipse (2 August 2027).
  const days = document.getElementById('days');
  if (days) {
    const now = new Date(), a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), b = Date.UTC(2027, 7, 2);
    const n = Math.round((b - a) / 864e5);
    days.textContent = n > 0 ? n : 0;
    if (n <= 0) days.parentElement.textContent = n === 0 ? 'It is today.' : 'It has been and gone. The next one is 22 July 2028, over Australia.';
  }

  // The lock screen's eclipse card counts down, holds totality, and starts again (still when motion is reduced).
  const card = document.querySelector('.shade .ls-card');
  if (card && !reduce.matches) {
    const v = card.querySelector('.ls-v'), bar = card.querySelector('.ls-bar');
    let s = 41, total = 0, on = false;
    const tick = () => {
      if (!on) return;
      if (total > 0) { total--; if (!total) s = 41; }
      else if (s > 0) s--;
      else total = 6;
      v.innerHTML = total ? 'Totality <b>now</b>' : `Totality in <b>0:${String(s).padStart(2, '0')}</b>`;
      bar.style.setProperty('--fill', total ? '100%' : `${Math.round(100 - s / 41 * 38)}%`);
    };
    new IntersectionObserver((es) => { on = es[0].isIntersecting; }).observe(card);
    setInterval(tick, 1000);
  }

  // Sound: the AudioContext is made inside the click so every browser lets it start; the synth loads after.
  const btn = document.querySelector('[data-sound]');
  if (!btn) return;
  let ctx = null, engine = null, on = false, loading = null;
  btn.addEventListener('click', () => {
    on = !on; btn.setAttribute('aria-pressed', String(on));
    if (on) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC({ latencyHint: 'playback' });
      ctx.resume();
      loading = loading || import('./sound.js').then((m) => {
        engine = m.createSound(ctx, { sun: () => (window.MangoEclipse ? window.MangoEclipse.sun : 1) });
      });
      loading.then(() => on && engine.start());
    } else if (engine) engine.stop();
  });
})();
