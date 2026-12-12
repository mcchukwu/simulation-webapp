import { describe, expect, it } from 'vitest';
import { QUALITY_TIERS, QualityGovernor } from './quality';

function feed(
  governor: QualityGovernor,
  frames: number,
  frameMs: number,
  startMs = 0,
  stepMs = frameMs,
): number {
  let now = startMs;
  for (let i = 0; i < frames; i += 1) {
    governor.sample(frameMs, now);
    now += stepMs;
  }
  return now;
}

describe('QUALITY_TIERS', () => {
  it('steps pixel ratio down from 1.75 to 0.75', () => {
    expect(QUALITY_TIERS.map((tier) => tier.id)).toEqual(['high', 'medium', 'low', 'minimal']);
    expect(QUALITY_TIERS.map((tier) => tier.pixelRatio)).toEqual([1.75, 1.25, 1, 0.75]);
  });
});

describe('QualityGovernor', () => {
  it('starts at the highest tier', () => {
    expect(new QualityGovernor().tier.id).toBe('high');
  });

  it('waits for a full window before stepping down', () => {
    const governor = new QualityGovernor();

    feed(governor, 29, 25, 0, 25);
    expect(governor.tier.id).toBe('high');

    governor.sample(25, 29 * 25);
    expect(governor.tier.id).toBe('medium');
  });

  it('steps down one tier per slow window until it reaches the floor', () => {
    const governor = new QualityGovernor();

    feed(governor, 30, 25, 0, 25);
    expect(governor.tier.id).toBe('medium');

    feed(governor, 30, 25, 750, 25);
    expect(governor.tier.id).toBe('low');

    feed(governor, 30, 25, 1500, 25);
    expect(governor.tier.id).toBe('minimal');

    feed(governor, 30, 25, 2250, 25);
    expect(governor.tier.id).toBe('minimal');
  });

  it('does not step up during the ten second cooldown', () => {
    const governor = new QualityGovernor({ initialTier: 'minimal' });

    feed(governor, 30, 10, 0, 20);
    expect(governor.tier.id).toBe('minimal');

    feed(governor, 400, 10, 600, 20);
    expect(governor.tier.id).toBe('minimal');
  });

  it('steps up one tier every ten seconds of good frames', () => {
    const governor = new QualityGovernor({ initialTier: 'minimal' });

    feed(governor, 30, 10, 0, 20);
    governor.sample(10, 10_000);
    expect(governor.tier.id).toBe('low');

    feed(governor, 500, 10, 10_020, 20);
    expect(governor.tier.id).toBe('medium');

    feed(governor, 500, 10, 20_020, 20);
    expect(governor.tier.id).toBe('high');

    feed(governor, 500, 10, 30_020, 20);
    expect(governor.tier.id).toBe('high');
  });

  it('does not step up while frame time sits between the two thresholds', () => {
    const governor = new QualityGovernor({ initialTier: 'minimal' });

    feed(governor, 1000, 18, 0, 20);
    expect(governor.tier.id).toBe('minimal');
  });

  it('steps down again if frames get slow after a step up', () => {
    const governor = new QualityGovernor({ initialTier: 'minimal' });

    feed(governor, 30, 10, 0, 20);
    governor.sample(10, 10_000);
    expect(governor.tier.id).toBe('low');

    feed(governor, 30, 25, 10_020, 20);
    expect(governor.tier.id).toBe('minimal');
  });

  it('ignores zero, negative and non-finite frame times', () => {
    const governor = new QualityGovernor();

    for (let i = 0; i < 100; i += 1) {
      governor.sample(0, i);
      governor.sample(-16, i);
      governor.sample(Number.NaN, i);
    }
    expect(governor.tier.id).toBe('high');

    feed(governor, 30, 25, 0, 25);
    expect(governor.tier.id).toBe('medium');
  });

  it('falls back to the highest tier for an unknown starting tier', () => {
    const governor = new QualityGovernor({ initialTier: 'turbo' as never });
    expect(governor.tier.id).toBe('high');
  });
});
