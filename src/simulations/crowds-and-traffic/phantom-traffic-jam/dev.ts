import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { RenderedBubble } from './bubbles';
import { projectedLoopBox } from './framing';
import { averageSpeed, countSlowCars, minimumGap, type TrafficState } from './model';
import { loopPose } from './path';

export interface TrafficDevSnapshot {
  averageSpeed: number;
  slowCars: number;
  cars: number;
  minGap: number;
  horns: number;
  bubbles: RenderedBubble[];
  box: ReturnType<typeof projectedLoopBox>;
  points: { x: number; y: number }[];
}

interface TrafficDevWindow extends Window {
  __trafficJam?: { snapshot(): TrafficDevSnapshot };
}

/** Dev-only test surface; index.ts only calls this behind import.meta.env.DEV. */
export function attachDevSnapshot(
  camera: PerspectiveCamera,
  getState: () => TrafficState,
  getSize: () => { width: number; height: number },
  getHorns: () => number,
  getBubbles: () => RenderedBubble[],
): () => void {
  const devWindow = window as TrafficDevWindow;
  const handle = {
    snapshot(): TrafficDevSnapshot {
      const state = getState();
      const { width, height } = getSize();
      camera.updateMatrixWorld();
      const pose = { x: 0, z: 0, yaw: 0 };
      const point = new Vector3();
      const points: { x: number; y: number }[] = [];
      for (let index = 0; index < state.count; index += 1) {
        loopPose(state.positions[index]!, pose);
        point.set(pose.x, 0, pose.z).project(camera);
        points.push({
          x: ((point.x + 1) / 2) * width,
          y: ((1 - point.y) / 2) * height,
        });
      }
      return {
        averageSpeed: averageSpeed(state) * 3.6,
        slowCars: countSlowCars(state),
        cars: state.count,
        minGap: minimumGap(state),
        horns: getHorns(),
        bubbles: getBubbles(),
        box: projectedLoopBox(camera, width, height),
        points,
      };
    },
  };
  devWindow.__trafficJam = handle;
  return () => {
    if (devWindow.__trafficJam === handle) delete devWindow.__trafficJam;
  };
}
