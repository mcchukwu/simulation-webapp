import type { SimContext, SimulationDefinition } from '../../src/engine/contract';
import { mount } from '../../src/engine/host';
import type { ProbeSnapshot, ProbeWindow, ResizeCall } from './probe-types';

const definition: SimulationDefinition = {
  meta: {
    slug: 'probe',
    title: 'Probe',
    summary: 'Engine host sizing probe',
    category: 'test',
    difficulty: 'beginner',
  },
  controls: [],
  create(ctx) {
    currentContext = ctx;
    return {
      update() {},
      setParam() {},
      reset() {},
      resize(width, height) {
        resizes.push({ width, height, cameraAspect: ctx.camera.aspect });
      },
      dispose() {},
    };
  },
};

let currentStage: HTMLDivElement | null = null;
let currentContext: SimContext | null = null;
let resizes: ResizeCall[] = [];

function snapshot(): ProbeSnapshot {
  if (!currentStage || !currentContext) throw new Error('no probe mounted');

  const canvas = currentStage.querySelector('canvas');
  if (!canvas) throw new Error('missing canvas');
  const rect = canvas.getBoundingClientRect();

  return {
    width: currentContext.width,
    height: currentContext.height,
    cameraAspect: currentContext.camera.aspect,
    canvasWidth: rect.width,
    canvasHeight: rect.height,
    bufferWidth: canvas.width,
    bufferHeight: canvas.height,
    stageWidth: currentStage.clientWidth,
    stageHeight: currentStage.clientHeight,
    resizes: resizes.map((call) => ({ ...call })),
  };
}

const probeWindow = window as unknown as ProbeWindow;

probeWindow.__probeHost = async ({ width, height, padding }) => {
  const root = document.getElementById('root');
  if (!root) throw new Error('missing root');

  const stage = document.createElement('div');
  stage.style.width = `${width}px`;
  stage.style.height = `${height}px`;
  stage.style.padding = padding;
  stage.style.boxSizing = 'border-box';
  root.append(stage);

  currentStage = stage;
  currentContext = null;
  resizes = [];

  await mount(stage, definition);
  return snapshot();
};

probeWindow.__probeSnapshot = snapshot;

probeWindow.__probeResize = (width, height) => {
  if (!currentStage) throw new Error('no probe mounted');
  currentStage.style.width = `${width}px`;
  currentStage.style.height = `${height}px`;
};
