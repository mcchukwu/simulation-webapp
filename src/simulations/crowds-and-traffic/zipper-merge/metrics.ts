import type { MergeState } from './model';

export const FLOW_WINDOW = 12;

function windowStart(state: MergeState): number {
  return state.elapsed - Math.min(FLOW_WINDOW, Math.max(1e-3, state.elapsed));
}

function recentCrossings(state: MergeState, visit: (delay: number) => void): number {
  const size = state.crossTimes.length;
  const start = windowStart(state);
  let seen = 0;
  for (let offset = 0; offset < state.crossCount; offset += 1) {
    const index = (state.crossHead - 1 - offset + size) % size;
    if (state.crossTimes[index]! < start) break;
    seen += 1;
    visit(state.crossDelays[index]!);
  }
  return seen;
}

/** Cars per minute through the bottleneck over the last few seconds. */
export function flowPerMinute(state: MergeState): number {
  if (state.elapsed <= 0) return 0;
  const window = Math.min(FLOW_WINDOW, Math.max(1e-3, state.elapsed));
  const count = recentCrossings(state, () => {});
  return (count * 60) / window;
}

/** Average time lost against a free-flow run, for cars that just crossed. */
export function averageDelay(state: MergeState): number {
  let total = 0;
  const count = recentCrossings(state, (delay) => {
    total += Math.max(0, delay);
  });
  return count > 0 ? total / count : 0;
}

export function averageSpeed(state: MergeState): number {
  if (state.count <= 0) return 0;
  let total = 0;
  for (let index = 0; index < state.count; index += 1) total += state.speeds[index]!;
  return total / state.count;
}

export function passedThrough(state: MergeState): number {
  return state.passed;
}
