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
  const world = {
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
  world.scene.add(sprite);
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
