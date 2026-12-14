import { Color, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { readToken } from '../../../design/readToken';
import type {
  ParamValue,
  PointerInfo,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import { makeRng } from '../../../engine/rng';
import { BOID_COUNT, createBoidField } from './boidsMesh';
import { FRAMING_FOV } from './framing';
import { definition } from './meta';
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
import { followFlock, recentreView, setCameraFrame } from './view';

const WARM_UP_STEPS = 30;
const POINTER_LIMIT = WORLD_LIMIT * 0.72;

function controlNumber(id: string, fallback: number): number {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'range' ? control.default : fallback;
}

function controlChoice(id: string, fallback: PointerMode): PointerMode {
  const control = definition.controls.find((candidate) => candidate.id === id);
  if (control?.kind !== 'choice') return fallback;
  return control.default === 'food' || control.default === 'predator' ? control.default : fallback;
}

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = FRAMING_FOV;
  ctx.camera.updateProjectionMatrix();

  const state = createFlock(BOID_COUNT, ctx.rng);
  const params: FlockParams = {
    separation: controlNumber('separation', 1.5),
    alignment: controlNumber('alignment', 1),
    cohesion: controlNumber('cohesion', 1.2),
    pointerMode: controlChoice('pointer', 'predator'),
  };
  let speed = controlNumber('speed', 1);
  let predator: Predator | null = null;
  let elapsed = 0;

  const field = createBoidField(ctx.scene);

  function applyTheme(): void {
    ctx.renderer.setClearColor(new Color(readToken('bg')), 1);
    field.setTheme(params.pointerMode);
  }

  applyTheme();

  ctx.camera.up.set(0, 1, 0);
  const orbit = new OrbitControls(ctx.camera, ctx.renderer.domElement);
  orbit.target.set(0, 0, 0);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.autoRotate = true;
  orbit.autoRotateSpeed = 0.45;
  orbit.minDistance = 18;
  orbit.maxDistance = 170;

  let userMoved = false;
  orbit.addEventListener('start', () => {
    userMoved = true;
  });

  setCameraFrame(ctx.camera, orbit);

  let visibleCount = Math.max(1, Math.round(BOID_COUNT * ctx.quality.detail));
  field.setCount(visibleCount);

  const raycaster = new Raycaster();
  const pointerNdc = new Vector2();
  const hit = new Vector3();
  const cameraDirection = new Vector3();
  const pointerPlane = new Plane();

  function handlePointer(event: PointerInfo): void {
    if (event.type === 'leave' || event.type === 'cancel') {
      predator = null;
      field.placeMarker(null);
      return;
    }
    pointerNdc.set(event.ndcX, event.ndcY);
    raycaster.setFromCamera(pointerNdc, ctx.camera);
    ctx.camera.getWorldDirection(cameraDirection);
    pointerPlane.setFromNormalAndCoplanarPoint(cameraDirection, orbit.target);
    if (!raycaster.ray.intersectPlane(pointerPlane, hit)) return;
    if (hit.length() > POINTER_LIMIT) hit.setLength(POINTER_LIMIT);
    predator = { x: hit.x, y: hit.y, z: hit.z };
    field.placeMarker(predator);
  }

  function warmUp(steps: number): void {
    for (let step = 0; step < steps; step += 1) {
      stepFlock(state, 1 / 60, params, null, visibleCount);
    }
  }

  warmUp(WARM_UP_STEPS);
  field.refresh(state, visibleCount);

  return {
    update(dt: number) {
      elapsed += dt;
      stepFlock(state, Math.max(0, dt) * speed, params, predator, visibleCount);
      field.refresh(state, visibleCount);
      field.pulse(elapsed);
      followFlock(orbit, ctx.camera, state, visibleCount, dt);
      orbit.update(dt);
    },
    resize() {
      if (!userMoved) setCameraFrame(ctx.camera, orbit);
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
      recentreView(orbit, ctx.camera, state, visibleCount);
      if (!userMoved) setCameraFrame(ctx.camera, orbit);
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
      handlePointer(event);
    },
    energy() {
      return averageSpeed(state, visibleCount);
    },
    dispose() {
      orbit.dispose();
      field.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
