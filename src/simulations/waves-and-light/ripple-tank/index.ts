import { Color, Vector3 } from 'three';
import { readToken } from '../../../design/readToken';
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
import { createFixtures } from './fixtures';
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
import { createWaterSurface } from './surface';
import {
  DROP_AMPLITUDE,
  DROP_RADIUS,
  SOURCE_AMPLITUDE,
  SOURCE_X,
  SOURCE_Z,
  WARM_UP_STEPS,
} from './tuning';
import { FRAMING_FOV, projectedTankBox } from './framing';
import { createView, isClick, pointerToTank } from './view';

const FIXED_STEP = 1 / 60;
const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

interface RippleDevSnapshot {
  drops: number;
  energy: number;
  grid: number;
  box: ReturnType<typeof projectedTankBox>;
}

interface RippleDevWindow extends Window {
  __rippleTank?: { snapshot(): RippleDevSnapshot };
}

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = FRAMING_FOV;
  ctx.camera.updateProjectionMatrix();

  const params = defaultParams();
  const surface = createWaterSurface(ctx.scene, gridSizeFor(ctx.quality), TANK_SIZE);
  const fixtures = createFixtures(ctx.scene, TANK_SIZE);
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
  let pressing = false;
  let pressX = 0;
  let pressY = 0;

  const dropPoint = new Vector3();
  const clear = new Color();

  function applyTheme(theme: ColorScheme): void {
    clear.set(readToken('bg'));
    ctx.renderer.setClearColor(clear, 1);
    surface.setTheme(theme);
    fixtures.setTheme(theme);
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
      if (!pointerToTank(event, ctx.camera, TANK_SIZE, dropPoint)) return;
      dropAt(tank, dropPoint.x, dropPoint.z, DROP_AMPLITUDE, DROP_RADIUS);
      drops += 1;
      return;
    }
    pressing = false;
  }

  view.frame(width, height, insets);
  applyTheme(ctx.theme);
  showBarrier();
  advance(WARM_UP_STEPS);
  fixtures.bobSource(elapsed, frequency(), params.source);

  const devWindow = import.meta.env.DEV ? (window as RippleDevWindow) : null;
  const devHandle =
    devWindow !== null
      ? {
          snapshot: (): RippleDevSnapshot => ({
            drops,
            energy: Math.sqrt(meanSquare(tank)),
            grid: tank.n,
            box: projectedTankBox(ctx.camera, width, height, TANK_SIZE),
          }),
        }
      : null;
  if (devWindow && devHandle) devWindow.__rippleTank = devHandle;

  return {
    update(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      if (params.source) driveSource(tank, source, elapsed);
      stepTank(tank, dt, params.speed);
      elapsed += dt;
      surface.upload(tank.current);
      fixtures.bobSource(elapsed, frequency(), params.source);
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
      handlePointer(event);
    },
    energy() {
      return Math.min(1, Math.sqrt(meanSquare(tank)) * 5);
    },
    dispose() {
      if (devWindow && devHandle && devWindow.__rippleTank === devHandle) {
        delete devWindow.__rippleTank;
      }
      view.dispose();
      fixtures.dispose();
      surface.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
