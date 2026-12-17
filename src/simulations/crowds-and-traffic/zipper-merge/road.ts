import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three';
import type { MeshBasicMaterialParameters, Scene } from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { CROSS_Z, LANE_WIDTH, ROAD_END, ROAD_START } from './model';
import { CLOSING_LANE_X, OPEN_LANE_X, ROAD_HALF_WIDTH, TAPER_START } from './path';
import { createRoadMarkers } from './roadMarkers';

const ROAD_LENGTH = ROAD_END - ROAD_START + 8;
const ROAD_CENTER = (ROAD_END + ROAD_START) / 2;
const MAX_DASHES = 44;
const MAX_ARROWS = 16;

export interface RoadScene {
  setMergePoint(mergePoint: number): void;
  setTheme(theme: ColorScheme): void;
  dispose(): void;
}

function arrowGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array([
        -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 0, 0.65, -0.5, 0, -0.5, 0, 0, 0.65, 0.5, 0, -0.5,
      ]),
      3,
    ),
  );
  return geometry;
}

export function createRoadScene(scene: Scene, initialTheme: ColorScheme): RoadScene {
  const group = new Group();
  scene.add(group);
  const markers = createRoadMarkers(scene, initialTheme);

  const materials: MeshBasicMaterial[] = [];
  function material(color: string, extra: MeshBasicMaterialParameters = {}) {
    const next = new MeshBasicMaterial({ color, ...extra });
    materials.push(next);
    return next;
  }

  const roadMat = material(readToken('surface'), { side: DoubleSide });
  const edgeMat = material(readToken('text-dim'), {
    transparent: true,
    opacity: 0.55,
    side: DoubleSide,
  });
  const dashMat = material(readToken('text-dim'), { transparent: true, opacity: 0.65 });
  const gantryMat = material(readToken('text-dim'));
  const plateMat = material(readToken('warning'), { transparent: true, opacity: 0.55 });
  const geometries: { dispose(): void }[] = [];
  function track<T extends { dispose(): void }>(item: T): T {
    geometries.push(item);
    return item;
  }

  const road = new Mesh(track(new PlaneGeometry(ROAD_HALF_WIDTH * 2, ROAD_LENGTH)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, ROAD_CENTER);
  group.add(road);

  for (const side of [-1, 1]) {
    const edge = new Mesh(track(new PlaneGeometry(0.1, ROAD_LENGTH)), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * (LANE_WIDTH + 0.3), 0.012, ROAD_CENTER);
    group.add(edge);
  }

  const dashMesh = new InstancedMesh(track(new BoxGeometry(0.14, 0.01, 2.2)), dashMat, MAX_DASHES);
  dashMesh.frustumCulled = false;
  group.add(dashMesh);
  const arrowMesh = new InstancedMesh(track(arrowGeometry()), edgeMat, MAX_ARROWS);
  arrowMesh.frustumCulled = false;
  group.add(arrowMesh);

  const gantry = new Group();
  for (const side of [-1, 1]) {
    const post = new Mesh(track(new BoxGeometry(0.18, 2.7, 0.18)), gantryMat);
    post.position.set(side * (ROAD_HALF_WIDTH - 0.12), 1.35, 0);
    gantry.add(post);
  }
  const beam = new Mesh(track(new BoxGeometry(ROAD_HALF_WIDTH * 2, 0.16, 0.18)), gantryMat);
  beam.position.y = 2.7;
  const plate = new Mesh(track(new BoxGeometry(2.4, 0.34, 0.08)), plateMat);
  plate.position.set(OPEN_LANE_X, 2.42, -0.11);
  gantry.add(beam, plate);
  gantry.position.z = CROSS_Z;
  group.add(gantry);

  const matrix = new Matrix4();

  function setMergePoint(mergePoint: number): void {
    const taperStart = mergePoint + TAPER_START;
    let dashes = 0;
    for (let z = ROAD_START + 5; z <= taperStart - 1; z += 5) {
      if (dashes >= MAX_DASHES) break;
      matrix.makeTranslation(0, 0.02, z);
      dashMesh.setMatrixAt(dashes, matrix);
      dashes += 1;
    }
    dashMesh.count = dashes;
    dashMesh.instanceMatrix.needsUpdate = true;

    let arrows = 0;
    for (let z = ROAD_START + 14; z <= ROAD_END - 8; z += 17) {
      if (arrows >= MAX_ARROWS) break;
      matrix.makeTranslation(OPEN_LANE_X, 0.025, z);
      arrowMesh.setMatrixAt(arrows, matrix);
      arrows += 1;
    }
    for (let z = ROAD_START + 22; z <= taperStart - 6; z += 17) {
      if (arrows >= MAX_ARROWS) break;
      matrix.makeTranslation(CLOSING_LANE_X, 0.025, z);
      arrowMesh.setMatrixAt(arrows, matrix);
      arrows += 1;
    }
    arrowMesh.count = arrows;
    arrowMesh.instanceMatrix.needsUpdate = true;
    markers.setMergePoint(mergePoint);
  }

  function readColors(theme: ColorScheme): void {
    const light = theme === 'light';
    roadMat.color.set(readToken(light ? 'shadow' : 'glass'));
    edgeMat.color.set(readToken(light ? 'bg' : 'text-dim'));
    edgeMat.opacity = light ? 0.8 : 0.55;
    dashMat.color.set(readToken(light ? 'bg' : 'text-dim'));
    dashMat.opacity = light ? 0.85 : 0.65;
    gantryMat.color.set(readToken(light ? 'bg' : 'text-dim'));
    plateMat.color.set(readToken(light ? 'glow-warm' : 'warning'));
  }

  readColors(initialTheme);

  return {
    setMergePoint,
    setTheme(theme) {
      readColors(theme);
      markers.setTheme(theme);
    },
    dispose() {
      markers.dispose();
      scene.remove(group);
      for (const item of materials) item.dispose();
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
