import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  type Quaternion,
  type Scene,
} from 'three';
import { readToken } from '../../../design/readToken';

const POOL = 2;
const LIFE = 0.55;
const START_RADIUS = 0.8;
const END_RADIUS = 5.2;

interface PulseRing {
  mesh: Mesh;
  material: MeshBasicMaterial;
  age: number;
  active: boolean;
}

export interface StartleRing {
  trigger(x: number, y: number, z: number, quaternion: Quaternion): void;
  update(dt: number): void;
  reset(): void;
  setTheme(): void;
  total(): number;
  dispose(): void;
}

/** Camera-facing shock rings that mark a startle point. */
export function createStartleRing(scene: Scene): StartleRing {
  const geometry = new RingGeometry(0.82, 1, 32);
  const rings: PulseRing[] = [];
  let triggered = 0;
  for (let index = 0; index < POOL; index += 1) {
    const material = new MeshBasicMaterial({
      color: new Color(readToken('warning')),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: DoubleSide,
    });
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    rings.push({ mesh, material, age: 0, active: false });
  }

  return {
    trigger(x, y, z, quaternion) {
      const ring = rings.find((candidate) => !candidate.active) ?? rings[0]!;
      triggered += 1;
      ring.active = true;
      ring.age = 0;
      ring.mesh.position.set(x, y, z);
      ring.mesh.quaternion.copy(quaternion);
      ring.mesh.scale.setScalar(START_RADIUS);
      ring.mesh.visible = true;
      ring.material.opacity = 0.85;
    },
    update(dt) {
      for (const ring of rings) {
        if (!ring.active) continue;
        ring.age += dt;
        const progress = ring.age / LIFE;
        if (progress >= 1) {
          ring.active = false;
          ring.mesh.visible = false;
          continue;
        }
        ring.mesh.scale.setScalar(START_RADIUS + (END_RADIUS - START_RADIUS) * progress);
        ring.material.opacity = 0.85 * (1 - progress) * (1 - progress);
      }
    },
    reset() {
      triggered = 0;
      for (const ring of rings) {
        ring.active = false;
        ring.mesh.visible = false;
      }
    },
    setTheme() {
      for (const ring of rings) ring.material.color.set(readToken('warning'));
    },
    total() {
      return triggered;
    },
    dispose() {
      for (const ring of rings) {
        scene.remove(ring.mesh);
        ring.material.dispose();
      }
      geometry.dispose();
    },
  };
}
