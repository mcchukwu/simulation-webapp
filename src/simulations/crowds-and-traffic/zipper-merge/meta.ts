import type { Preset, SimulationDefinition } from '../../../engine/contract';

const presets: Preset[] = [
  {
    id: 'zipper',
    label: 'Zipper merge',
    params: { flow: 48, mergeAt: 100, takeTurns: true },
  },
  {
    id: 'early',
    label: 'Merge early',
    params: { flow: 48, mergeAt: 5, takeTurns: true },
  },
  {
    id: 'free-for-all',
    label: 'Free-for-all',
    params: { flow: 48, mergeAt: 100, takeTurns: false },
  },
];

export const definition = {
  meta: {
    slug: 'zipper-merge',
    title: 'Zipper merge',
    summary:
      'One lane closes ahead. Move the cones, wave a car in, and see which merge keeps the road moving.',
    category: 'crowds-and-traffic',
    difficulty: 'beginner',
    about:
      'Two lanes of traffic have to become one lane. If drivers dive in wherever they can, someone gets cut off, brakes hard, and the stop-and-go ripple slows everything behind them. If the cones move to the end of the closed lane and drivers take turns, both lanes carry cars almost to the taper and the merge stays smooth. Same demand, same road, different rule.',
    howToPlay:
      'Drag the glowing ring on the road to move the cones. Tap a car in the closing lane, or the car behind it, to wave it in. Watch the road sign: flow, delay and conflicts answer to where drivers merge and whether they take turns. Try the Zipper merge, Merge early and Free-for-all presets.',
    assumptions: [
      'This is a two-lane car-following model with a simple gap-acceptance rule and a closing lane. It is not a calibrated traffic engineering package.',
      'Distances, speeds and time are compressed so the merge is easy to watch; cars are about 4.5 m long and the road runs about 120 m.',
      'Take turns means open-lane drivers ease off to leave a gap for the next merging car. It is a behaviour you can switch on, not a law the model enforces.',
      'Speech bubbles and horns only observe merge events and never change the traffic. They are capped and rate limited, and stay silent until audio has started.',
    ],
  },
  controls: [
    {
      kind: 'range',
      id: 'flow',
      label: 'Traffic flow',
      min: 30,
      max: 54,
      step: 2,
      default: 48,
      unit: 'cars/min',
    },
    {
      kind: 'range',
      id: 'mergeAt',
      label: 'Merge point',
      min: 0,
      max: 100,
      step: 5,
      default: 100,
      unit: '%',
    },
    {
      kind: 'toggle',
      id: 'takeTurns',
      label: 'Take turns',
      default: true,
    },
  ],
  presets,
  ambient: 'wind',
  fixedStep: 1 / 60,
} satisfies Omit<SimulationDefinition, 'create'>;
