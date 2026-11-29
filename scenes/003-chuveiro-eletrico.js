// 003 — Chuveiro elétrico: "Por que você não leva choque?"
import { cameraTrack, lowPolyTree, lowPolyCloud, flowParticles, smooth, clamp01, popIn } from '/engine/lib.js';

const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['A água passa encostada num fio ligado na tomada. E você não leva choque.', ['choque']],
  ['Você é um chuveiro elétrico.', ['chuveiro']],
  ['Lá dentro, você esconde um fio enrolado em espiral, pelado, dentro da água. Essa é a sua resistência.', ['resistência']],
  ['Mas a energia que chega é muita, e o fio é fininho e difícil de atravessar.'],
  ['Então a eletricidade se espreme pelo fio, e ele esquenta. É o mesmo calor da torradeira.'],
  ['Mas se o fio esquentar sem água, ele derrete em segundos.'],
  ['Então você só liga quando a água passa. A pressão empurra uma borrachinha, que encosta os contatos. Esse é o seu diafragma.', ['diafragma']],
  ['Fechou o registro? A borrachinha volta, e você desliga sozinho.'],
  ['Mas e o choque? A água da torneira também conduz eletricidade.'],
  ['Só que conduz muito mal. Pra eletricidade, o fio é uma estrada, e a água é uma trilha no mato.'],
  ['Então quase toda a corrente segue pelo fio. É o caminho mais fácil.', ['fácil']],
  ['E quando a água sai, ela se quebra em gotas. É como cortar a trilha em pedacinhos.'],
  ['Mas se alguma coisa vazar, um fio verde leva a corrente pro chão antes de chegar em você. Esse é o seu fio terra.', ['terra']],
  ['E no quadro de luz, um disjuntor especial percebe o vazamento e corta tudo em milésimos de segundo. Esse é o DR.', ['dr']],
  ['E o inverno e o verão?'],
  ['No verão, a eletricidade atravessa a resistência inteira, que é mais comprida e esquenta menos.'],
  ['No inverno, ela pega um atalho por um pedaço menor do fio. Passa mais corrente, e a água sai mais quente.', ['atalho']],
  ['Por isso você é um comilão de energia. No inverno, você puxa o mesmo que uns cinco micro-ondas ligados juntos.'],
  ['E é por isso que o seu fio na parede tem que ser grosso. Fio fino esquenta, derrete e pode pegar fogo.', ['grosso']],
  ['Quer a água mais quente sem mexer em nada? Fecha um pouco o registro. A mesma energia esquenta menos água, e ela sai mais quente.', ['registro']],
  ['Em muitos países, quase ninguém usa você. Mas no Brasil, você está na maioria das casas.'],
  ['Você é um chuveiro elétrico.', ['elétrico']],
];
export const ctaAfter = 13; // depois do DR
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mat, mesh } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG;
  const seg = (t) => Math.floor(S(t));
  const fr = (t) => S(t) - seg(t);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const box = (w, h, d, x, y, z, m, parent = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, parent); b.position.set(x, y, z); return b; };
  const cyl = (rt, rb, h, x, y, z, m, parent = scene, seg = 16) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, parent); c.position.set(x, y, z); return c; };
  const group = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); return g; };

  // chão de estúdio (neutro) em vez de grama
  const floor = mesh(new THREE.CircleGeometry(120, 40), mat('#dfe8ef')); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02;
  scene.fog = new THREE.Fog('#dfe8ef', 50, 170);
  lowPolyCloud(THREE, world, -10, 22, -40, 2.2); lowPolyCloud(THREE, world, 16, 26, -55, 2.6);

  // ================= BANHEIRO (origem) =================
  const bath = group(0, 0, 0);
  const soil = box(6.2, 1.2, 6.2, 0, -0.62, 0, mat('#8d5a3b'), bath);
  box(6.2, 0.12, 6.2, 0, -0.03, 0, mat('#f4f6f8'), bath);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) box(0.98, 0.02, 0.98, -2.5 + i, 0.04, -2.5 + j, mat('#c9e3f2'), bath);
  const wallMat = mat('#d6eefa');
  box(6.2, 4.4, 0.2, 0, 2.2, -3.1, wallMat, bath);
  box(0.2, 4.4, 6.2, -3.1, 2.2, 0, wallMat, bath);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) box(0.95, 0.02, 0.02, -2.5 + i, 0.5 + k * 1.1, -2.99, mat('#b9dbee'), bath);
  // ralo, tapete, toalha
  cyl(0.18, 0.18, 0.02, 0, 0.06, -1.6, mat('#9aa5ae'), bath, 12);
  const towel = box(0.7, 1.1, 0.08, -2.0, 2.2, -2.95, mat('#ff8a65'), bath);
  box(0.9, 0.04, 0.1, -2.0, 2.8, -2.95, mat('#9aa5ae'), bath);
  // chuveiro
  const SH = V(0, 2.75, -2.45);
  const shower = group(SH.x, SH.y, SH.z);
  box(0.12, 0.12, 0.5, 0, 0.1, -0.3, mat('#d7dde2'), shower);          // cano
  const body = mesh(new THREE.SphereGeometry(0.32, 12, 8), mat('#ffffff'), shower); body.scale.set(1, 0.8, 1);
  const plate = cyl(0.45, 0.4, 0.12, 0, -0.3, 0.1, mat('#f2f4f6'), shower, 18);
  for (let k = 0; k < 12; k++) {
    const a = k * 0.52, r = 0.12 + (k % 3) * 0.09;
    cyl(0.025, 0.025, 0.02, Math.cos(a) * r, -0.37, 0.1 + Math.sin(a) * r, mat('#9aa5ae'), shower, 6);
  }
  const knob = new THREE.Group(); knob.position.set(0.32, -0.15, 0.1); shower.add(knob);
  const kb = cyl(0.08, 0.08, 0.1, 0, 0, 0, mat('#2f7bf5'), knob, 10); kb.rotation.z = Math.PI / 2;
  const kr = mesh(new THREE.CylinderGeometry(0.081, 0.081, 0.101, 10, 1, false, 0, Math.PI), mat('#e53935'), knob); kr.rotation.z = Math.PI / 2;
  // fios do chuveiro (preto/vermelho) e fio terra verde descendo a parede até o chão
  box(0.03, 1.2, 0.03, 0.08, 3.4, -2.97, mat('#222'), bath); box(0.03, 1.2, 0.03, 0.14, 3.4, -2.97, mat('#d32f2f'), bath);
  const earthPts = [V(-0.2, 2.85, -2.75), V(-0.6, 2.95, -2.97), V(-1.3, 2.6, -2.97), V(-1.3, 0.2, -2.97), V(-1.3, -0.4, -2.6), V(-1.3, -0.95, -2.3)];
  const earthCurve = new THREE.CatmullRomCurve3(earthPts);
  const earthMat = mat('#2e7d32', { emissive: '#43a047', emissiveIntensity: 0 });
  mesh(new THREE.TubeGeometry(earthCurve, 60, 0.03, 6), earthMat, bath);
  const stake = cyl(0.05, 0.05, 0.9, -1.3, -1.0, -2.3, mat('#c27a3a', { metalness: 0.4 }), bath, 8);
  const earthFlow = flowParticles(THREE, world, earthCurve, 12, 0.05, () => new THREE.Color('#ffd21f'), 0.6);
  earthFlow.mesh.material.emissive = new THREE.Color('#ffb300'); earthFlow.mesh.material.emissiveIntensity = 0.8;
  // registro
  const valve = new THREE.Group(); valve.position.set(0.9, 1.3, -2.95); bath.add(valve);
  cyl(0.12, 0.12, 0.1, 0, 0, 0.05, mat('#cfd8dc', { metalness: 0.5, roughness: 0.3 }), valve, 12).rotation.x = Math.PI / 2;
  const handle = new THREE.Group(); handle.position.z = 0.12; valve.add(handle);
  box(0.36, 0.06, 0.06, 0, 0, 0, mat('#b0bec5', { metalness: 0.5 }), handle);
  box(0.06, 0.36, 0.06, 0, 0, 0, mat('#b0bec5', { metalness: 0.5 }), handle);
  // gotas e vapor
  const dropMat = new THREE.MeshStandardMaterial({ color: '#7cc8ff', emissive: '#4fa3e0', emissiveIntensity: 0.3, transparent: true, opacity: 0.85, flatShading: true });
  const NDROP = 90;
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 0), dropMat, NDROP); scene.add(drops);
  drops.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NDROP * 3), 3);
  const m4 = new THREE.Matrix4();
  const steam = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0.3 })); scene.add(m); return m; });

  // ================= CHUVEIRO GIGANTE EM CORTE =================
  const C = V(30, 0, 0);
  const cut = group(C.x, C.y, C.z);
  box(8, 0.2, 8, 0, -0.1, 0, mat('#eef3f6'), cut);
  const shellMat = mat('#ffffff', { transparent: true, opacity: 0.18, depthWrite: false });
  const shell = cyl(1.7, 1.7, 1.6, 0, 3.0, 0, shellMat, cut, 28);
  cyl(1.75, 1.75, 0.1, 0, 3.85, 0, mat('#f5f5f5', { transparent: true, opacity: 0.5 }), cut, 28);
  const cplate = cyl(1.75, 1.6, 0.14, 0, 2.15, 0, mat('#e9edf0'), cut, 28);
  cyl(0.18, 0.18, 1.6, 0.9, 4.6, 0, mat('#90a4ae'), cut, 10);       // entrada de água
  cyl(1.0, 1.0, 0.01, 0, 2.23, 0, mat('#cfd8dc'), cut, 24);
  // resistência em espiral
  const COIL_R = 1.0, TURNS = 5, Y0 = 3.45, Y1 = 2.55;
  const helix = (u) => { const a = u * TURNS * Math.PI * 2; return V(Math.cos(a) * COIL_R, Y0 + (Y1 - Y0) * u, Math.sin(a) * COIL_R); };
  const coilCurve = new THREE.CatmullRomCurve3(Array.from({ length: 200 }, (_, i) => helix(i / 199)));
  const coilMat = mat('#a1887f', { metalness: 0.4, roughness: 0.4, emissive: '#ff6d00', emissiveIntensity: 0 });
  const coilMatHalf = mat('#a1887f', { metalness: 0.4, roughness: 0.4, emissive: '#ff6d00', emissiveIntensity: 0 });
  const coilTop = new THREE.CatmullRomCurve3(Array.from({ length: 100 }, (_, i) => helix((i / 99) * 0.5)));
  const coilBot = new THREE.CatmullRomCurve3(Array.from({ length: 100 }, (_, i) => helix(0.5 + (i / 99) * 0.5)));
  const coilA = mesh(new THREE.TubeGeometry(coilTop, 200, 0.05, 6), coilMat, cut);
  const coilB = mesh(new THREE.TubeGeometry(coilBot, 200, 0.05, 6), coilMatHalf, cut);
  // pedaço "derretido" (frase 5)
  const broken = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => helix(0.32 + i * 0.004))), 40, 0.05, 6), mat('#4e342e', { emissive: '#ff3d00', emissiveIntensity: 1 }), cut);
  broken.visible = false;
  // terminais e diafragma
  const termA = cyl(0.06, 0.06, 1.1, COIL_R, 4.05, 0, mat('#ffca28', { metalness: 0.6 }), cut, 8);
  const pBot = helix(1), pMid = helix(0.5);
  const retPts = [pBot, V(pBot.x * 0.3, 2.6, pBot.z * 0.3), V(-0.4, 3.0, 0), V(-0.4, 4.6, 0)];
  const midPts = [pMid, V(pMid.x * 0.4, 3.05, pMid.z * 0.4 + 0.3), V(0.2, 3.3, 0.3), V(0.2, 4.6, 0.3)];
  const retCurve = new THREE.CatmullRomCurve3(retPts), midCurve = new THREE.CatmullRomCurve3(midPts);
  mesh(new THREE.TubeGeometry(retCurve, 40, 0.035, 6), mat('#ffca28', { metalness: 0.6 }), cut);
  const tapMat = mat('#ffca28', { metalness: 0.6, emissive: '#ffd21f', emissiveIntensity: 0 });
  mesh(new THREE.TubeGeometry(midCurve, 40, 0.035, 6), tapMat, cut);
  const diaphragm = cyl(0.45, 0.45, 0.06, -0.9, 3.62, 0.6, mat('#37474f'), cut, 16);
  const bridge = box(0.5, 0.04, 0.12, -0.9, 3.67, 0.6, mat('#ffca28', { metalness: 0.6 }), cut);
  const contactL = box(0.08, 0.3, 0.08, -1.12, 3.95, 0.6, mat('#ffca28', { metalness: 0.6 }), cut);
  const contactR = box(0.08, 0.3, 0.08, -0.68, 3.95, 0.6, mat('#ffca28', { metalness: 0.6 }), cut);
  const spark = mesh(new THREE.OctahedronGeometry(0.12, 0), mat('#fff59d', { emissive: '#ffee58', emissiveIntensity: 2 }), cut);
  spark.position.set(-0.9, 3.82, 0.6);
  // fluxo de água (azul -> laranja quando aquecida)
  const waterCurves = [0.72, 1.28].map((r, k) => new THREE.CatmullRomCurve3([
    V(0.9, 5.2, 0), V(0.9, 3.9, 0),
    ...Array.from({ length: 40 }, (_, i) => { const u = i / 39, a = u * Math.PI * 4 + k; return V(Math.cos(a) * r, 3.6 - u * 1.25, Math.sin(a) * r); }),
    V(0.3 * (k ? 1 : -1), 2.1, 0.2), V(0.3 * (k ? 1 : -1), 1.0, 0.2)]));
  let heat = 0, waterVis = 1;
  const cold = new THREE.Color('#4fb3ff'), warm = new THREE.Color('#ff8a3d');
  const waterFlows = waterCurves.map((c) => flowParticles(THREE, world, c, 55, 0.07, (u) => cold.clone().lerp(warm, heat * smooth((u - 0.25) / 0.5)), 0.18));
  waterFlows.forEach((w) => cut.add(w.mesh));
  // fluxo de eletricidade
  const yellow = () => new THREE.Color('#ffd21f');
  const elecPathFull = new THREE.CatmullRomCurve3([V(COIL_R, 4.6, 0), V(COIL_R, 3.5, 0), ...coilCurve.getSpacedPoints(120).slice(1), ...retCurve.getSpacedPoints(20).slice(1)]);
  const elecPathHalf = new THREE.CatmullRomCurve3([V(COIL_R, 4.6, 0), V(COIL_R, 3.5, 0), ...coilTop.getSpacedPoints(60).slice(1), ...midCurve.getSpacedPoints(20).slice(1)]);
  const elecFull = flowParticles(THREE, world, elecPathFull, 60, 0.06, yellow, 0.12);
  const elecHalf = flowParticles(THREE, world, elecPathHalf, 70, 0.065, yellow, 0.3);
  [elecFull, elecHalf].forEach((e) => { e.mesh.material.emissive = new THREE.Color('#ffb300'); e.mesh.material.emissiveIntensity = 0.9; cut.add(e.mesh); });
  // fila de eletricidade "espremida" (frase 3)
  const queue = Array.from({ length: 26 }, () => { const m = mesh(new THREE.SphereGeometry(0.08, 6, 4), mat('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0.9 }), cut); m.visible = false; return m; });
  // torradeira (frase 4)
  const toaster = new THREE.Group(); toaster.position.set(-1.6, 0, 2.6); cut.add(toaster);
  box(1.3, 0.9, 0.8, 0, 0.45, 0, mat('#ef5350'), toaster);
  [-0.25, 0.25].forEach((x) => box(0.16, 0.05, 0.6, x, 0.91, 0, mat('#212121'), toaster));
  const toasts = [-0.25, 0.25].map((x) => box(0.12, 0.55, 0.5, x, 0.85, 0, mat('#d7a86e', { emissive: '#ff6d00', emissiveIntensity: 0.2 }), toaster));
  // fumaça (frase 5)
  const smoke = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: '#616161', transparent: true, flatShading: true })); cut.add(m); m.visible = false; return m; });

  // ================= ESTRADA x TRILHA =================
  const R = V(0, 0, 60);
  const rt = group(R.x, R.y, R.z);
  box(18, 0.1, 9, 0, 0.0, 0, mat('#86c25b'), rt);
  box(14, 0.08, 1.6, 0, 0.09, -1.6, mat('#455a64'), rt);
  for (let x = -6; x <= 6; x += 1.5) box(0.7, 0.01, 0.12, x, 0.14, -1.6, mat('#fff59d'), rt);
  const trailPts = Array.from({ length: 30 }, (_, i) => V(-7 + i * 0.48, 0.1, 1.8 + Math.sin(i * 0.7) * 0.5));
  const trailCurve = new THREE.CatmullRomCurve3(trailPts);
  const trailPieces = [];
  for (let i = 0; i < 28; i++) {
    const p = trailCurve.getPointAt((i + 0.5) / 28), p2 = trailCurve.getPointAt(Math.min(1, (i + 1) / 28));
    const b = box(0.52, 0.05, 0.6, p.x, 0.09, p.z, mat('#a1714a'), rt);
    b.rotation.y = -Math.atan2(p2.z - p.z, p2.x - p.x);
    trailPieces.push(b);
  }
  for (let k = 0; k < 40; k++) {
    const tf = mesh(new THREE.ConeGeometry(0.12, 0.5, 4), mat(k % 2 ? '#5a9e3a' : '#7cb342'), rt);
    const p = trailCurve.getPointAt((k * 0.618) % 1); tf.position.set(p.x + Math.sin(k) * 0.5, 0.3, p.z + (k % 2 ? 0.45 : -0.45));
  }
  [[-8, 4.5], [7, 4.2], [-3, 5], [4, -4.5]].forEach(([x, z]) => lowPolyTree(THREE, world, R.x + x, R.z + z, 1.3));
  const roadPath = new THREE.CatmullRomCurve3([V(-7, 0.3, -1.6), V(7, 0.3, -1.6)]);
  const roadFlow = flowParticles(THREE, world, roadPath, 60, 0.12, yellow, 0.35);
  const trailFlow = flowParticles(THREE, world, new THREE.CatmullRomCurve3(trailPts.map((p) => V(p.x, 0.3, p.z))), 4, 0.12, yellow, 0.05);
  [roadFlow, trailFlow].forEach((e) => { e.mesh.material.emissive = new THREE.Color('#ffb300'); e.mesh.material.emissiveIntensity = 0.9; rt.add(e.mesh); });

  // ================= QUADRO DE LUZ =================
  const P = V(-30, 0, 0);
  const pnl = group(P.x, P.y, P.z);
  box(8, 0.2, 8, 0, -0.1, 0, mat('#eef3f6'), pnl);
  box(6, 5, 0.3, 0, 2.5, -1.2, mat('#fff3e0'), pnl);
  box(2.6, 2.4, 0.25, 0, 2.6, -0.95, mat('#eceff1'), pnl);
  box(2.3, 2.1, 0.05, 0, 2.6, -0.82, mat('#cfd8dc'), pnl);
  const levers = [];
  for (let i = 0; i < 5; i++) {
    box(0.3, 0.8, 0.2, -0.85 + i * 0.35, 3.0, -0.75, mat('#ffffff'), pnl);
    const lv = box(0.1, 0.22, 0.1, -0.85 + i * 0.35, 3.12, -0.62, mat('#455a64'), pnl); levers.push(lv);
  }
  const drBody = box(0.9, 0.85, 0.22, 0, 1.95, -0.75, mat('#ffffff'), pnl);
  const drLever = new THREE.Group(); drLever.position.set(-0.15, 2.0, -0.62); pnl.add(drLever);
  box(0.14, 0.3, 0.12, 0, 0.12, 0, mat('#1565c0'), drLever);
  box(0.14, 0.14, 0.06, 0.28, 2.15, -0.62, mat('#ffd21f'), pnl);
  const flashP = mesh(new THREE.OctahedronGeometry(0.25, 0), mat('#fff59d', { emissive: '#ffee58', emissiveIntensity: 2 }), pnl); flashP.position.set(0, 2.0, -0.4);

  // ================= MICRO-ONDAS =================
  const M = V(30, 0, 30);
  const mw = group(M.x, M.y, M.z);
  box(12, 0.2, 6, 0, -0.1, 0, mat('#eef3f6'), mw);
  box(7, 1.0, 1.4, 0, 0.5, 0, mat('#8d6e63'), mw);
  const micro = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); g.position.set(i < 3 ? -2.0 + i * 2.0 : -1.0 + (i - 3) * 2.0, i < 3 ? 1.0 : 2.08, 0); mw.add(g);
    box(1.8, 1.05, 1.1, 0, 0.53, 0, mat('#eceff1'), g);
    box(1.15, 0.75, 0.02, -0.2, 0.53, 0.56, mat('#ffcc80', { emissive: '#ffb300', emissiveIntensity: 0.6 }), g);
    box(0.3, 0.75, 0.02, 0.62, 0.53, 0.56, mat('#37474f'), g);
    micro.push(g);
  }
  // chuveiro "gigante" ao lado (comparação)
  const mshower = group(M.x + 4.2, 0, M.z - 0.5);
  cyl(0.06, 0.06, 2.6, 0, 1.3, 0, mat('#b0bec5'), mshower, 8);
  const mbody = mesh(new THREE.SphereGeometry(0.6, 12, 8), mat('#ffffff'), mshower); mbody.position.y = 2.8; mbody.scale.set(1, 0.8, 1);

  // ================= FIO GROSSO x FINO =================
  const Wst = V(60, 0, 0);
  const wst = group(Wst.x, Wst.y, Wst.z);
  box(8, 0.2, 6, 0, -0.1, 0, mat('#eef3f6'), wst);
  const thick = cyl(0.22, 0.22, 5, -0.9, 2.5, 0, mat('#c27a3a', { metalness: 0.5, roughness: 0.35 }), wst, 12); 
  const thickIns = cyl(0.3, 0.3, 3.6, -0.9, 2.0, 0, mat('#212121'), wst, 12);
  const thinMat = mat('#c27a3a', { metalness: 0.5, emissive: '#ff1744', emissiveIntensity: 0 });
  const thin = cyl(0.05, 0.05, 5, 0.9, 2.5, 0, thinMat, wst, 8);
  const thinInsMat = mat('#212121');
  const thinIns = cyl(0.1, 0.1, 3.6, 0.9, 2.0, 0, thinInsMat, wst, 8);
  const flame = mesh(new THREE.ConeGeometry(0.22, 0.8, 7), new THREE.MeshStandardMaterial({ color: '#ffb300', emissive: '#ff6d00', emissiveIntensity: 1.3, flatShading: true, transparent: true }), wst);
  flame.position.set(0.9, 4.0, 0.05);
  const wsmoke = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: '#757575', transparent: true, flatShading: true })); wst.add(m); return m; });

  // ================= GLOBO (Brasil) =================
  const G = V(0, 60, -150);
  const globe = group(G.x, G.y, G.z);
  mesh(new THREE.IcosahedronGeometry(3, 2), mat('#2f7fd6'), globe);
  for (let k = 0; k < 18; k++) {
    const c = mesh(new THREE.IcosahedronGeometry(0.7 + (k % 4) * 0.25, 0), mat(k % 5 ? '#5cb85c' : '#d9c27a'), globe);
    const th = k * 2.39, ph = Math.acos(1 - 2 * ((k + 0.5) / 18)); c.position.setFromSphericalCoords(2.75, ph, th);
  }
  const brazil = mesh(new THREE.IcosahedronGeometry(1.0, 0), mat('#43a047'), globe); brazil.position.setFromSphericalCoords(2.65, Math.PI / 2 + 0.25, 0.15);
  brazil.scale.set(1, 1.15, 0.6); brazil.lookAt(G.clone().multiplyScalar(2));
  const pins = Array.from({ length: 14 }, (_, k) => {
    const g = new THREE.Group(); globe.add(g);
    const ph = Math.PI / 2 + 0.05 + (k % 4) * 0.13, th = -0.15 + ((k * 0.37) % 0.6);
    g.position.setFromSphericalCoords(3.05, ph, th);
    g.lookAt(G.clone().add(g.position.clone().multiplyScalar(3))); // aponta pra fora
    const pb = mesh(new THREE.SphereGeometry(0.14, 8, 6), mat('#ffffff'), g); pb.position.z = 0.15;
    const pp = mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.05, 10), mat('#cfd8dc'), g); pp.rotation.x = Math.PI / 2; pp.position.z = 0.05;
    return g;
  });

  // ================= RÓTULOS =================
  const A = world.anchorAt.bind(world);
  world.concept('CHOQUE?', A([C.x, 5.3, C.z]), at(0, 0.6), at(1));
  world.pill('CHUVEIRO ELÉTRICO', A([SH.x, SH.y + 0.75, SH.z + 0.3]), at(1, 0.2), at(2));
  world.pill('RESISTÊNCIA', A([C.x + 1.0, 4.35, C.z + 1.0]), at(2, 0.6), at(3));
  world.concept('QUENTE', A([C.x, 5.0, C.z]), at(4, 0.3), at(5));
  world.pill('TORRADEIRA', A([C.x - 1.6, 1.5, C.z + 2.6]), at(4, 0.6), at(5));
  world.concept('DERRETE', A([C.x, 5.0, C.z]), at(5, 0.45), at(6));
  world.pill('DIAFRAGMA', A([C.x - 0.9, 4.45, C.z + 0.6]), at(6, 0.7), at(7));
  world.concept('CHOQUE?', A([SH.x, SH.y + 0.9, SH.z + 0.6]), at(8, 0.15), at(9));
  world.pill('ESTRADA = FIO', A([R.x - 2, 1.0, R.z - 1.6]), at(9, 0.5), at(11));
  world.pill('TRILHA = ÁGUA', A([R.x + 2, 1.0, R.z + 1.9]), at(9, 0.75), at(11));
  world.concept('FÁCIL', A([R.x, 1.8, R.z - 1.6]), at(10, 0.6), at(11));
  world.pill('GOTAS', A([R.x + 2, 1.2, R.z + 1.9]), at(11, 0.5), at(12));
  world.pill('FIO TERRA', A([-1.3, 1.6, -2.7]), at(12, 0.75), at(13));
  world.concept('DR', A([P.x, 3.1, P.z - 0.3]), at(13, 0.8), at(14));
  world.pill('VERÃO', A([C.x, 4.9, C.z]), at(15, 0.15), at(16));
  world.pill('INVERNO', A([C.x, 4.9, C.z]), at(16, 0.1), at(17));
  world.concept('ATALHO', A([C.x + 0.2, 3.6, C.z + 1.6]), at(16, 0.35), at(17));
  world.pill('≈ 5 MICRO-ONDAS', A([M.x, 3.9, M.z]), at(17, 0.6), at(18));
  world.concept('GROSSO', A([Wst.x - 0.9, 5.4, Wst.z]), at(18, 0.25), at(19));
  world.pill('FINO', A([Wst.x + 0.9, 0.6, Wst.z + 0.3]), at(18, 0.5), at(19));
  world.concept('REGISTRO', A([0.6, 2.0, -2.6]), at(19, 0.3), at(20));
  world.pill('BRASIL', A([G.x + 1.6, G.y + 0.4, G.z + 3.5]), at(20, 0.55), at(21));
  world.pill('CHUVEIRO ELÉTRICO', A([SH.x, SH.y + 0.75, SH.z + 0.3]), at(21, 0.2), at(22));

  // ================= CÂMERA =================
  const c = (p) => [p[0] + C.x, p[1] + C.y, p[2] + C.z];
  const r = (p) => [p[0] + R.x, p[1] + R.y, p[2] + R.z];
  const pp = (p) => [p[0] + P.x, p[1] + P.y, p[2] + P.z];
  const mm = (p) => [p[0] + M.x, p[1] + M.y, p[2] + M.z];
  const ww = (p) => [p[0] + Wst.x, p[1] + Wst.y, p[2] + Wst.z];
  const gg = (p) => [p[0] + G.x, p[1] + G.y, p[2] + G.z];
  const shots = [
    [c([3.6, 4.6, 5.4]), c([0, 3.0, 0]), c([3.0, 4.2, 4.6]), c([0, 3.0, 0])],
    [[2.8, 2.0, 2.8], [0, 1.7, -2.2], [2.2, 2.2, 2.2], [0, 2.0, -2.3]],
    [c([0, 4.8, 8]), c([0, 3.0, 0]), c([0.6, 4.0, 5.8]), c([0, 3.0, 0])],
    [c([3.4, 5.2, 3.6]), c([0.8, 4.1, 0]), c([2.8, 4.9, 3.0]), c([0.8, 3.9, 0])],
    [c([-0.6, 3.6, 8.5]), c([-0.8, 2.0, 1.0]), c([-0.3, 3.4, 7.6]), c([-0.8, 2.1, 1.0])],
    [c([2.8, 4.2, 4.6]), c([0, 3.0, 0]), c([2.4, 4.0, 4.0]), c([0, 3.0, 0])],
    [c([-3.2, 4.8, 3.4]), c([-0.9, 3.8, 0.6]), c([-2.7, 4.5, 2.8]), c([-0.9, 3.8, 0.6])],
    [c([-2.7, 4.5, 2.8]), c([-0.9, 3.8, 0.6]), c([-3.3, 4.9, 3.5]), c([-0.9, 3.8, 0.6])],
    [[1.4, 1.6, 0.4], [0, 1.6, -2.4], [1.0, 1.4, 0.0], [0, 1.3, -2.4]],
    [r([0, 6, 8]), r([0, 0, 0]), r([1, 5, 7]), r([0, 0, 0])],
    [r([-6, 2.2, -4.5]), r([0, 0.3, -1]), r([-3, 2.2, -4.8]), r([1, 0.3, -1])],
    [r([4, 2.6, 6]), r([1, 0.2, 1.8]), r([3, 2.4, 5.4]), r([1, 0.2, 1.8])],
    [[1.6, 0.6, 2.8], [-1.3, 0.4, -2.6], [1.2, 0.3, 2.4], [-1.3, 0.0, -2.6]],
    [pp([2.0, 2.8, 3.6]), pp([0, 2.4, -0.8]), pp([1.2, 2.6, 2.8]), pp([0, 2.2, -0.8])],
    [[1.0, 2.6, -1.4], [0.32, 2.6, -2.35], [0.8, 2.55, -1.3], [0.32, 2.6, -2.35]],
    [c([4.4, 5.6, 4.8]), c([0, 3.1, 0]), c([3.6, 5.2, 4.0]), c([0, 3.0, 0])],
    [c([4.4, 5.6, 4.8]), c([0, 3.1, 0]), c([3.2, 5.0, 4.2]), c([0, 3.2, 0])],
    [mm([0.2, 3.2, 12]), mm([0.2, 1.8, 0]), mm([0, 3.0, 11]), mm([0.2, 1.8, 0])],
    [ww([-0.4, 3.4, 8]), ww([0, 2.8, 0]), ww([0.3, 3.2, 7.2]), ww([0, 2.8, 0])],
    [[2.6, 2.0, 0.2], [0.5, 1.7, -2.7], [2.2, 2.0, 0.0], [0.5, 1.75, -2.7]],
    [gg([0, 0, 13]), gg([0, 0, 0]), gg([1.5, -0.5, 11.5]), gg([0, -0.4, 0])],
    [[3.2, 2.4, 3.6], [0, 1.6, -2.2], [2.4, 2.2, 3.0], [0, 1.8, -2.3]],
  ];
  const keys = [];
  shots.forEach(([p0, l0, p1, l1], i) => { keys.push({ t: at(i), pos: p0, look: l0, cut: i > 0, linear: true }); keys.push({ t: at(i, 0.999), pos: p1, look: l1 }); });
  const cam = cameraTrack(THREE, world.camera, keys);

  // ================= ANIMAÇÃO =================
  return {
    duration,
    update(t) {
      cam(t);
      const s = seg(t), f = fr(t);
      const inS = (...xs) => xs.includes(s);

      // --- estado do chuveiro grande
      let on = 1, mode = 'verao', water = 1;
      if (s === 3) { on = 0; }
      if (s === 5) { water = 0; }
      if (s === 6) { on = smooth((f - 0.45) / 0.1); water = smooth(f / 0.3); }
      if (s === 7) { water = 1 - smooth((f - 0.15) / 0.25); on = 1 - smooth((f - 0.35) / 0.1); }
      if (s === 16) mode = 'inverno';
      heat = s === 2 ? 0.3 : s === 3 ? 0 : (s === 16 ? 1 : 0.6) * on;
      const glow = s === 5 ? 1.6 + 0.4 * Math.sin(t * 20) : (mode === 'inverno' ? 1.3 : 0.55) * on * (s === 3 ? 0 : 1);
      coilMat.emissiveIntensity = glow;
      coilMatHalf.emissiveIntensity = mode === 'inverno' ? 0.05 : glow;
      tapMat.emissiveIntensity = mode === 'inverno' ? 0.8 : 0;
      broken.visible = s === 5 && f > 0.55;
      coilA.visible = !(s === 5 && f > 0.55);
      waterVis = water;
      waterFlows.forEach((w) => w.update(t, water));
      elecFull.update(t, s === 3 || s === 16 || s === 5 ? 0 : on * (s === 15 ? 1 : 0.8));
      elecHalf.update(t, s === 16 ? 1 : 0);
      // diafragma
      const push = s === 6 ? smooth((f - 0.3) / 0.15) : s === 7 ? 1 - smooth((f - 0.3) / 0.1) : 1;
      diaphragm.position.y = 3.62 + push * 0.2; bridge.position.y = 3.67 + push * 0.2;
      spark.visible = (s === 6 && f > 0.45 && f < 0.6) || (s === 7 && f > 0.38 && f < 0.48);
      spark.scale.setScalar(0.6 + Math.abs(Math.sin(t * 40)) * 0.8);
      // fila espremida (frase 3)
      queue.forEach((m, k) => {
        m.visible = s === 3;
        const row = Math.floor(k / 2), jitter = Math.sin(t * 9 + k) * 0.04;
        m.position.set(COIL_R + (k % 2 ? 0.12 : -0.12) + jitter, 4.25 + row * 0.12 - smooth(f) * 0.15, (k % 3 - 1) * 0.08);
        m.scale.setScalar(0.9 + Math.sin(t * 7 + k) * 0.15);
      });
      // torradeira
      toaster.visible = s === 4;
      toaster.scale.setScalar(s === 4 ? popIn(f - 0.5, 0.08) : 0.001);
      toasts.forEach((b) => { b.position.y = 0.85 + (s === 4 ? Math.max(0, Math.sin((f - 0.75) * 8)) * 0.3 * (f > 0.75 ? 1 : 0) : 0); });
      // fumaça
      smoke.forEach((m, k) => {
        const life = ((t * 0.4 + k / smoke.length) % 1);
        m.visible = s === 5 && f > 0.4;
        m.position.set(Math.sin(k * 2) * 0.6, 3.6 + life * 2.2, Math.cos(k * 2) * 0.6);
        m.material.opacity = Math.sin(life * Math.PI) * 0.75; m.scale.setScalar(0.6 + life * 1.6);
      });

      // --- banheiro: água caindo / vapor / registro / botão
      const showerOn = [1, 8, 12, 14, 19, 21].includes(s);
      const regK = s === 19 ? smooth((f - 0.25) / 0.3) : 0; // registro fechando
      handle.rotation.z = regK * 1.4;
      const nVis = Math.round(NDROP * (1 - 0.6 * regK));
      const dcol = new THREE.Color('#7cc8ff').lerp(new THREE.Color('#ffab70'), regK);
      for (let k = 0; k < NDROP; k++) {
        const hsh = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
        const life = ((t * 1.3 + hsh(k + 1)) % 1);
        const a = hsh(k + 7) * Math.PI * 2, rr = 0.06 + hsh(k + 13) * 0.34;
        const x = SH.x + Math.cos(a) * rr * (1 + life * 0.6), z = SH.z + 0.1 + Math.sin(a) * rr * (1 + life * 0.6);
        const y = SH.y - 0.4 - life * 2.4;
        const sc = showerOn && k < nVis ? 1 : 0;
        m4.makeScale(sc, sc * 2.2, sc).setPosition(x, Math.max(0.08, y), z);
        drops.setMatrixAt(k, m4); drops.setColorAt(k, dcol);
      }
      drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true;
      steam.forEach((m, k) => {
        const life = ((t * 0.18 + k / steam.length) % 1);
        m.visible = showerOn && (s === 1 || s === 21 || s === 19);
        m.position.set(SH.x + Math.sin(k * 3.1) * 1.2, 0.5 + life * 3.2, SH.z + 0.9 + Math.cos(k * 2.3) * 0.8);
        m.material.opacity = Math.sin(life * Math.PI) * (0.25 + 0.3 * regK); m.scale.setScalar(0.8 + life * 2);
      });
      knob.rotation.x = s === 14 ? Math.sin(f * 7) * 1.2 : 0;
      earthMat.emissiveIntensity = s === 12 ? 0.6 : 0;
      earthFlow.update(t, s === 12 && f > 0.3 ? 1 : 0);

      // --- estrada x trilha
      roadFlow.update(t, inS(9, 10, 11) ? 1 : 0);
      trailFlow.update(t, inS(9, 10) ? 1 : 0);
      trailPieces.forEach((b, i) => {
        const split = s === 11 ? smooth((f - 0.35) / 0.3) : 0;
        b.scale.x = 1 - 0.55 * split * (i % 2 ? 1 : 0.3);
        b.visible = !(split > 0.5 && i % 3 === 1);
      });

      // --- quadro: DR desarma
      const trip = s === 13 ? smooth((f - 0.55) / 0.06) : 0;
      drLever.rotation.x = trip * 2.4;
      flashP.visible = s === 13 && f > 0.55 && f < 0.65;

      // --- micro-ondas aparecendo
      micro.forEach((g, i) => { const k = s === 17 ? popIn(f - 0.45 - i * 0.07, 0.08) : 0; g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.01; });

      // --- fio fino esquentando
      const hot = s === 18 ? smooth((f - 0.45) / 0.3) : 0;
      thinMat.emissiveIntensity = hot * 1.4;
      thinIns.visible = !(s === 18 && f > 0.7);
      flame.visible = s === 18 && f > 0.72;
      flame.scale.set(1 + Math.sin(t * 23) * 0.1, 1 + Math.sin(t * 31) * 0.2, 1);
      wsmoke.forEach((m, k) => {
        const life = ((t * 0.35 + k / wsmoke.length) % 1);
        m.visible = s === 18 && f > 0.6;
        m.position.set(0.9 + Math.sin(k) * 0.3, 4.2 + life * 2, 0); m.material.opacity = Math.sin(life * Math.PI) * 0.6; m.scale.setScalar(0.5 + life * 1.5);
      });

      // --- globo
      globe.rotation.y = s === 20 ? 0.35 - f * 0.2 : t * 0.1;
      pins.forEach((g, k) => { const k2 = s === 20 ? popIn(f - 0.5 - k * 0.025, 0.08) : 0; g.scale.setScalar(Math.max(0.001, k2)); });
    },
  };
}
