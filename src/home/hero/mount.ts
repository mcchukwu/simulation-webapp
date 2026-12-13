import { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { observeContextLoss } from '../../engine/contextLoss';
import { QualityGovernor, effectiveRatioFor } from '../../engine/quality';
import { readToken } from '../../design/readToken';
import { createHeroScene, type HeroScene } from './galaxyMesh';
import { HERO_TIERS, heroTierIndexFor } from './tiers';

const CAMERA_FOCAL = 2.1445; // 1 / tan(25deg) for a 50 degree field of view
const MAX_DELTA = 1 / 30;

export interface HeroOptions {
  /** Called when the WebGL context is lost. The page falls back to the poster. */
  onLost?: () => void;
}

export interface HeroHandle {
  /** Parallaxes the sky towards a point in hero CSS pixels. */
  setPointer(x: number, y: number): void;
  pointerLeave(): void;
  /** Fires a supernova at a point in hero CSS pixels. */
  tap(x: number, y: number): void;
  dispose(): void;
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
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch {
    canvas.remove();
    return null;
  }

  renderer.setClearColor(new Color(readToken('hero-bg')), 1);

  let width = Math.max(1, Math.round(container.clientWidth));
  let height = Math.max(1, Math.round(container.clientHeight));
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, width / height, 0.1, 100);
  camera.position.z = CAMERA_FOCAL;

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const governor = new QualityGovernor({
    initialTier: coarsePointer ? 'medium' : 'high',
    effectiveRatio: (tier) => effectiveRatioFor(tier, width, height, window.devicePixelRatio || 1),
  });

  container.dataset.heroTier = governor.tier.id;
  let hero: HeroScene = createHeroScene(HERO_TIERS[heroTierIndexFor(governor.tier)]!);
  hero.setEffects(governor.tier.effects);
  let tierIndex = heroTierIndexFor(governor.tier);
  scene.add(hero.root);

  let disposed = false;
  let lost = false;
  let inView = true;
  let raf = 0;
  let lastFrameMs = 0;
  let time = 0;
  let appliedWidth = 0;
  let appliedHeight = 0;
  let appliedRatio = -1;
  let pointerX = 0;
  let pointerY = 0;

  function isRunning(): boolean {
    return inView && !document.hidden && !lost && !disposed;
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

  function renderOnce(): void {
    if (!disposed && !lost) {
      renderer.render(scene, camera);
    }
  }

  function applySize(): void {
    if (disposed) return;
    width = Math.max(1, Math.round(canvas.clientWidth));
    height = Math.max(1, Math.round(canvas.clientHeight));
    const ratio = effectiveRatioFor(governor.tier, width, height, window.devicePixelRatio || 1);
    const sizeChanged = width !== appliedWidth || height !== appliedHeight;

    if (ratio !== appliedRatio) {
      renderer.setPixelRatio(ratio);
      appliedRatio = ratio;
    }
    if (sizeChanged) {
      renderer.setSize(width, height, false);
      appliedWidth = width;
      appliedHeight = height;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      hero.setAspect(width / height);
    }
    hero.setPixelScale(appliedRatio * (height / 2) * CAMERA_FOCAL);

    if (!isRunning()) {
      renderOnce();
    }
  }

  function rebuildScene(): void {
    const nextIndex = heroTierIndexFor(governor.tier);
    if (nextIndex === tierIndex) return;
    tierIndex = nextIndex;
    const next = createHeroScene(HERO_TIERS[tierIndex]!);
    next.setEffects(governor.tier.effects);
    scene.remove(hero.root);
    hero.dispose();
    hero = next;
    scene.add(hero.root);
    hero.setAspect(width / height);
    hero.setPixelScale(appliedRatio * (height / 2) * CAMERA_FOCAL);
  }

  function frame(now: number): void {
    if (!isRunning()) {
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
      container.dataset.heroTier = tier.id;
      hero.setEffects(tier.effects);
      applySize();
      rebuildScene();
    }

    const delta = Math.min(frameMs / 1000, MAX_DELTA);
    time += delta;
    hero.setTime(time);
    hero.nova.update(delta);

    const ease = Math.min(1, delta * 3.5);
    camera.position.x += (pointerX * 0.12 - camera.position.x) * ease;
    camera.position.y += (pointerY * 0.07 - camera.position.y) * ease;
    camera.position.z = CAMERA_FOCAL;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  function onVisibilityChange(): void {
    if (isRunning()) {
      startLoop();
    } else {
      stopLoop();
    }
    renderOnce();
  }

  function normalisedPoint(x: number, y: number): [number, number] {
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    return [(x / w) * 2 - 1, -((y / h) * 2 - 1)];
  }

  function setPointer(x: number, y: number): void {
    const [nx, ny] = normalisedPoint(x, y);
    pointerX = Math.min(1, Math.max(-1, nx));
    pointerY = Math.min(1, Math.max(-1, ny));
  }

  function pointerLeave(): void {
    pointerX = 0;
    pointerY = 0;
  }

  function tap(x: number, y: number): void {
    const [nx, ny] = normalisedPoint(x, y);
    hero.nova.fire(nx * camera.aspect, ny);
    renderOnce();
  }

  function onDeviceOrientation(event: DeviceOrientationEvent): void {
    const gamma = typeof event.gamma === 'number' ? event.gamma : 0;
    const beta = typeof event.beta === 'number' ? event.beta : 45;
    pointerX = Math.min(1, Math.max(-1, gamma / 25)) * 0.8;
    pointerY = Math.min(1, Math.max(-1, (beta - 45) / 22)) * 0.6;
  }
  // Tilt joins for free where it needs no permission prompt; iOS keeps asking,
  // so it is skipped there rather than interrupting the hero.
  const TiltEvent = window.DeviceOrientationEvent;
  const tiltAvailable = typeof TiltEvent !== 'undefined' && !('requestPermission' in TiltEvent);
  if (tiltAvailable) {
    window.addEventListener('deviceorientation', onDeviceOrientation as EventListener);
  }

  const offContextLoss = observeContextLoss(canvas, () => {
    lost = true;
    stopLoop();
    if (!disposed) {
      options.onLost?.();
    }
  });

  const resizeObserver = new ResizeObserver(() => applySize());
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      inView = entry ? entry.isIntersecting : true;
      if (isRunning()) {
        startLoop();
      } else {
        stopLoop();
      }
      renderOnce();
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(container);

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', applySize);

  applySize();

  const handle: HeroHandle = {
    setPointer,
    pointerLeave,
    tap,

    dispose(): void {
      if (disposed) return;
      disposed = true;
      stopLoop();
      offContextLoss();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', applySize);
      if (tiltAvailable) {
        window.removeEventListener('deviceorientation', onDeviceOrientation as EventListener);
      }
      scene.remove(hero.root);
      hero.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };

  raf = requestAnimationFrame(frame);
  return handle;
}
