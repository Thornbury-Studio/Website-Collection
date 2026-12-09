// Header menus and the "on this page" bar. Loaded on every page.
document.documentElement.classList.replace('no-js', 'js');

// Mobile menu: one button opens the whole navigation as a sheet.
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
if (toggle && nav) {
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
}

// Desktop drop-downs: click or keyboard opens one at a time; Esc or a click outside closes.
const items = [...document.querySelectorAll('.nav-item')];
const closeAll = (except) => items.forEach((item) => {
  if (item === except) return;
  item.classList.remove('is-open');
  item.querySelector('.nav-top').setAttribute('aria-expanded', 'false');
});
items.forEach((item) => {
  const button = item.querySelector('.nav-top');
  button.addEventListener('click', () => {
    const open = !item.classList.contains('is-open');
    closeAll(item);
    item.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
  });
  item.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && item.classList.contains('is-open')) { closeAll(); button.focus(); }
  });
  item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) closeAll(); });
});
document.addEventListener('click', (e) => { if (!e.target.closest('.nav-item')) closeAll(); });

// Floating WhatsApp button: step aside whenever a price would sit under it,
// so no price is ever hidden (mostly on phones, where tables run edge to edge).
const fab = document.querySelector('.float-wa');
if (fab) {
  const prices = [];
  const walker = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (/\$\s?\d/.test(n.textContent)) prices.push(n);
  const range = document.createRange();
  const pad = 8;
  let queued = false;
  const check = () => {
    queued = false;
    const r = fab.getBoundingClientRect();
    if (!r.width) return;
    const hit = prices.some((n) => {
      range.selectNodeContents(n);
      return [...range.getClientRects()].some((b) => b.width && b.right > r.left - pad && b.left < r.right + pad && b.bottom > r.top - pad && b.top < r.bottom + pad);
    });
    fab.classList.toggle('is-away', hit);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  addEventListener('click', () => setTimeout(queue, 50));
  queue();
}

// "On this page" bar: mark the section in view, keep its chip scrolled into sight.
const chips = [...document.querySelectorAll('.page-nav a[href^="#"]')];
if (chips.length && 'IntersectionObserver' in window) {
  const byId = new Map(chips.map((a) => [a.hash.slice(1), a]));
  let current = null;
  const mark = (id) => {
    if (id === current) return;
    current = id;
    chips.forEach((a) => a.removeAttribute('aria-current'));
    const chip = byId.get(id);
    if (!chip) return;
    chip.setAttribute('aria-current', 'true');
    const bar = chip.closest('ul');
    bar.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' });
  };
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => seen.set(en.target.id, en.isIntersecting));
    const first = chips.map((a) => a.hash.slice(1)).find((id) => seen.get(id));
    if (first) mark(first);
  }, { rootMargin: '-35% 0px -55% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
}
