import {
  BoxGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  RingGeometry,
  Vector3,
} from 'three';
import type { Scene } from 'three';
import { readToken } from '../../../design/readToken';
import { LOOP_LENGTH, MAX_CARS, MAX_SPEED, type TrafficState } from './model';
import { CAR_LENGTH_SCENE, CAR_WIDTH_SCENE, ROAD_RADIUS, ROAD_WIDTH, loopPose } from './path';

const ARROW_COUNT = 8;
const ARROW_OFFSET = 18;

export interface TrafficScene {
  refresh(state: TrafficState, spin?: number): void;
  setTheme(): void;
  dispose(): void;
}

export function createTrafficScene(scene: Scene): TrafficScene {
  const group = new Group();
  const roadMaterial = new MeshBasicMaterial({ color: readToken('surface'), side: DoubleSide });
  const edgeMaterial = new MeshBasicMaterial({
    color: readToken('text-dim'),
    transparent: true,
    opacity: 0.45,
  });
  const bodyMaterial = new MeshBasicMaterial();
  const cabinMaterial = new MeshBasicMaterial({ color: readToken('bg') });
  const hubMaterial = new MeshBasicMaterial({ color: readToken('surface'), side: DoubleSide });
  const hubAccentMaterial = new MeshBasicMaterial({
    color: readToken('accent'),
    transparent: true,
    opacity: 0.65,
    side: DoubleSide,
  });
  const dangerColor = new Color();
  const warningColor = new Color();
  const accentColor = new Color();

  function readColors(): void {
    roadMaterial.color.set(readToken('surface'));
    edgeMaterial.color.set(readToken('text-dim'));
    cabinMaterial.color.set(readToken('bg'));
    hubMaterial.color.set(readToken('surface'));
    hubAccentMaterial.color.set(readToken('accent'));
    dangerColor.set(readToken('danger'));
    warningColor.set(readToken('warning'));
    accentColor.set(readToken('accent'));
  }

  const geometries: { dispose(): void }[] = [];
  function track<T extends { dispose(): void }>(geometry: T): T {
    geometries.push(geometry);
    return geometry;
  }

  const road = new Mesh(
    track(new RingGeometry(ROAD_RADIUS - ROAD_WIDTH / 2, ROAD_RADIUS + ROAD_WIDTH / 2, 96)),
    roadMaterial,
  );
  road.rotation.x = -Math.PI / 2;
  group.add(road);

  for (const radius of [ROAD_RADIUS - ROAD_WIDTH / 2 + 0.04, ROAD_RADIUS + ROAD_WIDTH / 2 - 0.04]) {
    const edge = new Mesh(track(new RingGeometry(radius, radius + 0.08, 96)), edgeMaterial);
    edge.rotation.x = -Math.PI / 2;
    edge.position.y = 0.01;
    group.add(edge);
  }

  const arrowGeometry = track(new CircleGeometry(0.2, 3));
  arrowGeometry.rotateX(-Math.PI / 2);
  const arrows = new InstancedMesh(arrowGeometry, edgeMaterial, ARROW_COUNT);
  const arrowMatrix = new Matrix4();
  const arrowQuaternion = new Quaternion();
  const arrowEuler = new Euler();
  const arrowScale = new Vector3(1, 1, 1);
  const arrowPose = { x: 0, z: 0, yaw: 0 };
  for (let index = 0; index < ARROW_COUNT; index += 1) {
    const offset = ARROW_OFFSET + (index / ARROW_COUNT) * LOOP_LENGTH;
    loopPose(offset, arrowPose);
    arrowEuler.set(0, arrowPose.yaw, 0);
    arrowQuaternion.setFromEuler(arrowEuler);
    arrowMatrix.compose(new Vector3(arrowPose.x, 0.02, arrowPose.z), arrowQuaternion, arrowScale);
    arrows.setMatrixAt(index, arrowMatrix);
  }
  arrows.instanceMatrix.needsUpdate = true;
  group.add(arrows);

  const hub = new Group();
  const hubDisc = new Mesh(track(new CircleGeometry(3.1, 48)), hubMaterial);
  hubDisc.rotation.x = -Math.PI / 2;
  hubDisc.position.y = 0.015;
  const hubArc = new Mesh(
    track(new RingGeometry(1.85, 2.1, 32, 1, 0, Math.PI * 1.15)),
    hubAccentMaterial,
  );
  hubArc.rotation.x = -Math.PI / 2;
  hubArc.position.y = 0.03;
  const hubArcTail = new Mesh(
    track(new RingGeometry(1.85, 2.1, 32, 1, Math.PI, Math.PI * 1.15)),
    hubAccentMaterial,
  );
  hubArcTail.rotation.x = -Math.PI / 2;
  hubArcTail.position.y = 0.03;
  hub.add(hubDisc, hubArc, hubArcTail);
  group.add(hub);

  const bodyGeometry = track(new BoxGeometry(CAR_LENGTH_SCENE, 0.16, CAR_WIDTH_SCENE));
  bodyGeometry.translate(0, 0.14, 0);
  const cabinGeometry = track(
    new BoxGeometry(CAR_LENGTH_SCENE * 0.42, 0.11, CAR_WIDTH_SCENE * 0.72),
  );
  cabinGeometry.translate(-CAR_LENGTH_SCENE * 0.04, 0.24, 0);
  const bodies = new InstancedMesh(bodyGeometry, bodyMaterial, MAX_CARS);
  const cabins = new InstancedMesh(cabinGeometry, cabinMaterial, MAX_CARS);
  bodies.instanceMatrix.setUsage(DynamicDrawUsage);
  cabins.instanceMatrix.setUsage(DynamicDrawUsage);
  group.add(bodies, cabins);
  scene.add(group);

  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const euler = new Euler();
  const position = new Vector3();
  const scale = new Vector3(1, 1, 1);
  const color = new Color();
  const pose = { x: 0, z: 0, yaw: 0 };

  function colorFor(fraction: number): Color {
    if (fraction < 0.15) return color.copy(dangerColor);
    if (fraction < 0.4) return color.copy(dangerColor).lerp(warningColor, (fraction - 0.15) / 0.25);
    if (fraction < 0.75) return color.copy(warningColor).lerp(accentColor, (fraction - 0.4) / 0.35);
    return color.copy(accentColor);
  }

  function refresh(state: TrafficState, spin = 0): void {
    if (spin !== 0) hub.rotation.y += spin;
    const count = Math.min(state.count, MAX_CARS);
    bodies.count = count;
    cabins.count = count;
    for (let index = 0; index < count; index += 1) {
      loopPose(state.positions[index]!, pose);
      position.set(pose.x, 0, pose.z);
      euler.set(0, pose.yaw, 0);
      rotation.setFromEuler(euler);
      matrix.compose(position, rotation, scale);
      bodies.setMatrixAt(index, matrix);
      cabins.setMatrixAt(index, matrix);
      const fraction = state.brakes[index]! > 0 ? 0 : state.speeds[index]! / MAX_SPEED;
      bodies.setColorAt(index, colorFor(fraction));
    }
    bodies.instanceMatrix.needsUpdate = true;
    cabins.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  }

  readColors();

  return {
    refresh,
    setTheme() {
      readColors();
    },
    dispose() {
      scene.remove(group);
      roadMaterial.dispose();
      edgeMaterial.dispose();
      bodyMaterial.dispose();
      cabinMaterial.dispose();
      hubMaterial.dispose();
      hubAccentMaterial.dispose();
      for (const geometry of geometries) geometry.dispose();
    },
  };
}
