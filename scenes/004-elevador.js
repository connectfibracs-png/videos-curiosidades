// 004 — Elevador: "Por que ele não cai?"
import { lowPolyTree, lowPolyCloud, smooth, clamp01, popIn, makeTim } from '/engine/lib.js';

export const fx = 'env';
const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Em 1854, um homem subiu numa plataforma bem alta e mandou cortar a corda. E ele não caiu.', ['corda']],
  ['Você é um elevador.', ['elevador']],
  ['Se você fosse só uma caixa pendurada num cabo, o motor teria que levantar você e todo mundo dentro. Ia gastar energia demais.'],
  ['Então, do outro lado do cabo, tem um peso que desce quando você sobe. Esse é o seu contrapeso.', ['contrapeso']],
  ['Ele pesa o mesmo que você vazio, mais quase metade da lotação. O motor só puxa a diferença.'],
  ['Mas e se o cabo arrebentar?'],
  ['Você não tem um cabo só. Tem vários, e cada um sozinho aguenta você lotado.', ['vários']],
  ['Mas e se, mesmo assim, você começar a descer rápido demais?'],
  ['Lá em cima, uma roda gira junto com você. Se você acelera, ela trava e puxa uma alavanca. Esse é o seu limitador de velocidade.', ['limitador']],
  ['A alavanca aperta garras de aço contra os trilhos, e você para ali mesmo. Esse é o seu freio de segurança.', ['freio']],
  ['Foi exatamente isso que aquele homem, o Elisha Otis, mostrou em 1854.'],
  ['E lá no fundo do poço, ainda tem molas gigantes esperando. Esse é o seu para-choque.', ['para-choque']],
  ['É por isso que a porta do andar não abre se você não estiver ali. Uma trava só solta quando você chega.', ['trava']],
  ['Hoje, você é um dos meios de transporte mais seguros do mundo. Só falta melhorar aquela musiquinha.'],
  ['Se você já sabia, comenta TIM TIM. Se não sabia, comenta APRENDI.', ['tim', 'aprendi']],
  ['Você é um elevador.', ['elevador']],
];
export const ctaAfter = 6;
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mat, mesh, smooth: sm } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG, seg = (t) => Math.floor(S(t)), fr = (t) => S(t) - seg(t);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const R = (w, h, d, r, m, x, y, z, p = scene) => world.rbox(w, h, d, r, m, p, x, y, z);
  const B = (w, h, d, m, x, y, z, p = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  const C = (rt, rb, h, m, x, y, z, p = scene, n = 16) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, n), m, p); c.position.set(x, y, z); return c; };

  // ---------- paleta ----------
  const concrete = sm('#e6e1da', { roughness: 0.9 }), concreteDark = sm('#cfc8bf', { roughness: 0.9 });
  const steel = sm('#9aa7b2', { metalness: 0.7, roughness: 0.35 }), steelDark = sm('#5f6b75', { metalness: 0.6, roughness: 0.4 });
  const cabinMat = sm('#f4f1ea', { roughness: 0.4 }), wood = sm('#b07a4a', { roughness: 0.7 }), glass = sm('#a9d8f5', { transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.1 });
  const facade = sm('#f2b880', { roughness: 0.85 }), facade2 = sm('#9fc9e6', { roughness: 0.85 }), winMat = sm('#cfeaff', { emissive: '#8fc9f2', emissiveIntensity: 0.25, roughness: 0.15 });
  const cableMat = sm('#3d4349', { metalness: 0.5, roughness: 0.4, emissive: '#ff1744', emissiveIntensity: 0 });

  // ================= Prédio em corte =================
  const NF = 6, FH = 3, TOP = NF * FH; // 18
  // chão com "trincheira" na frente do poço (corte do terreno)
  const gshape = new THREE.Shape(); gshape.moveTo(-120, -120); gshape.lineTo(120, -120); gshape.lineTo(120, 120); gshape.lineTo(-120, 120); gshape.lineTo(-120, -120);
  const hole = new THREE.Path(); hole.moveTo(-1.6, -6.2); hole.lineTo(1.6, -6.2); hole.lineTo(1.6, 1.95); hole.lineTo(-1.6, 1.95); hole.lineTo(-1.6, -6.2); gshape.holes.push(hole);
  const ground = mesh(new THREE.ShapeGeometry(gshape), mat('#8bc65d')); ground.rotation.x = -Math.PI / 2; // y do shape = -z
  const soil = sm('#9a6b45', { roughness: 1 }), soilDark = sm('#7d5536', { roughness: 1 });
  B(0.3, 1.8, 8.2, soil, -1.75, -0.9, 2.1); B(0.3, 1.8, 8.2, soil, 1.75, -0.9, 2.1);
  B(3.2, 0.2, 8.2, soilDark, 0, -1.7, 2.1); B(3.4, 1.8, 0.3, concreteDark, 0, -0.9, -2.0);
  // calçada e rua
  B(30, 0.12, 4, sm('#d9d4cc', { roughness: 0.95 }), 0, 0.06, 6.1).visible = true;
  B(30, 0.06, 5, sm('#4a5059', { roughness: 0.9 }), 0, 0.03, 10.6);
  for (let x = -14; x <= 14; x += 3) B(1.4, 0.02, 0.18, sm('#fff3b0'), x, 0.07, 10.6);
  // tampa da trincheira na calçada (corte)
  B(3.2, 0.12, 0.05, concreteDark, 0, 0.06, 6.15);
  // fachadas laterais (esquerda e direita do poço)
  const facadeBlock = (x0, x1, m) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    R(w, TOP + 0.6, 0.5, 0.12, m, cx, (TOP + 0.6) / 2, 3.35);
    for (let f = 0; f < NF; f++) for (let k = 0; k < Math.floor(w / 1.6); k++) {
      const x = x0 + 0.9 + k * 1.6;
      R(0.95, 1.4, 0.12, 0.08, winMat, x, f * FH + 1.6, 3.62);
      R(1.15, 0.12, 0.2, 0.05, sm('#ffffff'), x, f * FH + 0.82, 3.66);
    }
  };
  facadeBlock(-9.2, -1.6, facade); facadeBlock(1.6, 7.2, facade2);
  R(17, 0.5, 6, 0.15, concreteDark, -1, TOP + 0.35, 0.7);                 // laje do topo
  // laterais e fundo do poço
  B(0.2, TOP + 3, 3.9, concrete, -1.7, (TOP + 3) / 2 - 1.6, -0.05);
  // parede direita com vão de porta em cada andar
  B(0.2, 1.6, 3.9, concrete, 1.7, -0.8, -0.05);
  for (let f = 0; f < NF; f++) {
    B(0.2, FH, 1.65, concrete, 1.7, f * FH + FH / 2, -1.175);
    B(0.2, FH, 0.45, concrete, 1.7, f * FH + FH / 2, 1.675);
    B(0.2, 0.5, 1.8, concrete, 1.7, f * FH + 2.75, 0.55);
  }
  B(0.2, 3, 3.9, concrete, 1.7, TOP + 1.5, -0.05);
  B(3.6, TOP + 3, 0.2, concrete, 0, (TOP + 3) / 2 - 1.6, -2.0);
  // vigas de cada andar (marcas na parede do poço) e portas de andar (lado direito)
  const landingDoors = [];
  for (let f = 0; f <= NF; f++) {
    [-1, 1].forEach((sx) => B(0.3, 0.25, 0.25, concreteDark, sx * 1.55, f * FH - 0.12, 1.95));
    if (f < NF) {
      const g = new THREE.Group(); g.position.set(1.84, f * FH, 0.55); scene.add(g);
      B(0.08, 2.5, 0.12, steelDark, 0, 1.25, -0.95, g); B(0.08, 2.5, 0.12, steelDark, 0, 1.25, 0.95, g); B(0.08, 0.12, 2.0, steelDark, 0, 2.5, 0, g);
      const dl = B(0.05, 2.3, 0.9, steel, -0.02, 1.15, -0.45, g), dr = B(0.05, 2.3, 0.9, steel, -0.02, 1.15, 0.45, g);
      landingDoors.push({ dl, dr });
    }
  }
  // corredor do 2º andar (y = 6) atrás da parede direita
  const hall = new THREE.Group(); scene.add(hall);
  B(5.2, 0.25, 3.6, sm('#d7c4a8'), 4.3, 2 * FH - 0.12, 0.6, hall);
  B(5.2, 0.25, 3.6, sm('#f5f5f5'), 4.3, 3 * FH - 0.12, 0.6, hall);
  B(5.2, 3, 0.2, sm('#fff3e0'), 4.3, 2 * FH + 1.5, -1.2, hall);
  const plant = new THREE.Group(); plant.position.set(6.2, 2 * FH, -0.6); hall.add(plant);
  C(0.25, 0.2, 0.5, sm('#d84315'), 0, 0.25, 0, plant, 12); mesh(new THREE.IcosahedronGeometry(0.45, 1), sm('#43a047'), plant).position.y = 0.9;
  const callBtn = C(0.08, 0.08, 0.04, sm('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0 }), 1.82, 2 * FH + 1.3, 1.65, hall, 12); callBtn.rotation.z = Math.PI / 2;
  const lockMat = sm('#e53935', { emissive: '#e53935', emissiveIntensity: 0.6 });
  const lock = R(0.06, 0.22, 0.14, 0.03, lockMat, 1.9, 2 * FH + 2.25, 0.55); lock.visible = false;

  // trilhos
  const railCab = [-1.32, 1.32].map((x) => B(0.12, TOP + 3.4, 0.18, steelDark, x, (TOP + 3.4) / 2 - 1.6, 0.55));
  [-0.95, 0.95].forEach((x) => B(0.08, TOP + 3.4, 0.12, steelDark, x, (TOP + 3.4) / 2 - 1.6, -1.35));

  // ================= Casa de máquinas =================
  const SHEAVE = V(0, TOP + 1.25, -0.4), SR = 0.95;
  R(4.2, 2.6, 4.4, 0.15, sm('#eceae5', { transparent: true, opacity: 0.18, depthWrite: false }), 0, TOP + 1.85, 0);
  const sheave = new THREE.Group(); sheave.position.copy(SHEAVE); scene.add(sheave);
  const wheel = C(SR, SR, 0.7, steel, 0, 0, 0, sheave, 32); wheel.rotation.z = Math.PI / 2;
  for (let k = 0; k < 6; k++) { const sp = B(0.08, SR * 1.8, 0.08, steelDark, 0, 0, 0, sheave); sp.rotation.x = (k * Math.PI) / 6; sp.position.x = 0.37; }
  const motor = R(1.0, 0.9, 0.9, 0.15, sm('#2f7bf5'), 1.05, TOP + 1.2, -0.4);
  const motorMat = motor.material; motorMat.emissive = new THREE.Color('#ff3d00'); motorMat.emissiveIntensity = 0;
  C(0.12, 0.12, 0.5, steel, 0.55, TOP + 1.25, -0.4, scene, 10).rotation.z = Math.PI / 2;
  // limitador de velocidade
  const GOV = V(-1.0, TOP + 1.5, 1.1);
  const gov = new THREE.Group(); gov.position.copy(GOV); scene.add(gov);
  const govW = C(0.38, 0.38, 0.1, sm('#ffd21f', { metalness: 0.4 }), 0, 0, 0, gov, 24); govW.rotation.z = Math.PI / 2;
  for (let k = 0; k < 4; k++) { const sp = B(0.12, 0.68, 0.05, steelDark, 0.06, 0, 0, gov); sp.rotation.x = (k * Math.PI) / 4; }
  const govRope = C(0.015, 0.015, TOP + 3, sm('#5d4037'), -1.0, (TOP + 3) / 2 - 1.5, 1.48, scene, 6);
  const pawl = B(0.06, 0.3, 0.08, sm('#e53935'), -1.05, TOP + 1.95, 1.1);

  // ================= Cabine =================
  const CW = 2.3, CD = 2.0, CH = 2.5, CZ = 0.55;
  const cab = new THREE.Group(); scene.add(cab);
  R(CW, 0.18, CD, 0.06, sm('#8d6e63'), 0, 0.09, CZ, cab);
  R(CW, 0.15, CD, 0.06, cabinMat, 0, CH - 0.07, CZ, cab);
  R(0.1, CH, CD, 0.04, cabinMat, -CW / 2 + 0.05, CH / 2, CZ, cab);
  R(CW, CH, 0.1, 0.04, sm('#e8dfd2'), 0, CH / 2, CZ - CD / 2 + 0.05, cab);
  R(0.1, CH, 0.25, 0.03, cabinMat, CW / 2 - 0.05, CH / 2, CZ - CD / 2 + 0.12, cab);
  R(0.1, CH, 0.25, 0.03, cabinMat, CW / 2 - 0.05, CH / 2, CZ + CD / 2 - 0.12, cab);
  const cabDoorL = R(0.05, CH - 0.25, 0.75, 0.02, steel, CW / 2 - 0.02, (CH - 0.1) / 2, CZ - 0.38, cab);
  const cabDoorR = R(0.05, CH - 0.25, 0.75, 0.02, steel, CW / 2 - 0.02, (CH - 0.1) / 2, CZ + 0.38, cab);
  R(CW - 0.1, CH - 0.1, 0.03, 0.02, glass, 0, CH / 2, CZ + CD / 2, cab);           // vidro na frente (corte)
  C(0.03, 0.03, CW - 0.3, steel, 0, 1.0, CZ - CD / 2 + 0.17, cab, 8).rotation.z = Math.PI / 2;  // corrimão
  R(1.4, 0.04, 1.2, 0.02, sm('#ffffff', { emissive: '#fff8e1', emissiveIntensity: 0.8 }), 0, CH - 0.16, CZ, cab); // luz do teto
  const panel = R(0.04, 0.6, 0.22, 0.02, steelDark, CW / 2 - 0.12, 1.25, CZ + CD / 2 - 0.3, cab);
  for (let k = 0; k < 6; k++) C(0.022, 0.022, 0.02, sm('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0.5 }), CW / 2 - 0.15, 1.05 + k * 0.08, CZ + CD / 2 - 0.3, cab, 8).rotation.z = Math.PI / 2;
  const speaker = C(0.1, 0.1, 0.03, steelDark, 0.6, CH - 0.22, CZ - 0.4, cab, 12);
  // garras do freio de segurança (embaixo, junto aos trilhos)
  const jaws = [-1, 1].map((sx) => { const j = R(0.3, 0.42, 0.5, 0.05, sm('#e53935', { metalness: 0.4 }), sx * (CW / 2 + 0.02), -0.2, CZ, cab); return { j, sx }; });
  // Tim e passageiros
  const tim = makeTim(THREE, world, 0.85); cab.add(tim.g); tim.g.position.set(-0.3, 0.18, CZ + 0.1);
  const people = [];
  const person = (shirt, hair, x, z, s = 0.82) => {
    const g = new THREE.Group(); g.position.set(x, 0.18, z); g.scale.setScalar(s); cab.add(g);
    const b = mesh(new THREE.CapsuleGeometry(0.27, 0.6, 6, 12), sm(shirt), g); b.position.y = 0.85;
    const h = mesh(new THREE.SphereGeometry(0.27, 16, 12), sm('#e0a77f'), g); h.position.y = 1.55;
    const hr = mesh(new THREE.SphereGeometry(0.29, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), sm(hair), g); hr.position.y = 1.58;
    [-0.09, 0.09].forEach((x) => { const e = mesh(new THREE.SphereGeometry(0.035, 8, 6), sm('#1d2433'), g); e.position.set(x, 1.57, 0.25); });
    people.push(g); return g;
  };
  person('#ef5350', '#3e2723', 0.45, CZ - 0.35); person('#66bb6a', '#212121', 0.65, CZ + 0.35); person('#ab47bc', '#8d6e63', -0.75, CZ - 0.45);

  // ================= Contrapeso + cabos =================
  const cw = new THREE.Group(); scene.add(cw);
  R(1.6, 2.0, 0.38, 0.06, sm('#546e7a', { metalness: 0.5, roughness: 0.4 }), 0, 1.0, -1.35, cw);
  for (let k = 0; k < 6; k++) B(1.5, 0.04, 0.4, steelDark, 0, 0.2 + k * 0.32, -1.35, cw);
  const NC = 6;
  const cabCables = [], cwCables = [];
  for (let k = 0; k < NC; k++) {
    const x = -0.25 + k * 0.1;
    cabCables.push(C(0.018, 0.018, 1, cableMat, x, 0, CZ, scene, 6));
    cwCables.push(C(0.018, 0.018, 1, cableMat, x, 0, -1.35, scene, 6));
  }
  // para-choques (molas) no fundo do poço
  const spring = (x, z, h) => {
    const pts = Array.from({ length: 80 }, (_, i) => V(Math.cos(i * 0.55) * 0.2, (i / 79) * h, Math.sin(i * 0.55) * 0.2));
    const g = new THREE.Group(); g.position.set(x, -1.6, z); scene.add(g);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.035, 6), sm('#ffd21f', { metalness: 0.5, roughness: 0.3 }), g);
    C(0.28, 0.28, 0.08, steelDark, 0, h + 0.04, 0, g, 16);
    return g;
  };
  const springs = [spring(-0.6, CZ, 0.95), spring(0.6, CZ, 0.95), spring(0, -1.35, 0.7)];
  // faíscas
  const sparkMat = new THREE.MeshStandardMaterial({ color: '#fff59d', emissive: '#ffd54f', emissiveIntensity: 2, flatShading: true });
  const sparks = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), sparkMat); scene.add(m); m.visible = false; return m; });
  // notas musicais
  const notes = Array.from({ length: 5 }, () => {
    const g = new THREE.Group(); scene.add(g);
    mesh(new THREE.SphereGeometry(0.08, 10, 8), sm('#1d2433'), g).scale.set(1.2, 0.85, 0.6);
    B(0.025, 0.3, 0.025, sm('#1d2433'), 0.08, 0.15, 0, g); g.visible = false; return g;
  });

  // ================= Rua, árvores, carros =================
  [[-12, 5.5], [-6, 5.6], [9, 5.5], [13, 5.6]].forEach(([x, z]) => lowPolyTree(THREE, world, x, z, 1.4));
  const car = (color, x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    R(2.4, 0.55, 1.2, 0.2, sm(color), 0, 0.5, 0, g); R(1.4, 0.5, 1.05, 0.2, sm(color), -0.15, 0.95, 0, g);
    R(1.2, 0.36, 1.07, 0.15, sm('#a9d8f5', { roughness: 0.1 }), -0.15, 0.95, 0, g);
    [[-0.8, 0.6], [0.8, 0.6], [-0.8, -0.6], [0.8, -0.6]].forEach(([a, b]) => C(0.26, 0.26, 0.2, sm('#263238'), a, 0.26, b, g, 14).rotation.x = Math.PI / 2);
    world.blob(3, 1.8, g, 0, 0.08, 0, 0.8); return g;
  };
  const cars = [car('#e53935', -6, 9.6), car('#ffd21f', 5, 11.6)];
  lowPolyCloud(THREE, world, -14, 26, -30, 2.4); lowPolyCloud(THREE, world, 12, 30, -40, 2.8); lowPolyCloud(THREE, world, 0, 34, -60, 3.2);
  // o Tim da calçada (frase 14)
  const timStreet = makeTim(THREE, world, 1.1); timStreet.g.position.set(0.8, 0.12, 5.6); world.blob(1.2, 1.2, scene, 0.8, 0.13, 5.6);

  // ================= Palco de 1854 =================
  const O = V(80, 0, 0);
  const otis = new THREE.Group(); otis.position.copy(O); scene.add(otis);
  B(26, 0.3, 18, sm('#c9b08a', { roughness: 0.9 }), 0, -0.15, 0, otis);
  B(26, 14, 0.4, sm('#efe4d0'), 0, 7, -6, otis);
  for (let k = -3; k <= 3; k++) {
    const arch = mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 20, Math.PI), sm('#ffffff'), otis); arch.position.set(k * 3.4, 7.5, -5.75);
    B(2.4, 4.5, 0.05, sm('#bfe3f7', { emissive: '#bfe3f7', emissiveIntensity: 0.25 }), k * 3.4, 5.3, -5.78, otis);
  }
  const flagCols = ['#e53935', '#1e88e5', '#ffd21f', '#43a047', '#ffffff'];
  for (let k = 0; k < 14; k++) { const fl = mesh(new THREE.ConeGeometry(0.3, 0.6, 3), sm(flagCols[k % 5]), otis); fl.rotation.z = Math.PI; fl.position.set(-9 + k * 1.4, 12.3 - Math.sin((k / 13) * Math.PI) * 0.8, -5.5); }
  const postL = R(0.45, 10, 0.45, 0.06, wood, -1.9, 5, 0, otis), postR = R(0.45, 10, 0.45, 0.06, wood, 1.9, 5, 0, otis);
  R(4.6, 0.45, 0.6, 0.06, wood, 0, 10.1, 0, otis);
  for (let y = 0.6; y < 9.6; y += 0.45) [-1, 1].forEach((sx) => { const tth = mesh(new THREE.ConeGeometry(0.1, 0.25, 4), steelDark, otis); tth.position.set(sx * 1.62, y, 0); tth.rotation.z = sx * Math.PI / 2; });
  const pulley = C(0.35, 0.35, 0.2, steel, 0, 9.7, 0, otis, 20); pulley.rotation.x = Math.PI / 2;
  const plat = new THREE.Group(); otis.add(plat);
  R(3.2, 0.2, 2.2, 0.05, wood, 0, 0, 0, plat);
  [-1.45, 1.45].forEach((x) => R(0.12, 1.0, 0.12, 0.03, wood, x, 0.6, 0.9, plat));
  R(3.0, 0.08, 0.08, 0.03, wood, 0, 1.08, 0.9, plat);
  const hookArms = [-1, 1].map((sx) => { const a = R(0.5, 0.12, 0.25, 0.03, steelDark, sx * 1.35, 0.4, 0, plat); return a; });
  const ropeTop = C(0.05, 0.05, 1, sm('#c8a165'), 0, 0, 0, otis, 8), ropeLow = C(0.05, 0.05, 1, sm('#c8a165'), 0, 0, 0, otis, 8);
  const otisTim = makeTim(THREE, world, 1.0); plat.add(otisTim.g); otisTim.g.position.set(0, 0.1, 0);
  const hat = new THREE.Group(); hat.position.y = 1.95; otisTim.body.add(hat);
  C(0.22, 0.22, 0.45, sm('#212121'), 0, 0.22, 0, hat, 18); C(0.36, 0.36, 0.04, sm('#212121'), 0, 0.02, 0, hat, 18);
  otisTim.head.children.forEach((c) => { if (c.isGroup || (c.geometry && (c.geometry.type === 'CylinderGeometry' || (c.geometry.type === 'SphereGeometry' && c.position.y > 0.05)))) c.visible = false; });
  const crowd = [];
  const crowdCols = ['#6d4c41', '#37474f', '#4e342e', '#283593', '#5d4037', '#455a64'];
  for (let k = 0; k < 14; k++) {
    const g = new THREE.Group(); g.position.set(-6 + (k % 7) * 2 + (k > 6 ? 1 : 0), 0, 4.2 + (k > 6 ? 1.8 : 0)); otis.add(g);
    const b = mesh(new THREE.CapsuleGeometry(0.32, 0.7, 6, 12), sm(crowdCols[k % 6]), g); b.position.y = 0.95;
    const h = mesh(new THREE.SphereGeometry(0.28, 14, 10), sm('#e0a77f'), g); h.position.y = 1.7;
    if (k % 2) C(0.2, 0.2, 0.35, sm('#212121'), 0, 2.05, 0, g, 12); else { const bon = mesh(new THREE.ConeGeometry(0.35, 0.3, 12), sm('#f8bbd0'), g); bon.position.y = 2.0; }
    crowd.push(g);
  }

  // ================= Rótulos =================
  const A = world.anchorAt.bind(world);
  const cabAnchor = new THREE.Object3D(); cab.add(cabAnchor); cabAnchor.position.set(0, CH + 0.6, CZ);
  const cwAnchor = new THREE.Object3D(); cw.add(cwAnchor); cwAnchor.position.set(0, 2.5, -1.35);
  const jawAnchor = new THREE.Object3D(); cab.add(jawAnchor); jawAnchor.position.set(-1.0, 0.45, CZ + 0.3);
  const noteAnchor = new THREE.Object3D(); cab.add(noteAnchor); noteAnchor.position.set(0.6, CH - 0.2, CZ);
  world.concept('1854', A([O.x, O.y + 10.9, O.z]), at(0, 0.1), at(0, 0.55));
  world.concept('CORTOU!', A([O.x, O.y + 11.0, O.z + 1]), at(0, 0.5), at(1));
  world.pill('ELEVADOR', cabAnchor, at(1, 0.2), at(2));
  world.pill('MUITO PESO', cabAnchor, at(2, 0.45), at(3));
  world.pill('CONTRAPESO', cwAnchor, at(3, 0.55), at(4));
  world.concept('VAZIO + 45%', cwAnchor, at(4, 0.3), at(5), [0, 0.6, 0]);
  world.pill('E SE ARREBENTAR?', A([0, TOP - 0.6, CZ + 0.4]), at(5, 0.15), at(6));
  world.concept('VÁRIOS', A([0, TOP + 2.6, 0.4]), at(6, 0.3), at(7));
  world.pill('6 CABOS', A([0.9, TOP + 0.4, 1.0]), at(6, 0.55), at(7));
  world.pill('RÁPIDO DEMAIS!', cabAnchor, at(7, 0.3), at(8));
  world.pill('LIMITADOR', A([GOV.x, GOV.y + 0.7, GOV.z]), at(8, 0.6), at(9));
  world.concept('FREIO', jawAnchor, at(9, 0.55), at(10));
  world.pill('ELISHA OTIS', A([O.x, O.y + 11.0, O.z + 1]), at(10, 0.25), at(11));
  world.pill('PARA-CHOQUE', A([0, -0.2, 1.0]), at(11, 0.6), at(12));
  world.concept('TRAVA', A([1.9, 2 * FH + 2.8, 0.55]), at(12, 0.3), at(12, 0.62));
  world.concept('♪ ♫', noteAnchor, at(13, 0.6), at(14));
  world.pill('TIM TIM', A([-0.3, 3.1, 5.6]), at(14, 0.3), at(15));
  world.pill('APRENDI', A([1.9, 2.6, 5.6]), at(14, 0.62), at(15));
  world.pill('ELEVADOR', cabAnchor, at(15, 0.25), at(16));

  // ================= Movimento da cabine por frase =================
  const floorY = (n) => n * FH;
  const cabYAt = (t) => {
    const s = seg(t), f = fr(t);
    const lin = (a, b, e = smooth) => a + (b - a) * e(f);
    switch (s) {
      case 1: return lin(floorY(0), floorY(3));
      case 2: return lin(floorY(1), floorY(1) + 1.2, (x) => x);
      case 3: return lin(floorY(1), floorY(4));
      case 4: return floorY(4);
      case 5: case 6: return floorY(4);
      case 7: return floorY(4) - 3.5 * f * f;                       // acelerando pra baixo
      case 8: return floorY(4) - 3.5 - 2.2 * f;
      case 9: return floorY(4) - 5.7 - 0.6 * smooth(f / 0.45);       // para
      case 11: return lin(0.9, -0.55);                               // desce no para-choque (overtravel)
      case 12: return f < 0.5 ? floorY(4) : floorY(4) + (floorY(2) - floorY(4)) * smooth((f - 0.5) / 0.25);
      case 13: return lin(floorY(2), floorY(5), (x) => x);
      case 14: return floorY(2);
      default: return lin(floorY(1), floorY(5));
    }
  };

  // ================= Câmera =================
  const camAt = (t) => {
    const s = seg(t), f = fr(t), y = cabYAt(t);
    const L = (a, b) => a.map((v, i) => v + (b[i] - v) * f);
    const o = (p) => [p[0] + O.x, p[1] + O.y, p[2] + O.z];
    switch (s) {
      case 0: return [L(o([5.5, 7.5, 11]), o([3.2, 7.0, 8.5])), o([0, 6.6, 0])];
      case 1: return [L([0.6, 7, 27], [0.4, 9, 22]), [0, 8 + 4 * f, 0]];
      case 2: return [[0.9, y + 2.0, 6.0 - f * 0.6], [0, y + 1.2, 0.4]];
      case 3: case 4: return [[0.8 - 0.3 * f, 9.2, 14 - f * 1.5], [0, 8.5, -0.3]];
      case 5: return [L([1.7, TOP - 1.6, 4.2], [1.3, TOP - 1.2, 3.6]), [0, TOP - 0.2, CZ]];
      case 6: return [L([2.6, TOP + 2.3, 3.4], [2.1, TOP + 2.0, 2.9]), [0, TOP + 1.2, 0.1]];
      case 7: return [[0.9, y + 1.9, 5.6], [0, y + 1.2, 0.4]];
      case 8: return [L([-3.0, TOP + 2.4, 3.6], [-2.6, TOP + 2.1, 3.1]), [GOV.x, GOV.y, GOV.z]];
      case 9: return [[-0.2, y + 0.1, 2.6 - f * 0.2], [-1.3, y - 0.2, CZ]];
      case 10: return [L(o([4, 3.5, 10]), o([3, 4.2, 8.5])), o([0, 4.6, 0])];
      case 11: return [L([0.6, -0.1, 5.6], [0.4, -0.3, 4.9]), [0, -0.9, 0.3]];
      case 12: return [L([6.6, 2 * FH + 1.7, 2.6], [6.0, 2 * FH + 1.6, 2.2]), [1.6, 2 * FH + 1.3, 0.5]];
      case 13: return [[1.3, y + 1.6, 3.4], [0, y + 1.3, 0.3]];
      case 14: return [L([1.2, 2.6, 13], [1.0, 2.4, 11.5]), [0.8, 2.4, 4.5]];
      default: return [L([0.8, 6, 28], [0.4, 10, 22]), [0, 8 + 3 * f, 0]];
    }
  };

  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t);
      const y = cabYAt(t);
      cab.position.y = y;
      let shake = 0;
      if (s === 7) shake = Math.sin(t * 50) * 0.025 * f;
      if (s === 9 && f < 0.45) shake = Math.sin(t * 70) * 0.03;
      cab.position.x = shake;
      const cwY = 15 - y; cw.position.y = cwY - 0; cw.visible = s !== 2;
      // cabos
      const cabTop = y + CH, cwTop = cwY + 2.0;
      cabCables.forEach((c) => { const len = SHEAVE.y - cabTop; c.scale.y = Math.max(0.01, len); c.position.y = cabTop + len / 2; });
      cwCables.forEach((c) => { const len = SHEAVE.y - cwTop; c.scale.y = Math.max(0.01, len); c.position.y = cwTop + len / 2; c.visible = s !== 2; });
      cableMat.emissiveIntensity = s === 5 ? 0.5 + 0.5 * Math.sin(t * 12) : s === 6 ? 0.25 : 0;
      wheel.rotation.x = -y / SR; sheave.children.forEach((c) => { if (c !== wheel) c.rotation.y = 0; });
      sheave.rotation.x = -y / SR;
      // motor sofrendo sem contrapeso
      motorMat.emissiveIntensity = s === 2 ? 0.35 + 0.25 * Math.sin(t * 15) : 0;
      motor.position.x = 1.05 + (s === 2 ? Math.sin(t * 60) * 0.01 : 0);
      // limitador: gira, trava
      const govLock = s === 8 && f > 0.55;
      gov.rotation.x = govLock ? gov.rotation.x : -y * 2.2;
      pawl.rotation.z = govLock || s === 9 ? 0.9 : 0;
      // garras
      const clamp = s === 9 ? smooth(f / 0.15) : 0;
      jaws.forEach(({ j, sx }) => { j.position.x = sx * (CW / 2 + 0.05 + (1 - clamp) * 0.0) ; j.scale.y = 1 + clamp * 0.25; j.material.emissive = new THREE.Color('#ff1744'); j.material.emissiveIntensity = clamp * 0.6; });
      sparks.forEach((m, k) => {
        const life = ((t * 3 + k / sparks.length) % 1);
        m.visible = s === 9 && f > 0.05 && f < 0.5;
        const sx = k % 2 ? 1 : -1;
        m.position.set(sx * 1.32 + Math.cos(k * 2.3) * life * 0.6, y + 0.1 - life * 0.5 + Math.sin(k) * 0.1, CZ + Math.sin(k * 3.1) * life * 0.5);
        m.scale.setScalar(1 - life);
      });
      // molas comprimindo
      const comp = s === 11 ? smooth((f - 0.55) / 0.4) : 0;
      springs.slice(0, 2).forEach((g) => (g.scale.y = 1 - comp * 0.35));
      // portas: andar 2 (frase 12) e cabine
      const open12 = s === 12 ? smooth((f - 0.78) / 0.12) : 0;
      landingDoors.forEach(({ dl, dr }, i) => { const o = i === 2 ? open12 : 0; dl.position.z = -0.45 - o * 0.85; dr.position.z = 0.45 + o * 0.85; });
      cabDoorL.position.z = CZ - 0.38 - open12 * 0.75; cabDoorR.position.z = CZ + 0.38 + open12 * 0.75;
      lock.visible = s === 12 && f < 0.62; lockMat.emissiveIntensity = 0.4 + 0.4 * Math.sin(t * 10);
      callBtn.material.emissiveIntensity = s === 12 ? 0.8 : 0;
      // Tim
      tim.g.visible = s !== 12 || f > 0.9;
      people.forEach((p) => (p.visible = s === 2 || s === 7));
      const tPose = s === 5 || s === 7 ? 'scared' : s === 9 ? (f > 0.5 ? 'cheer' : 'scared') : s === 13 ? 'idle' : 'wave';
      tim.pose(t, tPose);
      tim.g.rotation.y = s === 13 ? Math.sin(t * 1.6) * 0.25 : 0;
      // Tim no corredor (frase 12): usa o da calçada, reposicionado
      if (s === 12) {
        timStreet.g.visible = true;
        const w = f > 0.8 ? smooth((f - 0.8) / 0.2) : 0;
        timStreet.g.position.set(2.25 - w * 1.0, 2 * FH, 1.35 - w * 0.8);
        timStreet.g.rotation.y = -Math.PI / 2 - 0.5 * (1 - w); timStreet.g.scale.setScalar(0.9);
        timStreet.pose(t, f < 0.5 ? 'pull' : f > 0.8 ? 'walk' : 'idle');
      } else {
        timStreet.g.position.set(0.8, 0.12, 5.6); timStreet.g.rotation.y = 0; timStreet.g.scale.setScalar(1.1);
        timStreet.g.visible = s === 14 || s === 15 || s === 1;
        timStreet.pose(t, s === 14 ? (f < 0.6 ? 'point' : 'wave') : 'wave');
      }
      // notas musicais
      notes.forEach((n, k) => {
        const life = ((t * 0.35 + k / notes.length) % 1);
        n.visible = s === 13;
        n.position.set(0.6 + Math.sin(k * 2 + t) * 0.4, y + CH - 0.4 - life * 1.4 + 1.2, CZ - 0.2 + Math.cos(k) * 0.3);
        n.rotation.z = Math.sin(t * 3 + k) * 0.4;
      });
      // carros passando
      cars[0].position.x = -14 + ((t * 2.2) % 28); cars[1].position.x = 14 - ((t * 1.7 + 9) % 28); cars[1].rotation.y = Math.PI;

      // palco de 1854
      const cut = s === 0 ? f > 0.42 : true;
      const drop = s === 0 ? smooth((f - 0.42) / 0.06) * 0.35 : 0.35;
      const platY = 6.0 - drop;
      plat.position.set(0, platY, 0);
      const ropeTopEnd = cut ? 9.5 - (s === 0 ? smooth((f - 0.42) / 0.15) * 1.5 : 1.5) : platY + 0.1;
      ropeTop.scale.y = Math.max(0.01, 9.7 - ropeTopEnd); ropeTop.position.set(0, (9.7 + ropeTopEnd) / 2, 0);
      const lowLen = cut ? 1.2 : 0.01; ropeLow.scale.y = lowLen; ropeLow.position.set(0.3, platY + 0.1 + lowLen / 2, 0); ropeLow.rotation.z = cut ? 0.5 : 0;
      ropeLow.visible = cut;
      hookArms.forEach((a, i) => { a.rotation.z = (cut ? 0.35 : 0) * (i ? -1 : 1); });
      otisTim.pose(t, s === 0 ? (f < 0.4 ? 'point' : f < 0.65 ? 'scared' : 'cheer') : 'wave');
      crowd.forEach((g, k) => {
        const cheer = s === 10 || (s === 0 && f > 0.62);
        g.position.y = cheer ? Math.abs(Math.sin(t * 7 + k)) * 0.35 : 0;
        g.rotation.z = s === 0 && f > 0.42 && f < 0.62 ? Math.sin(k) * 0.15 : 0;
      });

      // câmera
      const [cp, cl] = camAt(t);
      world.camera.position.set(cp[0] + Math.sin(t * 0.9) * 0.04, cp[1] + Math.sin(t * 1.3) * 0.03, cp[2]);
      world.camera.lookAt(...cl);
      world.camera.fov = 50; world.camera.updateProjectionMatrix();
    },
  };
}
