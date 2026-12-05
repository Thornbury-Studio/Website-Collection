// Frame timing for the landing hero over CDP, on the real GPU.
//   node tools/perf.mjs <url> <desktop|phone>
// desktop: 1440x900 at 1x. phone: 390x844 at 3x with the CPU slowed 4x (a mid-range phone's main thread).
// Measures requestAnimationFrame intervals at rest, while holding (the moon crossing and the push-in) and after
// release (the diamond and the way back), and reports mean fps, p95 and worst frame, and frames over 20 ms.
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, mode = 'desktop'] = process.argv.slice(2);
const phone = mode === 'phone';
const port = 9900 + Math.floor(Math.random() * 90);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--use-angle=d3d11', '--enable-gpu',
  '--ignore-gpu-blocklist', '--remote-debugging-port=' + port, '--user-data-dir=' + join(tmpdir(), 'mango-perf-' + port), 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log('watchdog'); chrome.kill(); process.exit(2); }, 120000).unref();
let target;
for (let i = 0; i < 40; i++) { try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); let loaded;
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } if (d.method === 'Page.loadEventFired') loaded?.(); };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
if (phone) { await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
const lp = new Promise((r) => (loaded = r)); await send('Page.navigate', { url }); await lp;
for (let i = 0; i < 200 && !(await evaluate('!!document.querySelector(".hero.gl-ready")')); i++) await sleep(100);
const renderer = await evaluate(`(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/a'; })()`);
await sleep(2500);
const measure = (ms) => evaluate(`new Promise((res) => { const t = []; let last = performance.now(); const end = last + ${ms};
  const f = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(t); }; requestAnimationFrame(f); })`);
const stats = (t) => { const s = [...t].sort((a, b) => a - b), mean = t.reduce((a, b) => a + b, 0) / t.length;
  return { frames: t.length, fps: +(1000 / mean).toFixed(1), p95ms: +s[Math.floor(s.length * 0.95)].toFixed(1), worstms: +s[s.length - 1].toFixed(1), over20ms: t.filter((x) => x > 20).length }; };
const out = { mode, renderer };
out.rest = stats(await measure(5000));
await evaluate('MangoEclipse.press(), true');
out.holding = stats(await measure(6500));
await evaluate('MangoEclipse.release(), true');
out.release = stats(await measure(5000));
await evaluate(`window.scrollTo(0, document.querySelector('#shade').offsetTop), true`); await sleep(800);
out.shadeSection = stats(await measure(4000));
console.log(JSON.stringify(out, null, 1));
await send('Page.close'); ws.close(); chrome.kill();
