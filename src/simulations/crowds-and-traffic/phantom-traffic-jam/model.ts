export const LOOP_LENGTH = 400;
export const CAR_LENGTH = 4.5;
export const MAX_SPEED = 15;
export const MIN_GAP = 0.5;
export const BRAKE_TIME = 1;
export const OPTIMAL_WIDTH = 6;

const JITTER = 0.05;
const SLOW_RATIO = 0.5;
export const MAX_CARS = Math.floor(LOOP_LENGTH / (CAR_LENGTH + MIN_GAP * 2));
const MIN_REACTION = 0.05;

export interface TrafficParams {
  /** Cars on the loop. */
  density: number;
  /** Gap where desired speed rises steepest, in metres. */
  followingGap: number;
  /** Relaxation time toward the optimal speed, in seconds. */
  reactionTime: number;
}

export interface TrafficState {
  count: number;
  positions: Float64Array;
  speeds: Float64Array;
  brakes: Float64Array;
  gaps: Float64Array;
  nextSpeeds: Float64Array;
}

/** Bando's optimal velocity curve: zero at contact, rising smoothly to MAX_SPEED. */
export function optimalSpeed(gap: number, followingGap: number): number {
  const clampedGap = Math.max(0, gap);
  const shift = Math.tanh(Math.max(0, followingGap) / OPTIMAL_WIDTH);
  const rise = Math.tanh((clampedGap - followingGap) / OPTIMAL_WIDTH);
  return (MAX_SPEED * (rise + shift)) / (1 + shift);
}

export function createTraffic(params: TrafficParams, rng: () => number): TrafficState {
  const count = Math.min(MAX_CARS, Math.max(2, Math.round(params.density)));
  const spacing = LOOP_LENGTH / count;
  const equilibrium = optimalSpeed(spacing - CAR_LENGTH, params.followingGap);
  const positions = new Float64Array(count);
  const speeds = new Float64Array(count);
  for (let index = 0; index < count; index += 1) {
    positions[index] = index * spacing + (rng() * 2 - 1) * JITTER;
    speeds[index] = equilibrium;
  }
  return {
    count,
    positions,
    speeds,
    brakes: new Float64Array(count),
    gaps: new Float64Array(count),
    nextSpeeds: new Float64Array(count),
  };
}

/** One fixed step of the model. The loop is stored in road order, without wrapping. */
export function stepTraffic(state: TrafficState, dt: number, params: TrafficParams): void {
  if (!Number.isFinite(dt) || dt <= 0) return;
  const { count, positions, speeds, brakes, gaps, nextSpeeds } = state;
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count;
    const distance =
      index === count - 1
        ? positions[0]! + LOOP_LENGTH - positions[index]!
        : positions[next]! - positions[index]!;
    gaps[index] = Math.max(0, distance - CAR_LENGTH);
  }

  const reaction = Math.max(MIN_REACTION, params.reactionTime);
  const blend = 1 - Math.exp(-dt / reaction);
  for (let index = 0; index < count; index += 1) {
    if (brakes[index]! > 0) {
      nextSpeeds[index] = 0;
      brakes[index] = Math.max(0, brakes[index]! - dt);
    } else {
      const target = optimalSpeed(gaps[index]!, params.followingGap);
      const nextSpeed = speeds[index]! + (target - speeds[index]!) * blend;
      nextSpeeds[index] = Math.min(MAX_SPEED, Math.max(0, nextSpeed));
    }
  }

  // A following car may not close the last half metre in a single step.
  for (let pass = 0; pass < 2; pass += 1) {
    for (let index = count - 1; index >= 0; index -= 1) {
      const next = (index + 1) % count;
      const room = gaps[index]! - MIN_GAP;
      const limit = nextSpeeds[next]! + (room > 0 ? room / dt : 0);
      if (nextSpeeds[index]! > limit) {
        nextSpeeds[index] = Math.max(0, limit);
      }
    }
  }

  for (let index = 0; index < count; index += 1) {
    speeds[index] = nextSpeeds[index]!;
    positions[index] = positions[index]! + speeds[index]! * dt;
  }
  if (positions[0]! >= LOOP_LENGTH) {
    for (let index = 0; index < count; index += 1) {
      positions[index] = positions[index]! - LOOP_LENGTH;
    }
  }
}

export function brakeCar(state: TrafficState, index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= state.count) return;
  state.speeds[index] = 0;
  state.brakes[index] = BRAKE_TIME;
}

export function averageSpeed(state: TrafficState): number {
  if (state.count === 0) return 0;
  let total = 0;
  for (let index = 0; index < state.count; index += 1) {
    total += state.speeds[index]!;
  }
  return total / state.count;
}

export function countSlowCars(state: TrafficState): number {
  let fastest = 0;
  for (let index = 0; index < state.count; index += 1) {
    fastest = Math.max(fastest, state.speeds[index]!);
  }
  if (fastest < 1e-6) return state.count;
  let slow = 0;
  for (let index = 0; index < state.count; index += 1) {
    if (state.speeds[index]! < fastest * SLOW_RATIO) slow += 1;
  }
  return slow;
}

export function minimumGap(state: TrafficState): number {
  let smallest = Infinity;
  for (let index = 0; index < state.count; index += 1) {
    const next = (index + 1) % state.count;
    const distance =
      index === state.count - 1
        ? state.positions[0]! + LOOP_LENGTH - state.positions[index]!
        : state.positions[next]! - state.positions[index]!;
    smallest = Math.min(smallest, distance - CAR_LENGTH);
  }
  return smallest;
}
