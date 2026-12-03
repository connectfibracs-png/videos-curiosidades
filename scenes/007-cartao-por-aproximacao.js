// 007 — Cartão por aproximação: "Não tem pilha, não tem bateria… e funciona"
import { smooth, clamp01, makeTim } from '/engine/lib.js';

export const fx = 'env';
export const ssaa = 1.5;     // supersampling: render 1620x2880 e reduz pra 1080x1920
export const rboxSeg = 6;    // cantos mais redondos
export const shadowRes = 4096;
const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Esse cartão não tem pilha, não tem bateria, não tem tomada. E mesmo assim, ele conversa com a maquininha.', ['pilha', 'bateria']],
  ['Você é um cartão por aproximação.', ['aproximação']],
  ['Escondido dentro de você, rodeando a borda, tem um fio fininho dando várias voltas. Essa é a sua antena.', ['antena']],
  ['Mas sem bateria, como você liga? Quem te dá energia é a própria maquininha.', ['maquininha']],
  ['Ela fica soltando um campo magnético invisível, que vai e volta 13 milhões de vezes por segundo.', ['13', 'milhões']],
  ['Quando você chega perto, esse campo atravessa a sua antena e faz a eletricidade correr no fio. Essa é a sua indução.', ['indução']],
  ['É por isso que você tem que chegar bem perto: uns 4 centímetros. Mais longe que isso, o campo fica fraco demais pra te acordar.', ['4', 'centímetros']],
  ['Com essa energia emprestada, acorda o seu chip.', ['chip']],
  ['Mas como você responde, se não tem força nem pra transmitir?'],
  ['Você liga e desliga um pedacinho do seu circuito, bem rápido. A maquininha sente o campo dela tremer, e lê esse tremido como mensagem. Esse é o seu sinal.', ['sinal']],
  ['Mas e se alguém copiar os seus dados no ar?'],
  ['Então, a cada compra, o seu chip inventa um código novo, que só vale uma vez. Esse é o seu código descartável.', ['descartável']],
  ['Quem copiar, leva um código que já venceu.', ['venceu']],
  ['E tudo isso acontece em menos de meio segundo.', ['meio', 'segundo']],
  ['Se você já sabia, comenta TIM TIM. Se não sabia, comenta APRENDI.', ['tim', 'aprendi']],
  ['Você é um cartão por aproximação. Nunca foi carregado… e nunca descarrega.', ['descarrega']],
];
export const ctaAfter = 7;
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mesh, smooth: sm } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG, seg = (t) => Math.floor(S(t)), fr = (t) => S(t) - seg(t);
  const R = (w, h, d, r, m, x, y, z, p = scene) => world.rbox(w, h, d, r, m, p, x, y, z);
  const B = (w, h, d, m, x, y, z, p = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  const C = (rt, rb, h, m, x, y, z, p = scene, n = 24) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, n), m, p); c.position.set(x, y, z); return c; };
  const Sph = (r, m, x, y, z, p = scene) => { const s = mesh(new THREE.SphereGeometry(r, 20, 14), m, p); s.position.set(x, y, z); return s; };
  const DS = THREE.DoubleSide;

  // ---------- paleta ----------
  const woodM = sm('#c8955f', { roughness: 0.75 }), counterM = sm('#eef1f5', { roughness: 0.6 });
  const posM = sm('#2b3140', { roughness: 0.45 }), keyM = sm('#dfe5ee', { roughness: 0.4 });
  const screenM = sm('#0d1a12', { emissive: '#1b5e20', emissiveIntensity: 0.35, roughness: 0.2 });
  const cardM = sm('#5b3fd6', { roughness: 0.35, transparent: true, opacity: 1 });
  const copper = sm('#d9823b', { metalness: 0.7, roughness: 0.3, emissive: '#ffb347', emissiveIntensity: 0 });
  const gold = sm('#e8c25a', { metalness: 0.85, roughness: 0.25, emissive: '#ffd21f', emissiveIntensity: 0 });
  const fieldM = sm('#5fd3ff', { emissive: '#3ec8ff', emissiveIntensity: 0.9, transparent: true, opacity: 0.5, depthWrite: false, side: DS });
  const rulerM = sm('#ffd21f', { roughness: 0.5 }), tickM = sm('#1d2433');
  const redM = sm('#e53935', { emissive: '#ff1744', emissiveIntensity: 0.4 });
  const thiefM = sm('#262a33', { roughness: 0.6 });

  // ================= Balcão e maquininha =================
  world.sky.visible = true;
  R(70, 1, 50, 0.3, woodM, 0, -0.5, 0);
  R(24, 0.2, 16, 0.1, counterM, 0, 0.1, 0);
  const pos = new THREE.Group(); pos.position.set(0, 0.2, 0); scene.add(pos);
  R(5.2, 1.4, 10, 0.45, posM, 0, 0.7, 0, pos);
  const screen = R(4.2, 0.06, 3.4, 0.05, screenM, 0, 1.42, -2.6, pos);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) R(1.0, 0.18, 0.7, 0.08, keyM, -1.3 + c * 1.3, 1.45, 0.2 + r * 1.0, pos);
  R(1.0, 0.18, 0.7, 0.08, sm('#43a047'), 1.3, 1.45, 4.2, pos); R(1.0, 0.18, 0.7, 0.08, sm('#e53935'), -1.3, 1.45, 4.2, pos);
  // bobina da maquininha (sob a tela) — aparece quando o topo fica "em corte"
  const posCoil = new THREE.Group(); posCoil.position.set(0, 1.5, -2.6); pos.add(posCoil);
  for (let k = 0; k < 3; k++) { const r = mesh(new THREE.TorusGeometry(1.4 - k * 0.22, 0.05, 8, 48), copper, posCoil); r.rotation.x = Math.PI / 2; }
  world.blob(6.5, 11, scene, 0, 0.21, 0, 0.7);
  // símbolo de aproximação na tela
  const nfcIcon = new THREE.Group(); nfcIcon.position.set(0, 1.47, -2.6); pos.add(nfcIcon);
  for (let k = 0; k < 3; k++) { const a = mesh(new THREE.TorusGeometry(0.3 + k * 0.28, 0.06, 6, 24, Math.PI * 0.6), sm('#9cff9f', { emissive: '#69f0ae', emissiveIntensity: 0.8 }), nfcIcon); a.rotation.x = -Math.PI / 2; a.rotation.z = -Math.PI * 0.3; }
  const okLight = new THREE.PointLight('#69f0ae', 0, 10); okLight.position.set(0, 3, -2.6); pos.add(okLight);
  const PADY = 0.2 + 1.47; // topo da tela no mundo
  const PADZ = -2.6;

  // ondas do campo (anéis subindo)
  const rings = Array.from({ length: 6 }, () => { const r = mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), fieldM.clone(), scene); r.rotation.x = Math.PI / 2; r.castShadow = false; return r; });

  // régua (4 cm ≈ 2,7 unidades)
  const CM = 0.68;
  const ruler = new THREE.Group(); ruler.position.set(3.2, PADY, PADZ); scene.add(ruler);
  B(0.5, 12 * CM, 0.12, rulerM, 0, 6 * CM, 0, ruler);
  for (let k = 0; k <= 12; k++) B(k % 2 ? 0.18 : 0.32, 0.04, 0.14, tickM, -0.1, k * CM, 0.02, ruler);
  const mark4 = B(1.2, 0.07, 0.16, redM, -0.3, 4 * CM, 0.03, ruler);

  // ================= Cartão gigante =================
  const card = new THREE.Group(); scene.add(card);
  const cw = 5.7, cd = 3.6;
  const cardBody = R(cw, 0.1, cd, 0.08, cardM, 0, 0, 0, card);
  const stripe = R(cw * 0.98, 0.012, 0.5, 0.004, sm('#7b61ff', { transparent: true, opacity: 1 }), 0, 0.056, 1.1, card);
  // antena: espiras retangulares perto da borda
  const coil = new THREE.Group(); card.add(coil);
  for (let k = 0; k < 4; k++) {
    const ix = cw / 2 - 0.22 - k * 0.12, iz = cd / 2 - 0.22 - k * 0.12;
    B(ix * 2, 0.025, 0.04, copper, 0, 0, -iz, coil); B(ix * 2, 0.025, 0.04, copper, 0, 0, iz, coil);
    B(0.04, 0.025, iz * 2, copper, -ix, 0, 0, coil); B(0.04, 0.025, iz * 2, copper, ix, 0, 0, coil);
  }
  // chip
  const chip = new THREE.Group(); chip.position.set(-1.7, 0.06, -0.35); card.add(chip);
  R(0.95, 0.04, 0.75, 0.06, gold, 0, 0, 0, chip);
  [-0.16, 0.16].forEach((z) => B(0.9, 0.05, 0.02, sm('#b8902f'), 0, 0.005, z, chip));
  B(0.02, 0.05, 0.7, sm('#b8902f'), 0, 0.005, 0, chip);
  B(1.3, 0.02, 0.04, copper, -0.55, -0.05, 0, chip).position.set(-0.7, -0.05, 0.25);
  // logo da "bandeira" e símbolo de aproximação no cartão
  Sph(0.32, sm('#ff7043'), 1.9, 0.05, 1.05, card).scale.y = 0.08; Sph(0.32, sm('#ffd54f'), 2.3, 0.051, 1.05, card).scale.y = 0.08;
  const cIcon = new THREE.Group(); cIcon.position.set(1.9, 0.06, -0.6); card.add(cIcon);
  for (let k = 0; k < 3; k++) { const a = mesh(new THREE.TorusGeometry(0.15 + k * 0.14, 0.035, 6, 20, Math.PI * 0.6), sm('#ffffff'), cIcon); a.rotation.x = -Math.PI / 2; a.rotation.z = -Math.PI * 0.3; }
  // eletricidade correndo na antena
  const loop = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.6, 0, -1.4), new THREE.Vector3(2.6, 0, -1.4), new THREE.Vector3(2.6, 0, 1.4), new THREE.Vector3(-2.6, 0, 1.4),
  ], true, 'catmullrom', 0.02);
  const sparks = Array.from({ length: 30 }, () => Sph(0.07, sm('#fff59d', { emissive: '#ffeb3b', emissiveIntensity: 1.2 }), 0, 0, 0, card));
  const chipGlow = new THREE.PointLight('#ffd21f', 0, 4); chipGlow.position.set(-1.7, 0.6, -0.35); card.add(chipGlow);
  const cardShadow = world.blob(6.2, 4.2, scene, 0, 0.22, PADZ, 0.5);

  // ================= Personagens =================
  const tim = makeTim(THREE, world, 2.0); tim.g.position.set(-4.4, 0.2, 3.6); tim.g.rotation.y = 0.45;
  const timBlob = world.blob(2, 2, scene, -4.4, 0.22, 3.6);
  // ladrão: Tim escuro com gorro e máscara
  const thief = makeTim(THREE, world, 2.0); thief.g.position.set(4.6, 0.2, 3.0); thief.g.rotation.y = -0.8;
  const beanie = Sph(0.33, thiefM, 0, 0.12, 0, thief.head); beanie.scale.set(1, 0.75, 1);
  const mask = B(0.62, 0.12, 0.08, thiefM, 0, 0.04, 0.26, thief.head);
  const sniffer = new THREE.Group(); thief.armR.add(sniffer); sniffer.position.set(0, -0.62, 0.12);
  R(0.28, 0.42, 0.06, 0.03, sm('#111'), 0, 0, 0, sniffer);
  const sniffScreen = B(0.22, 0.3, 0.01, sm('#300', { emissive: '#ff1744', emissiveIntensity: 1 }), 0, 0, 0.035, sniffer);
  const thiefBlob = world.blob(2, 2, scene, 4.6, 0.22, 3.0);

  // códigos "no ar" (âncoras que viajam do cartão até a maquininha)
  const codeA = new THREE.Object3D(); scene.add(codeA);
  const codeB = new THREE.Object3D(); scene.add(codeB);

  // ================= Rótulos =================
  const A = (p, parent = scene) => { const o = new THREE.Object3D(); o.position.set(...p); parent.add(o); return o; };
  const cardTop = A([0, 1.3, 0], card);
  world.pill('SEM PILHA', A([-2.2, 2.2, 0], card), at(0, 0.08), at(0, 0.55));
  world.pill('SEM BATERIA', A([2.2, 2.2, 0], card), at(0, 0.22), at(0, 0.55));
  world.concept('E FUNCIONA!', cardTop, at(0, 0.62), at(1));
  world.pill('CARTÃO POR APROXIMAÇÃO', cardTop, at(1, 0.25), at(2));
  world.pill('ANTENA', A([0.6, 0.9, -1.5], card), at(2, 0.55), at(3));
  world.concept('VÁRIAS VOLTAS', A([0, 0.9, 1.8], card), at(2, 0.3), at(2, 0.55));
  world.concept('ENERGIA?', A([0, 3.2, 0], card), at(3, 0.1), at(3, 0.5));
  world.pill('MAQUININHA', A([0, 4.2, PADZ]), at(3, 0.5), at(4));
  world.pill('CAMPO MAGNÉTICO', A([-2.5, PADY + 4.8, PADZ]), at(4, 0.1), at(4, 0.5));
  world.concept('13 MILHÕES / s', A([0, PADY + 6.2, PADZ]), at(4, 0.5), at(5));
  world.concept('INDUÇÃO', A([0, 2.0, 0], card), at(5, 0.6), at(6));
  world.pill('LONGE: FRACO', A([0.6, 1.6, 0], card), at(6, 0.45), at(6, 0.7));
  world.concept('4 cm', A([-1.6, 4 * CM + 0.5, 0], ruler), at(6, 0.15), at(6, 0.45));
  world.concept('4 cm', A([-1.6, 4 * CM + 0.5, 0], ruler), at(6, 0.72), at(7));
  world.concept('CHIP', A([-1.7, 1.2, -0.35], card), at(7, 0.3), at(8));
  world.concept('TRANSMITIR?', A([0, 2.6, 0], card), at(8, 0.1), at(8, 0.55));
  world.pill('SEM FORÇA', A([-2.2, 1.6, 0], card), at(8, 0.5), at(9));
  world.pill('LIGA / DESLIGA', A([-1.7, 1.1, -0.35], card), at(9, 0.05), at(9, 0.45));
  world.concept('1 0 1 1 0', A([0, PADY + 1.6, PADZ + 2.2]), at(9, 0.45), at(9, 0.78));
  world.concept('SINAL', A([0, 2.4, 0], card), at(9, 0.78), at(10));
  world.pill('COPIANDO…', A([0, 5.6, 0], thief.g), at(10, 0.35), at(11));
  world.pill('CÓDIGO 4821', codeA, at(10, 0.2), at(11, 0.2));
  world.pill('CÓDIGO 9F07', codeB, at(11, 0.3), at(11, 0.62));
  world.concept('USO ÚNICO', A([0, 2.4, 0], card), at(11, 0.62), at(12));
  world.pill('4821', A([0, 6.2, 0], thief.g), at(12, 0.05), at(13));
  world.concept('VENCEU!', A([0, 7.3, 0], thief.g), at(12, 0.3), at(13));
  world.concept('< 0,5 s', A([0, 2.4, 0], card), at(13, 0.15), at(14));
  world.pill('APROVADO', A([0, PADY + 1.3, PADZ - 1.0]), at(13, 0.45), at(14));
  world.pill('TIM TIM', A([-3.7, 6.0, 3.6]), at(14, 0.3), at(15));
  world.pill('APRENDI', A([-1.8, 4.6, 3.6]), at(14, 0.62), at(15));
  world.concept('SEMPRE PRONTO', A([-2.4, 9.2, 2.0]), at(15, 0.5), at(16));

  // ================= Altura do cartão (gap até a tela) por plano =================
  const FAR = 12, NEAR = 4 * CM;
  const gapAt = (s, f) => {
    switch (s) {
      case 0: return f < 0.6 ? FAR - smooth(f / 0.6) * (FAR - NEAR) : NEAR;
      case 1: return 6;
      case 2: return 6;
      case 3: return 9;
      case 4: return 9;
      case 5: return 9 - smooth(f / 0.5) * (9 - NEAR);
      case 6: return f < 0.4 ? NEAR + smooth(f / 0.25) * (9 - NEAR) : f < 0.7 ? 9 : 9 - smooth((f - 0.7) / 0.2) * (9 - NEAR);
      case 14: case 15: return 6;
      default: return NEAR;
    }
  };

  // ================= Câmera =================
  const camAt = (t) => {
    const s = seg(t), f = fr(t);
    const L = (a, b) => a.map((v, i) => v + (b[i] - v) * f);
    const cy = PADY + gapAt(s, f);
    switch (s) {
      case 0: return [L([4, 11, 17], [3.2, 9.8, 15]), [-0.5, PADY + 2.6, PADZ + 1.5]];
      case 1: return [L([2.2, cy + 4.5, PADZ + 12], [1.8, cy + 4, PADZ + 10.5]), [0, cy - 0.6, PADZ + 1.5]];
      case 2: return [L([0.4, cy + 9.5, PADZ + 5], [0.3, cy + 8.6, PADZ + 4.4]), [0, cy, PADZ]];
      case 3: return [L([4, PADY + 9, 13], [3.4, PADY + 8.4, 12]), [-1.2, PADY + 1.2, PADZ + 2.5]];
      case 4: return [L([7, PADY + 8, 14], [6.2, PADY + 7.4, 13]), [0, PADY + 4.2, PADZ]];
      case 5: return [L([6, cy + 3.5, PADZ + 14], [5.2, cy + 3, PADZ + 12.5]), [0, PADY + gapAt(s, f) / 2 + 0.8, PADZ]];
      case 6: return [L([9, PADY + 6, PADZ + 13], [8.2, PADY + 5.8, PADZ + 12]), [1.2, PADY + 4.8, PADZ]];
      case 7: return [L([-3.4, cy + 5.2, PADZ + 6.5], [-3.0, cy + 4.6, PADZ + 5.8]), [-1.4, cy, PADZ - 0.2]];
      case 8: return [L([3, cy + 6, PADZ + 12.5], [2.6, cy + 5.4, PADZ + 11.5]), [0, cy - 0.8, PADZ]];
      case 9: return [L([4, PADY + 8, 12], [3.4, PADY + 7.4, 11]), [0, PADY + 1.8, PADZ + 0.8]];
      case 10: case 12: return [L([0.6, 7, 15.5], [0.9, 6.6, 14.2]), [2.6, 3.0, 1.2]];
      case 11: return [L([2.6, cy + 5, PADZ + 12.5], [2.2, cy + 4.5, PADZ + 11.5]), [0, cy + 1.0, PADZ]];
      case 13: return [L([4, 11, 17], [3.2, 9.8, 15]), [0, PADY + 2, PADZ + 1]];
      case 14: return [L([-1.0, 5.2, 15.5], [-1.4, 4.8, 14]), [-2.2, 3.6, 2.8]];
      case 15: return [L([-0.6, 7, 17], [-1.0, 6.4, 15.5]), [-2.4, 4.2, 2.2]];
      default: return [[0, 10, 16], [0, 2, 0]];
    }
  };

  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t);
      // ---- cartão ----
      const gap = gapAt(s, f);
      const tilt = s === 1 ? 0.5 : 0;
      if (s >= 14) { card.scale.setScalar(0.72); card.position.set(-0.6, 5.2, 2.2); card.rotation.set(Math.PI / 2 - 0.15, 0, Math.sin(t * 1.2) * 0.12); }
      else { card.scale.setScalar(1); card.position.set(0, PADY + gap, PADZ); card.rotation.set(tilt, 0, 0); }
      card.position.y += (s === 1 || s >= 14 ? Math.sin(t * 1.8) * 0.15 : 0);
      cardShadow.visible = s < 14;
      cardShadow.material.opacity = 0.5 * (1 - clamp01((gap - 2) / 10));
      // corte: cartão fica transparente pra mostrar antena e chip
      const xray = s >= 2 && s <= 13 ? 1 : 0;
      cardM.opacity = 1 - 0.68 * xray; cardM.depthWrite = xray < 0.5;
      stripe.material.opacity = cardM.opacity;
      coil.visible = xray > 0.5;
      // força do campo que chega ao cartão
      const fieldOn = s >= 4 && s <= 13 ? 1 : s === 0 && f > 0.3 ? 1 : 0;
      const strength = fieldOn * clamp01((10 - gap) / (10 - NEAR));
      const induced = (s >= 5 && s <= 13) || (s === 0 && f > 0.5) ? (strength > 0.85 ? 1 : strength * 0.35) : 0;
      // modulação de carga (liga/desliga) no plano 9
      const toggling = s === 9 && f > 0.05 && f < 0.8;
      const bit = toggling ? (Math.floor(t * 6) % 2) : 1;
      copper.emissiveIntensity = induced * (toggling ? bit * 1.4 : 1.1);
      sparks.forEach((p, k) => {
        p.visible = coil.visible && induced > 0.5 && (!toggling || bit);
        const u = ((k / sparks.length) + t * 0.35) % 1;
        p.position.copy(loop.getPointAt(u)); p.position.y = 0.05;
      });
      const awake = (s >= 7 && s <= 13) || (s === 0 && f > 0.6);
      gold.emissiveIntensity = awake ? 0.6 + 0.4 * Math.sin(t * 6) : 0;
      chipGlow.intensity = awake ? 2.5 : 0;

      // ---- maquininha ----
      posCoil.visible = s >= 3 && s <= 9;
      const approved = (s === 0 && f > 0.7) || (s === 13 && f > 0.4);
      screenM.emissive.set(approved ? '#00e676' : '#1b5e20');
      screenM.emissiveIntensity = approved ? 1.2 : 0.35;
      okLight.intensity = approved ? 6 : 0;
      nfcIcon.visible = !approved;
      // anéis do campo
      rings.forEach((r, k) => {
        const life = ((t * 0.5 + k / rings.length) % 1);
        const shake = toggling ? (bit ? 1 : 0.55) : 1;
        r.visible = fieldOn > 0;
        r.position.set(0, PADY + 0.15 + life * 8, PADZ);
        r.scale.setScalar((1.3 + life * 1.3) * shake);
        r.material.opacity = 0.55 * (1 - life) * (toggling ? (bit ? 1 : 0.35) : 1) * (0.4 + 0.6 * clamp01((10 - life * 8) / 6));
      });
      ruler.visible = s === 6;

      // ---- personagens ----
      tim.g.visible = timBlob.visible = s <= 1 || s >= 14 || s === 3;
      tim.pose(t, s === 0 ? (f < 0.6 ? 'point' : 'cheer') : s === 3 ? 'point' : s === 14 ? (f < 0.55 ? 'point' : 'cheer') : 'wave');
      const thiefOn = s >= 10 && s <= 12;
      thief.g.visible = thiefBlob.visible = thiefOn;
      thief.pose(t, s === 12 ? 'scared' : 'idle');
      if (s === 10 || s === 11) thief.armR.rotation.set(-1.5, 0, 0.3);
      sniffScreen.material.emissiveIntensity = s === 12 ? 0.2 : 1;

      // ---- códigos no ar ----
      const cpos = new THREE.Vector3(0, PADY + gap + 0.6, PADZ);
      const tpos = thief.g.position.clone().add(new THREE.Vector3(-0.6, 3.4, 0.4));
      if (s === 10) { const q = smooth((f - 0.2) / 0.6); codeA.position.copy(cpos).lerp(tpos, q); }
      else if (s === 11 && f < 0.2) codeA.position.copy(tpos);
      const q2 = smooth((f - 0.3) / 0.3);
      codeB.position.set(0, PADY + gap + 0.8 + q2 * 2.4, PADZ);

      // ---- câmera ----
      const [cp, cl] = camAt(t);
      world.camera.position.set(cp[0] + Math.sin(t * 0.9) * 0.03, cp[1] + Math.sin(t * 1.3) * 0.02, cp[2]);
      world.camera.lookAt(...cl);
      world.camera.fov = 50; world.camera.updateProjectionMatrix();
    },
  };
}
