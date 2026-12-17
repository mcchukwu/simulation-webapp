import { describe, expect, it } from 'vitest';
import { makeRng } from '../../../engine/rng';
import {
  MAX_CARS,
  MAX_SPEED,
  MERGE_EARLY_Z,
  MERGE_LATE_Z,
  ROAD_END,
  ROAD_START,
  createMergeState,
  laneEndZ,
  mergePointZ,
  minGap,
  stepMerge,
  warmUp,
  type MergeParams,
  type MergeState,
} from './model';
import { averageDelay, averageSpeed, flowPerMinute, passedThrough } from './metrics';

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

function sample(state: MergeState): number[] {
  const values: number[] = [];
  for (let index = 0; index < state.count; index += 1) {
    values.push(
      state.ids[index]!,
      state.lanes[index]!,
      state.z[index]!,
      state.speeds[index]!,
      state.desired[index]!,
    );
  }
  return values;
}

describe('zipper merge geometry', () => {
  it('maps mergeAt percent from early to the end', () => {
    expect(mergePointZ(params({ mergeAt: 0 }))).toBeCloseTo(MERGE_EARLY_Z, 6);
    expect(mergePointZ(params({ mergeAt: 100 }))).toBeCloseTo(MERGE_LATE_Z, 6);
    expect(mergePointZ(params({ mergeAt: 50 }))).toBeCloseTo((MERGE_EARLY_Z + MERGE_LATE_Z) / 2, 6);
    expect(mergePointZ(params({ mergeAt: -40 }))).toBeCloseTo(MERGE_EARLY_Z, 6);
    expect(mergePointZ(params({ mergeAt: 999 }))).toBeCloseTo(MERGE_LATE_Z, 6);
  });

  it('stops the closed lane before the merge point', () => {
    for (const mergeAt of [0, 25, 100]) {
      const p = params({ mergeAt });
      expect(laneEndZ(p)).toBeLessThan(mergePointZ(p));
    }
  });

  it('uses the same seed to build the same traffic', () => {
    const a = settled(7);
    const b = settled(7);
    expect(sample(a)).toEqual(sample(b));
    const pa = params();
    run(a, pa, makeRng(99), 3);
    run(b, pa, makeRng(99), 3);
    expect(sample(a)).toEqual(sample(b));
    expect(passedThrough(a)).toBe(passedThrough(b));
  });

  it('builds different traffic from a different seed', () => {
    const a = settled(7);
    const b = settled(8);
    expect(sample(a)).not.toEqual(sample(b));
  });
});

describe('zipper merge safety', () => {
  it('keeps finite, bounded cars apart in dense free-for-all traffic', () => {
    const p = params({ flow: 72, mergeAt: 100, takeTurns: false });
    const state = createMergeState(p);
    const rng = makeRng(11);
    let worstGap = Infinity;
    for (let step = 0; step < 60 * 60; step += 1) {
      stepMerge(state, DT, p, rng);
      expect(state.count).toBeLessThanOrEqual(MAX_CARS);
      for (let index = 0; index < state.count; index += 1) {
        expect(Number.isFinite(state.z[index]!)).toBe(true);
        expect(Number.isFinite(state.speeds[index]!)).toBe(true);
        expect(state.speeds[index]!).toBeGreaterThanOrEqual(0);
        expect(state.speeds[index]!).toBeLessThanOrEqual(MAX_SPEED + 0.2);
        expect(state.z[index]!).toBeGreaterThanOrEqual(ROAD_START - 1);
        expect(state.z[index]!).toBeLessThanOrEqual(ROAD_END + 1);
        if (state.lanes[index] === 1) {
          expect(state.z[index]!).toBeLessThanOrEqual(laneEndZ(p) + 1);
        }
      }
      if (step % 30 === 0) worstGap = Math.min(worstGap, minGap(state));
    }
    expect(worstGap).toBeGreaterThanOrEqual(0);
  }, 15_000);

  it('merges every closed-lane car before the cones across settings', () => {
    for (const takeTurns of [true, false]) {
      for (const mergeAt of [0, 50, 100]) {
        const p = params({ flow: 60, mergeAt, takeTurns });
        const state = settled(3, p, 10);
        const rng = makeRng(4);
        run(state, p, rng, 20);
        for (let index = 0; index < state.count; index += 1) {
          if (state.lanes[index] === 1) {
            expect(state.z[index]!).toBeLessThanOrEqual(laneEndZ(p) + 1);
          }
        }
        expect(minGap(state)).toBeGreaterThan(0);
      }
    }
  });

  it('carries cars through the bottleneck under steady demand', () => {
    const p = params({ flow: 48, mergeAt: 100, takeTurns: true });
    const state = settled(5, p, 12);
    const rng = makeRng(13);
    run(state, p, rng, 30);
    expect(state.passed).toBeGreaterThan(10);
    expect(flowPerMinute(state)).toBeGreaterThan(20);
    expect(flowPerMinute(state)).toBeLessThanOrEqual(58);
    expect(averageDelay(state)).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(averageDelay(state))).toBe(true);
    expect(averageSpeed(state)).toBeGreaterThan(0);
    expect(averageSpeed(state)).toBeLessThanOrEqual(MAX_SPEED);
  });
});
