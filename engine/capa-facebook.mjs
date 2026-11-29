// Capa da Página do Facebook (1640x624). Conteúdo importante no centro (o celular corta as laterais).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = process.argv[2] || path.join(ROOT, 'out', 'capas', 'facebook-capa.jpg');
const b64 = (f, type = 'image/jpeg') => `data:${type};base64,` + fs.readFileSync(path.join(ROOT, f)).toString('base64');
const font = (f) => b64('node_modules/@fontsource/montserrat/files/' + f, 'font/woff2');
const card = (img, x, y, rot, pos = 'center') =>
  `<div class="card" style="left:${x}px;top:${y}px;transform:rotate(${rot}deg)"><div class="ph" style="background-image:url(${b64(img)});background-position:${pos}"></div></div>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:M;font-weight:900;src:url(${font('montserrat-latin-900-normal.woff2')})}
@font-face{font-family:M;font-weight:800;src:url(${font('montserrat-latin-800-normal.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1640px;height:624px;overflow:hidden;position:relative;font-family:M;
  background:radial-gradient(ellipse at 50% 45%,#4a9bf5 0%,#2b7fe0 45%,#1a5fc0 100%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.12) 2px,transparent 2px);background-size:34px 34px}
.card{position:absolute;width:250px;height:330px;background:#fff;border-radius:22px;padding:10px;box-shadow:0 14px 0 rgba(0,0,0,.18)}
.ph{width:100%;height:100%;border-radius:14px;background-size:cover}
.gear{position:absolute}
.center{position:absolute;left:50%;top:50%;transform:translate(-50%,-52%);text-align:center;width:900px}
.tag{display:inline-flex;align-items:center;gap:12px;background:#fff;color:#1d2433;font-weight:800;font-size:26px;
  padding:10px 24px 10px 20px;border-radius:999px;box-shadow:0 6px 0 rgba(0,0,0,.2)}
.tag i{width:16px;height:16px;border-radius:50%;background:#2f7bf5;display:block}
h1{font-weight:900;font-size:104px;line-height:1;color:#fff;margin-top:22px;letter-spacing:-1px;
  -webkit-text-stroke:14px #141414;paint-order:stroke fill;text-shadow:0 9px 0 rgba(0,0,0,.3)}
h1 b{color:#ffd21f}
.sub{margin-top:18px;font-weight:800;font-size:38px;color:#fff;-webkit-text-stroke:8px #141414;paint-order:stroke fill}
.when{display:inline-block;margin-top:22px;background:#ffd21f;color:#141414;font-weight:900;font-size:28px;padding:10px 26px;border-radius:14px;
  box-shadow:0 6px 0 rgba(0,0,0,.25)}
</style></head><body>
<div class="dots"></div>
${card('assets/marca/cenas/geladeira.jpg', 40, 150, -8, '50% 35%')}
${card('assets/marca/cenas/estrada.jpg', 215, 40, 6, '50% 55%')}
${card('assets/marca/cenas/resistencia.jpg', 1350, 160, 8, '50% 45%')}
${card('assets/marca/cenas/chuveiro.jpg', 1185, 30, -6, '40% 40%')}
<img class="gear" src="${b64('assets/marca/foto-perfil.jpg')}" style="display:none">
<div class="center">
  <div class="tag"><i></i>CURIOSIDADES DO DIA A DIA</div>
  <h1>TIM TIM POR <b>TIM TIM</b></h1>
  <div class="sub">Como as coisas funcionam por dentro</div>
  <div class="when">VÍDEO NOVO TODO DIA ÀS 19H</div>
</div>
</body></html>`;

fs.mkdirSync(path.dirname(out), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1640, height: 624 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
await browser.close();
console.log(out);
