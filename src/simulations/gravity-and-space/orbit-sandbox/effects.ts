import { Color, Mesh, MeshBasicMaterial, RingGeometry, type Scene } from 'three';
import { readToken } from '../../../design/readToken';

export type PulseTone = 'accent' | 'warning';

const POOL = 3;
const LIFE = 0.65;
const START_RADIUS = 0.08;
const END_RADIUS = 0.7;

interface PulseRing {
  mesh: Mesh;
  material: MeshBasicMaterial;
  age: number;
  active: boolean;
  tone: PulseTone;
}

export interface OrbitEffects {
  trigger(x: number, z: number, tone: PulseTone): void;
  update(dt: number): void;
  reset(): void;
  setTheme(): void;
  activeCount(): number;
  dispose(): void;
}

/** Short expanding rings that mark a launch and an impact. */
export function createOrbitEffects(scene: Scene): OrbitEffects {
  const geometry = new RingGeometry(0.82, 1, 32);
  geometry.rotateX(-Math.PI / 2);
  const rings: PulseRing[] = [];
  for (let index = 0; index < POOL; index += 1) {
    const material = new MeshBasicMaterial({
      color: new Color(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    rings.push({ mesh, material, age: 0, active: false, tone: 'accent' });
  }

  function paint(ring: PulseRing): void {
    ring.material.color.set(readToken(ring.tone));
  }

  return {
    trigger(x, z, tone) {
      const ring = rings.find((candidate) => !candidate.active) ?? rings[0]!;
      ring.active = true;
      ring.age = 0;
      ring.tone = tone;
      paint(ring);
      ring.mesh.position.set(x, 0.03, z);
      ring.mesh.scale.setScalar(START_RADIUS);
      ring.mesh.visible = true;
      ring.material.opacity = 0.9;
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
        ring.material.opacity = 0.9 * (1 - progress) * (1 - progress);
      }
    },
    reset() {
      for (const ring of rings) {
        ring.active = false;
        ring.mesh.visible = false;
      }
    },
    setTheme() {
      for (const ring of rings) paint(ring);
    },
    activeCount() {
      return rings.filter((ring) => ring.active).length;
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
