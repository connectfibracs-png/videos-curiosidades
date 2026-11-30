// 005 — Airbag: "Tem uma explosão guardada no seu volante"
import { lowPolyTree, lowPolyCloud, smooth, clamp01, makeTim } from '/engine/lib.js';

export const fx = 'env';
const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Tem uma pequena explosão guardada no volante do seu carro. E ela está ali pra salvar a sua vida.', ['explosão']],
  ['Você é um airbag.', ['airbag']],
  ['Você passa anos dobradinho dentro do volante, esperando um momento que talvez nunca chegue.'],
  ['Mas como você sabe que foi uma batida, e não um buraco na rua? Tem uma pecinha que sente quando o carro para de repente. Esse é o seu sensor.', ['sensor']],
  ['Se a freada for forte como uma batida, ele manda um sinal elétrico em poucos milésimos de segundo.'],
  ['Aí, uma carga química queima e vira gás num instante. É ela que enche você. Essa é a sua explosão.', ['explosão']],
  ['Você sai do volante a até 300 quilômetros por hora, e fica cheio em uns 40 milésimos de segundo. Mais rápido que uma piscada.', ['300']],
  ['Mas um balão duro faria a cabeça quicar pra trás.'],
  ['Então você tem furinhos nas costas. Quando a pessoa afunda em você, o gás escapa e você murcha devagar. Esses são os seus respiros.', ['respiros']],
  ['E aquela fumaça branca depois da batida? Não é fogo. É um pó, tipo talco, que deixa você dobrado sem grudar.'],
  ['Mas você abre com força demais pra quem é pequeno. É por isso que criança de até 10 anos tem que ir no banco de trás.', ['trás']],
  ['E você não trabalha sozinho. No volante está escrito SRS: sistema suplementar. Quem segura primeiro é o cinto.', ['suplementar']],
  ['Sem o cinto, o corpo chega antes da hora, e você pode até machucar.'],
  ['Se você já sabia, comenta TIM TIM. Se não sabia, comenta APRENDI.', ['tim', 'aprendi']],
  ['Você é um airbag.', ['airbag']],
];
export const ctaAfter = 7;
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

export async function build(THREE, world) {
  const { scene, mat, mesh, smooth: sm } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG, seg = (t) => Math.floor(S(t)), fr = (t) => S(t) - seg(t);
  const R = (w, h, d, r, m, x, y, z, p = scene) => world.rbox(w, h, d, r, m, p, x, y, z);
  const B = (w, h, d, m, x, y, z, p = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  const C = (rt, rb, h, m, x, y, z, p = scene, n = 20) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, n), m, p); c.position.set(x, y, z); return c; };
  const Sph = (r, m, x, y, z, p = scene) => { const s = mesh(new THREE.SphereGeometry(r, 24, 18), m, p); s.position.set(x, y, z); return s; };
  const strap = (a, b, w, th, m, p) => { // tira entre dois pontos
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const s = mesh(new THREE.BoxGeometry(w, th, A.distanceTo(Bv)), m, p);
    s.position.copy(A).add(Bv).multiplyScalar(0.5); s.lookAt(p.localToWorld(Bv.clone())); return s;
  };

  // ---------- paleta ----------
  const paint = sm('#ef5b4c', { roughness: 0.35, metalness: 0.15 }), paintDark = sm('#c9463a', { roughness: 0.45 });
  const dash = sm('#3a3f4a', { roughness: 0.7 }), dash2 = sm('#2b2f37', { roughness: 0.75 });
  const seatMat = sm('#4a5568', { roughness: 0.85 }), glass = sm('#a9d8f5', { transparent: true, opacity: 0.22, roughness: 0.1 });
  const rubber = sm('#22252b', { roughness: 0.9 }), chrome = sm('#d6dde3', { metalness: 0.85, roughness: 0.25 });
  const fabric = sm('#f6f4ee', { roughness: 0.95, emissive: '#ff1744', emissiveIntensity: 0 });
  const hardMat = sm('#e84a5f', { roughness: 0.15, metalness: 0.1 });
  const wireMat = sm('#ffd21f', { emissive: '#ffd21f', emissiveIntensity: 0.2 });
  const beltMat = sm('#1f2630', { roughness: 0.8, emissive: '#ffd21f', emissiveIntensity: 0 });
  const powder = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });

  // ================= Cenário: estrada =================
  const ground = mesh(new THREE.PlaneGeometry(260, 260), mat('#8bc65d')); ground.rotation.x = -Math.PI / 2;
  B(7, 0.04, 140, sm('#4a5059', { roughness: 0.9 }), 0, 0.02, 20);
  for (let z = -40; z < 90; z += 4) B(0.16, 0.02, 1.8, sm('#fff3b0'), -2.4, 0.05, z);
  B(0.12, 0.02, 140, sm('#ffffff'), 3.3, 0.05, 20); B(0.12, 0.02, 140, sm('#ffffff'), -3.3, 0.05, 20);
  [[-7, -8], [8, -12], [-8, 10], [9, 16], [-7, 30], [8, 38], [-9, 50], [8, 60], [-6, -24], [7, -30]].forEach(([x, z]) => lowPolyTree(THREE, world, x, z, 1.3));
  lowPolyCloud(THREE, world, -14, 22, -40, 2.4); lowPolyCloud(THREE, world, 12, 26, -50, 2.8); lowPolyCloud(THREE, world, 20, 24, 10, 2.2);
  // buraco na rua
  const POT = 22;
  const pothole = mesh(new THREE.CircleGeometry(0.55, 14), sm('#2a2d33', { roughness: 1 })); pothole.rotation.x = -Math.PI / 2; pothole.position.set(0.85, 0.045, POT); pothole.scale.set(1, 1.4, 1);
  // barreira de teste de colisão
  const barrier = new THREE.Group(); barrier.position.set(0, 0, -2.75); scene.add(barrier);
  R(4.2, 1.5, 1.0, 0.08, sm('#d9d4cc', { roughness: 0.9 }), 0, 0.75, -0.2, barrier);
  for (let k = 0; k < 7; k++) {
    const st = B(0.32, 1.6, 0.04, sm(k % 2 ? '#1d2433' : '#ffd21f'), -1.8 + k * 0.6, 0.75, 0.31, barrier); st.rotation.z = 0.6; st.scale.y = 0.95;
  }
  B(4.3, 0.12, 0.06, sm('#1d2433'), 0, 1.5, 0.31, barrier); B(4.3, 0.12, 0.06, sm('#1d2433'), 0, 0.02, 0.31, barrier);
  world.blob(5, 2, barrier, 0, 0.06, -0.2, 0.7);

  // ================= Carro em corte (frente = -z, lado do passageiro aberto) =================
  const car = new THREE.Group(); scene.add(car);
  const body = new THREE.Group(); car.add(body);
  world.blob(2.6, 5, car, 0, 0.06, 0, 0.9);
  const wheels = [];
  [[-0.88, -1.35], [0.88, -1.35], [-0.88, 1.4], [0.88, 1.4]].forEach(([x, z]) => {
    const w = new THREE.Group(); w.position.set(x, 0.34, z); car.add(w);
    C(0.34, 0.34, 0.26, rubber, 0, 0, 0, w, 24).rotation.z = Math.PI / 2;
    C(0.2, 0.2, 0.28, chrome, 0, 0, 0, w, 16).rotation.z = Math.PI / 2;
    wheels.push(w);
  });
  R(1.84, 0.14, 4.2, 0.05, paintDark, 0, 0.4, 0.1, body);                 // assoalho
  R(0.1, 0.62, 2.7, 0.04, paint, -0.88, 0.75, 0.3, body);                  // lateral do motorista
  R(0.1, 0.16, 2.7, 0.04, paint, 0.88, 0.48, 0.3, body);                   // soleira do passageiro
  B(0.03, 0.6, 1.6, glass, -0.9, 1.38, 0.75, body);                        // vidro lateral
  const hood = new THREE.Group(); hood.position.z = -1.0; body.add(hood);  // capô (engine bay em corte)
  R(1.84, 0.08, 1.15, 0.04, paint, 0, 0.98, -0.57, hood);
  R(0.1, 0.62, 1.15, 0.04, paint, -0.88, 0.67, -0.57, hood);
  R(1.0, 0.35, 0.7, 0.08, sm('#7b8794', { metalness: 0.5, roughness: 0.4 }), -0.25, 0.68, -0.6, hood); // motor
  const bumper = R(1.95, 0.26, 0.22, 0.1, sm('#2f3540', { roughness: 0.6 }), 0, 0.5, -1.25, hood);
  [-0.65, 0.65].forEach((x) => R(0.34, 0.16, 0.06, 0.04, sm('#fff8d6', { emissive: '#fff1b0', emissiveIntensity: 0.4 }), x, 0.82, -1.15, hood));
  R(1.84, 0.62, 0.5, 0.06, paint, 0, 0.7, 2.0, body);                       // porta-malas
  R(1.84, 0.08, 0.5, 0.04, paint, 0, 1.02, 2.0, body);
  R(1.72, 0.07, 1.75, 0.05, paint, 0, 1.78, 0.78, body);                    // teto
  const ws = B(1.7, 0.03, 1.08, glass, 0, 1.38, -0.55, body); ws.rotation.x = 0.88; // para-brisa
  const rw = B(1.7, 0.03, 0.95, glass, 0, 1.4, 1.92, body); rw.rotation.x = -0.95;
  [-0.85, 0.85].forEach((x) => { const p = B(0.07, 1.1, 0.07, paint, x, 1.38, -0.55, body); p.rotation.x = 0.68; });
  [-0.85, 0.85].forEach((x) => { const p = B(0.07, 0.95, 0.07, paint, x, 1.4, 1.92, body); p.rotation.x = -0.62; });
  R(1.74, 0.36, 0.48, 0.08, dash, 0, 0.96, -0.72, body);                    // painel
  R(1.74, 0.06, 0.5, 0.03, dash2, 0, 1.15, -0.74, body);
  // volante
  const W = new THREE.Vector3(-0.42, 1.12, -0.12);
  const wheelG = new THREE.Group(); wheelG.position.copy(W); wheelG.rotation.x = -0.45; body.add(wheelG);
  mesh(new THREE.TorusGeometry(0.2, 0.03, 10, 32), rubber, wheelG);
  C(0.075, 0.075, 0.07, dash2, 0, 0, 0, wheelG).rotation.x = Math.PI / 2;
  [0, 2.1, 4.2].forEach((a) => { const s = B(0.17, 0.03, 0.02, dash2, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, wheelG); s.rotation.z = a; });
  const col = C(0.03, 0.04, 0.45, dash2, -0.42, 1.0, -0.33, body); col.rotation.x = -1.1;
  // bancos
  const seat = (x, z, kid = false) => {
    R(0.58, 0.16, 0.55, 0.06, seatMat, x, 0.68, z, body);
    const back = R(0.56, 0.78, 0.14, 0.06, seatMat, x, 1.12, z + 0.32, body); back.rotation.x = -0.12;
    R(0.3, 0.16, 0.1, 0.04, seatMat, x, 1.6, z + 0.38, body);
  };
  seat(-0.42, 0.5); seat(0.42, 0.5);
  R(1.6, 0.16, 0.5, 0.06, seatMat, 0, 0.68, 1.45, body); const rb = R(1.6, 0.72, 0.14, 0.06, seatMat, 0, 1.1, 1.76, body); rb.rotation.x = -0.1;
  // cadeirinha (assento elevado) no banco de trás
  const booster = new THREE.Group(); booster.position.set(0.42, 0.76, 1.42); body.add(booster);
  R(0.42, 0.14, 0.42, 0.06, sm('#2f7bf5', { roughness: 0.7 }), 0, 0.07, 0, booster);
  R(0.42, 0.5, 0.1, 0.05, sm('#2f7bf5', { roughness: 0.7 }), 0, 0.35, 0.2, booster);

  // sensor de impacto (frente, lado do passageiro)
  const sensor = new THREE.Group(); sensor.position.set(0.62, 0.5, -2.4); car.add(sensor);
  R(0.24, 0.16, 0.42, 0.04, sm('#2f7bf5', { roughness: 0.4 }), 0, 0, 0, sensor); sensor.scale.setScalar(1.3);
  const tube = C(0.05, 0.05, 0.34, glass, 0.0, 0.11, 0, sensor, 14); tube.rotation.x = Math.PI / 2;
  const ball = Sph(0.042, chrome, 0, 0.11, 0.1, sensor);
  const contact = B(0.12, 0.12, 0.02, sm('#ffb020', { emissive: '#ff8a00', emissiveIntensity: 0.1 }), 0, 0.11, -0.17, sensor);
  // fio do sensor até o volante
  const wirePts = [[0.62, 0.62, -2.2], [0.62, 0.62, -1.7], [0.3, 0.6, -1.3], [-0.2, 0.75, -1.0], [-0.42, 0.95, -0.6], [-0.42, 1.05, -0.3], [W.x, W.y, W.z]].map((p) => new THREE.Vector3(...p));
  const wireCurve = new THREE.CatmullRomCurve3(wirePts);
  mesh(new THREE.TubeGeometry(wireCurve, 60, 0.014, 6), wireMat, car);
  const pulse = Sph(0.06, sm('#fff6a0', { emissive: '#ffd21f', emissiveIntensity: 2 }), 0, 0, 0, car);

  // airbag do motorista (macio) e o "balão duro" hipotético
  const bag = new THREE.Group(); body.add(bag);
  const bagMesh = Sph(1, fabric, 0, 0, 0, bag); bagMesh.scale.set(0.34, 0.32, 0.2);
  const vents = [-1, 1].map((sx) => { const v = mesh(new THREE.CircleGeometry(0.045, 14), sm('#5a5f68'), bag); v.position.set(sx * 0.33, 0.02, -0.04); v.rotation.y = sx * Math.PI / 2; return v; });
  const hard = Sph(1, hardMat, 0, 0, 0, body); hard.scale.set(0.3, 0.3, 0.22);
  const bagPos = (k) => new THREE.Vector3(W.x, W.y + 0.06 + 0.05 * k, W.z + 0.06 + 0.17 * k);
  // airbag do passageiro (sai do painel)
  const pbag = Sph(1, fabric, 0.42, 1.08, -0.5, body);

  // Tim motorista
  const tim = makeTim(THREE, world, 0.7); body.add(tim.g);
  const TIMZ = 0.5; tim.g.position.set(-0.42, 0.42, TIMZ); tim.g.rotation.y = Math.PI;
  // cinto
  const belt = new THREE.Group(); body.add(belt);
  strap([-0.66, 1.42, 0.46], [-0.24, 0.84, 0.24], 0.07, 0.014, beltMat, belt);
  strap([-0.66, 0.84, 0.3], [-0.2, 0.84, 0.26], 0.07, 0.014, beltMat, belt);
  // criança
  const kid = makeTim(THREE, world, 0.45); body.add(kid.g); kid.g.rotation.y = Math.PI;
  // Tim do lado de fora
  const timOut = makeTim(THREE, world, 1.0); const timOutBlob = world.blob(1.1, 1.1, scene, 2.4, 0.05, 0.4);
  timOut.g.position.set(2.4, 0.05, 0.4); timOut.g.rotation.y = 0.4;

  // fumaça/pó e jatos dos respiros
  const dust = Array.from({ length: 70 }, (_, k) => { const d = Sph(0.035 + (k % 4) * 0.012, powder, 0, 0, 0, body); return d; });
  const puffs = Array.from({ length: 14 }, () => Sph(0.04, powder, 0, 0, 0, body));
  const crashFlash = new THREE.PointLight('#ffb36b', 0, 6); body.add(crashFlash); crashFlash.position.set(0, 1.0, -2.2);

  // ================= Palco macro: volante gigante em corte =================
  const O = new THREE.Vector3(80, 0, 0);
  const macro = new THREE.Group(); macro.position.copy(O); scene.add(macro);
  const floor = mesh(new THREE.CircleGeometry(16, 40), sm('#dfe7ef', { roughness: 0.9 }), macro); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.02;
  const MW = new THREE.Group(); MW.position.set(0, 5, 0); macro.add(MW);
  mesh(new THREE.TorusGeometry(3.2, 0.38, 18, 64), rubber, MW);
  [Math.PI / 2 + 0.2, Math.PI * 1.5, -0.25].forEach((a, i) => { const s = R(2.1, 0.32, 0.3, 0.12, dash, Math.cos(a + Math.PI) * 2.25, Math.sin(a + Math.PI) * 2.25, -0.2, MW); s.rotation.z = a; });
  const DS = THREE.DoubleSide;
  const hubMat = sm('#353a44', { roughness: 0.6, side: DS });
  const hubSide = mesh(new THREE.CylinderGeometry(1.45, 1.45, 1.1, 48, 1, true, Math.PI * 1.5, Math.PI), hubMat, MW); hubSide.rotation.x = Math.PI / 2;
  const hubBack = mesh(new THREE.CircleGeometry(1.45, 48), hubMat, MW); hubBack.position.z = -0.55;
  const cover = mesh(new THREE.CircleGeometry(1.45, 48, Math.PI, Math.PI), sm('#3e4450', { roughness: 0.55, side: DS }), MW); cover.position.z = 0.55;
  // anel de corte (borda amarela pra mostrar que é um corte)
  const cutEdge = sm('#ffd21f', { emissive: '#ffd21f', emissiveIntensity: 0.15, side: DS });
  B(2.94, 0.05, 1.14, cutEdge, 0, 0, 0, MW);
  // gerador de gás
  const infl = new THREE.Group(); infl.position.z = -0.35; MW.add(infl);
  const inflMat = sm('#aab4be', { metalness: 0.75, roughness: 0.3, side: DS });
  const ring = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.3, 36, 1, true), inflMat, infl); ring.rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.8, 36), inflMat, infl).position.z = -0.15;
  const pelletMat = sm('#c9772e', { roughness: 0.7, emissive: '#ff5a00', emissiveIntensity: 0 });
  const pellets = [];
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = k % 2 ? 0.55 : 0.36; const p = C(0.09, 0.09, 0.1, pelletMat, Math.cos(a) * r, Math.sin(a) * r, 0, infl, 10); p.rotation.x = Math.PI / 2; pellets.push(p); }
  const igniter = Sph(0.14, sm('#e53935', { emissive: '#ff1744', emissiveIntensity: 0.2 }), 0, 0, 0.02, infl);
  // airbag dobrado (sanfona)
  const folds = [];
  const fabric2 = sm('#dedad0', { roughness: 0.95 });
  for (let k = 0; k < 8; k++) { const f = C(1.22 - (k % 2) * 0.05, 1.22 - (k % 2) * 0.05, 0.055, k % 2 ? fabric2 : fabric, 0, (k % 2 ? 0.04 : -0.04), -0.12 + k * 0.075, MW, 40); f.rotation.x = Math.PI / 2; folds.push(f); }
  // balão gigante + gás + clarão
  const mbag = Sph(1, fabric, 0, 0, 0, MW);
  const gas = Array.from({ length: 40 }, () => Sph(0.12, powder, 0, 0, 0, MW));
  const flash = new THREE.PointLight('#ffb36b', 0, 14); flash.position.set(0, 0, 1.2); MW.add(flash);
  // poeirinha dos "anos" guardado
  const motes = Array.from({ length: 24 }, () => Sph(0.03, sm('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.4 }), 0, 0, 0, MW));
  // olho piscando (comparação de tempo)
  const eye = new THREE.Group(); eye.position.set(2.7, 11.2, 0.5); macro.add(eye);
  Sph(1.25, sm('#ffffff', { roughness: 0.3 }), 0, 0, 0, eye);
  const iris = mesh(new THREE.CircleGeometry(0.55, 32), sm('#3d8bd9', { roughness: 0.3 }), eye); iris.position.z = 1.24;
  const pupil = mesh(new THREE.CircleGeometry(0.26, 24), sm('#111111'), eye); pupil.position.z = 1.25;
  const lidMat = sm('#f2c09a', { roughness: 0.6, side: DS });
  const lidU = mesh(new THREE.SphereGeometry(1.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, eye);
  const lidD = mesh(new THREE.SphereGeometry(1.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, eye);
  
  // cronômetro
  const watch = new THREE.Group(); watch.position.set(-2.7, 11.2, 0.5); macro.add(watch);
  C(1.3, 1.3, 0.35, sm('#ffffff', { roughness: 0.4 }), 0, 0, 0, watch, 40).rotation.x = Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(1.3, 0.12, 12, 40), sm('#2f7bf5', { roughness: 0.4 }), watch);
  C(0.18, 0.18, 0.3, sm('#2f7bf5'), 0, 1.5, 0, watch);
  const hand = new THREE.Group(); hand.position.z = 0.2; watch.add(hand);
  B(0.08, 1.0, 0.04, sm('#e53935'), 0, 0.5, 0, hand);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; B(0.06, 0.2, 0.04, dash, Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0.19, watch).rotation.z = -a; }
  

  // ================= Rótulos =================
  const A = (p, parent = scene) => { const o = new THREE.Object3D(); o.position.set(...p); parent.add(o); return o; };
  const hubA = A([0, 0, 0.6], MW);
  const wheelA = A([W.x, W.y + 0.45, W.z], body);
  world.concept('EXPLOSÃO', A([0, 2.2, 0.6], MW), at(0, 0.15), at(0, 0.55));
  world.pill('SALVA VIDAS', A([W.x, W.y + 0.55, W.z + 0.3], body), at(0, 0.7), at(1));
  world.pill('AIRBAG', wheelA, at(1, 0.25), at(2));
  world.concept('ANOS...', A([0, 2.4, 0.6], MW), at(2, 0.35), at(3));
  world.pill('BURACO? NÃO DISPARA', A([0.62, 0.95, -2.4], car), at(3, 0.55), at(3, 0.78));
  world.pill('SENSOR', A([0.62, 0.95, -2.4], car), at(3, 0.8), at(4));
  world.concept('BATIDA!', A([0, 2.0, -2.6]), at(4, 0.2), at(4, 0.45));
  world.pill('SINAL ELÉTRICO', A([0.2, 1.3, -1.2], car), at(4, 0.6), at(5));
  world.pill('GÁS', A([1.2, 1.6, 0.6], MW), at(5, 0.3), at(6));
  world.concept('EXPLOSÃO', A([0, 3.6, 1.5], MW), at(5, 0.6), at(6));
  world.concept('300 km/h', A([0, -3.4, 2.5], MW), at(6, 0.1), at(7));
  world.pill('40 MILÉSIMOS', A([-2.7, 13.4, 0.5], macro), at(6, 0.35), at(7));
  world.pill('PISCADA', A([2.7, 13.4, 0.5], macro), at(6, 0.6), at(7));
  world.concept('QUICA!', A([-0.7, 1.85, -0.3], body), at(7, 0.4), at(8));
  world.pill('BALÃO DURO', A([W.x + 0.3, W.y + 0.2, W.z + 0.1], body), at(7, 0.1), at(8));
  world.pill('RESPIROS', A([W.x + 0.55, W.y + 0.25, W.z + 0.1], body), at(8, 0.6), at(9));
  world.pill('NÃO É FOGO', A([0.2, 1.65, 0.2], body), at(9, 0.3), at(10));
  world.concept('TALCO', A([0.1, 1.95, 0.0], body), at(9, 0.6), at(10));
  world.concept('FORTE DEMAIS', A([0.3, 1.6, 0.3], body), at(10, 0.18), at(10, 0.5));
  world.concept('BANCO DE TRÁS', A([0.42, 1.95, 1.4], body), at(10, 0.6), at(11));
  world.pill('ATÉ 10 ANOS', A([0.42, 1.55, 1.4], body), at(10, 0.72), at(11));
  world.concept('SRS', A([0, -0.75, 0.6], MW), at(11, 0.2), at(11, 0.55));
  world.pill('SUPLEMENTAR', A([0, -2.4, 0.8], MW), at(11, 0.3), at(11, 0.55));
  world.pill('CINTO PRIMEIRO', A([-0.3, 1.6, 0.35], body), at(11, 0.65), at(12));
  world.concept('SEM CINTO', A([-0.3, 1.9, 0.1], body), at(12, 0.1), at(12, 0.55));
  world.concept('CINTO + AIRBAG', A([-0.3, 1.9, 0.12], body), at(12, 0.62), at(13));
  world.pill('TIM TIM', A([1.8, 2.6, 0.4]), at(13, 0.3), at(14));
  world.pill('APRENDI', A([3.2, 2.2, 0.4]), at(13, 0.62), at(14));
  world.pill('AIRBAG', A([W.x, W.y + 0.6, W.z], body), at(14, 0.25), at(15));

  // ================= Linha do tempo =================
  const IMPACT = at(4, 0.3);
  const carZ = (t) => {
    const s = seg(t), f = fr(t);
    if (s === 1) return 46 - 7 * f;
    if (s === 3) return 30 - 16 * f;
    if (s === 4) return f < 0.3 ? 9 * (1 - f / 0.3) : 0;
    return 0;
  };
  // estado do airbag no carro: k = cheio (0..1), d = murcho (0..1)
  const bagState = (t) => {
    const s = seg(t), f = fr(t);
    if (s === 7) return { soft: false, hard: true, k: 1, d: 0 };
    if (s === 8) return { soft: true, k: 1, d: smooth((f - 0.35) / 0.4) * 0.55 };
    if (s === 9) return { soft: true, k: 1, d: 0.55 };
    if (s === 12) return f < 0.55 ? { soft: true, k: smooth((f - 0.12) / 0.3) * 0.45, d: 0 } : { soft: true, k: smooth((f - 0.6) / 0.08), d: 0 };
    if (s === 13 || s === 14) return { soft: true, k: 1, d: 0.6 };
    return { soft: false, k: 0, d: 0 };
  };

  const camAt = (t) => {
    const s = seg(t), f = fr(t), z = carZ(t);
    const L = (a, b) => a.map((v, i) => v + (b[i] - v) * f);
    const m = (p) => [p[0] + O.x, p[1] + O.y, p[2] + O.z];
    switch (s) {
      case 0: return f < 0.6 ? [L(m([2.2, 10.5, 7.8]), m([1.6, 9.2, 6.4])), m([0, 4.6, 0])] : [[1.9, 1.55, 1.2], [-0.42, 1.2, 0.05]];
      case 1: return [[6.5, 2.6, z + 3.5], [0, 1.0, z - 0.3]];
      case 2: return [L(m([1.8, 8.8, 5.2]), m([1.3, 8.0, 4.0])), m([0, 4.9, 0])];
      case 3: return f < 0.55 ? [[6, 1.6, z + 2.5], [0, 0.7, z - 0.8]] : [[1.8, 1.05, z - 1.3], [0.62, 0.62, z - 2.4]];
      case 4: if (f < 0.5) return [[7.5, 2.4, 3.5], [0, 0.8, -1.2]];
        { const p = wireCurve.getPointAt(clamp01((f - 0.5) / 0.4)); return [[p.x + 2.4, p.y + 0.9, p.z + 1.7], [p.x, p.y, p.z]]; }
      case 5: return [L(m([2.2, 9.8, 7.4]), m([1.8, 8.6, 9.0])), m([0, 5, 0.8])];
      case 6: return [L(m([0, 8.0, 21]), m([0, 8.0, 19.5])), m([0, 7.6, 1.2])];
      case 7: case 8: case 9: return [L([1.75, 1.5, 0.45], [1.6, 1.45, 0.35]), [-0.42, 1.15, -0.05]];
      case 10: return f < 0.55 ? [[2.3, 1.45, -0.45], [0.35, 1.0, 0.2]] : [[2.1, 1.6, 1.05], [0.35, 1.0, 1.35]];
      case 11: return f < 0.58 ? [L(m([0.6, 4.6, 8.5]), m([0.3, 4.5, 7.2])), m([0, 4.3, 0])] : [[1.6, 1.45, 0.85], [-0.42, 1.1, 0.35]];
      case 12: return [[1.85, 1.45, 0.7], [-0.42, 1.12, 0.1]];
      case 13: return [L([6.8, 2.4, 6.0], [6.0, 2.2, 5.2]), [1.2, 1.1, 0.2]];
      default: return [L([7.2, 3.2, 7.0], [6.2, 2.8, 6.0]), [0.4, 1.0, 0.0]];
    }
  };

  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t);
      // ---- carro ----
      const z = carZ(t);
      let bump = 0;
      if (s === 3) { const dz = Math.abs(z - POT); bump = dz < 1.6 ? Math.sin((1 - dz / 1.6) * Math.PI) * 0.06 * Math.sin(t * 40) : 0; }
      car.position.set(0, bump > 0 ? bump : 0, z);
      body.rotation.x = s === 3 ? bump * 0.8 : 0;
      wheels.forEach((w) => (w.rotation.x = -z / 0.34));
      const crashed = t > IMPACT;
      const crumple = crashed ? smooth((t - IMPACT) / 0.12) : 0;
      hood.scale.z = 1 - crumple * 0.12; hood.position.z = -1.0 + crumple * 0.08; hood.rotation.x = crumple * 0.03;
      body.position.z = s === 4 && f > 0.3 && f < 0.4 ? Math.sin((f - 0.3) * 60) * 0.03 : 0;
      crashFlash.intensity = s === 4 ? Math.max(0, 1 - Math.abs(f - 0.31) / 0.05) * 6 : 0;
      // sensor: bolinha
      let bz = 0.1;
      if (s === 3 && f > 0.55) bz = 0.1 - Math.abs(Math.sin(t * 9)) * 0.05 * (1 - smooth((f - 0.75) / 0.2));
      if (s === 4) bz = f < 0.3 ? 0.1 : 0.1 - smooth((f - 0.3) / 0.08) * 0.23;
      if (s >= 5) bz = -0.13;
      ball.position.z = bz;
      contact.material.emissiveIntensity = s === 4 && f > 0.35 ? 1.2 + 0.6 * Math.sin(t * 20) : 0.1;
      const pu = s === 4 ? clamp01((f - 0.5) / 0.4) : -1;
      pulse.visible = pu > 0 && pu < 1; if (pulse.visible) pulse.position.copy(wireCurve.getPointAt(pu));
      wireMat.emissiveIntensity = s === 4 && f > 0.45 ? 0.8 : 0.2;
      sensor.visible = true;

      // ---- airbags no carro ----
      const st = bagState(t);
      bag.visible = !!st.soft && st.k > 0.01;
      const kk = st.k, dd = st.d;
      bag.position.copy(bagPos(kk * (1 - dd * 0.4)));
      bag.scale.set(kk * (1 - dd * 0.35), kk * (1 - dd * 0.55), kk * (1 - dd * 0.6));
      vents.forEach((v) => (v.visible = s === 8));
      fabric.emissiveIntensity = s === 12 && f > 0.25 && f < 0.42 ? 0.5 : 0;
      hard.visible = st.hard === true; hard.position.copy(bagPos(1));
      // jatos dos respiros
      puffs.forEach((p, k) => {
        const life = ((t * 1.6 + k / puffs.length) % 1);
        p.visible = s === 8 && f > 0.3 && f < 0.85;
        const sx = k % 2 ? 1 : -1;
        p.position.set(bag.position.x + sx * (0.3 + life * 0.5), bag.position.y + Math.sin(k * 3) * 0.08 + life * 0.1, bag.position.z - 0.04 + Math.cos(k) * 0.05);
        p.scale.setScalar(0.6 + life * 2.2);
      });
      // pó
      dust.forEach((d, k) => {
        const a = k * 2.399, r = 0.15 + (k % 7) * 0.12;
        const spread = s === 9 ? 0.4 + smooth(f / 0.5) * 0.9 : 0;
        d.visible = s === 9;
        d.position.set(-0.2 + Math.cos(a) * r * spread * 1.2, 1.15 + Math.sin(a * 1.7) * 0.35 * spread + Math.sin(t * 0.8 + k) * 0.03, 0.1 + Math.sin(a) * r * spread);
        d.scale.setScalar(1 + spread * 1.4);
      });
      // passageiro
      const pk = s === 10 ? smooth((f - 0.12) / 0.06) * (f < 0.55 ? 1 : 0) : 0;
      pbag.visible = pk > 0.01; pbag.scale.set(0.34 * pk, 0.32 * pk, 0.28 * pk); pbag.position.set(0.42, 1.1, -0.5 + 0.3 * pk);

      // ---- Tim motorista ----
      tim.g.visible = !(s === 0 && f < 0.6) && s !== 13;
      tim.pose(t, s === 9 ? 'idle' : s === 7 || (s === 4 && f > 0.3 && f < 0.5) ? 'scared' : 'pull');
      tim.legL.rotation.x = -1.25; tim.legR.rotation.x = -1.25;
      let lean = 0, slide = 0;
      if (s === 4 && f > 0.3) lean = Math.max(0, Math.sin((f - 0.3) / 0.15 * Math.PI)) * 0.25 * (f < 0.45 ? 1 : 0);
      if (s === 7) { lean = f < 0.3 ? smooth((f - 0.1) / 0.2) * 0.45 : f < 0.42 ? 0.45 - smooth((f - 0.3) / 0.12) * 0.85 : -0.4 + smooth((f - 0.42) / 0.3) * 0.4; }
      if (s === 8) lean = smooth((f - 0.1) / 0.3) * 0.32;
      if (s === 12) {
        if (f < 0.55) { lean = smooth((f - 0.1) / 0.15) * 0.5; slide = smooth((f - 0.1) / 0.15) * 0.14; }
        else lean = smooth((f - 0.6) / 0.08) * 0.22 * (1 - smooth((f - 0.75) / 0.2));
      }
      tim.body.rotation.x = lean; tim.g.position.z = TIMZ - slide;
      if (s === 9) { tim.head.rotation.y = Math.sin(t * 9) * 0.3; tim.armR.rotation.set(-2.2, 0, 0.3); }
      belt.visible = !(s === 12 && f < 0.55) && tim.g.visible;
      beltMat.emissiveIntensity = (s === 11 && f > 0.58) || (s === 12 && f > 0.55) ? 0.5 + 0.3 * Math.sin(t * 8) : 0;
      // criança
      kid.g.visible = s === 10;
      kid.pose(t, f < 0.55 && f > 0.15 ? 'scared' : 'wave');
      kid.legL.rotation.x = -1.3; kid.legR.rotation.x = -1.3;
      if (f < 0.55) kid.g.position.set(0.42, 0.76 - 0.28, 0.45); else kid.g.position.set(0.42, 0.9 - 0.28, 1.4);
      // Tim fora
      timOut.g.visible = timOutBlob.visible = s === 13 || s === 14;
      timOut.pose(t, s === 13 ? (f < 0.55 ? 'point' : 'cheer') : 'wave');

      // ---- palco macro ----
      const deploy5 = s === 5 ? smooth((f - 0.35) / 0.5) : s === 6 ? 1 : 0;
      pelletMat.emissiveIntensity = s === 0 ? 0.35 + 0.35 * Math.sin(t * 6) : s === 5 ? (f < 0.15 ? 0 : 2.2 * (1 - smooth((f - 0.3) / 0.6))) : 0;
      igniter.material.emissiveIntensity = s === 5 && f > 0.08 && f < 0.3 ? 3 : 0.2;
      flash.intensity = s === 5 ? Math.max(0, Math.sin(clamp01((f - 0.12) / 0.4) * Math.PI)) * 30 : 0;
      cover.visible = !(s === 5 && f > 0.3) && s !== 6;
      folds.forEach((fo, k) => {
        fo.visible = deploy5 < 0.6;
        fo.position.z = -0.12 + k * 0.075 + deploy5 * (0.6 + k * 0.5);
        fo.scale.setScalar(1 + deploy5 * 0.6);
      });
      const mk = s === 5 ? smooth((f - 0.45) / 0.4) * 0.7 : s === 6 ? 0.7 + smooth(f / 0.18) * 0.3 : 0;
      mbag.visible = mk > 0.01; mbag.scale.set(2.9 * mk, 2.7 * mk, 1.9 * mk); mbag.position.z = 0.4 + 1.3 * mk;
      gas.forEach((g, k) => {
        const life = ((t * 2.2 + k / gas.length) % 1);
        g.visible = s === 5 && f > 0.15 && f < 0.75;
        const a = k * 2.399;
        g.position.set(Math.cos(a) * (0.3 + life * 1.0), Math.sin(a) * (0.3 + life * 1.0), -0.2 + life * 1.6);
        g.scale.setScalar(0.5 + life * 1.5);
      });
      motes.forEach((mo, k) => { mo.visible = s === 2; const a = k * 2.1; mo.position.set(Math.cos(a) * 1.0 + Math.sin(t * 0.4 + k) * 0.1, Math.sin(a) * 1.0 + ((t * 0.08 + k * 0.13) % 1) * 0.3, 0.55 + (k % 5) * 0.12); });
      // olho: pálpebra fecha bem devagar comparado ao balão
      const blink = s === 6 ? smooth((f - 0.25) / 0.65) : 0;
      lidU.rotation.x = -Math.PI / 2 - 0.05 - (1 - blink) * 1.2; lidD.rotation.x = Math.PI / 2 + 0.05 + (1 - blink) * 1.2;
      lidD.rotation.z = Math.PI;
      hand.rotation.z = s === 6 ? -smooth(f / 0.2) * 0.9 : 0;

      // ---- câmera ----
      const [cp, cl] = camAt(t);
      world.camera.position.set(cp[0] + Math.sin(t * 0.9) * 0.015, cp[1] + Math.sin(t * 1.3) * 0.01, cp[2]);
      if (s === 4 && f > 0.3 && f < 0.42) world.camera.position.x += Math.sin(t * 70) * 0.06;
      world.camera.lookAt(...cl);
      world.camera.fov = 50; world.camera.updateProjectionMatrix();
    },
  };
}
