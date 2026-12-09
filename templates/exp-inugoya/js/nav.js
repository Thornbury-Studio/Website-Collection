// Header: turns solid once the page scrolls, and opens/closes the phone menu.
const header = document.querySelector('[data-header]');
const menuBtn = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');

const setSolid = () => header.classList.toggle('is-solid', window.scrollY > 40);
setSolid();
window.addEventListener('scroll', setSolid, { passive: true });

function closeMenu({ focusButton = false } = {}) {
  menu.classList.remove('is-open');
  menuBtn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
  if (focusButton) menuBtn.focus();
}

menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) menu.querySelector('a').focus();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('is-open')) closeMenu({ focusButton: true });
});
menu.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) closeMenu(); });
