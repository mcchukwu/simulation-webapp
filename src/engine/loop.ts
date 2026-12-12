/** A long frame is clamped to this many seconds before it is turned into steps. */
export const MAX_FRAME_DT = 0.25;

/** The step used when a simulation does not ask for one. */
export const DEFAULT_FIXED_STEP = 1 / 60;

/** The smallest step the host will run. Anything smaller turns one long frame into thousands of updates. */
export const MIN_FIXED_STEP = 1 / 1000;

/**
 * Returns a usable fixed step: at least one millisecond. Missing, non-finite
 * and non-positive values fall back to the default.
 */
export function resolveFixedStep(fixedStep: number | undefined): number {
  if (fixedStep === undefined || !Number.isFinite(fixedStep) || fixedStep <= 0) {
    return DEFAULT_FIXED_STEP;
  }
  return Math.max(fixedStep, MIN_FIXED_STEP);
}

/** The most fixed steps one frame may run, after the frame time is clamped. */
export function maxStepsFor(fixedStep: number): number {
  return Math.max(1, Math.round(MAX_FRAME_DT / fixedStep));
}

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
