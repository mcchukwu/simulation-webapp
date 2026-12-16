import {
  CAR_LENGTH,
  LOOP_LENGTH,
  stepTraffic,
  type TrafficParams,
  type TrafficState,
} from './model';

export const DT = 1 / 120;
export const OPTIMAL_WIDTH = 6;

export function gapAt(state: TrafficState, index: number): number {
  const next = (index + 1) % state.count;
  const distance =
    index === state.count - 1
      ? state.positions[0]! + LOOP_LENGTH - state.positions[index]!
      : state.positions[next]! - state.positions[index]!;
  return distance - CAR_LENGTH;
}

export function minGap(state: TrafficState): number {
  let smallest = Infinity;
  for (let index = 0; index < state.count; index += 1) {
    smallest = Math.min(smallest, gapAt(state, index));
  }
  return smallest;
}

export function gapSpread(state: TrafficState): number {
  const gaps = Array.from({ length: state.count }, (_, index) => gapAt(state, index));
  const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  return Math.max(...gaps.map((gap) => Math.abs(gap - mean)));
}

export function advance(state: TrafficState, params: TrafficParams, seconds: number): void {
  const steps = Math.round(seconds / DT);
  for (let step = 0; step < steps; step += 1) {
    stepTraffic(state, DT, params);
  }
}

export function circularPosition(state: TrafficState, index: number): number {
  const value = state.positions[index]! % LOOP_LENGTH;
  return value < 0 ? value + LOOP_LENGTH : value;
}

export function centroidOfSlow(
  state: TrafficState,
  limit: number,
): { angle: number; count: number } {
  let x = 0;
  let y = 0;
  let count = 0;
  for (let index = 0; index < state.count; index += 1) {
    if (state.speeds[index]! >= limit) continue;
    const angle = (circularPosition(state, index) / LOOP_LENGTH) * Math.PI * 2;
    x += Math.cos(angle);
    y += Math.sin(angle);
    count += 1;
  }
  return { angle: Math.atan2(y, x), count };
}

export function flatRng(): () => number {
  return () => 0.5;
}
