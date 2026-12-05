// Captures over CDP with its own headless Chrome (pattern from templates/kiam/tools/shot.mjs).
//   node tools/cap.mjs hero  <url> <desktop|mobile> <name>    the four eclipse states of the landing hero
//   node tools/cap.mjs page  <url> <desktop|mobile> <name>    viewport-by-viewport scroll captures + checks
//   node tools/cap.mjs reduce <url> <desktop|mobile> <name>   same as page, with prefers-reduced-motion
// Writes tools/shots/<name>-<mode>-*.jpg and prints console errors, overflow and focus state as JSON.
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [kind = 'page', url, mode = 'desktop', name = 'page'] = process.argv.slice(2);
const vp = kind === 'poster' ? { width: 1600, height: 1000, mobile: false, deviceScaleFactor: 1 } : kind === 'og' ? { width: 1200, height: 630, mobile: false, deviceScaleFactor: 1 } : mode === 'mobile' ? { width: 390, height: 844, mobile: true, deviceScaleFactor: 2 } : { width: 1440, height: 900, mobile: false, deviceScaleFactor: 1 };
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
  '--remote-debugging-port=' + port, '--user-data-dir=' + join(tmpdir(), 'mango-cap-' + port),
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log(JSON.stringify({ error: 'watchdog: no finish in 150 s' })); chrome.kill(); process.exit(2); }, 150000).unref();   // watchdog
let target;
for (let i = 0; i < 40; i++) { try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); break; } catch { await sleep(250); } }
if (!target) { chrome.kill(); throw new Error('chrome did not start'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const log = []; let loaded;
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Page.loadEventFired') loaded?.();
  if (d.method === 'Runtime.exceptionThrown') log.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) log.push(d.params.type.toUpperCase() + ' ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
  if (d.method === 'Log.entryAdded' && ['error', 'warning'].includes(d.params.entry.level)) log.push('LOG ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
const waitFor = async (expr, timeout = 20000) => { const t = Date.now(); while (Date.now() - t < timeout) { if (await evaluate(expr)) return true; await sleep(60); } return false; };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.deviceScaleFactor, mobile: vp.mobile });
if (vp.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
if (kind === 'reduce') await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const loadP = new Promise((r) => (loaded = r));
await send('Page.navigate', { url }); await loadP;
await evaluate('document.fonts.ready.then(() => true)');
const outDir = join(here, 'shots'); await mkdir(outDir, { recursive: true });
const shot = async (suffix) => {
  const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
  await writeFile(join(outDir, `${name}-${mode}-${suffix}.jpg`), Buffer.from(result.data, 'base64'));
};
const out = { url, mode };

if (kind === 'poster' || kind === 'og') {
  await waitFor('document.querySelector(".hero.gl-ready")');
  await evaluate(`(() => { const s = document.createElement('style'); s.textContent = '.hero-copy,.hero-readout,.hero-hint,.hero-total,.hold,.site-nav,.skip{display:none!important}.hero::after{display:none}'; document.head.appendChild(s); return true; })()`);
  if (kind === 'og') {
    await evaluate('MangoEclipse.press(), true'); await waitFor('MangoEclipse.zoom > 0.985', 15000); await sleep(400);
    { const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 }); await writeFile(name.replace(/\.jpg$/, '-clean.jpg'), Buffer.from(result.data, 'base64')); }
    await evaluate(`(() => { const d = document.createElement('div'); d.innerHTML = '<p style="margin:0;font-size:22px;font-weight:560;color:#f2a51c">Mango Umbra</p><p style="margin:.5rem 0 0;font-size:64px;line-height:.92;font-weight:600;font-stretch:80%;letter-spacing:-.035em;color:#f6ecdc">The sun has<br>a bite in it.</p>'; d.style.cssText = 'position:fixed;left:56px;bottom:56px;z-index:99;font-family:var(--f)'; document.body.appendChild(d); return true; })()`);
  } else await sleep(5000);
  const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  await writeFile(name, Buffer.from(result.data, 'base64')); out.wrote = name;
} else if (kind === 'el') {
  const sel = process.argv[6] || 'main';
  await sleep(1500);
  await evaluate(`document.querySelector('${sel}').scrollIntoView({ block: 'center', behavior: 'instant' }), true`);
  await sleep(3000); await shot('a');} else if (kind === 'shade') {
  const sel = process.argv[6] || '#shade';
  await sleep(1500);
  await evaluate(`document.querySelector('${sel}').scrollIntoView({ block: 'center', behavior: 'instant' }), true`);
  await sleep(3500); await shot('a');
  out.total = await waitFor(`document.querySelector('${sel}').classList.contains('is-total')`, 60000);
  await sleep(2600); await shot('b');} else if (kind === 'hero') {
  await waitFor('document.querySelector(".hero.gl-ready")');
  await sleep(6500); await shot('1-rest');
  await evaluate('MangoEclipse.press(), true');
  await waitFor('MangoEclipse.p > 0.955'); await shot('2-deep');
  await waitFor('MangoEclipse.p > 0.997'); await sleep(500); await shot('3-totality');
  await waitFor('MangoEclipse.zoom > 0.97', 8000); await shot('4-corona');
  out.states = [await evaluate('MangoEclipse.state')];
  await evaluate('MangoEclipse.release(), true');
  await waitFor('MangoEclipse.p < 0.991'); await sleep(90); await shot('5-diamond');
  await sleep(1300); await shot('6-bead');
  out.states.push(await evaluate('MangoEclipse.state'));
  await waitFor('MangoEclipse.zoom < 0.03', 9000); await sleep(1500); await shot('7-after');
  out.states.push(await evaluate('MangoEclipse.state'));
  out.renderer = await evaluate(`(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/a'; })()`);
} else {
  await sleep(4500);
  out.overflow = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  out.docHeight = await evaluate('document.documentElement.scrollHeight');
  await shot('00');
  let y = Math.round(vp.height * 0.85), n = 1;
  while (y < out.docHeight - 40 && n < 16) {
    await evaluate(`window.scrollTo({top:${y}, behavior:'instant'}); true`);
    await sleep(900); await shot(String(n).padStart(2, '0'));
    y += Math.round(vp.height * 0.85); n++;
  }
  await evaluate(`window.scrollTo({top:0, behavior:'instant'}); document.activeElement && document.activeElement.blur(); true`);
  for (let i = 0; i < 3; i++) { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); }
  out.focus = await evaluate(`(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { el: a.tagName + '.' + a.className, focusVisible: a.matches(':focus-visible'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor }; })()`);
  out.smallTargets = await evaluate(`[...document.querySelectorAll('a,button,[role=button],input,select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44) && getComputedStyle(e).visibility !== 'hidden'; }).map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 20)`);
}
out.console = log;
console.log(JSON.stringify(out, null, 1));
await send('Page.close'); ws.close(); chrome.kill();
