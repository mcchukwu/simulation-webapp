import {
  BoxGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
} from 'three';
import type { Scene } from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { LANE_WIDTH, ROAD_END } from './model';
import { CLOSING_LANE_X, TAPER_HANDLE_OFFSET, TAPER_LENGTH, TAPER_START, taperPoint } from './path';

const MAX_CONES = 24;
const TAPER_CONES = 7;

export interface RoadMarkers {
  setMergePoint(mergePoint: number): void;
  setTheme(theme: ColorScheme): void;
  dispose(): void;
}

export function createRoadMarkers(scene: Scene, initialTheme: ColorScheme): RoadMarkers {
  const group = new Group();
  scene.add(group);
  const geometries: { dispose(): void }[] = [];
  const materials: MeshBasicMaterial[] = [];
  function track<T extends { dispose(): void }>(item: T): T {
    geometries.push(item);
    return item;
  }
  function material(color: string, opacity: number, side?: typeof DoubleSide) {
    const next = new MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side,
      depthWrite: false,
    });
    materials.push(next);
    return next;
  }

  const coneMat = material(readToken('warning'), 1);
  coneMat.transparent = false;
  coneMat.depthWrite = true;
  const closedMat = material(readToken('warning'), 0.14, DoubleSide);
  const lineMat = material(readToken('warning'), 0.8, DoubleSide);
  const accentMat = material(readToken('accent'), 0.9, DoubleSide);

  const closedOverlay = new Mesh(track(new PlaneGeometry(1, 1)), closedMat);
  closedOverlay.rotation.x = -Math.PI / 2;
  closedOverlay.position.y = 0.016;
  group.add(closedOverlay);

  const closedLine = new Mesh(track(new PlaneGeometry(1, 1)), lineMat);
  closedLine.rotation.x = -Math.PI / 2;
  closedLine.position.y = 0.018;
  group.add(closedLine);

  const coneMesh = new InstancedMesh(track(new ConeGeometry(0.26, 0.72, 10)), coneMat, MAX_CONES);
  coneMesh.frustumCulled = false;
  group.add(coneMesh);

  const handle = new Group();
  const ring = new Mesh(track(new RingGeometry(1.55, 1.82, 32)), accentMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  const marker = new Mesh(track(new OctahedronGeometry(0.42, 0)), accentMat);
  marker.position.y = 1.7;
  const stem = new Mesh(track(new BoxGeometry(0.05, 1.1, 0.05)), accentMat);
  stem.position.y = 1.05;
  handle.add(ring, marker, stem);
  group.add(handle);

  const matrix = new Matrix4();

  function setMergePoint(mergePoint: number): void {
    const taperStart = mergePoint + TAPER_START;
    const closedStart = taperStart + TAPER_LENGTH;
    const closedEnd = ROAD_END + 2;
    const closedLength = closedEnd - closedStart;

    closedOverlay.visible = closedLength > 0.5;
    if (closedOverlay.visible) {
      closedOverlay.position.set(CLOSING_LANE_X, 0.016, (closedStart + closedEnd) / 2);
      closedOverlay.scale.set(LANE_WIDTH, closedLength, 1);
    }
    closedLine.visible = closedLength > 0.5;
    if (closedLine.visible) {
      closedLine.position.set(0, 0.018, (closedStart + closedEnd) / 2);
      closedLine.scale.set(0.12, closedLength, 1);
    }

    let cones = 0;
    for (let index = 0; index < TAPER_CONES; index += 1) {
      const point = taperPoint(mergePoint, index / (TAPER_CONES - 1));
      matrix.makeTranslation(point.x, 0.36, point.z);
      coneMesh.setMatrixAt(cones, matrix);
      cones += 1;
    }
    for (let z = closedStart + 5; z <= ROAD_END; z += 9) {
      if (cones >= MAX_CONES) break;
      matrix.makeTranslation(0, 0.36, z);
      coneMesh.setMatrixAt(cones, matrix);
      cones += 1;
    }
    coneMesh.count = cones;
    coneMesh.instanceMatrix.needsUpdate = true;
    handle.position.set(CLOSING_LANE_X, 0, mergePoint + TAPER_HANDLE_OFFSET);
  }

  function readColors(theme: ColorScheme): void {
    const light = theme === 'light';
    coneMat.color.set(readToken(light ? 'glow-warm' : 'warning'));
    closedMat.color.set(readToken(light ? 'glow-warm' : 'warning'));
    closedMat.opacity = light ? 0.24 : 0.14;
    lineMat.color.set(readToken(light ? 'glow-warm' : 'warning'));
    accentMat.color.set(readToken(light ? 'glow' : 'accent'));
  }

  readColors(initialTheme);

  return {
    setMergePoint,
    setTheme(theme) {
      readColors(theme);
    },
    dispose() {
      scene.remove(group);
      for (const item of materials) item.dispose();
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
