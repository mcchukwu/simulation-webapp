import { Color, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type {
  ParamValue,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import { readToken } from '../../../design/readToken';
import { playWorldSfx } from '../../../engine/audio/context';
import { makeRng } from '../../../engine/rng';
import type { ViewInsets } from '../../../engine/viewInsets';
import { attachDevSnapshot } from './dev';
import { FRAMING_FOV, framingDistanceInArea, framingRadius } from './framing';
import { definition } from './meta';
import {
  CLASSIC_PARAMS,
  createTrajectories,
  energy,
  meanSpeed,
  regime,
  spread,
  type LorenzParams,
} from './model';
import { createWingReactions } from './reactions';
import { createTrails } from './trails';

const TRAJECTORIES = 6;
const WARM_UP_STEPS = 3600;
const SUBSTEP = 1 / 120;
const EMPTY_INSETS: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function controlDefault(id: string, fallback: number): number {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'range' ? control.default : fallback;
}

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = FRAMING_FOV;
  ctx.camera.updateProjectionMatrix();

  const trajectories = createTrajectories(ctx.rng, TRAJECTORIES);
  const trails = createTrails(ctx.scene, trajectories);
  const clear = new Color();

  function applyTheme(): void {
    clear.set(readToken('bg'));
    ctx.renderer.setClearColor(clear, 1);
    trails.setTheme(ctx.theme);
  }

  applyTheme();

  ctx.camera.up.set(0, 0, 1);
  const controls = new OrbitControls(ctx.camera, ctx.renderer.domElement);
  controls.target.set(0, 0, 25);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;
  controls.minDistance = 35;
  controls.maxDistance = 260;

  // z is up, so the wings sit side by side and the orbit stays level.
  const viewDirection = new Vector3(1, -1, 0.58).normalize();
  let userMoved = false;
  controls.addEventListener('start', () => {
    userMoved = true;
  });

  let width = ctx.width;
  let height = ctx.height;
  let insets: ViewInsets = EMPTY_INSETS;

  /** Fit a sphere around the attractor in the free area the HUD leaves. */
  function frameForAspect(): void {
    const radius = framingRadius(ctx.camera.aspect);
    const distance = framingDistanceInArea(ctx.camera.fov, width, height, insets, radius);
    ctx.camera.position.copy(controls.target).addScaledVector(viewDirection, distance);
    controls.update();
  }

  frameForAspect();

  let params: LorenzParams = { ...CLASSIC_PARAMS };
  let speed = controlDefault('speed', 1);
  let trailPoints = controlDefault('trail', 1800);
  let detail = ctx.quality.detail;
  let reseedCounter = 0;
  let currentSeed = 1;

  function visibleTail(): number {
    return Math.min(4000, Math.round(trailPoints * detail));
  }

  trails.push(trajectories, WARM_UP_STEPS, SUBSTEP, params);
  trails.clearUpdateRanges();
  trails.refresh(visibleTail());

  const reactions = createWingReactions(trajectories);

  function rebuild(seed: number): void {
    currentSeed = seed;
    const fresh = createTrajectories(makeRng(seed), TRAJECTORIES);
    fresh.forEach((point, index) => {
      const target = trajectories[index]!;
      target.x = point.x;
      target.y = point.y;
      target.z = point.z;
    });
    trails.reset();
    trails.push(trajectories, WARM_UP_STEPS, SUBSTEP, params);
    trails.refresh(visibleTail());
    reactions.reset(trajectories);
  }

  let detachDev = () => {};
  if (import.meta.env.DEV) {
    detachDev = attachDevSnapshot(
      () => trajectories,
      () => params,
      () => reactions.wings,
      () => currentSeed,
    );
  }

  return {
    update(dt: number) {
      const scaled = Math.max(0, dt * speed);
      const substeps = Math.max(1, Math.ceil(scaled / SUBSTEP));
      trails.push(trajectories, substeps, scaled / substeps, params);
      trails.refresh(visibleTail());
      if (reactions.step(trajectories, dt)) playWorldSfx('wing');
      controls.update(dt);
    },
    resize(nextWidth: number, nextHeight: number) {
      if (nextWidth <= 0 || nextHeight <= 0) return;
      width = nextWidth;
      height = nextHeight;
      if (!userMoved) frameForAspect();
    },
    setInsets(next: ViewInsets) {
      insets = next;
      if (!userMoved) frameForAspect();
    },
    setParam(id: string, value: ParamValue) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      if (id === 'sigma' || id === 'rho' || id === 'beta') {
        params = { ...params, [id]: value };
      } else if (id === 'speed') {
        speed = value;
      } else if (id === 'trail') {
        trailPoints = value;
        trails.refresh(visibleTail());
      }
    },
    reset(seed: number) {
      reseedCounter = 0;
      rebuild(seed);
    },
    setQuality(tier) {
      detail = tier.detail;
      trails.refresh(visibleTail());
    },
    setTheme() {
      applyTheme();
    },
    action(id: string) {
      if (id !== 'reseed') return;
      reseedCounter += 1;
      rebuild(1 + reseedCounter);
    },
    read() {
      return {
        spread: spread(trajectories),
        flow: meanSpeed(trajectories, params),
        regime: regime(params),
      };
    },
    energy() {
      let total = 0;
      for (const point of trajectories) {
        total += energy(point, params);
      }
      return total / trajectories.length;
    },
    dispose() {
      detachDev();
      controls.dispose();
      trails.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
