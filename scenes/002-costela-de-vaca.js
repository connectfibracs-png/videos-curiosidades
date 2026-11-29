// 002 — Costela de vaca na estrada de chão
import { cameraTrack, lowPolyTree, lowPolyCloud, smooth, clamp01, popIn } from '/engine/lib.js';

const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Ninguém construiu essas ondas. Foram os carros. Um por um.', ['ondas']],
  ['Você é uma estrada de chão.', ['estrada']],
  ['A patrol acabou de passar, e você está lisinha.'],
  ['Mas no seu chão sempre sobra uma pedrinha, ou um montinho de terra solta.'],
  ['Então um carro passa por cima, e a roda dá um pulinho.', ['pulinho']],
  ['Na descida, ela cai com mais força e empurra a terra pra frente.'],
  ['Atrás fica um buraquinho. Na frente, um montinho novo. Essa é a sua primeira costela.', ['costela']],
  ['Mas o carro de trás vem no mesmo ritmo, pula no mesmo montinho e cai no mesmo lugar.'],
  ['Então o montinho cresce, o buraco aprofunda, e a roda pula mais alto.'],
  ['E cada pulo maior empurra mais terra. É um efeito bola de neve.', ['bola']],
  ['Depois de centenas de carros, as ondas ficam certinhas, uma atrás da outra.'],
  ['Parecem as costelas de uma vaca. Por isso o nome.', ['vaca']],
  ['Mas a culpa não é do amortecedor.'],
  ['Físicos da Universidade de Toronto testaram com uma roda dura, sem mola nenhuma, rodando em cima de areia.', ['toronto']],
  ['E as costelas apareceram do mesmo jeito.'],
  ['Só que existe um limite.'],
  ['Abaixo de uns oito quilômetros por hora, a roda não pula, e você continua lisa.', ['oito']],
  ['Mas ninguém passa a oito por hora numa estrada de chão.'],
  ['E com terra seca e solta, fica ainda pior. Na seca, o pó se espalha fácil.'],
  ['E por que parece melhor passar rápido?'],
  ['Rápido, o pneu voa de crista em crista e trepida menos.'],
  ['Mas é uma armadilha. O pneu fica pouco tempo no chão, e o freio e a curva perdem aderência.', ['armadilha']],
  ['Então a prefeitura manda a patrol, que raspa e nivela tudo de novo.', ['patrol']],
  ['Mas é só os carros voltarem, que a primeira pedrinha faz a roda pular outra vez.'],
  ['Você não foi mal feita. Você é uma estrada de chão.', ['chão']],
];
export const ctaAfter = 11; // depois da vaca
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mat, mesh } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG;
  const seg = (t) => Math.floor(S(t));
  const fr = (t) => S(t) - seg(t);           // fração dentro da frase (0–1)
  const box = (w, h, d, x, y, z, m, parent = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, parent); b.position.set(x, y, z); return b; };

  // ================= Estado da estrada por frase =================
  const LAMBDA = 0.95, ROAD_W = 2.3, Z0 = -45, Z1 = 45;
  // amp: altura das costelas; ext: até onde se espalham (|z|<ext); mound: montinho inicial
  const state = (t) => {
    const s = seg(t), f = fr(t);
    let amp = 0, ext = 0, mound = 0, dip = 0, patrolZ = null;
    if (s === 0 || s >= 10 && s <= 12 || s >= 17 && s <= 21 || s === 24) { amp = 0.12; ext = 60; }
    if (s === 5) { mound = 0.05 * smooth(f / 0.5); dip = mound * 0.8; }
    if (s === 6 || s === 7) { mound = 0.05; dip = 0.04; }
    if (s === 8) { mound = 0.05 + 0.03 * smooth(f / 0.7); dip = mound * 0.9; amp = 0.05 * smooth(f / 0.7); ext = 2.5; }
    if (s === 9) { amp = 0.08 + 0.04 * f; ext = 2.5 + 55 * smooth(f / 0.9); }
    if (s === 22) { amp = 0.12; ext = 60; patrolZ = -18 + 36 * f; }
    return { amp, ext, mound, dip, patrolZ };
  };
  const pebbleOn = (t) => { const s = seg(t); return (s >= 3 && s <= 8) || s === 23; };
  let ST = state(0);
  const heightAt = (x, z) => {
    const { amp, ext, mound, dip, patrolZ } = ST;
    const edge = 1 - smooth((Math.abs(x) - ROAD_W + 0.35) / 0.35);
    let h = 0;
    if (amp > 0) {
      const env = 1 - smooth((Math.abs(z) - ext) / 1.5);
      let k = env;
      if (patrolZ !== null) k *= smooth((z - patrolZ + 0.3) / 0.6); // atrás da patrol: liso
      h += amp * k * (0.5 + 0.5 * Math.sin((2 * Math.PI * z) / LAMBDA + Math.sin(x * 0.7) * 0.4));
    }
    if (mound) h += mound * Math.exp(-(((z - 0.95) / 0.22) ** 2)) - dip * Math.exp(-(((z - 0.45) / 0.2) ** 2));
    return h * edge;
  };

  // ================= Cenário =================
  const grass = mesh(new THREE.CircleGeometry(120, 40), mat('#86c25b')); grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02;
  // estrada deformável
  const NX = 16, NZ = 900;
  const roadGeo = new THREE.PlaneGeometry(ROAD_W * 2 + 0.6, Z1 - Z0, NX, NZ);
  roadGeo.rotateX(-Math.PI / 2);
  const roadPos = roadGeo.attributes.position;
  const baseXZ = Array.from({ length: roadPos.count }, (_, i) => [roadPos.getX(i), roadPos.getZ(i)]);
  const road = mesh(roadGeo, mat('#c98a52', { roughness: 1 }));
  road.receiveShadow = true; road.castShadow = false; road.position.y = 0.04;
  // lateral da estrada (corte em seção do lado x+)
  // painel de perfil (corte em seção ampliado 5x), flutuando ao lado da estrada
  const PZ0 = -1.2, PZ1 = 2.6, PY = 0.9, PK = 5;
  const skirtGeo = new THREE.PlaneGeometry(PZ1 - PZ0, 1, 240, 1);
  const skirtPos = skirtGeo.attributes.position;
  const skirt = mesh(skirtGeo, mat('#b06c3c', { side: THREE.DoubleSide, emissive: '#5a2e12', emissiveIntensity: 0.25 }));
  skirt.rotation.y = Math.PI / 2; skirt.position.set(ROAD_W + 0.6, 0, (PZ0 + PZ1) / 2);
  const layer = box(0.03, 0.06, PZ1 - PZ0, ROAD_W + 0.6, PY - 0.25, (PZ0 + PZ1) / 2, mat('#7a4626'));
  const updateRoad = () => {
    for (let i = 0; i < roadPos.count; i++) {
      const [x, z] = baseXZ[i];
      roadPos.setY(i, heightAt(x, z));
    }
    roadPos.needsUpdate = true; roadGeo.computeVertexNormals();
    // a saia: vértices de cima seguem a altura na borda
    for (let i = 0; i < skirtPos.count; i++) {
      const top = i <= 240;
      const zz = (PZ0 + PZ1) / 2 - skirtPos.getX(i); // por causa da rotação
      skirtPos.setY(i, top ? PY + heightAt(0.68, zz) * PK : PY - 0.3);
    }
    skirtPos.needsUpdate = true; skirtGeo.computeVertexNormals();
  };
  // pedrinha
  const pebble = mesh(new THREE.DodecahedronGeometry(0.07, 0), mat('#8d8d8d'));
  pebble.position.set(0.68, 0.08, 0);
  // cerca, mato, árvores, morros
  const postMat = mat('#8b5a2b'), wireMat = mat('#6d4c41');
  // cerca: o trecho perto do centro some nos closes (pra câmera não ficar atrás do mourão)
  const fenceNear = [];
  [-1, 1].forEach((sx) => {
    for (let z = Z0; z <= Z1; z += 2.5) { const b = box(0.12, 1.0, 0.12, sx * 3.6, 0.5, z, postMat); if (Math.abs(z) < 9) fenceNear.push(b); }
    [0.45, 0.8].forEach((y) => {
      box(0.03, 0.03, Z1 - 9 - 0.1, sx * 3.6, y, (Z1 + 9) / 2 + 0.05, wireMat);
      box(0.03, 0.03, -9 - Z0 - 0.1, sx * 3.6, y, (Z0 - 9) / 2 - 0.05, wireMat);
      fenceNear.push(box(0.03, 0.03, 18, sx * 3.6, y, 0, wireMat));
    });
  });
  const tuftMat = [mat('#6fae45'), mat('#9ccc65'), mat('#c5b358')];
  for (let k = 0; k < 220; k++) {
    const side = k % 2 ? 1 : -1, x = side * (2.6 + ((k * 37) % 100) / 100 * 14), z = Z0 + ((k * 53) % 900) / 10;
    const tuft = mesh(new THREE.ConeGeometry(0.12 + (k % 3) * 0.05, 0.35 + (k % 4) * 0.1, 4), tuftMat[k % 3]);
    tuft.position.set(x, 0.15, z);
  }
  [[-8, -6, 1.5], [9, 4, 1.7], [-12, 14, 1.4], [13, -14, 1.8], [-7, 26, 1.6], [8, 30, 1.3], [-14, -24, 1.7], [11, -30, 1.5], [6, 16, 1.2]]
    .forEach(([x, z, s]) => lowPolyTree(THREE, world, x, z, s));
  [[-60, -70, 22], [50, -80, 26], [0, -100, 30], [-70, 30, 20], [70, 40, 24]].forEach(([x, z, r]) => {
    const hill = mesh(new THREE.IcosahedronGeometry(r, 1), mat('#7cb956')); hill.scale.y = 0.35; hill.position.set(x, -2, z);
  });
  lowPolyCloud(THREE, world, -10, 22, -40, 2.2); lowPolyCloud(THREE, world, 16, 26, -55, 2.6); lowPolyCloud(THREE, world, -18, 24, 30, 2.4);

  // vaca (frase 11)
  const cow = new THREE.Group(); cow.position.set(5.2, 0, 1.5); cow.rotation.y = -1.2; scene.add(cow);
  const white = mat('#f5f5f5'), black = mat('#2b2b2b'), pink = mat('#f4a7b9');
  box(1.6, 0.8, 0.8, 0, 1.1, 0, white, cow);
  [[-0.4, 1.3, 0.41], [0.35, 1.0, 0.41], [0.1, 1.35, -0.41], [-0.5, 0.95, -0.41]].forEach(([x, y, z]) => box(0.4, 0.3, 0.02, x, y, z, black, cow));
  box(0.5, 0.45, 0.5, 1.0, 1.45, 0, white, cow);
  box(0.3, 0.22, 0.42, 1.28, 1.32, 0, pink, cow);
  [[-0.12], [0.12]].forEach(([z]) => box(0.06, 0.18, 0.06, 0.95, 1.75, z * 2, mat('#d7ccc8'), cow));
  [[-0.6, -0.28], [-0.6, 0.28], [0.6, -0.28], [0.6, 0.28]].forEach(([x, z]) => box(0.18, 0.7, 0.18, x, 0.35, z, white, cow));
  // costelas da vaca (desenhadas de leve)
  for (let k = 0; k < 4; k++) box(0.05, 0.5, 0.02, -0.3 + k * 0.2, 1.1, 0.415, mat('#d9d9d9'), cow);

  // ================= Carros =================
  const makeCar = (color, isPatrol = false) => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const bodyMat = mat(color, { transparent: true });
    const wheels = [];
    if (!isPatrol) {
      box(1.6, 0.45, 2.6, 0, 0.62, 0, bodyMat, body);
      box(1.4, 0.45, 1.3, 0, 1.05, -0.15, bodyMat, body);
      box(1.3, 0.36, 1.18, 0, 1.06, -0.15, mat('#9fd3ff', { emissive: '#4fa3e0', emissiveIntensity: 0.2 }), body);
      box(1.62, 0.12, 0.1, 0, 0.55, 1.31, mat('#fff59d', { emissive: '#ffee58', emissiveIntensity: 0.5 }), body);
      [[-0.78, 0.85], [0.78, 0.85], [-0.78, -0.85], [0.78, -0.85]].forEach(([x, z]) => wheels.push({ x, z, r: 0.32 }));
    } else {
      box(1.4, 0.5, 4.2, 0, 0.9, 0, bodyMat, body);
      box(1.2, 0.9, 1.0, 0, 1.6, -1.1, bodyMat, body);
      box(1.1, 0.6, 0.9, 0, 1.75, -1.1, mat('#9fd3ff'), body);
      const blade = box(2.6, 0.35, 0.12, 0, 0.18, 0.3, mat('#78909c', { metalness: 0.4, roughness: 0.4 }), body);
      blade.rotation.y = 0.35;
      box(0.08, 0.5, 0.08, 0, 0.5, 0.3, mat('#555'), body);
      [[-0.75, 1.7], [0.75, 1.7], [-0.75, -1.2], [0.75, -1.2], [-0.75, -1.9], [0.75, -1.9]].forEach(([x, z]) => wheels.push({ x, z, r: 0.42 }));
    }
    wheels.forEach((w) => {
      const wg = new THREE.Group(); g.add(wg);
      const tire = mesh(new THREE.CylinderGeometry(w.r, w.r, 0.32, 10), mat('#262626'), wg); tire.rotation.z = Math.PI / 2;
      const hub = mesh(new THREE.CylinderGeometry(w.r * 0.5, w.r * 0.5, 0.34, 6), mat('#cfd8dc'), wg); hub.rotation.z = Math.PI / 2;
      w.g = wg;
    });
    // mola/amortecedor (só aparece com a carroceria transparente)
    const springs = [];
    if (!isPatrol) wheels.forEach((w) => {
      const pts = Array.from({ length: 60 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.75) * 0.09, i * 0.006, Math.sin(i * 0.75) * 0.09));
      const sp = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.015, 5), mat('#ff7043', { emissive: '#ff5722', emissiveIntensity: 0.4 }), g);
      springs.push({ sp, w });
    });
    return { g, body, bodyMat, wheels, springs, isPatrol };
  };
  const cars = [makeCar('#e53935'), makeCar('#1e88e5'), makeCar('#f5f5f5'), makeCar('#fbc02d', true)];
  const [carA, carB, carC, patrol] = cars;

  // posiciona um carro: z, x, modo ('follow' | 'jump' | 'skim' | 'flat'), yaw
  const placeCar = (car, z, x, mode, extra = {}) => {
    car.g.visible = true;
    car.g.position.set(x, 0, z);
    car.g.rotation.y = extra.yaw || 0;
    const ys = [];
    car.wheels.forEach((w) => {
      const wz = z + w.z, wx = x + w.x;
      let y = heightAt(wx, wz) + w.r + 0.04;
      if (mode === 'skim') y = (ST.amp || 0) + w.r + 0.04;                     // só encosta nas cristas
      if (mode === 'jump') {                                            // pulinho depois da pedrinha
        const d = wz - 0.1;
        const hop = extra.hop || 0.16;
        if (d > 0 && d < 1.0) y += hop * Math.sin((d / 1.0) * Math.PI);
      }
      if (mode === 'follow' && ST.amp > 0) y = Math.max(y, heightAt(wx, wz + 0.25) + w.r * 0.98 + 0.04);
      w.g.position.set(w.x, y, w.z);
      w.g.rotation.x = z / w.r;
      ys.push(y - w.r);
    });
    const front = (ys[0] + ys[1]) / 2, back = (ys[2] + ys[3]) / 2;
    car.body.position.y = (front + back) / 2;
    car.body.rotation.x = -Math.atan2(front - back, Math.abs(car.wheels[0].z - car.wheels[2].z)) * 0.8;
    car.springs.forEach(({ sp, w }) => sp.position.set(w.x, w.g.position.y + 0.05, w.z));
  };

  // poeira: partículas soltas atrás de um carro, função pura do tempo
  const dustMat = new THREE.MeshStandardMaterial({ color: '#e0b98a', transparent: true, flatShading: true, roughness: 1 });
  const dust = Array.from({ length: 60 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), dustMat.clone()); scene.add(m); m.visible = false; return m; });
  const dustBehind = (pathZ, x, t, strength, dir = 1) => {
    dust.forEach((m, k) => {
      const age = (k / dust.length) * 1.6;
      const z0 = pathZ(t - age);
      if (z0 === null || strength <= 0) { m.visible = false; return; }
      m.visible = true;
      m.position.set(x + Math.sin(k * 7.3) * (0.4 + age * 0.9), 0.2 + age * (0.6 + (k % 3) * 0.2), z0 - dir * 1.6 - dir * age * 0.6);
      m.scale.setScalar((0.4 + age * 1.8) * strength);
      m.material.opacity = (1 - age / 1.6) * 0.55 * strength;
    });
  };
  // terra empurrada pra frente (frase 5)
  const clods = Array.from({ length: 10 }, (_, k) => { const m = mesh(new THREE.DodecahedronGeometry(0.035 + (k % 3) * 0.012, 0), mat('#b5794a')); m.visible = false; return m; });

  // ================= Laboratório (frases 13–14) =================
  const LAB = new THREE.Vector3(0, 0, 200);
  const lab = new THREE.Group(); lab.position.copy(LAB); scene.add(lab);
  box(30, 0.2, 30, 0, -0.1, 0, mat('#cfd8dc'), lab);
  box(30, 12, 0.3, 0, 6, -8, mat('#eceff1'), lab);
  box(6, 0.15, 0.4, -4, 7, -7.8, mat('#90caf9'), lab);
  const table = mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.7, 28), mat('#607d8b'), lab); table.position.y = 0.35;
  // anel de areia ondulado
  const RA = 64 * 6, ringGeo = new THREE.PlaneGeometry(1, 1, RA, 3);
  const ringPos = ringGeo.attributes.position;
  const ring = mesh(ringGeo, mat('#e2c08d', { roughness: 1, side: THREE.DoubleSide }), lab);
  let labAmp = 0;
  const updateRing = (rot) => {
    for (let i = 0; i < ringPos.count; i++) {
      const iu = i % (RA + 1), iv = Math.floor(i / (RA + 1));
      const a = (iu / RA) * Math.PI * 2, r = 1.9 + (iv / 3) * 0.9;
      const h = 0.72 + labAmp * (0.5 + 0.5 * Math.sin(a * 22 + 0.3));
      ringPos.setXYZ(i, Math.cos(a) * r, h, Math.sin(a) * r);
    }
    ringPos.needsUpdate = true; ringGeo.computeVertexNormals();
  };
  const arm = new THREE.Group(); arm.position.y = 0; lab.add(arm);
  const post = mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.6, 8), mat('#455a64'), lab); post.position.y = 1.6;
  box(2.4, 0.12, 0.12, 1.2, 2.7, 0, mat('#455a64'), arm);
  const labWheel = new THREE.Group(); arm.add(labWheel);
  const lw = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), mat('#37474f'), labWheel); lw.rotation.x = Math.PI / 2;
  const rod = box(0.06, 1.4, 0.06, 0, 0.7, 0, mat('#90a4ae'), labWheel);
  // Velocímetro (frase 15–16)
  const gauge = new THREE.Group(); gauge.position.set(-3.4, 2.5, 1.2); gauge.rotation.y = -0.6; gauge.scale.setScalar(0.75); scene.add(gauge);
  mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 24), mat('#263238'), gauge).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.13, 24, 1, false, 0, Math.PI * 0.3), mat('#ef5350'), gauge).rotation.x = Math.PI / 2;
  const needle = new THREE.Group(); needle.position.z = 0.1; gauge.add(needle);
  box(0.06, 0.7, 0.04, 0, 0.35, 0, mat('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0.5 }), needle);
  gauge.visible = false;

  // ================= Rótulos =================
  const A = world.anchorAt.bind(world);
  world.concept('ONDAS', carA.body, at(0, 0.2), at(1), [0.6, 1.9, -2.5]);
  world.pill('ESTRADA DE CHÃO', A([0, 2.2, 0]), at(1, 0.2), at(2));
  world.pill('PATROL', patrol.body, at(2, 0.15), at(3), [0, 2.6, 0]);
  world.pill('PEDRINHA', A([0.68, 0.45, 0]), at(3, 0.3), at(4));
  world.concept('PULINHO', A([0.4, 1.5, 0.6]), at(4, 0.55), at(5));
  world.concept('COSTELA', A([ROAD_W + 0.6, 1.85, 0.95]), at(6, 0.7), at(7));
  world.pill('BURACO', A([ROAD_W + 0.6, 0.45, 0.45]), at(6, 0.15), at(7));
  world.pill('MONTINHO', A([ROAD_W + 0.6, 1.5, 1.4]), at(6, 0.35), at(7));
  world.pill('EFEITO BOLA DE NEVE', carA.body, at(9, 0.5), at(10), [0, 1.9, 0]);
  world.pill('CENTENAS DE CARROS', A([0, 3.0, 6]), at(10, 0.15), at(11));
  world.concept('VACA', A([5.0, 2.4, 1.5]), at(11, 0.3), at(12));
  world.pill('AMORTECEDOR', A([0.78, 1.25, 0.85]), at(12, 0.4), at(13));
  world.pill('UNIVERSIDADE DE TORONTO', A([LAB.x, LAB.y + 4.2, LAB.z]), at(13, 0.15), at(14));
  world.pill('SEM MOLA', A([LAB.x + 2.4, LAB.y + 3.2, LAB.z]), at(13, 0.5), at(14));
  world.concept('COSTELAS!', A([LAB.x, LAB.y + 3.6, LAB.z]), at(14, 0.35), at(15));
  world.concept('8 km/h', A([-3.4, 3.5, 1.2]), at(16, 0.25), at(17));
  world.concept('SECA', carB.body, at(18, 0.4), at(19), [0, 2.4, 0]);
  world.pill('CRISTA EM CRISTA', carC.body, at(20, 0.3), at(21), [0, 1.9, 0]);
  world.concept('ARMADILHA', carA.body, at(21, 0.15), at(22), [0, 2.3, 0]);
  world.concept('PATROL', patrol.body, at(22, 0.5), at(23), [0, 3.0, 0]);
  world.pill('ESTRADA DE CHÃO', A([0, 2.4, 0]), at(24, 0.45), at(25));

  // ================= Roteiro de cada frase: carros + câmera =================
  const lerp = (a, b, x) => a + (b - a) * x;
  // câmera "presa" a um alvo: [offset, lookOffset]
  const follow = (z, x, off, look) => [[x + off[0], off[1], z + off[2]], [x + look[0], look[1], z + look[2]]];
  const plan = (t) => {
    const s = seg(t), f = fr(t);
    const out = { cars: [], cam: null, dust: null };
    const C = (car, z, x, mode, extra) => out.cars.push([car, z, x, mode, extra]);
    switch (s) {
      case 0: { const z = lerp(-14, 8, f); C(carA, z, -0.9, 'follow'); out.cam = [[3.3, 0.7, z + 3.8], [-0.4, 0.4, z - 1.5]]; out.dust = [(tt) => lerp(-14, 8, fr(tt)), -0.9, 0.7]; break; }
      case 1: out.cam = [[lerp(6, 4, f), lerp(9, 12, f), lerp(-10, -6, f)], [0, 0, lerp(2, 6, f)]]; break;
      case 2: { const z = lerp(-4, 9, f); C(patrol, z, 0, 'flat'); out.cam = [[-4.5, 2.6, z - 7], [0, 0.8, z + 1]]; break; }
      case 3: out.cam = [[1.6, 0.55, lerp(-1.6, -1.2, f)], [0.68, 0.05, 0]]; break;
      case 4: { const z = lerp(-2.4, 1.6, smooth(f)); C(carA, z, -0.1, 'jump'); out.cam = [[4.6, 0.9, 0.0], [0.4, 0.45, 0.4]]; break; }
      case 5: { const z = lerp(1.6, 4.5, f); C(carA, z, -0.1, 'jump'); out.cam = [[4.4, 0.8, 1.6], [0.4, 0.2, 1.0]]; break; }
      case 6: out.cam = [[ROAD_W + 5.2, 1.3, lerp(0.5, 0.8, f)], [ROAD_W + 0.6, 0.95, 0.7]]; break;
      case 7: { const z = lerp(-2.4, 2.2, smooth(f)); C(carB, z, -0.1, 'jump', { hop: 0.2 }); out.cam = [[4.6, 0.9, 0.0], [0.4, 0.45, 0.4]]; break; }
      case 8: { const z = lerp(-2.4, 2.2, smooth(f)); C(carC, z, -0.1, 'jump', { hop: 0.3 }); out.cam = [[4.8, 1.0, 0.1], [0.4, 0.5, 0.4]]; break; }
      case 9: { const z = lerp(-4, 14, f); C(carA, z, -0.9, 'follow'); out.cam = [[3.2, lerp(3, 6, f), lerp(-5, -3, f)], [0, 0, lerp(2, 10, f)]]; break; }
      case 10: {
        [carA, carB, carC].forEach((car, k) => { const ff = (f * 3 + k / 3) % 1; C(car, lerp(-30, 30, ff), k % 2 ? 0.9 : -0.9, 'follow'); });
        out.cam = [[lerp(-5, -3, f), 7, -12], [0, 0, 4]]; break;
      }
      case 11: { C(carB, lerp(-20, -6, f), 0.9, 'follow'); out.cam = [[lerp(1.2, 1.6, f), 1.7, lerp(-3.2, -2.6, f)], [5.0, 1.1, 1.6]]; break; }
      case 12: { C(carA, 0, -0.1, 'flat'); out.cam = [[3.2, 1.5, 3.2], [0.4, 0.7, 0.6]]; break; }
      case 13: case 14: out.cam = [[LAB.x + 5.5 - f, LAB.y + 4.2, LAB.z + 6.2 - f], [LAB.x, LAB.y + 0.9, LAB.z]]; break;
      case 15: { C(carC, lerp(-9, -5, f), -0.9, 'flat'); out.cam = [[-5.5, 2.2, 5], [-1.5, 1.4, -2]]; break; }
      case 16: { C(carC, lerp(-5, -1, f), -0.9, 'flat'); out.cam = [[-5.5, 2.2, 5], [-1.5, 1.4, -1]]; break; }
      case 17: { const z = lerp(-28, 28, f); C(carA, z, -0.9, 'follow'); out.cam = [[3.4, 0.6, 0], [0, 0.6, z * 0.4]]; out.dust = [(tt) => lerp(-28, 28, fr(tt)), -0.9, 1]; break; }
      case 18: { const z = lerp(-20, 25, f); C(carB, z, 0.9, 'follow'); out.cam = [[-3.5, 2.2, z - 9], [0.9, 0.8, z]]; out.dust = [(tt) => lerp(-20, 25, fr(tt)), 0.9, 1.6]; break; }
      case 19: { const z = lerp(-20, 20, f); C(carC, z, -0.9, 'follow'); out.cam = follow(z, -0.9, [-3.2, 1.6, -4.5], [0, 0.7, 2]); out.dust = [(tt) => lerp(-20, 20, fr(tt)), -0.9, 0.9]; break; }
      case 20: { const z = lerp(-2, 3, f); C(carC, z, -0.9, 'skim'); out.cam = [[-4.3, 0.55, lerp(-0.6, 1.2, f)], [-0.9, 0.35, lerp(0.2, 2, f)]]; break; }
      case 21: { const z = lerp(-10, 6, f); const yaw = Math.sin(f * 9) * 0.25 * smooth(f / 0.3); C(carA, z, -0.6 + Math.sin(f * 4) * 0.5, 'follow', { yaw }); out.cam = [[4.2, 2.4, z + 6], [-0.6, 0.6, z]]; out.dust = [(tt) => lerp(-10, 6, fr(tt)), -0.6, 1.3]; break; }
      case 22: { const z = lerp(-18, 18, f); C(patrol, z, 0, 'flat'); out.cam = [[4.5, 3.2, z + 6.5], [0, 0.6, z - 1]]; out.dust = [(tt) => lerp(-18, 18, fr(tt)), 0, 0.8]; break; }
      case 23: { const z = lerp(-2.4, 2.2, smooth(f)); C(carB, z, -0.1, 'jump'); out.cam = [[4.6, 0.9, 0.0], [0.4, 0.45, 0.4]]; break; }
      case 24: default: { const z = lerp(-22, 22, f); C(carA, z, -0.9, 'follow'); out.cam = [[lerp(5, 14, f), lerp(2.5, 18, f), lerp(-6, -22, f)], [0, 0, lerp(-2, 6, f)]]; out.dust = [(tt) => lerp(-22, 22, fr(tt)), -0.9, 0.7]; }
    }
    return out;
  };

  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t);
      ST = state(t);
      updateRoad();
      pebble.visible = pebbleOn(t);
      skirt.visible = layer.visible = s === 6;
      const close = [3, 4, 5, 6, 7, 8, 12, 20, 23].includes(s);
      fenceNear.forEach((b) => (b.visible = !close));
      cow.visible = s === 11 || s === 24 || s === 1;

      cars.forEach((c) => (c.g.visible = false));
      const p = plan(t);
      p.cars.forEach(([car, z, x, mode, extra]) => placeCar(car, z, x, mode, extra));
      carA.bodyMat.opacity = s === 12 ? 1 - 0.7 * smooth((f - 0.15) / 0.2) : 1;
      cars.forEach((c) => c.springs.forEach(({ sp }) => (sp.visible = c === carA && s === 12)));

      if (p.dust) dustBehind((tt) => (seg(tt) === s ? p.dust[0](tt) : null), p.dust[1], t, p.dust[2]);
      else dust.forEach((m) => (m.visible = false));
      // terra empurrada pra frente
      clods.forEach((m, k) => {
        const life = clamp01((f - 0.15 - k * 0.04) / 0.4);
        m.visible = s === 5 && life > 0 && life < 1;
        m.position.set(0.55 + (k % 3) * 0.1, 0.05 + Math.sin(life * Math.PI) * 0.15, 0.5 + life * 0.5);
      });

      // laboratório
      if (s === 13 || s === 14) {
        labAmp = s === 13 ? 0.01 : 0.01 + 0.09 * smooth(f / 0.6);
        updateRing();
        const ang = t * 1.4;
        arm.rotation.y = -ang;
        labWheel.position.set(2.35, 0, 0);
        const surf = 0.72 + labAmp * (0.5 + 0.5 * Math.sin(ang * 22 + 0.3));
        labWheel.position.y = surf + 0.4;
        lw.rotation.y = ang * 6;
        rod.scale.y = Math.max(0.2, (2.7 - labWheel.position.y) / 1.4);
      }
      // velocímetro
      gauge.visible = s === 15 || s === 16;
      needle.rotation.z = s === 16 ? 1.2 : 1.4 - 0.2 * f;

      // câmera
      const [cp, cl] = p.cam;
      world.camera.position.set(...cp);
      world.camera.lookAt(...cl);
      world.camera.fov = 50; world.camera.updateProjectionMatrix();
    },
  };
}
