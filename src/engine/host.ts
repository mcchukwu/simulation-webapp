import { PerspectiveCamera, Scene } from 'three';
import type {
  ParamValue,
  PointerInfo,
  SimContext,
  SimulationDefinition,
  SimulationRead,
  SimInstance,
} from './contract';
import { advance, maxStepsFor, resolveFixedStep } from './loop';
import { QualityGovernor, effectiveRatioFor, type QualityTier } from './quality';
import { makeRng } from './rng';
import type { ColorScheme } from './contract';
import { createCanvasSession } from './canvasSession';
import { viewOffsetFor, type ViewInsets } from './viewInsets';

export interface AudioIntensity {
  /** Receives instance.energy(), clamped to 0..1, every few rendered frames. */
  setIntensity(value: number): void;
}

export interface HostOptions {
  /** Seed for the context random function and the default reset. Defaults to 1. */
  seed?: number;
  /** Ambient sound sink. Only simulations with energy() feed it. */
  audio?: AudioIntensity;
  /** Start paused even without a reduced motion preference. */
  paused?: boolean;
  /** Accessible name for the focusable canvas. */
  canvasLabel?: string;
  /** Page theme at mount. Defaults to dark. */
  theme?: ColorScheme;
  /** Called when the WebGL context is lost. The host stops the loop first. */
  onContextLost?: () => void;
  /** Called with the starting tier and after every governor change. */
  onTierChange?: (tier: QualityTier) => void;
  /** Called with the starting state and after every start or pause. */
  onPlaybackChange?: (playing: boolean) => void;
}

interface HostDebugSnapshot {
  view: {
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    fullWidth: number;
    fullHeight: number;
  } | null;
  insets: ViewInsets;
}

interface HostDebugWindow extends Window {
  __simHost?: { snapshot(): HostDebugSnapshot };
}

export interface SimHostHandle {
  /** Starts or resumes playback. */
  start(): void;
  pause(): void;
  resume(): void;
  reset(seed?: number): void;
  setParam(id: string, value: ParamValue): void;
  /** Sends a command to a simulation that supports custom UI actions. */
  action(id: string, payload?: unknown): void;
  /** Reads the latest snapshot a simulation exposes to custom UI. */
  read(): SimulationRead;
  /** Moves the camera target into the free area the HUD leaves, in CSS pixels. */
  setViewInsets(insets: ViewInsets): void;
  /** Tells the simulation that the page theme changed. */
  setTheme(theme: ColorScheme): void;
  dispose(): void;
}

/**
 * Creates the canvas, renderer, scene and loop for a simulation.
 *
 * The caller owns the container. The host removes its canvas and releases the
 * renderer on dispose. It starts paused when the visitor asks for reduced
 * motion, and never runs while the tab is hidden or the container is off screen.
 */
export async function mount(
  container: HTMLElement,
  definition: SimulationDefinition,
  options: HostOptions = {},
): Promise<SimHostHandle> {
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 1000);
  camera.position.set(0, 0, 5);

  const mountSeed = options.seed ?? 1;
  const fixedStep = resolveFixedStep(definition.fixedStep);
  const maxSteps = maxStepsFor(fixedStep);
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1;
  let height = 1;
  let userRunning = options.paused !== true && !reduceMotion;
  let disposed = false;
  let instance: SimInstance | null = null;
  let resetSeed = mountSeed;
  let raf = 0;
  let lastFrameMs = 0;
  let accumulator = 0;
  let viewInsets: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  let theme: ColorScheme = options.theme ?? 'dark';
  let energyFrames = 0;

  const session = createCanvasSession({
    container,
    antialias: true,
    onResize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      const aspect = width / height;
      if (camera.aspect !== aspect) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
      applyViewOffset();
      context.width = width;
      context.height = height;
      instance?.resize?.(width, height);
      invalidate();
    },
    onActivity() {
      sync();
      invalidate();
    },
    onContextLost() {
      options.onContextLost?.();
    },
  });

  const canvas = session.canvas;
  canvas.style.touchAction = 'none';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', options.canvasLabel ?? 'Interactive 3D scene');
  width = session.width;
  height = session.height;

  function ratioForTier(tier: QualityTier): number {
    return effectiveRatioFor(tier, width, height, window.devicePixelRatio || 1);
  }

  const governor = new QualityGovernor({ effectiveRatio: ratioForTier });

  const context: SimContext = {
    scene,
    camera,
    renderer: session.renderer,
    rng: makeRng(mountSeed),
    quality: governor.tier,
    theme,
    width,
    height,
  };

  function isRunning(): boolean {
    return userRunning && instance !== null && session.isVisible();
  }

  function notifyPlayback(): void {
    options.onPlaybackChange?.(userRunning);
  }

  function renderScene(): void {
    if (instance && session.isVisible()) {
      session.renderer.render(scene, camera);
    }
  }

  /** Renders immediately only when the loop is paused but the canvas is visible. */
  function invalidate(): void {
    if (!isRunning()) {
      renderScene();
    }
  }

  function applyViewOffset(): void {
    if (disposed) return;
    const offset = viewOffsetFor(width, height, viewInsets);
    if (offset.x === 0 && offset.y === 0) {
      if (camera.view) {
        camera.clearViewOffset();
      }
      return;
    }
    camera.setViewOffset(width, height, offset.x, offset.y, width, height);
  }

  function stopLoop(): void {
    if (raf !== 0) {
      cancelAnimationFrame(raf);
    }
    raf = 0;
    lastFrameMs = 0;
  }

  function frame(now: number): void {
    const active = instance;
    if (!active || !isRunning()) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);

    if (lastFrameMs === 0) {
      lastFrameMs = now;
      return;
    }

    const frameMs = now - lastFrameMs;
    lastFrameMs = now;

    const previousTier = governor.tier;
    const tier = governor.sample(frameMs, now);
    if (tier !== previousTier) {
      context.quality = tier;
      active.setQuality?.(tier);
      session.setPixelRatio(ratioForTier(tier));
      options.onTierChange?.(tier);
    }

    const result = advance(accumulator, frameMs / 1000, fixedStep, maxSteps);
    accumulator = result.acc;
    for (let step = 0; step < result.steps; step += 1) {
      active.update(fixedStep);
    }

    energyFrames += 1;
    if (energyFrames >= 15) {
      energyFrames = 0;
      if (options.audio && active.energy) {
        const value = active.energy();
        if (Number.isFinite(value)) {
          options.audio.setIntensity(Math.min(1, Math.max(0, value)));
        }
      }
    }

    renderScene();
  }

  function startLoop(): void {
    if (raf !== 0 || !isRunning()) {
      return;
    }
    lastFrameMs = 0;
    raf = requestAnimationFrame(frame);
  }

  function sync(): void {
    if (isRunning()) {
      startLoop();
    } else {
      stopLoop();
    }
  }

  function pointerInfo(event: PointerEvent, type: PointerInfo['type']): PointerInfo {
    const rect = canvas.getBoundingClientRect();
    const pointerWidth = Math.max(1, rect.width);
    const pointerHeight = Math.max(1, rect.height);
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    return {
      type,
      x,
      y,
      width: pointerWidth,
      height: pointerHeight,
      ndcX: (x / pointerWidth) * 2 - 1,
      ndcY: -(y / pointerHeight) * 2 + 1,
      pointerType: event.pointerType,
    };
  }

  function dispatchPointer(event: PointerEvent, type: PointerInfo['type']): void {
    instance?.pointer?.(pointerInfo(event, type));
    invalidate();
  }

  function onPointerDown(event: PointerEvent): void {
    if (disposed) return;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // The pointer may already be gone; the simulation can still use the event.
    }
    dispatchPointer(event, 'down');
  }

  function onPointerMove(event: PointerEvent): void {
    if (disposed) return;
    dispatchPointer(event, 'move');
  }

  function onPointerUp(event: PointerEvent): void {
    if (disposed) return;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    dispatchPointer(event, 'up');
  }

  function onPointerCancel(event: PointerEvent): void {
    if (disposed) return;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    dispatchPointer(event, 'cancel');
  }

  function onPointerLeave(event: PointerEvent): void {
    if (disposed) return;
    dispatchPointer(event, 'leave');
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('pointerleave', onPointerLeave);

  const debugWindow = import.meta.env.DEV ? (window as HostDebugWindow) : null;
  const debugHandle = debugWindow
    ? {
        snapshot: (): HostDebugSnapshot => {
          const view = camera.view?.enabled ? camera.view : null;
          return {
            view: view
              ? {
                  offsetX: view.offsetX,
                  offsetY: view.offsetY,
                  width: view.width,
                  height: view.height,
                  fullWidth: view.fullWidth,
                  fullHeight: view.fullHeight,
                }
              : null,
            insets: { ...viewInsets },
          };
        },
      }
    : null;
  if (debugWindow && debugHandle) debugWindow.__simHost = debugHandle;

  const handle: SimHostHandle = {
    start(): void {
      if (disposed) return;
      userRunning = true;
      lastFrameMs = 0;
      sync();
      notifyPlayback();
    },

    pause(): void {
      if (disposed) return;
      userRunning = false;
      sync();
      invalidate();
      notifyPlayback();
    },

    resume(): void {
      handle.start();
    },

    reset(seed = resetSeed): void {
      if (disposed) return;
      resetSeed = seed;
      accumulator = 0;
      instance?.reset(seed);
      invalidate();
    },

    setParam(id: string, value: ParamValue): void {
      if (disposed) return;
      instance?.setParam(id, value);
      invalidate();
    },

    action(id: string, payload?: unknown): void {
      if (disposed) return;
      instance?.action?.(id, payload);
      invalidate();
    },

    read(): SimulationRead {
      if (disposed) return {};
      return instance?.read?.() ?? {};
    },

    setViewInsets(insets: ViewInsets): void {
      if (disposed) return;
      viewInsets = {
        top: insets.top,
        right: insets.right,
        bottom: insets.bottom,
        left: insets.left,
      };
      applyViewOffset();
      instance?.setInsets?.(viewInsets);
      invalidate();
    },

    setTheme(next: ColorScheme): void {
      if (disposed || next === theme) return;
      theme = next;
      context.theme = next;
      instance?.setTheme?.(next);
      invalidate();
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (debugWindow && debugHandle && debugWindow.__simHost === debugHandle) {
        delete debugWindow.__simHost;
      }
      stopLoop();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('pointerleave', onPointerLeave);

      const active = instance;
      instance = null;
      try {
        active?.dispose();
      } finally {
        session.dispose();
      }
    },
  };

  session.setPixelRatio(ratioForTier(governor.tier));
  session.resize();

  try {
    instance = await definition.create(context);
  } catch (error) {
    handle.dispose();
    throw error;
  }

  instance.setInsets?.(viewInsets);
  instance.resize?.(width, height);
  // Link programs while the loading card is up, so the first frame does not
  // block on shader compilation.
  await session.renderer.compileAsync(scene, camera);
  options.onTierChange?.(governor.tier);
  notifyPlayback();
  if (isRunning()) {
    sync();
  } else {
    invalidate();
  }

  return handle;
}
