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
import { DOUBLE_SLIT, OPEN_WATER, markBarrier, type BarrierSpec } from './barrier';
import { attachDevSnapshot } from './dev';
import { createFixtures } from './fixtures';
import { createDropGesture } from './gesture';
import { gridSizeFor } from './grid';
import { definition } from './meta';
import {
  TANK_SIZE,
  clearTank,
  createTank,
  meanSquare,
  resampleTank,
  stepTank,
  type Tank,
} from './model';
import { defaultParams } from './params';
import { createSource, driveSource, dropAt, type RippleSource } from './source';
import { createSplash } from './splash';
import { createWaterSurface } from './surface';
import {
  DROP_AMPLITUDE,
  DROP_RADIUS,
  SOURCE_AMPLITUDE,
  SOURCE_X,
  SOURCE_Z,
  WARM_UP_STEPS,
} from './tuning';
import { FRAMING_FOV } from './framing';
import { createView } from './view';

const FIXED_STEP = 1 / 60;
const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };
const DROP_SPOTS: readonly (readonly [number, number])[] = [
  [1.1, 0.2],
  [1.9, 2.1],
  [1.9, -1.9],
];

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = FRAMING_FOV;
  ctx.camera.updateProjectionMatrix();

  const params = defaultParams();
  const surface = createWaterSurface(ctx.scene, gridSizeFor(ctx.quality), TANK_SIZE);
  const fixtures = createFixtures(ctx.scene, TANK_SIZE);
  const splash = createSplash(ctx.scene);
  const view = createView(ctx.camera, ctx.renderer.domElement, TANK_SIZE);

  let width = ctx.width;
  let height = ctx.height;
  let insets: ViewInsets = EMPTY_INSETS;

  function frequency(): number {
    return params.speed / params.wavelength;
  }

  function barrierSpec(): BarrierSpec {
    return params.barrier === 'double' ? DOUBLE_SLIT : OPEN_WATER;
  }

  function createField(n: number): Tank {
    const field = createTank({ n, size: TANK_SIZE, damping: params.damping });
    markBarrier(field, barrierSpec());
    return field;
  }

  function createFieldSource(field: Tank): RippleSource {
    return createSource(field, SOURCE_X, SOURCE_Z, SOURCE_AMPLITUDE, frequency());
  }

  let tank = createField(gridSizeFor(ctx.quality));
  let source = createFieldSource(tank);
  let elapsed = 0;
  let drops = 0;
  let dropIndex = 0;
  const gesture = createDropGesture(ctx.camera, TANK_SIZE);
  const clear = new Color();

  function applyTheme(theme: ColorScheme): void {
    clear.set(readToken('bg'));
    ctx.renderer.setClearColor(clear, 1);
    surface.setTheme(theme);
    fixtures.setTheme(theme);
    splash.setTheme();
  }

  function normalizedEnergy(): number {
    return Math.min(1, Math.sqrt(meanSquare(tank)) * 5);
  }

  function dropStone(x: number, z: number): void {
    dropAt(tank, x, z, DROP_AMPLITUDE, DROP_RADIUS);
    splash.trigger(x, z);
    playWorldSfx('drop');
    drops += 1;
  }

  function advance(steps: number): void {
    for (let step = 0; step < steps; step += 1) {
      if (params.source) driveSource(tank, source, elapsed);
      stepTank(tank, FIXED_STEP, params.speed);
      elapsed += FIXED_STEP;
    }
    surface.upload(tank.current);
  }

  function showBarrier(): void {
    fixtures.showBarrier(params.barrier !== 'double');
  }

  view.frame(width, height, insets);
  applyTheme(ctx.theme);
  showBarrier();
  advance(WARM_UP_STEPS);
  fixtures.bobSource(elapsed, frequency(), params.source);

  let detachDev = () => {};
  if (import.meta.env.DEV) {
    detachDev = attachDevSnapshot(
      ctx.camera,
      () => ({ width, height }),
      () => drops,
      () => Math.sqrt(meanSquare(tank)),
      () => tank.n,
    );
  }

  return {
    update(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      if (params.source) driveSource(tank, source, elapsed);
      stepTank(tank, dt, params.speed);
      elapsed += dt;
      surface.upload(tank.current);
      fixtures.bobSource(elapsed, frequency(), params.source);
      splash.update(dt);
      view.orbit.update(dt);
    },
    resize(nextWidth: number, nextHeight: number) {
      if (nextWidth > 0 && nextHeight > 0) {
        width = nextWidth;
        height = nextHeight;
        view.frame(width, height, insets);
      }
    },
    setInsets(next: ViewInsets) {
      insets = next;
      view.frame(width, height, insets);
    },
    setParam(id: string, value: ParamValue) {
      if (id === 'source' && typeof value === 'boolean') {
        params.source = value;
        fixtures.bobSource(elapsed, frequency(), value);
        return;
      }
      if (id === 'barrier' && (value === 'open' || value === 'double')) {
        params.barrier = value;
        markBarrier(tank, barrierSpec());
        showBarrier();
        return;
      }
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      if (id === 'damping') {
        params.damping = Math.max(0, value);
        tank.damping = params.damping;
      } else if (id === 'speed' || id === 'wavelength') {
        params[id] = value;
        source = createFieldSource(tank);
      }
    },
    reset() {
      clearTank(tank);
      markBarrier(tank, barrierSpec());
      source = createFieldSource(tank);
      elapsed = 0;
      drops = 0;
      dropIndex = 0;
      splash.reset();
      advance(WARM_UP_STEPS);
      fixtures.bobSource(elapsed, frequency(), params.source);
    },
    setQuality(tier) {
      const n = gridSizeFor(tier);
      if (n === tank.n) return;
      const next = createField(n);
      resampleTank(tank, next);
      tank = next;
      source = createFieldSource(tank);
      surface.setGrid(n);
      surface.upload(tank.current);
    },
    setTheme(theme) {
      applyTheme(theme);
    },
    pointer(event: PointerInfo) {
      const point = gesture.handle(event);
      if (point) dropStone(point.x, point.z);
    },
    action(id: string) {
      if (id !== 'drop') return;
      const spot = DROP_SPOTS[dropIndex % DROP_SPOTS.length]!;
      dropIndex += 1;
      dropStone(spot[0], spot[1]);
    },
    read() {
      return {
        frequency: params.speed / params.wavelength,
        energy: normalizedEnergy(),
        drops,
      };
    },
    energy() {
      return normalizedEnergy();
    },
    dispose() {
      detachDev();
      view.dispose();
      splash.dispose();
      fixtures.dispose();
      surface.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
