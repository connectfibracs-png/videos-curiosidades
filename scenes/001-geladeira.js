// 001 — Geladeira: "Geladeira não fabrica frio"
// Tempo da cena: cada frase ocupa SEG segundos de "tempo de cena"; o render estica/encolhe
// cada trecho pra bater com a fala real (ver engine/render.mjs).
import { cameraTrack, lowPolyTree, lowPolyCloud, flowParticles, smooth, clamp01, popIn } from '/engine/lib.js';

const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Encosta a mão atrás da sua geladeira. Tá quente.', ['quente']],
  ['Porque geladeira não fabrica frio. Ela tira o calor de dentro e joga aqui fora.'],
  ['Você é uma geladeira.', ['geladeira']],
  ['Mas toda vez que alguém abre a porta, o ar quente da cozinha entra.'],
  ['Então você usa um gás que corre num cano fechado, dando voltas sem parar.'],
  ['Mas gás solto não carrega calor nenhum.'],
  ['Então, lá embaixo, um motor aperta esse gás com força. Esse é o seu compressor.', ['compressor']],
  ['Gás apertado esquenta, e sai dali a mais de quarenta graus.'],
  ['Mas esse calor precisa ir embora.'],
  ['Então o gás passa por um cano em zigue-zague aqui atrás e solta o calor na cozinha. Essa é a sua serpentina.', ['serpentina']],
  ['Esfriando, o gás vira líquido.'],
  ['Mas líquido apertado não gela nada.'],
  ['Então ele passa por um cano fininho e comprido, e do outro lado a pressão despenca. Esse é o seu tubo capilar.', ['tubo', 'capilar']],
  ['Sem pressão, o líquido ferve e vira gás de novo, a uns vinte graus abaixo de zero.'],
  ['E pra ferver, ele rouba o calor de tudo em volta. É o mesmo friozinho de quando você passa álcool na mão.'],
  ['Esse é o seu evaporador. E o gás volta pro compressor pra começar tudo de novo.', ['evaporador']],
  ['Mas se você ficar ligada o tempo todo, congela até a alface.'],
  ['Então um sensor mede a temperatura e liga e desliga o motor sozinho. Esse é o seu termostato.', ['termostato']],
  ['É por isso que às vezes você faz aquele zumbido, e depois fica quieta.'],
  ['Mas o ar gelado escapa por qualquer fresta da porta.'],
  ['Então a borracha da porta tem um ímã escondido lá dentro, que gruda no metal. Essa é a sua vedação.', ['ímã']],
  ['Mas a umidade do ar vira gelo no evaporador, e gelo atrapalha o frio.'],
  ['Então, se você é frost free, algumas vezes por dia uma resistência esquenta e derrete esse gelo. Esse é o seu degelo.', ['degelo']],
  ['A água escorre até uma bandeja em cima do compressor e evapora com o calor dele.'],
  ['Antigamente, o seu gás era o CFC, que abria buraco na camada de ozônio.'],
  ['Hoje, na maioria das geladeiras, ele é o isobutano. Da mesma família do gás de isqueiro.', ['isobutano']],
  ['E abrir a porta pra refrescar a cozinha? Não funciona.'],
  ['Todo calor que você tira da frente, joga atrás, e ainda soma o calor do motor. A cozinha esquenta.', ['esquenta']],
  ['Você não fabrica frio. Você é uma bomba de calor que trabalha o dia inteiro, em quase todas as casas do Brasil.'],
  ['Você é uma geladeira.', ['geladeira']],
];
export const ctaAfter = 15; // depois do evaporador
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mat, mesh } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG; // índice da frase (contínuo)
  const inSeg = (t, a, b = a) => S(t) >= a && S(t) < b + 1;
  const segK = (t, i, f0 = 0, f1 = 1) => smooth((S(t) - i - f0) / Math.max(1e-3, f1 - f0)); // 0→1 dentro da frase i

  // ================= Cenário: cozinha em diorama =================
  const grass = mesh(new THREE.CircleGeometry(120, 40), mat('#7cc95a'));
  grass.rotation.x = -Math.PI / 2;
  const slab = mesh(new THREE.BoxGeometry(9, 0.4, 7), mat('#d9c7a5'));
  slab.position.set(-1, -0.18, -0.5);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
    if ((i + j) % 2) continue;
    mesh(new THREE.BoxGeometry(0.98, 0.02, 0.98), mat('#c9b48e')).position.set(-5 + i + 0.5, 0.03, -4 + j + 0.5);
  }
  const counter = mesh(new THREE.BoxGeometry(3, 1.8, 1.3), mat('#f08a4b')); counter.position.set(-3.4, 0.9, -1.0);
  mesh(new THREE.BoxGeometry(3.1, 0.12, 1.4), mat('#5b4a3a')).position.set(-3.4, 1.86, -1.0);
  mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.45, 8), mat('#d64545')).position.set(-3.9, 2.15, -1.0);
  mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 8), mat('#3a7bd5')).position.set(-2.9, 2.07, -1.1);
  [[-9, -8, 1.3], [7, -9, 1.6], [-12, 3, 1.4], [10, 2, 1.2], [3, -14, 1.8], [-5, -15, 1.5], [14, -6, 1.3], [-15, -4, 1.6]]
    .forEach(([x, z, s]) => lowPolyTree(THREE, world, x, z, s));
  lowPolyCloud(THREE, world, -10, 22, -40, 2.2);
  lowPolyCloud(THREE, world, 14, 26, -50, 2.6);
  lowPolyCloud(THREE, world, 2, 30, -70, 3);
  lowPolyCloud(THREE, world, -20, 28, 30, 2.4);

  // Termômetro da cozinha (cenas 26–27)
  const thermo = new THREE.Group(); thermo.position.set(2.3, 0, 1.6); scene.add(thermo);
  mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), mat('#555c66'), thermo).position.y = 0.04;
  const glass = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 10), mat('#ffffff', { transparent: true, opacity: 0.45 }), thermo); glass.position.y = 1.3;
  const bulb = mesh(new THREE.SphereGeometry(0.24, 10, 8), mat('#e53935'), thermo); bulb.position.y = 0.3;
  const fill = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), mat('#e53935'), thermo);
  thermo.visible = false;

  // ================= Geladeira =================
  const fridge = new THREE.Group(); scene.add(fridge);
  const W = 1.5, H = 3.2, D = 1.3;
  const shellMat = mat('#eef2f5', { transparent: true });
  const doorMat = mat('#f4f7f9', { transparent: true });
  const handleMat = mat('#9aa5ae', { transparent: true });
  const fadeMats = [shellMat, doorMat, handleMat];
  const box = (w, h, d, x, y, z, m, parent = fridge) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, parent); b.position.set(x, y, z); return b; };
  box(W, H, 0.06, 0, H / 2 + 0.1, -D / 2, shellMat);
  const sides = [box(0.06, H, D, -W / 2, H / 2 + 0.1, 0, shellMat), box(0.06, H, D, W / 2, H / 2 + 0.1, 0, shellMat),
    box(W, 0.06, D, 0, H + 0.1, 0, shellMat)];
  box(W, 0.1, D, 0, 0.12, 0, mat('#d5dbe0'));
  const inner = mat('#dbe9f2');
  [2.3, 1.6, 0.95].forEach((y) => box(W - 0.12, 0.04, D - 0.1, 0, y, 0, inner));
  box(W - 0.12, 0.04, D - 0.1, 0, 1.2, 0, inner).visible = false;
  // comida
  box(0.28, 0.5, 0.28, -0.4, 1.87, 0.1, mat('#ffffff')); box(0.29, 0.08, 0.29, -0.4, 2.15, 0.1, mat('#3a7bd5'));
  const bottle = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.6, 7), mat('#4caf50'), fridge); bottle.position.set(0.35, 1.92, 0.15);
  const cake = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 9), mat('#f6c1d1'), fridge); cake.position.set(0.25, 2.45, 0);
  const foods = [bottle, cake];
  for (let k = 0; k < 4; k++) {
    const a = mesh(new THREE.IcosahedronGeometry(0.13, 0), mat(k % 2 ? '#e53935' : '#ff7043'), fridge);
    a.position.set(-0.3 + k * 0.2, 1.71, 0.2 - (k % 2) * 0.15); foods.push(a);
  }
  // alface (gaveta de baixo)
  const lettuceMats = [];
  const lettuce = new THREE.Group(); lettuce.position.set(0.1, 1.15, 0.15); fridge.add(lettuce);
  for (let k = 0; k < 7; k++) {
    const m = mat(k % 2 ? '#6ccf4f' : '#8fdc5f'); lettuceMats.push(m);
    const l = mesh(new THREE.IcosahedronGeometry(0.16 + (k % 3) * 0.03, 0), m, lettuce);
    l.position.set(Math.cos(k * 0.9) * 0.18, (k % 3) * 0.06, Math.sin(k * 0.9) * 0.12);
  }
  // termostato (dentro, em cima)
  const thermostat = new THREE.Group(); thermostat.position.set(-0.5, 2.95, 0.25); fridge.add(thermostat);
  box(0.36, 0.2, 0.2, 0, 0, 0, mat('#ffffff'), thermostat);
  const dial = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), mat('#2f7bf5'), thermostat);
  dial.rotation.x = Math.PI / 2; dial.position.set(0.06, 0, 0.11);
  dial.add(box(0.02, 0.07, 0.02, 0, 0.04, 0.03, mat('#ffffff'), dial));

  // Portas
  const makeDoor = (h, y) => {
    const pivot = new THREE.Group(); pivot.position.set(W / 2, y, D / 2); fridge.add(pivot);
    box(W, h, 0.1, -W / 2, 0, 0.05, doorMat, pivot);
    box(0.06, h * 0.45, 0.08, -W + 0.18, 0, 0.16, handleMat, pivot);
    // borracha (vedação) em volta da porta, lado de dentro
    const gasket = mat('#2b2f36', { transparent: true }); fadeMats.push(gasket);
    box(0.05, h - 0.06, 0.05, -W + 0.04, 0, -0.02, gasket, pivot);
    box(W - 0.08, 0.05, 0.05, -W / 2, h / 2 - 0.04, -0.02, gasket, pivot);
    box(W - 0.08, 0.05, 0.05, -W / 2, -h / 2 + 0.04, -0.02, gasket, pivot);
    return pivot;
  };
  const doorTop = makeDoor(2.05, 2.15);
  makeDoor(1.0, 0.62);
  // ímã escondido na borracha (cena 20)
  const magnet = new THREE.Group(); magnet.position.set(-W + 0.04, -0.2, 0.02); doorTop.add(magnet);
  box(0.05, 0.5, 0.05, 0, 0, 0, mat('#e53935', { emissive: '#e53935', emissiveIntensity: 0.4 }), magnet);
  box(0.05, 0.12, 0.05, 0, 0.31, 0, mat('#d9dde2'), magnet);
  box(0.05, 0.12, 0.05, 0, -0.31, 0, mat('#d9dde2'), magnet);

  // Compressor + bandeja de degelo
  const comp = mesh(new THREE.CapsuleGeometry(0.22, 0.25, 3, 8), mat('#2b2f36'), fridge);
  comp.rotation.z = Math.PI / 2; comp.position.set(0.25, 0.35, -D / 2 - 0.3);
  box(0.8, 0.08, 0.5, 0.25, 0.1, -D / 2 - 0.3, mat('#555c66'));
  const tray = box(0.6, 0.06, 0.36, 0.25, 0.66, -D / 2 - 0.3, mat('#c9d1d8'));
  const trayWater = box(0.52, 0.03, 0.28, 0.25, 0.7, -D / 2 - 0.3, mat('#4fb3ff', { emissive: '#1e88e5', emissiveIntensity: 0.3 }));

  // ================= Circuito do gás =================
  const bz = -D / 2 - 0.12, inZ = -D / 2 + 0.15;
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const pts = [P(0.25, 0.35, -D / 2 - 0.3), P(0.55, 0.45, bz)];
  for (let k = 0; k < 7; k++) {
    const y = 0.6 + k * 0.33;
    pts.push(P(k % 2 ? -0.55 : 0.55, y, bz)); pts.push(P(k % 2 ? 0.55 : -0.55, y + 0.16, bz));
  }
  const iCoilEnd = pts.length - 1;
  pts.push(P(0.45, 2.95, bz), P(0.5, 3.12, bz - 0.02));            // capilar (sobe)
  pts.push(P(0.42, 3.05, inZ));                                       // entra
  const iEvapStart = pts.length - 1;
  pts.push(P(-0.5, 2.9, inZ), P(0.5, 2.78, inZ), P(-0.5, 2.66, inZ), P(0.4, 2.55, inZ));
  const iEvapEnd = pts.length - 1;
  pts.push(P(-0.62, 1.4, inZ - 0.05), P(-0.62, 0.45, bz), P(-0.05, 0.33, -D / 2 - 0.3));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2);
  // u (0–1, por comprimento) mais próximo de cada ponto-chave
  const samples = Array.from({ length: 2000 }, (_, i) => curve.getPointAt(i / 2000));
  const uOf = (v) => { let b = 0, bd = 1e9; samples.forEach((p, i) => { const d = p.distanceToSquared(v); if (d < bd) { bd = d; b = i; } }); return b / 2000; };
  const uCoilEnd = uOf(pts[iCoilEnd]), uEvapStart = uOf(pts[iEvapStart]), uEvapEnd = uOf(pts[iEvapEnd]);
  const sub = (u0, u1, n = 120) => new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(u0 + (u1 - u0) * i / n)));
  const tubeMats = {};
  const tube = (name, u0, u1, r, color) => {
    const m = mat(color, { roughness: 0.45, metalness: 0.3, emissive: '#ffffff', emissiveIntensity: 0 });
    tubeMats[name] = m; mesh(new THREE.TubeGeometry(sub(u0, u1), 160, r, 6, false), m, fridge);
  };
  tube('serpentina', 0.0, uCoilEnd, 0.045, '#b87333');
  tube('capilar', uCoilEnd, uEvapStart, 0.018, '#d4a84a');
  tube('evaporador', uEvapStart, uEvapEnd, 0.06, '#aebfcc');
  tube('retorno', uEvapEnd, 0.999, 0.045, '#b87333');

  const neutral = new THREE.Color('#c9d3dc'), hot = new THREE.Color('#ff3b1f'), warm = new THREE.Color('#ffc23a');
  const cold = new THREE.Color('#33b5ff'), cool = new THREE.Color('#9fdcff');
  let phys = 0;
  const physColor = (u) => {
    if (u < uCoilEnd) return hot.clone().lerp(warm, smooth(u / uCoilEnd * 1.3 - 0.3));
    if (u < uEvapStart) return warm.clone();
    if (u < uEvapEnd) return cold.clone();
    return cold.clone().lerp(cool, (u - uEvapEnd) / (1 - uEvapEnd));
  };
  const flow = flowParticles(THREE, world, curve, 110, 0.06, (u) => neutral.clone().lerp(physColor(u), phys), 0.05);
  fridge.add(flow.mesh);

  // ================= Efeitos =================
  const puffs = (n, color, emissive) => Array.from({ length: n }, (_, k) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08 + (k % 3) * 0.035, 0),
      new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.55, transparent: true, flatShading: true }));
    fridge.add(m); m.visible = false; return m;
  });
  const heatBack = puffs(30, '#ff8a3d', '#ff6a00');   // calor subindo da serpentina
  const heatIn = puffs(16, '#ff8a3d', '#ff6a00');     // ar quente entrando / calor sendo levado
  const coldOut = puffs(20, '#9fdcff', '#33b5ff');    // ar gelado escapando
  const steam = puffs(10, '#ffffff', '#ffffff');      // vapor da bandeja
  const drops = puffs(8, '#4fb3ff', '#1e88e5');       // água do degelo
  // gelo no evaporador
  const iceMat = mat('#eef8ff', { transparent: true, opacity: 0.9, emissive: '#cfefff', emissiveIntensity: 0.25 });
  const ice = Array.from({ length: 14 }, (_, k) => {
    const m = mesh(new THREE.IcosahedronGeometry(0.09 + (k % 3) * 0.03, 0), iceMat, fridge);
    const p = curve.getPointAt(uEvapStart + (uEvapEnd - uEvapStart) * (k + 0.5) / 14);
    m.position.copy(p); m.position.z += 0.05; m.scale.setScalar(0); return m;
  });
  // resistência de degelo
  const resMat = mat('#5a2a20', { emissive: '#ff3d00', emissiveIntensity: 0 });
  const res = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(-0.6, 2.47, inZ + 0.08), P(0, 2.43, inZ + 0.1), P(0.6, 2.47, inZ + 0.08)]), 40, 0.025, 6), resMat, fridge);
  res.visible = false;
  // ondas do zumbido
  const rings = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.015, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }));
    m.position.copy(comp.position); m.rotation.y = Math.PI / 2; fridge.add(m); m.visible = false; return m;
  });
  // mão (cena 0)
  const skin = mat('#f2b98c');
  const hand = new THREE.Group(); scene.add(hand);
  box(0.42, 0.12, 0.5, 0, 0, 0, skin, hand);
  for (let k = 0; k < 4; k++) box(0.08, 0.09, 0.34, -0.15 + k * 0.1, 0, -0.4 + Math.abs(k - 1.5) * 0.03, skin, hand);
  const thumb = box(0.09, 0.09, 0.28, 0.26, 0, -0.08, skin, hand); thumb.rotation.y = -0.6;
  box(0.4, 0.14, 0.7, 0, 0, 0.55, mat('#2f7bf5'), hand); // manga
  hand.rotation.set(-Math.PI / 2 + 0.1, 0, 0);

  // ================= Outros "palcos" =================
  // Terra + camada de ozônio com buraco (cena 24)
  const E = new THREE.Vector3(0, 60, -150);
  const earth = new THREE.Group(); earth.position.copy(E); scene.add(earth);
  mesh(new THREE.IcosahedronGeometry(3, 2), mat('#2f7fd6'), earth);
  for (let k = 0; k < 18; k++) {
    const c = mesh(new THREE.IcosahedronGeometry(0.7 + (k % 4) * 0.25, 0), mat(k % 5 ? '#5cb85c' : '#d9c27a'), earth);
    const th = k * 2.39, ph = Math.acos(1 - 2 * ((k + 0.5) / 18));
    c.position.setFromSphericalCoords(2.75, ph, th);
  }
  const ozMat = new THREE.MeshStandardMaterial({ color: '#9fdcff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, flatShading: true, emissive: '#5ec8ff', emissiveIntensity: 0.4 });
  const ozone = new THREE.Mesh(new THREE.SphereGeometry(3.7, 24, 16, 0, Math.PI * 2, 0.0, Math.PI), ozMat); earth.add(ozone);
  const holeOzone = new THREE.Mesh(new THREE.SphereGeometry(3.7, 24, 16, 0, Math.PI * 2, 0.55, Math.PI - 0.55), ozMat); earth.add(holeOzone);
  holeOzone.visible = false;
  const cfcPuffs = Array.from({ length: 12 }, (_, k) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: '#b0b6bd', transparent: true, flatShading: true }));
    earth.add(m); return m;
  });
  // Isqueiro (cena 25)
  const L = new THREE.Vector3(14, 60, -150);
  const lighter = new THREE.Group(); lighter.position.copy(L); scene.add(lighter);
  box(0.8, 1.6, 0.4, 0, 0.8, 0, mat('#e53935', { transparent: true, opacity: 0.8 }), lighter);
  const liquid = box(0.7, 0.9, 0.3, 0, 0.5, 0, mat('#ffd54f', { emissive: '#ffb300', emissiveIntensity: 0.3 }), lighter);
  box(0.82, 0.35, 0.42, 0, 1.78, 0, mat('#cfd8dc', { metalness: 0.5, roughness: 0.3 }), lighter);
  const wheel = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10), mat('#78909c'), lighter); wheel.rotation.x = Math.PI / 2; wheel.position.set(0.2, 2.05, 0);
  const flame = mesh(new THREE.ConeGeometry(0.16, 0.6, 7), new THREE.MeshStandardMaterial({ color: '#ffb300', emissive: '#ff6d00', emissiveIntensity: 1.2, flatShading: true, transparent: true }), lighter);
  flame.position.set(-0.15, 2.3, 0);
  const molecule = new THREE.Group(); molecule.position.set(-1.6, 1.3, 0); lighter.add(molecule);
  const cM = mat('#37474f'), hM = mat('#ffffff');
  [[0, 0, 0], [0.45, 0.3, 0], [-0.45, 0.3, 0], [0, -0.5, 0]].forEach(([x, y, z]) => {
    const c = mesh(new THREE.IcosahedronGeometry(0.2, 1), cM, molecule); c.position.set(x, y, z);
    if (x || y) [[0.18, 0.18], [-0.18, 0.18], [0, 0.22]].forEach(([a, b]) => {
      const h = mesh(new THREE.IcosahedronGeometry(0.1, 1), hM, molecule); h.position.set(x + a * Math.sign(x || 1), y + b * Math.sign(y || 1), z + 0.12);
    });
  });
  // Casas do Brasil (cena 28)
  const houses = [];
  const roofCols = ['#d64545', '#c0392b', '#e67e22', '#8e5b3a'], wallCols = ['#fff3e0', '#ffe082', '#b3e5fc', '#c8e6c9', '#ffccbc', '#f8bbd0'];
  for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
    const r = Math.hypot(i, j);
    if (r < 2.2 || r > 9.5 || (i * 7 + j * 3) % 5 === 0) continue;
    const g = new THREE.Group();
    const hW = 1.6 + ((i * 13 + j * 7) % 3) * 0.3;
    box(hW, 1.3, 1.6, 0, 0.65, 0, mat(wallCols[Math.abs(i * 3 + j * 5) % 6]), g);
    const roof = mesh(new THREE.ConeGeometry(hW * 0.8, 0.8, 4), mat(roofCols[Math.abs(i + j) % 4]), g);
    roof.position.y = 1.7; roof.rotation.y = Math.PI / 4;
    box(0.3, 0.3, 0.05, 0, 0.75, 0.81, mat('#9fdcff', { emissive: '#33b5ff', emissiveIntensity: 0.5 }), g);
    g.position.set(i * 4.5 + ((j * 5) % 3) * 0.4, 0, j * 4.5);
    g.rotation.y = ((i * 7 + j * 11) % 4) * 0.2;
    scene.add(g); g.visible = false; houses.push({ g, r });
  }

  // ================= Rótulos =================
  const A = world.anchorAt.bind(world);
  world.concept('QUENTE', A([0, 2.4, -1.0]), at(0, 0.45), at(1));
  world.pill('GELADEIRA', A([0, 3.75, 0.4]), at(2, 0.25), at(3));
  world.pill('COMPRESSOR', comp, at(6, 0.55), at(7), [0, 0.55, 0]);
  world.concept('+40 °C', A([0.25, 1.15, -D / 2 - 0.3]), at(7, 0.5), at(8));
  world.concept('SERPENTINA', A([0, 3.2, -D / 2 - 0.35]), at(9, 0.6), at(10));
  world.concept('LÍQUIDO', A([0, 3.25, -D / 2 - 0.3]), at(10, 0.3), at(11));
  world.pill('TUBO CAPILAR', A([0.5, 3.4, -D / 2 - 0.1]), at(12, 0.65), at(13));
  world.concept('−20 °C', A([0, 3.3, inZ]), at(13, 0.6), at(14));
  world.pill('EVAPORADOR', A([0, 3.25, inZ + 0.2]), at(15, 0.05), at(15, 0.6));
  world.pill('TERMOSTATO', A([-0.5, 3.25, 0.3]), at(17, 0.6), at(18));
  world.concept('ÍMÃ', A([-0.75, 2.6, 0.75]), at(20, 0.3), at(21));
  world.pill('VEDAÇÃO', A([-0.75, 1.05, 0.75]), at(20, 0.75), at(21));
  world.concept('GELO', A([0, 3.3, inZ + 0.2]), at(21, 0.45), at(22));
  world.concept('DEGELO', A([0, 3.3, inZ + 0.2]), at(22, 0.75), at(23));
  world.pill('BANDEJA', A([0.25, 1.05, -D / 2 - 0.3]), at(23, 0.3), at(24));
  world.pill('CFC', A([E.x - 2.2, E.y + 3.6, E.z]), at(24, 0.15), at(25));
  world.concept('BURACO', A([E.x, E.y + 4.6, E.z]), at(24, 0.65), at(25));
  world.concept('ISOBUTANO', A([L.x - 0.5, L.y + 3.0, L.z]), at(25, 0.3), at(26));
  world.concept('ESQUENTA', A([0.9, 3.6, 0.2]), at(27, 0.75), at(28));
  world.concept('BRASIL', A([0, 9, 0]), at(28, 0.55), at(29));
  world.pill('GELADEIRA', A([0, 3.75, 0.4]), at(29, 0.2), at(30));

  // ================= Câmera (um plano por frase, com corte seco) =================
  const shots = [
    [[2.0, 1.7, -4.0], [0, 1.4, -0.7], [1.1, 1.6, -2.9], [0, 1.4, -0.7]],
    [[4.4, 1.9, -0.6], [0, 1.6, -0.4], [4.0, 2.1, 0.4], [0, 1.6, -0.4]],
    [[6, 4.5, 11], [-0.5, 1.6, 0], [3, 2.8, 6.5], [0, 1.7, 0]],
    [[2.7, 2.4, 5.3], [0, 1.6, 0.3], [2.2, 2.2, 4.6], [0, 1.6, 0.3]],
    [[3.8, 2.6, 3.0], [0, 1.6, -0.3], [3.4, 2.4, -2.8], [0, 1.6, -0.5]],
    [[2.1, 1.7, -2.7], [0, 1.1, -0.7], [1.8, 1.2, -2.2], [0.2, 0.6, -0.9]],
    [[1.7, 0.95, -2.3], [0.25, 0.4, -0.95], [1.2, 0.8, -1.95], [0.25, 0.4, -0.95]],
    [[-1.3, 1.0, -2.3], [0.25, 0.5, -0.95], [-1.0, 1.2, -2.5], [0.25, 0.5, -0.95]],
    [[0.6, 1.6, -4.4], [0, 1.4, -0.8], [0.4, 1.9, -4.8], [0, 1.5, -0.8]],
    [[1.8, 2.0, -4.0], [0, 1.6, -0.8], [-1.6, 2.2, -4.0], [0, 1.6, -0.8]],
    [[-1.3, 2.7, -3.1], [0, 2.3, -0.8], [-0.8, 2.9, -2.8], [0, 2.4, -0.8]],
    [[0.2, 3.5, -2.7], [0.2, 2.9, -0.7], [0.4, 3.6, -2.4], [0.2, 2.95, -0.7]],
    [[1.9, 3.6, -1.2], [0.45, 3.05, -0.65], [1.5, 3.45, -0.9], [0.45, 3.05, -0.62]],
    [[0.9, 3.0, 1.7], [0, 2.75, -0.4], [0.6, 2.9, 1.3], [0, 2.75, -0.4]],
    [[1.7, 2.3, 2.3], [0, 2.2, -0.3], [1.4, 2.5, 2.0], [0, 2.3, -0.3]],
    [[-1.9, 2.7, 1.3], [-0.5, 2.1, -0.5], [-2.0, 1.1, -1.7], [-0.3, 0.6, -0.8]],
    [[1.1, 1.35, 2.3], [0, 1.1, 0], [0.8, 1.25, 1.9], [0, 1.15, 0.1]],
    [[0.7, 3.05, 1.9], [-0.4, 2.9, 0.2], [0.4, 3.0, 1.55], [-0.45, 2.95, 0.2]],
    [[1.9, 1.0, -2.4], [0.25, 0.45, -0.95], [2.1, 1.2, -2.7], [0.25, 0.45, -0.95]],
    [[2.5, 1.3, 3.7], [0, 0.9, 0.6], [2.0, 1.1, 3.1], [0, 0.9, 0.6]],
    [[-2.4, 2.3, 2.6], [-0.7, 1.9, 0.6], [-2.0, 2.1, 2.2], [-0.7, 1.9, 0.6]],
    [[0.9, 3.0, 1.7], [0, 2.75, -0.4], [0.7, 2.9, 1.45], [0, 2.75, -0.4]],
    [[0.65, 2.85, 1.3], [0, 2.65, -0.4], [0.5, 2.8, 1.1], [0, 2.65, -0.4]],
    [[1.9, 1.3, -2.7], [0.25, 0.65, -0.95], [1.6, 1.1, -2.35], [0.25, 0.65, -0.95]],
    [[E.x, E.y + 2, E.z + 15], [E.x, E.y + 0.8, E.z], [E.x + 3, E.y + 3, E.z + 13], [E.x, E.y + 1, E.z]],
    [[L.x + 1.5, L.y + 1.2, L.z + 4.5], [L.x - 0.6, L.y + 1.4, L.z], [L.x + 0.6, L.y + 1.4, L.z + 4.0], [L.x - 0.6, L.y + 1.5, L.z]],
    [[4.8, 3.2, 7.2], [-0.4, 1.5, 0], [3.8, 2.8, 6.2], [-0.2, 1.5, 0]],
    [[6.4, 2.6, 1.0], [1.2, 1.5, 0.5], [6.8, 3.0, 2.2], [1.2, 1.6, 0.5]],
    [[7, 8, 14], [0, 0.5, 0], [26, 40, 52], [0, 0, 0]],
    [[3.1, 2.6, 6.9], [0, 1.7, 0], [2.4, 2.4, 5.6], [0, 1.75, 0]],
  ];
  const keys = [];
  shots.forEach(([p0, l0, p1, l1], i) => {
    keys.push({ t: at(i), pos: p0, look: l0, cut: i > 0, linear: true });
    keys.push({ t: at(i, 0.999), pos: p1, look: l1 });
  });
  const cam = cameraTrack(THREE, world.camera, keys);

  // ================= Animação =================
  const wave = (t) => (S(t) % 1);
  return {
    duration,
    update(t) {
      cam(t);
      const s = S(t);

      // casca transparente (corte em seção) — [início, fim, intensidade]
      const cuts = [[1.1, 2, 1], [4.15, 19, 1], [20.15, 21, 0.75], [21, 24, 1]];
      let cutK = 0;
      for (const [a, b, k] of cuts) if (s >= a && s < b) cutK = k * smooth((s - a) / 0.15);
      fadeMats.forEach((m) => { m.opacity = 1 - cutK * 0.88; m.depthWrite = cutK < 0.5; });
      sides.forEach((b) => (b.visible = cutK < 0.95));

      // porta
      let door = 0;
      if (inSeg(t, 3)) door = smooth((s - 3.15) / 0.2) * (1 - smooth((s - 3.8) / 0.15));
      if (inSeg(t, 19)) door = 0.09;
      if (inSeg(t, 20)) door = 0.09 * (1 - smooth((s - 20.55) / 0.12));
      if (s >= 26 && s < 29) door = smooth((s - 26.05) / 0.2) * 1.55;
      if (inSeg(t, 29)) door = 1.55 * (1 - smooth((s - 29.05) / 0.25));
      doorTop.rotation.y = door;
      magnet.visible = inSeg(t, 20);
      magnet.scale.setScalar(inSeg(t, 20) ? popIn(s - 20.25, 0.08) : 0.001);

      // gás: aparece na frase 4; ganha cores "físicas" a partir da 6
      phys = smooth((s - 6.4) / 0.6);
      flow.update(t, smooth((s - 4.3) / 0.3));
      const pulse = (on) => (on ? 0.25 + 0.25 * Math.sin(t * 6) : 0);
      tubeMats.serpentina.emissiveIntensity = pulse(inSeg(t, 9));
      tubeMats.capilar.emissiveIntensity = pulse(inSeg(t, 12)) * 2;
      tubeMats.evaporador.emissiveIntensity = pulse(inSeg(t, 13, 15));
      // compressor: vibra quando ligado (desliga no meio da frase 18)
      const compOn = s > 6.3 && !(s > 18.55 && s < 19);
      comp.scale.setScalar(1 + (compOn ? Math.max(0, Math.sin(t * 40)) * 0.03 : 0));
      rings.forEach((r, k) => {
        const life = ((s - 18) * 3 + k / 3) % 1;
        r.visible = inSeg(t, 18) && s < 18.55;
        r.scale.setScalar(0.6 + life * 1.6); r.material.opacity = (1 - life) * 0.8;
      });

      // calor saindo pela serpentina
      const heatOn = inSeg(t, 0, 1) || inSeg(t, 9) || inSeg(t, 27);
      heatBack.forEach((m, k) => {
        const life = ((t * 0.35 + k / heatBack.length) % 1);
        m.visible = heatOn;
        m.position.set(-0.6 + (k * 0.37) % 1.2 + Math.sin(t * 2 + k) * 0.08, 0.5 + life * 3.4, bz - 0.08 - life * 0.25);
        m.material.opacity = Math.sin(life * Math.PI) * 0.6;
        m.scale.setScalar(0.45 + life * 0.6);
      });
      // ar quente entrando (frase 3) / calor da comida indo pro evaporador (14) / ar gelado saindo pela frente (19, 27)
      heatIn.forEach((m, k) => {
        const life = ((t * 0.5 + k / heatIn.length) % 1);
        m.visible = false;
        if (inSeg(t, 3) && s > 3.25 && s < 3.85) {
          m.visible = true;
          m.position.set(-0.6 + (k % 4) * 0.35, 1.3 + (k % 5) * 0.28, 1.9 - life * 1.7);
        } else if (inSeg(t, 1) || inSeg(t, 14)) {
          m.visible = true;
          const f = foods[k % foods.length].position;
          const target = new THREE.Vector3(((k * 0.29) % 1 - 0.5) * 0.9, 2.75, inZ);
          if (inSeg(t, 1)) target.set(((k * 0.29) % 1 - 0.5) * 0.9, 1.6 + (k % 3) * 0.3, bz - 0.4);
          m.position.copy(f).lerp(target, life);
        }
        m.material.opacity = Math.sin(life * Math.PI);
      });
      coldOut.forEach((m, k) => {
        const life = ((t * 0.4 + k / coldOut.length) % 1);
        m.visible = inSeg(t, 19) || (inSeg(t, 26, 27) && s > 26.2);
        const y0 = inSeg(t, 19) ? 1.2 + (k % 5) * 0.35 : 1.0 + (k % 6) * 0.3;
        m.position.set(-0.7 + (k * 0.31) % 1.4, Math.max(0.1, y0 - life * 1.2), 0.75 + life * 1.8);
        m.material.opacity = Math.sin(life * Math.PI) * 0.9;
      });

      // alface congelando
      const frost = inSeg(t, 16) ? smooth((s - 16.35) / 0.4) : 0;
      lettuceMats.forEach((m, k) => m.color.set(k % 2 ? '#6ccf4f' : '#8fdc5f').lerp(new THREE.Color('#e6f6ff'), frost));
      // termostato: botão gira, liga/desliga
      dial.rotation.y = inSeg(t, 17) ? Math.sin((s - 17) * 6) * 0.9 : 0;
      dial.material.emissive = new THREE.Color(inSeg(t, 17) ? '#2f7bf5' : '#000000');
      dial.material.emissiveIntensity = inSeg(t, 17) ? 0.5 + 0.5 * Math.sin(t * 8) : 0;

      // gelo cresce (21) e derrete (22)
      let iceK = 0;
      if (inSeg(t, 21)) iceK = smooth((s - 21.2) / 0.6);
      if (inSeg(t, 22)) iceK = 1 - smooth((s - 22.35) / 0.4);
      ice.forEach((m, k) => m.scale.setScalar(iceK * (0.8 + (k % 3) * 0.25)));
      res.visible = inSeg(t, 22);
      resMat.emissiveIntensity = inSeg(t, 22) ? smooth((s - 22.25) / 0.15) * (1.2 + 0.3 * Math.sin(t * 10)) : 0;
      // água pingando até a bandeja e virando vapor (23)
      drops.forEach((m, k) => {
        const life = ((t * 0.7 + k / drops.length) % 1);
        m.visible = inSeg(t, 22, 23) && s > 22.5;
        m.position.set(0.25 + Math.sin(k) * 0.1, 2.4 - life * 1.7, -D / 2 - 0.25);
        m.material.opacity = 1;
      });
      steam.forEach((m, k) => {
        const life = ((t * 0.3 + k / steam.length) % 1);
        m.visible = inSeg(t, 23) && s > 23.4;
        m.position.set(0.1 + (k * 0.13) % 0.35, 0.75 + life * 1.2, -D / 2 - 0.3 + Math.sin(t + k) * 0.1);
        m.material.opacity = Math.sin(life * Math.PI) * 0.7; m.scale.setScalar(0.8 + life * 1.5);
      });
      trayWater.scale.set(1, 1, inSeg(t, 23) ? 1 - 0.7 * smooth((s - 23.45) / 0.5) : 1);

      // mão (frase 0): chega perto da serpentina e recua
      hand.visible = inSeg(t, 0);
      const reach = smooth((s - 0.05) / 0.35) - 0.6 * smooth((s - 0.6) / 0.15);
      hand.position.set(0.15, 1.5, -3.2 + reach * 1.9);

      // Terra: CFC sobe e abre o buraco
      earth.rotation.y = t * 0.15;
      const hole = inSeg(t, 24) && s > 24.55;
      ozone.visible = !hole; holeOzone.visible = hole;
      cfcPuffs.forEach((m, k) => {
        const life = clamp01((s - 24.1 - k * 0.025) / 0.45);
        m.visible = inSeg(t, 24) && life > 0 && life < 1;
        m.position.setFromSphericalCoords(3.0 + life * 1.2, 0.25 + (k % 4) * 0.12, k * 1.7 - earth.rotation.y);
        m.material.opacity = Math.sin(life * Math.PI);
      });
      // isqueiro
      flame.scale.set(1 + Math.sin(t * 23) * 0.08, 1 + Math.sin(t * 31) * 0.15, 1);
      flame.visible = inSeg(t, 25) && s > 25.15;
      molecule.rotation.y = t * 0.8; molecule.scale.setScalar(inSeg(t, 25) ? popIn(s - 25.5, 0.12) : 0);
      liquid.scale.y = 1 + Math.sin(t * 2) * 0.02;

      // termômetro da cozinha
      thermo.visible = s >= 26 && s < 28;
      const temp = 0.35 + 0.15 * Math.min(1, Math.max(0, (s - 26) / 1)) + 0.45 * smooth((s - 27.3) / 0.6);
      fill.scale.y = temp * 2; fill.position.y = 0.3 + temp;

      // casas do Brasil
      houses.forEach(({ g, r }) => {
        const k = inSeg(t, 28) ? popIn(s - 28.05 - r * 0.035, 0.1) : 0;
        g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, k));
      });
    },
  };
}
