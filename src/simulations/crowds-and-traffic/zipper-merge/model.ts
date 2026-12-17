import { findLeader, findLeaderIn, idmAccel, sortDescending } from './helpers';
import { mergePhase } from './merge';
import {
  BASE_HEADWAY,
  CAR_LENGTH,
  CROSS_RING_SIZE,
  CROSS_Z,
  MAX_CARS,
  MAX_SPEED,
  MERGE_ZONE,
  MIN_GAP,
  ROAD_END,
  ROAD_START,
  WALL_BRAKE_ZONE,
  YIELD_SPEED_FACTOR,
  laneEndZ,
  mergePointZ,
  type MergeParams,
  type MergeState,
} from './state';

export * from './state';
export { minGap } from './helpers';
export { waveCar } from './wave';

function spawnCar(state: MergeState, rng: () => number): boolean {
  if (state.count >= MAX_CARS) return false;
  const lane = state.nextLane;
  for (let index = 0; index < state.count; index += 1) {
    if (state.lanes[index] === lane && state.z[index]! < ROAD_START + CAR_LENGTH * 2 + MIN_GAP) {
      return false;
    }
  }
  const index = state.count;
  const desired = MAX_SPEED * (0.84 + rng() * 0.16);
  state.ids[index] = state.nextId;
  state.nextId += 1;
  state.lanes[index] = lane;
  state.z[index] = ROAD_START;
  state.speeds[index] = desired;
  state.desired[index] = desired;
  state.patience[index] = 0.85 + rng() * 0.3;
  state.laneMix[index] = lane === 1 ? 1 : 0;
  state.yieldTimer[index] = 0;
  state.brakeLight[index] = 0;
  state.signaling[index] = 0;
  state.spawnTime[index] = state.elapsed;
  state.waitTime[index] = 0;
  state.waitingNotified[index] = 0;
  state.count += 1;
  state.nextLane = 1 - lane;
  return true;
}

function applyLongitudinal(state: MergeState, params: MergeParams, dt: number): void {
  const endZ = laneEndZ(params);
  const mergeStart = mergePointZ(params) - MERGE_ZONE;
  for (let index = 0; index < state.count; index += 1) {
    const leader = findLeader(state, index);
    let gap = leader >= 0 ? state.z[leader]! - state.z[index]! - CAR_LENGTH : Infinity;
    let leadSpeed = leader >= 0 ? state.speeds[leader]! : state.desired[index]!;
    const yielding = state.lanes[index] === 0 && state.yieldTimer[index]! > 0;
    const headway = BASE_HEADWAY * state.patience[index]!;
    let desired = yielding ? state.desired[index]! * YIELD_SPEED_FACTOR : state.desired[index]!;
    if (state.lanes[index] === 1) {
      const wallGap = endZ - state.z[index]!;
      if (wallGap < WALL_BRAKE_ZONE && wallGap < gap) {
        gap = wallGap;
        leadSpeed = 0;
      }
      if (state.z[index]! >= mergeStart - 8) {
        const ahead = findLeaderIn(state, index, 0);
        if (ahead >= 0) {
          const gapAhead = state.z[ahead]! - state.z[index]! - CAR_LENGTH;
          if (gapAhead < MIN_GAP + state.speeds[index]! * 0.35) {
            desired = Math.min(desired, Math.max(0, state.speeds[ahead]! * 0.65));
          }
        }
      }
    }
    const accel = idmAccel(state.speeds[index]!, desired, gap, leadSpeed, headway);
    state.brakeLight[index] = accel < -1.3 ? 1 : 0;
    const speed = Math.max(0, Math.min(MAX_SPEED, state.speeds[index]! + accel * dt));
    state.nextSpeed[index] = speed;
    state.nextZ[index] = state.z[index]! + speed * dt;
  }
}

function guardCollisions(state: MergeState, params: MergeParams, dt: number): void {
  const endZ = laneEndZ(params);
  const ordered = sortDescending(state, false);
  for (let order = 0; order < ordered; order += 1) {
    const index = state.scratch[order]!;
    let limit = Infinity;
    const leader = findLeader(state, index);
    if (leader >= 0) limit = state.nextZ[leader]! - CAR_LENGTH - MIN_GAP * 0.5;
    if (state.lanes[index] === 1) limit = Math.min(limit, endZ);
    if (state.nextZ[index]! > limit) {
      state.nextZ[index] = Math.max(state.z[index]!, limit);
      state.nextSpeed[index] = Math.max(0, (state.nextZ[index]! - state.z[index]!) / dt);
    }
  }
}

function advanceAndCompact(state: MergeState, dt: number): void {
  let write = 0;
  for (let index = 0; index < state.count; index += 1) {
    const oldZ = state.z[index]!;
    const nextZ = state.nextZ[index]!;
    if (oldZ < CROSS_Z && nextZ >= CROSS_Z) {
      const fraction = nextZ > oldZ ? (CROSS_Z - oldZ) / (nextZ - oldZ) : 1;
      const crossedAt = state.elapsed - dt + dt * fraction;
      const freeTime = (CROSS_Z - ROAD_START) / state.desired[index]!;
      const delay = Math.max(0, crossedAt - state.spawnTime[index]! - freeTime);
      state.crossTimes[state.crossHead] = crossedAt;
      state.crossDelays[state.crossHead] = delay;
      state.crossHead = (state.crossHead + 1) % CROSS_RING_SIZE;
      state.crossCount = Math.min(CROSS_RING_SIZE, state.crossCount + 1);
      state.passed += 1;
    }
    if (nextZ > ROAD_END) continue;
    if (write !== index) {
      state.ids[write] = state.ids[index]!;
      state.lanes[write] = state.lanes[index]!;
      state.desired[write] = state.desired[index]!;
      state.patience[write] = state.patience[index]!;
      state.laneMix[write] = state.laneMix[index]!;
      state.yieldTimer[write] = state.yieldTimer[index]!;
      state.brakeLight[write] = state.brakeLight[index]!;
      state.signaling[write] = state.signaling[index]!;
      state.spawnTime[write] = state.spawnTime[index]!;
      state.waitTime[write] = state.waitTime[index]!;
      state.waitingNotified[write] = state.waitingNotified[index]!;
    }
    state.z[write] = nextZ;
    state.speeds[write] = state.nextSpeed[index]!;
    write += 1;
  }
  state.count = write;
}

export function stepMerge(
  state: MergeState,
  dt: number,
  params: MergeParams,
  rng: () => number,
): void {
  if (!Number.isFinite(dt) || dt <= 0) return;
  state.eventCount = 0;
  state.elapsed += dt;

  for (let index = 0; index < state.count; index += 1) {
    if (state.yieldTimer[index]! > 0) {
      state.yieldTimer[index] = Math.max(0, state.yieldTimer[index]! - dt);
    }
    if (state.lanes[index] === 0 && state.laneMix[index]! > 0) {
      state.laneMix[index] = Math.max(0, state.laneMix[index]! - dt / 0.8);
    }
    state.brakeLight[index] = 0;
  }

  state.spawnTimer -= dt;
  const interval = 60 / Math.max(6, params.flow);
  if (state.spawnTimer <= 0) {
    if (spawnCar(state, rng)) {
      state.spawnTimer = interval * (0.82 + rng() * 0.36);
    } else {
      state.spawnTimer = 0;
    }
  }

  mergePhase(state, params, dt);
  applyLongitudinal(state, params, dt);
  guardCollisions(state, params, dt);
  advanceAndCompact(state, dt);
}

export function warmUp(
  state: MergeState,
  params: MergeParams,
  rng: () => number,
  seconds: number,
  dt = 1 / 60,
): void {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  const steps = Math.round(seconds / dt);
  for (let step = 0; step < steps; step += 1) stepMerge(state, dt, params, rng);
}
