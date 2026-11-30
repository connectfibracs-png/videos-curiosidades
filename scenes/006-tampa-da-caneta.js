// 006 — Furinho na tampa da caneta: "Ele está aí pra salvar uma vida"
import { smooth, clamp01, makeTim } from '/engine/lib.js';

export const fx = 'env';
const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Esse furinho na tampa da sua caneta não está aí pra tinta. Está aí pra salvar uma vida.', ['vida']],
  ['Você é uma caneta esferográfica.', ['caneta']],
  ['Na sua ponta tem uma bolinha de metal, do tamanho da cabeça de um alfinete. Essa é a sua esfera. É dela que vem o seu nome.', ['esfera']],
  ['Ela gira contra o papel, pega tinta lá de dentro e deixa no papel, igual um rolinho de pintura.'],
  ['Mas tinta rala escorreria pela bolinha e mancharia tudo. Então a sua tinta é grossa e oleosa, e só sai quando a bolinha gira.', ['grossa']],
  ['Mas, conforme a tinta desce, ia sobrar um vácuo lá em cima, e a tinta travaria.'],
  ['Então o seu corpo tem um furinho, que deixa o ar entrar no lugar da tinta.', ['furinho']],
  ['É por isso que você falha quando alguém escreve de cabeça pra baixo. Sem a gravidade, a tinta não desce até a bolinha.', ['cabeça']],
  ['E a tampa? Criança adora colocar tampa na boca. E às vezes engole sem querer.'],
  ['Se a tampa entala na garganta, ela pode fechar a passagem do ar.', ['ar']],
  ['Então existe uma regra internacional: a tampa tem que deixar passar pelo menos 8 litros de ar por minuto, mesmo entalada.', ['8']],
  ['É por isso que ela tem um furinho no topo. Ele deixa a criança respirar até chegar ajuda.'],
  ['Se você já sabia, comenta TIM TIM. Se não sabia, comenta APRENDI.', ['tim', 'aprendi']],
  ['Você é uma caneta esferográfica.', ['esferográfica']],
];
export const ctaAfter = 7;
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mat, mesh, smooth: sm } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG, seg = (t) => Math.floor(S(t)), fr = (t) => S(t) - seg(t);
  const R = (w, h, d, r, m, x, y, z, p = scene) => world.rbox(w, h, d, r, m, p, x, y, z);
  const B = (w, h, d, m, x, y, z, p = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  const C = (rt, rb, h, m, x, y, z, p = scene, n = 24, open = false) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, n, 1, open), m, p); c.position.set(x, y, z); return c; };
  const Sph = (r, m, x, y, z, p = scene) => { const s = mesh(new THREE.SphereGeometry(r, 28, 20), m, p); s.position.set(x, y, z); return s; };
  const DS = THREE.DoubleSide;

  // ---------- paleta ----------
  const woodM = sm('#c8955f', { roughness: 0.75 }), paperM = sm('#fbfaf5', { roughness: 0.95 });
  const lineM = sm('#bcd6ee', { roughness: 0.9 });
  const clear = sm('#dff1ff', { transparent: true, opacity: 0.28, roughness: 0.08, side: DS, depthWrite: false });
  const capBlue = sm('#2457c5', { roughness: 0.35 }), inkM = sm('#1e3fa8', { roughness: 0.25, metalness: 0.1 });
  const brass = sm('#d7b46a', { metalness: 0.8, roughness: 0.3 }), steel = sm('#cfd8df', { metalness: 0.9, roughness: 0.18 });
  const whiteP = sm('#ffffff', { roughness: 0.5 }), dark = sm('#1d2433');
  const vacM = sm('#7a2a8a', { transparent: true, opacity: 0.35, emissive: '#ff1744', emissiveIntensity: 0, depthWrite: false });
  const airM = sm('#9fe1ff', { emissive: '#7fd6ff', emissiveIntensity: 0.5, roughness: 0.4 });
  const thinInk = sm('#6fa8ff', { roughness: 0.2, transparent: true, opacity: 0.9 });

  // ================= Mesa e caneta gigante =================
  world.sky.visible = true;
  const desk = R(60, 1, 40, 0.3, woodM, 0, -0.5, 0);
  const paper = R(30, 0.05, 15, 0.02, paperM, 0, 0.03, 1.5); paper.rotation.y = 0.08;
  for (let k = 0; k < 11; k++) { const l = B(29, 0.01, 0.06, lineM, 0, 0.065, -6 + k * 1.3, paper); l.position.set(0, 0.03, -6 + k * 1.3); }
  // caneta deitada (eixo x, ponta em -x)
  const pen = new THREE.Group(); pen.position.set(0, 0.95, -1.2); pen.scale.setScalar(2.1); scene.add(pen);
  const body = C(0.45, 0.45, 9, clear, 0.5, 0, 0, pen, 6); body.rotation.z = Math.PI / 2;
  const tubeIn = C(0.17, 0.17, 8.6, sm('#ffffff', { transparent: true, opacity: 0.4 }), 0.5, 0, 0, pen, 16); tubeIn.rotation.z = Math.PI / 2;
  const inkLong = C(0.15, 0.15, 6, inkM, -0.8, 0, 0, pen, 16); inkLong.rotation.z = Math.PI / 2;
  const cone = C(0.42, 0.12, 1.3, sm('#e9eef2', { roughness: 0.3 }), -4.65, 0, 0, pen, 24); cone.rotation.z = -Math.PI / 2;
  const tipM = C(0.11, 0.05, 0.5, brass, -5.5, 0, 0, pen, 16); tipM.rotation.z = -Math.PI / 2;
  Sph(0.05, steel, -5.77, 0, 0, pen);
  C(0.46, 0.46, 0.7, capBlue, 5.3, 0, 0, pen, 24).rotation.z = Math.PI / 2;   // tampinha de trás
  const bodyHole = mesh(new THREE.CircleGeometry(0.07, 16), dark, pen); bodyHole.position.set(3.6, 0.4, 0.0); bodyHole.rotation.x = -Math.PI / 2;
  world.blob(24, 3.2, scene, 0, 0.07, -1.2, 0.7);
  // tampa em pé
  const cap = new THREE.Group(); cap.position.set(3.2, 0.06, 3.6); scene.add(cap);
  const capBody = new THREE.Group(); cap.add(capBody);
  C(0.55, 0.6, 2.6, capBlue, 0, 1.3, 0, capBody, 32);
  C(0.35, 0.55, 0.5, capBlue, 0, 2.85, 0, capBody, 32);
  const capHoleRing = mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 20), sm('#173d93'), capBody); capHoleRing.position.y = 3.11; capHoleRing.rotation.x = Math.PI / 2;
  const capHole = mesh(new THREE.CircleGeometry(0.13, 20), dark, capBody); capHole.position.y = 3.105; capHole.rotation.x = -Math.PI / 2;
  const clip = R(0.22, 2.2, 0.12, 0.05, capBlue, 0, 1.75, 0.68, capBody);
  R(0.24, 0.15, 0.35, 0.05, capBlue, 0, 2.85, 0.55, capBody);
  world.blob(1.6, 1.6, scene, 3.2, 0.08, 3.6, 0.8);
  const capGlow = new THREE.PointLight('#ffd21f', 0, 3); capGlow.position.set(0, 3.6, 0); capBody.add(capGlow);
  // Tim na mesa
  const tim = makeTim(THREE, world, 1.0); tim.g.position.set(-8, 0.06, 2.8); tim.g.rotation.y = 0.35;
  const timBlob = world.blob(1.1, 1.1, scene, -8, 0.08, 2.8);

  // ================= Macro da ponta =================
  const O = new THREE.Vector3(70, 0, 0);
  const macro = new THREE.Group(); macro.position.copy(O); scene.add(macro);
  R(40, 0.4, 30, 0.1, paperM, 0, -0.2, 0, macro);
  for (let k = 0; k < 6; k++) B(40, 0.02, 0.12, lineM, 0, 0.01, -8 + k * 3.2, macro);
  const tipG = new THREE.Group(); tipG.position.set(0, 2.1, 0); tipG.rotation.z = -0.35; macro.add(tipG);
  // soquete de latão em corte (metade de trás fechada)
  C(1.75, 1.08, 5, brass, 0, 3.1, 0, tipG, 48);
  C(2.6, 1.75, 3.2, sm('#e9eef2', { roughness: 0.3 }), 0, 7.2, 0, tipG, 48);
  const lipL = R(0.35, 0.5, 2.6, 0.08, brass, -1.05, 0.55, -0.0, tipG); lipL.visible = false;
  const chanInk = C(0.95, 0.95, 0.06, inkM, 0, 0.62, 0, tipG, 32);
  const feed = chanInk;
  const sphere = new THREE.Group(); sphere.position.set(0, 0, 0); tipG.add(sphere);
  const ballM = Sph(1, steel, 0, 0, 0, sphere);
  const ballStripe = mesh(new THREE.TorusGeometry(1.005, 0.06, 8, 48), sm('#1e3fa8', { roughness: 0.25 }), sphere);
  const ballDots = [0, 1, 2, 3, 4, 5].map((k) => { const d = Sph(0.12, inkM, Math.cos(k) * 0.98, Math.sin(k * 1.3) * 0.2, Math.sin(k) * 0.98, sphere); return d; });
  // linha de tinta no papel
  const trail = R(1, 0.05, 0.7, 0.02, inkM, 0, 0.03, 0, macro);
  // manchas de tinta rala
  const blots = [0, 1, 2, 3].map((k) => { const b = mesh(new THREE.CircleGeometry(1, 28), thinInk, macro); b.rotation.x = -Math.PI / 2; b.position.set(-1.2 + k * 1.1, 0.03 + k * 0.002, 0.6 + Math.sin(k * 2) * 0.8); return b; });
  const drops = [0, 1, 2].map(() => Sph(0.22, thinInk, 0, 0, 0, macro));
  // alfinete pra comparar
  const pin = new THREE.Group(); pin.position.set(-3.4, 0, 0.8); pin.rotation.z = -0.22; macro.add(pin);
  C(0.08, 0.04, 7, steel, 0, 4.1, 0, pin, 12); Sph(0.85, sm('#e53935', { roughness: 0.3 }), 0, 7.6, 0, pin);
  world.blob(3, 3, macro, 0, 0.04, 0, 0.6);

  // ================= Caneta vertical (corte): vácuo e respiro =================
  const P = new THREE.Vector3(-70, 0, 0);
  const vset = new THREE.Group(); vset.position.copy(P); scene.add(vset);
  R(30, 0.4, 24, 0.1, paperM, 0, -0.2, 0, vset);
  const vpen = new THREE.Group(); vpen.position.set(0, 0, 0); vset.add(vpen);
  const VH = 11;
  const vbody = C(1.15, 1.15, VH, clear, 0, 1.6 + VH / 2, 0, vpen, 6);
  C(1.1, 0.3, 1.4, sm('#e9eef2', { roughness: 0.3 }), 0, 0.9, 0, vpen, 24);
  C(0.3, 0.12, 0.4, brass, 0, 0.2, 0, vpen, 16); Sph(0.12, steel, 0, 0.05, 0, vpen);
  C(0.62, 0.62, VH - 0.4, sm('#ffffff', { transparent: true, opacity: 0.35, side: DS, depthWrite: false }), 0, 1.6 + VH / 2, 0, vpen, 24, true);
  const vInk = C(0.56, 0.56, 1, inkM, 0, 0, 0, vpen, 24);
  const vac = C(0.57, 0.57, 1, vacM, 0, 0, 0, vpen, 24);
  const vTop = C(1.17, 1.17, 0.8, capBlue, 0, 1.6 + VH + 0.4, 0, vpen, 24);
  const vHole = mesh(new THREE.CircleGeometry(0.22, 20), dark, vpen); vHole.position.set(0, 1.6 + VH - 0.8, 1.0); vHole.visible = false;
  const holeRing = mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), sm('#ffd21f', { emissive: '#ffd21f', emissiveIntensity: 0.6 }), vpen); holeRing.position.set(0, 1.6 + VH - 0.8, 1.02);
  const air = Array.from({ length: 26 }, () => Sph(0.13, airM, 0, 0, 0, vpen));
  const vTim = makeTim(THREE, world, 1.3); vset.add(vTim.g); vTim.g.position.set(3.4, 0, 1.6); vTim.g.rotation.y = -0.5;
  world.blob(1.5, 1.5, vset, 3.4, 0.03, 1.6);
  world.blob(3.4, 3.4, vset, 0, 0.03, 0, 0.6);

  // ================= Garganta (diagrama) =================
  const G = new THREE.Vector3(0, 0, -70);
  const gset = new THREE.Group(); gset.position.copy(G); scene.add(gset);
  R(30, 0.4, 20, 0.1, sm('#f3e6ea', { roughness: 0.9 }), 0, -0.2, 0, gset);
  const throat = new THREE.Group(); gset.add(throat);
  const pipe = C(1.5, 1.5, 14, sm('#ffb3c1', { transparent: true, opacity: 0.3, roughness: 0.2, side: DS, depthWrite: false }), 0, 2.2, 0, throat, 40, true);
  pipe.rotation.z = Math.PI / 2;
  [-7, 7].forEach((x) => { const r = mesh(new THREE.TorusGeometry(1.5, 0.12, 10, 40), sm('#ff8fa6', { roughness: 0.4 }), throat); r.position.set(x, 2.2, 0); r.rotation.y = Math.PI / 2; });
  for (let k = -6; k <= 6; k += 1.5) { const r = mesh(new THREE.TorusGeometry(1.52, 0.06, 8, 40), sm('#ff9fb3', { transparent: true, opacity: 0.6 }), throat); r.position.set(k, 2.2, 0); r.rotation.y = Math.PI / 2; }
  // tampa entalada (deitada no eixo do tubo, topo virado pro fluxo)
  const gcap = new THREE.Group(); gcap.position.set(0, 2.2, 0); gcap.rotation.z = Math.PI / 2; gset.add(gcap);
  C(1.38, 1.38, 2.2, capBlue, 0, 0, 0, gcap, 36);
  C(1.0, 1.38, 0.4, capBlue, 0, 1.3, 0, gcap, 36);
  const gHole = C(0.32, 0.32, 0.1, dark, 0, 1.52, 0, gcap, 20);
  const gRing = mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 24), sm('#ffd21f', { emissive: '#ffd21f', emissiveIntensity: 0.5 }), gcap); gRing.position.y = 1.53; gRing.rotation.x = Math.PI / 2;
  const blockGlow = new THREE.PointLight('#ff1744', 0, 8); blockGlow.position.set(2.5, 2.2, 0); gset.add(blockGlow);
  const gAir = Array.from({ length: 40 }, () => Sph(0.16, airM, 0, 0, 0, gset));
  const kid = makeTim(THREE, world, 0.85); gset.add(kid.g); kid.g.position.set(-4.5, 0, 4.2);
  const helper = makeTim(THREE, world, 1.15); gset.add(helper.g);
  world.blob(1.2, 1.2, gset, -4.5, 0.03, 4.2);
  const kidCap = new THREE.Group(); kid.g.add(kidCap);
  C(0.12, 0.13, 0.5, capBlue, 0, 0, 0, kidCap, 16); C(0.08, 0.12, 0.12, capBlue, 0, 0.3, 0, kidCap, 16);

  // ================= Rótulos =================
  const A = (p, parent = scene) => { const o = new THREE.Object3D(); o.position.set(...p); parent.add(o); return o; };
  world.pill('FURINHO', A([3.2, 3.9, 3.6]), at(0, 0.15), at(0, 0.6));
  world.concept('SALVA VIDAS', A([3.2, 4.8, 3.6]), at(0, 0.62), at(1));
  world.pill('CANETA', A([-6, 3.2, -1.2]), at(1, 0.3), at(2));
  world.pill('ESFERA', A([1.6, 3.3, 0], macro), at(2, 0.55), at(3));
  world.concept('≈ ALFINETE', A([-2.0, 9.4, 0.8], macro), at(2, 0.25), at(2, 0.55));
  world.concept('ROLINHO', A([0, 6.2, 0], macro), at(3, 0.45), at(4));
  world.pill('TINTA RALA', A([-1.5, 3.8, 1.5], macro), at(4, 0.08), at(4, 0.42));
  world.concept('MANCHA!', A([-1, 2.0, 2.2], macro), at(4, 0.2), at(4, 0.48));
  world.concept('GROSSA', A([0, 6.2, 0], macro), at(4, 0.55), at(5));
  world.concept('VÁCUO', A([1.3, 1.6 + VH - 1.2, 0], vset), at(5, 0.45), at(6));
  world.pill('TRAVOU', A([2.4, 4.0, 0], vset), at(5, 0.7), at(6));
  world.pill('FURINHO', A([2.4, 1.6 + VH - 0.4, 1], vset), at(6, 0.25), at(7));
  world.concept('AR ENTRA', A([-1.2, 1.6 + VH + 1.2, 0], vset), at(6, 0.5), at(7));
  world.concept('DE CABEÇA PRA BAIXO', A([0, 15.5, 0], vset), at(7, 0.12), at(7, 0.6));
  world.pill('SEM GRAVIDADE', A([2.4, 6.0, 0], vset), at(7, 0.6), at(8));
  world.pill('TAMPA', A([-4.5, 3.0, 4.2], gset), at(8, 0.15), at(8, 0.55));
  world.concept('CUIDADO!', A([-4.5, 4.0, 4.2], gset), at(8, 0.55), at(9));
  world.pill('GARGANTA', A([-5.5, 4.4, 0], gset), at(9, 0.1), at(10));
  world.concept('SEM AR', A([0, 5.2, 0], gset), at(9, 0.55), at(10));
  world.concept('8 L/min', A([0, 5.4, 0], gset), at(10, 0.45), at(11));
  world.pill('REGRA INTERNACIONAL', A([0, 4.3, 0], gset), at(10, 0.12), at(11));
  world.pill('FURINHO NO TOPO', A([3.2, 4.4, 3.6]), at(11, 0.2), at(11, 0.6));
  world.concept('RESPIRA', A([-1.5, 5.0, 2], gset), at(11, 0.62), at(12));
  world.pill('TIM TIM', A([-9.0, 3.0, 2.8]), at(12, 0.3), at(13));
  world.pill('APRENDI', A([-7.0, 2.6, 2.8]), at(12, 0.62), at(13));
  world.pill('ESFEROGRÁFICA', A([-6, 3.2, -1.2]), at(13, 0.25), at(14));

  // ================= Câmera =================
  const camAt = (t) => {
    const s = seg(t), f = fr(t);
    const L = (a, b) => a.map((v, i) => v + (b[i] - v) * f);
    const w = (o) => (p) => [p[0] + o.x, p[1] + o.y, p[2] + o.z];
    const m = w(O), v = w(P), g = w(G);
    switch (s) {
      case 0: return [L([5.6, 4.6, 8.2], [4.6, 4.2, 6.8]), [3.2, 2.6, 3.6]];
      case 1: case 13: return [L([-18.5, 5.2, 11], [-17.5, 4.8, 9.8]), [-9.5, 1.4, -0.6]];
      case 2: return [L(m([-1.0, 6.0, 15]), m([-0.6, 5.6, 13.5])), m([-0.6, 4.2, 0])];
      case 3: case 4: return [L(m([3.2, 5.2, 11]), m([2.6, 5.0, 10])), m([0.4, 2.6, 0])];
      case 5: case 6: return [L(v([4.5, 12.5, 14]), v([3.8, 11.5, 12.5])), v([0, 8.5, 0])];
      case 7: return [L(v([5, 8, 17]), v([4.2, 7.8, 15])), v([0, 7.0, 0])];
      case 8: return [L(g([-3.0, 2.2, 9.0]), g([-3.4, 2.1, 8.0])), g([-4.5, 1.5, 4.2])];
      case 9: case 10: return [L(g([4.5, 6.5, 13]), g([3.6, 6.0, 11.5])), g([0, 2.6, 0])];
      case 11: return f < 0.6 ? [L([5.4, 4.8, 7.6], [4.4, 4.4, 6.4]), [3.2, 2.8, 3.6]] : [g([2.5, 4.5, 12]), g([-1.5, 2.4, 2])];
      case 12: return [L([-4.6, 3.4, 10], [-5.2, 3.2, 9]), [-8, 1.6, 2.2]];
      default: return [[0, 6, 12], [0, 1, 0]];
    }
  };

  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t);
      // tampa: gira devagar e brilha nos momentos-chave
      capBody.rotation.y = t * 0.35;
      capGlow.intensity = (s === 0 && f > 0.1) || s === 11 ? 3 + Math.sin(t * 6) * 1.5 : 0;
      cap.position.y = 0.06 + (s === 0 || s === 11 ? Math.abs(Math.sin(t * 2)) * 0.12 : 0);
      tim.g.visible = timBlob.visible = s === 0 || s === 1 || s === 11 || s >= 12;
      tim.pose(t, s === 0 ? 'point' : s === 12 ? (f < 0.55 ? 'point' : 'cheer') : 'wave');

      // ---- macro da ponta ----
      const writing = s === 3 || (s === 4 && f > 0.5);
      const spin = s === 3 ? t * 2.4 : s === 4 && f > 0.5 ? t * 2.4 : s === 2 ? t * 0.6 : 0;
      sphere.rotation.z = -spin;
      const trailLen = s === 3 ? 0.5 + smooth(f) * 12 : s === 4 ? (f < 0.5 ? 0 : 0.5 + smooth((f - 0.5) / 0.45) * 11) : 0;
      trail.visible = trailLen > 0.05; trail.scale.x = Math.max(0.01, trailLen); trail.position.x = -trailLen / 2 - 0.3;
      macro.children.forEach(() => {});
      tipG.position.x = s === 3 ? smooth(f) * 0 : 0;
      const thin = s === 4 && f < 0.5;
      chanInk.material = thin ? thinInk : inkM; feed.material = thin ? thinInk : inkM;
      blots.forEach((b, k) => { const g0 = s === 4 ? smooth((f - 0.08 - k * 0.07) / 0.15) * (f < 0.5 ? 1 : 0) : 0; b.visible = g0 > 0.01; b.scale.setScalar(0.4 + g0 * (0.9 + (k % 2) * 0.4)); });
      drops.forEach((d, k) => { const life = ((t * 1.3 + k / 3) % 1); d.visible = thin; d.position.set(0.3 - k * 0.5, 1.0 - life * 1.0, 0.7 - k * 0.2); d.scale.set(1, 1.3 + life * 0.6, 1); });
      ballDots.forEach((d) => (d.visible = writing));
      throat.visible = s >= 9;

      // ---- caneta vertical ----
      const flip = s === 7 ? smooth(f / 0.25) : 0;
      vpen.rotation.z = flip * Math.PI; vpen.position.y = flip * (1.6 + VH + 0.9) ;
      const holeOpen = s >= 6;
      vHole.visible = holeOpen && s <= 7; holeRing.visible = s === 6;
      // nível da tinta (local, a partir de y=1.6)
      let level = 7.5;
      if (s === 5) level = 7.5 - smooth(f / 0.4) * 1.2;  // desce um pouco e trava
      if (s === 6) level = 6.3 - smooth((f - 0.35) / 0.6) * 2.5;
      if (s === 7) level = 3.8;
      const base = 1.6 + 0.3;
      let inkBottom = base, inkTop = base + level;
      if (s === 7 && flip > 0.5) { const slide = smooth((f - 0.3) / 0.35) * 3.0; inkBottom = base + slide; inkTop = base + level + slide; }
      vInk.scale.y = inkTop - inkBottom; vInk.position.y = (inkTop + inkBottom) / 2;
      const vacTop = 1.6 + VH - 0.25;
      vac.visible = s === 5 && f > 0.25; vac.scale.y = Math.max(0.01, vacTop - inkTop); vac.position.y = (vacTop + inkTop) / 2;
      vacM.emissiveIntensity = s === 5 ? 0.4 + 0.3 * Math.sin(t * 8) : 0;
      air.forEach((a, k) => {
        const life = ((t * 0.7 + k / air.length) % 1);
        a.visible = s === 6 && f > 0.15;
        const hy = 1.6 + VH - 0.8;
        if (life < 0.3) { const q = life / 0.3; a.position.set(Math.sin(k) * 0.2, hy, 2.2 - q * 2.2); }
        else { const q = (life - 0.3) / 0.7; a.position.set(Math.sin(k * 1.7) * 0.35, hy - q * Math.max(0.2, hy - inkTop - 0.3), Math.cos(k * 1.3) * 0.35); }
      });
      vTim.pose(t, s === 5 ? (f > 0.6 ? 'scared' : 'point') : s === 6 ? (f > 0.6 ? 'cheer' : 'point') : 'scared');

      // ---- garganta ----
      const capIn = s === 9 ? smooth(f / 0.35) : s >= 10 ? 1 : 0;
      gcap.position.x = 7.5 - capIn * 7.5; gcap.visible = s >= 9 && s <= 11;
      const hasHole = s >= 10;
      gHole.visible = hasHole; gRing.visible = hasHole;
      blockGlow.intensity = s === 9 && f > 0.4 ? 6 + Math.sin(t * 10) * 3 : 0;
      gAir.forEach((a, k) => {
        const life = ((t * (hasHole ? 0.45 : 0.6) + k / gAir.length) % 1);
        a.visible = s >= 9 && s <= 11;
        const yy = 2.2 + Math.sin(k * 2.1) * 0.9, zz = Math.cos(k * 1.7) * 0.9;
        let x = -7 + life * 14;
        if (gcap.visible && !hasHole && capIn > 0.9) x = Math.min(x, -1.6 - (k % 6) * 0.35);
        if (gcap.visible && hasHole && capIn > 0.9 && x > -1.6 && x < 1.6) { a.position.set(x, 2.2 + Math.sin(k) * 0.12, Math.cos(k) * 0.12); a.scale.setScalar(0.6); return; }
        a.position.set(x, yy, zz); a.scale.setScalar(1);
      });
      kid.g.visible = s === 8 || s === 11;
      kid.pose(t, s === 8 ? 'idle' : 'cheer');
      kidCap.visible = s === 8;
      if (s === 8) { kid.armR.rotation.set(-2.3, 0, 0.35); kidCap.position.set(0.12, 1.45, 0.42); kidCap.rotation.x = 1.2; }
      helper.g.visible = s === 11 && f > 0.6;
      helper.g.position.set(-1.6 + (1 - smooth((f - 0.6) / 0.25)) * 3, 0, 4.0); helper.g.rotation.y = -1.2;
      helper.pose(t, f < 0.85 ? 'walk' : 'wave');

      // ---- câmera ----
      const [cp, cl] = camAt(t);
      world.camera.position.set(cp[0] + Math.sin(t * 0.9) * 0.03, cp[1] + Math.sin(t * 1.3) * 0.02, cp[2]);
      world.camera.lookAt(...cl);
      world.camera.fov = 50; world.camera.updateProjectionMatrix();
    },
  };
}
