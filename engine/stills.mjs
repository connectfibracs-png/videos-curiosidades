// Prévia rápida: renderiza quadros soltos da cena (tempo de cena) e monta uma folha de contato.
// Uso: node engine/stills.mjs <cena> [--per-seg 5 --frac 0.6] | [--times 1,2,3]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const sceneName = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const outDir = path.join(ROOT, 'out', sceneName, 'stills');
fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', (e) => console.error('[page error]', e.message));
await page.goto(`http://localhost:${server.address().port}/engine/scene.html?scene=${sceneName}${opt('--fx') ? '&fx=' + opt('--fx') : ''}${opt('--ao') ? '&ao=' + opt('--ao') : ''}${opt('--ss') ? '&ss=' + opt('--ss') : ''}`);
await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
const nar = await page.evaluate(() => window.NARRATION);
let times;
if (opt('--times')) times = opt('--times').split(',').map(Number);
else { const f = Number(opt('--frac', 0.6)); times = nar.map((s) => s.t0 + (s.t1 - s.t0) * f); }
// Aquece o estado (algumas animações dependem de quadros anteriores só visualmente, não de estado)
const tStart = Date.now();
for (let i = 0; i < times.length; i++) {
  const url = await page.evaluate(([t, h]) => window.renderAt(t, h), [times[i], args.includes('--sem-rotulos')]);
  fs.writeFileSync(path.join(outDir, `${String(i).padStart(3, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`por quadro: ${((Date.now() - tStart) / times.length / 1000).toFixed(2)}s`);
await browser.close(); server.close();
const cols = Number(opt('--cols', 6));
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '1', '-i', path.join(outDir, '%03d.jpg'),
  '-vf', `scale=240:-1,tile=${cols}x${Math.ceil(times.length / cols)}`, '-frames:v', '1', path.join(outDir, 'folha.jpg')]);
console.log(path.join(outDir, 'folha.jpg'));
