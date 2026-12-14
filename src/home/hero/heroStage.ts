import { Color, PerspectiveCamera, Scene } from 'three';
import type { ColorScheme } from '../../engine/contract';
import { createCanvasSession, type CanvasSession } from '../../engine/canvasSession';
import { QualityGovernor, effectiveRatioFor } from '../../engine/quality';
import { readToken } from '../../design/readToken';
import { createHeroScene, type HeroScene } from './galaxyMesh';
import { HERO_TIERS, heroTierIndexFor } from './tiers';

export const CAMERA_FOCAL = 2.1445; // 1 / tan(25deg) for a 50 degree field of view

export interface HeroStageOptions {
  onLost?(): void;
  onActivity?(): void;
}

export interface HeroStage {
  session: CanvasSession;
  scene: Scene;
  camera: PerspectiveCamera;
  governor: QualityGovernor;
  builds: string[];
  getHero(): HeroScene;
  setTheme(theme: ColorScheme): void;
  /** Applies the governor's tier: effects, pixel ratio and, when needed, a rebuild. */
  syncTier(): void;
  dispose(): void;
}

/**
 * The canvas, camera, governor and galaxy scene. The loop and pointer live in
 * mount.ts; this half owns what the canvas lifecycle has to rebuild.
 */
export function createHeroStage(
  container: HTMLElement,
  initialTheme: ColorScheme,
  options: HeroStageOptions = {},
): HeroStage | null {
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = CAMERA_FOCAL;

  let theme = initialTheme;
  let hero: HeroScene | null = null;
  let width = 1;
  let height = 1;
  let ratio = 1;
  let tierIndex = 1;
  const builds: string[] = [];

  let session: CanvasSession;
  try {
    session = createCanvasSession({
      container,
      antialias: false,
      onResize(nextWidth, nextHeight) {
        width = nextWidth;
        height = nextHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        hero?.setAspect(width / height);
        hero?.setPixelScale(ratio * (height / 2) * CAMERA_FOCAL);
      },
      onActivity() {
        options.onActivity?.();
      },
      onContextLost() {
        options.onLost?.();
      },
    });
  } catch {
    return null;
  }

  let governor: QualityGovernor;
  try {
    session.canvas.setAttribute('aria-hidden', 'true');
    session.renderer.setClearColor(new Color(readToken('bg')), 1);

    governor = new QualityGovernor({
      // The high tier takes 38-50 ms to generate. Medium is the honest first paint.
      initialTier: 'medium',
      effectiveRatio: (tier) =>
        effectiveRatioFor(tier, session.width, session.height, window.devicePixelRatio || 1),
    });

    hero = createHeroScene(HERO_TIERS[heroTierIndexFor(governor.tier)]!, theme);
    tierIndex = heroTierIndexFor(governor.tier);
    builds.push(governor.tier.id);
    hero.setEffects(governor.tier.effects);
    scene.add(hero.root);

    ratio = effectiveRatioFor(
      governor.tier,
      session.width,
      session.height,
      window.devicePixelRatio || 1,
    );
    session.setPixelRatio(ratio);
    session.resize();
  } catch (error) {
    session.dispose();
    throw error;
  }

  function getHero(): HeroScene {
    if (!hero) throw new Error('Hero scene is not mounted');
    return hero;
  }

  return {
    session,
    scene,
    camera,
    governor,
    builds,

    getHero,

    setTheme(next: ColorScheme): void {
      theme = next;
      getHero().setTheme(next);
      session.renderer.setClearColor(new Color(readToken('bg')), 1);
    },

    syncTier(): void {
      const current = getHero();
      current.setEffects(governor.tier.effects);

      const nextRatio = effectiveRatioFor(
        governor.tier,
        width,
        height,
        window.devicePixelRatio || 1,
      );
      if (nextRatio !== ratio) {
        ratio = nextRatio;
        session.setPixelRatio(ratio);
        current.setPixelScale(ratio * (height / 2) * CAMERA_FOCAL);
      }

      const nextIndex = heroTierIndexFor(governor.tier);
      if (nextIndex === tierIndex) return;
      tierIndex = nextIndex;
      const spin = current.galaxy.rotation.z;
      const tilt = current.galaxy.rotation.x;
      const next = createHeroScene(HERO_TIERS[tierIndex]!, theme);
      builds.push(governor.tier.id);
      next.setEffects(governor.tier.effects);
      next.galaxy.rotation.set(tilt, 0, spin);
      scene.remove(current.root);
      current.dispose();
      hero = next;
      scene.add(next.root);
      next.setAspect(width / height);
      next.setPixelScale(ratio * (height / 2) * CAMERA_FOCAL);
    },

    dispose(): void {
      if (hero) {
        scene.remove(hero.root);
        hero.dispose();
        hero = null;
      }
      session.dispose();
    },
  };
}
