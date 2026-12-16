import { Color, Mesh, MeshBasicMaterial, RingGeometry, type Scene } from 'three';
import { readToken } from '../../../design/readToken';
import { clamp } from '../../../lib/math';

const POOL = 4;
const LIFE = 0.75;
const START_RADIUS = 0.22;
const END_RADIUS = 1.35;

interface SplashRing {
  mesh: Mesh;
  material: MeshBasicMaterial;
  age: number;
  active: boolean;
}

export interface TankSplash {
  trigger(x: number, z: number): void;
  update(dt: number): void;
  reset(): void;
  setTheme(): void;
  dispose(): void;
}

/** Expanding rings that mark where a stone landed. */
export function createSplash(scene: Scene): TankSplash {
  const geometry = new RingGeometry(0.78, 1, 36);
  geometry.rotateX(-Math.PI / 2);

  const rings: SplashRing[] = [];
  for (let index = 0; index < POOL; index += 1) {
    const material = new MeshBasicMaterial({
      color: new Color(readToken('accent')),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    rings.push({ mesh, material, age: 0, active: false });
  }

  return {
    trigger(x: number, z: number) {
      const ring = rings.find((candidate) => !candidate.active) ?? rings[0]!;
      ring.active = true;
      ring.age = 0;
      ring.mesh.position.set(x, 0.14, z);
      ring.mesh.scale.setScalar(START_RADIUS);
      ring.mesh.visible = true;
      ring.material.opacity = 0.85;
    },
    update(dt: number) {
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
        ring.material.opacity = 0.85 * (1 - progress) * (1 - clamp(progress, 0, 1));
      }
    },
    reset() {
      for (const ring of rings) {
        ring.active = false;
        ring.mesh.visible = false;
      }
    },
    setTheme() {
      for (const ring of rings) {
        ring.material.color.set(readToken('accent'));
      }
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
