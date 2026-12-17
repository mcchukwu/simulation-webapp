import { Color, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { Scene } from 'three';
import { readToken } from '../../../design/readToken';

export type PulseTone = 'accent' | 'warning';

export interface MergeEffects {
  pulse(x: number, z: number, tone?: PulseTone): void;
  update(dt: number): void;
  setTheme(): void;
  dispose(): void;
}

const POOL_SIZE = 6;
const LIFE = 0.65;

interface Pulse {
  mesh: Mesh;
  material: MeshBasicMaterial;
  tone: PulseTone;
  age: number;
  active: boolean;
}

export function createMergeEffects(scene: Scene): MergeEffects {
  const group = new Group();
  scene.add(group);
  const geometry = new RingGeometry(0.55, 0.78, 28);
  geometry.rotateX(-Math.PI / 2);
  const colors = { accent: new Color(), warning: new Color() };

  function readColors(): void {
    colors.accent.set(readToken('accent'));
    colors.warning.set(readToken('warning'));
  }
  readColors();

  const pulses: Pulse[] = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    const material = new MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: DoubleSide,
    });
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    group.add(mesh);
    pulses.push({ mesh, material, tone: 'accent', age: 0, active: false });
  }

  return {
    pulse(x, z, tone = 'accent') {
      let target = pulses.find((item) => !item.active);
      if (!target) {
        target = pulses.reduce(
          (oldest, item) => (item.age > oldest.age ? item : oldest),
          pulses[0]!,
        );
      }
      target.active = true;
      target.age = 0;
      target.tone = tone;
      target.mesh.position.set(x, 0.07, z);
      target.mesh.scale.setScalar(1);
      target.mesh.visible = true;
      target.material.color.copy(colors[tone]);
      target.material.opacity = 0.85;
    },
    update(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      for (const item of pulses) {
        if (!item.active) continue;
        item.age += dt;
        if (item.age >= LIFE) {
          item.active = false;
          item.mesh.visible = false;
          continue;
        }
        const progress = item.age / LIFE;
        item.mesh.scale.setScalar(1 + progress * 4.5);
        item.material.opacity = (1 - progress) * 0.8;
      }
    },
    setTheme() {
      readColors();
      for (const item of pulses) {
        if (item.active) item.material.color.copy(colors[item.tone]);
      }
    },
    dispose() {
      scene.remove(group);
      geometry.dispose();
      for (const item of pulses) item.material.dispose();
    },
  };
}
