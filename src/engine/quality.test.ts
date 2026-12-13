import { describe, expect, it } from 'vitest';
import { QUALITY_TIERS, QualityGovernor, effectiveRatioFor } from './quality';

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

function firstChangeAt(
  governor: QualityGovernor,
  frames: number,
  frameMs: number,
  startMs = 0,
  stepMs = frameMs,
): number {
  const initial = governor.tier.id;
  let now = startMs;
  for (let i = 0; i < frames; i += 1) {
    governor.sample(frameMs, now);
    if (governor.tier.id !== initial) return now;
    now += stepMs;
  }
  return -1;
}

function climb(governor: QualityGovernor, steps: number): string[] {
  const seen: string[] = [];
  let now = 0;
  for (let step = 1; step <= steps; step += 1) {
    feed(governor, 30, 10, now, 20);
    governor.sample(10, step * 10_000);
    seen.push(governor.tier.id);
    now = step * 10_000 + 20;
  }
  return seen;
}

describe('QUALITY_TIERS', () => {
  it('steps pixel ratio down before detail and effects', () => {
    expect(QUALITY_TIERS.map((tier) => tier.id)).toEqual([
      'high',
      'medium',
      'low',
      'minimal',
      'minimal-detail',
      'minimal-detail-2',
      'no-effects',
    ]);

    expect(QUALITY_TIERS.map((tier) => [tier.pixelRatio, tier.detail, tier.effects])).toEqual([
      [1.75, 1, true],
      [1.25, 1, true],
      [1, 1, true],
      [0.75, 1, true],
      [0.75, 0.6, true],
      [0.75, 0.2, true],
      [0.75, 0.2, false],
    ]);
  });

  it('gives every tier a short HUD label', () => {
    expect(QUALITY_TIERS.map((tier) => tier.shortLabel)).toEqual([
      'High',
      'Medium',
      'Low',
      'Minimal',
      'Minimal 60%',
      'Minimal 20%',
      'No effects',
    ]);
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

  it('steps down one step per slow window and stops at the floor', () => {
    const governor = new QualityGovernor();
    const seen: string[] = [];

    for (let window = 0; window < 8; window += 1) {
      feed(governor, 30, 25, window * 750, 25);
      seen.push(governor.tier.id);
    }

    expect(seen).toEqual([
      'medium',
      'low',
      'minimal',
      'minimal-detail',
      'minimal-detail-2',
      'no-effects',
      'no-effects',
      'no-effects',
    ]);
  });

  it('makes its first effective change on the first slow window at 1080p 1x', () => {
    const governor = new QualityGovernor({
      effectiveRatio: (tier) => effectiveRatioFor(tier, 1920, 1080, 1),
    });

    expect(firstChangeAt(governor, 30, 25)).toBe(725);
    expect(governor.tier.id).toBe('minimal');
  });

  it('makes its first effective change on the first slow window on 4K', () => {
    const governor = new QualityGovernor({
      effectiveRatio: (tier) => effectiveRatioFor(tier, 3840, 2160, 2),
    });

    expect(firstChangeAt(governor, 30, 25)).toBe(725);
    expect(governor.tier.id).toBe('minimal-detail');
  });

  it('skips only the ratio steps the pixel budget flattens at 1080p 2x', () => {
    const governor = new QualityGovernor({
      effectiveRatio: (tier) => effectiveRatioFor(tier, 1920, 1080, 2),
    });

    feed(governor, 30, 25, 0, 25);
    expect(governor.tier.id).toBe('low');
  });

  it('climbs back to high from minimal at 1080p 1x despite equal ratios', () => {
    const governor = new QualityGovernor({
      initialTier: 'minimal',
      effectiveRatio: (tier) => effectiveRatioFor(tier, 1920, 1080, 1),
    });

    expect(climb(governor, 3)).toEqual(['low', 'medium', 'high']);
  });

  it('climbs back to high from no-effects at 1080p 1x', () => {
    const governor = new QualityGovernor({
      initialTier: 'no-effects',
      effectiveRatio: (tier) => effectiveRatioFor(tier, 1920, 1080, 1),
    });

    expect(climb(governor, 6)).toEqual([
      'minimal-detail-2',
      'minimal-detail',
      'minimal',
      'low',
      'medium',
      'high',
    ]);
  });

  it('does not step up at 9,999 ms but does at 10,000 ms', () => {
    const governor = new QualityGovernor({ initialTier: 'minimal' });

    feed(governor, 30, 10, 0, 20);
    governor.sample(10, 9_999);
    expect(governor.tier.id).toBe('minimal');

    governor.sample(10, 10_000);
    expect(governor.tier.id).toBe('low');
  });

  it('steps up through effects and detail before ratio', () => {
    const governor = new QualityGovernor({ initialTier: 'no-effects' });
    feed(governor, 30, 10, 0, 20);

    governor.sample(10, 10_000);
    expect(governor.tier.id).toBe('minimal-detail-2');

    feed(governor, 500, 10, 10_020, 20);
    expect(governor.tier.id).toBe('minimal-detail');

    feed(governor, 500, 10, 20_020, 20);
    expect(governor.tier.id).toBe('minimal');

    feed(governor, 500, 10, 30_020, 20);
    expect(governor.tier.id).toBe('low');

    feed(governor, 500, 10, 40_020, 20);
    expect(governor.tier.id).toBe('medium');

    feed(governor, 500, 10, 50_020, 20);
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
