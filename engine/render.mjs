// Uso: node engine/render.mjs <cena> [--fps 30] [--mute] [--preview]
// Obs.: rode com NODE_USE_ENV_PROXY=1 neste ambiente (o fetch do Node só passa pelo proxy, que injeta a chave da ElevenLabs, com essa variável).
// Por padrão gera a narração (ElevenLabs, config/voz.json) e sincroniza cena e legenda com ela.
// Renderiza a cena 3D quadro a quadro (Chromium headless) -> ffmpeg -> legenda palavra a palavra (ASS).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { narrate } from './tts.mjs';
import { ctaEvents, ctaHeader } from './cta.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const sceneName = args.find((a, i) => !a.startsWith('--') && !(i > 0 && ['--fps'].includes(args[i - 1])));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FPS = Number(opt('--fps', 30));
const mute = args.includes('--mute');
const preview = args.includes('--preview');
const outDir = path.join(ROOT, 'out', sceneName);
fs.mkdirSync(outDir, { recursive: true });

// Servidor estático simples
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', (e) => console.error('[page error]', e.message));
await page.goto(`http://localhost:${port}/engine/scene.html?scene=${sceneName}`);
await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
const duration = await page.evaluate(() => window.DURATION);
const narration = await page.evaluate(() => window.NARRATION);
const ctaAfter = await page.evaluate(() => window.CTA_AFTER);
const noCta = args.includes('--sem-cta');
// Falas de "siga o perfil": uma no meio (depois da frase ctaAfter) e uma no final
const cta = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'cta.json'), 'utf8'));
const full = narration.map((s, i) => ({ ...s, sceneIdx: i }));
if (!noCta && narration.length) {
  const mid = (ctaAfter ?? Math.floor(narration.length / 2) - 1) + 1;
  full.splice(mid, 0, { text: cta.meio.text, hl: cta.meio.hl, cta: 'meio' });
  full.push({ text: cta.fim.text, hl: cta.fim.hl, cta: 'fim' });
}

// 1) Narração + palavras com tempo
let words, audio = null, timeMap = (t) => t, total, ctaWindows = [], videoEnd = 0;
if (!mute) {
  const n = await narrate(full, outDir);
  audio = n.audio; words = n.words;
  // A cena foi desenhada com tempos aproximados (seg.t0); "estica" o tempo da cena pra cada frase
  // começar exatamente quando a voz começa a falar ela. As falas de CTA não têm âncora: o plano
  // anterior continua (mais devagar) enquanto elas são ditas.
  const tail = 1.2;
  const A = [0], S = [0];
  full.forEach((f, k) => { if (f.sceneIdx !== undefined) { A.push(n.segStarts[k]); S.push(narration[f.sceneIdx].t0); } });
  A.push(n.end + tail); S.push(duration);
  ctaWindows = full.map((f, k) => f.cta && { kind: f.cta, start: n.segStarts[k],
    end: Math.max(...words.filter((w) => w.seg === k).map((w) => w.end)) }).filter(Boolean);
  videoEnd = n.end + tail;
  timeMap = (t) => {
    let i = 0;
    while (i < A.length - 2 && t > A[i + 1]) i++;
    const x = Math.min(1, Math.max(0, (t - A[i]) / ((A[i + 1] - A[i]) || 1)));
    return S[i] + (S[i + 1] - S[i]) * x;
  };
  total = Math.ceil((n.end + tail) * FPS);
  console.log(`narração: ${n.end.toFixed(1)}s, ${words.length} palavras, ${(words.length / n.end).toFixed(2)} pal/s`);
} else {
  words = [];
  for (const seg of narration) {
    const ws = seg.text.split(/\s+/);
    const weights = ws.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2);
    const sum = weights.reduce((a, b) => a + b, 0);
    let t = seg.t0;
    ws.forEach((w, i) => {
      const d = (seg.t1 - seg.t0) * weights[i] / sum;
      const clean = w.replace(/[.,!?;:]/g, '');
      words.push({ word: clean, start: t, end: t + d, hl: (seg.hl || []).includes(clean.toLowerCase()) });
      t += d;
    });
  }
  total = Math.ceil(duration * FPS);
}

// 2) Vídeo sem legenda
const raw = path.join(outDir, 'raw.mp4');
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', preview ? 'veryfast' : 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', raw], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0; f < total; f++) {
  // rótulos 3D somem enquanto um cartão de "siga" está na tela (meio: até 1.2 s depois da fala)
  const tt = f / FPS;
  const hide = ctaWindows.some((w) => tt >= w.start - 0.2 && (w.kind === 'fim' || tt <= w.end + 1.2));
  const url = await page.evaluate(([t, h]) => window.renderAt(t, h), [timeMap(f / FPS), hide]);
  const buf = Buffer.from(url.split(',')[1], 'base64');
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 30 === 0) process.stdout.write(`\rquadro ${f}/${total}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
console.log(`\nrender ok em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
await browser.close();
server.close();

fs.writeFileSync(path.join(outDir, 'words.json'), JSON.stringify(words, null, 1));

// 3) Legenda ASS: uma palavra por vez, centro da tela, pop-in, palavra-chave em amarelo
const ts = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = (s % 60).toFixed(2).padStart(5, '0'); return `${h}:${String(m).padStart(2, '0')}:${x}`; };
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
let ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Montserrat Thin ExtraBold,104,&H00FFFFFF,&H00FFFFFF,&H00141414,&H64000000,0,0,0,0,100,100,0,0,1,9,3,5,40,40,0,1
${ctaHeader()}
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  const end = i + 1 < words.length ? Math.min(words[i + 1].start, w.end + 0.6) : w.end + 0.4;
  const color = w.hl ? '\\c&H1FD2FF&' : '';
  ass += `Dialogue: 0,${ts(w.start)},${ts(Math.max(end, w.start + 0.12))},W,,0,0,0,,{\\pos(540,1180)${color}\\fscx70\\fscy70\\t(0,90,\\fscx108\\fscy108)\\t(90,150,\\fscx100\\fscy100)}${cap(w.word)}\n`;
}
ass += ctaEvents(ctaWindows, videoEnd, cta.handle, ts);
const assFile = path.join(outDir, 'legenda.ass');
fs.writeFileSync(assFile, ass);

// 4) Final: legenda queimada + áudio (se houver)
const final = path.join(outDir, `${sceneName}.mp4`);
const fontsDir = path.join(ROOT, 'assets', 'fonts');
const vf = `subtitles=${assFile}:fontsdir=${fontsDir}`;
const ffArgs = ['-y', '-loglevel', 'error', '-i', raw];
const music = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'musica.json'), 'utf8'));
const useMusic = audio && music.ativo && !args.includes('--sem-musica') && fs.existsSync(path.join(ROOT, music.arquivo));
if (audio) ffArgs.push('-i', audio);
if (useMusic) ffArgs.push('-stream_loop', '-1', '-i', path.join(ROOT, music.arquivo));
ffArgs.push('-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS));
if (useMusic) {
  // trilha em loop, baixa sozinha quando a voz fala (sidechain), entra e sai em fade
  const dur = (total / FPS).toFixed(2), fadeOut = Math.max(0, total / FPS - 2.5).toFixed(2);
  ffArgs.push('-filter_complex',
    `[1:a]aresample=44100,apad,asplit=2[v][sc];` +
    `[2:a]volume=${music.volume},afade=t=in:d=1.5,afade=t=out:st=${fadeOut}:d=2.5[m];` +
    `[m][sc]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=400[md];` +
    `[v][md]amix=inputs=2:duration=first:normalize=0,atrim=0:${dur},loudnorm=I=-14:TP=-1.5:LRA=9[aout]`,
    '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k', '-t', dur);
} else if (audio) ffArgs.push('-af', 'loudnorm=I=-14:TP=-1.5:LRA=9,apad', '-c:a', 'aac', '-b:a', '192k', '-shortest');
ffArgs.push('-movflags', '+faststart', final);
await new Promise((res, rej) => spawn('ffmpeg', ffArgs, { stdio: 'inherit' }).on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res())));
// 5) Volume no padrão das redes (-14 LUFS): mede e corrige o ganho se precisar
if (audio) {
  const r = spawn('ffmpeg', ['-hide_banner', '-i', final, '-af', 'ebur128', '-f', 'null', '-']);
  let err = ''; r.stderr.on('data', (d) => (err += d));
  await new Promise((res) => r.on('close', res));
  const m = [...err.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1);
  const I = m ? Number(m[1]) : null;
  if (I !== null && Math.abs(I + 14) > 0.5) {
    const gain = (-14 - I).toFixed(1);
    const tmp = final.replace(/\.mp4$/, '.tmp.mp4');
    await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', final, '-c:v', 'copy', '-af', `volume=${gain}dB,alimiter=limit=0.89`, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp], { stdio: 'inherit' }).on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res())));
    fs.renameSync(tmp, final);
    console.log(`volume: ${I} LUFS -> ajustado ${gain} dB`);
  } else console.log(`volume: ${I} LUFS (ok)`);
}
console.log('pronto:', final);
