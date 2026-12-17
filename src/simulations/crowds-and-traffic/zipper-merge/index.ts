import { Color } from 'three';
import { readToken } from '../../../design/readToken';
import { playWorldSfx } from '../../../engine/audio/context';
import type {
  ColorScheme,
  ParamValue,
  PointerInfo,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { makeRng } from '../../../engine/rng';
import { createMergeBubbles } from './bubbles';
import { createCarScene } from './cars';
import { attachDevSnapshot } from './dev';
import { createMergeEffects } from './effects';
import { definition } from './meta';
import { averageDelay, averageSpeed, flowPerMinute } from './metrics';
import {
  MAX_SPEED,
  createMergeState,
  findCar,
  mergePointZ,
  resetMergeState,
  stepMerge,
  warmUp,
  waveCar,
  type MergeParams,
  type MergeState,
} from './model';
import { createMergeGesture } from './gesture';
import { clampFlow, clampMergeAt, defaultParams, WARM_UP_SECONDS } from './params';
import { carSceneX } from './path';
import { createMergeReactions } from './reactions';
import { createRoadScene } from './road';
import { createRoadView } from './view';

const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };
const STEP = 1 / 60;

function create(ctx: SimContext): SimInstance {
  const params: MergeParams = defaultParams();
  const state: MergeState = createMergeState(params);
  let rng = ctx.rng;
  warmUp(state, params, rng, WARM_UP_SECONDS, STEP);
  state.eventCount = 0;
  state.conflicts = 0;
  const reactions = createMergeReactions();
  const road = createRoadScene(ctx.scene, ctx.theme);
  const cars = createCarScene(ctx.scene);
  const bubbles = createMergeBubbles(ctx.scene, ctx.camera);
  const effects = createMergeEffects(ctx.scene);
  const view = createRoadView(ctx.camera);
  const clear = new Color();
  let width = ctx.width;
  let height = ctx.height;
  let insets: ViewInsets = EMPTY_INSETS;
  let hornCount = 0;

  function syncBubbles(): void {
    bubbles.update(reactions.bubbles(), state, width, height, insets);
  }

  function applyTheme(theme: ColorScheme): void {
    clear.set(readToken('bg'));
    ctx.renderer.setClearColor(clear, 1);
    road.setTheme(theme);
    cars.setTheme();
    bubbles.setTheme();
    effects.setTheme();
    cars.refresh(state);
    syncBubbles();
  }

  function applyMergePoint(): void {
    road.setMergePoint(mergePointZ(params));
  }

  function wave(targetId?: number): void {
    const target = waveCar(state, params, targetId);
    if (target < 0) return;
    const index = findCar(state, target);
    if (index < 0) return;
    const x = carSceneX(state.lanes[index]!, state.laneMix[index]!);
    effects.pulse(x, state.z[index]!, 'accent');
  }

  const gesture = createMergeGesture({
    state,
    getParams: () => params,
    mergePoint: () => mergePointZ(params),
    getSize: () => ({ width, height }),
    view,
    onMergeAt(value) {
      params.mergeAt = value;
      applyMergePoint();
    },
    onWave(targetId) {
      wave(targetId);
    },
  });

  function rebuild(seed: number): void {
    resetMergeState(state, params);
    rng = makeRng(seed);
    warmUp(state, params, rng, WARM_UP_SECONDS, STEP);
    state.eventCount = 0;
    state.conflicts = 0;
    reactions.reset();
    hornCount = 0;
    applyMergePoint();
    cars.refresh(state);
    syncBubbles();
  }

  view.frame(width, height, insets);
  applyMergePoint();
  applyTheme(ctx.theme);

  let detachDev = () => {};
  if (import.meta.env.DEV) {
    detachDev = attachDevSnapshot({
      camera: ctx.camera,
      getState: () => state,
      getParams: () => params,
      getSize: () => ({ width, height }),
      getHorns: () => hornCount,
      getBubbles: () => bubbles.snapshot(),
    });
  }

  return {
    update(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      stepMerge(state, dt, params, rng);
      const events = reactions.observe(state, dt, bubbles.capacity(width));
      for (const event of events) {
        if (event.type === 'horn') {
          hornCount += 1;
          playWorldSfx('horn');
        }
      }
      effects.update(dt);
      cars.refresh(state);
      syncBubbles();
    },
    resize(nextWidth: number, nextHeight: number) {
      if (nextWidth <= 0 || nextHeight <= 0) return;
      width = nextWidth;
      height = nextHeight;
      view.frame(width, height, insets);
      syncBubbles();
    },
    setInsets(next: ViewInsets) {
      insets = next;
      view.frame(width, height, insets);
      syncBubbles();
    },
    setParam(id: string, value: ParamValue) {
      if (id === 'flow' && typeof value === 'number') {
        params.flow = clampFlow(value);
      } else if (id === 'mergeAt' && typeof value === 'number') {
        params.mergeAt = clampMergeAt(Math.round(value));
        applyMergePoint();
      } else if (id === 'takeTurns' && typeof value === 'boolean') {
        params.takeTurns = value;
      }
    },
    reset(seed: number) {
      rebuild(seed);
    },
    pointer(event: PointerInfo) {
      gesture.pointer(event);
    },
    action(id: string) {
      if (id === 'wave') wave();
    },
    read() {
      return {
        flow: flowPerMinute(state),
        delay: averageDelay(state),
        conflicts: state.conflicts,
        merged: state.merged,
        passed: state.passed,
        mergeAt: params.mergeAt,
        takeTurns: params.takeTurns,
        cars: state.count,
        waves: state.waves,
      };
    },
    setTheme(theme: ColorScheme) {
      applyTheme(theme);
    },
    energy() {
      return Math.min(1, Math.max(0, averageSpeed(state) / MAX_SPEED));
    },
    dispose() {
      detachDev();
      view.dispose();
      effects.dispose();
      bubbles.dispose();
      cars.dispose();
      road.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
