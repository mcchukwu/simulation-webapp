import type { SimulationDefinition } from '../../../engine/contract';

export const definition = {
  meta: {
    slug: 'ripple-tank',
    title: 'Ripple tank',
    summary:
      'A shallow tank of lit water. Drop a stone, or open two slits and watch the waves add up behind the wall.',
    category: 'waves-and-light',
    difficulty: 'intermediate',
    about:
      'A ripple tank turns something invisible into something you can watch. The surface here is a heightfield: every point solves the two-dimensional wave equation, driven by a small source on the left. Circular waves spread, reflect off the walls and pass through each other. With the double slit in place, each gap acts as a new source and the two waves interfere, laying bright and dark fans of energy behind the wall. That is the same Huygens argument that explains diffraction, and the same arithmetic that describes sound, light and water.',
    howToPlay:
      'Drag to orbit the tank and scroll to zoom. Click the water to drop a stone. The source on the left drives a steady train of waves: change its wavelength or turn it off. Switch the barrier to the double slit to watch two gap sources interfere behind the wall.',
    assumptions: [
      'The surface is a heightfield on a square grid, so the physics is the 2D wave equation rather than the full motion of a fluid.',
      'Walls are one cell thick and perfectly reflecting; the rim absorbs, so open water behaves as if the tank were larger.',
      'Real water waves are dispersive: long waves travel faster. This model runs every wavelength at nearly the same speed; the coarsest grid slows its shortest waves by about 3%.',
    ],
  },
  controls: [
    {
      kind: 'range',
      id: 'speed',
      label: 'Wave speed',
      min: 0.8,
      max: 2.2,
      step: 0.1,
      default: 1.5,
    },
    {
      kind: 'range',
      id: 'wavelength',
      label: 'Wavelength',
      min: 1.3,
      max: 2,
      step: 0.1,
      default: 1.4,
    },
    {
      kind: 'range',
      id: 'damping',
      label: 'Damping',
      min: 0.01,
      max: 0.3,
      step: 0.01,
      default: 0.1,
    },
    { kind: 'toggle', id: 'source', label: 'Source', default: true },
    {
      kind: 'choice',
      id: 'barrier',
      label: 'Barrier',
      options: [
        { value: 'open', label: 'Open water' },
        { value: 'double', label: 'Double slit' },
      ],
      default: 'open',
    },
  ],
  presets: [
    {
      id: 'open-water',
      label: 'Open water',
      params: {
        speed: 1.5,
        wavelength: 1.4,
        damping: 0.12,
        source: true,
        barrier: 'open',
      },
    },
    {
      id: 'double-slit',
      label: 'Double slit',
      params: {
        speed: 1.5,
        wavelength: 1.3,
        damping: 0.08,
        source: true,
        barrier: 'double',
      },
    },
    {
      id: 'still-water',
      label: 'Still water',
      params: {
        speed: 1.5,
        wavelength: 1.4,
        damping: 0.25,
        source: false,
        barrier: 'open',
      },
    },
  ],
  ambient: 'water',
} satisfies Omit<SimulationDefinition, 'create'>;
