import { definition } from './meta';
import type { FlockParams, PointerMode } from './model';

function controlNumber(id: string, fallback: number): number {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'range' ? control.default : fallback;
}

function controlChoice(id: string, fallback: PointerMode): PointerMode {
  const control = definition.controls.find((candidate) => candidate.id === id);
  if (control?.kind !== 'choice') return fallback;
  return control.default === 'food' || control.default === 'predator' ? control.default : fallback;
}

export function initialConfig(): { params: FlockParams; speed: number } {
  return {
    params: {
      separation: controlNumber('separation', 1.5),
      alignment: controlNumber('alignment', 1),
      cohesion: controlNumber('cohesion', 1.2),
      pointerMode: controlChoice('pointer', 'predator'),
    },
    speed: controlNumber('speed', 1),
  };
}
