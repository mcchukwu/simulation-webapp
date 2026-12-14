import { clamp } from '../../../lib/math';

/** World size of the square tank, in scene units. */
export const TANK_SIZE = 12;

/**
 * The 2D five-point leapfrog is stable while c*dt/dx is at most 1/sqrt(2),
 * about 0.7071. We clamp a little below the bound, because sitting exactly on
 * it lets round-off grow instead of cancelling.
 */
export const CFL_LIMIT = 0.7;

const DEFAULT_DAMPING = 0.04;

export interface Tank {
  size: number;
  /** Cells per side. Odd, so the centre of the tank is a cell. */
  n: number;
  dx: number;
  /** Amplitude decay per second. */
  damping: number;
  current: Float32Array;
  previous: Float32Array;
  next: Float32Array;
  /** 1 marks a solid cell: a wall, kept at zero height. */
  barrier: Uint8Array;
}

export interface TankOptions {
  n: number;
  size?: number;
  damping?: number;
}

/** World coordinate of the centre of one cell along either axis. */
export function cellCentre(tank: Tank, index: number): number {
  return -tank.size / 2 + (index + 0.5) * tank.dx;
}

export function createTank(options: TankOptions): Tank {
  const n = Math.max(17, Math.floor(options.n) | 1);
  const size = options.size ?? TANK_SIZE;
  const dx = size / (n - 1);
  const cells = n * n;

  return {
    size,
    n,
    dx,
    damping: Math.max(0, options.damping ?? DEFAULT_DAMPING),
    current: new Float32Array(cells),
    previous: new Float32Array(cells),
    next: new Float32Array(cells),
    barrier: new Uint8Array(cells),
  };
}

/** Clears the field but keeps the grid and the walls. */
export function clearTank(tank: Tank): void {
  tank.current.fill(0);
  tank.previous.fill(0);
  tank.next.fill(0);
}

/** The Courant number actually stepped, after the stability clamp. */
export function courant(speed: number, dt: number, dx: number): number {
  if (!Number.isFinite(speed) || !Number.isFinite(dt) || !Number.isFinite(dx) || dx <= 0) {
    return 0;
  }
  return clamp((speed * dt) / dx, 0, CFL_LIMIT);
}

/**
 * One leapfrog step of h_tt = c^2 laplacian(h). The four outer edges use a
 * first-order Mur condition, so an outgoing wave leaves the tank instead of
 * reflecting off a wall.
 */
export function stepTank(tank: Tank, dt: number, speed: number): void {
  const { n, current, previous, next, barrier, damping } = tank;
  const c = courant(speed, dt, tank.dx);
  const c2 = c * c;
  const decay = Math.exp(-damping * dt);
  const mur = (c - 1) / (c + 1);

  for (let j = 1; j < n - 1; j += 1) {
    for (let i = 1; i < n - 1; i += 1) {
      const k = j * n + i;
      if (barrier[k] === 1) {
        next[k] = 0;
        continue;
      }
      const laplacian =
        current[k - 1]! + current[k + 1]! + current[k - n]! + current[k + n]! - 4 * current[k]!;
      next[k] = (2 * current[k]! - previous[k]! + c2 * laplacian) * decay;
    }
  }

  for (let j = 1; j < n - 1; j += 1) {
    const left = j * n;
    const right = left + n - 1;
    if (barrier[left] === 1) next[left] = 0;
    else next[left] = (current[left + 1]! + mur * (next[left + 1]! - current[left]!)) * decay;
    if (barrier[right] === 1) next[right] = 0;
    else next[right] = (current[right - 1]! + mur * (next[right - 1]! - current[right]!)) * decay;
  }

  for (let i = 1; i < n - 1; i += 1) {
    const bottom = i;
    const top = (n - 1) * n + i;
    if (barrier[bottom] === 1) next[bottom] = 0;
    else {
      next[bottom] = (current[bottom + n]! + mur * (next[bottom + n]! - current[bottom]!)) * decay;
    }
    if (barrier[top] === 1) next[top] = 0;
    else next[top] = (current[top - n]! + mur * (next[top - n]! - current[top]!)) * decay;
  }

  const last = n - 1;
  next[0] = (next[1]! + next[n]!) * 0.5 * decay;
  next[last] = (next[last - 1]! + next[last + n]!) * 0.5 * decay;
  next[last * n] = (next[last * n + 1]! + next[last * n - n]!) * 0.5 * decay;
  next[last * n + last] = (next[last * n + last - 1]! + next[last * n - 1]!) * 0.5 * decay;

  tank.previous = current;
  tank.current = next;
  tank.next = previous;
}

function resampleField(from: Tank, to: Tank, source: Float32Array, target: Float32Array): void {
  const last = from.n - 1;
  for (let j = 0; j < to.n; j += 1) {
    const z = cellCentre(to, j);
    const sourceZ = clamp((z + from.size / 2) / from.dx - 0.5, 0, last);
    const j0 = Math.floor(sourceZ);
    const j1 = Math.min(j0 + 1, last);
    const tz = sourceZ - j0;
    for (let i = 0; i < to.n; i += 1) {
      const x = cellCentre(to, i);
      const sourceX = clamp((x + from.size / 2) / from.dx - 0.5, 0, last);
      const i0 = Math.floor(sourceX);
      const i1 = Math.min(i0 + 1, last);
      const tx = sourceX - i0;
      const low = source[j0 * from.n + i0]! * (1 - tx) + source[j0 * from.n + i1]! * tx;
      const high = source[j1 * from.n + i0]! * (1 - tx) + source[j1 * from.n + i1]! * tx;
      const k = j * to.n + i;
      target[k] = to.barrier[k] === 1 ? 0 : low * (1 - tz) + high * tz;
    }
  }
}

/** Bilinearly moves the current and previous fields onto another grid; walls stay zero. */
export function resampleTank(from: Tank, to: Tank): void {
  resampleField(from, to, from.current, to.current);
  resampleField(from, to, from.previous, to.previous);
  to.next.fill(0);
}

/** Mean height squared, the field's energy density. */
export function meanSquare(tank: Tank): number {
  let total = 0;
  for (let k = 0; k < tank.current.length; k += 1) {
    const height = tank.current[k]!;
    total += height * height;
  }
  return total / tank.current.length;
}
