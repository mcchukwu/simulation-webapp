import { describe, expect, it } from 'vitest';
import { MAX_RENDER_PIXELS, pixelRatioFor } from './budget';

describe('pixelRatioFor', () => {
  it('uses the requested ratio when the screen fits the budget', () => {
    expect(pixelRatioFor(1920, 1080, 1)).toBe(1);
    expect(pixelRatioFor(1280, 720, 1.5)).toBe(1.5);
  });

  it('lowers the ratio on a 1080p screen at double density', () => {
    expect(pixelRatioFor(1920, 1080, 2)).toBeCloseTo(1.098, 3);
  });

  it('lowers the ratio on a 1440p screen below one', () => {
    expect(pixelRatioFor(2560, 1440, 2)).toBeCloseTo(0.8235, 4);
  });

  it('lowers the ratio on a 4K screen well below one', () => {
    expect(pixelRatioFor(3840, 2160, 2)).toBeCloseTo(0.549, 3);
  });

  it('keeps a phone at high density under the budget', () => {
    expect(pixelRatioFor(390, 844, 3)).toBeCloseTo(2.756, 3);
  });

  it('never renders more than the pixel budget', () => {
    const screens = [
      [1920, 1080, 2],
      [2560, 1440, 2],
      [3840, 2160, 2],
      [390, 844, 3],
      [3440, 1440, 2],
    ] as const;

    for (const [width, height, requested] of screens) {
      const ratio = pixelRatioFor(width, height, requested);
      expect(width * height * ratio * ratio).toBeLessThanOrEqual(MAX_RENDER_PIXELS + 1);
    }
  });

  it('rejects a screen with no area', () => {
    expect(() => pixelRatioFor(0, 1080, 1)).toThrow(RangeError);
    expect(() => pixelRatioFor(1920, 0, 1)).toThrow(RangeError);
  });

  it('rejects a requested ratio of zero or less', () => {
    expect(() => pixelRatioFor(1920, 1080, 0)).toThrow(RangeError);
    expect(() => pixelRatioFor(1920, 1080, -1)).toThrow(RangeError);
  });
});
