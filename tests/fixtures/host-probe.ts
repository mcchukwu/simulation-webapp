import type { SimulationDefinition } from '../../src/engine/contract';
import { mount } from '../../src/engine/host';

interface ProbeOptions {
  width: number;
  height: number;
  padding: string;
}

interface ProbeResult {
  canvasWidth: number;
  canvasHeight: number;
  bufferWidth: number;
  bufferHeight: number;
  stageWidth: number;
  stageHeight: number;
}

const definition: SimulationDefinition = {
  meta: {
    slug: 'probe',
    title: 'Probe',
    summary: 'Engine host sizing probe',
    category: 'test',
    difficulty: 'beginner',
  },
  controls: [],
  create() {
    return {
      update() {},
      setParam() {},
      reset() {},
      dispose() {},
    };
  },
};

declare global {
  interface Window {
    __probeHost: (options: ProbeOptions) => Promise<ProbeResult>;
  }
}

window.__probeHost = async ({ width, height, padding }) => {
  const root = document.getElementById('root');
  if (!root) throw new Error('missing root');

  const stage = document.createElement('div');
  stage.style.width = `${width}px`;
  stage.style.height = `${height}px`;
  stage.style.padding = padding;
  stage.style.boxSizing = 'border-box';
  root.append(stage);

  await mount(stage, definition);

  const canvas = stage.querySelector('canvas');
  if (!canvas) throw new Error('missing canvas');
  const rect = canvas.getBoundingClientRect();

  return {
    canvasWidth: rect.width,
    canvasHeight: rect.height,
    bufferWidth: canvas.width,
    bufferHeight: canvas.height,
    stageWidth: stage.clientWidth,
    stageHeight: stage.clientHeight,
  };
};
