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
  Quaternion,
  type Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import { readToken } from '../../../design/readToken';
import type { PointerMode, Predator } from './forces';
import type { FlockState } from './model';

export const BOID_COUNT = 1500;
const CONE_RADIUS = 0.3;
const CONE_HEIGHT = 1.15;
const COLOUR_PATTERN = ['accent', 'accent', 'accent', 'accent', 'glow', 'glow-warm'] as const;
const UP = new Vector3(0, 1, 0);

export interface BoidField {
  setCount(count: number): void;
  setTheme(mode: PointerMode): void;
  setPointerMode(mode: PointerMode): void;
  refresh(state: FlockState, count: number): void;
  placeMarker(point: Predator | null): void;
  pulse(seconds: number): void;
  dispose(): void;
}

/** The cones, their token colours, the marker and the two lights. */
export function createBoidField(scene: Scene): BoidField {
  const coneGeometry = new ConeGeometry(CONE_RADIUS, CONE_HEIGHT, 5);
  const material = new MeshStandardMaterial({
    roughness: 0.55,
    metalness: 0.1,
    flatShading: true,
  });
  const mesh = new InstancedMesh(coneGeometry, material, BOID_COUNT);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const light = new HemisphereLight();
  light.intensity = 2.2;
  const key = new DirectionalLight();
  key.position.set(1, 1.4, 0.8);
  key.intensity = 2.4;
  scene.add(light, key);

  const markerGeometry = new SphereGeometry(1.1, 18, 12);
  const markerMaterial = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  const marker = new Mesh(markerGeometry, markerMaterial);
  marker.visible = false;
  scene.add(marker);

  const dummy = new Object3D();
  const direction = new Vector3();
  const quaternion = new Quaternion();
  const palette = COLOUR_PATTERN.map(() => new Color());
  const scales = new Float32Array(BOID_COUNT);

  function readPalette(): void {
    for (let index = 0; index < COLOUR_PATTERN.length; index += 1) {
      palette[index]!.set(readToken(COLOUR_PATTERN[index]!));
    }
  }

  readPalette();
  for (let index = 0; index < BOID_COUNT; index += 1) {
    scales[index] = 0.8 + (((index * 37) % 11) / 11) * 0.45;
    mesh.setColorAt(index, palette[index % palette.length]!);
  }
  mesh.instanceColor!.needsUpdate = true;

  function paint(mode: PointerMode): void {
    readPalette();
    for (let index = 0; index < BOID_COUNT; index += 1) {
      mesh.setColorAt(index, palette[index % palette.length]!);
    }
    mesh.instanceColor!.needsUpdate = true;
    markerMaterial.color.set(readToken(mode === 'predator' ? 'danger' : 'success'));
  }

  return {
    setCount(count: number) {
      mesh.count = count;
    },
    setTheme(mode: PointerMode) {
      paint(mode);
    },
    setPointerMode(mode: PointerMode) {
      markerMaterial.color.set(readToken(mode === 'predator' ? 'danger' : 'success'));
    },
    refresh(state: FlockState, count: number) {
      for (let index = 0; index < count; index += 1) {
        const i = index * 3;
        dummy.position.set(state.positions[i]!, state.positions[i + 1]!, state.positions[i + 2]!);
        direction
          .set(state.velocities[i]!, state.velocities[i + 1]!, state.velocities[i + 2]!)
          .normalize();
        quaternion.setFromUnitVectors(UP, direction);
        dummy.quaternion.copy(quaternion);
        dummy.scale.setScalar(scales[index]!);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    placeMarker(point: Predator | null) {
      if (point === null) {
        marker.visible = false;
        return;
      }
      marker.position.set(point.x, point.y, point.z);
      marker.visible = true;
    },
    pulse(seconds: number) {
      if (!marker.visible) return;
      marker.scale.setScalar(1 + Math.sin(seconds * 5) * 0.14);
    },
    dispose() {
      scene.remove(mesh, marker, light, key);
      coneGeometry.dispose();
      material.dispose();
      markerGeometry.dispose();
      markerMaterial.dispose();
      light.dispose();
      key.dispose();
    },
  };
}
