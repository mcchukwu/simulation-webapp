import { START_RADIUS } from './tuning';

export const FRAMING_FOV = 50;

/** The seeded ball must fit before the flock contracts, with room to turn. */
export function framingRadius(aspect: number): number {
  return START_RADIUS + (aspect < 1 ? 4 : 3);
}

/** Distance at which a sphere of this radius fits the narrower field of view. */
export function framingDistance(fovDegrees: number, aspect: number, radius: number): number {
  const vertical = (fovDegrees * Math.PI) / 360;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return radius / Math.sin(Math.min(vertical, horizontal));
}
