import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  CAR_LENGTH,
  CROSS_Z,
  EVENT_CUTOFF,
  EVENT_THANKS,
  EVENT_WAITING,
  MAX_CARS,
  MERGE_EARLY_Z,
  MERGE_LATE_Z,
  MERGE_ZONE,
  ROAD_END,
  ROAD_START,
  createMergeState,
  eventList,
  laneEndZ,
  stepMerge,
  warmUp,
  waveCar,
  type MergeParams,
  type MergeState,
} from './model';
import { averageDelay } from './metrics';

const DT = 1 / 60;

function params(overrides: Partial<MergeParams> = {}): MergeParams {
  return { flow: 54, mergeAt: 100, takeTurns: true, ...overrides };
}

function settled(seed: number, options: Partial<MergeParams> = {}, seconds = 12): MergeState {
  const p = params(options);
  const state = createMergeState(p);
  warmUp(state, p, makeRng(seed), seconds, DT);
  return state;
}

function run(state: MergeState, p: MergeParams, rng: () => number, seconds: number): void {
  const steps = Math.round(seconds / DT);
  for (let step = 0; step < steps; step += 1) stepMerge(state, DT, p, rng);
}

function frontLaneOne(state: MergeState): number {
  let best = -1;
  for (let index = 0; index < state.count; index += 1) {
    if (state.lanes[index] !== 1) continue;
    if (best < 0 || state.z[index]! > state.z[best]!) best = index;
  }
  return best;
}

describe('zipper merge behaviour', () => {
  it('keeps cars in the closing lane later when the merge point is late', () => {
    const early = params({ flow: 54, mergeAt: 0, takeTurns: true });
    const late = params({ flow: 54, mergeAt: 100, takeTurns: true });
    const earlyState = settled(9, early, 8);
    const lateState = settled(9, late, 8);
    const earlyRng = makeRng(21);
    const lateRng = makeRng(21);
    let earlyUse = 0;
    let lateUse = 0;
    let samples = 0;
    for (let step = 0; step < 60 * 20; step += 1) {
      stepMerge(earlyState, DT, early, earlyRng);
      stepMerge(lateState, DT, late, lateRng);
      if (step % 15 !== 0) continue;
      samples += 1;
      for (const state of [earlyState, lateState]) {
        let inLateStretch = 0;
        for (let index = 0; index < state.count; index += 1) {
          if (state.lanes[index] !== 1) continue;
          const z = state.z[index]!;
          if (z > MERGE_EARLY_Z + 2 && z < MERGE_LATE_Z) inLateStretch += 1;
        }
        if (state === earlyState) earlyUse += inLateStretch;
        else lateUse += inLateStretch;
      }
    }
    expect(earlyUse).toBe(0);
    expect(lateUse / samples).toBeGreaterThan(0.25);
    for (let index = 0; index < earlyState.count; index += 1) {
      if (earlyState.lanes[index] === 1) {
        expect(earlyState.z[index]!).toBeLessThanOrEqual(laneEndZ(early) + 1);
      }
    }
  });

  it('cuts conflicts and delay when drivers take turns', () => {
    const zipper = params({ flow: 48, mergeAt: 100, takeTurns: true });
    const scramble = params({ flow: 48, mergeAt: 100, takeTurns: false });
    const a = settled(2, zipper, 15);
    const b = settled(2, scramble, 15);
    const ra = makeRng(31);
    const rb = makeRng(31);
    run(a, zipper, ra, 40);
    run(b, scramble, rb, 40);
    expect(b.conflicts).toBeGreaterThan(0);
    expect(a.conflicts).toBeLessThan(b.conflicts);
    expect(averageDelay(a)).toBeLessThanOrEqual(averageDelay(b));
  });

  it('records thanks on yields and cut-offs in a scramble', () => {
    const zipper = params({ flow: 48, mergeAt: 100, takeTurns: true });
    const scramble = params({ flow: 48, mergeAt: 100, takeTurns: false });
    const a = settled(2, zipper, 12);
    const b = settled(2, scramble, 12);
    const ra = makeRng(31);
    const rb = makeRng(31);
    const kindsA = new Set<number>();
    const kindsB = new Set<number>();
    for (let step = 0; step < 60 * 30; step += 1) {
      stepMerge(a, DT, zipper, ra);
      for (const event of eventList(a)) kindsA.add(event.kind);
      stepMerge(b, DT, scramble, rb);
      for (const event of eventList(b)) kindsB.add(event.kind);
    }
    expect(kindsA.has(EVENT_THANKS)).toBe(true);
    expect(kindsB.has(EVENT_CUTOFF)).toBe(true);
    expect(kindsA.has(EVENT_CUTOFF)).toBe(false);
  });

  it('records a waiting driver when nobody lets them in', () => {
    const p = params({ flow: 72, mergeAt: 100, takeTurns: false });
    const state = settled(17, p, 10);
    const rng = makeRng(18);
    const kinds = new Set<number>();
    for (let step = 0; step < 60 * 25; step += 1) {
      stepMerge(state, DT, p, rng);
      for (const event of eventList(state)) kinds.add(event.kind);
    }
    expect(kinds.has(EVENT_WAITING)).toBe(true);
  });

  it('waves a driver in by making the car behind yield', () => {
    const p = params({ flow: 54, mergeAt: 100, takeTurns: false });
    const state = settled(12, p, 10);
    const index = frontLaneOne(state);
    expect(index).toBeGreaterThanOrEqual(0);
    const id = state.ids[index]!;
    const rng = makeRng(44);
    const mergedBefore = state.merged;
    const target = waveCar(state, p, id);
    expect(target).toBe(id);
    expect(state.waves).toBe(1);
    let followerYielding = false;
    for (let i = 0; i < state.count; i += 1) {
      if (state.lanes[i] === 0 && state.yieldTimer[i]! > 0) followerYielding = true;
    }
    expect(followerYielding).toBe(true);

    let merged = false;
    for (let step = 0; step < 60 * 4; step += 1) {
      stepMerge(state, DT, p, rng);
      let found = false;
      for (let i = 0; i < state.count; i += 1) {
        if (state.ids[i] === id) {
          found = true;
          if (state.lanes[i] === 0) merged = true;
        }
      }
      if (!found) merged = true;
      if (merged) break;
    }
    expect(merged).toBe(true);
    expect(state.merged).toBeGreaterThan(mergedBefore);
  });

  it('picks the front car when the wave action has no target', () => {
    const p = params({ flow: 54, mergeAt: 100, takeTurns: true });
    const state = settled(3, p, 8);
    const index = frontLaneOne(state);
    expect(index).toBeGreaterThanOrEqual(0);
    const expected = state.ids[index]!;
    expect(waveCar(state, p)).toBe(expected);
    expect(waveCar({ ...state, count: 0 }, p)).toBe(-1);
  });

  it('treats a tap on an open-lane car as letting the nearest merging car in', () => {
    const p = params({ flow: 60, mergeAt: 100, takeTurns: false });
    const state = settled(6, p, 10);
    const mergeIndex = frontLaneOne(state);
    expect(mergeIndex).toBeGreaterThanOrEqual(0);
    const mergeZ = state.z[mergeIndex]!;
    let openIndex = -1;
    for (let i = 0; i < state.count; i += 1) {
      if (state.lanes[i] !== 0) continue;
      if (state.z[i]! <= mergeZ && (openIndex < 0 || state.z[i]! > state.z[openIndex]!)) {
        openIndex = i;
      }
    }
    expect(openIndex).toBeGreaterThanOrEqual(0);
    const target = waveCar(state, p, state.ids[openIndex]);
    expect(target).toBeGreaterThanOrEqual(0);
    expect(state.waves).toBe(1);
  });

  it('spawns within road bounds and never exceeds capacity', () => {
    const p = params({ flow: 72, mergeAt: 50, takeTurns: true });
    const state = createMergeState(p);
    const rng = makeRng(1);
    for (let step = 0; step < 60 * 30; step += 1) stepMerge(state, DT, p, rng);
    expect(state.count).toBeGreaterThan(0);
    expect(state.count).toBeLessThanOrEqual(MAX_CARS);
    for (let index = 0; index < state.count; index += 1) {
      expect(state.z[index]!).toBeGreaterThanOrEqual(ROAD_START);
      expect(state.z[index]!).toBeLessThanOrEqual(ROAD_END);
    }
    expect(CROSS_Z).toBeGreaterThan(MERGE_LATE_Z);
    expect(CAR_LENGTH).toBeGreaterThan(0);
    expect(MERGE_ZONE).toBeGreaterThan(0);
  });
});
