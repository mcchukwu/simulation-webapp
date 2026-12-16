import type { SimContext, SimulationDefinition } from '../../src/engine/contract';
import type { SimHostHandle } from '../../src/engine/host';
import { mount } from '../../src/engine/host';
import type {
  ProbeInsets,
  ProbeSnapshot,
  ProbeWindow,
  ResizeCall,
  ViewSnapshot,
} from './probe-types';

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
      setInsets(insets) {
        receivedInsets = { ...insets };
      },
      energy() {
        return energyValue;
      },
      action(id, payload) {
        if (id === 'tap') {
          actionCount += 1;
        } else if (id === 'mode') {
          readMode = String(payload);
        }
      },
      read() {
        return { count: actionCount, mode: readMode };
      },
      dispose() {},
    };
  },
};

let currentStage: HTMLDivElement | null = null;
let currentContext: SimContext | null = null;
let currentHandle: SimHostHandle | null = null;
let resizes: ResizeCall[] = [];
let playback: boolean[] = [];
let tiers: string[] = [];
let intensities: number[] = [];
let receivedInsets: ProbeInsets | null = null;
let energyValue = 0.5;
let actionCount = 0;
let readMode = 'probe';

function viewSnapshot(): ViewSnapshot | null {
  if (!currentContext || !currentContext.camera.view || !currentContext.camera.view.enabled) {
    return null;
  }
  const view = currentContext.camera.view;
  return {
    offsetX: view.offsetX,
    offsetY: view.offsetY,
    width: view.width,
    height: view.height,
    fullWidth: view.fullWidth,
    fullHeight: view.fullHeight,
  };
}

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
    canvasTabIndex: canvas.tabIndex,
    canvasLabel: canvas.getAttribute('aria-label'),
    view: viewSnapshot(),
    playback: [...playback],
    tiers: [...tiers],
    intensities: [...intensities],
    insets: receivedInsets ? { ...receivedInsets } : null,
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
  currentHandle = null;
  resizes = [];
  playback = [];
  tiers = [];
  intensities = [];
  receivedInsets = null;
  energyValue = 0.5;
  actionCount = 0;
  readMode = 'probe';

  currentHandle = await mount(stage, definition, {
    canvasLabel: 'Probe scene',
    audio: {
      setIntensity: (value) => intensities.push(value),
    },
    onPlaybackChange: (playing) => playback.push(playing),
    onTierChange: (tier) => tiers.push(tier.id),
  });
  return snapshot();
};

probeWindow.__probeSnapshot = snapshot;

probeWindow.__probeResize = (width, height) => {
  if (!currentStage) throw new Error('no probe mounted');
  currentStage.style.width = `${width}px`;
  currentStage.style.height = `${height}px`;
};

probeWindow.__probeSetInsets = (insets: ProbeInsets) => {
  if (!currentHandle) throw new Error('no probe mounted');
  currentHandle.setViewInsets(insets);
};

probeWindow.__probePause = () => {
  currentHandle?.pause();
};

probeWindow.__probeStart = () => {
  currentHandle?.start();
};

probeWindow.__probeEnergy = (value: number) => {
  energyValue = value;
};

probeWindow.__probeAction = (id, payload) => {
  if (!currentHandle) throw new Error('no probe mounted');
  currentHandle.action(id, payload);
};

probeWindow.__probeRead = () => {
  if (!currentHandle) throw new Error('no probe mounted');
  const data = currentHandle.read();
  return { count: Number(data.count ?? 0), mode: String(data.mode ?? '') };
};
