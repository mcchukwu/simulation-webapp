import { definition } from './meta';

export interface OrbitParams {
  speed: number;
  direction: number;
}

function control(id: string) {
  return definition.controls.find((candidate) => candidate.id === id);
}

/** Reads the starting state from the control defaults, so the two cannot drift. */
export function defaultParams(): OrbitParams {
  const speed = control('speed');
  const direction = control('direction');
  return {
    speed: speed?.kind === 'range' ? speed.default : 6.8,
    direction: direction?.kind === 'range' ? direction.default : 0,
  };
}
