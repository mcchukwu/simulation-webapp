import type { PerspectiveCamera } from 'three';
import { projectedTankBox } from './framing';
import { TANK_SIZE } from './model';

export interface RippleDevSnapshot {
  drops: number;
  energy: number;
  grid: number;
  box: ReturnType<typeof projectedTankBox>;
}

interface RippleDevWindow extends Window {
  __rippleTank?: { snapshot(): RippleDevSnapshot };
}

/** Dev-only test surface; index.ts only calls this behind import.meta.env.DEV. */
export function attachDevSnapshot(
  camera: PerspectiveCamera,
  getSize: () => { width: number; height: number },
  getDrops: () => number,
  getEnergy: () => number,
  getGrid: () => number,
): () => void {
  const devWindow = window as RippleDevWindow;
  const handle = {
    snapshot(): RippleDevSnapshot {
      const { width, height } = getSize();
      return {
        drops: getDrops(),
        energy: getEnergy(),
        grid: getGrid(),
        box: projectedTankBox(camera, width, height, TANK_SIZE),
      };
    },
  };
  devWindow.__rippleTank = handle;
  return () => {
    if (devWindow.__rippleTank === handle) delete devWindow.__rippleTank;
  };
}
