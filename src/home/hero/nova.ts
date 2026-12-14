import {
  BufferAttribute,
  BufferGeometry,
  Color,
  AdditiveBlending,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { makeRng } from '../../engine/rng';
import type { ColorScheme } from '../../engine/contract';
import { readToken } from '../../design/readToken';
import {
  AURA_FRAGMENT,
  BURST_FRAGMENT,
  BURST_VERTEX,
  CORE_VERTEX,
  FLASH_FRAGMENT,
  NOVA_FRAGMENT,
  NOVA_VERTEX,
} from './shaders';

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
const BURST_COUNT = 240;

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

  const rng = makeRng(0xb0057);
  const directions = new Float32Array(BURST_COUNT * 3);
  const seeds = new Float32Array(BURST_COUNT);
  for (let index = 0; index < BURST_COUNT; index += 1) {
    const theta = rng() * Math.PI * 2;
    const z = rng() * 1.4 - 0.7;
    const flat = Math.sqrt(1 - z * z);
    directions[index * 3 + 0] = Math.cos(theta) * flat;
    directions[index * 3 + 1] = Math.sin(theta) * flat;
    directions[index * 3 + 2] = z;
    seeds[index] = rng();
  }
  const burstGeometry = new BufferGeometry();
  burstGeometry.setAttribute('position', new BufferAttribute(new Float32Array(BURST_COUNT * 3), 3));
  burstGeometry.setAttribute('direction', new BufferAttribute(directions, 3));
  burstGeometry.setAttribute('seed', new BufferAttribute(seeds, 1));
  const burstUniforms: Record<string, IUniform> = {
    uOrigin: { value: new Vector3() },
    uProgress: { value: 1 },
    uPixelScale: { value: 1 },
    uAccent: { value: accent },
    uWarm: { value: warm },
  };
  const burstMaterial = new ShaderMaterial({
    name: 'HeroNovaBurst',
    uniforms: burstUniforms,
    vertexShader: BURST_VERTEX,
    fragmentShader: BURST_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const burst = new Points(burstGeometry, burstMaterial);
  burst.frustumCulled = false;
  burst.renderOrder = 11;
  burst.visible = false;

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
    burstMaterial.blending = blending;
    flashMaterial.blending = blending;
    auraMaterial.blending = blending;
  }

  setTheme(theme);

  return {
    mesh,
    flash,
    burst,
    aura,

    fire(x: number, y: number): void {
      mesh.position.set(x, y, 0.35);
      mesh.visible = true;
      flash.position.set(x, y, 0.4);
      flash.visible = true;
      burstUniforms.uOrigin!.value.set(x, y, 0.25);
      burst.visible = true;
      active = true;
      progress = 0;
    },

    setAura(x: number, y: number, visible: boolean): void {
      aura.position.set(x, y, 0.9);
      aura.visible = visible;
      auraUniforms.uActive!.value = visible ? 1 : 0;
    },

    setPixelScale(scale: number): void {
      burstUniforms.uPixelScale!.value = scale;
    },

    setTheme,

    update(dt: number, time: number): void {
      auraUniforms.uTime!.value = time;
      if (!active) return;
      progress = Math.min(1, progress + dt / DURATION);
      ringUniforms.uProgress!.value = progress;
      burstUniforms.uProgress!.value = progress;
      flashUniforms.uProgress!.value = progress;
      mesh.scale.setScalar(0.25 + progress * 2.2);
      flash.scale.setScalar(0.5 + progress * 0.8);
      if (progress >= 1) {
        active = false;
        mesh.visible = false;
        flash.visible = false;
        burst.visible = false;
      }
    },

    dispose(): void {
      mesh.geometry.dispose();
      ringMaterial.dispose();
      flash.geometry.dispose();
      flashMaterial.dispose();
      burstGeometry.dispose();
      burstMaterial.dispose();
      aura.geometry.dispose();
      auraMaterial.dispose();
    },
  };
}
