import { AdditiveBlending, Color, type ShaderMaterial } from 'three';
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
  /** The base colour of ordinary stars: white in the dark, deep teal on paper. */
  star: Color;
  /** The tint of the core and disk glow: warm on paper, white in the dark. */
  glowTint: Color;
  danger: Color;
  bg: Color;
  shadow: Color;
  dust: Color;
}

export interface ThemeTargets {
  palette: GalaxyPalette;
  layers: ThemeLayer[];
  dust: ShaderMaterial;
  core: ShaderMaterial;
  diskGlow: ShaderMaterial;
  haloGlow: ShaderMaterial;
  background: ShaderMaterial;
  nova: NovaHandle;
}

/**
 * The galaxy follows the page theme: a luminous night sky under the dark
 * theme, and a deep ink-and-colour illustration on the light one. Blending
 * switches from additive to normal, because adding light to a pale sky does
 * nothing.
 */
export function applyGalaxyTheme(targets: ThemeTargets, theme: ColorScheme): void {
  const dark = theme === 'dark';
  const palette = targets.palette;
  palette.accent.set(readToken('hero-accent'));
  palette.glow.set(readToken('hero-glow'));
  palette.warm.set(readToken('hero-warm'));
  palette.text.set(readToken('hero-text'));
  palette.star.copy(palette.text);
  palette.glowTint.copy(palette.text);
  palette.danger.set(readToken('hero-danger'));
  palette.bg.set(readToken('bg'));
  palette.shadow.set(readToken('hero-bg')).lerp(palette.warm, 0.22);
  palette.dust.copy(palette.shadow);

  // The galaxy is luminous in both themes; only the page and the nebula pool change.
  for (const layer of targets.layers) {
    layer.material.blending = AdditiveBlending;
    layer.material.uniforms.uAlpha!.value = layer.darkAlpha;
  }

  targets.dust.uniforms.uStrength!.value = 0.55;
  targets.background.uniforms.uVignette!.value = dark ? 0.7 : 0.95;
  targets.background.uniforms.uPool!.value = dark ? 0 : 1;
  targets.background.uniforms
    .uPoolColor!.value.set(readToken('hero-bg'))
    .lerp(new Color(readToken('hero-accent')), 0.08);
  targets.core.uniforms.uAlpha!.value = 0.6;
  targets.core.blending = AdditiveBlending;
  targets.diskGlow.uniforms.uAlpha!.value = 0.3;
  targets.diskGlow.blending = AdditiveBlending;
  targets.haloGlow.uniforms.uAlpha!.value = 0.09;
  targets.haloGlow.blending = AdditiveBlending;

  targets.nova.setTheme(theme);
}
