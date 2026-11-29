// Narração via ElevenLabs (com tempo de cada caractere) -> áudio + palavras com tempo.
// A chave é injetada pelo proxy do ambiente no header xi-api-key; fora dele, use ELEVENLABS_API_KEY.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export function loadVoice() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'voz.json'), 'utf8'));
}

// Texto "falado": aplica o dicionário de pronúncia (siglas, números, termos) só no que vai pro TTS.
export function spoken(text) {
  const f = path.join(ROOT, 'config', 'pronuncia.json');
  if (!fs.existsSync(f)) return text;
  let out = text;
  for (const [de, para] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) {
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${de.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'), para);
  }
  return out;
}

// narration: [{text, hl?}] -> { audio, words:[{word,start,end,hl,seg}], segStarts:[], end }
export async function narrate(narration, outDir) {
  const voice = loadVoice();
  // Cada frase vira uma linha; o texto falado pode diferir do texto da legenda (pronúncia)
  const display = narration.map((s) => s.text);
  const said = display.map(spoken);
  const fullText = said.join(' ');
  const key = crypto.createHash('sha1').update(JSON.stringify([fullText, voice])).digest('hex').slice(0, 12);
  const cache = path.join(outDir, `tts-${key}.json`);
  let data;
  if (fs.existsSync(cache)) {
    data = JSON.parse(fs.readFileSync(cache, 'utf8'));
  } else {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.voice_id}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'xi-api-key': process.env.ELEVENLABS_API_KEY || 'proxy-injected' },
      body: JSON.stringify({ text: fullText, model_id: voice.model_id, voice_settings: voice.voice_settings }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
    data = await res.json();
    fs.writeFileSync(cache, JSON.stringify(data));
  }
  const audio = path.join(outDir, 'narracao.mp3');
  fs.writeFileSync(audio, Buffer.from(data.audio_base64, 'base64'));

  // Caracteres -> palavras (no texto falado), depois mapeia de volta pras palavras da legenda
  const al = data.alignment;
  const spokenWords = [];
  let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) { spokenWords.push(cur); cur = null; } return; }
    if (!cur) cur = { w: '', start: al.character_start_times_seconds[i] };
    cur.w += ch; cur.end = al.character_end_times_seconds[i];
  });
  if (cur) spokenWords.push(cur);

  const words = [];
  const segStarts = [];
  let k = 0;
  display.forEach((txt, si) => {
    const dWords = txt.split(/\s+/).filter(Boolean);
    const sCount = said[si].split(/\s+/).filter(Boolean).length;
    const chunk = spokenWords.slice(k, k + sCount);
    k += sCount;
    const s0 = chunk[0].start, s1 = chunk[chunk.length - 1].end;
    segStarts.push(s0);
    if (sCount === dWords.length) {
      dWords.forEach((w, i) => words.push(mk(w, chunk[i].start, chunk[i].end, narration[si], si)));
    } else {
      // pronúncia mudou o nº de palavras: distribui no tempo da frase proporcional ao tamanho
      const wt = dWords.map((w) => w.length + 2), sum = wt.reduce((a, b) => a + b, 0);
      let t = s0;
      dWords.forEach((w, i) => { const d = (s1 - s0) * wt[i] / sum; words.push(mk(w, t, t + d, narration[si], si)); t += d; });
    }
  });
  const end = al.character_end_times_seconds.at(-1);
  return { audio, words, segStarts, end, fullText };
}

function mk(w, start, end, seg, si) {
  const clean = w.replace(/[.,!?;:"“”()]/g, '');
  return { word: clean, start, end, hl: (seg.hl || []).includes(clean.toLowerCase()), seg: si };
}
