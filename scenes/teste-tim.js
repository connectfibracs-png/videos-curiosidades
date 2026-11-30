import { makeTim } from '/engine/lib.js';
export const fx = 'env';
export const narration = [];
export async function build(THREE, world) {
  const { scene, mat } = world;
  const floor = world.mesh(new THREE.CircleGeometry(30, 40), mat('#dfe8ef')); floor.rotation.x = -Math.PI / 2;
  const poses = ['idle', 'wave', 'scared', 'point', 'cheer'];
  const tims = poses.map((p, i) => { const t = makeTim(THREE, world, 1); t.g.position.set(-3.2 + i * 1.6, 0, 0); world.blob(1.1, 1.1, scene, -3.2 + i * 1.6); return t; });
  world.rbox(1.2, 0.8, 0.8, 0.15, world.smooth('#ffd21f'), scene, 3.5, 0.4, -1.5);
  world.rbox(1.0, 1.0, 1.0, 0.12, world.smooth('#cfd8dc', { metalness: 0.8, roughness: 0.3 }), scene, -3.6, 0.5, -1.6);
  return { duration: 2, update(t) { tims.forEach((tm, i) => tm.pose(t, poses[i])); world.camera.position.set(0, 2.2, 7.5); world.camera.lookAt(0, 1.0, 0); world.camera.fov = 50; world.camera.updateProjectionMatrix(); } };
}
