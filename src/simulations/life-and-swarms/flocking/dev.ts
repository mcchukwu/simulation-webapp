export interface FlockDevSnapshot {
  order: number;
  spread: number;
  birds: number;
  startles: number;
  pulses: number;
}

export interface FlockDevGetters {
  getOrder(): number;
  getSpread(): number;
  getBirds(): number;
  getStartles(): number;
  getPulses(): number;
}

interface FlockDevWindow extends Window {
  __flocking?: { snapshot(): FlockDevSnapshot };
}

export function attachDevSnapshot(getters: FlockDevGetters): () => void {
  const devWindow = window as FlockDevWindow;
  const handle = {
    snapshot(): FlockDevSnapshot {
      return {
        order: getters.getOrder(),
        spread: getters.getSpread(),
        birds: getters.getBirds(),
        startles: getters.getStartles(),
        pulses: getters.getPulses(),
      };
    },
  };
  devWindow.__flocking = handle;
  return () => {
    if (devWindow.__flocking === handle) delete devWindow.__flocking;
  };
}
