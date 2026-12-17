import type { ComponentType } from 'react';
import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { QualityTier } from './quality';
import type { ViewInsets } from './viewInsets';

export type ParamValue = number | string | boolean;

export type ColorScheme = 'light' | 'dark';

/** Latest numbers, flags or short strings a simulation exposes to its own UI. */
export type SimulationRead = Readonly<Record<string, number | string | boolean>>;

/** One control the engine builds for a simulation. Defaults live on the spec. */
export type ControlSpec =
  | {
      kind: 'range';
      id: string;
      label: string;
      min: number;
      max: number;
      step: number;
      default: number;
      unit?: string;
    }
  | {
      kind: 'choice';
      id: string;
      label: string;
      options: { value: string; label: string }[];
      default: string;
    }
  | {
      kind: 'toggle';
      id: string;
      label: string;
      default: boolean;
    };

export const AMBIENT_PROFILES = ['space', 'water', 'wind', 'electric', 'swarm', 'none'] as const;

export type AmbientProfile = (typeof AMBIENT_PROFILES)[number];

export const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export interface SimMeta {
  slug: string;
  title: string;
  summary: string;
  category: string;
  difficulty: Difficulty;
  about?: string;
  howToPlay?: string;
  assumptions?: string[];
}

/** A pointer event in CSS pixels from the canvas top left, plus normalised coordinates. */
export interface PointerInfo {
  type: 'down' | 'move' | 'up' | 'leave' | 'cancel';
  x: number;
  y: number;
  width: number;
  height: number;
  ndcX: number;
  ndcY: number;
  /** The browser pointer type, such as mouse, pen or touch. */
  pointerType?: string;
}

/**
 * Everything the engine owns and lends to a simulation. The scene, camera and
 * renderer are shared for the life of the mount. `quality` is updated when the
 * governor changes tier.
 */
export interface SimContext {
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  rng: () => number;
  quality: QualityTier;
  /** The page theme at mount and after every setTheme call. */
  theme: ColorScheme;
  width: number;
  height: number;
}

export interface SimInstance {
  /** Called with a fixed dt in seconds. Never reads the clock itself. */
  update(dt: number): void;
  setParam(id: string, value: ParamValue): void;
  reset(seed: number): void;
  pointer?(event: PointerInfo): void;
  resize?(width: number, height: number): void;
  /** Called when the quality governor changes tier. */
  setQuality?(tier: QualityTier): void;
  /** Called when the page theme changes, so materials can follow it. */
  setTheme?(theme: ColorScheme): void;
  /** HUD insets in CSS pixels, called after mount and whenever they change. */
  setInsets?(insets: ViewInsets): void;
  /** 0 to 1, drives ambient sound intensity. */
  energy?(): number;
  /** Commands from a bespoke page UI, such as brake, add, open or destroy. */
  action?(id: string, payload?: unknown): void;
  /** Latest numbers, flags or short strings for custom readouts and charts. */
  read?(): SimulationRead;
  dispose(): void;
}

export interface Preset {
  id: string;
  label: string;
  params: Record<string, ParamValue>;
}

/** Props passed to an optional folder-local ui.tsx component. */
export interface SimUiProps {
  meta: SimMeta;
  controls: readonly ControlSpec[];
  presets: readonly Preset[];
  params: Readonly<Record<string, ParamValue>>;
  setParam(id: string, value: ParamValue): void;
  applyPreset(preset: Preset): void;
  playing: boolean;
  play(): void;
  pause(): void;
  togglePlay(): void;
  reset(): void;
  action(id: string, payload?: unknown): void;
  read(): SimulationRead;
  theme: ColorScheme;
  tier: QualityTier;
  /** Replaces the extra space reserved by this UI so the camera stays clear. */
  reportInsets(insets: Partial<ViewInsets>): void;
}

export type SimUiComponent = ComponentType<SimUiProps>;

export interface SimulationDefinition {
  meta: SimMeta;
  controls: ControlSpec[];
  presets?: Preset[];
  ambient?: AmbientProfile;
  /** Seconds per fixed update. Defaults to 1/60; values below 1/1000 are raised to it. */
  fixedStep?: number;
  create(ctx: SimContext): SimInstance | Promise<SimInstance>;
}
