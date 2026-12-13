import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  type LineBasicMaterial,
  LineSegments,
} from 'three';

export const TRAIL_CAPACITY = 4000;

export interface Trail {
  capacity: number;
  geometry: BufferGeometry;
  attribute: BufferAttribute;
  line: LineSegments;
  positions: Float32Array;
  head: number;
  filled: number;
  dirtyStart: number;
  dirtyLinks: number;
  dirtyWrapped: boolean;
}

export function createTrail(material: LineBasicMaterial, capacity = TRAIL_CAPACITY): Trail {
  const geometry = new BufferGeometry();
  const positions = new Float32Array(capacity * 2 * 2 * 3);
  const attribute = new BufferAttribute(positions, 3);
  attribute.setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  geometry.setDrawRange(0, 0);

  const line = new LineSegments(geometry, material);
  line.frustumCulled = false;

  return {
    capacity,
    geometry,
    attribute,
    line,
    positions,
    head: 0,
    filled: 0,
    dirtyStart: 0,
    dirtyLinks: 0,
    dirtyWrapped: false,
  };
}

/**
 * One link is written twice, once at its slot and once a whole ring later, so
 * the newest `visible` links always form one contiguous range for the GPU.
 */
export function appendLink(
  trail: Trail,
  fromX: number,
  fromY: number,
  fromZ: number,
  to: { x: number; y: number; z: number },
): void {
  const slot = trail.head * 6;
  const mirrored = (trail.head + trail.capacity) * 6;
  trail.positions[slot] = fromX;
  trail.positions[slot + 1] = fromY;
  trail.positions[slot + 2] = fromZ;
  trail.positions[slot + 3] = to.x;
  trail.positions[slot + 4] = to.y;
  trail.positions[slot + 5] = to.z;
  trail.positions[mirrored] = fromX;
  trail.positions[mirrored + 1] = fromY;
  trail.positions[mirrored + 2] = fromZ;
  trail.positions[mirrored + 3] = to.x;
  trail.positions[mirrored + 4] = to.y;
  trail.positions[mirrored + 5] = to.z;
  if (trail.dirtyLinks === 0) {
    trail.dirtyStart = slot;
  } else if (slot !== trail.dirtyStart + trail.dirtyLinks * 6) {
    trail.dirtyWrapped = true;
  }
  trail.dirtyLinks += 1;
  trail.head = (trail.head + 1) % trail.capacity;
  trail.filled = Math.min(trail.filled + 1, trail.capacity);
}

/**
 * Sends one range per ring copy for the links written since the last frame.
 * A wrap inside a frame falls back to the whole buffer.
 */
export function flushTrail(trail: Trail): void {
  if (trail.dirtyLinks === 0) return;

  const attribute = trail.attribute;
  if (trail.dirtyWrapped) {
    attribute.clearUpdateRanges();
  } else {
    const start = trail.dirtyStart;
    const count = trail.dirtyLinks * 6;
    attribute.addUpdateRange(start, count);
    attribute.addUpdateRange(start + trail.capacity * 6, count);
  }
  attribute.needsUpdate = true;
  trail.dirtyStart = 0;
  trail.dirtyLinks = 0;
  trail.dirtyWrapped = false;
}

/** The first render uploads the full buffer, so warm-up ranges would repeat it. */
export function discardTrailUpdates(trail: Trail): void {
  trail.attribute.clearUpdateRanges();
  trail.dirtyStart = 0;
  trail.dirtyLinks = 0;
  trail.dirtyWrapped = false;
}

export function showTail(trail: Trail, visible: number): void {
  const count = Math.min(Math.round(visible), trail.filled);
  const start = (trail.head - count + trail.capacity) % trail.capacity;
  trail.geometry.setDrawRange(start * 2, count * 2);
}
