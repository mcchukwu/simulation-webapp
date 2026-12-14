export interface TiltableRotation {
  x: number;
  z: number;
}

/** A point in hero CSS pixels to normalised device coordinates (-1..1). */
export function normalisedPoint(
  rect: { width: number; height: number },
  x: number,
  y: number,
): [number, number] {
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  return [(x / width) * 2 - 1, -((y / height) * 2 - 1)];
}

/** Turns the disk like a held object; the vertical drag tilts it. */
export function applyDrag(rotation: TiltableRotation, dx: number, dy: number): void {
  rotation.z += dx * 0.004;
  rotation.x = Math.min(1.3, Math.max(0.35, rotation.x + dy * 0.003));
}
