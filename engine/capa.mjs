// Gera a capa do Reels (1080x1920) a partir de um quadro da cena + título.
// Uso: node engine/capa.mjs <fundo.jpg> <saida.jpg> "LINHA 1|LINHA 2|*DESTAQUE*" "subtítulo"
// O título fica dentro da área 3:4 do meio (o recorte que aparece na grade do perfil).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [bg, out, title, sub = ''] = process.argv.slice(2);
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(ROOT, 'node_modules/@fontsource/montserrat/files', f)).toString('base64');
const img = 'data:image/jpeg;base64,' + fs.readFileSync(bg).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const lines = title.split('|').map((l) => {
  const hl = /^\*.*\*$/.test(l);
  const txt = esc(l.replace(/^\*|\*$/g, ''));
  return `<div class="l ${hl ? 'hl' : ''}">${txt}</div>`;
}).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:M;font-weight:900;src:url(${font('montserrat-latin-900-normal.woff2')})}
@font-face{font-family:M;font-weight:800;src:url(${font('montserrat-latin-800-normal.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;position:relative;overflow:hidden;font-family:M;background:#000}
.bg{position:absolute;inset:0;background:url(${img}) center/cover}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,.15) 30%,rgba(0,0,0,.05) 55%,rgba(0,0,0,.55) 100%)}
.tag{position:absolute;top:300px;left:50%;transform:translateX(-50%);background:#fff;color:#1d2433;font-weight:800;
  font-size:34px;padding:14px 30px 14px 26px;border-radius:999px;display:flex;align-items:center;gap:14px;box-shadow:0 8px 0 rgba(0,0,0,.25);white-space:nowrap}
.tag i{width:20px;height:20px;border-radius:50%;background:#2f7bf5;display:block}
.title{position:absolute;top:410px;left:0;right:0;text-align:center;transform:rotate(-2deg)}
.l{font-weight:900;font-size:118px;line-height:1.02;color:#fff;letter-spacing:-1px;
  -webkit-text-stroke:16px #141414;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.35)}
.l.hl{color:#ffd21f;font-size:170px}
.sub{position:absolute;bottom:330px;left:60px;right:60px;text-align:center;font-weight:800;font-size:46px;color:#fff;
  -webkit-text-stroke:9px #141414;paint-order:stroke fill}
</style></head><body>
<div class="bg"></div><div class="shade"></div>
<div class="tag"><i></i>TIM TIM POR TIM TIM</div>
<div class="title">${lines}</div>
${sub ? `<div class="sub">${esc(sub)}</div>` : ''}
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
await browser.close();
console.log(out);
