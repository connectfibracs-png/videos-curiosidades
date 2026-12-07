// 009 — Juliane Koepcke: "Você está caindo de 3 mil metros de altura. E vai sobreviver."
// Acabamento cinema: fx 'cine' (brilho, cor de filme, vinheta, grão), neblina, fachos de luz, câmera na mão.
import { smooth, clamp01, makeTim } from '/engine/lib.js';

export const fx = 'cine';
export const ssaa = 1.5;
export const rboxSeg = 6;
export const shadowRes = 4096;
export const fxEnv = 0.25;
export const fxBloom = 0.32;
export const fxBloomThreshold = 0.9;
export const grade = { contrast: 1.14, saturation: 1.05, shadows: '#16304a', highlights: '#ffdcae', tint: 0.18, vignette: 0.5, grain: 0.035 };
const SEG = 5;
const at = (i, f = 0) => (i + f) * SEG;

const LINES = [
  ['Você está caindo de 3 mil metros de altura, presa numa poltrona de avião. E vai sobreviver.', ['3', 'mil', 'sobreviver']],
  ['Você é Juliane Koepcke. Tem 17 anos, e é véspera de Natal de 1971, no Peru.', ['Juliane', 'Koepcke']],
  ['Você e sua mãe pegam um avião pra passar o Natal com seu pai. No meio do voo, entram numa tempestade.', ['tempestade']],
  ['Um raio atinge o avião. Ele se parte no ar. E você cai, ainda presa na fileira de poltronas, girando.', ['raio']],
  ['Você acorda no chão da floresta amazônica. Clavícula quebrada, um corte no braço, sem óculos e com uma sandália só.', ['floresta', 'amazônica']],
  ['Você chama pela sua mãe. Ninguém responde. De 92 pessoas, você vai ser a única a sair viva.', ['única']],
  ['Mas você tem uma coisa que ninguém mais ali tinha: seus pais eram biólogos, e você cresceu dentro da selva.', ['biólogos', 'selva']],
  ['E seu pai te ensinou uma regra: perdida na mata, procure água. O riacho leva ao rio, e o rio leva até as pessoas. Essa é a sua bússola.', ['bússola']],
  ['Então você segue a água. Andando, nadando, arrastando os pés no fundo pra espantar as arraias.', ['arraias']],
  ['Pra comer, só um saquinho de balas. E o corte no braço infecciona: aparecem larvas na ferida.', ['balas', 'infecciona']],
  ['No décimo dia, você encontra um barco e uma cabana. Usa a gasolina do motor pra limpar o braço.', ['barco', 'gasolina']],
  ['No dia seguinte, chegam três homens que trabalhavam na mata. Depois de 11 dias sozinha, você está salva.', ['11', 'dias', 'salva']],
  ['Anos depois, você virou bióloga, como seus pais. E hoje protege a mesma floresta onde caiu.', ['bióloga', 'protege']],
  ['Se você já conhecia essa história, comenta TIM TIM. Se não conhecia, comenta APRENDI.', ['tim', 'aprendi']],
  ['Você é Juliane Koepcke. Caiu do céu… e a floresta não te venceu.', ['não', 'venceu']],
];
export const ctaAfter = 7;
export const narration = LINES.map(([text, hl], i) => ({ text, hl: hl || [], t0: at(i), t1: at(i, 0.95) }));

// gerador pseudo-aleatório determinístico
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export async function build(THREE, world) {
  const { scene, mesh, smooth: sm } = world;
  const duration = at(LINES.length);
  const S = (t) => t / SEG, seg = (t) => Math.floor(S(t)), fr = (t) => S(t) - seg(t);
  const R = (w, h, d, r, m, x, y, z, p = scene) => world.rbox(w, h, d, r, m, p, x, y, z);
  const B = (w, h, d, m, x, y, z, p = scene) => { const b = mesh(new THREE.BoxGeometry(w, h, d), m, p); b.position.set(x, y, z); return b; };
  const C = (rt, rb, h, m, x, y, z, p = scene, n = 16) => { const c = mesh(new THREE.CylinderGeometry(rt, rb, h, n), m, p); c.position.set(x, y, z); return c; };
  const Sph = (r, m, x, y, z, p = scene, a = 20, b = 14) => { const s = mesh(new THREE.SphereGeometry(r, a, b), m, p); s.position.set(x, y, z); return s; };
  const L = (a, b, k) => a + (b - a) * k;
  const DS = THREE.DoubleSide;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ================= céu próprio (gradiente que muda por cena) =================
  world.sky.visible = false;
  const skyU = { top: { value: new THREE.Color('#2b3442') }, bot: { value: new THREE.Color('#596270') } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, bot; varying vec3 vP; void main(){ float k = smoothstep(-0.25, 0.6, vP.y); gl_FragColor = vec4(mix(bot, top, k), 1.0); }',
  }));
  skyDome.renderOrder = -10; scene.add(skyDome);
  scene.fog = new THREE.Fog('#596270', 20, 120);
  let hemi = null; scene.traverse((o) => { if (o.isHemisphereLight) hemi = o; });
  const sun = world.sun; scene.add(sun.target);
  const flashLight = new THREE.PointLight('#dfe9ff', 0, 200, 1.2); scene.add(flashLight);

  // ================= pessoas low-poly =================
  const makePerson = ({ skin = '#e9bd98', hair = '#8a6a43', hairLen = 'long', top = '#f2efe6', dress = null, legs = null, shoes = '#6b4a2f', glasses = false, hat = null, scale = 2 } = {}) => {
    const g = new THREE.Group(); g.scale.setScalar(scale); scene.add(g);
    const M = (geo, m, p) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; p.add(x); return x; };
    const sk = sm(skin, { roughness: 0.6 }), hr = sm(hair, { roughness: 0.75 }), tp = sm(top, { roughness: 0.7 }), dk = sm('#2a2522');
    const body = new THREE.Group(); g.add(body);
    M(new THREE.CapsuleGeometry(0.17, 0.34, 6, 14), tp, body).position.y = 1.1;
    if (dress) { const sk2 = M(new THREE.CylinderGeometry(0.2, 0.31, 0.44, 16), sm(dress, { roughness: 0.7 }), body); sk2.position.y = 0.74; }
    else { const belt = M(new THREE.CylinderGeometry(0.175, 0.18, 0.14, 14), sm(legs || '#4b4f3a', { roughness: 0.7 }), body); belt.position.y = 0.86; }
    M(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), sk, body).position.y = 1.38;
    const head = new THREE.Group(); head.position.y = 1.53; body.add(head);
    M(new THREE.SphereGeometry(0.145, 22, 16), sk, head);
    [-0.05, 0.05].forEach((x) => { const e = M(new THREE.SphereGeometry(0.018, 8, 6), dk, head); e.position.set(x, 0.015, 0.135); e.scale.y = 1.3; });
    M(new THREE.SphereGeometry(0.02, 8, 6), sm(skin, { roughness: 0.6 }), head).position.set(0, -0.015, 0.145);
    const mouth = M(new THREE.TorusGeometry(0.03, 0.007, 4, 12, Math.PI), sm('#9b4a3c'), head); mouth.position.set(0, -0.055, 0.13); mouth.rotation.z = Math.PI;
    const cap = M(new THREE.SphereGeometry(0.158, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hr, head); cap.position.set(0, 0.03, -0.02); cap.rotation.x = -0.45;
    if (hairLen === 'long') {
      const back = M(new THREE.CapsuleGeometry(0.12, 0.26, 4, 12), hr, head); back.position.set(0, -0.12, -0.07); back.scale.set(1.15, 1, 0.7);
      [-1, 1].forEach((s) => { const sd = M(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), hr, head); sd.position.set(0.12 * s, -0.1, 0.0); });
    } else { const nape = M(new THREE.SphereGeometry(0.15, 16, 10), hr, head); nape.position.set(0, -0.02, -0.04); nape.scale.set(1, 0.8, 0.9); }
    if (glasses) {
      const gm = sm('#3a3a3a', { metalness: 0.4, roughness: 0.4 });
      [-0.055, 0.055].forEach((x) => { const r = M(new THREE.TorusGeometry(0.035, 0.006, 6, 16), gm, head); r.position.set(x, 0.015, 0.145); });
      M(new THREE.BoxGeometry(0.03, 0.006, 0.006), gm, head).position.set(0, 0.02, 0.15);
    }
    if (hat) {
      const hm = sm(hat, { roughness: 0.85 });
      M(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 20), hm, head).position.y = 0.1;
      M(new THREE.CylinderGeometry(0.13, 0.155, 0.12, 16), hm, head).position.y = 0.16;
    }
    const sleeve = dress ? sk : tp;
    const arm = (x) => {
      const sh = new THREE.Group(); sh.position.set(x, 1.31, 0); body.add(sh);
      const up = M(new THREE.CapsuleGeometry(0.05, 0.22, 4, 10), sleeve === sk ? sk : tp, sh); up.position.y = -0.14;
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
      M(new THREE.CapsuleGeometry(0.045, 0.2, 4, 10), sk, el).position.y = -0.12;
      M(new THREE.SphereGeometry(0.05, 10, 8), sk, el).position.y = -0.27;
      return { sh, el };
    };
    const leg = (x) => {
      const hp = new THREE.Group(); hp.position.set(x, 0.84, 0); body.add(hp);
      const lm = dress ? sk : sm(legs || '#4b4f3a', { roughness: 0.7 });
      M(new THREE.CapsuleGeometry(0.068, 0.3, 4, 10), lm, hp).position.y = -0.2;
      const kn = new THREE.Group(); kn.position.y = -0.41; hp.add(kn);
      M(new THREE.CapsuleGeometry(0.06, 0.3, 4, 10), lm, kn).position.y = -0.2;
      const foot = M(new THREE.BoxGeometry(0.11, 0.05, 0.22), sm(shoes, { roughness: 0.7 }), kn); foot.position.set(0, -0.39, 0.05);
      return { hp, kn, foot };
    };
    const aL = arm(-0.23), aR = arm(0.23), lL = leg(-0.09), lR = leg(0.09);
    const P = {
      g, body, head, aL, aR, lL, lR, scale,
      reset() {
        body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
        [aL, aR].forEach((a, i) => { a.sh.rotation.set(0, 0, i ? -0.12 : 0.12); a.el.rotation.set(0, 0, 0); });
        [lL, lR].forEach((l) => { l.hp.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); });
      },
      pose(t, name = 'idle', k = 1) {
        P.reset();
        const br = Math.sin(t * 2) * 0.012; body.position.y = br; head.rotation.y = Math.sin(t * 0.7) * 0.12;
        if (name === 'walk' || name === 'wade') {
          const sp = name === 'wade' ? 4.5 : 6.5, s = Math.sin(t * sp);
          lL.hp.rotation.x = s * 0.5; lR.hp.rotation.x = -s * 0.5;
          lL.kn.rotation.x = Math.max(0, -s) * 0.8; lR.kn.rotation.x = Math.max(0, s) * 0.8;
          aL.sh.rotation.x = -s * 0.35; aR.sh.rotation.x = s * 0.35;
          if (name === 'wade') { aL.sh.rotation.z = 0.7; aR.sh.rotation.z = -0.7; aL.el.rotation.x = -0.4; aR.el.rotation.x = -0.4; }
          body.position.y = Math.abs(s) * 0.025;
        }
        if (name === 'sit' || name === 'sitGround') {
          lL.hp.rotation.x = lR.hp.rotation.x = -1.5; lL.kn.rotation.x = lR.kn.rotation.x = name === 'sit' ? 1.45 : 0.25;
          aL.sh.rotation.x = aR.sh.rotation.x = -0.5; aL.el.rotation.x = aR.el.rotation.x = -0.5;
        }
        if (name === 'call') { [aL, aR].forEach((a, i) => { a.sh.rotation.set(-1.25, 0, (i ? -1 : 1) * 0.55); a.el.rotation.x = -2.0; }); head.rotation.x = -0.15; head.rotation.y = Math.sin(t * 0.9) * 0.5; }
        if (name === 'holdArm') { aR.sh.rotation.set(-0.9, 0, 0.55); aR.el.rotation.x = -1.3; head.rotation.x = 0.25; head.rotation.y = 0.3; }
        if (name === 'look') { aR.sh.rotation.set(-2.3, 0, -0.3); aR.el.rotation.x = -1.6; head.rotation.y = Math.sin(t * 0.6) * 0.6; }
        if (name === 'point') { aR.sh.rotation.set(-1.45, 0, -0.1); head.rotation.y = -0.25; }
        if (name === 'wave') { aR.sh.rotation.set(0, 0, -2.6 + Math.sin(t * 8) * 0.3); aR.el.rotation.z = -0.3; }
        if (name === 'cheer') { aL.sh.rotation.z = 2.6 + Math.sin(t * 9) * 0.15; aR.sh.rotation.z = -2.6 - Math.sin(t * 9) * 0.15; body.position.y = Math.abs(Math.sin(t * 6)) * 0.06; }
        if (name === 'binoc') { [aL, aR].forEach((a, i) => { a.sh.rotation.set(-1.35, 0, (i ? -1 : 1) * 0.45); a.el.rotation.x = -1.75; }); head.rotation.x = -0.1; head.rotation.y = 0; }
        if (name === 'paddle') {
          lL.hp.rotation.x = lR.hp.rotation.x = -1.5; lL.kn.rotation.x = lR.kn.rotation.x = 1.4;
          const s = Math.sin(t * 3); aL.sh.rotation.set(-0.9 + s * 0.5, 0, 0.3); aR.sh.rotation.set(-0.9 - s * 0.5, 0, -0.3); aL.el.rotation.x = aR.el.rotation.x = -0.8;
          body.rotation.y = s * 0.15;
        }
        if (name === 'eat') { aR.sh.rotation.set(-1.2, 0, 0.2); aR.el.rotation.x = -1.9 + Math.sin(t * 5) * 0.1; aL.sh.rotation.set(-0.7, 0, 0.3); aL.el.rotation.x = -1.2; }
        if (name === 'sad') { head.rotation.x = 0.4; aL.sh.rotation.z = 0.05; aR.sh.rotation.z = -0.05; }
        if (name === 'tired') { head.rotation.x = 0.2; body.rotation.x = 0.1; aR.sh.rotation.set(-0.6, 0, 0.5); aR.el.rotation.x = -1.2; }
      },
    };
    return P;
  };

  // ================= CÉU: avião, nuvens, chuva, raio =================
  const skyG = new THREE.Group(); scene.add(skyG); skyG.position.set(0, 600, 0);
  const cloudM = sm('#7a818c', { roughness: 1, flatShading: true });
  const cloudD = sm('#4b525e', { roughness: 1, flatShading: true });
  const cloudSun = sm('#f3c79a', { roughness: 1, flatShading: true, emissive: '#ff9d5c', emissiveIntensity: 0.15 });
  const clouds = [];
  { const r = rng(7);
    for (let i = 0; i < 46; i++) {
      const cg = new THREE.Group(); skyG.add(cg);
      const n = 4 + Math.floor(r() * 4), sc = 4 + r() * 6;
      const parts = [];
      for (let k = 0; k < n; k++) {
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(sc * (0.5 + r() * 0.6), 1), cloudM);
        p.position.set((r() - 0.5) * sc * 2.2, (r() - 0.5) * sc * 0.5, (r() - 0.5) * sc * 1.4); p.scale.y = 0.6; cg.add(p); parts.push(p);
      }
      const base = V((r() - 0.5) * 160, (r() - 0.5) * 70, -20 - r() * 120);
      cg.position.copy(base); clouds.push({ cg, base, parts, spd: 0.6 + r() * 0.6 });
    }
  }
  const setCloudMat = (m) => clouds.forEach((c) => c.parts.forEach((p) => (p.material = m)));
  // avião (Lockheed Electra: quatro hélices)
  const plane = new THREE.Group(); skyG.add(plane);
  const white = sm('#eef0f2', { roughness: 0.35, metalness: 0.15, transparent: true, opacity: 1 });
  const stripe = sm('#1f4f9c', { roughness: 0.4, transparent: true, opacity: 1 });
  const winM = sm('#1b2230', { emissive: '#ffcf8a', emissiveIntensity: 0.6, roughness: 0.2 });
  const front = new THREE.Group(), rear = new THREE.Group(); plane.add(front, rear);
  const fus = (len, p, x) => { const c = mesh(new THREE.CylinderGeometry(1.05, 1.05, len, 28), white, p); c.rotation.z = Math.PI / 2; c.position.x = x; return c; };
  fus(6.5, front, 3.25);
  const nose = mesh(new THREE.SphereGeometry(1.05, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), white, front); nose.rotation.z = -Math.PI / 2; nose.position.x = 6.5; nose.scale.y = 1.7;
  fus(5.5, rear, -2.75);
  const tail = mesh(new THREE.ConeGeometry(1.05, 3.2, 28), white, rear); tail.rotation.z = Math.PI / 2; tail.position.set(-7.1, 0.2, 0);
  B(2.4, 2.4, 0.16, white, -7.6, 1.7, 0, rear).rotation.z = -0.35;
  B(2.2, 0.12, 5.2, white, -7.6, 0.4, 0, rear);
  [front, rear].forEach((p, i) => { const s = mesh(new THREE.CylinderGeometry(1.07, 1.07, i ? 5.5 : 6.5, 28, 1, true, Math.PI * 0.45, Math.PI * 0.1), stripe, p); s.rotation.z = Math.PI / 2; s.position.x = i ? -2.75 : 3.25; const s2 = s.clone(); s2.rotation.x = Math.PI; p.add(s2); });
  for (let k = 0; k < 14; k++) { const x = -5 + k * 0.85; const par = x > 0 ? front : rear; [-1, 1].forEach((z) => R(0.32, 0.36, 0.06, 0.08, winM, x, 0.35, z * 1.04, par)); }
  const wingL = new THREE.Group(), wingR = new THREE.Group(); front.add(wingL); front.add(wingR);
  const props = [];
  [[wingL, -1], [wingR, 1]].forEach(([w, s]) => {
    R(2.6, 0.22, 9, 0.1, white, 0, 0, s * 5.4, w);
    [2.6, 6].forEach((z) => {
      const nac = mesh(new THREE.CylinderGeometry(0.42, 0.38, 2.4, 16), white, w); nac.rotation.z = Math.PI / 2; nac.position.set(0.8, -0.05, s * z);
      const hub = new THREE.Group(); hub.position.set(2.1, -0.05, s * z); w.add(hub);
      Sph(0.2, sm('#c9ccd1', { metalness: 0.5 }), 0, 0, 0, hub, 12, 8);
      for (let b = 0; b < 3; b++) { const bl = B(0.06, 1.7, 0.2, sm('#2a2a2a'), 0, 0, 0, hub); bl.rotation.x = b * Math.PI * 2 / 3; bl.geometry.translate(0, 0.85, 0); }
      props.push(hub);
    });
  });
  wingL.position.set(0.6, -0.55, 0); wingR.position.set(0.6, -0.55, 0);
  // fogo na asa
  const fireM = sm('#ff7a1a', { emissive: '#ff5a00', emissiveIntensity: 2.5, transparent: true, opacity: 0.9, depthWrite: false });
  const fire = new THREE.Group(); wingR.add(fire); fire.position.set(0, 0.3, 4.2);
  const flames = Array.from({ length: 6 }, (_, k) => { const f = mesh(new THREE.ConeGeometry(0.4, 1.6, 7), fireM, fire); f.castShadow = false; f.position.set(-k * 0.45, 0.6, (k % 2) * 0.3); f.rotation.z = 1.2; return f; });
  const fireLight = new THREE.PointLight('#ff7a1a', 0, 30, 1.5); fire.add(fireLight);
  // interior em corte (frase 3)
  const interior = new THREE.Group(); plane.add(interior);
  const seatM = sm('#2d4f8f', { roughness: 0.8 }), metalM = sm('#9aa0a8', { metalness: 0.6, roughness: 0.35 });
  const makeSeatRow = (p, n = 3) => {
    const row = new THREE.Group(); p.add(row);
    for (let k = 0; k < n; k++) {
      const z = (k - (n - 1) / 2) * 0.78;
      R(0.62, 0.14, 0.66, 0.05, seatM, 0, 0.5, z, row);
      const bk = R(0.14, 0.9, 0.66, 0.05, seatM, -0.32, 0.98, z, row); bk.rotation.z = -0.12;
      R(0.1, 0.16, 0.6, 0.04, sm('#e8e8e8'), -0.36, 1.38, z, row);
      B(0.5, 0.06, 0.05, metalM, 0, 0.64, z - 0.35, row);
    }
    B(0.08, 0.45, 0.08, metalM, 0.18, 0.22, -0.7, row); B(0.08, 0.45, 0.08, metalM, 0.18, 0.22, 0.7, row); B(0.08, 0.06, 2.3, metalM, 0.18, 0.02, 0, row);
    return row;
  };
  for (let k = 0; k < 9; k++) { const x = -5.2 + k * 1.15; [-1, 1].forEach((s) => { const r = makeSeatRow(interior, 2); r.position.set(x, -0.9, s * 0.55); r.scale.setScalar(0.85); }); }
  const julIn = makePerson({ hair: '#9a7b50', dress: '#f1ede2', top: '#f1ede2', scale: 0.7 }); interior.add(julIn.g);
  const momIn = makePerson({ hair: '#3d2b1f', top: '#7d9a6a', legs: '#4a3f36', hairLen: 'short', scale: 0.7 }); interior.add(momIn.g);
  julIn.g.position.set(0.55 + 0.02, -0.9 + 0.5 * 0.85 + 0.07 - 0.84 * 0.7 + 0.42, 0.89); julIn.g.rotation.y = Math.PI / 2;
  momIn.g.position.set(0.55 + 0.02, -0.9 + 0.5 * 0.85 + 0.07 - 0.84 * 0.7 + 0.42, 0.22); momIn.g.rotation.y = Math.PI / 2;
  interior.visible = false;
  // fileira que cai (com Juliane)
  const fall = new THREE.Group(); skyG.add(fall);
  const fallRow = makeSeatRow(fall, 3); fallRow.position.y = -0.6;
  const julFall = makePerson({ hair: '#9a7b50', dress: '#f1ede2', top: '#f1ede2', scale: 1 }); fall.add(julFall.g);
  julFall.g.position.set(0.05, -0.6 + 0.57 - 0.84 + 0.0, 0.78); julFall.g.rotation.y = Math.PI / 2;
  B(0.06, 0.04, 0.5, sm('#555'), 0.12, -0.6 + 0.6, 0.78, fall); // cinto
  fall.scale.setScalar(2.2);
  // raio
  const boltM = new THREE.MeshBasicMaterial({ color: '#eef4ff', fog: false, transparent: true, opacity: 1 });
  const makeBolt = (seed, from, to) => {
    const r = rng(seed); const pts = [];
    for (let k = 0; k <= 12; k++) { const p = from.clone().lerp(to, k / 12); if (k && k < 12) p.add(V((r() - 0.5) * 4, (r() - 0.5) * 1.5, (r() - 0.5) * 4)); pts.push(p); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 60, 0.22, 6), boltM); m.visible = false; skyG.add(m); return m;
  };
  const bolts = [makeBolt(3, V(-30, 60, -70), V(-18, -20, -60)), makeBolt(11, V(25, 55, -80), V(30, -30, -70)), makeBolt(19, V(6, 40, 4), V(0.6, -0.2, 4.2))];
  // chuva
  const rainN = 500;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 1.6, 0.03), new THREE.MeshBasicMaterial({ color: '#c9d6e6', transparent: true, opacity: 0.35, fog: false }), rainN);
  rain.frustumCulled = false; scene.add(rain);
  const rainP = (() => { const r = rng(5); return Array.from({ length: rainN }, () => [r() * 40 - 20, r() * 40, r() * 40 - 20, 30 + r() * 15]); })();
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(1, 1, 1);
  const debris = Array.from({ length: 18 }, (_, k) => { const d = R(0.3 + (k % 4) * 0.25, 0.08, 0.3 + (k % 3) * 0.3, 0.03, k % 3 ? white : sm('#8d939b', { metalness: 0.5 }), 0, 0, 0, skyG); d.visible = false; return { d, v: V(Math.sin(k * 7.1) * 3, -2 - (k % 5), Math.cos(k * 3.3) * 3), w: V(k * 0.3, k * 0.7, k * 0.2) }; });

  // ================= FLORESTA =================
  const forest = new THREE.Group(); scene.add(forest);
  const groundM = sm('#3a2a1b', { roughness: 0.95 });
  R(260, 1, 260, 0.3, groundM, 0, -0.5, -40, forest);
  // riacho (do ponto da queda até o rio)
  const streamPts = [V(-3, 0, 4), V(-5.5, 0, -5), V(-2.5, 0, -15), V(-8, 0, -26), V(-4.5, 0, -38), V(-9, 0, -50), V(-6, 0, -60), V(-6, 0, -67)];
  const stream = new THREE.CatmullRomCurve3(streamPts, false, 'catmullrom', 0.5);
  const ribbon = (curve, wFn, y, m) => {
    const N = 240, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u), nx = -tg.z, nz = tg.x, w = wFn(u);
      pos.push(p.x + nx * w, y, p.z + nz * w, p.x - nx * w, y, p.z - nz * w);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mm = new THREE.Mesh(geo, m); mm.receiveShadow = true; forest.add(mm); return mm;
  };
  ribbon(stream, (u) => 2.4 + u * 2.4, 0.015, sm('#2a2016', { roughness: 1 }));
  const waterM = sm('#7fb3a3', { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.9, emissive: '#3f7a6c', emissiveIntensity: 0.5 });
  ribbon(stream, (u) => 1.4 + u * 1.8, 0.06, waterM);
  // rio
  const riverM = sm('#4a5340', { roughness: 0.5, metalness: 0.05, emissive: '#3d3420', emissiveIntensity: 0.2 });
  B(260, 0.05, 14, riverM, 0, 0.05, -74, forest);
  B(260, 0.03, 17, sm('#4a3a26', { roughness: 1 }), 0, 0.01, -74, forest);
  // brilhos correndo na água
  const sparkN = 90;
  const spark = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: '#dff3ea', transparent: true, opacity: 0.7 }), sparkN); forest.add(spark);
  // distância ao riacho (pra não plantar árvore na água)
  const sPts = stream.getSpacedPoints(200);
  const distStream = (x, z) => { let d = 1e9; for (const p of sPts) { const dx = p.x - x, dz = p.z - z; d = Math.min(d, dx * dx + dz * dz); } return Math.sqrt(d); };
  const STATION = V(26, 0, -30);
  const okSpot = (x, z) => distStream(x, z) > 5 && Math.hypot(x - 1, z) > 6.5 && Math.hypot(x - STATION.x, z - STATION.z) > 17 && !(z < -64 && z > -84);
  // árvores gigantes (instanciadas)
  const trunkGeo = new THREE.CylinderGeometry(0.75, 1.0, 1, 10);
  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
  const trees = [], blobs = [], butt = [], ferns = [], palms = [], vines = [];
  { const r = rng(42);
    let tries = 0;
    while (trees.length < 85 && tries < 4000) {
      tries++;
      const x = (r() - 0.5) * 150, z = 30 - r() * 140;
      if (!okSpot(x, z)) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5)) continue;
      const h = 22 + r() * 14, w = 0.8 + r() * 0.7;
      trees.push({ x, z, h, w });
      for (let k = 0; k < 3; k++) blobs.push({ x: x + (r() - 0.5) * 7, y: h - 2 + r() * 5, z: z + (r() - 0.5) * 7, s: 4 + r() * 3.5, c: k });
      for (let k = 0; k < 4; k++) butt.push({ x, z, a: k * Math.PI / 2 + r(), w });
      if (r() < 0.45) vines.push({ x: x + (r() - 0.5) * 3, z: z + (r() - 0.5) * 3, h: h - 4 - r() * 6 });
    }
    tries = 0;
    while (ferns.length < 230 && tries < 6000) { tries++; const x = (r() - 0.5) * 120, z = 25 - r() * 120; if (distStream(x, z) < 2.8 || Math.hypot(x - 1, z) < 3.6 || Math.hypot(x - STATION.x, z - STATION.z) < 8 || (z < -66 && z > -82)) continue; ferns.push({ x, z, s: 0.8 + r() * 1.2, a: r() * 6.28 }); }
    tries = 0;
    while (palms.length < 34 && tries < 3000) { tries++; const x = (r() - 0.5) * 120, z = 25 - r() * 120; if (!okSpot(x, z)) continue; palms.push({ x, z, h: 5 + r() * 5, a: r() * 6.28 }); }
  }
  const inst = (geo, mat, n, fn) => { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = true; im.receiveShadow = true; for (let i = 0; i < n; i++) { fn(i, m4); im.setMatrixAt(i, m4); } forest.add(im); return im; };
  const E = new THREE.Euler();
  const trunkM = sm('#5c4a3a', { roughness: 0.9 });
  inst(trunkGeo, trunkM, trees.length, (i, m) => { const t = trees[i]; m.compose(V(t.x, t.h / 2, t.z), q4.identity(), V(t.w, t.h, t.w)); });
  inst(new THREE.BoxGeometry(0.25, 1, 1), trunkM, butt.length, (i, m) => { const b = butt[i]; E.set(0, b.a, 0); q4.setFromEuler(E); const o = V(Math.cos(b.a) * b.w * 1.1, 1.2, -Math.sin(b.a) * b.w * 1.1); m.compose(V(b.x, 0, b.z).add(o), q4, V(1, 2.6 * b.w, 1.6 * b.w)); });
  const canM = sm('#ffffff', { roughness: 0.85, flatShading: true });
  const canopy = inst(canopyGeo, canM, blobs.length, (i, m) => { const b = blobs[i]; m.compose(V(b.x, b.y, b.z), q4.identity(), V(b.s, b.s * 0.55, b.s)); });
  const cc = ['#2f5a2a', '#3d6b2f', '#264d26', '#4b7a35'].map((c) => new THREE.Color(c));
  blobs.forEach((b, i) => canopy.setColorAt(i, cc[(i * 7 + b.c) % cc.length]));
  // samambaias (5 folhas cada)
  const leafGeo = new THREE.ConeGeometry(0.35, 2.6, 4); leafGeo.translate(0, 1.3, 0);
  const fernM = sm('#ffffff', { roughness: 0.8, flatShading: true });
  const fernI = inst(leafGeo, fernM, ferns.length * 5, (i, m) => { const f = ferns[Math.floor(i / 5)], k = i % 5; E.set(0.9 + (k % 2) * 0.2, f.a + k * 1.26, 0, 'YXZ'); q4.setFromEuler(E); m.compose(V(f.x, 0, f.z), q4, V(f.s, f.s, f.s * 0.35)); });
  const fc = ['#3f7a34', '#58903f', '#2e6630', '#6a9a45'].map((c) => new THREE.Color(c));
  for (let i = 0; i < ferns.length * 5; i++) fernI.setColorAt(i, fc[i % fc.length]);
  // palmeiras
  inst(new THREE.CylinderGeometry(0.12, 0.2, 1, 7), sm('#6b5a43'), palms.length, (i, m) => { const p = palms[i]; m.compose(V(p.x, p.h / 2, p.z), q4.identity(), V(1, p.h, 1)); });
  const pleaf = new THREE.BoxGeometry(0.5, 0.05, 3.2); pleaf.translate(0, 0, 1.6);
  inst(pleaf, sm('#4f8a3a', { roughness: 0.8 }), palms.length * 8, (i, m) => { const p = palms[Math.floor(i / 8)], k = i % 8; E.set(0.35, p.a + k * 0.785, 0, 'YXZ'); q4.setFromEuler(E); m.compose(V(p.x, p.h, p.z), q4, s4.set(1, 1, 1)); });
  // cipós
  inst(new THREE.CylinderGeometry(0.06, 0.06, 1, 5), sm('#4a5a2e'), vines.length, (i, m) => { const v = vines[i]; m.compose(V(v.x, v.h + (40 - v.h) / 2, v.z), q4.identity(), V(1, 40 - v.h, 1)); });
  // folhas no chão
  inst(new THREE.CircleGeometry(0.35, 5), sm('#ffffff', { roughness: 1, side: DS }), 900, (i, m) => { const r = Math.sin(i * 12.9898) * 43758.5453; const a = r - Math.floor(r), b = Math.sin(i * 78.233) * 43758.5453 % 1; E.set(-Math.PI / 2, 0, a * 6); q4.setFromEuler(E); m.compose(V((a - 0.5) * 90, 0.03 + (i % 3) * 0.002, 20 - Math.abs(b) * 100), q4, s4.set(1, 1, 1)); });
  // (cores das folhas do chão)
  { const im = forest.children[forest.children.length - 1]; const lc = ['#6b4423', '#8a5a2b', '#4a3520', '#7a6a32'].map((c) => new THREE.Color(c)); for (let i = 0; i < 900; i++) im.setColorAt(i, lc[i % 4]); }
  // fachos de luz entre as copas
  const rayM = new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: DS, fog: false });
  const shafts = [V(2, 0, -2), V(-6, 0, -12), V(5, 0, -20), V(-4, 0, -32), V(-10, 0, -46), V(-3, 0, -58), V(24, 0, -28), V(-12, 0, 6), V(10, 0, 4)].map((p, i) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.4 + (i % 3) * 0.8, 40, 14, 1, true), rayM); s.position.set(p.x + 6, 19, p.z - 3); s.rotation.set(0.15, 0, -0.32); forest.add(s); return s;
  });
  // poeira no ar
  const moteN = 160;
  const motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 5, 4), new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0.6, fog: false }), moteN); motes.frustumCulled = false; scene.add(motes);
  // borboletas azuis (morpho)
  const flyM = sm('#2f7bff', { emissive: '#1f5fff', emissiveIntensity: 0.6, side: DS, roughness: 0.3 });
  const flies = Array.from({ length: 6 }, (_, k) => {
    const g = new THREE.Group(); forest.add(g);
    const wl = new THREE.Mesh(new THREE.CircleGeometry(0.28, 8), flyM), wr = wl.clone(); wl.geometry.translate(0.26, 0, 0); g.add(wl); g.add(wr); wr.scale.x = -1;
    return { g, wl, wr, k };
  });
  // fileira de poltronas caída
  const groundRow = new THREE.Group(); forest.add(groundRow); groundRow.position.set(2.2, 0, -0.5); groundRow.rotation.set(0, -0.6, 0.12);
  makeSeatRow(groundRow, 3).scale.setScalar(2.2);
  // detrito / galhos quebrados
  for (let k = 0; k < 6; k++) { const b = C(0.08, 0.12, 2 + k % 3, trunkM, 1 + Math.sin(k) * 3, 0.1, -1 + Math.cos(k * 2) * 3, forest, 6); b.rotation.set(Math.PI / 2, k, 0); }
  // barco + cabana (frase 11)
  const boatG = new THREE.Group(); forest.add(boatG); boatG.position.set(-1.5, 0.75, -66.5); boatG.rotation.y = 0.3;
  const woodM = sm('#7b5a3a', { roughness: 0.85 });
  const hull = mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), woodM, boatG); hull.scale.set(3.6, 0.9, 1.1);
  B(0.6, 0.8, 0.6, sm('#3a3d42', { metalness: 0.5 }), -3.6, 0.4, 0, boatG);
  const can = R(0.5, 0.6, 0.3, 0.05, sm('#c62828', { roughness: 0.5 }), -2.2, 0.2, 0.4, boatG);
  const hut = new THREE.Group(); forest.add(hut); hut.position.set(-12, 0, -63.5);
  [[-2, -1.6], [2, -1.6], [-2, 1.6], [2, 1.6]].forEach(([x, z]) => C(0.14, 0.14, 2.4, woodM, x, 1.2, z, hut, 6));
  R(4.6, 0.2, 3.8, 0.05, woodM, 0, 2.4, 0, hut);
  const roof = mesh(new THREE.ConeGeometry(3.8, 2.4, 4), sm('#b89a5a', { roughness: 1, flatShading: true }), hut); roof.position.y = 3.8; roof.rotation.y = Math.PI / 4;
  // canoa com 3 homens (frase 12)
  const canoe = new THREE.Group(); forest.add(canoe);
  const ch = mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), sm('#5e4128', { roughness: 0.85 }), canoe); ch.scale.set(5.2, 0.8, 0.95);
  const men = [['#c99a6e', '#8d4b3a', '#d9c38a'], ['#a8774f', '#3f6e8c', '#cbb27a'], ['#b8875c', '#5f7a3a', '#d6c592']].map(([skin, shirt, hatC], k) => {
    const p = makePerson({ skin, top: shirt, legs: '#3d3a32', hairLen: 'short', hair: '#1f1a16', hat: hatC, scale: 1.7 }); canoe.add(p.g);
    p.g.position.set(-3 + k * 2.6, -0.45 - 0.84 * 1.7 + 0.85, 0); p.g.rotation.y = Math.PI / 2; return p;
  });
  // estação Panguana (frase 13)
  const st = new THREE.Group(); forest.add(st); st.position.copy(STATION);
  [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]].forEach(([x, z]) => C(0.18, 0.18, 1.6, woodM, x, 0.8, z, st, 6));
  R(7, 0.25, 6, 0.06, woodM, 0, 1.6, 0, st);
  R(6.4, 2.8, 5.4, 0.08, sm('#9c7a52', { roughness: 0.9 }), 0, 3.1, 0, st);
  const sroof = mesh(new THREE.ConeGeometry(5.8, 3, 4), sm('#b89a5a', { roughness: 1, flatShading: true }), st); sroof.position.y = 5.9; sroof.rotation.y = Math.PI / 4; sroof.scale.z = 0.9;
  R(1.2, 2, 0.1, 0.03, sm('#5a3e24'), 0, 2.7, 2.72, st);
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128; const sx = signC.getContext('2d');
  sx.fillStyle = '#e9dcbc'; sx.fillRect(0, 0, 512, 128); sx.fillStyle = '#2f3b22'; sx.font = '72px Mont'; sx.textAlign = 'center'; sx.textBaseline = 'middle'; sx.fillText('PANGUANA', 256, 68);
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Group(); st.add(sign); sign.position.set(5.5, 0, 5);
  C(0.1, 0.1, 2.6, woodM, -1.4, 1.3, 0, sign, 6); C(0.1, 0.1, 2.6, woodM, 1.4, 1.3, 0, sign, 6);
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.1), [woodM, woodM, woodM, woodM, sm('#ffffff', { map: signTex, roughness: 0.8 }), woodM]); board.position.y = 2.3; board.castShadow = true; sign.add(board);
  sign.rotation.y = -0.5;

  // ================= personagens na floresta =================
  const jul = makePerson({ hair: '#9a7b50', dress: '#f1ede2', top: '#f1ede2', shoes: '#8a5a33', scale: 2 });
  jul.lR.foot.visible = false; // uma sandália só
  const julOld = makePerson({ hair: '#c9b48a', hairLen: 'short', top: '#a89a6e', legs: '#5a5440', glasses: true, hat: '#d8c79a', scale: 2 });
  const binoc = new THREE.Group(); julOld.head.add(binoc); binoc.position.set(0, 0.0, 0.2);
  [-0.05, 0.05].forEach((x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.14, 10), sm('#222')); c.rotation.x = Math.PI / 2; c.position.x = x; binoc.add(c); });
  const candy = new THREE.Group(); jul.aR.el.add(candy); candy.position.set(0, -0.32, 0.04);
  Sph(0.07, sm('#f5f5f5', { transparent: true, opacity: 0.7, roughness: 0.1 }), 0, 0, 0, candy, 10, 8).scale.set(1, 1.3, 0.7);
  ['#e53935', '#fdd835', '#43a047'].forEach((c, k) => Sph(0.022, sm(c, { emissive: c, emissiveIntensity: 0.2 }), (k - 1) * 0.03, -0.02 + k * 0.015, 0.02, candy, 6, 4));
  const wound = new THREE.PointLight('#ff3b1f', 0, 2.5, 2); jul.aL.el.add(wound); wound.position.set(0, -0.12, 0.1);
  const tim = makeTim(THREE, world, 2.0);
  const stingray = new THREE.Group(); forest.add(stingray);
  { const rm = sm('#6e5a3e', { roughness: 0.6 }); const body = mesh(new THREE.SphereGeometry(0.8, 16, 8), rm, stingray); body.scale.set(1, 0.15, 0.85); const tl = mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.4, 6), rm, stingray); tl.rotation.x = Math.PI / 2; tl.position.z = -1.2;
    for (let k = 0; k < 8; k++) Sph(0.06, sm('#e8d6a8'), Math.cos(k) * 0.45, 0.1, Math.sin(k * 1.7) * 0.4, stingray, 6, 4); }
  // seta "bússola" ao longo do riacho
  const arrowM = sm('#ffd21f', { emissive: '#ffb300', emissiveIntensity: 0.9 });
  const chevGeo = new THREE.ConeGeometry(0.55, 1.1, 3); chevGeo.rotateX(Math.PI / 2);
  const chevs = Array.from({ length: 22 }, () => { const c = new THREE.Mesh(chevGeo, arrowM); c.scale.y = 0.35; forest.add(c); return c; });

  // ================= rótulos =================
  const A = (p, parent = scene) => { const o = new THREE.Object3D(); o.position.set(...p); parent.add(o); return o; };
  const fallTop = A([0, 4.5, 0], fall), julTop = A([0, 2.2, 0], jul.g), oldTop = A([0, 2.2, 0], julOld.g);
  world.concept('3.000 m', A([0, 6, 0], fall), at(0, 0.12), at(0, 0.55));
  world.pill('PRESA NA POLTRONA', A([0, -3.6, 0], fall), at(0, 0.35), at(0, 0.7));
  world.concept('SOBREVIVE', fallTop, at(0, 0.75), at(1));
  world.pill('JULIANE KOEPCKE', A([0, 5.5, 0], plane), at(1, 0.12), at(1, 0.6));
  world.pill('17 ANOS', A([-2.5, 3.4, 0], plane), at(1, 0.3), at(1, 0.62));
  world.concept('24/12/1971', A([0, 7.2, 0], plane), at(1, 0.6), at(2));
  world.pill('PERU', A([2.2, 3.4, 0], plane), at(1, 0.7), at(2));
  world.pill('VOCÊ', A([0.6, 1.6, 0.9], plane), at(2, 0.08), at(2, 0.45));
  world.pill('SUA MÃE', A([0.6, 1.3, 0.2], plane), at(2, 0.2), at(2, 0.45));
  world.concept('TEMPESTADE', A([0, 5, 0], plane), at(2, 0.62), at(3));
  world.concept('RAIO!', A([0.6, 3, 4.2], plane), at(3, 0.12), at(3, 0.42));
  world.pill('O AVIÃO SE PARTE', A([0, 5, 0], plane), at(3, 0.42), at(3, 0.7));
  world.pill('GIRANDO', fallTop, at(3, 0.72), at(4));
  world.pill('FLORESTA AMAZÔNICA', A([0, 9, -8], forest), at(4, 0.02), at(4, 0.3));
  world.pill('CLAVÍCULA QUEBRADA', A([-1.6, 3.2, 0], jul.g), at(4, 0.42), at(4, 0.95));
  world.pill('CORTE NO BRAÇO', A([1.6, 2.6, 0], jul.g), at(4, 0.55), at(4, 0.95));
  world.pill('SEM ÓCULOS', A([-1.4, 1.9, 0], jul.g), at(4, 0.68), at(4, 0.95));
  world.pill('1 SANDÁLIA', A([1.4, 1.2, 0], jul.g), at(4, 0.8), at(4, 0.98));
  world.concept('MÃE?!', julTop, at(5, 0.05), at(5, 0.4));
  world.pill('92 PESSOAS', A([0, 5.5, 0], jul.g), at(5, 0.5), at(5, 0.78));
  world.concept('SÓ VOCÊ', julTop, at(5, 0.72), at(6));
  world.pill('PAIS BIÓLOGOS', A([0, 4.6, 0], jul.g), at(6, 0.4), at(6, 0.75));
  world.concept('CRIADA NA SELVA', julTop, at(6, 0.72), at(7));
  world.pill('PROCURE ÁGUA', julTop, at(7, 0.18), at(7, 0.45));
  world.pill('RIACHO → RIO → PESSOAS', A([-4, 4, -12], forest), at(7, 0.45), at(7, 0.78));
  world.concept('BÚSSOLA', A([-5, 5, -20], forest), at(7, 0.78), at(8));
  world.pill('ARRASTA OS PÉS', julTop, at(8, 0.4), at(8, 0.7));
  world.concept('ARRAIAS', A([0, 1.6, 0], stingray), at(8, 0.68), at(9));
  world.pill('SÓ UM SAQUINHO DE BALAS', julTop, at(9, 0.06), at(9, 0.45));
  world.concept('INFECÇÃO', A([0, 3.6, 0], jul.g), at(9, 0.62), at(10));
  world.pill('BARCO', A([0, 2.2, 0], boatG), at(10, 0.15), at(10, 0.5));
  world.pill('CABANA', A([0, 5.6, 0], hut), at(10, 0.25), at(10, 0.5));
  world.concept('GASOLINA', A([-2.2, 2.4, 0.4], boatG), at(10, 0.58), at(11));
  world.pill('3 HOMENS', A([0, 4.4, 0], canoe), at(11, 0.12), at(11, 0.48));
  world.concept('11 DIAS', A([-4, 4.6, 0], jul.g), at(11, 0.5), at(11, 0.8));
  world.pill('SALVA!', A([0, 4.4, 0], jul.g), at(11, 0.78), at(12));
  world.concept('BIÓLOGA', oldTop, at(12, 0.12), at(12, 0.48));
  world.pill('FLORESTA PROTEGIDA', A([0, 8.5, 0], st), at(12, 0.5), at(13));
  world.pill('TIM TIM', A([-1.6, 5.4, 0], tim.g), at(13, 0.3), at(14));
  world.pill('APRENDI', A([1.6, 4.2, 0], tim.g), at(13, 0.62), at(14));
  world.pill('CAIU DO CÉU…', A([0, 4.6, 0], jul.g), at(14, 0.35), at(14, 0.62));
  world.concept('VENCEU!', julTop, at(14, 0.62), at(15));
  // contador de dias
  const dayAnchor = A([0, 5.2, 0], jul.g);
  const days = [[8, 0.05, 2], [8, 0.3, 3], [8, 0.55, 4], [8, 0.8, 5], [9, 0.0, 6], [9, 0.25, 7], [9, 0.5, 8], [9, 0.75, 9], [10, 0.0, 10], [11, 0.0, 11]];
  days.forEach(([s, f, d], k) => { const n = days[k + 1]; world.pill(`DIA ${d}`, dayAnchor, at(s, f), n ? at(n[0], n[1]) : at(11, 0.48)); });

  // ================= iluminação por cena =================
  const looks = {
    storm: { top: '#1d2430', bot: '#4a525e', fog: '#3d4550', near: 10, far: 110, sun: '#9fb0c8', sunI: 0.9, hemi: 0.55, hc: '#a9b8cc', hg: '#3a3f48', exp: 0.95 },
    sunset: { top: '#3a5a9a', bot: '#ffb070', fog: '#f0a878', near: 40, far: 240, sun: '#ffb27a', sunI: 2.4, hemi: 0.9, hc: '#ffd6b0', hg: '#6a4a5a', exp: 1.0 },
    forest: { top: '#9cb98e', bot: '#6c8667', fog: '#728d6c', near: 8, far: 75, sun: '#ffe6b8', sunI: 2.3, hemi: 0.75, hc: '#e3f0c8', hg: '#3b2e1e', exp: 1.0 },
    golden: { top: '#f0a868', bot: '#9a8a6a', fog: '#a59468', near: 10, far: 90, sun: '#ffbe7a', sunI: 2.6, hemi: 0.8, hc: '#ffe0b8', hg: '#4a3a24', exp: 1.0 },
  };
  const lookFor = (s) => (s === 1 ? 'sunset' : s <= 3 ? 'storm' : s === 14 ? 'golden' : 'forest');
  const cA = new THREE.Color(), cB = new THREE.Color();
  const applyLook = (lk, flash) => {
    skyU.top.value.set(lk.top); skyU.bot.value.set(lk.bot);
    scene.fog.color.set(lk.fog); scene.fog.near = lk.near; scene.fog.far = lk.far;
    sun.color.set(lk.sun); sun.intensity = lk.sunI;
    if (hemi) { hemi.color.set(lk.hc); hemi.groundColor.set(lk.hg); hemi.intensity = lk.hemi + flash * 2.5; }
    if (flash > 0) { skyU.top.value.lerp(cA.set('#dfe8ff'), flash * 0.6); skyU.bot.value.lerp(cB.set('#eef2ff'), flash * 0.7); scene.fog.color.lerp(cB, flash * 0.5); }
  };
  const flashes = [at(0, 0.22), at(0, 0.62), at(2, 0.7), at(2, 0.88), at(3, 0.14), at(3, 0.18)];
  const flashAt = (t) => { let v = 0; for (const te of flashes) if (t >= te) v = Math.max(v, Math.exp(-(t - te) * 9) * (0.75 + 0.25 * Math.sin((t - te) * 90))); return clamp01(v); };

  // ================= câmera =================
  const shake = (t, a) => V(Math.sin(t * 1.7) * 0.6 + Math.sin(t * 4.3) * 0.25, Math.sin(t * 2.1) * 0.5 + Math.sin(t * 5.1) * 0.2, Math.sin(t * 1.3) * 0.4).multiplyScalar(a);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const streamAt = (u) => stream.getPointAt(clamp01(u));

  return {
    duration,
    update(t) {
      const s = seg(t), f = fr(t), sf = smooth(f);
      const fl = s <= 3 ? flashAt(t) : 0;
      applyLook(looks[lookFor(s)], fl);
      flashLight.intensity = fl * 400;
      const inSky = s <= 3;
      skyG.visible = inSky; forest.visible = !inSky;

      // ---------- céu ----------
      let camP = V(0, 0, 20), camL = V(0, 0, 0), fov = 45, shk = 0.05;
      if (inSky) {
        setCloudMat(s === 1 ? cloudSun : (s === 0 || s === 3 ? cloudD : cloudM));
        props.forEach((h) => (h.rotation.x = t * 40));
        const falling = s === 0 || (s === 3 && f > 0.62);
        const flyV = s === 1 ? 6 : s === 2 ? 8 : 4;
        clouds.forEach(({ cg, base, spd }, i) => {
          if (falling) { cg.position.set(base.x * 0.6, ((base.y + t * 30 * spd) % 70 + 70) % 70 - 35, base.z * 0.35 - 10); }
          else { cg.position.set(((base.x - t * flyV * spd * 3) % 160 + 240) % 160 - 80, base.y * 0.5 - 14, base.z); }
        });
        bolts.forEach((b, i) => { b.visible = (i < 2 && fl > 0.3 && (s === 0 || s === 2)) || (i === 2 && s === 3 && f > 0.1 && f < 0.24); });
        // avião
        plane.visible = s >= 1; fall.visible = s === 0 || (s === 3 && f > 0.38);
        plane.position.set(0, Math.sin(t * 0.8) * 0.3, 0); plane.rotation.set(Math.sin(t * 0.6) * 0.04 + (s === 2 ? Math.sin(t * 7) * 0.03 * f : 0), 0, Math.sin(t * 0.5) * 0.03);
        const x = s === 2 ? clamp01((f - 0.05) / 0.25) * (1 - clamp01((f - 0.55) / 0.15)) : 0;
        white.opacity = 1 - 0.75 * x; stripe.opacity = white.opacity; white.depthWrite = x < 0.5; stripe.depthWrite = x < 0.5;
        interior.visible = x > 0.05;
        julIn.pose(t, 'sit'); momIn.pose(t, 'sit');
        julIn.head.rotation.y = -0.5; momIn.head.rotation.y = 0.5;
        // quebra
        const brk = s === 3 ? smooth((f - 0.2) / 0.5) : 0;
        front.position.set(brk * 3, brk * 1.5, 0); front.rotation.set(brk * 0.4, 0, -brk * 0.5);
        rear.position.set(-brk * 4, -brk * 3, brk * 1.5); rear.rotation.set(-brk * 0.6, brk * 0.4, brk * 0.7);
        wingR.position.set(0.6 + brk * 1.5, -0.55 + brk * 2, brk * 4); wingR.rotation.set(brk * 1.2, 0, brk * 0.8);
        fire.visible = s === 3 && f > 0.12;
        flames.forEach((fm, k) => { fm.scale.set(1, 0.8 + 0.4 * Math.sin(t * 20 + k * 2), 1); fireM.opacity = 0.85; });
        fireLight.intensity = fire.visible ? 30 + Math.sin(t * 25) * 10 : 0;
        debris.forEach(({ d, v, w }, k) => { d.visible = s === 3 && f > 0.3; const tt = (f - 0.3) * SEG; d.position.set(v.x * tt, v.y * tt * 0.6 - 0.5, 1 + v.z * tt); d.rotation.set(w.x * tt * 3, w.y * tt * 3, w.z * tt * 3); });
        // fileira caindo
        if (s === 0) { fall.position.set(0, 0, 0); fall.rotation.set(Math.sin(t * 1.3) * 0.35, -Math.PI / 2 + Math.sin(t * 0.7) * 0.6, Math.sin(t * 0.9) * 0.3); }
        if (s === 3) { const q = clamp01((f - 0.38) / 0.62); fall.position.set(-1 + q * 2, -1 - q * 6, 1.2); fall.rotation.set(t * 1.5, t * 2.2, t * 0.8); }
        julFall.pose(t, 'sit'); julFall.aL.sh.rotation.set(-0.4, 0, 1.2); julFall.aR.sh.rotation.set(-0.4, 0, -1.2);
        // câmera
        if (s === 0) { camP = V(Math.sin(t * 0.4) * 3, -2.5 + sf * 1.5, 10 - sf * 2); camL = V(0, 1, 0); fov = 50; shk = 0.35; }
        if (s === 1) { camP = V(L(-16, -8, sf), L(-3, -1.5, sf), L(22, 18, sf)); camL = V(L(-2, 1, sf), 0.5, 0); fov = 40; shk = 0.06; }
        if (s === 2) { camP = V(L(4, 2.5, sf), L(3.2, 2.2, sf), L(12, 8.5, sf)); camL = V(0.4, -0.3, 0.6); fov = 42; shk = 0.08 + f * 0.2; }
        if (s === 3) {
          if (f < 0.62) { camP = V(L(-6, -10, f), L(5, 7, f), L(18, 24, f)); camL = V(L(1, 0, f), 0, 1.5); fov = 48; shk = 0.25; }
          else { tmp.copy(fall.position); camP = V(tmp.x + 6, tmp.y - 5, tmp.z + 10); camL = tmp.clone(); fov = 50; shk = 0.4; }
        }
        camP.add(skyG.position); camL.add(skyG.position);
      }
      // chuva (céu de tempestade)
      rain.visible = inSky && s !== 1;
      if (rain.visible) {
        const cp = world.camera.position;
        for (let i = 0; i < rainN; i++) { const [x, y, z, sp] = rainP[i]; const yy = ((y - t * sp) % 40 + 40) % 40 - 20; m4.compose(V(cp.x + x, cp.y + yy, cp.z + z - 8), q4.identity(), s4.set(1, 1, 1)); rain.setMatrixAt(i, m4); }
        rain.instanceMatrix.needsUpdate = true;
      }

      // ---------- floresta ----------
      if (!inSky) {
        // água correndo
        for (let i = 0; i < sparkN; i++) { const u = ((i / sparkN) + t * 0.02) % 1, p = stream.getPointAt(u); const off = Math.sin(i * 7.7) * (0.8 + u); const tg = stream.getTangentAt(u); m4.compose(V(p.x - tg.z * off, 0.09, p.z + tg.x * off), q4.identity(), s4.set(1, 1, 1)); spark.setMatrixAt(i, m4); }
        spark.instanceMatrix.needsUpdate = true;
        shafts.forEach((r, i) => { r.material.opacity = (s === 14 ? 0.09 : 0.06) * (0.8 + 0.2 * Math.sin(t * 0.5 + i)); });
        flies.forEach(({ g, wl, wr, k }) => { const a = t * 0.5 + k * 1.1; g.position.set(Math.sin(a) * 4 + (s === 12 ? STATION.x : 0) + (k - 3), 2.5 + Math.sin(a * 2.3) * 1, Math.cos(a * 0.8) * 4 + (s === 12 ? STATION.z : -1)); const fl2 = Math.sin(t * 14 + k) * 0.9; wl.rotation.y = fl2; wr.rotation.y = -fl2; g.rotation.y = a; });

        // Juliane: onde está e o que faz
        let jp = V(1, 0, 0.5), jry = 0.4, pose = 'idle', lieK = 0, sitK = 0;
        const H = 0.84 * jul.scale; // altura do quadril
        if (s === 4) { jp = V(0.5, 0, 1); jry = 0.6; lieK = 1 - smooth((f - 0.25) / 0.2); sitK = smooth((f - 0.25) / 0.2); pose = f < 0.45 ? 'sitGround' : 'holdArm'; if (f > 0.45) sitK = 1 - smooth((f - 0.85) / 0.15); }
        if (s === 5) { jp = V(0.5, 0, 1); jry = 0.2; pose = f < 0.45 ? 'call' : 'sad'; }
        if (s === 6) { jp = V(0.2, 0, 0.6); jry = -0.5; pose = f < 0.5 ? 'look' : 'idle'; }
        if (s === 7) { const q = smooth(f / 0.3); jp = V(L(0.2, -2.6, q), 0, L(0.6, 3.2, q)); jry = L(-0.5, -2.6, q); pose = f < 0.3 ? 'walk' : f < 0.55 ? 'point' : 'idle'; }
        let wadeY = 0;
        if (s >= 8 && s <= 10) {
          const u0 = s === 8 ? 0.02 : s === 9 ? 0.36 : 0.66, u1 = s === 8 ? 0.36 : s === 9 ? 0.66 : 0.96;
          const u = L(u0, u1, s === 10 ? smooth(f / 0.5) : f);
          jp = streamAt(u); const tg = stream.getTangentAt(clamp01(u)); jry = Math.atan2(tg.x, tg.z);
          wadeY = -0.55; pose = s === 10 && f > 0.5 ? 'tired' : s === 9 && f < 0.45 ? 'eat' : 'wade';
          if (s === 10 && f > 0.55) { jp = V(-3.2, 0, -64.5); jry = 2.6; wadeY = 0; pose = 'holdArm'; }
        }
        if (s === 11) { jp = V(-3.6, 0, -66); jry = Math.PI - 0.3; pose = f < 0.45 ? 'wave' : f < 0.78 ? 'idle' : 'cheer'; }
        if (s === 14) { jp = V(-5, 0, -66.5); jry = Math.PI + 0.25; pose = 'idle'; }
        jul.g.visible = s >= 4 && s <= 11 || s === 14;
        jul.pose(t, pose);
        jul.g.position.copy(jp); jul.g.position.y = wadeY;
        jul.g.rotation.set(0, jry, 0);
        if (sitK > 0 || lieK > 0) { jul.g.position.y = -H + 0.25 + (1 - Math.max(sitK, lieK)) * H; }
        if (lieK > 0) { jul.g.rotation.x = -Math.PI / 2 * lieK; jul.g.position.y = L(jul.g.position.y, 0.35, lieK); jul.pose(t, 'idle'); }
        candy.visible = s === 9;
        wound.intensity = s === 9 && f > 0.55 ? 3 + Math.sin(t * 4) : 0;
        stingray.visible = s === 8;
        if (s === 8) { const p = streamAt(0.2 + f * 0.04); const tg = stream.getTangentAt(0.21); const away = smooth((f - 0.5) / 0.4); stingray.position.set(p.x - tg.z * (0.6 + away * 1.5) + tg.x * (2 + away * 6), 0.12, p.z + tg.x * (0.6 + away * 1.5) + tg.z * (2 + away * 6)); stingray.rotation.y = Math.atan2(tg.x, tg.z) + Math.sin(t * 3) * 0.2; stingray.children[0].scale.y = 0.15 + Math.sin(t * 6) * 0.02; }
        // seta-bússola
        const showArrow = s === 7 && f > 0.25;
        chevs.forEach((c, k) => { c.visible = showArrow; if (!showArrow) return; const u = ((k / chevs.length) + t * 0.05) % 1; const p = stream.getPointAt(u), tg = stream.getTangentAt(u); c.position.set(p.x, 0.5 + Math.sin(t * 3 + k) * 0.08, p.z); c.rotation.y = Math.atan2(tg.x, tg.z); });
        // canoa
        canoe.visible = s === 11;
        if (s === 11) { const q = smooth(clamp01(f / 0.55)); canoe.position.set(L(40, 2.5, q), 0.72, -70.5); canoe.rotation.y = Math.PI + Math.sin(t) * 0.03; men.forEach((m, k) => m.pose(t + k, q < 1 ? 'paddle' : 'sit')); men.forEach((m) => { if (q >= 1) { m.aR.sh.rotation.set(0, 0, -2.4 + Math.sin(t * 6) * 0.3); } }); }
        can.visible = s >= 10;
        // Juliane bióloga
        julOld.g.visible = s === 12;
        if (s === 12) { julOld.g.position.set(STATION.x + 3.5, 0, STATION.z + 6.5); julOld.g.rotation.y = 0.5; julOld.pose(t, f < 0.55 ? 'binoc' : 'point'); binoc.visible = f < 0.55; }
        // Tim
        tim.g.visible = s === 13;
        if (s === 13) { tim.g.position.set(-3, 0, 5); tim.g.rotation.y = 0.2; tim.pose(t, f < 0.55 ? 'point' : 'cheer'); }

        // câmera na floresta
        const jh = V(jul.g.position.x, 0, jul.g.position.z);
        switch (s) {
          case 4: camP = V(L(5, 4.2, sf), L(2.2, 3.2, sf), L(6, 5.4, sf)); camL = V(0.5, L(0.8, 2.4, sf), 0.6); fov = 42; shk = 0.06; break;
          case 5: camP = V(L(3, 6, sf), L(4, 16, sf), L(9, 16, sf)); camL = V(0.5, L(3, 1.5, sf), 0.5); fov = 48; shk = 0.05; break;
          case 6: camP = V(Math.sin(t * 0.25) * 7, 3.5, 2 + Math.cos(t * 0.25) * 7); camL = V(0.2, 3, 0.6); fov = 44; shk = 0.05; break;
          case 7: camP = V(L(4, 10, sf), L(5, 26, sf), L(10, 8, sf)); camL = V(L(-1, -5, sf), L(2.5, 0, sf), L(2, -24, sf)); fov = 50; shk = 0.04; break;
          case 8: case 9: case 10: {
            if (s === 10 && f > 0.5) { camP = V(4, 4.5, -57); camL = V(-4, 1.6, -65.5); fov = 44; }
            else { const u = (s === 8 ? 0.02 : s === 9 ? 0.36 : 0.66) + (s === 10 ? smooth(f / 0.5) * 0.3 : f * 0.34) - 0.035; const p = streamAt(u); tmp2.copy(stream.getTangentAt(clamp01(u))); camP = V(p.x - tmp2.x * 3 + tmp2.z * 4, s === 9 ? 3.2 : 2.6, p.z - tmp2.z * 3 - tmp2.x * 4); camL = V(jh.x, s === 9 ? 2.8 : 2.2, jh.z); fov = 46; }
            shk = 0.07; break;
          }
          case 11: camP = V(L(5, 3, sf), L(3.6, 3.2, sf), L(-80, -79, sf)); camL = V(L(4, 0.5, smooth(clamp01(f / 0.6))), 1.6, -68.5); fov = 50; shk = 0.05; break;
          case 12: camP = V(STATION.x + L(8, 6.5, sf), L(4.2, 3.6, sf), STATION.z + L(12, 10.5, sf)); camL = V(STATION.x + 2.5, 3, STATION.z + 4.5); fov = 46; shk = 0.04; break;
          case 13: camP = V(L(-2, -2.6, sf), 3.6, L(15, 13.5, sf)); camL = V(-3, 3, 5); fov = 44; shk = 0.04; break;
          case 14: camP = V(L(-3, -2, sf), L(2.8, 15, smooth(clamp01((f - 0.25) / 0.75))), L(-78, -90, sf)); camL = V(-5, L(2.6, 1.5, sf), -66.5); fov = 48; shk = 0.03; break;
        }
        // luz do sol acompanha a ação (sombras nítidas onde importa)
        sun.target.position.copy(camL); sun.position.copy(camL).add(V(18, 34, 12));
      } else { sun.target.position.copy(skyG.position); sun.position.copy(skyG.position).add(V(30, 40, 20)); }

      // poeira (floresta)
      motes.visible = !inSky;
      if (!inSky) { const cp = world.camera.position; for (let i = 0; i < moteN; i++) { const a = i * 2.399, r0 = 2 + (i % 13) * 0.6; m4.compose(V(cp.x + Math.cos(a + t * 0.05) * r0, 0.5 + ((i * 0.37 + t * 0.1) % 7), cp.z - 4 + Math.sin(a + t * 0.05) * r0), q4.identity(), s4.set(1, 1, 1)); motes.setMatrixAt(i, m4); } motes.instanceMatrix.needsUpdate = true; }

      camP.add(shake(t, shk));
      world.camera.position.copy(camP); world.camera.lookAt(camL);
      world.camera.fov = fov; world.camera.near = 0.1; world.camera.far = 900; world.camera.updateProjectionMatrix();
      skyDome.position.copy(world.camera.position);
    },
  };
}
