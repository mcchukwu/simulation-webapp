import { describe, expect, it } from 'vitest';
import { DynamicDrawUsage, LineBasicMaterial, type BufferAttribute } from 'three';
import { appendLink, createTrail, showTail } from './trail';

function drawnVertices(trail: ReturnType<typeof createTrail>): number[] {
  const { start, count } = trail.geometry.drawRange;
  const first = start * 3;
  const end = first + count * 3;
  return Array.from(trail.positions.slice(first, end));
}

type UpdateRange = { start: number; count: number };

/** three merges overlapping and adjacent windows in WebGLAttributes before upload. */
function uploadRanges(attribute: BufferAttribute): UpdateRange[] {
  const ranges = attribute.updateRanges.map(({ start, count }) => ({ start, count }));
  ranges.sort((a, b) => a.start - b.start);

  const merged: UpdateRange[] = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.start + previous.count + 1) {
      previous.count = Math.max(previous.count, range.start + range.count - previous.start);
    } else {
      merged.push(range);
    }
  }
  return merged;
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

  it('records one window per ring copy and lets three merge them for upload', () => {
    const trail = createTrail(material, 4);
    expect(trail.attribute.usage).toBe(DynamicDrawUsage);
    const version = trail.attribute.version;

    appendLink(trail, 1, 2, 3, { x: 4, y: 5, z: 6 });
    appendLink(trail, 7, 8, 9, { x: 10, y: 11, z: 12 });

    expect(trail.attribute.updateRanges).toEqual([
      { start: 0, count: 6 },
      { start: 24, count: 6 },
      { start: 6, count: 6 },
      { start: 30, count: 6 },
    ]);
    expect(trail.attribute.version).toBeGreaterThan(version);
    expect(uploadRanges(trail.attribute)).toEqual([
      { start: 0, count: 12 },
      { start: 24, count: 12 },
    ]);
  });

  it('uploads only the written windows when the ring wraps inside a frame', () => {
    const trail = createTrail(material, 8);
    for (let link = 0; link < 6; link += 1) {
      appendLink(trail, link, 0, 0, { x: link, y: 1, z: 0 });
    }

    // The renderer clears the windows after every upload.
    trail.attribute.clearUpdateRanges();
    for (let link = 6; link < 10; link += 1) {
      appendLink(trail, link, 0, 0, { x: link, y: 1, z: 0 });
    }

    const ranges = uploadRanges(trail.attribute);

    expect(ranges).toEqual([
      { start: 0, count: 12 },
      { start: 36, count: 24 },
      { start: 84, count: 12 },
    ]);
    expect(ranges.reduce((total, range) => total + range.count, 0)).toBeLessThan(8 * 12);
  });

  it('keeps the buffer marked for upload after the warm-up windows are cleared', () => {
    const trail = createTrail(material, 4);
    appendLink(trail, 0, 0, 0, { x: 0, y: 1, z: 0 });
    appendLink(trail, 1, 0, 0, { x: 1, y: 1, z: 0 });
    expect(trail.attribute.updateRanges).toHaveLength(4);

    trail.attribute.clearUpdateRanges();

    expect(trail.attribute.updateRanges).toEqual([]);
    expect(trail.attribute.version).toBeGreaterThan(0);
  });
});
