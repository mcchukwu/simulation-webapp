import { AdditiveBlending, Color, LineBasicMaterial, NormalBlending, type Scene } from 'three';
import { readToken } from '../../../design/readToken';
import { playWorldSfx } from '../../../engine/audio/context';
import type { ColorScheme } from '../../../engine/contract';
import { appendLink, createTrail, showTail } from '../../../engine/trail';
import type { OrbitBodies } from './bodies';
import type { OrbitEffects } from './effects';
import {
  EARTH_RADIUS,
  EARTH_RADIUS_KM,
  GEOMETRIC_PER_SECOND,
  LAUNCH_RADIUS,
  SPEED_UNIT_KM_S,
  launchState,
  orbitStatus,
  periodMinutes,
  radius,
  speed,
  stepOrbit,
  type OrbitState,
  type OrbitStatus,
} from './model';

const TRAIL_CAPACITY = 1600;
const TRAIL_POINTS = 1000;

export interface FlightSnapshot {
  state: OrbitState;
  status: OrbitStatus;
  impacted: boolean;
  launches: number;
  trail: number;
}

export interface OrbitFlight {
  launch(speedKm: number, directionDeg: number): void;
  step(dtReal: number): void;
  warmUp(steps: number, dtReal: number): void;
  setTheme(theme: ColorScheme): void;
  setDetail(detail: number): void;
  snapshot(): FlightSnapshot;
  read(): { altitude: number; speed: number; period: number; status: OrbitStatus };
  energy(): number;
  dispose(): void;
}

export function createFlight(
  scene: Scene,
  bodies: OrbitBodies,
  effects: OrbitEffects,
): OrbitFlight {
  const material = new LineBasicMaterial({
    color: new Color(readToken('accent')),
    transparent: true,
    opacity: 0.9,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const trail = createTrail(material, TRAIL_CAPACITY);
  scene.add(trail.line);

  let state: OrbitState = launchState(1, 0);
  let status: OrbitStatus = 'orbit';
  let impacted = false;
  let launches = 0;
  let detail = 1;
  const linkTarget = { x: 0, y: 0, z: 0 };

  function showTrail(): void {
    showTail(trail, Math.round(TRAIL_POINTS * detail));
  }

  function append(fromX: number, fromZ: number, toX: number, toZ: number): void {
    linkTarget.x = toX;
    linkTarget.y = 0;
    linkTarget.z = toZ;
    appendLink(trail, fromX, 0, fromZ, linkTarget);
  }

  function step(dtReal: number): void {
    if (impacted) return;
    const fromX = state.x;
    const fromZ = state.z;
    stepOrbit(state, dtReal * GEOMETRIC_PER_SECOND);
    const r = radius(state);
    if (r <= EARTH_RADIUS) {
      const scale = EARTH_RADIUS / Math.max(r, 1e-6);
      state.x *= scale;
      state.z *= scale;
      append(fromX, fromZ, state.x, state.z);
      showTrail();
      impacted = true;
      status = 'impact';
      bodies.placeSatellite(0, 0, false);
      effects.trigger(state.x, state.z, 'warning');
      playWorldSfx('impact');
      return;
    }
    append(fromX, fromZ, state.x, state.z);
    showTrail();
    bodies.placeSatellite(state.x, state.z, true);
    status = orbitStatus(state, false);
  }

  return {
    launch(speedKm, directionDeg) {
      state = launchState(speedKm / SPEED_UNIT_KM_S, directionDeg);
      impacted = false;
      status = orbitStatus(state, false);
      trail.head = 0;
      trail.filled = 0;
      trail.geometry.setDrawRange(0, 0);
      bodies.placeSatellite(state.x, state.z, true);
      effects.trigger(LAUNCH_RADIUS, 0, 'accent');
      launches += 1;
    },
    step,
    warmUp(steps, dtReal) {
      for (let index = 0; index < steps; index += 1) step(dtReal);
      trail.attribute.clearUpdateRanges();
    },
    setTheme(theme) {
      material.color.set(readToken('accent'));
      material.blending = theme === 'dark' ? AdditiveBlending : NormalBlending;
      material.opacity = theme === 'dark' ? 0.9 : 0.95;
      material.needsUpdate = true;
    },
    setDetail(next) {
      detail = next;
      showTrail();
    },
    snapshot() {
      return { state, status, impacted, launches, trail: trail.filled };
    },
    read() {
      const r = radius(state);
      return {
        altitude: Math.max(0, (r - EARTH_RADIUS) * EARTH_RADIUS_KM),
        speed: speed(state) * SPEED_UNIT_KM_S,
        period: status === 'orbit' ? periodMinutes(state) : 0,
        status,
      };
    },
    energy() {
      return Math.min(1, Math.max(0, (speed(state) * SPEED_UNIT_KM_S) / 12));
    },
    dispose() {
      scene.remove(trail.line);
      trail.geometry.dispose();
      material.dispose();
    },
  };
}
