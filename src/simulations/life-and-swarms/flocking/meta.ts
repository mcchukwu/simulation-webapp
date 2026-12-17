import type { SimulationDefinition } from '../../../engine/contract';

export const definition = {
  meta: {
    slug: 'flocking',
    title: 'Flocking',
    summary:
      'Fifteen hundred birds with three local rules and no leader. The whole flock turns, folds and scatters as one.',
    category: 'life-and-swarms',
    difficulty: 'beginner',
    about:
      'Each bird follows three rules: keep a little space from its neighbours, match their direction, and drift toward the middle of the group. No bird sees the whole flock, yet the group moves as if it had a plan. Craig Reynolds described these agents as boids in 1987; the same rules describe schools of fish, swarms of insects and flocks of starlings.',
    howToPlay:
      'Drag to orbit, or use two fingers on touch. Move the pointer over the flock: in predator mode the birds scatter away from it, in food mode they gather around it. On touch, one finger guides the pointer. Press Startle to scatter the flock. Use the weights to make it tight, loose or divided.',
    assumptions: [
      'Each bird sees only neighbours within eight units, capped at thirty-two, so the flock is shaped by local information.',
      'The world is a soft sphere: the edge turns birds back instead of stopping them dead.',
      'These are behavioural rules, not aerodynamics. Real starlings also respond to distance, rank and hunger.',
    ],
  },
  controls: [
    {
      kind: 'range',
      id: 'separation',
      label: 'Separation',
      min: 0,
      max: 5,
      step: 0.1,
      default: 1.5,
    },
    { kind: 'range', id: 'alignment', label: 'Alignment', min: 0, max: 5, step: 0.1, default: 1 },
    { kind: 'range', id: 'cohesion', label: 'Cohesion', min: 0, max: 5, step: 0.1, default: 1.2 },
    { kind: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 2, step: 0.1, default: 1 },
    {
      kind: 'choice',
      id: 'pointer',
      label: 'Pointer',
      options: [
        { value: 'predator', label: 'Predator' },
        { value: 'food', label: 'Food' },
      ],
      default: 'predator',
    },
  ],
  presets: [
    {
      id: 'murmuration',
      label: 'Murmuration',
      params: {
        separation: 1.2,
        alignment: 1.6,
        cohesion: 2.2,
        speed: 1,
        pointer: 'predator',
      },
    },
    {
      id: 'loose-drift',
      label: 'Loose drift',
      params: {
        separation: 2,
        alignment: 0.6,
        cohesion: 0,
        speed: 0.7,
        pointer: 'predator',
      },
    },
    {
      id: 'panic',
      label: 'Panic',
      params: {
        separation: 4,
        alignment: 1,
        cohesion: 0.5,
        speed: 1.6,
        pointer: 'predator',
      },
    },
    {
      id: 'feeding',
      label: 'Feeding',
      params: {
        separation: 1,
        alignment: 0.8,
        cohesion: 1.8,
        speed: 0.8,
        pointer: 'food',
      },
    },
  ],
  ambient: 'swarm',
} satisfies Omit<SimulationDefinition, 'create'>;
