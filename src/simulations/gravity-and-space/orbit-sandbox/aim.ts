import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { PointerInfo } from '../../../engine/contract';
import { clamp } from '../../../lib/math';
import { LAUNCH_RADIUS } from './model';
import { pointerToPlane, projectPoint, type ScreenPoint } from './view';

const CANNON_HIT_PX = 52;
const DRAG_START_PX = 10;
const SPEED_KM_PER_PX = 0.085;

export interface AimOptions {
  camera: PerspectiveCamera;
  orbit: OrbitControls;
  speed: { min: number; max: number };
  getParams(): { speed: number; direction: number };
  onAim(direction: Vector3, aiming: boolean): void;
  onPreview(speedKm: number, directionDeg: number): void;
  onHidePreview(): void;
  onLaunch(speedKm: number, directionDeg: number): void;
}

export interface AimController {
  handle(event: PointerInfo): void;
  reset(): void;
}

/** Turns pointer drags near the cannon into launch aims and leaves orbit drags alone. */
export function createAimController(options: AimOptions): AimController {
  const launchPoint = new Vector3(LAUNCH_RADIUS, 0, 0);
  const worldPoint = new Vector3();
  const aimDir = new Vector3();
  const screen: ScreenPoint = { x: 0, y: 0 };

  let aiming = false;
  let pointerActive = false;
  let pressX = 0;
  let pressY = 0;
  let aimSpeedKm = options.getParams().speed;
  let aimDirection = options.getParams().direction;

  function aimVisual(directionDeg: number, active: boolean): void {
    const angle = (directionDeg * Math.PI) / 180;
    options.onAim(aimDir.set(Math.sin(angle), 0, Math.cos(angle)), active);
  }

  function isNearCannon(event: PointerInfo): boolean {
    projectPoint(launchPoint, options.camera, event.width, event.height, screen);
    return Math.hypot(event.x - screen.x, event.y - screen.y) <= CANNON_HIT_PX;
  }

  function begin(event: PointerInfo): void {
    const params = options.getParams();
    aiming = true;
    pointerActive = true;
    pressX = event.x;
    pressY = event.y;
    aimSpeedKm = params.speed;
    aimDirection = params.direction;
    options.orbit.enabled = false;
    aimVisual(aimDirection, true);
    options.onPreview(aimSpeedKm, aimDirection);
  }

  function moveAim(event: PointerInfo): void {
    const distance = Math.hypot(event.x - pressX, event.y - pressY);
    if (distance < 2) return;
    if (!pointerToPlane(event, options.camera, worldPoint)) return;
    const dx = worldPoint.x - launchPoint.x;
    const dz = worldPoint.z - launchPoint.z;
    if (Math.hypot(dx, dz) < 1e-4) return;
    aimDirection = (Math.atan2(dx, dz) * 180) / Math.PI;
    aimSpeedKm = clamp(distance * SPEED_KM_PER_PX, options.speed.min, options.speed.max);
    aimVisual(aimDirection, true);
    options.onPreview(aimSpeedKm, aimDirection);
  }

  function finish(event: PointerInfo): void {
    const distance = Math.hypot(event.x - pressX, event.y - pressY);
    const fired = distance > DRAG_START_PX;
    const speedKm = aimSpeedKm;
    const direction = aimDirection;
    aiming = false;
    pointerActive = false;
    options.orbit.enabled = true;
    if (fired) {
      options.onLaunch(speedKm, direction);
    } else {
      aimVisual(options.getParams().direction, false);
      options.onHidePreview();
    }
  }

  function reset(): void {
    aiming = false;
    pointerActive = false;
    options.orbit.enabled = true;
    aimVisual(options.getParams().direction, false);
    options.onHidePreview();
  }

  return {
    handle(event) {
      if (event.type === 'down') {
        if (isNearCannon(event)) {
          begin(event);
        } else {
          pointerActive = true;
          options.orbit.enabled = true;
        }
        return;
      }
      if (event.type === 'move') {
        if (aiming) {
          moveAim(event);
        } else if (!pointerActive) {
          options.orbit.enabled = !isNearCannon(event);
        }
        return;
      }
      if (event.type === 'up') {
        if (aiming) finish(event);
        else {
          pointerActive = false;
          options.orbit.enabled = true;
        }
        return;
      }
      if (aiming || pointerActive) reset();
      else options.orbit.enabled = true;
    },
    reset,
  };
}
