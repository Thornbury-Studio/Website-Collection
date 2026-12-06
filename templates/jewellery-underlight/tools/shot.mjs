// Real-browser check over CDP. Start a headless Chrome first:
//   chrome --headless=new --hide-scrollbars --enable-unsafe-swiftshader \
//     --autoplay-policy=no-user-gesture-required \
//     --remote-debugging-port=9223 --user-data-dir=<scratch> about:blank
// and serve the repository root on :8123. Then:
//   node tools/shot.mjs <shots-dir> [desktop|mobile] [reduced] [page,...]
// Screenshots go to <shots-dir> (keep it outside the repository); the
// measurements print as JSON. Mail links are intercepted, never followed.

import { writeFile, mkdir } from 'node:fs/promises';

const dir = process.argv[2];
const mode = process.argv[3] || 'desktop';
const reduced = process.argv[4] === 'reduced';
const only = (process.argv[5] || 'index,band,viewing').split(',');
const port = process.env.CDP_PORT || 9223;
const base = process.env.BASE || 'http://localhost:8123/templates/jewellery-underlight/';
const tag = mode + (reduced ? '-rm' : '');
const vp = mode === 'mobile'
  ? { width: 390, height: 844, mobile: true, deviceScaleFactor: 2 }
  : { width: 1440, height: 900, mobile: false, deviceScaleFactor: 1 };

await mkdir(dir, { recursive: true });
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); let loaded;
const logs = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Page.loadEventFired') loaded?.();
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') logs.push(d.params.entry.text + ' ' + (d.params.entry.url || ''));
  if (d.method === 'Runtime.exceptionThrown') logs.push(String(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') logs.push(d.params.args.map((a) => a.value || a.description).join(' '));
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.exception?.description };
  return r.result?.result?.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', vp);
if (vp.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });

const out = { mode, reduced, vp, pages: {} };
const shot = async (name) => {
  const { result } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(`${dir}/${tag}-${name}.png`, Buffer.from(result.data, 'base64'));
};
const goto = async (page, wait = 1600) => {
  const loadP = new Promise((r) => (loaded = r));
  await send('Page.navigate', { url: base + page });
  await loadP;
  await evaluate('document.fonts.ready.then(() => true)');
  await evaluate(`document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="mailto:"]'); if (a) { e.preventDefault(); window.__mailto = a.href; } }, true); true`);
  await sleep(wait);
};
const scrollTo = async (y, settle = 700) => {
  await evaluate(`(() => { if (window.lenis) window.lenis.scrollTo(${y}, { immediate: true, force: true });
    else window.scrollTo({ top: ${y}, behavior: 'instant' }); return true; })()`);
  await sleep(settle);
};
const topOf = (sel) => evaluate(`(() => { const e = document.querySelector('${sel}'); if (!e) return null;
  const r = e.getBoundingClientRect(); return Math.round(r.top + scrollY); })()`);
const mouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); };
const glide = async (x0, y0, x1, y1, steps = 12) => { for (let i = 0; i <= steps; i++) { await mouse(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); await sleep(30); } };

const audit = () => evaluate(`(() => {
  const de = document.documentElement;
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => +h.tagName[1]);
  let jump = null;
  for (let i = 1; i < heads.length; i++) if (heads[i] - heads[i-1] > 1) jump = heads[i-1] + '->' + heads[i];
  const gridMix = [];
  document.querySelectorAll('*').forEach(g => {
    if (getComputedStyle(g).display !== 'grid') return;
    const kids = [...g.children].filter(c => { const s = getComputedStyle(c); return s.position !== 'absolute' && s.display !== 'contents'; });
    const placed = kids.filter(c => getComputedStyle(c).gridColumnStart !== 'auto');
    if (placed.length && placed.length !== kids.length) gridMix.push((g.className || g.tagName) + ' ' + placed.length + '/' + kids.length);
  });
  const small = [...document.querySelectorAll('a[href], button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map(e => (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
  return {
    title: document.title,
    h1: document.querySelectorAll('h1').length,
    headingJump: jump,
    overflow: de.scrollWidth > de.clientWidth + 1 ? de.scrollWidth : 0,
    height: de.scrollHeight,
    noAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
    brokenImg: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map(i => i.getAttribute('src')),
    fonts: [...new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight + ' ' + f.style))],
    og: !!document.querySelector('meta[property="og:image"]'),
    favicon: !!document.querySelector('link[rel="icon"]'),
    year: (document.querySelector('[data-year]') || {}).textContent,
    smallTargets: small,
    gridMix
  };
})()`);
const light = () => evaluate('window.Light ? window.Light.state() : null');

// ── index ──────────────────────────────────────────────────────────────
if (only.includes('index')) {
  await goto('index.html', 200);
  out.pages.index = {};
  await shot('00-first-paint');
  const stone = () => evaluate(`(() => { const v = document.querySelector('.hero__turn'); const h = document.querySelector('.hero');
    return { t: +v.currentTime.toFixed(2), rolling: h.classList.contains('is-rolling'), turned: h.classList.contains('is-turned'),
      src: (v.currentSrc || '').slice(0, 24), still: document.querySelector('.hero__still').currentSrc.split('/').pop() }; })()`);
  await sleep(1400);
  await shot('01-turning'); out.pages.index.t1 = await stone();
  await sleep(1800);
  out.pages.index = Object.assign(await audit(), { t1: out.pages.index.t1 });
  await shot('02-turned'); out.pages.index.t2 = await stone();
  if (!vp.mobile) {
    await glide(300, 500, 1300, 480, 20); await sleep(900); await shot('03-turn-right'); out.pages.index.right = await stone();
    await glide(1300, 480, 200, 520, 24); await sleep(900); await shot('04-turn-left'); out.pages.index.left = await stone();
    await sleep(7000); await shot('04c-idle'); out.pages.index.idle = await stone();
  } else {
    const touch = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', 60, 420);
    for (let i = 1; i <= 16; i++) { await touch('touchMove', 60 + i * 18, 424); await sleep(30); }
    await touch('touchEnd'); await sleep(900); await shot('03-drag'); out.pages.index.drag = await stone();
  }
  const card = () => evaluate(`(() => { const c = document.querySelector('.relight'); const s = getComputedStyle(c);
    return { rot: s.getPropertyValue('--rot').trim(), len: s.getPropertyValue('--len').trim(), glint: s.getPropertyValue('--glint').trim(),
      imgs: [...c.querySelectorAll('img')].map(i => i.currentSrc.split('/').pop() + ' ' + i.naturalWidth + ' ' + getComputedStyle(i).mixBlendMode) }; })()`);
  const tTop = await topOf('.throw');
  await scrollTo(Math.round(tTop - vp.height * 0.4), 1400); await shot('05-throw-entry');
  await scrollTo(tTop, 600); await sleep(2400); await shot('06-throw'); out.pages.index.card = await card();
  if (!vp.mobile) {
    await glide(700, 400, 1400, 300); await sleep(1600); await shot('07-lamp-right'); out.pages.index.cardRight = await card();
    await glide(1400, 300, 120, 500, 20); await sleep(1600); await shot('08-lamp-left'); out.pages.index.cardLeft = await card();
  } else {
    await scrollTo(tTop + 360, 1600); await shot('07-throw-card');
  }
  out.pages.index.light0 = await light();
  for (const [name, sel, off] of [['12-pieces', '.pieces', 0], ['13-pieces-cards', '.piece--band', -60], ['14-lamp', '.lamp', 0]]) {
    const t = await topOf(sel);
    if (t === null) continue;
    await scrollTo(Math.max(0, t + off), 900);
    await sleep(1500);
    await shot(name);
  }
  await scrollTo(await evaluate('document.documentElement.scrollHeight'), 900);
  await shot('15-foot');
  out.pages.index.light1 = await light();
  out.keyboard = await evaluate(`(() => {
    const els = [...document.querySelectorAll('a[href], button:not([hidden]), [tabindex]:not([tabindex="-1"])')];
    return { stops: els.length, hidden: els.filter(e => { const r = e.getBoundingClientRect(); return r.width === 0 && r.height === 0 && !e.classList.contains('skip'); }).map(e => e.outerHTML.slice(0, 60)) };
  })()`);
}

// ── the other pages ────────────────────────────────────────────────────
for (const page of ['band', 'viewing']) {
  if (!only.includes(page)) continue;
  await goto(page + '.html', 2600);
  out.pages[page] = await audit();
  out.pages[page].light0 = await light();
  await shot(`20-${page}-top`);
  if (!vp.mobile) { await glide(200, 200, 1200, 300); await sleep(400); await shot(`21-${page}-lamp`); }
  const scenes = await evaluate(`[...document.querySelectorAll('[data-scene]')].map(e => ({ top: Math.round(e.getBoundingClientRect().top + scrollY), h: e.offsetHeight }))`);
  for (const [si, sc] of (scenes || []).entries()) {
    for (const f of [0.1, 0.27, 0.32, 0.5, 0.85]) {
      await scrollTo(Math.round(sc.top + Math.max(0, sc.h - vp.height) * f), 1300);
      await shot(`24-${page}-scene${si}-${Math.round(f * 100)}`);
    }
  }
  const h = await evaluate('document.documentElement.scrollHeight');
  for (const f of [0.2, 0.4, 0.6, 0.8]) { await scrollTo(Math.round((h - vp.height) * f), 1600); await shot(`22-${page}-${Math.round(f * 100)}`); }
  await scrollTo(h, 900);
  await shot(`23-${page}-end`);
  out.pages[page].mailto = await evaluate(`(() => { const a = document.querySelector('a[href^="mailto:"]'); if (!a) return null; a.click(); return window.__mailto || 'not intercepted'; })()`);
  out.pages[page].light1 = await light();
}

out.consoleErrors = logs;
console.log(JSON.stringify(out, null, 2));
ws.close();
process.exit(0);
