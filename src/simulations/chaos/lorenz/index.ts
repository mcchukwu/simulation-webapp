import { AdditiveBlending, Color, LineBasicMaterial, NormalBlending, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type {
  ParamValue,
  SimContext,
  SimInstance,
  SimulationDefinition,
} from '../../../engine/contract';
import { readToken } from '../../../design/readToken';
import { makeRng } from '../../../engine/rng';
import { CLASSIC_PARAMS, createTrajectories, energy, step, type LorenzParams } from './model';
import { definition } from './meta';
import { TRAIL_CAPACITY, appendLink, createTrail, showTail } from './trail';

const TRAJECTORIES = 6;
const TRAIL_COLOURS = ['accent', 'glow', 'glow-warm'] as const;
const WARM_UP_STEPS = 3600;
const SUBSTEP = 1 / 120;

function controlDefault(id: string, fallback: number): number {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'range' ? control.default : fallback;
}

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = 45;
  ctx.camera.updateProjectionMatrix();

  const trajectories = createTrajectories(ctx.rng, TRAJECTORIES);
  const materials = TRAIL_COLOURS.map(
    (name) =>
      new LineBasicMaterial({
        color: new Color(readToken(name)),
        transparent: true,
        opacity: 0.9,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
  );
  function applyTheme(): void {
    const dark = ctx.theme === 'dark';
    ctx.renderer.setClearColor(new Color(readToken('bg')), 1);
    materials.forEach((material, index) => {
      material.color.set(readToken(TRAIL_COLOURS[index % TRAIL_COLOURS.length]!));
      material.blending = dark ? AdditiveBlending : NormalBlending;
      material.opacity = dark ? 0.9 : 0.95;
      material.needsUpdate = true;
    });
  }

  applyTheme();

  const trails = trajectories.map((_point, index) => {
    const trail = createTrail(materials[index % materials.length]!);
    ctx.scene.add(trail.line);
    return trail;
  });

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

  /** Fit a sphere around the attractor, with extra room when the stage is portrait. */
  function frameForAspect(): void {
    const vertical = (ctx.camera.fov * Math.PI) / 360;
    const horizontal = Math.atan(Math.tan(vertical) * ctx.camera.aspect);
    const radius = ctx.camera.aspect < 1 ? 36 : 28;
    const distance = radius / Math.sin(Math.min(vertical, horizontal));
    ctx.camera.position.copy(controls.target).addScaledVector(viewDirection, distance);
    controls.update();
  }

  frameForAspect();

  let params: LorenzParams = { ...CLASSIC_PARAMS };
  let speed = controlDefault('speed', 1);
  let trailPoints = controlDefault('trail', 1800);
  let detail = ctx.quality.detail;

  function visibleTail(): number {
    return Math.min(TRAIL_CAPACITY, Math.round(trailPoints * detail));
  }

  function pushTrails(substeps: number, sub: number): void {
    for (let index = 0; index < trajectories.length; index += 1) {
      const point = trajectories[index]!;
      const trail = trails[index]!;
      for (let substep = 0; substep < substeps; substep += 1) {
        const fromX = point.x;
        const fromY = point.y;
        const fromZ = point.z;
        step(point, sub, params);
        appendLink(trail, fromX, fromY, fromZ, point);
      }
    }
  }

  function refreshTails(): void {
    const visible = visibleTail();
    for (const trail of trails) {
      showTail(trail, visible);
    }
  }

  pushTrails(WARM_UP_STEPS, SUBSTEP);
  // The first render uploads the whole buffer, so the warm-up windows would repeat it.
  for (const trail of trails) {
    trail.attribute.clearUpdateRanges();
  }
  refreshTails();
  return {
    update(dt: number) {
      const scaled = Math.max(0, dt * speed);
      const substeps = Math.max(1, Math.ceil(scaled / SUBSTEP));
      pushTrails(substeps, scaled / substeps);
      refreshTails();
      controls.update(dt);
    },
    resize() {
      if (!userMoved) {
        frameForAspect();
      }
    },
    setParam(id: string, value: ParamValue) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return;
      if (id === 'sigma' || id === 'rho' || id === 'beta') {
        params = { ...params, [id]: value };
      } else if (id === 'speed') {
        speed = value;
      } else if (id === 'trail') {
        trailPoints = value;
        refreshTails();
      }
    },
    reset(seed: number) {
      const fresh = createTrajectories(makeRng(seed), TRAJECTORIES);
      fresh.forEach((point, index) => {
        const target = trajectories[index]!;
        target.x = point.x;
        target.y = point.y;
        target.z = point.z;
        const trail = trails[index]!;
        trail.head = 0;
        trail.filled = 0;
        trail.geometry.setDrawRange(0, 0);
      });
      pushTrails(WARM_UP_STEPS, SUBSTEP);
      refreshTails();
    },
    setQuality(tier) {
      detail = tier.detail;
      refreshTails();
    },
    setTheme() {
      applyTheme();
    },
    energy() {
      let total = 0;
      for (const point of trajectories) {
        total += energy(point, params);
      }
      return total / trajectories.length;
    },
    dispose() {
      controls.dispose();
      for (const trail of trails) {
        ctx.scene.remove(trail.line);
        trail.geometry.dispose();
      }
      for (const material of materials) {
        material.dispose();
      }
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
