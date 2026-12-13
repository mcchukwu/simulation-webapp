import type { SimulationDefinition } from '../../../engine/contract';

export const definition = {
  meta: {
    slug: 'lorenz',
    title: 'Lorenz attractor',
    summary:
      'Six paths that begin a thousandth apart, then split into two swirling wings. Chaos you can watch.',
    category: 'chaos',
    difficulty: 'intermediate',
    about:
      'The Lorenz system is three simple equations for a fluid being warmed from below. It has no randomness, yet it never repeats. Trajectories are drawn toward two points, then thrown to the other wing before they settle, which is why weather cannot be forecast far ahead.',
    howToPlay:
      'Drag to orbit and scroll to zoom. Change sigma and rho to move the system between a steady point and chaos; shorten the trail to see where each path is going now.',
    assumptions: [
      'This is an idealised fluid model, not a weather forecast.',
      'RK4 integration with substeps of at most 1/120 s is accurate enough for the picture, not for research.',
      'The bundle starts one thousandth apart in z; real uncertainty would be spread wider.',
    ],
  },
  controls: [
    { kind: 'range', id: 'sigma', label: 'Sigma', min: 1, max: 20, step: 0.1, default: 10 },
    { kind: 'range', id: 'rho', label: 'Rho', min: 0.5, max: 60, step: 0.5, default: 28 },
    { kind: 'range', id: 'beta', label: 'Beta', min: 1, max: 5, step: 0.01, default: 2.67 },
    {
      kind: 'range',
      id: 'trail',
      label: 'Trail length',
      min: 200,
      max: 4000,
      step: 100,
      default: 1800,
    },
    { kind: 'range', id: 'speed', label: 'Speed', min: 0.2, max: 4, step: 0.1, default: 1 },
  ],
  presets: [
    {
      id: 'classic',
      label: 'Classic',
      params: { sigma: 10, rho: 28, beta: 2.67, trail: 1800, speed: 1 },
    },
    {
      id: 'settling-point',
      label: 'Settling point',
      params: { sigma: 10, rho: 0.5, beta: 2.67, trail: 800, speed: 1 },
    },
    {
      id: 'slow-trace',
      label: 'Slow trace',
      params: { sigma: 10, rho: 28, beta: 2.67, trail: 4000, speed: 0.3 },
    },
    {
      id: 'fast-trace',
      label: 'Fast trace',
      params: { sigma: 10, rho: 28, beta: 2.67, trail: 1200, speed: 4 },
    },
  ],
  ambient: 'space',
} satisfies Omit<SimulationDefinition, 'create'>;
