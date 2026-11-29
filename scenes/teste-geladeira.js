// Cena de teste: "Você é uma geladeira" (~14 s)
import { cameraTrack, lowPolyTree, lowPolyCloud, flowParticles, smooth, clamp01 } from '/engine/lib.js';

export const narration = [
  { t0: 0.2, t1: 2.4, text: 'Você é uma geladeira.', hl: ['geladeira'] },
  { t0: 2.6, t1: 5.0, text: 'Mas o calor entra pela porta toda hora.', hl: ['calor'] },
  { t0: 5.2, t1: 7.4, text: 'Então você empurra um gás por um cano.' },
  { t0: 7.5, t1: 9.0, text: 'Esse é o seu compressor.', hl: ['compressor'] },
  { t0: 9.3, t1: 12.0, text: 'O gás gela lá dentro e esquenta aqui atrás.' },
  { t0: 12.1, t1: 13.8, text: 'Essa é a sua serpentina.', hl: ['serpentina'] },
];

export async function build(THREE, world) {
  const { scene, mat, mesh } = world;
  const duration = 14.5;

  // Chão: grama + piso de cozinha em "diorama"
  const grass = mesh(new THREE.CircleGeometry(120, 40), mat('#7cc95a'));
  grass.rotation.x = -Math.PI / 2;
  const slab = mesh(new THREE.BoxGeometry(9, 0.4, 7), mat('#d9c7a5'));
  slab.position.set(-1, -0.18, -0.5);
  // Ladrilhos
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
    if ((i + j) % 2) continue;
    const tile = mesh(new THREE.BoxGeometry(0.98, 0.02, 0.98), mat('#c9b48e'));
    tile.position.set(-5 + i + 0.5, 0.03, -4 + j + 0.5);
  }
  // Balcão à esquerda
  const counter = mesh(new THREE.BoxGeometry(3, 1.8, 1.3), mat('#f08a4b'));
  counter.position.set(-3.4, 0.9, -1.0);
  const top = mesh(new THREE.BoxGeometry(3.1, 0.12, 1.4), mat('#5b4a3a'));
  top.position.set(-3.4, 1.86, -1.0);
  const pot = mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.45, 8), mat('#d64545'));
  pot.position.set(-3.9, 2.15, -1.0);

  [[-9, -8, 1.3], [7, -9, 1.6], [-12, 3, 1.4], [10, 2, 1.2], [3, -14, 1.8], [-5, -15, 1.5], [14, -6, 1.3]]
    .forEach(([x, z, s]) => lowPolyTree(THREE, world, x, z, s));
  lowPolyCloud(THREE, world, -10, 22, -40, 2.2);
  lowPolyCloud(THREE, world, 14, 26, -50, 2.6);
  lowPolyCloud(THREE, world, 2, 30, -70, 3);

  // ---------- Geladeira ----------
  const fridge = new THREE.Group();
  scene.add(fridge);
  const W = 1.5, H = 3.2, D = 1.3;
  const shellMat = mat('#eef2f5', { transparent: true });
  const fadeMats = [shellMat];
  const wall = (w, h, d, x, y, z, m = shellMat) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, fridge); b.position.set(x, y, z); return b; };
  wall(W, H, 0.06, 0, H / 2 + 0.1, -D / 2);            // fundo
  const sideL = wall(0.06, H, D, -W / 2, H / 2 + 0.1, 0);
  const sideR = wall(0.06, H, D, W / 2, H / 2 + 0.1, 0);
  wall(W, 0.06, D, 0, H + 0.1, 0);                      // topo
  wall(W, 0.1, D, 0, 0.12, 0);                          // base
  // Interior
  const inner = mat('#dbe9f2');
  wall(W - 0.12, 0.04, D - 0.1, 0, 2.3, 0, inner);
  wall(W - 0.12, 0.04, D - 0.1, 0, 1.6, 0, inner);
  wall(W - 0.12, 0.04, D - 0.1, 0, 0.95, 0, inner);
  const milk = mesh(new THREE.BoxGeometry(0.28, 0.5, 0.28), mat('#ffffff'), fridge); milk.position.set(-0.4, 1.87, 0.1);
  const milkTop = mesh(new THREE.BoxGeometry(0.29, 0.08, 0.29), mat('#3a7bd5'), fridge); milkTop.position.set(-0.4, 2.15, 0.1);
  const bottle = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.6, 7), mat('#4caf50'), fridge); bottle.position.set(0.35, 1.92, 0.15);
  for (let k = 0; k < 4; k++) {
    const a = mesh(new THREE.IcosahedronGeometry(0.13, 0), mat(k % 2 ? '#e53935' : '#ff7043'), fridge);
    a.position.set(-0.3 + k * 0.2, 1.1, 0.2 - (k % 2) * 0.15);
  }
  const cake = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 9), mat('#f6c1d1'), fridge); cake.position.set(0.25, 2.45, 0);

  // Portas (pivô na dobradiça direita)
  const doorMat = mat('#f4f7f9', { transparent: true });
  fadeMats.push(doorMat);
  const makeDoor = (h, y) => {
    const pivot = new THREE.Group(); pivot.position.set(W / 2, y, D / 2); fridge.add(pivot);
    const d = mesh(new THREE.BoxGeometry(W, h, 0.1), doorMat, pivot); d.position.set(-W / 2, 0, 0.05);
    const handle = mesh(new THREE.BoxGeometry(0.06, h * 0.45, 0.08), mat('#9aa5ae', { transparent: true }), pivot);
    handle.position.set(-W + 0.18, 0, 0.16);
    fadeMats.push(handle.material);
    return pivot;
  };
  const doorTop = makeDoor(2.05, 2.15);   // geladeira
  makeDoor(1.0, 0.62);                    // freezer embaixo (visual)

  // Compressor (atrás, embaixo) — fica de fora da casca
  const comp = mesh(new THREE.CapsuleGeometry(0.22, 0.25, 3, 8), mat('#2b2f36'), fridge);
  comp.rotation.z = Math.PI / 2; comp.position.set(0.25, 0.35, -D / 2 - 0.3);
  const compBase = mesh(new THREE.BoxGeometry(0.8, 0.08, 0.5), mat('#555c66'), fridge);
  compBase.position.set(0.25, 0.1, -D / 2 - 0.3);

  // Circuito do gás: compressor -> serpentina atrás (sobe em zigue-zague) -> evaporador dentro -> volta
  const pts = [];
  const bz = -D / 2 - 0.12;
  pts.push(new THREE.Vector3(0.25, 0.35, -D / 2 - 0.3));
  pts.push(new THREE.Vector3(0.55, 0.45, bz));
  for (let k = 0; k < 7; k++) {
    const y = 0.6 + k * 0.33;
    pts.push(new THREE.Vector3(k % 2 ? -0.55 : 0.55, y, bz));
    pts.push(new THREE.Vector3(k % 2 ? 0.55 : -0.55, y + 0.16, bz));
  }
  pts.push(new THREE.Vector3(0.4, 3.05, bz + 0.05));
  pts.push(new THREE.Vector3(0.4, 3.0, -D / 2 + 0.15));  // entra
  pts.push(new THREE.Vector3(-0.5, 2.85, -D / 2 + 0.15)); // evaporador dentro
  pts.push(new THREE.Vector3(0.5, 2.7, -D / 2 + 0.15));
  pts.push(new THREE.Vector3(-0.5, 2.55, -D / 2 + 0.15));
  pts.push(new THREE.Vector3(-0.62, 1.4, -D / 2 + 0.1));
  pts.push(new THREE.Vector3(-0.62, 0.45, bz));
  pts.push(new THREE.Vector3(-0.05, 0.33, -D / 2 - 0.3));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2);
  const tubeMat = mat('#b87333', { roughness: 0.45, metalness: 0.3, transparent: true, opacity: 0.55 });
  mesh(new THREE.TubeGeometry(curve, 400, 0.045, 6, true), tubeMat, fridge);

  const hot = new THREE.Color('#ff5a1f'), cold = new THREE.Color('#33b5ff');
  const flow = flowParticles(THREE, world, curve, 70, 0.065, (u) => {
    // quente na serpentina (u ~ 0.05–0.6), frio no evaporador (u ~ 0.65–0.8)
    const k = smooth((u - 0.55) / 0.12) * (1 - smooth((u - 0.85) / 0.1));
    return hot.clone().lerp(cold, k);
  }, 0.09);
  flow.mesh.material.emissive = new THREE.Color('#222222');
  fridge.add(flow.mesh);

  // Ar quente entrando pela porta
  const heat = [];
  for (let k = 0; k < 14; k++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + (k % 3) * 0.03, 0),
      new THREE.MeshStandardMaterial({ color: '#ff8a3d', emissive: '#ff6a00', emissiveIntensity: 0.6, transparent: true, flatShading: true }));
    fridge.add(m); heat.push(m);
  }

  // Rótulos
  world.pill('GELADEIRA', doorTop, 0.7, 2.6, [-0.75, 1.5, 0.2]);
  world.concept('CALOR', doorTop, 3.0, 5.0, [-0.2, 0.8, 1.2]);
  world.pill('COMPRESSOR', comp, 7.6, 9.2, [0, 0.55, 0]);
  world.concept('SERPENTINA', fridge, 12.2, 14.3, [0, 3.9, -D / 2]);

  const cam = cameraTrack(THREE, world.camera, [
    { t: 0.0, pos: [7, 5.5, 14], look: [-0.5, 1.6, 0] },
    { t: 2.4, pos: [2.6, 2.8, 6.4], look: [0, 1.7, 0] },
    { t: 4.8, pos: [3.2, 2.4, 5.0], look: [0, 1.6, 0.3] },
    { t: 7.0, pos: [3.6, 1.4, 1.6], look: [0.1, 0.8, -0.6] },
    { t: 9.2, pos: [3.2, 1.2, -1.2], look: [0.15, 0.6, -0.8] },
    { t: 11.6, pos: [1.6, 2.6, -5.2], look: [0, 1.6, -0.7] },
    { t: 14.5, pos: [0.4, 2.2, -4.4], look: [0, 1.7, -0.7] },
  ]);

  return {
    duration,
    update(t) {
      cam(t);
      // porta abre 2.8–3.6 e fecha 4.6–5.2
      const open = smooth((t - 2.8) / 0.8) * (1 - smooth((t - 4.6) / 0.6));
      doorTop.rotation.y = open * 1.5;
      // calor entrando
      heat.forEach((m, k) => {
        const life = clamp01((t - 3.0 - k * 0.12) / 1.4);
        m.visible = life > 0 && life < 1 && t < 5.2;
        m.position.set(-0.6 + (k % 4) * 0.35, 1.3 + (k % 5) * 0.28 + Math.sin(t * 3 + k) * 0.05, 1.8 - life * 1.6);
        m.material.opacity = Math.sin(life * Math.PI);
      });
      // corte: casca some 5.4–6.4 (mantém fundo opaco p/ serpentina ler bem de trás)
      const cut = smooth((t - 5.4) / 1.0);
      fadeMats.forEach((m) => { m.opacity = 1 - cut * 0.85; m.depthWrite = cut < 0.5; });
      sideR.visible = cut < 0.95; sideL.visible = cut < 0.95;
      tubeMat.opacity = 0.25 + cut * 0.75;
      flow.update(t, smooth((t - 5.6) / 0.6));
      comp.scale.setScalar(1 + Math.max(0, Math.sin(t * 18)) * 0.025 * cut); // vibração
    },
  };
}
