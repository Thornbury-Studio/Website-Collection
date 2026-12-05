// Paints the totality horizon in a headless Chrome and writes the lossless strips that become img/horizon*.webp.
//   node tools/horizon/make.mjs [base-url]      (the local server, default http://localhost:4174)
//   python tools/horizon/encode.py              then encodes them to WebP
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.argv[2] || 'http://localhost:4174';
const port = 9700 + Math.floor(Math.random() * 90);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist',
  '--remote-debugging-port=' + port, '--user-data-dir=' + join(tmpdir(), 'mango-horizon-' + port), 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log('watchdog'); chrome.kill(); process.exit(2); }, 180000).unref();
let target;
for (let i = 0; i < 40; i++) { try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); break; } catch { await sleep(250); } }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send('Page.enable');
await send('Page.navigate', { url: `${base}/templates/phones-mango-b/tools/horizon/make.html` });
for (let i = 0; i < 100 && !(await evaluate('typeof paintHorizon === "function"')); i++) await sleep(100);
const out = join(here, '..', 'raw'); await mkdir(out, { recursive: true });
// the large strip serves screens that need over 780 device pixels of height; the small one the rest
for (const SH of [1150, 760]) {
  const url = await evaluate(`paintHorizon(${SH}, ${SH} / 900).toDataURL('image/png')`);
  const file = join(out, `horizon-${SH}.png`);
  await writeFile(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', file, Math.round(url.length * 0.75 / 1024), 'KB');
}
ws.close(); chrome.kill(); process.exit(0);
