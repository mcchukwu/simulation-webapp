import { describe, expect, it } from 'vitest';
import type { ViewInsets } from '../engine/viewInsets';
import { EMPTY_INSETS, computeStageInsets, normalizeInsets, sameInsets } from './stageInsets';

const desktopBase = { active: true, desktop: true, top: 61, dock: 300, bottom: 56 };
const mobileBase = { active: true, desktop: false, top: 73, dock: 0, bottom: 72 };

describe('computeStageInsets', () => {
  it('returns zeros while the stage is not ready', () => {
    expect(computeStageInsets({ ...desktopBase, active: false })).toEqual(EMPTY_INSETS);
  });

  it('keeps the desktop bar, dock and transport gaps', () => {
    expect(computeStageInsets(desktopBase)).toEqual({ top: 97, right: 324, bottom: 80, left: 0 });
  });

  it('keeps the phone bar and tray gaps', () => {
    expect(computeStageInsets(mobileBase)).toEqual({ top: 101, right: 0, bottom: 104, left: 0 });
  });

  it('adds custom interface insets on top of the shared frame', () => {
    const extra: ViewInsets = { top: 12, right: 240, bottom: 180, left: 24 };
    expect(computeStageInsets(desktopBase, extra)).toEqual({
      top: 109,
      right: 564,
      bottom: 260,
      left: 24,
    });
  });

  it('does not add a desktop dock gap on phones', () => {
    const extra: ViewInsets = { top: 0, right: 0, bottom: 96, left: 0 };
    expect(computeStageInsets(mobileBase, extra)).toEqual({
      top: 101,
      right: 0,
      bottom: 200,
      left: 0,
    });
  });
});

describe('normalizeInsets', () => {
  it('replaces missing, negative and non-finite values with zero', () => {
    expect(
      normalizeInsets({ top: -10, right: Number.NaN, bottom: 20, left: Number.POSITIVE_INFINITY }),
    ).toEqual({ top: 0, right: 0, bottom: 20, left: 0 });
    expect(normalizeInsets(undefined)).toEqual(EMPTY_INSETS);
  });

  it('keeps finite positive values', () => {
    expect(normalizeInsets({ top: 12, right: 24, bottom: 36, left: 48 })).toEqual({
      top: 12,
      right: 24,
      bottom: 36,
      left: 48,
    });
  });
});

describe('sameInsets', () => {
  it('compares all four edges', () => {
    expect(sameInsets(EMPTY_INSETS, { top: 0, right: 0, bottom: 0, left: 0 })).toBe(true);
    expect(sameInsets(EMPTY_INSETS, { top: 0, right: 0, bottom: 1, left: 0 })).toBe(false);
  });
});
