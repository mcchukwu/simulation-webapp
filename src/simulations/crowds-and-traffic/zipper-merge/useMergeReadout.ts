import type { SimulationRead } from '../../../engine/contract';
import { useSimulationReadout } from '../../../playground/useSimulationReadout';
import { readMergeSnapshot } from './readout';

export function useMergeReadout(read: () => SimulationRead) {
  const snapshot = useSimulationReadout(read, { hz: 8 });
  return {
    ...readMergeSnapshot(() => snapshot),
    live: typeof snapshot.mergeAt === 'number',
  };
}
