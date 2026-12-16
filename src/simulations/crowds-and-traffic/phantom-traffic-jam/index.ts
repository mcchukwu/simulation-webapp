import { Color, Vector3 } from 'three';
import { readToken } from '../../../design/readToken';
import { playWorldSfx } from '../../../engine/audio/context';
import type {
  ParamValue,
  PointerInfo,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import type { ViewInsets } from '../../../engine/viewInsets';
import { makeRng } from '../../../engine/rng';
import { createTrafficBubbles } from './bubbles';
import { createTrafficScene } from './cars';
import { attachDevSnapshot } from './dev';
import { definition } from './meta';
import {
  MAX_SPEED,
  averageSpeed,
  brakeCar,
  countSlowCars,
  createTraffic,
  minimumGap,
  stepTraffic,
  type TrafficParams,
  type TrafficState,
} from './model';
import { TIME_SCALE, defaultParams } from './params';
import { nearestCar } from './path';
import { createTrafficReactions } from './reactions';
import { createLoopView, isClick } from './view';

const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function create(ctx: SimContext): SimInstance {
  const params: TrafficParams = defaultParams();
  let resetSeed = 1;
  let state: TrafficState = createTraffic(params, ctx.rng);
  const reactions = createTrafficReactions(state);
  const cars = createTrafficScene(ctx.scene);
  const bubbles = createTrafficBubbles(ctx.scene, ctx.camera);
  const view = createLoopView(ctx.camera);
  let width = ctx.width;
  let height = ctx.height;
  let insets: ViewInsets = EMPTY_INSETS;
  let pressing = false;
  let pressX = 0;
  let pressY = 0;
  let nextBrake = 0;
  let hornCount = 0;
  const hit = new Vector3();
  const clear = new Color();

  function syncBubbles(): void {
    bubbles.update(reactions.bubbles(), state, width, height, insets);
  }

  function applyTheme(): void {
    clear.set(readToken('bg'));
    ctx.renderer.setClearColor(clear, 1);
    cars.setTheme();
  }

  function rebuild(seed: number): void {
    resetSeed = seed;
    state = createTraffic(params, makeRng(seed));
    nextBrake = 0;
    hornCount = 0;
    reactions.reset(state);
    cars.refresh(state);
    syncBubbles();
  }

  function brakeAt(index: number): void {
    if (index < 0 || index >= state.count) return;
    brakeCar(state, index);
    nextBrake = (index + 1) % state.count;
    cars.refresh(state);
  }

  function handlePointer(event: PointerInfo): void {
    if (event.type === 'down') {
      pressing = true;
      pressX = event.x;
      pressY = event.y;
      return;
    }
    if (event.type === 'move') {
      if (pressing && !isClick(pressX, pressY, event.x, event.y)) pressing = false;
      return;
    }
    if (event.type === 'up') {
      if (!pressing) return;
      pressing = false;
      if (!isClick(pressX, pressY, event.x, event.y)) return;
      if (!view.pick(event, hit)) return;
      brakeAt(nearestCar(state, hit.x, hit.z));
      return;
    }
    pressing = false;
  }

  view.frame(width, height, insets);
  applyTheme();
  cars.refresh(state);
  syncBubbles();

  let detachDev = () => {};
  if (import.meta.env.DEV) {
    detachDev = attachDevSnapshot(
      ctx.camera,
      () => state,
      () => ({ width, height }),
      () => hornCount,
      () => bubbles.snapshot(),
    );
  }

  return {
    update(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      for (let step = 0; step < TIME_SCALE; step += 1) {
        stepTraffic(state, dt, params);
      }
      const events = reactions.step(state, params, dt, dt * TIME_SCALE, bubbles.capacity(width));
      for (const event of events) {
        if (event.type === 'horn') {
          hornCount += 1;
          playWorldSfx('horn');
        }
      }
      const pace = 0.25 + 0.75 * Math.min(1, averageSpeed(state) / MAX_SPEED);
      cars.refresh(state, dt * TIME_SCALE * pace);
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
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      if (id === 'density') {
        const next = Math.max(2, Math.round(value));
        if (next === Math.round(params.density)) return;
        params.density = next;
        rebuild(resetSeed);
      } else if (id === 'followingGap') {
        params.followingGap = Math.max(0.5, value);
      } else if (id === 'reactionTime') {
        params.reactionTime = Math.max(0.05, value);
      }
    },
    reset(seed: number) {
      rebuild(seed);
    },
    pointer(event: PointerInfo) {
      handlePointer(event);
    },
    action(id: string, payload?: unknown) {
      if (id !== 'brake') return;
      const index = typeof payload === 'number' && Number.isInteger(payload) ? payload : nextBrake;
      brakeAt(index);
    },
    read() {
      return {
        averageSpeed: averageSpeed(state) * 3.6,
        slowCars: countSlowCars(state),
        cars: state.count,
        minGap: minimumGap(state),
      };
    },
    setTheme() {
      applyTheme();
      cars.refresh(state);
      bubbles.setTheme();
      syncBubbles();
    },
    energy() {
      return Math.min(1, Math.max(0, averageSpeed(state) / MAX_SPEED));
    },
    dispose() {
      detachDev();
      view.dispose();
      bubbles.dispose();
      cars.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
