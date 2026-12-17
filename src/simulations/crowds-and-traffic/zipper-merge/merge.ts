import { openNeighbours, sortDescending } from './helpers';
import {
  CAR_LENGTH,
  EVENT_CUTOFF,
  EVENT_THANKS,
  EVENT_WAITING,
  FORCE_MARGIN,
  MERGE_ZONE,
  MIN_GAP,
  WAIT_SPEED,
  WAIT_TIME,
  YIELD_TIME,
  emitEvent,
  laneEndZ,
  mergePointZ,
  type MergeParams,
  type MergeState,
} from './state';

export function mergePhase(state: MergeState, params: MergeParams, dt: number): void {
  const mergePoint = mergePointZ(params);
  const endZ = laneEndZ(params);
  const mergeStart = mergePoint - MERGE_ZONE;
  let yieldAllocated = false;
  const size = sortDescending(state, true);

  for (let order = 0; order < size; order += 1) {
    const index = state.scratch[order]!;
    const z = state.z[index]!;
    if (z < mergeStart) continue;
    const { leader, follower } = openNeighbours(state, z);
    const gapAhead = leader >= 0 ? state.z[leader]! - z - CAR_LENGTH : Infinity;
    const gapBehind = follower >= 0 ? z - state.z[follower]! - CAR_LENGTH : Infinity;
    const speed = state.speeds[index]!;
    const leaderSpeed = leader >= 0 ? Math.max(0, state.speeds[leader]!) : speed;
    const followerSpeed = follower >= 0 ? Math.max(0, state.speeds[follower]!) : 0;
    const needAhead = MIN_GAP + speed * 0.6 + Math.max(0, speed - leaderSpeed) * 0.6;
    const needBehind = MIN_GAP + followerSpeed * 0.5 + Math.max(0, followerSpeed - speed) * 0.8;
    const yielding = follower >= 0 && state.yieldTimer[follower]! > 0;
    const natural = gapAhead >= needAhead && gapBehind >= needBehind;
    const turned =
      yielding && gapAhead >= MIN_GAP + speed * 0.15 && gapBehind >= MIN_GAP + followerSpeed * 0.05;
    const mustMerge = z >= endZ - FORCE_MARGIN;

    if (natural || turned) {
      state.lanes[index] = 0;
      state.signaling[index] = 0;
      state.waitTime[index] = 0;
      state.waitingNotified[index] = 0;
      state.merged += 1;
      if (yielding) {
        emitEvent(state, EVENT_THANKS, state.ids[index]!, follower >= 0 ? state.ids[follower]! : 0);
      }
      continue;
    }

    if (mustMerge && gapAhead >= MIN_GAP * 0.6 && gapBehind >= MIN_GAP * 0.4) {
      const conflict = !params.takeTurns && follower >= 0;
      state.lanes[index] = 0;
      state.signaling[index] = 0;
      state.waitTime[index] = 0;
      state.waitingNotified[index] = 0;
      state.merged += 1;
      if (conflict) {
        state.conflicts += 1;
        emitEvent(state, EVENT_CUTOFF, state.ids[follower]!, state.ids[index]!);
      }
      continue;
    }

    if (params.takeTurns && !yieldAllocated && follower >= 0 && z >= mergeStart) {
      state.yieldTimer[follower] = Math.max(state.yieldTimer[follower]!, YIELD_TIME);
      yieldAllocated = true;
    }
  }

  for (let index = 0; index < state.count; index += 1) {
    state.signaling[index] = 0;
    if (state.lanes[index] !== 1) continue;
    const z = state.z[index]!;
    if (z < mergeStart) continue;
    state.signaling[index] = 1;
    if (z >= endZ - 14 && state.speeds[index]! < WAIT_SPEED) {
      state.waitTime[index] = state.waitTime[index]! + dt;
      if (state.waitTime[index]! >= WAIT_TIME && state.waitingNotified[index] === 0) {
        state.waitingNotified[index] = 1;
        emitEvent(state, EVENT_WAITING, state.ids[index]!);
      }
    } else if (state.speeds[index]! > WAIT_SPEED * 2) {
      state.waitTime[index] = 0;
    }
  }
}
