import {
  AdditiveBlending,
  Color,
  MultiplyBlending,
  NormalBlending,
  type ShaderMaterial,
} from 'three';
import type { ColorScheme } from '../../engine/contract';
import { readToken } from '../../design/readToken';
import type { NovaHandle } from './nova';

export interface ThemeLayer {
  material: ShaderMaterial;
  darkAlpha: number;
  lightAlpha: number;
}

export interface GalaxyPalette {
  accent: Color;
  glow: Color;
  warm: Color;
  text: Color;
  star: Color;
  glowTint: Color;
  danger: Color;
  bg: Color;
  shadow: Color;
  dust: Color;
  paper: Color;
}

export interface ThemeTargets {
  palette: GalaxyPalette;
  layers: ThemeLayer[];
  dust: ShaderMaterial;
  core: ShaderMaterial;
  diskGlow: ShaderMaterial;
  haloGlow: ShaderMaterial;
  nova: NovaHandle;
}

/**
 * Two complete universes. Dark is luminous gas over a night sky. Light is its
 * inverse: an ink-and-copper galaxy on paper, with pale dust lanes instead of
 * dark ones. Nothing here depends on a dark backdrop in the light theme.
 */
export function applyGalaxyTheme(targets: ThemeTargets, theme: ColorScheme): void {
  const dark = theme === 'dark';
  const p = targets.palette;

  if (dark) {
    p.accent.set(readToken('hero-accent'));
    p.glow.set(readToken('hero-glow'));
    p.warm.set(readToken('hero-warm'));
    p.text.set(readToken('hero-text'));
    p.star.copy(p.text);
    p.glowTint.copy(p.text);
    p.danger.set(readToken('hero-danger'));
    p.shadow.set(readToken('hero-bg'));
    p.dust.copy(p.shadow).lerp(p.warm, 0.22);
    p.paper.copy(p.text);
  } else {
    p.accent.set(readToken('accent'));
    p.glow.set(readToken('glow'));
    p.warm.set(readToken('glow-warm'));
    p.text.set(readToken('text'));
    p.star.copy(p.accent);
    p.glowTint.copy(p.text);
    p.danger.set(readToken('danger'));
    p.shadow.set(readToken('shadow'));
    p.dust.set(readToken('shadow'));
    p.paper.copy(new Color(1, 1, 1)).lerp(p.warm, 0.06);
  }
  p.bg.set(readToken('bg'));

  for (const layer of targets.layers) {
    layer.material.blending = dark ? AdditiveBlending : NormalBlending;
    layer.material.uniforms.uAlpha!.value = dark ? layer.darkAlpha : layer.lightAlpha;
  }

  targets.dust.uniforms.uStrength!.value = dark ? 0.55 : 0.5;
  targets.dust.uniforms.uInverse!.value = dark ? 0 : 1;
  targets.dust.uniforms.uPaper!.value.copy(p.paper);
  targets.dust.uniforms.uDust!.value.copy(p.dust);
  targets.dust.premultipliedAlpha = dark;
  targets.dust.blending = dark ? MultiplyBlending : NormalBlending;

  targets.core.uniforms.uAlpha!.value = dark ? 0.6 : 0;
  targets.core.blending = dark ? AdditiveBlending : NormalBlending;
  targets.diskGlow.uniforms.uAlpha!.value = dark ? 0.3 : 0;
  targets.diskGlow.blending = dark ? AdditiveBlending : NormalBlending;
  targets.haloGlow.uniforms.uAlpha!.value = dark ? 0.09 : 0;
  targets.haloGlow.blending = dark ? AdditiveBlending : NormalBlending;

  targets.nova.setTheme(theme);
}
