import {
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  type Scene,
} from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { DOUBLE_SLIT, wallSegments } from './barrier';
import { SOURCE_X, SOURCE_Z } from './tuning';

export interface TankFixtures {
  showBarrier(open: boolean): void;
  bobSource(time: number, frequency: number, active: boolean): void;
  setTheme(theme: ColorScheme): void;
  dispose(): void;
}

const WALL_THICKNESS = 0.16;
const WALL_HEIGHT = 0.5;
const RIM_LIP = 0.24;
const RIM_HEIGHT = 0.42;

/** The lights, the tank rim, the double-slit wall and the source plunger. */
export function createFixtures(scene: Scene, size: number): TankFixtures {
  const hemisphere = new HemisphereLight();
  hemisphere.intensity = 2.2;
  const key = new DirectionalLight();
  key.position.set(-1, 2, 1);
  key.intensity = 2.4;
  scene.add(hemisphere, key);

  const box = new BoxGeometry(1, 1, 1);

  const wallMaterial = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
  const wall = new Group();
  for (const segment of wallSegments(DOUBLE_SLIT, size)) {
    const depth = segment.zMax - segment.zMin;
    const mesh = new Mesh(box, wallMaterial);
    mesh.scale.set(WALL_THICKNESS, WALL_HEIGHT, depth);
    mesh.position.set(DOUBLE_SLIT.x, 0.1, (segment.zMin + segment.zMax) / 2);
    wall.add(mesh);
  }
  wall.visible = false;
  scene.add(wall);

  const rimMaterial = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.1 });
  const rim = new Group();
  const long = size + RIM_LIP * 2;
  const runs = [
    { x: 0, z: size / 2, sx: long, sz: RIM_LIP },
    { x: 0, z: -size / 2, sx: long, sz: RIM_LIP },
    { x: size / 2, z: 0, sx: RIM_LIP, sz: long },
    { x: -size / 2, z: 0, sx: RIM_LIP, sz: long },
  ];
  for (const run of runs) {
    const mesh = new Mesh(box, rimMaterial);
    mesh.scale.set(run.sx, RIM_HEIGHT, run.sz);
    mesh.position.set(run.x, 0.12, run.z);
    rim.add(mesh);
  }
  scene.add(rim);

  const sourceGeometry = new CylinderGeometry(0.18, 0.22, 0.5, 16);
  const sourceMaterial = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 });
  const source = new Mesh(sourceGeometry, sourceMaterial);
  source.position.set(SOURCE_X, 0.32, SOURCE_Z);
  scene.add(source);

  return {
    showBarrier(open: boolean) {
      wall.visible = !open;
    },
    bobSource(time: number, frequency: number, active: boolean) {
      source.visible = active;
      if (active) {
        source.position.y = 0.32 + Math.sin(2 * Math.PI * frequency * time) * 0.1;
      }
    },
    setTheme(theme: ColorScheme) {
      wallMaterial.color.set(readToken('text-dim'));
      rimMaterial.color.set(readToken('text-dim'));
      sourceMaterial.color.set(readToken('accent'));
      sourceMaterial.emissive.set(readToken('accent'));
      sourceMaterial.emissiveIntensity = theme === 'dark' ? 0.35 : 0.2;
    },
    dispose() {
      scene.remove(hemisphere, key, wall, rim, source);
      box.dispose();
      sourceGeometry.dispose();
      wallMaterial.dispose();
      rimMaterial.dispose();
      sourceMaterial.dispose();
    },
  };
}
