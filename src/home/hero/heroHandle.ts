import type { ColorScheme } from '../../engine/contract';

export interface HeroOptions {
  /** Page theme at mount. Defaults to dark. */
  theme?: ColorScheme;
  /** Called when the WebGL context is lost. The page falls back to the poster. */
  onLost?: () => void;
}

export interface HeroSnapshot {
  rotationX: number;
  rotationZ: number;
  cameraX: number;
  cameraY: number;
  novaCount: number;
  clearColor: string;
  clearAlpha: number;
  builds: string[];
  frames: number;
  renders: number;
}

export interface HeroHandle {
  setTheme(theme: ColorScheme): void;
  /** Parallaxes the sky towards a point in hero CSS pixels. */
  setPointer(x: number, y: number): void;
  pointerLeave(): void;
  /** Fires a supernova at a point in hero CSS pixels. */
  tap(x: number, y: number): void;
  /** Drags the disk by a pixel delta. */
  dragBy(dx: number, dy: number): void;
  /** Current state, used by the browser tests to observe the scene. */
  snapshot(): HeroSnapshot;
  dispose(): void;
}
