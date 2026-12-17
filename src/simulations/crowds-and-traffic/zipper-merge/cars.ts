import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
} from 'three';
import type { Scene } from 'three';
import { readToken } from '../../../design/readToken';
import { MAX_CARS, type MergeState } from './model';
import { carSceneX, VISUAL_CAR_LENGTH, VISUAL_CAR_WIDTH } from './path';

export interface CarScene {
  refresh(state: MergeState): void;
  setTheme(): void;
  dispose(): void;
}

const CABIN_HEIGHT = 0.34;

export function createCarScene(scene: Scene): CarScene {
  const geometries: { dispose(): void }[] = [];
  function track<T extends { dispose(): void }>(item: T): T {
    geometries.push(item);
    return item;
  }

  const bodyGeometry = track(new BoxGeometry(VISUAL_CAR_WIDTH, 0.46, VISUAL_CAR_LENGTH));
  bodyGeometry.translate(0, 0.42, 0);
  const cabinGeometry = track(
    new BoxGeometry(VISUAL_CAR_WIDTH * 0.78, CABIN_HEIGHT, VISUAL_CAR_LENGTH * 0.44),
  );
  cabinGeometry.translate(0, 0.82, -0.2);
  const brakeGeometry = track(new BoxGeometry(VISUAL_CAR_WIDTH * 0.76, 0.12, 0.08));
  const signalGeometry = track(new BoxGeometry(0.14, 0.14, 0.3));

  const bodyMaterial = new MeshBasicMaterial();
  const cabinMaterial = new MeshBasicMaterial();
  const brakeMaterial = new MeshBasicMaterial();
  const signalMaterial = new MeshBasicMaterial();
  const materials = [bodyMaterial, cabinMaterial, brakeMaterial, signalMaterial];

  const bodies = new InstancedMesh(bodyGeometry, bodyMaterial, MAX_CARS);
  const cabins = new InstancedMesh(cabinGeometry, cabinMaterial, MAX_CARS);
  const brakes = new InstancedMesh(brakeGeometry, brakeMaterial, MAX_CARS);
  const signals = new InstancedMesh(signalGeometry, signalMaterial, MAX_CARS);
  for (const mesh of [bodies, cabins, brakes, signals]) {
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  const accent = new Color();
  const warm = new Color();
  const danger = new Color();
  const warning = new Color();
  const bodyColor = new Color();

  function readColors(): void {
    accent.set(readToken('accent'));
    warm.set(readToken('glow-warm'));
    danger.set(readToken('danger'));
    warning.set(readToken('warning'));
    cabinMaterial.color.set(readToken('bg'));
    brakeMaterial.color.copy(danger);
    signalMaterial.color.copy(warning);
  }

  const matrix = new Matrix4();
  const zero = new Matrix4().makeScale(0, 0, 0);

  function refresh(state: MergeState): void {
    const count = Math.min(state.count, MAX_CARS);
    bodies.count = count;
    cabins.count = count;
    brakes.count = count;
    signals.count = count;
    const blinkOn = Math.floor(state.elapsed * 3) % 2 === 0;

    for (let index = 0; index < count; index += 1) {
      const lane = state.lanes[index]!;
      const mix = state.laneMix[index]!;
      const x = carSceneX(lane, mix);
      const z = state.z[index]!;
      matrix.makeTranslation(x, 0, z);
      bodies.setMatrixAt(index, matrix);
      cabins.setMatrixAt(index, matrix);

      if (lane === 1) bodyColor.copy(warm);
      else if (mix > 0) bodyColor.copy(warm).lerp(accent, 1 - mix);
      else bodyColor.copy(accent);
      bodies.setColorAt(index, bodyColor);

      if (state.brakeLight[index] === 1) {
        matrix.makeTranslation(x, 0.52, z - VISUAL_CAR_LENGTH / 2 - 0.05);
        brakes.setMatrixAt(index, matrix);
      } else {
        brakes.setMatrixAt(index, zero);
      }

      const signaling = state.signaling[index] === 1 && blinkOn;
      if (signaling) {
        matrix.makeTranslation(x + VISUAL_CAR_WIDTH / 2 + 0.04, 0.55, z + 1.5);
        signals.setMatrixAt(index, matrix);
      } else {
        signals.setMatrixAt(index, zero);
      }
    }
    bodies.instanceMatrix.needsUpdate = true;
    cabins.instanceMatrix.needsUpdate = true;
    brakes.instanceMatrix.needsUpdate = true;
    signals.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  }

  readColors();

  return {
    refresh,
    setTheme() {
      readColors();
    },
    dispose() {
      scene.remove(bodies, cabins, brakes, signals);
      for (const item of materials) item.dispose();
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
