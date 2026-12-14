import { WebGLRenderer } from 'three';
import { observeContextLoss } from './contextLoss';

export interface CanvasSessionOptions {
  container: HTMLElement;
  antialias: boolean;
  /** Called after the drawing buffer follows a new CSS size. */
  onResize(width: number, height: number): void;
  /** Called when the canvas enters or leaves view, the tab hides or a context is lost. */
  onActivity?(): void;
  onContextLost?(): void;
}

export interface CanvasSession {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  width: number;
  height: number;
  /** True when the canvas is on screen, the tab is visible and no context was lost. */
  isVisible(): boolean;
  /** Reads the canvas CSS size and resizes the drawing buffer when it changed. */
  resize(): void;
  setPixelRatio(ratio: number): void;
  dispose(): void;
}

/**
 * The shared canvas lifecycle: one renderer, its size and pixel ratio, the
 * visibility and intersection observers, context loss, and the one safe
 * dispose order. The host and the home hero both run their own loops on top.
 */
export function createCanvasSession(options: CanvasSessionOptions): CanvasSession {
  const { container } = options;
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  container.appendChild(canvas);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: options.antialias,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    canvas.remove();
    throw error;
  }

  let width = Math.max(1, Math.round(canvas.clientWidth));
  let height = Math.max(1, Math.round(canvas.clientHeight));
  let appliedWidth = 0;
  let appliedHeight = 0;
  let ratio = 1;
  let inView = true;
  let lost = false;
  let disposed = false;

  function isVisible(): boolean {
    return inView && !document.hidden && !lost && !disposed;
  }

  function resize(): void {
    if (disposed) return;
    width = Math.max(1, Math.round(canvas.clientWidth));
    height = Math.max(1, Math.round(canvas.clientHeight));
    if (width === appliedWidth && height === appliedHeight) return;
    appliedWidth = width;
    appliedHeight = height;
    renderer.setSize(width, height, false);
    options.onResize(width, height);
  }

  function setPixelRatio(next: number): void {
    if (disposed || next === ratio) return;
    ratio = next;
    renderer.setPixelRatio(next);
  }

  const offContextLoss = observeContextLoss(canvas, () => {
    lost = true;
    options.onContextLost?.();
    options.onActivity?.();
  });

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      inView = entry ? entry.isIntersecting : true;
      options.onActivity?.();
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(container);

  function onVisibilityChange(): void {
    options.onActivity?.();
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', resize);

  return {
    canvas,
    renderer,
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    isVisible,
    resize,
    setPixelRatio,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      offContextLoss();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resize);
      renderer.forceContextLoss();
      renderer.dispose();
      canvas.remove();
    },
  };
}
