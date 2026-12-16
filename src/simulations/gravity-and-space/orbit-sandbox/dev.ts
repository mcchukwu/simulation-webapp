import { Vector3, type PerspectiveCamera } from 'three';
import { projectedOrbitBox, type PixelBox } from './framing';
import {
  EARTH_RADIUS,
  EARTH_RADIUS_KM,
  LAUNCH_RADIUS,
  SPEED_UNIT_KM_S,
  orbitStatus,
  periodMinutes,
  radius,
  speed,
  type OrbitState,
  type OrbitStatus,
} from './model';
import { projectPoint, type ScreenPoint } from './view';

export interface OrbitDevSnapshot {
  status: OrbitStatus;
  altitude: number;
  speed: number;
  period: number;
  launches: number;
  preview: boolean;
  previewPoints: number;
  pulses: number;
  trail: number;
  box: PixelBox;
  launchScreen: ScreenPoint;
  camera: { x: number; y: number; z: number };
}

export interface OrbitDevGetters {
  getState(): OrbitState;
  isImpacted(): boolean;
  getSize(): { width: number; height: number };
  getLaunches(): number;
  getPreviewPoints(): number;
  getPulses(): number;
  getTrail(): number;
}

interface OrbitDevWindow extends Window {
  __orbitSandbox?: { snapshot(): OrbitDevSnapshot };
}

/** Dev-only test surface; index.ts only calls this behind import.meta.env.DEV. */
export function attachDevSnapshot(camera: PerspectiveCamera, getters: OrbitDevGetters): () => void {
  const devWindow = window as OrbitDevWindow;
  const launchPoint = new Vector3(LAUNCH_RADIUS, 0, 0);
  const screen: ScreenPoint = { x: 0, y: 0 };
  const handle = {
    snapshot(): OrbitDevSnapshot {
      const state = getters.getState();
      const impacted = getters.isImpacted();
      const { width, height } = getters.getSize();
      const status = orbitStatus(state, impacted);
      projectPoint(launchPoint, camera, width, height, screen);
      return {
        status,
        altitude: Math.max(0, (radius(state) - EARTH_RADIUS) * EARTH_RADIUS_KM),
        speed: speed(state) * SPEED_UNIT_KM_S,
        period: status === 'orbit' ? periodMinutes(state) : 0,
        launches: getters.getLaunches(),
        preview: getters.getPreviewPoints() > 0,
        previewPoints: getters.getPreviewPoints(),
        pulses: getters.getPulses(),
        trail: getters.getTrail(),
        box: projectedOrbitBox(camera, width, height),
        launchScreen: { x: screen.x, y: screen.y },
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      };
    },
  };
  devWindow.__orbitSandbox = handle;
  return () => {
    if (devWindow.__orbitSandbox === handle) delete devWindow.__orbitSandbox;
  };
}
