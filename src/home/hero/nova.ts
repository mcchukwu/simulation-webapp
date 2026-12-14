import {
  AdditiveBlending,
  Color,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type IUniform,
} from 'three';
import type { ColorScheme } from '../../engine/contract';
import { readToken } from '../../design/readToken';
import { createNovaBurst } from './novaBurst';
import { AURA_FRAGMENT, CORE_VERTEX, FLASH_FRAGMENT, NOVA_FRAGMENT, NOVA_VERTEX } from './shaders';

export interface NovaHandle {
  mesh: Mesh;
  flash: Mesh;
  burst: Points;
  aura: Mesh;
  fire(x: number, y: number): void;
  setAura(x: number, y: number, active: boolean): void;
  setPixelScale(scale: number): void;
  setTheme(theme: ColorScheme): void;
  update(dt: number, time: number): void;
  dispose(): void;
}

const DURATION = 1.25;

/** The god spark at the pointer, the nova ring, the flash and the burst. */
export function createNova(theme: ColorScheme): NovaHandle {
  const accent = new Color(readToken('hero-accent'));
  const warm = new Color(readToken('hero-warm'));
  const text = new Color(readToken('hero-text'));

  const ringUniforms: Record<string, IUniform> = {
    uProgress: { value: 1 },
    uColor: { value: accent },
    uCore: { value: warm },
  };
  const ringMaterial = new ShaderMaterial({
    name: 'HeroNova',
    uniforms: ringUniforms,
    vertexShader: NOVA_VERTEX,
    fragmentShader: NOVA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), ringMaterial);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.visible = false;

  const flashUniforms: Record<string, IUniform> = {
    uWarm: { value: warm },
    uAccent: { value: accent },
    uProgress: { value: 1 },
  };
  const flashMaterial = new ShaderMaterial({
    name: 'HeroNovaFlash',
    uniforms: flashUniforms,
    vertexShader: CORE_VERTEX,
    fragmentShader: FLASH_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const flash = new Mesh(new PlaneGeometry(1, 1), flashMaterial);
  flash.frustumCulled = false;
  flash.renderOrder = 12;
  flash.visible = false;

  const auraUniforms: Record<string, IUniform> = {
    uTime: { value: 0 },
    uAccent: { value: accent },
    uText: { value: text },
    uActive: { value: 0 },
  };
  const auraMaterial = new ShaderMaterial({
    name: 'HeroPointerAura',
    uniforms: auraUniforms,
    vertexShader: CORE_VERTEX,
    fragmentShader: AURA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const aura = new Mesh(new PlaneGeometry(0.22, 0.22), auraMaterial);
  aura.frustumCulled = false;
  aura.renderOrder = 9;
  aura.visible = false;

  const burst = createNovaBurst(accent, warm);
  let active = false;
  let progress = 0;

  function setTheme(next: ColorScheme): void {
    const dark = next === 'dark';
    const token = (name: string) => readToken(dark ? `hero-${name}` : name);
    accent.set(token('accent'));
    warm.set(token('glow-warm'));
    text.set(token('text'));
    const blending = dark ? AdditiveBlending : NormalBlending;
    ringMaterial.blending = blending;
    flashMaterial.blending = blending;
    auraMaterial.blending = blending;
    burst.setTheme(dark);
  }

  setTheme(theme);

  return {
    mesh,
    flash,
    burst: burst.points,
    aura,

    fire(x: number, y: number): void {
      mesh.position.set(x, y, 0.35);
      mesh.visible = true;
      flash.position.set(x, y, 0.4);
      flash.visible = true;
      burst.fire(x, y);
      active = true;
      progress = 0;
    },

    setAura(x: number, y: number, visible: boolean): void {
      aura.position.set(x, y, 0.9);
      aura.visible = visible;
      auraUniforms.uActive!.value = visible ? 1 : 0;
    },

    setPixelScale(scale: number): void {
      burst.setPixelScale(scale);
    },

    setTheme,

    update(dt: number, time: number): void {
      auraUniforms.uTime!.value = time;
      if (!active) return;
      progress = Math.min(1, progress + dt / DURATION);
      ringUniforms.uProgress!.value = progress;
      burst.setProgress(progress);
      flashUniforms.uProgress!.value = progress;
      mesh.scale.setScalar(0.25 + progress * 2.2);
      flash.scale.setScalar(0.5 + progress * 0.8);
      if (progress >= 1) {
        active = false;
        mesh.visible = false;
        flash.visible = false;
        burst.points.visible = false;
      }
    },

    dispose(): void {
      mesh.geometry.dispose();
      ringMaterial.dispose();
      flash.geometry.dispose();
      flashMaterial.dispose();
      aura.geometry.dispose();
      auraMaterial.dispose();
      burst.dispose();
    },
  };
}
