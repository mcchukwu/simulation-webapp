import { Color } from 'three';
import type { ColorScheme } from '../../engine/contract';
import { applyDrag, normalisedPoint } from './heroPointer';
import { observeTilt } from './heroTilt';
import { CAMERA_FOCAL, createHeroStage, type HeroStage } from './heroStage';
import type { HeroHandle, HeroOptions, HeroSnapshot } from './heroHandle';

export type { HeroHandle, HeroOptions, HeroSnapshot } from './heroHandle';

const MAX_DELTA = 1 / 30;

interface HeroDebugWindow extends Window {
  __heroHandle?: HeroHandle;
}

/**
 * Mounts the interactive galaxy into a container. The galaxy is a particle
 * model: stars orbit on a flat rotation curve and their arms shear slowly,
 * while haze, dust lanes and star-forming knots follow the same orbits.
 * Returns null when the browser cannot build a WebGL renderer.
 */
export async function mountHero(
  container: HTMLElement,
  options: HeroOptions = {},
): Promise<HeroHandle | null> {
  let stage: HeroStage | null = null;
  let disposed = false;
  let raf = 0;
  let lastFrameMs = 0;
  let time = 0;
  let pointerX = 0;
  let pointerY = 0;
  let shake = 0;
  let novaCount = 0;
  let frames = 0;
  let renders = 0;
  const clear = new Color();

  function isRunning(): boolean {
    return !disposed && (stage?.session.isVisible() ?? false);
  }

  function stopLoop(): void {
    if (raf !== 0) {
      cancelAnimationFrame(raf);
    }
    raf = 0;
    lastFrameMs = 0;
  }

  function startLoop(): void {
    if (raf !== 0 || !isRunning()) {
      return;
    }
    lastFrameMs = 0;
    raf = requestAnimationFrame(frame);
  }

  function renderScene(): void {
    if (stage?.session.isVisible()) {
      stage.session.renderer.render(stage.scene, stage.camera);
      renders += 1;
    }
  }

  function frame(now: number): void {
    if (!stage || !isRunning()) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    frames += 1;

    if (lastFrameMs === 0) {
      lastFrameMs = now;
      return;
    }
    const frameMs = now - lastFrameMs;
    lastFrameMs = now;

    const previousTier = stage.governor.tier;
    if (stage.governor.sample(frameMs, now) !== previousTier) {
      stage.syncTier();
    }

    const delta = Math.min(frameMs / 1000, MAX_DELTA);
    time += delta;
    stage.getHero().update(delta, time);

    const { camera } = stage;
    const ease = Math.min(1, delta * 3.5);
    shake *= Math.exp(-3.2 * delta);
    camera.position.x +=
      (pointerX * 0.2 - camera.position.x) * ease + Math.sin(time * 71) * 0.008 * shake;
    camera.position.y +=
      (pointerY * 0.11 - camera.position.y) * ease + Math.cos(time * 63) * 0.008 * shake;
    camera.position.z = CAMERA_FOCAL;
    camera.lookAt(0, 0, 0);

    renderScene();
  }

  function setPointer(x: number, y: number): void {
    const [nx, ny] = normalisedPoint(container.getBoundingClientRect(), x, y);
    pointerX = Math.min(1, Math.max(-1, nx));
    pointerY = Math.min(1, Math.max(-1, ny));
    stage?.getHero().setPointer(nx * stage.camera.aspect, ny, true);
  }

  function pointerLeave(): void {
    pointerX = 0;
    pointerY = 0;
    stage?.getHero().setPointer(0, 0, false);
  }

  function tap(x: number, y: number): void {
    if (!stage) return;
    const [nx, ny] = normalisedPoint(container.getBoundingClientRect(), x, y);
    stage.getHero().impact(nx * stage.camera.aspect, ny, time);
    novaCount += 1;
    shake = 1;
  }

  function dragBy(dx: number, dy: number): void {
    if (!stage || disposed) return;
    applyDrag(stage.getHero().galaxy.rotation, dx, dy);
  }

  function sync(): void {
    if (isRunning()) {
      startLoop();
    } else {
      stopLoop();
    }
  }

  stage = createHeroStage(container, options.theme ?? 'dark', {
    onLost: options.onLost,
    onActivity: sync,
  });
  if (!stage) {
    return null;
  }

  const stopTilt = observeTilt((x, y) => {
    pointerX = x;
    pointerY = y;
  });

  // Link the shader programs while the poster is still showing, so the first
  // galaxy frame does not stall the main thread waiting for the driver.
  await stage.session.renderer.compileAsync(stage.scene, stage.camera);

  const handle: HeroHandle = {
    setTheme(next: ColorScheme): void {
      if (!disposed) stage?.setTheme(next);
    },

    setPointer,
    pointerLeave,
    tap,
    dragBy,

    snapshot(): HeroSnapshot {
      const current = stage!.getHero();
      stage!.session.renderer.getClearColor(clear);
      return {
        rotationX: current.galaxy.rotation.x,
        rotationZ: current.galaxy.rotation.z,
        cameraX: stage!.camera.position.x,
        cameraY: stage!.camera.position.y,
        novaCount,
        clearColor: `#${clear.getHexString()}`,
        clearAlpha: stage!.session.renderer.getClearAlpha(),
        builds: [...stage!.builds],
        frames,
        renders,
      };
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      stopLoop();
      stopTilt();
      stage?.dispose();
      stage = null;
      if (import.meta.env.DEV) {
        const debugWindow = window as HeroDebugWindow;
        if (debugWindow.__heroHandle === handle) {
          delete debugWindow.__heroHandle;
        }
      }
    },
  };

  if (import.meta.env.DEV) {
    (window as HeroDebugWindow).__heroHandle = handle;
  }
  raf = requestAnimationFrame(frame);
  return handle;
}
