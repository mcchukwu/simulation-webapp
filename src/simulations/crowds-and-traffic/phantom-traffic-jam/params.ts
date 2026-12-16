import type { TrafficParams } from './model';
import { definition } from './meta';

/** The loop runs three times faster than wall-clock time so jams are easy to watch. */
export const TIME_SCALE = 3;

function control(id: string) {
  return definition.controls.find((candidate) => candidate.id === id);
}

export function defaultParams(): TrafficParams {
  const density = control('density');
  const followingGap = control('followingGap');
  const reactionTime = control('reactionTime');
  return {
    density: density?.kind === 'range' ? density.default : 24,
    followingGap: followingGap?.kind === 'range' ? followingGap.default : 10,
    reactionTime: reactionTime?.kind === 'range' ? reactionTime.default : 0.8,
  };
}
