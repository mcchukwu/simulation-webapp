import {
  meanSpeed,
  regime,
  spread,
  type LorenzParams,
  type LorenzRegime,
  type Vec3,
} from './model';

export interface LorenzDevSnapshot {
  spread: number;
  flow: number;
  regime: LorenzRegime;
  wings: number;
  seed: number;
}

interface LorenzDevWindow extends Window {
  __lorenz?: { snapshot(): LorenzDevSnapshot };
}

export function attachDevSnapshot(
  getPoints: () => readonly Vec3[],
  getParams: () => LorenzParams,
  getWings: () => number,
  getSeed: () => number,
): () => void {
  const devWindow = window as LorenzDevWindow;
  const handle = {
    snapshot(): LorenzDevSnapshot {
      const points = getPoints();
      const params = getParams();
      return {
        spread: spread(points),
        flow: meanSpeed(points, params),
        regime: regime(params),
        wings: getWings(),
        seed: getSeed(),
      };
    },
  };
  devWindow.__lorenz = handle;
  return () => {
    if (devWindow.__lorenz === handle) delete devWindow.__lorenz;
  };
}
