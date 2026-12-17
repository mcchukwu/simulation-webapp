export const ROAD_START = -85;
export const ROAD_END = 35;
export const CROSS_Z = 20;
export const CAR_LENGTH = 4.5;
export const LANE_WIDTH = 3.6;
export const MAX_SPEED = 16;
export const MIN_GAP = 2;
export const MAX_CARS = 96;
export const MERGE_EARLY_Z = -24;
export const MERGE_LATE_Z = 8;
export const MERGE_ZONE = 26;
export const YIELD_TIME = 2.6;
export const BASE_HEADWAY = 0.58;
export const FORCE_MARGIN = 2.5;
export const CROSS_RING_SIZE = 128;
export const EVENT_THANKS = 1;
export const EVENT_CUTOFF = 2;
export const EVENT_WAITING = 3;
export const MAX_EVENTS = MAX_CARS * 2;
export const ACCEL_MAX = 1.8;
export const DECEL_COMFORT = 2.2;
export const MAX_BRAKE = 8;
export const WAIT_TIME = 0.7;
export const WAIT_SPEED = 1.5;
export const YIELD_SPEED_FACTOR = 0.9;
export const WALL_BRAKE_ZONE = 6;

export interface MergeParams {
  /** Cars per minute arriving across both lanes. */
  flow: number;
  /** 0 merges early, 100 merges at the cones. */
  mergeAt: number;
  /** Open-lane drivers leave room for the next merging car. */
  takeTurns: boolean;
}

export interface MergeEvent {
  kind: number;
  car: number;
  other: number;
}

export interface MergeState {
  count: number;
  ids: Int32Array;
  lanes: Uint8Array;
  z: Float64Array;
  speeds: Float64Array;
  desired: Float64Array;
  patience: Float64Array;
  laneMix: Float64Array;
  yieldTimer: Float64Array;
  brakeLight: Uint8Array;
  signaling: Uint8Array;
  spawnTime: Float64Array;
  waitTime: Float64Array;
  waitingNotified: Uint8Array;
  eventCount: number;
  eventKind: Uint8Array;
  eventCar: Int32Array;
  eventOther: Int32Array;
  spawnTimer: number;
  nextLane: number;
  nextId: number;
  elapsed: number;
  passed: number;
  merged: number;
  conflicts: number;
  waves: number;
  crossHead: number;
  crossCount: number;
  crossTimes: Float64Array;
  crossDelays: Float64Array;
  scratch: Int32Array;
  nextZ: Float64Array;
  nextSpeed: Float64Array;
}

export function mergePointZ(params: MergeParams): number {
  const percent = Math.min(
    100,
    Math.max(0, Number.isFinite(params.mergeAt) ? params.mergeAt : 100),
  );
  return MERGE_EARLY_Z + ((MERGE_LATE_Z - MERGE_EARLY_Z) * percent) / 100;
}

/** Highest car centre still allowed in the closing lane. */
export function laneEndZ(params: MergeParams): number {
  return mergePointZ(params) - CAR_LENGTH;
}

export function createMergeState(params: MergeParams): MergeState {
  const flow = Math.max(6, Number.isFinite(params.flow) ? params.flow : 54);
  return {
    count: 0,
    ids: new Int32Array(MAX_CARS),
    lanes: new Uint8Array(MAX_CARS),
    z: new Float64Array(MAX_CARS),
    speeds: new Float64Array(MAX_CARS),
    desired: new Float64Array(MAX_CARS),
    patience: new Float64Array(MAX_CARS),
    laneMix: new Float64Array(MAX_CARS),
    yieldTimer: new Float64Array(MAX_CARS),
    brakeLight: new Uint8Array(MAX_CARS),
    signaling: new Uint8Array(MAX_CARS),
    spawnTime: new Float64Array(MAX_CARS),
    waitTime: new Float64Array(MAX_CARS),
    waitingNotified: new Uint8Array(MAX_CARS),
    eventCount: 0,
    eventKind: new Uint8Array(MAX_EVENTS),
    eventCar: new Int32Array(MAX_EVENTS),
    eventOther: new Int32Array(MAX_EVENTS),
    spawnTimer: 60 / (2 * flow),
    nextLane: 0,
    nextId: 1,
    elapsed: 0,
    passed: 0,
    merged: 0,
    conflicts: 0,
    waves: 0,
    crossHead: 0,
    crossCount: 0,
    crossTimes: new Float64Array(CROSS_RING_SIZE),
    crossDelays: new Float64Array(CROSS_RING_SIZE),
    scratch: new Int32Array(MAX_CARS),
    nextZ: new Float64Array(MAX_CARS),
    nextSpeed: new Float64Array(MAX_CARS),
  };
}

export function resetMergeState(state: MergeState, params: MergeParams): void {
  state.count = 0;
  state.eventCount = 0;
  state.spawnTimer = 60 / (2 * Math.max(6, params.flow));
  state.nextLane = 0;
  state.nextId = 1;
  state.elapsed = 0;
  state.passed = 0;
  state.merged = 0;
  state.conflicts = 0;
  state.waves = 0;
  state.crossHead = 0;
  state.crossCount = 0;
}

export function eventList(state: MergeState): MergeEvent[] {
  const out: MergeEvent[] = [];
  for (let index = 0; index < state.eventCount; index += 1) {
    out.push({
      kind: state.eventKind[index]!,
      car: state.eventCar[index]!,
      other: state.eventOther[index]!,
    });
  }
  return out;
}

export function emitEvent(state: MergeState, kind: number, car: number, other = 0): void {
  if (state.eventCount >= MAX_EVENTS) return;
  const index = state.eventCount;
  state.eventKind[index] = kind;
  state.eventCar[index] = car;
  state.eventOther[index] = other;
  state.eventCount = index + 1;
}

/** Find a car by its stable id. Returns -1 when it has left the road. */
export function findCar(state: MergeState, id: number): number {
  for (let index = 0; index < state.count; index += 1) {
    if (state.ids[index] === id) return index;
  }
  return -1;
}
