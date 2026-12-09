/* Salon5 concept: shared behaviour for every page.
   Menu, header state, the floating Book now button, the salon films, reveals and photo parallax.
   Everything degrades to a plain, fully visible page without JavaScript or with reduced motion. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobile menu: a disclosure button that also closes on Escape or on following a link. */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = open => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
  }

  /* Header gains a rule and a smaller logo once the page has scrolled. */
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* The floating Book now button steps aside while another booking button is already on screen. */
  const floatBook = document.querySelector('.float-book');
  if (floatBook && 'IntersectionObserver' in window) {
    const inView = new Set();
    const watch = new IntersectionObserver(entries => {
      entries.forEach(entry => (entry.isIntersecting ? inView.add(entry.target) : inView.delete(entry.target)));
      floatBook.classList.toggle('is-hidden', inView.size > 0);
    });
    document.querySelectorAll('main .btn[href*="fresha.com"], .site-footer').forEach(el => watch.observe(el));
  }

  /* Films play only while visible and only when motion is welcome; the hero film has a pause button. */
  const conn = navigator.connection;
  const lightData = !!conn && (conn.saveData === true || /(^|-)2g$|^3g$/.test(conn.effectiveType || ''));
  document.querySelectorAll('.js-film').forEach(video => {
    const button = video.parentElement.querySelector('.film-toggle');
    let pausedByUser = false;
    const label = playing => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(!playing));
      button.querySelector('span').textContent = playing ? 'Pause film' : 'Play film';
      button.querySelector('path').setAttribute('d', playing ? 'M3 2h3v10H3zM8 2h3v10H8z' : 'M3 1.5v11l9.5-5.5z');
    };
    if (button) {
      button.hidden = false;
      button.addEventListener('click', () => {
        if (video.paused) { pausedByUser = false; video.play(); } else { pausedByUser = true; video.pause(); }
      });
      video.addEventListener('play', () => label(true));
      video.addEventListener('pause', () => label(false));
      label(false);
    }
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    /* On Data Saver or a slow connection the poster stays and the visitor chooses to play. */
    if (lightData) pausedByUser = true;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !pausedByUser) video.play().catch(() => {});
      else if (!entry.isIntersecting) video.pause();
    }, { threshold: 0.25 }).observe(video);
  });

  /* Gentle reveal on entry. Content is visible by default; anything not revealed after load is shown. */
  const reveals = document.querySelectorAll('[data-reveal]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
    window.addEventListener('load', () => setTimeout(() => {
      reveals.forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
      });
    }, 1200));
  } else {
    reveals.forEach(el => el.classList.add('is-in'));
  }

  /* Layered parallax: photos marked data-parallax drift at their own speed (value = % of own height). */
  const startParallax = () => {
    if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('[data-parallax]').forEach(el => {
      const shift = parseFloat(el.dataset.parallax) || 0;
      gsap.fromTo(el, { yPercent: -shift / 2 }, {
        yPercent: shift / 2,
        ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });
    });
  };
  if (document.readyState === 'complete') startParallax();
  else window.addEventListener('load', startParallax);
})();
