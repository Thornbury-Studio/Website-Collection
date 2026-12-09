// Grooming rate finder: pick a dog size, see that size's rates.
// Without JavaScript every size's table is shown in a column.
const finder = document.querySelector('[data-finder]');
if (finder) {
  const tabs = [...finder.querySelectorAll('[role="tab"]')];
  const select = (tab, focus, keepUrl) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    if (!keepUrl) history.replaceState(null, '', '#' + tab.dataset.size);
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  // Start on the first size, or on the size named in the link (salon.html#large).
  const fromHash = () => tabs.find((t) => '#' + t.dataset.size === location.hash);
  select(fromHash() || tabs[0], false, true);
  if (fromHash()) finder.scrollIntoView();
  window.addEventListener('hashchange', () => { const t = fromHash(); if (t) { select(t, false, true); finder.scrollIntoView(); } });
}
