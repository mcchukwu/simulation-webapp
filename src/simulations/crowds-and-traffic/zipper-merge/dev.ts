import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import type { RenderedBubble } from '../../../engine/bubbles/nodes';
import { projectedRoadBox, type PixelBox } from './framing';
import { averageDelay, averageSpeed, flowPerMinute } from './metrics';
import { laneEndZ, mergePointZ, minGap, type MergeParams, type MergeState } from './model';
import { carSceneX, CLOSING_LANE_X, handleZ } from './path';

export interface ZipperDevSnapshot {
  flow: number;
  delay: number;
  averageSpeed: number;
  conflicts: number;
  merged: number;
  passed: number;
  cars: number;
  waves: number;
  flowSetting: number;
  mergeAt: number;
  mergePointZ: number;
  laneEndZ: number;
  takeTurns: boolean;
  minGap: number;
  time: number;
  horns: number;
  box: PixelBox;
  handle: { x: number; y: number };
  points: { id: number; lane: number; x: number; y: number; z: number }[];
  bubbles: {
    id: number;
    carId: number;
    text: string;
    tone: string;
    x: number;
    y: number;
    width: number;
    height: number;
    opacity: number;
  }[];
}

interface ZipperDevWindow extends Window {
  __zipperMerge?: { snapshot(): ZipperDevSnapshot };
}

export interface DevInputs {
  camera: PerspectiveCamera;
  getState(): MergeState;
  getParams(): MergeParams;
  getSize(): { width: number; height: number };
  getHorns(): number;
  getBubbles(): RenderedBubble[];
}

/** Dev-only test surface; index.ts only calls this behind import.meta.env.DEV. */
export function attachDevSnapshot(inputs: DevInputs): () => void {
  const devWindow = window as ZipperDevWindow;
  const point = new Vector3();
  const projected = new Vector3();
  const handle = {
    snapshot(): ZipperDevSnapshot {
      const state = inputs.getState();
      const params = inputs.getParams();
      const { width, height } = inputs.getSize();
      const camera = inputs.camera;
      camera.updateMatrixWorld();
      const points: ZipperDevSnapshot['points'] = [];
      for (let index = 0; index < state.count; index += 1) {
        const x = carSceneX(state.lanes[index]!, state.laneMix[index]!);
        const z = state.z[index]!;
        point.set(x, 0.5, z).project(camera);
        points.push({
          id: state.ids[index]!,
          lane: state.lanes[index]!,
          x: ((point.x + 1) / 2) * width,
          y: ((1 - point.y) / 2) * height,
          z,
        });
      }
      const mergeZ = mergePointZ(params);
      projected.set(CLOSING_LANE_X, 0.1, handleZ(mergeZ)).project(camera);
      return {
        flow: flowPerMinute(state),
        delay: averageDelay(state),
        averageSpeed: averageSpeed(state),
        conflicts: state.conflicts,
        merged: state.merged,
        passed: state.passed,
        cars: state.count,
        waves: state.waves,
        flowSetting: params.flow,
        mergeAt: params.mergeAt,
        mergePointZ: mergeZ,
        laneEndZ: laneEndZ(params),
        takeTurns: params.takeTurns,
        minGap: minGap(state),
        time: state.elapsed,
        horns: inputs.getHorns(),
        box: projectedRoadBox(camera, width, height),
        handle: {
          x: ((projected.x + 1) / 2) * width,
          y: ((1 - projected.y) / 2) * height,
        },
        points,
        bubbles: inputs.getBubbles().map((bubble) => ({
          id: bubble.id,
          carId: bubble.subject,
          text: bubble.text,
          tone: bubble.tone,
          x: bubble.x,
          y: bubble.y,
          width: bubble.width,
          height: bubble.height,
          opacity: bubble.opacity,
        })),
      };
    },
  };
  devWindow.__zipperMerge = handle;
  return () => {
    if (devWindow.__zipperMerge === handle) delete devWindow.__zipperMerge;
  };
}
