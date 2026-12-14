import {
  Color,
  ConeGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Plane,
  Quaternion,
  Raycaster,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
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
import { definition } from './meta';
import {
  WORLD_LIMIT,
  averageSpeed,
  createFlock,
  seedFlock,
  stepFlock,
  type FlockParams,
  type PointerMode,
  type Predator,
} from './model';

const BOID_COUNT = 1500;
const CONE_RADII = 0.3;
const CONE_HEIGHT = 1.15;
const WARM_UP_STEPS = 90;
const POINTER_LIMIT = WORLD_LIMIT * 0.72;
const UP = new Vector3(0, 1, 0);
const COLOUR_PATTERN = ['accent', 'accent', 'accent', 'accent', 'glow', 'glow-warm'] as const;

function controlNumber(id: string, fallback: number): number {
  const control = definition.controls.find((candidate) => candidate.id === id);
  return control?.kind === 'range' ? control.default : fallback;
}

function create(ctx: SimContext): SimInstance {
  ctx.camera.fov = 50;
  ctx.camera.updateProjectionMatrix();

  const state = createFlock(BOID_COUNT, ctx.rng);
  const params: FlockParams = {
    separation: controlNumber('separation', 1.5),
    alignment: controlNumber('alignment', 1),
    cohesion: controlNumber('cohesion', 1.2),
    pointerMode: 'predator',
  };
  let speed = controlNumber('speed', 1);
  let predator: Predator | null = null;
  let elapsed = 0;

  const coneGeometry = new ConeGeometry(CONE_RADII, CONE_HEIGHT, 5);
  const boidMaterial = new MeshStandardMaterial({
    roughness: 0.55,
    metalness: 0.1,
    flatShading: true,
  });
  const boids = new InstancedMesh(coneGeometry, boidMaterial, BOID_COUNT);
  boids.instanceMatrix.setUsage(DynamicDrawUsage);
  boids.frustumCulled = false;
  ctx.scene.add(boids);

  const light = new HemisphereLight();
  light.intensity = 2.2;
  const key = new DirectionalLight();
  key.position.set(1, 1.4, 0.8);
  key.intensity = 2.4;
  ctx.scene.add(light, key);

  const markerGeometry = new SphereGeometry(1.1, 18, 12);
  const markerMaterial = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  const marker = new Mesh(markerGeometry, markerMaterial);
  marker.visible = false;
  ctx.scene.add(marker);

  const dummy = new Object3D();
  const direction = new Vector3();
  const quaternion = new Quaternion();
  const tint = new Color();
  const centroid = new Vector3();
  const scales = new Float32Array(BOID_COUNT);
  for (let index = 0; index < BOID_COUNT; index += 1) {
    scales[index] = 0.8 + (((index * 37) % 11) / 11) * 0.45;
    boids.setColorAt(index, tint.set(readToken(COLOUR_PATTERN[index % COLOUR_PATTERN.length]!)));
  }
  boids.instanceColor!.needsUpdate = true;

  function applyTheme(): void {
    ctx.renderer.setClearColor(new Color(readToken('bg')), 1);
    for (let index = 0; index < BOID_COUNT; index += 1) {
      boids.setColorAt(index, tint.set(readToken(COLOUR_PATTERN[index % COLOUR_PATTERN.length]!)));
    }
    boids.instanceColor!.needsUpdate = true;
    markerMaterial.color.set(readToken(params.pointerMode === 'predator' ? 'danger' : 'success'));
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

  const viewDirection = new Vector3(0.6, -1, 0.32).normalize();
  let userMoved = false;
  orbit.addEventListener('start', () => {
    userMoved = true;
  });

  function frameForAspect(): void {
    const vertical = (ctx.camera.fov * Math.PI) / 360;
    const horizontal = Math.atan(Math.tan(vertical) * ctx.camera.aspect);
    const radius = ctx.camera.aspect < 1 ? 9 : 13;
    const distance = radius / Math.sin(Math.min(vertical, horizontal));
    ctx.camera.position.copy(orbit.target).addScaledVector(viewDirection, distance);
    orbit.update();
  }

  frameForAspect();

  let visibleCount = Math.max(1, Math.round(BOID_COUNT * ctx.quality.detail));
  boids.count = visibleCount;

  const raycaster = new Raycaster();
  const pointerNdc = new Vector2();
  const hit = new Vector3();
  const cameraDirection = new Vector3();
  const pointerPlane = new Plane();

  function placeMarker(): void {
    if (predator === null) {
      marker.visible = false;
      return;
    }
    marker.position.set(predator.x, predator.y, predator.z);
    marker.visible = true;
  }

  function handlePointer(event: PointerInfo): void {
    if (event.type === 'leave' || event.type === 'cancel') {
      predator = null;
      marker.visible = false;
      return;
    }
    pointerNdc.set(event.ndcX, event.ndcY);
    raycaster.setFromCamera(pointerNdc, ctx.camera);
    ctx.camera.getWorldDirection(cameraDirection);
    pointerPlane.setFromNormalAndCoplanarPoint(cameraDirection, orbit.target);
    if (!raycaster.ray.intersectPlane(pointerPlane, hit)) return;
    if (hit.length() > POINTER_LIMIT) hit.setLength(POINTER_LIMIT);
    predator = { x: hit.x, y: hit.y, z: hit.z };
    placeMarker();
  }

  function refreshInstances(): void {
    for (let index = 0; index < visibleCount; index += 1) {
      const i = index * 3;
      dummy.position.set(state.positions[i]!, state.positions[i + 1]!, state.positions[i + 2]!);
      direction
        .set(state.velocities[i]!, state.velocities[i + 1]!, state.velocities[i + 2]!)
        .normalize();
      quaternion.setFromUnitVectors(UP, direction);
      dummy.quaternion.copy(quaternion);
      dummy.scale.setScalar(scales[index]!);
      dummy.updateMatrix();
      boids.setMatrixAt(index, dummy.matrix);
    }
    boids.instanceMatrix.needsUpdate = true;
  }

  function warmUp(steps: number): void {
    for (let step = 0; step < steps; step += 1) {
      stepFlock(state, 1 / 60, params, null, visibleCount);
    }
  }

  /** Keep the moving flock in frame without taking the camera away from the visitor. */
  function followFlock(dt: number): void {
    if (visibleCount === 0) return;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let index = 0; index < visibleCount; index += 1) {
      cx += state.positions[index * 3]!;
      cy += state.positions[index * 3 + 1]!;
      cz += state.positions[index * 3 + 2]!;
    }
    centroid.set(cx / visibleCount, cy / visibleCount, cz / visibleCount);
    const blend = 1 - Math.exp(-Math.max(0, dt) * 1.5);
    const dx = (centroid.x - orbit.target.x) * blend;
    const dy = (centroid.y - orbit.target.y) * blend;
    const dz = (centroid.z - orbit.target.z) * blend;
    orbit.target.x += dx;
    orbit.target.y += dy;
    orbit.target.z += dz;
    ctx.camera.position.x += dx;
    ctx.camera.position.y += dy;
    ctx.camera.position.z += dz;
  }

  warmUp(WARM_UP_STEPS);
  refreshInstances();

  return {
    update(dt: number) {
      elapsed += dt;
      stepFlock(state, Math.max(0, dt) * speed, params, predator, visibleCount);
      refreshInstances();
      if (marker.visible) {
        marker.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.14);
      }
      followFlock(dt);
      orbit.update(dt);
    },
    resize() {
      if (!userMoved) frameForAspect();
    },
    setParam(id: string, value: ParamValue) {
      if (id === 'pointer' && typeof value === 'string') {
        if (value === 'predator' || value === 'food') {
          params.pointerMode = value as PointerMode;
          markerMaterial.color.set(readToken(value === 'predator' ? 'danger' : 'success'));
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
      refreshInstances();
    },
    setQuality(tier) {
      visibleCount = Math.max(1, Math.round(BOID_COUNT * tier.detail));
      boids.count = visibleCount;
      refreshInstances();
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
      ctx.scene.remove(boids, marker, light, key);
      coneGeometry.dispose();
      boidMaterial.dispose();
      markerGeometry.dispose();
      markerMaterial.dispose();
      light.dispose();
      key.dispose();
    },
  };
}

export default { ...definition, create } satisfies SimulationDefinition;
