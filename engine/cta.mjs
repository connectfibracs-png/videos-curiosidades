// Cartões de "siga o perfil" desenhados em ASS (vetor), por cima do vídeo.
// meio: cartão branco no topo com ícone do Instagram, @ e botão "Seguir".
// fim:  cartão maior no centro-alto, fica até o fim do vídeo.

const C = (hex) => { const h = hex.replace('#', ''); return `&H${h.slice(4, 6)}${h.slice(2, 4)}${h.slice(0, 2)}&`; };
const rr = (w, h, r) => {
  const k = r * 0.45;
  return `m ${r} 0 l ${w - r} 0 b ${w - k} 0 ${w} ${k} ${w} ${r} l ${w} ${h - r} b ${w} ${h - k} ${w - k} ${h} ${w - r} ${h} ` +
    `l ${r} ${h} b ${k} ${h} 0 ${h - k} 0 ${h - r} l 0 ${r} b 0 ${k} ${k} 0 ${r} 0`;
};

// Desenha uma caixa arredondada na posição (x, y) com cor/alpha; anim = tags de entrada
const shape = (layer, t0, t1, x, y, w, h, r, color, anim, alpha = '00') =>
  `Dialogue: ${layer},${t0},${t1},D,,0,0,0,,{\\an7\\pos(${x},${y})\\bord0\\shad0\\1c${C(color)}\\1a&H${alpha}&${anim}\\p1}${rr(w, h, r)}{\\p0}\n`;
const text = (layer, t0, t1, x, y, size, color, str, anim, an = 4) =>
  `Dialogue: ${layer},${t0},${t1},T,,0,0,0,,{\\an${an}\\pos(${x},${y})\\fs${size}\\1c${C(color)}\\bord0\\shad0${anim}}${str}\n`;

// Ícone do Instagram: quadrado arredondado magenta com "câmera" branca
const igIcon = (layer, t0, t1, x, y, s, anim) =>
  shape(layer, t0, t1, x, y, s, s, s * 0.28, '#dd2a7b', anim) +
  shape(layer + 1, t0, t1, x + s * 0.18, y + s * 0.18, s * 0.64, s * 0.64, s * 0.2, '#ffffff', anim) +
  shape(layer + 2, t0, t1, x + s * 0.25, y + s * 0.25, s * 0.5, s * 0.5, s * 0.14, '#dd2a7b', anim) +
  shape(layer + 3, t0, t1, x + s * 0.34, y + s * 0.34, s * 0.32, s * 0.32, s * 0.16, '#ffffff', anim) +
  shape(layer + 4, t0, t1, x + s * 0.4, y + s * 0.4, s * 0.2, s * 0.2, s * 0.1, '#dd2a7b', anim) +
  shape(layer + 4, t0, t1, x + s * 0.66, y + s * 0.26, s * 0.08, s * 0.08, s * 0.04, '#ffffff', anim);

export function ctaHeader() {
  return 'Style: D,Arial,20,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1\n' +
    'Style: T,Montserrat Thin ExtraBold,48,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1\n';
}

export function ctaEvents(windows, videoEnd, handle, ts) {
  let out = '';
  for (const w of windows) {
    if (w.kind === 'meio') {
      const t0 = ts(Math.max(0, w.start - 0.15)), t1 = ts(w.end + 1.2);
      const anim = '\\fad(220,250)';
      const X = 70, Y = 250, W = 940, H = 150;
      out += shape(10, t0, t1, X + 6, Y + 10, W, H, 40, '#000000', anim, '96');
      out += shape(11, t0, t1, X, Y, W, H, 40, '#ffffff', anim);
      out += igIcon(12, t0, t1, X + 28, Y + 30, 90, anim);
      out += text(18, t0, t1, X + 140, Y + H / 2, 46, '#1d2433', handle, anim);
      out += shape(18, t0, t1, X + W - 230, Y + 38, 200, 74, 22, '#2f7bf5', anim);
      out += text(19, t0, t1, X + W - 130, Y + H / 2, 38, '#ffffff', 'Seguir', anim, 5);
    } else {
      const t0 = ts(Math.max(0, w.start - 0.15)), t1 = ts(videoEnd);
      const anim = '\\fad(300,0)';
      const X = 110, Y = 400, W = 860, H = 500;
      out += shape(10, t0, t1, X + 8, Y + 14, W, H, 60, '#000000', anim, '96');
      out += shape(11, t0, t1, X, Y, W, H, 60, '#ffffff', anim);
      out += igIcon(12, t0, t1, X + W / 2 - 75, Y + 40, 150, anim);
      out += text(18, t0, t1, X + W / 2, Y + 250, 58, '#1d2433', handle, anim, 5);
      out += shape(18, t0, t1, X + W / 2 - 170, Y + 310, 340, 90, 28, '#2f7bf5', anim);
      out += text(19, t0, t1, X + W / 2, Y + 355, 46, '#ffffff', 'SEGUIR', anim, 5);
      out += text(18, t0, t1, X + W / 2, Y + 448, 34, '#6b7280', 'Vídeo novo todo dia às 19h', anim, 5);
    }
  }
  return out;
}
