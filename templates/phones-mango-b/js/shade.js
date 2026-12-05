// Shade OS page: the light behind the lock screen follows the pointer, eased, so the translucent cards
// show it moving through them. Still for reduced motion; touch drags it.
(() => {
  'use strict';
  const hero = document.querySelector('.s-hero'), ls = document.getElementById('ls');
  if (!hero || !ls || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => {
    x += (tx - x) * 0.08; y += (ty - y) * 0.08;
    ls.style.setProperty('--lx', `${x.toFixed(2)}cqw`); ls.style.setProperty('--ly', `${y.toFixed(2)}cqw`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(step) : 0;
  };
  hero.addEventListener('pointermove', (e) => {
    const b = hero.getBoundingClientRect();
    tx = ((e.clientX - b.left) / b.width - 0.5) * 60; ty = ((e.clientY - b.top) / b.height - 0.5) * 80;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
})();
