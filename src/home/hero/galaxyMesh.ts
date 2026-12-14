import { Color, Group, Mesh, Points, ShaderMaterial, Vector3, type IUniform } from 'three';
import type { ColorScheme } from '../../engine/contract';
import { GALAXY } from './galaxy';
import { createGalaxyParts } from './galaxyParts';
import { applyGalaxyTheme, type ThemeTargets } from './galaxyTheme';
import { createNova, type NovaHandle } from './nova';
import type { HeroTier } from './tiers';

export interface HeroScene {
  root: Group;
  galaxy: Group;
  nova: NovaHandle;
  setTheme(theme: ColorScheme): void;
  /** The no-effects tier hides every billboard glow plane. */
  setEffects(enabled: boolean): void;
  setPixelScale(scale: number): void;
  setAspect(aspect: number): void;
  setPointer(x: number, y: number, active: boolean): void;
  impact(x: number, y: number, time: number): void;
  update(dt: number, time: number): void;
  dispose(): void;
}

/**
 * Builds the whole galaxy scene: a field of distant sky stars, the tilted disk
 * with its warm core, bar, haze, dust lanes, stars and star-forming knots,
 * plus a faint outskirts population. Both themes are supported; the page
 * switches colours and blending through applyGalaxyTheme.
 */
export function createHeroScene(tier: HeroTier, theme: ColorScheme): HeroScene {
  const root = new Group();
  const palette = {
    accent: new Color(),
    glow: new Color(),
    warm: new Color(),
    text: new Color(),
    star: new Color(),
    glowTint: new Color(),
    danger: new Color(),
    shadow: new Color(),
    dust: new Color(),
    paper: new Color(),
  };

  const shared: Record<string, IUniform> = {
    time: { value: 0 },
    pixelScale: { value: 1 },
    accent: { value: palette.accent },
    glow: { value: palette.glow },
    warm: { value: palette.warm },
    text: { value: palette.star },
    glowTint: { value: palette.glowTint },
    danger: { value: palette.danger },
    pointer: { value: new Vector3() },
    pointerActive: { value: 0 },
    shock: { value: new Vector3() },
    shockTime: { value: -1e9 },
  };

  const parts = createGalaxyParts(tier, palette, shared);
  const galaxy = parts.galaxy;
  root.add(parts.sky.points);
  root.add(galaxy);

  const nova = createNova(theme);
  root.add(nova.mesh);
  root.add(nova.flash);
  root.add(nova.burst);
  root.add(nova.aura);

  const targets: ThemeTargets = {
    palette,
    layers: parts.layers,
    dust: parts.dustMaterial,
    core: parts.coreMaterial,
    diskGlow: parts.diskGlowMaterial,
    haloGlow: parts.haloGlowMaterial,
    nova,
  };
  applyGalaxyTheme(targets, theme);

  const localPoint = new Vector3();

  const scene: HeroScene = {
    root,
    galaxy,
    nova,

    setTheme(next: ColorScheme): void {
      applyGalaxyTheme(targets, next);
    },

    setEffects(enabled: boolean): void {
      parts.dustPlane.visible = enabled;
      parts.diskGlow.visible = enabled;
      parts.haloGlow.visible = enabled;
      parts.core.visible = enabled;
      parts.bar.visible = enabled;
    },

    setPixelScale(scale: number): void {
      shared.pixelScale!.value = scale;
      nova.setPixelScale(scale);
    },

    setAspect(aspect: number): void {
      if (aspect < 1) {
        galaxy.scale.setScalar(0.46);
        galaxy.position.set(0, 0.6, GALAXY.depth);
      } else {
        galaxy.scale.setScalar(0.54);
        galaxy.position.set(0, 0.52, GALAXY.depth);
      }
    },

    setPointer(x: number, y: number, active: boolean): void {
      root.updateMatrixWorld(true);
      localPoint.set(x, y, 0);
      galaxy.worldToLocal(localPoint);
      shared.pointer!.value.copy(localPoint);
      shared.pointerActive!.value = active ? 1 : 0;
      nova.setAura(x, y, active);
    },

    impact(x: number, y: number, time: number): void {
      root.updateMatrixWorld(true);
      localPoint.set(x, y, 0);
      galaxy.worldToLocal(localPoint);
      shared.shock!.value.copy(localPoint);
      shared.shockTime!.value = time;
      nova.fire(x, y);
    },

    update(dt: number, time: number): void {
      shared.time!.value = time;
      nova.update(dt, time);
    },

    dispose(): void {
      for (const child of galaxy.children) {
        if (child === parts.core || child === parts.bar) continue;
        if (child instanceof Points || child instanceof Mesh) {
          child.geometry.dispose();
          (child.material as ShaderMaterial).dispose();
        }
      }
      parts.core.geometry.dispose();
      parts.bar.geometry.dispose();
      parts.coreMaterial.dispose();
      parts.sky.geometry.dispose();
      parts.sky.material.dispose();
      nova.dispose();
    },
  };

  return scene;
}
