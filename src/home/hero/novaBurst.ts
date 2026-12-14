import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  Points,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { makeRng } from '../../engine/rng';
import { BURST_FRAGMENT, BURST_VERTEX } from './shaders';

const BURST_COUNT = 240;

export interface NovaBurst {
  points: Points;
  setPixelScale(scale: number): void;
  setTheme(dark: boolean): void;
  fire(x: number, y: number): void;
  setProgress(progress: number): void;
  dispose(): void;
}

/** The particle spray that leaves the nova ring. */
export function createNovaBurst(accent: Color, warm: Color): NovaBurst {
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

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(BURST_COUNT * 3), 3));
  geometry.setAttribute('direction', new BufferAttribute(directions, 3));
  geometry.setAttribute('seed', new BufferAttribute(seeds, 1));
  const uniforms: Record<string, IUniform> = {
    uOrigin: { value: new Vector3() },
    uProgress: { value: 1 },
    uPixelScale: { value: 1 },
    uAccent: { value: accent },
    uWarm: { value: warm },
  };
  const material = new ShaderMaterial({
    name: 'HeroNovaBurst',
    uniforms,
    vertexShader: BURST_VERTEX,
    fragmentShader: BURST_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 11;
  points.visible = false;

  return {
    points,

    setPixelScale(scale: number): void {
      uniforms.uPixelScale!.value = scale;
    },

    setTheme(dark: boolean): void {
      material.blending = dark ? AdditiveBlending : NormalBlending;
    },

    fire(x: number, y: number): void {
      uniforms.uOrigin!.value.set(x, y, 0.25);
      points.visible = true;
      uniforms.uProgress!.value = 0;
    },

    setProgress(progress: number): void {
      uniforms.uProgress!.value = progress;
    },

    dispose(): void {
      geometry.dispose();
      material.dispose();
    },
  };
}
