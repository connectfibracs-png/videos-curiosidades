// 008 — Água-viva imortal: "Todo ser vivo nasce, cresce, envelhece e morre. Quase todo."
import { smooth, clamp01, makeTim } from '/engine/lib.js';

export const fx = 'env';
export const ssaa = 1.5;
export const rboxSeg = 6;
export const shadowRes = 4096;
const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Todo ser vivo nasce, cresce, envelhece e morre. Quase todo.', ['quase', 'todo']],
  ['Você é uma água-viva imortal.', ['imortal']],
  ['Você é menor que uma unha: uns 4 milímetros, quase transparente, com uma barriguinha vermelha no meio.', ['4', 'milímetros']],
  ['Você começou a vida grudada numa pedra, no fundo do mar. Um tubinho com tentáculos. Esse é o seu pólipo.', ['pólipo']],
  ['Desse tubinho brotou um pedacinho, que se soltou e saiu nadando. Essa é a sua medusa.', ['medusa']],
  ['Até aqui, nada de especial. Toda água-viva faz isso.'],
  ['Mas quando você fica velha, doente ou passa fome, você não morre. Você afunda.', ['não', 'morre']],
  ['Encolhe os tentáculos, vira uma bolinha, e gruda no fundo de novo.', ['bolinha']],
  ['E aí acontece o impossível: as suas células mudam de função. A que era de um tipo vira de outro. Essa é a sua transformação.', ['transformação']],
  ['Em poucos dias, você é um pólipo de novo. E desse pólipo saem várias novas águas-vivas, iguaizinhas a você.', ['iguaizinhas']],
  ['Um cientista no Japão viu uma de vocês fazer isso 10 vezes em dois anos.', ['10', 'vezes']],
  ['Mas imortal não quer dizer invencível. Um peixe ainda pode te comer.', ['invencível']],
  ['Se você já sabia, comenta TIM TIM. Se não sabia, comenta APRENDI.', ['tim', 'aprendi']],
  ['Você é uma água-viva imortal. Quando chega o fim… você volta pro começo.', ['começo']],
];
export const ctaAfter = 7;
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mesh, smooth: sm } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG, seg = (t) => Math.floor(S(t)), fr = (t) => S(t) - seg(t);
  const R = (w, h, d, r, m, x, y, z, p = scene) => world.rbox(w, h, d, r, m, p, x, y, z);
  const B = (w, h, d, m, x, y, z, p = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  const C = (rt, rb, h, m, x, y, z, p = scene, n = 20) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, n), m, p); c.position.set(x, y, z); return c; };
  const Sph = (r, m, x, y, z, p = scene, a = 24, b = 16) => { const s = mesh(new THREE.SphereGeometry(r, a, b), m, p); s.position.set(x, y, z); return s; };
  const DS = THREE.DoubleSide;
  const L = (a, b, k) => a + (b - a) * k;

  // ================= Fundo do mar =================
  // céu vira água: gradiente azul (claro em cima, escuro embaixo)
  {
    const geo = world.sky.geometry, p = geo.attributes.position, col = geo.attributes.color;
    const top = new THREE.Color('#5cc8f0'), mid = new THREE.Color('#1677ad'), bot = new THREE.Color('#06324f');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 200;
      const c = y > 0 ? mid.clone().lerp(top, Math.pow(y, 0.7)) : mid.clone().lerp(bot, Math.min(1, -y * 3));
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  }
  scene.fog = new THREE.Fog('#1a6f9e', 22, 80);
  scene.traverse((o) => { if (o.isHemisphereLight) { o.color.set('#cdeeff'); o.groundColor.set('#3a6f8a'); o.intensity = 1.5; } });
  world.sun.color.set('#e3f6ff'); world.sun.intensity = 2.2;

  const sandM = sm('#e8d4a2', { roughness: 0.9 }), rockM = world.mat('#7d7a74'), rock2M = world.mat('#8f8a80');
  R(140, 1, 140, 0.3, sandM, 0, -0.5, 0);
  // pedra central
  const rock = new THREE.Group(); scene.add(rock);
  const r1 = mesh(new THREE.DodecahedronGeometry(1.8, 1), rockM, rock); r1.position.set(0, 1.0, 0); r1.scale.set(1.25, 0.7, 1.1);
  const r2 = mesh(new THREE.DodecahedronGeometry(1.1, 1), rock2M, rock); r2.position.set(-1.9, 0.5, 0.6); r2.scale.y = 0.7;
  const r3 = mesh(new THREE.DodecahedronGeometry(0.9, 1), rock2M, rock); r3.position.set(1.8, 0.4, 0.9); r3.scale.y = 0.6;
  const ROCKTOP = 2.2;
  world.blob(7, 5, scene, 0, 0.02, 0, 0.5);
  // pedrinhas, algas e corais no fundo
  const pebM = world.mat('#b9a98a');
  for (let k = 0; k < 26; k++) {
    const a = k * 2.399, d = 5 + (k % 7) * 1.6;
    const pb = mesh(new THREE.DodecahedronGeometry(0.25 + (k % 3) * 0.12, 0), pebM); pb.position.set(Math.cos(a) * d, 0.08, Math.sin(a) * d - 2); pb.scale.y = 0.5;
  }
  const weeds = [];
  const weedM = world.mat('#2e9e5b'), weed2M = world.mat('#57c27a');
  [[-7, -5], [-8.5, -3], [-6, -9], [7.5, -4], [8.8, -7], [6, -10], [-10, -8], [10.5, -2], [-4.5, -12], [3.5, -13]].forEach(([x, z], i) => {
    const root = new THREE.Group(); root.position.set(x, 0, z); scene.add(root);
    let p = root; const parts = [];
    const n = 5 + (i % 3);
    for (let k = 0; k < n; k++) {
      const g = new THREE.Group(); g.position.y = k ? 0.9 : 0; p.add(g);
      const c = mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.0, 6), k % 2 ? weedM : weed2M, g); c.position.y = 0.45;
      const lf = mesh(new THREE.ConeGeometry(0.22, 0.7, 4), weed2M, g); lf.position.set(0.25, 0.5, 0); lf.rotation.z = -0.9;
      parts.push(g); p = g;
    }
    weeds.push({ parts, ph: i * 1.3 });
  });
  const coralCols = ['#ff7a8a', '#ffb74d', '#ba68c8', '#4dd0e1', '#ff8a65'];
  [[-5, -2.5], [5.2, -2], [-3.2, -6.5], [4, -7.5], [-9, -1], [9.5, 0.5], [0.5, -9]].forEach(([x, z], i) => {
    const m = sm(coralCols[i % coralCols.length], { roughness: 0.6 });
    const base = new THREE.Group(); base.position.set(x, 0, z); scene.add(base);
    for (let k = 0; k < 4; k++) {
      const br = mesh(new THREE.CapsuleGeometry(0.16, 0.9 + (k % 2) * 0.5, 4, 8), m, base);
      br.position.set(Math.cos(k * 1.7) * 0.3, 0.6, Math.sin(k * 1.7) * 0.3); br.rotation.set(Math.sin(k) * 0.5, 0, Math.cos(k * 2) * 0.5);
      Sph(0.2, m, 0, 0.6 + (k % 2) * 0.25, 0, br, 10, 8);
    }
  });
  // raios de sol atravessando a água
  const rayM = new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: DS, fog: false });
  const rays = [[-6, -6, 0.18], [-1, -9, 0.1], [4, -5, 0.22], [9, -10, 0.15], [-11, -12, 0.12], [1.5, 2, 0.16]].map(([x, z, tilt], i) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.6 + (i % 3) * 0.6, 44, 16, 1, true), rayM); r.position.set(x, 20, z); r.rotation.z = tilt; scene.add(r); return r;
  });
  // bolhas
  const bubM = sm('#e9fbff', { transparent: true, opacity: 0.55, roughness: 0.05, emissive: '#bdf2ff', emissiveIntensity: 0.3, depthWrite: false });
  const bubbles = Array.from({ length: 36 }, (_, k) => { const b = Sph(0.07 + (k % 4) * 0.035, bubM, 0, 0, 0, scene, 10, 8); b.castShadow = false; return { b, x: Math.sin(k * 12.9) * 9, z: -2 - (k * 7.3 % 10), sp: 0.8 + (k % 5) * 0.25, off: k * 3.7 }; });

  // ================= Água-viva =================
  const makeJelly = (Rb, { bell = '#cfefff', glow = '#7fd8ff', stomach = true, tentN = 22, segN = 8, tentLen = 4.4, arms = true } = {}) => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const bellM = sm(bell, { transparent: true, opacity: 0.5, emissive: glow, emissiveIntensity: 0.45, roughness: 0.15, side: DS, depthWrite: false });
    const innerM = sm('#ffffff', { transparent: true, opacity: 0.18, emissive: glow, emissiveIntensity: 0.3, roughness: 0.2, side: DS, depthWrite: false });
    const rimM = sm('#e9fbff', { emissive: glow, emissiveIntensity: 0.9, roughness: 0.3 });
    const tentM = sm('#e9fbff', { transparent: true, opacity: 0.75, emissive: glow, emissiveIntensity: 0.6, roughness: 0.3 });
    const TH = Math.PI * 0.56, yRim = Rb * Math.cos(TH), rRim = Rb * Math.sin(TH);
    const bellG = new THREE.Group(); body.add(bellG);
    const bellMesh = mesh(new THREE.SphereGeometry(Rb, 48, 24, 0, Math.PI * 2, 0, TH), bellM, bellG); bellMesh.castShadow = false; bellMesh.renderOrder = 3;
    const inner = mesh(new THREE.SphereGeometry(Rb * 0.86, 40, 20, 0, Math.PI * 2, 0, TH), innerM, bellG); inner.castShadow = false; inner.renderOrder = 2;
    const rim = mesh(new THREE.TorusGeometry(rRim, Rb * 0.035, 8, 64), rimM, bellG); rim.rotation.x = Math.PI / 2; rim.position.y = yRim;
    // 4 canais radiais (fitinhas na cúpula)
    for (let k = 0; k < 4; k++) {
      const c = mesh(new THREE.TorusGeometry(Rb * 0.97, Rb * 0.014, 4, 32, TH * 0.95), rimM, bellG); c.castShadow = false;
      c.rotation.set(0, k * Math.PI / 2, Math.PI / 2 - TH * 0.95);
      c.rotation.order = 'YXZ';
    }
    let stomachG = null, stomachM = null;
    if (stomach) {
      stomachG = new THREE.Group(); stomachG.position.y = Rb * 0.08; bellG.add(stomachG);
      stomachM = sm('#e53935', { emissive: '#ff1744', emissiveIntensity: 0.45, roughness: 0.35 });
      const st = Sph(Rb * 0.3, stomachM, 0, 0, 0, stomachG); st.scale.set(1, 0.85, 1); st.castShadow = false;
      for (let k = 0; k < 4; k++) { const lb = Sph(Rb * 0.13, stomachM, Math.cos(k * Math.PI / 2) * Rb * 0.28, -Rb * 0.08, Math.sin(k * Math.PI / 2) * Rb * 0.28, stomachG, 12, 10); lb.castShadow = false; }
    }
    const chain = (parent, n, len, rad, m, x, z, a, splay) => {
      const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = -a; parent.add(root);
      const segs = []; let p = root; const sl = len / n;
      for (let k = 0; k < n; k++) {
        const sg = new THREE.Group(); sg.position.y = k ? -sl : 0; p.add(sg);
        const c = mesh(new THREE.CylinderGeometry(rad * (1 - k / n * 0.65), rad * (1 - (k + 1) / n * 0.65), sl * 1.06, 6), m, sg); c.position.y = -sl / 2; c.castShadow = false;
        segs.push(sg); p = sg;
      }
      return { segs, splay, ph: a * 3.1 };
    };
    const tentG = new THREE.Group(); tentG.position.y = yRim; bellG.add(tentG);
    const tents = Array.from({ length: tentN }, (_, k) => { const a = k / tentN * Math.PI * 2; return chain(tentG, segN, tentLen * Rb / 1.6 * (0.8 + 0.2 * Math.sin(k * 5.1)), Rb * 0.03, tentM, Math.cos(a) * rRim * 0.96, Math.sin(a) * rRim * 0.96, a, 0.12); });
    const armM = sm('#ffd0d0', { transparent: true, opacity: 0.8, emissive: '#ff8a80', emissiveIntensity: 0.35, roughness: 0.3 });
    const arms4 = arms ? Array.from({ length: 4 }, (_, k) => { const a = k / 4 * Math.PI * 2 + 0.4; return chain(tentG, 5, Rb * 1.1, Rb * 0.07, armM, Math.cos(a) * Rb * 0.15, Math.sin(a) * Rb * 0.15, a, 0.05); }) : [];
    const cystM = sm('#f3a6a0', { roughness: 0.5, emissive: '#ff8a80', emissiveIntensity: 0.15 });
    const cyst = Sph(Rb * 0.45, cystM, 0, 0, 0, g); cyst.scale.setScalar(0.001);
    const base = { bell: bellM.color.clone(), glow: bellM.emissive.clone() };
    const grey = new THREE.Color('#9aa3a8');
    return {
      g, Rb, tents,
      update(t, { tent = 1, ball = 0, dim = 0, pulse = 1, amp = 1 } = {}) {
        const c = Math.pow(Math.max(0, Math.sin(t * 2.6 + Rb)), 2) * pulse * (1 - dim * 0.7);
        const sb = 1 - 0.75 * ball;
        bellG.scale.set(sb * (1 - 0.12 * c), sb * (1 + 0.1 * c), sb * (1 - 0.12 * c));
        bellM.opacity = 0.5 * (1 - ball * 0.85); innerM.opacity = 0.18 * (1 - ball);
        bellM.color.copy(base.bell).lerp(grey, dim); bellM.emissive.copy(base.glow).lerp(grey, dim);
        bellM.emissiveIntensity = 0.45 * (1 - dim * 0.8); rimM.emissiveIntensity = 0.9 * (1 - dim * 0.8); tentM.emissiveIntensity = 0.6 * (1 - dim * 0.8);
        if (stomachM) stomachM.emissiveIntensity = 0.45 * (1 - dim * 0.7);
        const ts = Math.max(0.001, tent * (1 - ball));
        tentG.scale.set(Math.max(0.3, ts), ts, Math.max(0.3, ts));
        tentG.visible = ts > 0.01;
        const A = 0.16 * amp * (1 - dim * 0.6);
        [...tents, ...arms4].forEach((ch) => ch.segs.forEach((sg, k) => {
          sg.rotation.z = (k === 0 ? ch.splay + c * 0.25 : 0) + Math.sin(t * 1.7 - k * 0.7 + ch.ph) * A;
          sg.rotation.x = Math.cos(t * 1.3 - k * 0.6 + ch.ph) * A * 0.5;
        }));
        cyst.scale.setScalar(Math.max(0.001, smooth((ball - 0.4) / 0.6)));
      },
    };
  };

  // ================= Pólipo =================
  const polypM = sm('#f8c6d4', { roughness: 0.45, emissive: '#ff9fb8', emissiveIntensity: 0.15 });
  const stalkM = sm('#d9a38f', { roughness: 0.6 });
  const makePolyp = (x, y, z, s, lean = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = lean; scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    C(0.09, 0.12, 1.8, stalkM, 0, 0.9, 0, inner, 10);
    for (let k = 0; k < 4; k++) { const rg = mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 14), stalkM, inner); rg.rotation.x = Math.PI / 2; rg.position.y = 0.3 + k * 0.35; }
    const head = new THREE.Group(); head.position.y = 1.85; inner.add(head);
    const hd = Sph(0.26, polypM, 0, 0.12, 0, head, 16, 12); hd.scale.set(1, 1.5, 1);
    const cone = mesh(new THREE.ConeGeometry(0.14, 0.3, 10), polypM, head); cone.position.y = 0.55;
    const crown = Array.from({ length: 12 }, (_, k) => {
      const a = k / 12 * Math.PI * 2;
      const pv = new THREE.Group(); pv.position.y = 0.3; pv.rotation.y = -a; head.add(pv);
      const arm = new THREE.Group(); pv.add(arm);
      const tc = mesh(new THREE.CylinderGeometry(0.035, 0.015, 0.75, 6), polypM, arm); tc.position.y = 0.37;
      Sph(0.04, polypM, 0, 0.75, 0, arm, 8, 6);
      return { arm, a };
    });
    return {
      g, inner, head, s,
      update(t, grow = 1) {
        const k = Math.max(0.001, grow);
        g.scale.setScalar(s * k); g.visible = grow > 0.01;
        crown.forEach(({ arm, a }) => { arm.rotation.z = -1.05 + Math.sin(t * 2 + a * 2) * 0.15; });
        inner.rotation.x = Math.sin(t * 0.8 + x) * 0.05;
      },
      headWorld() { const v = new THREE.Vector3(); head.getWorldPosition(v); return v; },
    };
  };
  const polyps = [makePolyp(0, ROCKTOP - 0.15, 0, 1.3), makePolyp(-1.0, ROCKTOP - 0.35, 0.5, 0.9, 0.35), makePolyp(1.05, ROCKTOP - 0.35, -0.2, 1.0, -0.3)];

  // jelly principal ("você"), clones e águas-vivas comuns
  const HOME = new THREE.Vector3(0, 7.2, 0);
  const me = makeJelly(1.6);
  const cloneT = [new THREE.Vector3(-2.8, 5.6, -1.2), new THREE.Vector3(2.9, 6.2, -1.0), new THREE.Vector3(0.6, 10.2, -2.4)];
  const clones = cloneT.map(() => makeJelly(1.6, { tentN: 14, segN: 6 }));
  const others = [
    { j: makeJelly(1.5, { bell: '#e6c8ff', glow: '#b388ff', stomach: false, tentN: 14, segN: 6, arms: false }), p: new THREE.Vector3(-4.2, 8.5, -5) },
    { j: makeJelly(1.3, { bell: '#ffd0e4', glow: '#ff80ab', stomach: false, tentN: 14, segN: 6, arms: false }), p: new THREE.Vector3(4.4, 9.6, -6) },
    { j: makeJelly(1.1, { bell: '#c8f5ff', glow: '#4dd0e1', stomach: false, tentN: 12, segN: 6, arms: false }), p: new THREE.Vector3(-1.2, 11.5, -8) },
  ];

  // células na bolinha (frase 9)
  const cellA = new THREE.Color('#ef5350'), cellB = new THREE.Color('#42a5f5');
  const cells = Array.from({ length: 30 }, (_, k) => {
    const yy = 1 - (k + 0.5) / 30 * 2, rr = Math.sqrt(1 - yy * yy), a = k * 2.39996;
    const m = sm('#ef5350', { roughness: 0.35, emissive: '#ef5350', emissiveIntensity: 0.25 });
    const c = mesh(new THREE.SphereGeometry(0.17, 14, 10), m); c.castShadow = false;
    return { c, m, d: new THREE.Vector3(Math.cos(a) * rr, yy, Math.sin(a) * rr), sw: k / 30 };
  });
  const CYSTY = ROCKTOP + 0.6;

  // ruler (frase 3): 4 mm = 3,2 unidades → 1 mm = 0,8
  const MM = 0.8;
  const ruler = new THREE.Group(); ruler.position.set(-MM * 2, HOME.y + 2.15, 0.4); scene.add(ruler);
  B(MM * 6, 0.35, 0.1, sm('#ffd21f'), MM * 3 - MM * 1, 0, 0, ruler);
  for (let k = 0; k <= 5; k++) B(0.05, k % 5 ? 0.18 : 0.3, 0.12, sm('#1d2433'), -MM + k * MM, -0.12, 0.02, ruler);
  const bracket = new THREE.Group(); ruler.add(bracket);
  B(MM * 4, 0.06, 0.12, sm('#e53935', { emissive: '#ff1744', emissiveIntensity: 0.4 }), MM * 1, -0.3, 0.05, bracket);

  // seta circular (frase 11: 10 vezes)
  const loopG = new THREE.Group(); loopG.position.copy(HOME).add(new THREE.Vector3(0, -0.6, 0.8)); scene.add(loopG);
  const arrowM = sm('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0.5 });
  mesh(new THREE.TorusGeometry(3.6, 0.13, 10, 80, Math.PI * 1.7), arrowM, loopG);
  const head = mesh(new THREE.ConeGeometry(0.4, 0.8, 12), arrowM, loopG); head.position.set(3.6, 0, 0); head.rotation.z = 0;

  // peixe (frase 12)
  const fish = new THREE.Group(); scene.add(fish);
  const fishM = sm('#ff8a3d', { roughness: 0.45 }), finM = sm('#ffb74d', { roughness: 0.5 });
  const fb = Sph(1, fishM, 0, 0, 0, fish, 24, 16); fb.scale.set(1.7, 1.05, 0.75);
  const stripeM = sm('#ffffff', { roughness: 0.5 });
  [-0.3, 0.5].forEach((x) => { const s = Sph(1.0, stripeM, x, 0, 0, fish, 20, 12); s.scale.set(0.15, 1.04, 0.76); });
  const tail = mesh(new THREE.ConeGeometry(0.8, 1.2, 4), finM, fish); tail.position.set(-2.1, 0, 0); tail.rotation.z = Math.PI / 2;
  const dors = mesh(new THREE.ConeGeometry(0.45, 0.8, 4), finM, fish); dors.position.set(-0.2, 1.05, 0); dors.scale.z = 0.3;
  [-1, 1].forEach((sz) => { Sph(0.22, sm('#ffffff'), 1.05, 0.35, 0.52 * sz, fish, 12, 10); Sph(0.11, sm('#111111'), 1.16, 0.36, 0.64 * sz, fish, 10, 8); });
  const mouth = Sph(0.28, sm('#5a1a10'), 1.62, -0.2, 0, fish, 12, 10); mouth.scale.set(0.5, 1, 1);
  fish.scale.setScalar(1.1);

  // ================= Tim mergulhador =================
  const tim = makeTim(THREE, world, 2.0); tim.g.position.set(-3.2, 0, 4.5); tim.g.rotation.y = 0.5;
  const glassM = sm('#9be7ff', { transparent: true, opacity: 0.55, roughness: 0.05, emissive: '#4fc3f7', emissiveIntensity: 0.2 });
  R(0.5, 0.22, 0.1, 0.05, glassM, 0, 0.04, 0.29, tim.head);
  R(0.56, 0.27, 0.06, 0.06, sm('#263238'), 0, 0.04, 0.24, tim.head);
  const tank = C(0.13, 0.13, 0.62, sm('#ffd21f', { roughness: 0.35 }), 0, 1.05, -0.33, tim.body, 14);
  C(0.05, 0.05, 0.1, sm('#90a4ae'), 0, 1.4, -0.33, tim.body, 8);
  const timBlob = world.blob(2, 2, scene, -3.2, 0.02, 4.5);
  const timBub = Array.from({ length: 6 }, (_, k) => { const b = Sph(0.05 + k % 3 * 0.02, bubM, 0, 0, 0, scene, 8, 6); b.castShadow = false; return b; });

  // ================= Rótulos =================
  const A = (p, parent = scene) => { const o = new THREE.Object3D(); o.position.set(...p); parent.add(o); return o; };
  const meTop = A([0, 2.4, 0], me.g);
  ['NASCE', 'CRESCE', 'ENVELHECE', 'MORRE'].forEach((w, k) => world.pill(w, A([1.2 - (k % 2) * 0.3, HOME.y + 3.6 - k * 1.25, 1.5]), at(0, 0.06 + k * 0.12), at(0, 0.66)));
  world.concept('QUASE TODO', A([0, HOME.y + 3.2, 0]), at(0, 0.68), at(1));
  world.pill('ÁGUA-VIVA IMORTAL', meTop, at(1, 0.2), at(2));
  world.concept('4 mm', A([MM * 1, 1.0, 0], ruler), at(2, 0.18), at(2, 0.55));
  world.pill('MENOR QUE UMA UNHA', A([0, -4.8, 0.5], me.g), at(2, 0.05), at(2, 0.45));
  world.pill('TRANSPARENTE', A([0.4, -3.2, 0.8], me.g), at(2, 0.5), at(2, 0.72));
  world.pill('BARRIGA VERMELHA', A([0, -1.4, 1.2], me.g), at(2, 0.72), at(3));
  world.pill('FUNDO DO MAR', A([-2.4, 0.6, 2.4]), at(3, 0.15), at(3, 0.55));
  world.concept('PÓLIPO', A([0, ROCKTOP + 3.6, 0]), at(3, 0.65), at(4));
  world.pill('BROTOU', A([1.4, ROCKTOP + 3.4, 0.4]), at(4, 0.05), at(4, 0.45));
  world.concept('MEDUSA', meTop, at(4, 0.7), at(5));
  world.pill('NADA DE ESPECIAL', A([0, HOME.y + 3.6, 0]), at(5, 0.05), at(5, 0.5));
  world.pill('TODA ÁGUA-VIVA', A([0, HOME.y + 4.6, -2]), at(5, 0.5), at(6));
  world.pill('VELHA', A([-2.4, 1.5, 0.8], me.g), at(6, 0.1), at(6, 0.48));
  world.pill('DOENTE', A([2.4, 0.6, 0.8], me.g), at(6, 0.2), at(6, 0.48));
  world.pill('FOME', A([-2.0, -0.6, 0.8], me.g), at(6, 0.3), at(6, 0.48));
  world.concept('NÃO MORRE!', A([0, 2.6, 0], me.g), at(6, 0.48), at(6, 0.78));
  world.pill('AFUNDA', A([1.8, 1.4, 0.6], me.g), at(6, 0.78), at(7));
  world.pill('ENCOLHE', A([0, ROCKTOP + 4.6, 0.6]), at(7, 0.1), at(7, 0.4));
  world.concept('VIRA BOLINHA', A([0, ROCKTOP + 2.6, 0.6]), at(7, 0.4), at(7, 0.75));
  world.pill('GRUDA NO FUNDO', A([0, ROCKTOP + 2.2, 0.6]), at(7, 0.75), at(8));
  world.concept('O IMPOSSÍVEL', A([0, CYSTY + 1.9, 0.3]), at(8, 0.05), at(8, 0.32));
  world.pill('UM TIPO', A([-0.5, CYSTY + 1.35, 0.4]), at(8, 0.34), at(8, 0.62));
  world.pill('OUTRO TIPO', A([0.5, CYSTY - 1.25, 0.6]), at(8, 0.5), at(8, 0.78));
  world.pill('TRANSFORMAÇÃO', A([0, CYSTY + 1.9, 0.3]), at(8, 0.78), at(9));
  world.pill('PÓLIPO DE NOVO', A([0, ROCKTOP + 3.6, 0.5]), at(9, 0.1), at(9, 0.42));
  world.concept('IGUAIZINHAS', A([0, 12.6, 0]), at(9, 0.62), at(10));
  world.pill('JAPÃO', A([-2.6, HOME.y + 4.4, 0.8]), at(10, 0.04), at(10, 0.4));
  for (let k = 1; k <= 10; k++) world.concept(`${k}x`, A([0, HOME.y - 0.4, 1.4]), at(10, 0.12 + (k - 1) * 0.062), at(10, 0.12 + k * 0.062));
  world.pill('2 ANOS', A([2.6, HOME.y + 4.4, 0.8]), at(10, 0.76), at(11));
  world.concept('10 VEZES', A([0, HOME.y + 4.4, 0.8]), at(10, 0.76), at(11));
  world.pill('NÃO É INVENCÍVEL', A([0, HOME.y + 3.4, 0.5]), at(11, 0.08), at(11, 0.48));
  world.concept('NHAC!', A([0, HOME.y + 1.6, 0.8]), at(11, 0.55), at(11, 0.9));
  world.pill('TIM TIM', A([-2.8, 6.0, 4.5]), at(12, 0.3), at(13));
  world.pill('APRENDI', A([-0.8, 4.6, 4.5]), at(12, 0.62), at(13));
  world.pill('VOLTA PRO COMEÇO', A([0, 11.4, 0]), at(13, 0.4), at(14));
  world.concept('RECOMEÇA!', A([0, 13.2, 0]), at(13, 0.6), at(14));

  // ================= Câmera =================
  const camAt = (t, jy) => {
    const s = seg(t), f = fr(t);
    const V = (a, b) => a.map((v, i) => v + (b[i] - v) * f);
    switch (s) {
      case 0: return [V([2.4, 7.5, 21], [1.8, 7.2, 18.5]), [-1.4, 5.6, 0]];
      case 1: return [V([1.6, 8.6, 11.5], [1.1, 8.2, 9.8]), [0, 6.4, 0]];
      case 2: return [V([1.2, 8.6, 13], [1.0, 8.4, 12]), [0.2, 6.9, 0]];
      case 3: return [V([2.6, 4.6, 9.5], [2.0, 4.2, 8.2]), [0, 3.4, 0]];
      case 4: return [V([2.4, 4.6, 10], [1.6, 7.6, 12.5]), [0, L(3.8, 6.2, smooth(f)), 0]];
      case 5: return [V([0, 8, 21], [0, 8.4, 19]), [0, 7.4, -2]];
      case 6: return [V([1.8, 7.8, 12], [1.4, 6.2, 11]), [0, jy - 0.4, 0]];
      case 7: return [V([1.8, 5.2, 10.5], [1.2, 4.2, 8.5]), [0, L(jy - 0.4, CYSTY, 0.5), 0]];
      case 8: return [V([1.3, 4.0, 5.6], [0.9, 3.8, 4.6]), [0, CYSTY + 0.3, 0]];
      case 9: return [V([1.6, 4.4, 9], [0.8, 7.2, 17]), [0, L(3.8, 6.6, smooth(f)), 0]];
      case 10: return [V([0, 8, 17], [0.4, 8.2, 15.5]), [0, 6.6, 0]];
      case 11: return [V([1.2, 7, 18], [0.8, 6.8, 16.5]), [-1.0, 5.6, 0]];
      case 12: return [V([-0.8, 3.8, 13.5], [-1.1, 3.6, 12.5]), [-2.4, 3.2, 3.5]];
      case 13: return [V([-0.6, 7, 20], [-0.6, 7.2, 18]), [-1.2, 6.4, 0]];
      default: return [[0, 8, 18], [0, 6, 0]];
    }
  };

  const v3 = new THREE.Vector3();
  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t);
      // cenário vivo
      weeds.forEach(({ parts, ph }) => parts.forEach((g, k) => { g.rotation.z = Math.sin(t * 0.9 + ph + k * 0.5) * 0.12; g.rotation.x = Math.cos(t * 0.7 + ph) * 0.06; }));
      rays.forEach((r, i) => { r.material.opacity = 0.07; r.rotation.x = Math.sin(t * 0.3 + i) * 0.05; });
      bubbles.forEach(({ b, x, z, sp, off }) => { const y = ((t * sp + off) % 16); b.position.set(x + Math.sin(t * 2 + off) * 0.2, y, z); });

      // ---------- pólipos ----------
      let pg = 0;
      if (s === 3 || s === 4) pg = 1;
      else if (s === 9) pg = smooth((f - 0.05) / 0.35);
      else if (s >= 10) pg = 1;
      polyps.forEach((p, k) => p.update(t, s === 9 ? smooth((f - 0.05 - k * 0.08) / 0.35) : pg));

      // ---------- você ----------
      let pos = HOME.clone(), sc = 1, tent = 1, ball = 0, dim = 0, vis = true;
      const bob = Math.sin(t * 1.1) * 0.25;
      if (s <= 2 || s === 5 || s === 10 || s >= 12) pos.y += bob;
      if (s === 3) {
        // broto aparecendo na lateral do pólipo
        const h = polyps[0].headWorld(); pos.copy(h).add(v3.set(0.42, 0.1, 0.25));
        sc = 0.03 + 0.09 * smooth((f - 0.55) / 0.45); tent = 0; vis = f > 0.55;
      } else if (s === 4) {
        const h = polyps[0].headWorld().add(v3.set(0.42, 0.1, 0.25));
        const q = smooth((f - 0.28) / 0.72);
        pos.copy(h).lerp(HOME, q); pos.x += Math.sin(q * Math.PI) * 1.2;
        sc = f < 0.28 ? 0.12 + 0.06 * smooth(f / 0.28) : L(0.18, 1, q); tent = smooth((f - 0.2) / 0.6);
      } else if (s === 6) {
        dim = smooth(f / 0.45);
        pos.y = L(HOME.y, 4.6, smooth((f - 0.62) / 0.38));
      } else if (s === 7) {
        dim = 1; pos.y = L(4.6, CYSTY, smooth(f / 0.45));
        ball = smooth((f - 0.25) / 0.6); tent = 1 - smooth((f - 0.05) / 0.4);
      } else if (s === 8) {
        dim = 1; ball = 1; tent = 0; pos.y = CYSTY;
      } else if (s === 9) {
        dim = 1; ball = 1; tent = 0; pos.y = CYSTY; sc = 1 - smooth(f / 0.3); vis = f < 0.3;
      } else if (s === 10) {
        // ciclos rápidos: medusa ↔ bolinha
        const cyc = clamp01((f - 0.12) / 0.62) * 10;
        const ph = cyc % 1; ball = cyc > 0 && cyc < 10 ? Math.sin(ph * Math.PI) * 0.85 : 0;
      } else if (s === 11) {
        const gone = f > 0.55; vis = !gone;
        if (f > 0.45 && !gone) sc = 1 - smooth((f - 0.45) / 0.1) * 0.6;
      }
      me.g.visible = vis; me.g.position.copy(pos); me.g.scale.setScalar(Math.max(0.001, sc));
      me.update(t, { tent, ball, dim, amp: s === 7 ? 0.3 : 1 });

      // ---------- clones ----------
      clones.forEach((c, k) => {
        let on = s >= 10, q = 1;
        if (s === 9) { q = smooth((f - 0.38 - k * 0.12) / 0.42); on = f > 0.38 + k * 0.12; }
        c.g.visible = on;
        if (!on) return;
        const h = polyps[k].headWorld();
        c.g.position.copy(h).lerp(cloneT[k], q); c.g.position.y += q * Math.sin(t * 1.2 + k * 2) * 0.25;
        c.g.scale.setScalar(L(0.1, 0.62, q));
        c.update(t + k * 0.8, { tent: smooth(q * 1.4) });
      });
      // outras águas-vivas (frase 6)
      others.forEach(({ j, p }, k) => {
        j.g.visible = s === 5 || s === 0;
        j.g.position.copy(p); j.g.position.y += Math.sin(t * 0.9 + k * 2) * 0.4; j.g.position.x += Math.sin(t * 0.4 + k) * 0.3;
        j.update(t + k, {});
      });

      // ---------- células ----------
      cells.forEach(({ c, m, d, sw }) => {
        const on = s === 8;
        c.visible = on;
        if (!on) return;
        const pop = smooth(f / 0.15);
        const sw0 = 0.36 + sw * 0.38, k = smooth((f - sw0) / 0.06);
        const bump = 1 + Math.sin(clamp01((f - sw0) / 0.06) * Math.PI) * 0.45;
        c.position.set(0, CYSTY, 0).addScaledVector(d, 0.8 * pop);
        c.scale.setScalar(Math.max(0.001, pop * bump));
        m.color.copy(cellA).lerp(cellB, k); m.emissive.copy(m.color);
      });

      ruler.visible = s === 2;
      bracket.visible = f > 0.15;
      loopG.visible = s === 10;
      loopG.rotation.z = -t * 2.2;

      // ---------- peixe ----------
      fish.visible = s === 11;
      if (s === 11) {
        const q = smooth(f / 0.55), q2 = smooth((f - 0.6) / 0.4);
        const target = HOME.clone().add(v3.set(1.6, 0, 0.3));
        fish.position.set(L(15, target.x, q), L(8.5, target.y, q) + Math.sin(t * 3) * 0.15, 0.3);
        if (f > 0.6) fish.position.set(L(target.x, -16, q2), target.y + q2 * 2.5, 0.3);
        fish.rotation.set(0, Math.PI, 0);
        tail.rotation.y = Math.sin(t * 12) * 0.4;
        const open = f > 0.38 && f < 0.6 ? 1.6 : 1; mouth.scale.set(0.5, open, open);
      }

      // ---------- Tim ----------
      const timOn = s <= 1 || s >= 11;
      tim.g.visible = timBlob.visible = timOn;
      tim.pose(t, s === 0 ? (f < 0.66 ? 'point' : 'scared') : s === 1 ? 'wave' : s === 11 ? (f > 0.5 ? 'scared' : 'point') : s === 12 ? (f < 0.55 ? 'point' : 'cheer') : 'cheer');
      tim.g.position.y = 0.15 + Math.sin(t * 1.4) * 0.08;
      timBub.forEach((b, k) => {
        b.visible = timOn;
        const life = (t * 0.6 + k / timBub.length) % 1;
        b.position.set(-3.2 + 0.3 + Math.sin(t * 3 + k) * 0.08, 3.6 + life * 4, 4.5 + 0.4);
      });

      // ---------- câmera ----------
      const [cp, cl] = camAt(t, me.g.position.y);
      world.camera.position.set(cp[0] + Math.sin(t * 0.9) * 0.04, cp[1] + Math.sin(t * 1.3) * 0.03, cp[2]);
      world.camera.lookAt(...cl);
      world.camera.fov = 50; world.camera.updateProjectionMatrix();
    },
  };
}
