import { describe, expect, it } from 'vitest';
import { DynamicDrawUsage, LineBasicMaterial } from 'three';
import { appendLink, createTrail, discardTrailUpdates, flushTrail, showTail } from './trail';

function drawnVertices(trail: ReturnType<typeof createTrail>): number[] {
  const { start, count } = trail.geometry.drawRange;
  const first = start * 3;
  const end = first + count * 3;
  return Array.from(trail.positions.slice(first, end));
}

describe('trail ring buffer', () => {
  const material = new LineBasicMaterial();

  it('keeps the newest links in drawing order after the ring wraps', () => {
    const trail = createTrail(material, 4);
    for (let link = 0; link < 6; link += 1) {
      appendLink(trail, link, 0, 0, { x: link, y: 1, z: 0 });
    }

    showTail(trail, 3);

    expect(trail.filled).toBe(4);
    expect(trail.geometry.drawRange.count).toBe(6);
    expect(drawnVertices(trail)).toEqual([3, 0, 0, 3, 1, 0, 4, 0, 0, 4, 1, 0, 5, 0, 0, 5, 1, 0]);
  });

  it('draws only the links that exist before the ring is full', () => {
    const trail = createTrail(material, 4);
    appendLink(trail, 0, 0, 0, { x: 0, y: 1, z: 0 });
    appendLink(trail, 1, 0, 0, { x: 1, y: 1, z: 0 });

    showTail(trail, 4);

    expect(trail.geometry.drawRange).toEqual({ start: 0, count: 4 });
    expect(drawnVertices(trail)).toEqual([0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0]);
  });

  it('draws nothing when no link has been written', () => {
    const trail = createTrail(material, 4);
    showTail(trail, 4);

    expect(trail.geometry.drawRange.count).toBe(0);
  });

  it('flushes one range per ring copy for the links written since the last frame', () => {
    const trail = createTrail(material, 4);
    expect(trail.attribute.usage).toBe(DynamicDrawUsage);

    const version = trail.attribute.version;
    appendLink(trail, 1, 2, 3, { x: 4, y: 5, z: 6 });
    appendLink(trail, 7, 8, 9, { x: 10, y: 11, z: 12 });

    expect(trail.attribute.updateRanges).toEqual([]);
    flushTrail(trail);

    expect(trail.attribute.version).toBeGreaterThan(version);
    expect(trail.attribute.updateRanges).toEqual([
      { start: 0, count: 12 },
      { start: 24, count: 12 },
    ]);

    const flushed = trail.attribute.version;
    flushTrail(trail);
    expect(trail.attribute.version).toBe(flushed);
  });

  it('clears the ranges when the ring wraps inside one frame', () => {
    const trail = createTrail(material, 4);
    for (let link = 0; link < 5; link += 1) {
      appendLink(trail, link, 0, 0, { x: link, y: 1, z: 0 });
    }

    flushTrail(trail);

    expect(trail.attribute.version).toBeGreaterThan(0);
    expect(trail.attribute.updateRanges).toEqual([]);
  });

  it('drops the initial warm-up ranges so the first upload is not repeated', () => {
    const trail = createTrail(material, 4);
    appendLink(trail, 0, 0, 0, { x: 0, y: 1, z: 0 });
    appendLink(trail, 1, 0, 0, { x: 1, y: 1, z: 0 });

    discardTrailUpdates(trail);
    flushTrail(trail);

    expect(trail.attribute.updateRanges).toEqual([]);
    expect(trail.attribute.version).toBe(0);
  });
});
