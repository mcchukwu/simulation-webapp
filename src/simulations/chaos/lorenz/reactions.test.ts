import { describe, expect, it } from 'vitest';
import { createWingReactions, WING_COOLDOWN, WING_HYSTERESIS } from './reactions';
import type { Vec3 } from './model';

function points(...xs: number[]): Vec3[] {
  return xs.map((x) => ({ x, y: 0, z: 0 }));
}

describe('wing crossing reactions', () => {
  it('stays quiet while a trajectory stays on one wing', () => {
    const trajectories = points(2, 3);
    const reactions = createWingReactions(trajectories);
    trajectories[0]!.x = 4;
    expect(reactions.step(trajectories, 0.1)).toBe(false);
    expect(reactions.wings).toBe(0);
  });

  it('fires once when a trajectory crosses to the other wing', () => {
    const trajectories = points(2, -3);
    const reactions = createWingReactions(trajectories);
    trajectories[0]!.x = -2;
    expect(reactions.step(trajectories, 0.1)).toBe(true);
    expect(reactions.wings).toBe(1);
  });

  it('ignores tiny crossings near the centre', () => {
    const trajectories = points(0.2);
    const reactions = createWingReactions(trajectories);
    trajectories[0]!.x = -0.2;
    expect(reactions.step(trajectories, 0.1)).toBe(false);
    trajectories[0]!.x = WING_HYSTERESIS + 0.1;
    expect(reactions.step(trajectories, 0.1)).toBe(false);
    trajectories[0]!.x = -WING_HYSTERESIS - 0.1;
    expect(reactions.step(trajectories, 0.1)).toBe(true);
  });

  it('rate limits bursts even when several trajectories cross at once', () => {
    const trajectories = points(2, 2, 2);
    const reactions = createWingReactions(trajectories);
    for (const point of trajectories) point.x = -2;
    expect(reactions.step(trajectories, 0.1)).toBe(true);
    expect(reactions.wings).toBe(1);
    for (const point of trajectories) point.x = 2;
    expect(reactions.step(trajectories, WING_COOLDOWN * 0.5)).toBe(false);
    for (const point of trajectories) point.x = -2;
    expect(reactions.step(trajectories, WING_COOLDOWN * 0.6)).toBe(true);
    expect(reactions.wings).toBe(2);
  });

  it('takes the current positions as the baseline on reset', () => {
    const trajectories = points(2, 2);
    const reactions = createWingReactions(trajectories);
    trajectories[0]!.x = -2;
    reactions.reset(trajectories);
    expect(reactions.wings).toBe(0);
    expect(reactions.step(trajectories, 0.1)).toBe(false);
  });
});
