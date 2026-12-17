import { sortDescending } from './helpers';
import { YIELD_TIME, findCar, type MergeParams, type MergeState } from './state';

/** Tells a merging car's follower to open room, or picks the front waiting car. */
export function waveCar(state: MergeState, _params: MergeParams, targetId?: number): number {
  let merging = -1;
  let tappedLane = -1;
  if (typeof targetId === 'number') {
    const tapped = findCar(state, targetId);
    if (tapped >= 0) {
      tappedLane = state.lanes[tapped]!;
      if (tappedLane === 1) {
        merging = tapped;
      } else {
        const tappedZ = state.z[tapped]!;
        let best = Infinity;
        for (let index = 0; index < state.count; index += 1) {
          if (state.lanes[index] !== 1) continue;
          const otherZ = state.z[index]!;
          if (otherZ > tappedZ + 4) continue;
          const distance = Math.abs(otherZ - tappedZ);
          if (distance < best) {
            best = distance;
            merging = index;
          }
        }
      }
    }
  } else {
    const size = sortDescending(state, true);
    if (size > 0) merging = state.scratch[0]!;
  }
  if (merging < 0) return -1;
  const mergeZ = state.z[merging]!;
  let follower = -1;
  if (tappedLane === 0) {
    follower = findCar(state, targetId!);
  } else {
    for (let index = 0; index < state.count; index += 1) {
      if (state.lanes[index] !== 0) continue;
      if (state.z[index]! <= mergeZ && (follower < 0 || state.z[index]! > state.z[follower]!)) {
        follower = index;
      }
    }
  }
  if (follower >= 0) {
    state.yieldTimer[follower] = Math.max(state.yieldTimer[follower]!, YIELD_TIME * 1.5);
  }
  state.waves += 1;
  return state.ids[merging]!;
}
