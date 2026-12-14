import { definition } from './meta';

export type BarrierChoice = 'open' | 'double';

export interface RippleParams {
  speed: number;
  wavelength: number;
  damping: number;
  source: boolean;
  barrier: BarrierChoice;
}

function control(id: string) {
  return definition.controls.find((candidate) => candidate.id === id);
}

/** Reads the starting state from the control defaults, so the two cannot drift. */
export function defaultParams(): RippleParams {
  const speed = control('speed');
  const wavelength = control('wavelength');
  const damping = control('damping');
  const source = control('source');
  const barrier = control('barrier');

  return {
    speed: speed?.kind === 'range' ? speed.default : 1.5,
    wavelength: wavelength?.kind === 'range' ? wavelength.default : 1.4,
    damping: damping?.kind === 'range' ? damping.default : 0.1,
    source: source?.kind === 'toggle' ? source.default : true,
    barrier: barrier?.kind === 'choice' && barrier.default === 'double' ? 'double' : 'open',
  };
}
