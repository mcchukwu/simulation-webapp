import { Mesh, MultiplyBlending, PlaneGeometry, ShaderMaterial, type IUniform } from 'three';
import type { GalaxyPalette } from './galaxyTheme';
import {
  CORE_FRAGMENT,
  CORE_VERTEX,
  DISK_GLOW_FRAGMENT,
  DUST_PLANE_FRAGMENT,
  HALO_GLOW_FRAGMENT,
} from './shaders';

export interface GlowPlanes {
  core: Mesh;
  bar: Mesh;
  haloGlow: Mesh;
  diskGlow: Mesh;
  dustPlane: Mesh;
  coreMaterial: ShaderMaterial;
  dustMaterial: ShaderMaterial;
  diskGlowMaterial: ShaderMaterial;
  haloGlowMaterial: ShaderMaterial;
}

/** The warm core, its bar, the two disk glows and the dust lanes. */
export function createGlowPlanes(
  palette: GalaxyPalette,
  shared: Record<string, IUniform>,
): GlowPlanes {
  const coreMaterial = new ShaderMaterial({
    name: 'HeroCoreGlow',
    uniforms: {
      uWarm: shared.warm!,
      uText: shared.glowTint!,
      uAlpha: { value: 0.6 },
    },
    vertexShader: CORE_VERTEX,
    fragmentShader: CORE_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const core = new Mesh(new PlaneGeometry(3.0, 3.0), coreMaterial);
  core.position.set(0, 0, -0.02);
  core.frustumCulled = false;
  core.renderOrder = -11;

  const bar = new Mesh(new PlaneGeometry(1, 1), coreMaterial);
  bar.scale.set(2.6, 0.9, 1);
  bar.position.set(0, 0, -0.015);
  bar.frustumCulled = false;
  bar.renderOrder = -11;

  const haloGlowMaterial = new ShaderMaterial({
    name: 'HeroHaloGlow',
    uniforms: {
      uWarm: shared.warm!,
      uText: shared.glowTint!,
      uAlpha: { value: 0.09 },
    },
    vertexShader: CORE_VERTEX,
    fragmentShader: HALO_GLOW_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const haloGlow = new Mesh(new PlaneGeometry(5.5, 5.5), haloGlowMaterial);
  haloGlow.position.set(0, 0, -0.05);
  haloGlow.frustumCulled = false;
  haloGlow.renderOrder = -13;

  const diskGlowMaterial = new ShaderMaterial({
    name: 'HeroDiskGlow',
    uniforms: {
      uTime: shared.time!,
      uWarm: shared.warm!,
      uText: shared.glowTint!,
      uAlpha: { value: 0.16 },
    },
    vertexShader: CORE_VERTEX,
    fragmentShader: DISK_GLOW_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const diskGlow = new Mesh(new PlaneGeometry(4.6, 4.6), diskGlowMaterial);
  diskGlow.position.set(0, 0, -0.01);
  diskGlow.frustumCulled = false;
  diskGlow.renderOrder = -12;

  // Smooth dust lanes multiply over the starlight, so the arms read as gas.
  const dustMaterial = new ShaderMaterial({
    name: 'HeroDustLanes',
    uniforms: {
      uTime: shared.time!,
      uDust: { value: palette.dust },
      uPaper: { value: palette.paper },
      uStrength: { value: 0.55 },
      uInverse: { value: 0 },
    },
    vertexShader: CORE_VERTEX,
    fragmentShader: DUST_PLANE_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: MultiplyBlending,
  });
  const dustPlane = new Mesh(new PlaneGeometry(4.6, 4.6), dustMaterial);
  dustPlane.position.set(0, 0, 0.02);
  dustPlane.frustumCulled = false;
  dustPlane.renderOrder = -6;

  return {
    core,
    bar,
    haloGlow,
    diskGlow,
    dustPlane,
    coreMaterial,
    dustMaterial,
    diskGlowMaterial,
    haloGlowMaterial,
  };
}
