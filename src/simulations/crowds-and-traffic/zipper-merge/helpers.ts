import {
  ACCEL_MAX,
  CAR_LENGTH,
  DECEL_COMFORT,
  MAX_BRAKE,
  MIN_GAP,
  ROAD_END,
  ROAD_START,
  type MergeState,
} from './state';

export function findLeaderIn(state: MergeState, index: number, lane: number): number {
  const z = state.z[index]!;
  let leader = -1;
  for (let other = 0; other < state.count; other += 1) {
    if (other === index || state.lanes[other] !== lane) continue;
    if (state.z[other]! > z && (leader < 0 || state.z[other]! < state.z[leader]!)) leader = other;
  }
  return leader;
}

export function findLeader(state: MergeState, index: number): number {
  return findLeaderIn(state, index, state.lanes[index]!);
}

export function openNeighbours(state: MergeState, z: number): { leader: number; follower: number } {
  let leader = -1;
  let follower = -1;
  for (let index = 0; index < state.count; index += 1) {
    if (state.lanes[index] !== 0) continue;
    const otherZ = state.z[index]!;
    if (otherZ > z) {
      if (leader < 0 || otherZ < state.z[leader]!) leader = index;
    } else if (follower < 0 || otherZ > state.z[follower]!) {
      follower = index;
    }
  }
  return { leader, follower };
}

export function idmAccel(
  speed: number,
  desired: number,
  gap: number,
  leadSpeed: number,
  headway: number,
): number {
  const free = speed / Math.max(0.1, desired);
  const dv = speed - leadSpeed;
  const sStar =
    MIN_GAP +
    Math.max(0, speed * headway + (speed * dv) / (2 * Math.sqrt(ACCEL_MAX * DECEL_COMFORT)));
  const interaction = gap > 1e-3 ? (sStar / gap) ** 2 : 100;
  const raw = ACCEL_MAX * (1 - free ** 4 - interaction);
  return Math.max(-MAX_BRAKE, Math.min(ACCEL_MAX, raw));
}

/** Fills state.scratch with car indices and returns how many were written. */
export function sortDescending(state: MergeState, onlyClosing: boolean): number {
  let size = 0;
  for (let index = 0; index < state.count; index += 1) {
    if (onlyClosing && state.lanes[index] !== 1) continue;
    state.scratch[size] = index;
    size += 1;
  }
  for (let i = 1; i < size; i += 1) {
    const value = state.scratch[i]!;
    const key = state.z[value]!;
    let j = i - 1;
    while (j >= 0 && state.z[state.scratch[j]!]! < key) {
      state.scratch[j + 1] = state.scratch[j]!;
      j -= 1;
    }
    state.scratch[j + 1] = value;
  }
  return size;
}

export function minGap(state: MergeState): number {
  if (state.count < 2) return ROAD_END - ROAD_START;
  let smallest = Infinity;
  for (let index = 0; index < state.count; index += 1) {
    const leader = findLeader(state, index);
    if (leader < 0) continue;
    smallest = Math.min(smallest, state.z[leader]! - state.z[index]! - CAR_LENGTH);
  }
  return smallest === Infinity ? ROAD_END - ROAD_START : smallest;
}
