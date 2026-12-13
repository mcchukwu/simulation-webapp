import { describe, expect, it } from 'vitest';
import { viewOffsetFor, type ViewInsets } from './viewInsets';

const none: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

describe('viewOffsetFor', () => {
  it('leaves the camera centred when there are no overlays', () => {
    expect(viewOffsetFor(1280, 800, none)).toEqual({ x: 0, y: 0 });
  });

  it('shifts the subject left by half a right dock', () => {
    expect(viewOffsetFor(1280, 800, { ...none, right: 320 })).toEqual({ x: 160, y: 0 });
  });

  it('shifts the subject up by half a bottom sheet', () => {
    expect(viewOffsetFor(390, 844, { ...none, bottom: 72 })).toEqual({ x: 0, y: 36 });
  });

  it('combines all four insets', () => {
    expect(viewOffsetFor(1000, 800, { top: 80, right: 300, bottom: 120, left: 20 })).toEqual({
      x: 140,
      y: 20,
    });
  });

  it('treats negative and non-finite insets as zero', () => {
    expect(viewOffsetFor(1000, 800, { top: -10, right: 200, bottom: NaN, left: Infinity })).toEqual(
      { x: 100, y: 0 },
    );
  });

  it('drops a shift on an axis with no free space', () => {
    expect(viewOffsetFor(320, 600, { top: 0, right: 160, bottom: 80, left: 160 })).toEqual({
      x: 0,
      y: 40,
    });
    expect(viewOffsetFor(800, 400, { top: 200, right: 300, bottom: 200, left: 0 })).toEqual({
      x: 150,
      y: 0,
    });
  });

  it('does not shift a canvas without a usable size', () => {
    expect(viewOffsetFor(0, 800, { ...none, right: 320 })).toEqual({ x: 0, y: 0 });
    expect(viewOffsetFor(1280, Number.NaN, { ...none, bottom: 72 })).toEqual({ x: 0, y: 0 });
  });

  it('keeps fractional insets', () => {
    expect(viewOffsetFor(1280, 800, { ...none, right: 320.5 })).toEqual({ x: 160.25, y: 0 });
  });
});
