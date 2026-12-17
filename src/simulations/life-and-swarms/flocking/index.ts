import { Color } from 'three';
import { readToken } from '../../../design/readToken';
import type {
  ParamValue,
  PointerInfo,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import { makeRng } from '../../../engine/rng';
import type { ViewInsets } from '../../../engine/viewInsets';
import { BOID_COUNT, createBoidField } from './boidsMesh';
import { initialConfig } from './config';
import { attachDevSnapshot } from './dev';
import { FRAMING_FOV } from './framing';
import { definition } from './meta';
import { polarisation, spread } from './metrics';
import {
  WORLD_LIMIT,
  averageSpeed,
  createFlock,
  fillFromFlock,
  seedFlock,
  stepFlock,
  type FlockParams,
  type PointerMode,
  type Predator,
} from './model';
import { createPointerTool } from './pointer';
import { createScareController } from './scare';
import { createStartleRing } from './startleRing';
import { createView } from './view';

const WARM_UP_STEPS = 30;
const POINTER_LIMIT = WORLD_LIMIT * 0.72;
const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = FRAMING_FOV;
  ctx.camera.updateProjectionMatrix();

  const state = createFlock(BOID_COUNT, ctx.rng);
  const config = initialConfig();
  const params: FlockParams = config.params;
  let speed = config.speed;
  let predator: Predator | null = null;
  let elapsed = 0;
  let width = ctx.width;
  let height = ctx.height;
  let insets: ViewInsets = EMPTY_INSETS;

  const field = createBoidField(ctx.scene);
  const ring = createStartleRing(ctx.scene);
  const scareTool = createScareController(state, () => visibleCount, field, ring, ctx.camera);

  function applyTheme(): void {
    ctx.renderer.setClearColor(new Color(readToken('bg')), 1);
    field.setTheme(params.pointerMode);
    ring.setTheme();
  }

  applyTheme();

  const view = createView(ctx.camera, ctx.renderer.domElement);
  view.frame(width, height, insets);

  let visibleCount = Math.max(1, Math.round(BOID_COUNT * ctx.quality.detail));
  field.setCount(visibleCount);

  const tool = createPointerTool({
    camera: ctx.camera,
    orbit: view.orbit,
    limit: POINTER_LIMIT,
    onMove(point) {
      predator = point;
      field.placeMarker(point);
    },
    onLeave() {
      predator = null;
      field.placeMarker(null);
    },
    onStartle(point) {
      scareTool.scare(point);
    },
  });

  function warmUp(steps: number): void {
    for (let step = 0; step < steps; step += 1) {
      stepFlock(state, 1 / 60, params, null, visibleCount);
    }
  }

  warmUp(WARM_UP_STEPS);
  field.refresh(state, visibleCount);

  let detachDev = () => {};
  if (import.meta.env.DEV) {
    detachDev = attachDevSnapshot({
      getOrder: () => polarisation(state, visibleCount),
      getSpread: () => spread(state, visibleCount),
      getBirds: () => visibleCount,
      getStartles: () => scareTool.startles,
      getPulses: () => ring.total(),
    });
  }

  return {
    update(dt: number) {
      elapsed += dt;
      scareTool.update(dt);
      stepFlock(state, Math.max(0, dt) * speed, params, predator, visibleCount);
      field.refresh(state, visibleCount);
      field.pulse(elapsed);
      ring.update(dt);
      view.follow(state, visibleCount, dt);
      view.orbit.update(dt);
    },
    resize(nextWidth: number, nextHeight: number) {
      if (nextWidth <= 0 || nextHeight <= 0) return;
      width = nextWidth;
      height = nextHeight;
      view.frame(width, height, insets);
    },
    setInsets(next: ViewInsets) {
      insets = next;
      view.frame(width, height, insets);
    },
    setParam(id: string, value: ParamValue) {
      if (id === 'pointer' && typeof value === 'string') {
        if (value === 'predator' || value === 'food') {
          params.pointerMode = value as PointerMode;
          field.setPointerMode(params.pointerMode);
        }
        return;
      }
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      if (id === 'separation' || id === 'alignment' || id === 'cohesion') {
        params[id] = value;
      } else if (id === 'speed') {
        speed = value;
      }
    },
    reset(seed: number) {
      seedFlock(state, makeRng(seed));
      warmUp(WARM_UP_STEPS);
      view.recentre(state, visibleCount);
      view.frame(width, height, insets);
      scareTool.reset();
      field.refresh(state, visibleCount);
    },
    setQuality(tier) {
      const next = Math.max(1, Math.round(BOID_COUNT * tier.detail));
      if (next > visibleCount) {
        fillFromFlock(state, visibleCount, next, visibleCount, ctx.rng);
      }
      visibleCount = next;
      field.setCount(next);
      field.refresh(state, next);
    },
    setTheme() {
      applyTheme();
    },
    pointer(event: PointerInfo) {
      tool.handle(event);
    },
    action(id: string) {
      if (id !== 'startle') return;
      const point = tool.point();
      scareTool.scare(point === null ? null : { x: point.x, y: point.y, z: point.z });
    },
    read() {
      return {
        order: polarisation(state, visibleCount),
        spread: spread(state, visibleCount),
        birds: visibleCount,
      };
    },
    energy() {
      return averageSpeed(state, visibleCount);
    },
    dispose() {
      detachDev();
      ring.dispose();
      view.dispose();
      field.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
