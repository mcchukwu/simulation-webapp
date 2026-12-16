import type { SimulationDefinition } from '../../../engine/contract';

export const definition = {
  meta: {
    slug: 'phantom-traffic-jam',
    title: 'Phantom traffic jam',
    summary:
      'One driver taps the brakes on a smooth loop, and a jam grows out of nothing, drifting backwards while every car moves forwards.',
    category: 'crowds-and-traffic',
    difficulty: 'beginner',
    about:
      'Nobody crashes and no lane closes, yet a stop-and-go wave appears. Each driver only tries to hold a comfortable gap and speed. When one slows a little, the driver behind must slow too, often harder, and the delay ripples around the loop as a jam that travels backwards against the traffic. The cluster of slow cars is the wave; the cars themselves still move forwards.',
    howToPlay:
      'Click or tap a car to make it brake. Drivers behind honk and complain as the slow cluster travels backwards around the loop while every car moves forwards. Change density, following gap or reaction time to see when a jam survives, and try the presets. Use Brake a car for the same action from the keyboard.',
    assumptions: [
      'This is a single-lane optimal velocity model on a 400 m closed loop. Cars stay in order and never change lanes.',
      'Distances and speeds are illustrative: the loop is short and time runs three times faster so the wave is easy to watch.',
      'Each driver responds to the gap ahead through one reaction time, without anticipating or seeing further than the next car.',
      'Speech bubbles and horns are flavour on top of the physics: they only observe hard braking and slow clusters, are capped and rate limited, and never change the model.',
    ],
  },
  controls: [
    {
      kind: 'range',
      id: 'density',
      label: 'Density',
      min: 12,
      max: 30,
      step: 1,
      default: 24,
      unit: 'cars',
    },
    {
      kind: 'range',
      id: 'followingGap',
      label: 'Following gap',
      min: 6,
      max: 18,
      step: 1,
      default: 10,
      unit: 'm',
    },
    {
      kind: 'range',
      id: 'reactionTime',
      label: 'Reaction time',
      min: 0.2,
      max: 1.4,
      step: 0.05,
      default: 0.8,
      unit: 's',
    },
  ],
  presets: [
    {
      id: 'smooth-flow',
      label: 'Smooth flow',
      params: { density: 14, followingGap: 10, reactionTime: 0.3 },
    },
    {
      id: 'rush-hour',
      label: 'Rush hour',
      params: { density: 30, followingGap: 10, reactionTime: 1.0 },
    },
    {
      id: 'one-brake-tap',
      label: 'One brake tap',
      params: { density: 24, followingGap: 10, reactionTime: 0.8 },
    },
  ],
  ambient: 'wind',
  fixedStep: 1 / 120,
} satisfies Omit<SimulationDefinition, 'create'>;
