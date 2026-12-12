/** A long frame is clamped to this many seconds before it is turned into steps. */
export const MAX_FRAME_DT = 0.25;

export interface AdvanceResult {
  /** Fixed steps to run this frame. */
  steps: number;
  /** Time carried into the next frame. */
  acc: number;
}

/**
 * Turns real frame time into fixed simulation steps.
 *
 * The accumulator never grows by more than MAX_FRAME_DT per call. When a frame
 * would need more than `maxSteps`, the cap wins and the backlog is dropped, so a
 * slow frame slows the simulation instead of spiralling.
 */
export function advance(
  acc: number,
  frameDt: number,
  fixedStep: number,
  maxSteps: number,
): AdvanceResult {
  if (!Number.isFinite(fixedStep) || fixedStep <= 0) {
    throw new RangeError('fixedStep must be a positive number');
  }
  if (!Number.isFinite(maxSteps) || maxSteps < 1) {
    throw new RangeError('maxSteps must be at least 1');
  }

  const safeAcc = Number.isFinite(acc) ? Math.max(acc, 0) : 0;
  const dt = Number.isFinite(frameDt) ? Math.min(Math.max(frameDt, 0), MAX_FRAME_DT) : 0;
  const total = safeAcc + dt;
  const steps = Math.floor(total / fixedStep);
  const stepLimit = Math.floor(maxSteps);

  if (steps > stepLimit) {
    return { steps: stepLimit, acc: 0 };
  }

  return { steps, acc: total - steps * fixedStep };
}
