import {
  BackSide,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { LAUNCH_RADIUS } from './model';

const UP = new Vector3(0, 1, 0);
const LAUNCH = new Vector3(LAUNCH_RADIUS, 0, 0);

export interface OrbitBodies {
  update(dt: number): void;
  setTheme(theme: ColorScheme): void;
  setAim(direction: Vector3, aiming: boolean): void;
  placeSatellite(x: number, z: number, visible: boolean): void;
  dispose(): void;
}

export function createOrbitBodies(scene: Scene, theme: ColorScheme): OrbitBodies {
  const hemisphere = new HemisphereLight();
  hemisphere.intensity = 2.2;
  const key = new DirectionalLight();
  key.position.set(-2, 3, 2);
  key.intensity = 2.4;
  scene.add(hemisphere, key);

  const earthGeometry = new SphereGeometry(1, 48, 32);
  const earthMaterial = new MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 });
  const earth = new Mesh(earthGeometry, earthMaterial);
  scene.add(earth);

  const gridGeometry = new SphereGeometry(1.004, 18, 12);
  const gridMaterial = new MeshBasicMaterial({
    wireframe: true,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const grid = new Mesh(gridGeometry, gridMaterial);
  scene.add(grid);

  const airGeometry = new SphereGeometry(1.075, 32, 20);
  const airMaterial = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.08,
    side: BackSide,
    depthWrite: false,
  });
  const air = new Mesh(airGeometry, airMaterial);
  scene.add(air);

  const towerGeometry = new CylinderGeometry(0.022, 0.032, LAUNCH_RADIUS - 1, 12);
  const towerMaterial = new MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const tower = new Mesh(towerGeometry, towerMaterial);
  tower.rotation.z = -Math.PI / 2;
  tower.position.set((1 + LAUNCH_RADIUS) / 2, 0, 0);
  scene.add(tower);

  const barrelGeometry = new CylinderGeometry(0.024, 0.03, 0.26, 12);
  const barrelMaterial = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  const barrel = new Mesh(barrelGeometry, barrelMaterial);
  scene.add(barrel);

  const handleGeometry = new RingGeometry(0.11, 0.14, 28);
  handleGeometry.rotateX(-Math.PI / 2);
  const handleMaterial = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const handle = new Mesh(handleGeometry, handleMaterial);
  handle.position.set(LAUNCH_RADIUS, 0.02, 0);
  scene.add(handle);

  const satelliteGeometry = new SphereGeometry(0.062, 16, 12);
  const satelliteMaterial = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.2 });
  const satellite = new Mesh(satelliteGeometry, satelliteMaterial);
  satellite.position.copy(LAUNCH);
  scene.add(satellite);

  const barrelPosition = new Vector3();

  function paint(theme: ColorScheme): void {
    earthMaterial.color.set(readToken('info'));
    gridMaterial.color.set(readToken('accent'));
    airMaterial.color.set(readToken('accent'));
    towerMaterial.color.set(readToken('text-dim'));
    barrelMaterial.color.set(readToken('text-dim'));
    handleMaterial.color.set(readToken('accent'));
    satelliteMaterial.color.set(readToken('accent'));
    satelliteMaterial.emissive.set(readToken('accent'));
    satelliteMaterial.emissiveIntensity = theme === 'dark' ? 1 : 0.7;
  }
  paint(theme);

  return {
    update(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      grid.rotation.y += dt * 0.14;
    },
    setTheme(theme) {
      paint(theme);
    },
    setAim(direction, aiming) {
      barrelPosition.copy(LAUNCH).addScaledVector(direction, 0.13);
      barrel.position.copy(barrelPosition);
      barrel.quaternion.setFromUnitVectors(UP, direction);
      handleMaterial.opacity = aiming ? 0.9 : 0.45;
    },
    placeSatellite(x, z, visible) {
      satellite.position.set(x, 0, z);
      satellite.visible = visible;
    },
    dispose() {
      scene.remove(earth, grid, air, tower, barrel, handle, satellite, hemisphere, key);
      earthGeometry.dispose();
      earthMaterial.dispose();
      gridGeometry.dispose();
      gridMaterial.dispose();
      airGeometry.dispose();
      airMaterial.dispose();
      towerGeometry.dispose();
      towerMaterial.dispose();
      barrelGeometry.dispose();
      barrelMaterial.dispose();
      handleGeometry.dispose();
      handleMaterial.dispose();
      satelliteGeometry.dispose();
      satelliteMaterial.dispose();
      hemisphere.dispose();
      key.dispose();
    },
  };
}
