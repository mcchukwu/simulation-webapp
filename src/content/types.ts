import type { ToneToken } from '../design/colours';
import type { AmbientProfile, SimulationDefinition } from '../engine/contract';

/** Everything a simulation folder declares except the scene itself. */
export type SimulationMetadata = Omit<SimulationDefinition, 'create'>;

export interface SimulationEntry extends SimulationMetadata {
  /** Category folder name, for example chaos. */
  category: string;
  /** Simulation folder name, for example lorenz. */
  slug: string;
  /** Loads index.ts, and three with it, only when the simulation is opened. */
  load(): Promise<SimulationDefinition>;
}

export interface Category {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  accent: ToneToken;
  ambient: AmbientProfile;
}
