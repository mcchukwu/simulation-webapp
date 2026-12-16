import type { Preset, SimulationDefinition } from '../../../engine/contract';

const presets: Preset[] = [
  {
    id: 'circular',
    label: 'Circular',
    params: { speed: 6.8, direction: 0 },
  },
  {
    id: 'ellipse',
    label: 'Ellipse',
    params: { speed: 6.35, direction: 0 },
  },
  {
    id: 'escape',
    label: 'Escape',
    params: { speed: 9.8, direction: 0 },
  },
];

export const definition = {
  meta: {
    slug: 'orbit-sandbox',
    title: 'Orbit sandbox',
    summary:
      'Fire a cannon from Earth and watch gravity decide: fall back, circle forever, or escape into deep space.',
    category: 'gravity-and-space',
    difficulty: 'beginner',
    about:
      'Throw something sideways fast enough and it falls towards the horizon at the same rate the ground curves away. That endless fall is an orbit. Too slow and the path bends back into Earth; at the circular speed it closes into a loop; a little less and the loop stretches into an ellipse; at the escape speed or beyond the shot never returns. The cannon lets you feel the one number that decides which path you get.',
    howToPlay:
      'Drag from the cannon to aim and fire; the dashed line shows where that shot will go. Drag anywhere else to orbit the view, then click and scroll to zoom. Or set launch speed and direction and press Launch. Try the Circular, Ellipse and Escape presets, and press Reset to fire the current settings again.',
    assumptions: [
      "Earth is a fixed point mass and the shot has no mass of its own: the two-body problem in one plane, without air, other bodies or Earth's spin.",
      "Distances and speeds use Earth's radius and GM (6371 km and 398600 km3/s2), so the readouts are Earth-like, while time runs about 600 times faster.",
      'A shot stops when it meets the surface. The dashed preview integrates the same model from the cannon.',
    ],
  },
  controls: [
    {
      kind: 'range',
      id: 'speed',
      label: 'Launch speed',
      min: 4,
      max: 11.5,
      step: 0.05,
      default: 6.8,
      unit: 'km/s',
    },
    {
      kind: 'range',
      id: 'direction',
      label: 'Direction',
      min: -180,
      max: 180,
      step: 5,
      default: 0,
      unit: '°',
    },
  ],
  presets,
  ambient: 'space',
} satisfies Omit<SimulationDefinition, 'create'>;
