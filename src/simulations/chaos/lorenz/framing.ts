export const FRAMING_FOV = 45;
export const NARROW_RADIUS = 36;
export const WIDE_RADIUS = 28;

/** Tablets and square windows get the wider sphere; wide desktops keep the closer frame. */
export const NARROW_ASPECT_LIMIT = 1.5;

export function framingRadius(aspect: number): number {
  return aspect < NARROW_ASPECT_LIMIT ? NARROW_RADIUS : WIDE_RADIUS;
}

/** Distance at which a sphere fits the narrower field of view. */
export function framingDistance(fovDegrees: number, aspect: number, radius: number): number {
  const vertical = (fovDegrees * Math.PI) / 360;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return radius / Math.sin(Math.min(vertical, horizontal));
}
