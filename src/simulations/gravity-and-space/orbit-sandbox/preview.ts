import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Line,
  LineDashedMaterial,
  NormalBlending,
  type Scene,
} from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { PREDICT_MAX_STEPS } from './predict';

const MAX_POINTS = PREDICT_MAX_STEPS + 1;

export interface OrbitPreview {
  show(points: readonly number[]): void;
  hide(): void;
  setTheme(theme: ColorScheme): void;
  dispose(): void;
}

/** Dashed predicted trajectory shown while aiming or adjusting the launch controls. */
export function createOrbitPreview(scene: Scene): OrbitPreview {
  const positions = new Float32Array(MAX_POINTS * 3);
  const distances = new Float32Array(MAX_POINTS);
  const geometry = new BufferGeometry();
  const positionAttribute = new BufferAttribute(positions, 3);
  positionAttribute.setUsage(DynamicDrawUsage);
  const distanceAttribute = new BufferAttribute(distances, 1);
  distanceAttribute.setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('lineDistance', distanceAttribute);
  geometry.setDrawRange(0, 0);

  const material = new LineDashedMaterial({
    color: new Color(readToken('glow')),
    dashSize: 0.07,
    gapSize: 0.055,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const line = new Line(geometry, material);
  line.frustumCulled = false;
  line.visible = false;
  scene.add(line);

  return {
    show(points) {
      const count = Math.min(MAX_POINTS, Math.floor(points.length / 2));
      if (count < 2) {
        line.visible = false;
        geometry.setDrawRange(0, 0);
        return;
      }
      let distance = 0;
      for (let index = 0; index < count; index += 1) {
        const x = points[index * 2]!;
        const z = points[index * 2 + 1]!;
        positions[index * 3] = x;
        positions[index * 3 + 1] = 0.02;
        positions[index * 3 + 2] = z;
        if (index > 0) {
          distance += Math.hypot(x - points[index * 2 - 2]!, z - points[index * 2 - 1]!);
        }
        distances[index] = distance;
      }
      positionAttribute.needsUpdate = true;
      distanceAttribute.needsUpdate = true;
      geometry.setDrawRange(0, count);
      line.visible = true;
    },
    hide() {
      line.visible = false;
      geometry.setDrawRange(0, 0);
    },
    setTheme(theme) {
      material.color.set(readToken('glow'));
      material.blending = theme === 'dark' ? AdditiveBlending : NormalBlending;
      material.needsUpdate = true;
    },
    dispose() {
      scene.remove(line);
      geometry.dispose();
      material.dispose();
    },
  };
}
