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
