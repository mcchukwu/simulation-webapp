export interface FlockDevSnapshot {
  order: number;
  spread: number;
  birds: number;
  startles: number;
  pulses: number;
  pointer: { x: number; y: number; z: number } | null;
}

export interface FlockDevGetters {
  getOrder(): number;
  getSpread(): number;
  getBirds(): number;
  getStartles(): number;
  getPulses(): number;
  getPointer(): { x: number; y: number; z: number } | null;
}

interface FlockDevWindow extends Window {
  __flocking?: { snapshot(): FlockDevSnapshot };
}

export function attachDevSnapshot(getters: FlockDevGetters): () => void {
  const devWindow = window as FlockDevWindow;
  const handle = {
    snapshot(): FlockDevSnapshot {
      const pointer = getters.getPointer();
      return {
        order: getters.getOrder(),
        spread: getters.getSpread(),
        birds: getters.getBirds(),
        startles: getters.getStartles(),
        pulses: getters.getPulses(),
        pointer: pointer === null ? null : { x: pointer.x, y: pointer.y, z: pointer.z },
      };
    },
  };
  devWindow.__flocking = handle;
  return () => {
    if (devWindow.__flocking === handle) delete devWindow.__flocking;
  };
}
