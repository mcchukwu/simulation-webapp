import { AdditiveBlending, Color, LineBasicMaterial, NormalBlending, type Scene } from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { TRAIL_CAPACITY, appendLink, createTrail, showTail } from '../../../engine/trail';
import { step, type LorenzParams, type Vec3 } from './model';

const COLOURS = ['accent', 'glow', 'glow-warm'] as const;

export interface LorenzTrails {
  setTheme(theme: ColorScheme): void;
  push(points: readonly Vec3[], substeps: number, sub: number, params: LorenzParams): void;
  refresh(visible: number): void;
  clearUpdateRanges(): void;
  reset(): void;
  dispose(): void;
}

/** The six glowing trails and their ring buffers. */
export function createTrails(scene: Scene, points: readonly Vec3[]): LorenzTrails {
  const materials = COLOURS.map(
    (name) =>
      new LineBasicMaterial({
        color: new Color(readToken(name)),
        transparent: true,
        opacity: 0.9,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
  );
  const trails = points.map((_point, index) => {
    const trail = createTrail(materials[index % materials.length]!);
    scene.add(trail.line);
    return trail;
  });

  return {
    setTheme(theme) {
      const dark = theme === 'dark';
      materials.forEach((material, index) => {
        material.color.set(readToken(COLOURS[index % COLOURS.length]!));
        material.blending = dark ? AdditiveBlending : NormalBlending;
        material.opacity = dark ? 0.9 : 0.95;
        material.needsUpdate = true;
      });
    },
    push(current, substeps, sub, params) {
      for (let index = 0; index < current.length; index += 1) {
        const point = current[index]!;
        const trail = trails[index]!;
        for (let substep = 0; substep < substeps; substep += 1) {
          const fromX = point.x;
          const fromY = point.y;
          const fromZ = point.z;
          step(point, sub, params);
          appendLink(trail, fromX, fromY, fromZ, point);
        }
      }
    },
    refresh(visible) {
      const count = Math.min(TRAIL_CAPACITY, Math.round(visible));
      for (const trail of trails) {
        showTail(trail, count);
      }
    },
    clearUpdateRanges() {
      for (const trail of trails) {
        trail.attribute.clearUpdateRanges();
      }
    },
    reset() {
      for (const trail of trails) {
        trail.head = 0;
        trail.filled = 0;
        trail.geometry.setDrawRange(0, 0);
      }
    },
    dispose() {
      for (const trail of trails) {
        scene.remove(trail.line);
        trail.geometry.dispose();
      }
      for (const material of materials) material.dispose();
    },
  };
}
