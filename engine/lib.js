// Biblioteca base: mundo low-poly, câmera por keyframes, rótulos e helpers.
export function makeWorld(THREE, W, H) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 500);

  // Céu em gradiente (cúpula grande com cores por vértice)
  const skyGeo = new THREE.SphereGeometry(200, 24, 12);
  const top = new THREE.Color('#3f8fe0'), bottom = new THREE.Color('#cfe6f7');
  const cols = [];
  const pos = skyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const k = THREE.MathUtils.clamp(pos.getY(i) / 120, 0, 1);
    const c = bottom.clone().lerp(top, Math.pow(k, 0.6));
    cols.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
  scene.add(sky);
  scene.fog = new THREE.Fog('#cfe6f7', 60, 180);

  scene.add(new THREE.HemisphereLight('#ffffff', '#b9a27c', 1.4));
  const sun = new THREE.DirectionalLight('#fff3df', 2.4);
  sun.position.set(18, 30, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 90 });
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 4;
  scene.add(sun);

  const labels = [];
  const overlay = new THREE.Scene();
  const world = {
    overlay,
    scene, camera, sun, labels, sky,
    anchorAt(p) { const o = new THREE.Object3D(); o.position.set(...p); scene.add(o); return o; },
    mat: (color, opts = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...opts }),
    // Malha com sombra
    mesh(geo, material, parent = scene) {
      const m = new THREE.Mesh(geo, material);
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    },
    // Rótulo "pílula" branca com ponto azul (ex.: COMPRESSOR)
    pill(text, anchor, t0, t1, offset = [0, 0, 0]) {
      return addLabel(THREE, world, 'pill', text, anchor, t0, t1, offset);
    },
    // Texto-conceito amarelo com contorno (ex.: SERPENTINA)
    concept(text, anchor, t0, t1, offset = [0, 0, 0]) {
      return addLabel(THREE, world, 'concept', text, anchor, t0, t1, offset);
    },
    updateLabels(t) {
      sky.position.copy(camera.position);
      for (const l of labels) {
        const pop = popIn(t - l.t0, 0.35) * (1 - smooth(clamp01((t - (l.t1 - 0.25)) / 0.25)));
        l.sprite.visible = pop > 0.001;
        const s = l.baseScale * pop;
        l.sprite.scale.set(s * l.aspect, s, 1);
        l.anchor.getWorldPosition(l.sprite.position);
        l.sprite.position.add(l.offset);
      }
    },
  };
  return world;
}

function addLabel(THREE, world, kind, text, anchor, t0, t1, offset) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const fs = kind === 'pill' ? 64 : 110;
  ctx.font = `${fs}px Mont`;
  const tw = ctx.measureText(text).width;
  const padX = kind === 'pill' ? 46 : 30, padY = kind === 'pill' ? 30 : 26;
  const dot = kind === 'pill' ? 46 : 0;
  c.width = Math.ceil(tw + padX * 2 + dot); c.height = Math.ceil(fs + padY * 2);
  ctx.font = `${fs}px Mont`;
  ctx.textBaseline = 'middle';
  if (kind === 'pill') {
    const r = c.height / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(ctx, 4, 8, c.width - 8, c.height - 10, r); ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 2, 2, c.width - 8, c.height - 12, r); ctx.fill();
    ctx.fillStyle = '#2f7bf5';
    ctx.beginPath(); ctx.arc(padX + 10, c.height / 2 - 4, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d2433';
    ctx.fillText(text, padX + dot, c.height / 2 - 2);
  } else {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 18; ctx.strokeStyle = '#1b1b1b';
    ctx.strokeText(text, padX, c.height / 2);
    ctx.fillStyle = '#ffd21f';
    ctx.fillText(text, padX, c.height / 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, fog: false, sizeAttenuation: false }));
  sprite.renderOrder = 999;
  sprite.material.toneMapped = false;
  world.overlay.add(sprite);
  const l = { sprite, anchor, t0, t1, offset: new THREE.Vector3(...offset), aspect: c.width / c.height,
              baseScale: kind === 'pill' ? 0.05 : 0.085 };
  world.labels.push(l);
  return l;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const easeInOut = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
// "Pop" com leve overshoot, estilo motion graphics
export function popIn(dt, dur) {
  if (dt <= 0) return 0;
  const x = clamp01(dt / dur);
  const c1 = 1.9, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// Câmera por keyframes: [{t, pos:[x,y,z], look:[x,y,z], fov?}] com interpolação suave + leve "respiração"
export function cameraTrack(THREE, camera, keys) {
  const v = (a) => new THREE.Vector3(...a);
  const ks = keys.map((k) => ({ ...k, p: v(k.pos), l: v(k.look) }));
  return (t) => {
    let i = 0;
    while (i < ks.length - 2 && t > ks[i + 1].t) i++;
    const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
    const x = b.cut ? (t >= b.t ? 1 : 0) : (b.t > a.t ? (a.linear ? clamp01((t - a.t) / (b.t - a.t)) : easeInOut((t - a.t) / (b.t - a.t))) : 1);
    const p = a.p.clone().lerp(b.p, x);
    const l = a.l.clone().lerp(b.l, x);
    p.x += Math.sin(t * 0.9) * 0.05; p.y += Math.sin(t * 1.3) * 0.04;
    camera.position.copy(p);
    camera.lookAt(l);
    const fa = a.fov ?? 50, fb = b.fov ?? fa;
    camera.fov = fa + (fb - fa) * x; camera.updateProjectionMatrix();
  };
}

// Elementos de cenário reutilizáveis
export function lowPolyTree(THREE, world, x, z, s = 1) {
  const g = new THREE.Group();
  world.mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1.0 * s, 6), world.mat('#7a5132'), g).position.y = 0.5 * s;
  const leaf = world.mat(['#4caf50', '#43a047', '#5cb85c'][Math.floor(Math.abs(x * 7 + z * 3)) % 3]);
  const top = world.mesh(new THREE.IcosahedronGeometry(0.75 * s, 0), leaf, g); top.position.y = 1.5 * s;
  const top2 = world.mesh(new THREE.IcosahedronGeometry(0.5 * s, 0), leaf, g); top2.position.set(0.3 * s, 1.95 * s, 0.1 * s);
  g.position.set(x, 0, z);
  world.scene.add(g);
  return g;
}

export function lowPolyCloud(THREE, world, x, y, z, s = 1) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 });
  [[0, 0, 0, 1.2], [1.1, -0.2, 0, 0.9], [-1.1, -0.25, 0.1, 0.85], [0.4, 0.5, 0, 0.8]].forEach(([a, b, c, r]) => {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(r * s, 0), m); p.position.set(a * s, b * s, c * s); g.add(p);
  });
  g.position.set(x, y, z);
  world.scene.add(g);
  return g;
}

// Partículas fluindo ao longo de uma curva (ex.: gás no cano). colorAt(u) -> THREE.Color
export function flowParticles(THREE, world, curve, count, size, colorAt, speed = 0.12) {
  const geo = new THREE.SphereGeometry(size, 6, 4);
  const mat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.5, emissiveIntensity: 0.6 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  world.scene.add(inst);
  const m4 = new THREE.Matrix4();
  return {
    mesh: inst,
    update(t, visible = 1) {
      inst.visible = visible > 0.01;
      for (let i = 0; i < count; i++) {
        const u = ((i / count) + t * speed) % 1;
        const p = curve.getPointAt(u);
        const s = visible * (0.85 + 0.15 * Math.sin(i * 12.9));
        m4.makeScale(s, s, s).setPosition(p);
        inst.setMatrixAt(i, m4);
        inst.setColorAt(i, colorAt(u, p));
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.instanceColor.needsUpdate = true;
    },
  };
}

// ================= Acabamento: peças arredondadas, sombra de contato, mascote =================
let _blobTex = null;
function blobTexture(THREE) {
  if (_blobTex) return _blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.25)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  _blobTex = new THREE.CanvasTexture(c);
  return _blobTex;
}

export function polish(THREE, world, RoundedBoxGeometry) {
  // Caixa com cantos arredondados (cara de brinquedo bem acabado)
  world.rbox = (w, h, d, r, m, parent = world.scene, x = 0, y = 0, z = 0) => {
    const b = world.mesh(new RoundedBoxGeometry(w, h, d, world.rboxSeg || 3, Math.min(r, w / 2, h / 2, d / 2)), m, parent);
    b.position.set(x, y, z); return b;
  };
  // Material liso (sem facetas), pra metal, vidro, plástico
  world.smooth = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0, ...opts });
  // Sombra de contato suave embaixo de um objeto
  world.blob = (w, d, parent = world.scene, x = 0, y = 0.01, z = 0, opacity = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTexture(THREE), transparent: true, depthWrite: false, opacity }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; parent.add(m); return m;
  };
}

// Mascote "Tim": macacão azul, boné com engrenagem amarela. pose(t, nome) anima.
export function makeTim(THREE, world, scale = 1) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
  const skin = S('#f2c09a'), blue = S('#2f7bf5'), dark = S('#1d2433'), yellow = S('#ffd21f'), white = S('#ffffff'), shoe = S('#3b3b3b');
  const M = (geo, m, p = g) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; p.add(x); return x; };
  const body = new THREE.Group(); g.add(body);
  const torso = M(new THREE.CapsuleGeometry(0.28, 0.42, 6, 14), blue, body); torso.position.y = 0.95;
  const shirt = M(new THREE.CapsuleGeometry(0.285, 0.12, 6, 14), S('#ffffff'), body); shirt.position.y = 1.2;
  const strapL = M(new THREE.BoxGeometry(0.07, 0.36, 0.03), blue, body); strapL.position.set(-0.13, 1.25, 0.26);
  const strapR = strapL.clone(); strapR.position.x = 0.13; body.add(strapR);
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  M(new THREE.SphereGeometry(0.3, 20, 16), skin, head);
  [-0.11, 0.11].forEach((x) => { const e = M(new THREE.SphereGeometry(0.045, 10, 8), dark, head); e.position.set(x, 0.03, 0.27); e.scale.y = 1.3; });
  const smile = M(new THREE.TorusGeometry(0.08, 0.016, 6, 16, Math.PI), dark, head); smile.position.set(0, -0.08, 0.27); smile.rotation.z = Math.PI;
  const nose = M(new THREE.SphereGeometry(0.04, 8, 6), S('#e8a983'), head); nose.position.set(0, -0.01, 0.3);
  const cap = M(new THREE.SphereGeometry(0.31, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), blue, head); cap.position.y = 0.1; cap.scale.y = 0.85;
  const brim = M(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16, 1, false, 0, Math.PI), blue, head); brim.position.set(0, 0.11, 0.25); brim.rotation.y = -Math.PI / 2;
  const gear = new THREE.Group(); gear.position.set(0, 0.24, 0.25); gear.rotation.x = -0.5; head.add(gear);
  M(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 8), yellow, gear).rotation.x = Math.PI / 2;
  for (let k = 0; k < 8; k++) { const tth = M(new THREE.BoxGeometry(0.035, 0.035, 0.03), yellow, gear); tth.position.set(Math.cos(k * Math.PI / 4) * 0.085, Math.sin(k * Math.PI / 4) * 0.085, 0); }
  const limb = (len, m) => { const p = new THREE.Group(); const l = M(new THREE.CapsuleGeometry(0.08, len, 4, 10), m, p); l.position.y = -len / 2 - 0.04; return p; };
  const armL = limb(0.42, blue), armR = limb(0.42, blue);
  armL.position.set(-0.36, 1.32, 0); armR.position.set(0.36, 1.32, 0); body.add(armL, armR);
  [armL, armR].forEach((a) => { const h = M(new THREE.SphereGeometry(0.09, 10, 8), skin, a); h.position.y = -0.56; });
  const legL = limb(0.42, dark), legR = limb(0.42, dark);
  legL.position.set(-0.13, 0.62, 0); legR.position.set(0.13, 0.62, 0); g.add(legL, legR);
  [legL, legR].forEach((l) => { const s = M(new THREE.BoxGeometry(0.16, 0.09, 0.26), shoe, l); s.position.set(0, -0.57, 0.05); });
  world.scene.add(g);
  const tim = {
    g, head, armL, armR, legL, legR, body,
    // poses: 'idle' | 'wave' | 'scared' | 'point' | 'cheer' | 'walk' | 'pull'
    pose(t, name = 'idle', k = 1) {
      const b = Math.sin(t * 2.2) * 0.02;
      body.position.y = b; head.rotation.set(0, Math.sin(t * 0.9) * 0.15, 0);
      armL.rotation.set(0, 0, 0.12); armR.rotation.set(0, 0, -0.12); legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
      if (name === 'wave') { armR.rotation.z = -2.6 + Math.sin(t * 9) * 0.35; head.rotation.z = 0.1; }
      if (name === 'scared') { armL.rotation.z = 2.5; armR.rotation.z = -2.5; body.position.y = Math.abs(Math.sin(t * 14)) * 0.05; head.rotation.x = -0.15; }
      if (name === 'point') { armR.rotation.set(-1.4, 0, -0.2); head.rotation.y = -0.3; }
      if (name === 'cheer') { armL.rotation.z = 2.7 + Math.sin(t * 10) * 0.2; armR.rotation.z = -2.7 - Math.sin(t * 10) * 0.2; body.position.y = Math.abs(Math.sin(t * 7)) * 0.12; }
      if (name === 'walk') { const s = Math.sin(t * 8); legL.rotation.x = s * 0.5; legR.rotation.x = -s * 0.5; armL.rotation.x = -s * 0.4; armR.rotation.x = s * 0.4; body.position.y = Math.abs(s) * 0.03; }
      if (name === 'pull') { armL.rotation.set(-1.3, 0, 0); armR.rotation.set(-1.3, 0, 0); body.rotation.x = -0.12 + Math.sin(t * 12) * 0.04; }
      else body.rotation.x = 0;
    },
  };
  return tim;
}
