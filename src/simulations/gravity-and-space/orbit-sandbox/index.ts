import { Color, Vector3 } from 'three';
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
import { clamp } from '../../../lib/math';
import { createAimController } from './aim';
import { createOrbitBodies } from './bodies';
import { attachDevSnapshot } from './dev';
import { createOrbitEffects } from './effects';
import { createFlight } from './flight';
import { definition } from './meta';
import { GEOMETRIC_PER_SECOND, SPEED_UNIT_KM_S, launchState } from './model';
import { defaultParams, type OrbitParams } from './params';
import { PREDICT_MAX_STEPS, predictPath } from './predict';
import { createOrbitPreview } from './preview';
import { createView } from './view';

const FIXED_STEP = 1 / 60;
const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };
const WARM_UP_STEPS = 160;
const PREVIEW_HOLD = 1.2;

function speedLimits(): { min: number; max: number } {
  const control = definition.controls.find((candidate) => candidate.id === 'speed');
  return control?.kind === 'range' ? { min: control.min, max: control.max } : { min: 4, max: 11.5 };
}
const SPEED = speedLimits();

function create(ctx: SimContext): SimInstance {
  const params: OrbitParams = defaultParams();
  const bodies = createOrbitBodies(ctx.scene, ctx.theme);
  const effects = createOrbitEffects(ctx.scene);
  const preview = createOrbitPreview(ctx.scene);
  const view = createView(ctx.camera, ctx.renderer.domElement);
  const flight = createFlight(ctx.scene, bodies, effects);
  const aimDir = new Vector3();
  const clear = new Color();

  let width = ctx.width;
  let height = ctx.height;
  let insets: ViewInsets = EMPTY_INSETS;
  let previewTimer = 0;
  let previewPoints = 0;

  function showPreview(speedKm: number, directionDeg: number): void {
    const initial = launchState(speedKm / SPEED_UNIT_KM_S, directionDeg);
    const points = predictPath(initial, GEOMETRIC_PER_SECOND * FIXED_STEP, PREDICT_MAX_STEPS);
    preview.show(points);
    previewPoints = Math.floor(points.length / 2);
  }

  function hidePreview(): void {
    preview.hide();
    previewPoints = 0;
  }

  function aimVector(directionDeg: number): Vector3 {
    const angle = (directionDeg * Math.PI) / 180;
    return aimDir.set(Math.sin(angle), 0, Math.cos(angle));
  }

  function launchFlow(speedKm: number, directionDeg: number, sound = true): void {
    const safeSpeed = clamp(speedKm, SPEED.min, SPEED.max);
    const safeDirection = clamp(directionDeg, -180, 180);
    flight.launch(safeSpeed, safeDirection);
    if (sound) playWorldSfx('launch');
    bodies.setAim(aimVector(safeDirection), false);
    previewTimer = 0;
    hidePreview();
  }

  const aim = createAimController({
    camera: ctx.camera,
    orbit: view.orbit,
    speed: SPEED,
    getParams: () => params,
    onAim: (direction, aiming) => bodies.setAim(direction, aiming),
    onPreview: showPreview,
    onHidePreview: hidePreview,
    onLaunch: launchFlow,
  });

  function applyTheme(theme: ColorScheme): void {
    clear.set(readToken('bg'));
    ctx.renderer.setClearColor(clear, 1);
    bodies.setTheme(theme);
    effects.setTheme();
    preview.setTheme(theme);
    flight.setTheme(theme);
  }

  view.frame(width, height, insets);
  applyTheme(ctx.theme);
  bodies.setAim(aimVector(params.direction), false);
  launchFlow(params.speed, params.direction, false);
  flight.warmUp(WARM_UP_STEPS, FIXED_STEP);
  effects.reset();

  let detachDev = () => {};
  if (import.meta.env.DEV) {
    detachDev = attachDevSnapshot(ctx.camera, {
      getState: () => flight.snapshot().state,
      isImpacted: () => flight.snapshot().impacted,
      getSize: () => ({ width, height }),
      getLaunches: () => flight.snapshot().launches,
      getPreviewPoints: () => previewPoints,
      getPulses: () => effects.activeCount(),
      getTrail: () => flight.snapshot().trail,
    });
  }

  return {
    update(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      bodies.update(dt);
      flight.step(dt);
      effects.update(dt);
      if (previewTimer > 0) {
        previewTimer -= dt;
        if (previewTimer <= 0) hidePreview();
      }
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
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      if (id === 'speed') params.speed = clamp(value, SPEED.min, SPEED.max);
      else if (id === 'direction') params.direction = clamp(value, -180, 180);
      else return;
      bodies.setAim(aimVector(params.direction), false);
      showPreview(params.speed, params.direction);
      previewTimer = PREVIEW_HOLD;
    },
    reset() {
      aim.reset();
      launchFlow(params.speed, params.direction);
    },
    setQuality(tier) {
      flight.setDetail(tier.detail);
    },
    setTheme(theme) {
      applyTheme(theme);
    },
    pointer(event: PointerInfo) {
      aim.handle(event);
    },
    action(id: string) {
      if (id === 'launch') {
        aim.reset();
        launchFlow(params.speed, params.direction);
      }
    },
    read() {
      return flight.read();
    },
    energy() {
      return flight.energy();
    },
    dispose() {
      detachDev();
      view.dispose();
      flight.dispose();
      preview.dispose();
      effects.dispose();
      bodies.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
