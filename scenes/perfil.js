// Foto de perfil: engrenagens low-poly nas cores da marca (amarelo da legenda + azul do céu)
export const narration = [];

function gearShape(THREE, teeth, rOut, rIn, rHole) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [[a, rIn], [a + step * 0.12, rOut], [a + step * 0.45, rOut], [a + step * 0.57, rIn]];
    pts.forEach(([ang, r], k) => {
      const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
      if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y);
    });
    const a2 = a + step;
    s.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
  }
  const hole = new THREE.Path();
  for (let k = 0; k <= 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    if (k === 0) hole.moveTo(Math.cos(ang) * rHole, Math.sin(ang) * rHole); else hole.lineTo(Math.cos(ang) * rHole, Math.sin(ang) * rHole);
  }
  s.holes.push(hole);
  return s;
}

export async function build(THREE, world) {
  const { scene, mat, mesh, camera } = world;
  scene.fog = null;
  world.sky.visible = false;
  scene.background = new THREE.Color('#1f6fd1');
  scene.traverse((o) => { if (o.isHemisphereLight) o.intensity = 0.9; });
  // disco de fundo um pouco mais claro (dá profundidade dentro do círculo do Instagram)
  const disc = mesh(new THREE.CircleGeometry(5.6, 40), new THREE.MeshBasicMaterial({ color: '#3a8ef0' }));
  disc.position.z = -2; disc.castShadow = false;
  const gear = (teeth, rOut, rIn, color, depth = 0.5) => {
    const g = new THREE.ExtrudeGeometry(gearShape(THREE, teeth, rOut, rIn, rIn * 0.35), { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 4 });
    g.center();
    return mesh(g, mat(color, { roughness: 0.6 }));
  };
  const big = gear(12, 2.2, 1.75, '#ffd21f', 0.6);
  big.position.set(-0.35, 0.35, 0);
  const small = gear(9, 1.35, 1.03, '#ffffff', 0.5);
  small.position.set(1.95, -1.55, -0.1);
  const tiny = gear(7, 0.85, 0.62, '#ff7043', 0.45);
  tiny.position.set(-2.15, -1.8, 0.15);
  // eixos
  [big, small, tiny].forEach((g) => {
    const axle = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 8), mat('#eef2f5'));
    axle.rotation.x = Math.PI / 2; axle.position.copy(g.position);
  });
  // brilho/estrelinhas low-poly
  [[2.3, 1.9, 0.35], [-2.6, 2.1, 0.25], [1.0, 2.9, 0.18]].forEach(([x, y, s]) => {
    const st = mesh(new THREE.OctahedronGeometry(s, 0), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }));
    st.position.set(x, y, 0.5);
  });

  world.sun.position.set(6, 10, 14); world.sun.intensity = 2.0;
  world.sun.shadow.camera.left = -8; world.sun.shadow.camera.right = 8;
  return {
    duration: 1,
    update() {
      big.rotation.set(-0.12, 0.22, 0.1);
      small.rotation.set(-0.12, 0.22, -0.12);
      tiny.rotation.set(-0.12, 0.22, 0.3);
      camera.position.set(0, 0, 15.5);
      camera.lookAt(0, 0, 0);
      camera.fov = 50; camera.updateProjectionMatrix();
    },
  };
}
