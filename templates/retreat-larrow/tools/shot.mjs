// Headless Chrome over CDP (same pattern as templates/phones-mango-b/tools/cap.mjs).
//   node tools/shot.mjs hero   <page.html> <desktop|mobile>   three frames of the hero film, 1 s / 5 s / 9 s after it plays
//   node tools/shot.mjs page   <page.html> <desktop|mobile>   viewport-by-viewport captures plus checks
//   node tools/shot.mjs reduce <page.html> <desktop|mobile>   the same with prefers-reduced-motion: reduce
//   node tools/shot.mjs og     <page.html>                    1200x630 share image -> img/og-<entry>.jpg
//   node tools/shot.mjs thumb  <page.html>                    hub card source -> tools/raw/thumb.png
// Needs the preview server on :4175. Writes tools/raw/shots/<page>-<kind>-<mode>-N.jpg and prints checks as JSON.
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [kind = 'page', page = 'index.html', mode = 'desktop'] = process.argv.slice(2);
const url = `http://localhost:4175/templates/retreat-larrow/${page}`;
const vp = kind === 'og' ? { width: 1200, height: 630, mobile: false, deviceScaleFactor: 1 }
  : kind === 'thumb' ? { width: 1440, height: 900, mobile: false, deviceScaleFactor: 1 }
  : mode === 'mobile' ? { width: 390, height: 844, mobile: true, deviceScaleFactor: 2 } : { width: 1440, height: 900, mobile: false, deviceScaleFactor: 1 };
const port = 9400 + Math.floor(Math.random() * 500);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  ...(process.env.HEADED ? ['--window-position=-32000,-32000', '--window-size=1440,1000', '--disable-features=CalculateNativeWinOcclusion', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] : ['--headless=new']), '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
  ...(kind === 'fps' ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-zero-copy'] : []),
  '--remote-debugging-port=' + port, '--user-data-dir=' + join(tmpdir(), 'larrow-shot-' + port), 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
setTimeout(() => { console.log(JSON.stringify({ error: 'watchdog' })); chrome.kill(); process.exit(2); }, 120000).unref();
let target;
for (let i = 0; i < 40; i++) { try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); break; } catch { await sleep(250); } }
if (!target) { chrome.kill(); throw new Error('chrome did not start'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const pending = new Map(); const log = []; let loaded;
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Page.loadEventFired') loaded?.();
  if (d.method === 'Runtime.exceptionThrown') log.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) log.push(d.params.type + ' ' + d.params.args.map(a => a.value ?? a.description).join(' '));
  if (d.method === 'Log.entryAdded' && ['error', 'warning'].includes(d.params.entry.level)) log.push('LOG ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
};
const send = (method, params = {}) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
const waitFor = async (expr, t = 15000) => { const s = Date.now(); while (Date.now() - s < t) { if (await ev(expr)) return true; await sleep(80); } return false; };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.deviceScaleFactor, mobile: vp.mobile });
if (vp.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
if (kind === 'fps' && vp.mobile) await send('Emulation.setCPUThrottlingRate', { rate: 4 });
if (kind === 'reduce') await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const lp = new Promise(r => (loaded = r));
await send('Page.navigate', { url }); await lp;
await ev('document.fonts.ready.then(() => true)');
const dir = join(here, 'raw', 'shots'); await mkdir(dir, { recursive: true });
const base = page.replace('.html', '');
const shot = async (file, q = 86) => { const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: q }); await writeFile(file, Buffer.from(result.data, 'base64')); return file; };
const out = { url, kind, mode, files: [] };

if (kind === 'hero') {
  out.playing = await waitFor('document.querySelector("[data-hero].is-playing")');
  for (const [i, t] of [[1, 1000], [2, 4000], [3, 4000]]) { await sleep(t); out.files.push(await shot(join(dir, `${base}-hero-${mode}-${i}.jpg`))); }
} else if (kind === 'fps') {
  // frame times while the hero film plays (with pointer moves on desktop), then during a steady scroll through the page
  out.playing = await waitFor('document.querySelector("[data-hero].is-playing")');
  out.gpu = await ev(`(() => { const g = document.createElement('canvas').getContext('webgl'); const x = g && g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'n/a'; })()`);
  const measure = ms => ev(`new Promise(r => { const t = []; let last = performance.now(); const s = last; const f = n => { t.push(n - last); last = n; if (n - s < ${ms}) requestAnimationFrame(f); else r(t); }; requestAnimationFrame(f); })`);
  const stats = t => { t = t.slice(2); const s = [...t].sort((a, b) => a - b); const avg = t.reduce((a, b) => a + b, 0) / t.length;
    return { frames: t.length, fps: +(1000 / avg).toFixed(1), p95ms: +s[Math.floor(s.length * 0.95)].toFixed(1), maxms: +s[s.length - 1].toFixed(1), over25ms: t.filter(x => x > 25).length }; };
  await sleep(1500);
  const mover = vp.mobile ? null : (async () => { for (let i = 0; i < 120; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 200 + i * 9, y: 300 + Math.sin(i / 8) * 200 }); await sleep(40); } })();
  out.hero = stats(await measure(5000)); await mover;
  await ev(`(() => { const H = document.documentElement.scrollHeight - innerHeight; const s = performance.now(); const f = n => { scrollTo(0, Math.min(H, (n - s) / 6000 * H)); if (n - s < 6000) requestAnimationFrame(f); }; requestAnimationFrame(f); return true; })()`);
  out.scroll = stats(await measure(6000));
} else if (kind === 'focus') {
  // tab through the first stops and record what has focus and whether a ring is drawn
  await sleep(1500); out.stops = [];
  for (let i = 1; i <= 9; i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(250);
    out.stops.push(await ev(`(() => { const a = document.activeElement, cs = getComputedStyle(a), r = a.getBoundingClientRect();
      return { el: a.tagName.toLowerCase() + ' ' + (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24), outline: cs.outlineStyle + ' ' + cs.outlineWidth, visible: r.width > 0 && r.bottom > 0 && r.top < innerHeight, w: Math.round(r.width), h: Math.round(r.height) }; })()`));
    if (i === 2 || i === 4 || i === 8) out.files.push(await shot(join(dir, `${base}-focus-${mode}-${i}.jpg`)));
  }
} else if (kind === 'contrast') {
  // for four moments of the hero film: record every text box over the film, hide the text, capture the bare frame + scrim.
  // tools/contrast.py then measures the worst-case background behind each box.
  out.playing = await waitFor('document.querySelector("[data-hero].is-playing")');
  await ev(`(() => { const s = document.createElement('style'); s.textContent = '.nt .top *, .nt .log-nav *, .nt .entry-head * { color: transparent !important; text-shadow: none !important; box-shadow: none !important; } .nt .top svg { opacity: 0 !important; }'; document.head.append(s); return true; })()`);
  out.samples = [];
  for (const [i, t] of [[1, 2400], [2, 2600], [3, 2600], [4, 2600]]) {
    await sleep(t);
    const boxes = await ev(`(() => { const v = document.querySelector('[data-hero] video'); v.pause();
      return [...document.querySelectorAll('.top .mark b, .top .mark span, .log-nav .t, .log-nav .n, .ctl button, .dayline span, .stamp span, .entry-head h1 span, .lede')]
        .filter(n => n.offsetParent || getComputedStyle(n).position === 'fixed')
        .map(n => { const r = n.getBoundingClientRect(), cs = getComputedStyle(n); return { el: (n.className || n.tagName.toLowerCase()) + ':' + (n.textContent || '').trim().slice(0, 18), x: r.x, y: r.y, w: r.width, h: r.height, color: cs.color, px: parseFloat(cs.fontSize), wt: cs.fontWeight }; })
        .filter(b => b.w > 0 && b.y < innerHeight); })()`);
    await ev('document.documentElement.classList.add("nt"), true'); await sleep(120);
    const { result } = await send('Page.captureScreenshot', { format: 'png' });
    const f = join(dir, `${base}-contrast-${mode}-${i}.png`); await writeFile(f, Buffer.from(result.data, 'base64'));
    await ev('document.documentElement.classList.remove("nt"), document.querySelector("[data-hero] video").play(), true');
    out.samples.push({ file: f, dpr: vp.deviceScaleFactor, boxes });
  }
  await writeFile(join(dir, `${base}-contrast-${mode}.json`), JSON.stringify(out));
} else if (kind === 'og' || kind === 'thumb') {
  await waitFor('document.querySelector("[data-hero].is-playing")'); await sleep(2600);
  if (kind === 'og') out.files.push(await shot(join(here, '..', 'img', `og-${base === 'index' ? 'dawn' : base}.jpg`), 84));
  else { const { result } = await send('Page.captureScreenshot', { format: 'png' }); const f = join(here, 'raw', 'thumb.png'); await writeFile(f, Buffer.from(result.data, 'base64')); out.files.push(f); }
} else {
  await sleep(kind === 'reduce' ? 600 : 2500);
  const H = await ev('document.documentElement.scrollHeight'), vh = vp.height;
  for (let y = 0, i = 1; y < H && i <= 9; y += vh, i++) {
    await ev(`scrollTo(0, ${y}), true`); await sleep(kind === 'reduce' ? 300 : 1600);
    out.files.push(await shot(join(dir, `${base}-${kind}-${mode}-${i}.jpg`), 80));
  }
  out.checks = await ev(`(() => {
    const de = document.documentElement;
    const small = [...document.querySelectorAll('a[href], button, [tabindex]')].filter(n => n.offsetParent || getComputedStyle(n).position === 'fixed')
      .map(n => { const r = n.getBoundingClientRect(); return { t: (n.textContent || n.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter(r => r.w && (r.w < 44 || r.h < 44));
    const vids = [...document.querySelectorAll('video')].map(v => ({ src: (v.currentSrc || '').split('/').pop(), paused: v.paused }));
    return { scrollW: de.scrollWidth, clientW: de.clientWidth, overflowX: de.scrollWidth > de.clientWidth, smallTargets: small, videos: vids, h1: document.querySelectorAll('h1').length,
      headings: [...document.querySelectorAll('h1,h2,h3')].map(h => h.tagName).join(''), imgsNoAlt: document.querySelectorAll('img:not([alt])').length };
  })()`);
}
out.console = log;
console.log(JSON.stringify(out, null, 1));
ws.close(); chrome.kill(); process.exit(0);
