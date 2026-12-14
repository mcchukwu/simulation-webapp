import { Group, type IUniform } from 'three';
import { GALAXY, makeGalaxy, makeHalo, type GalaxyData } from './galaxy';
import { makeHaze, makeKnots, makeOutskirts } from './galaxyFields';
import { createGlowPlanes, type GlowPlanes } from './galaxyPlanes';
import { buildLayer, createSky } from './layers';
import type { GalaxyPalette, ThemeLayer } from './galaxyTheme';
import { HAZE_FRAGMENT, KNOT_FRAGMENT, STAR_FRAGMENT } from './shaders';
import type { HeroTier } from './tiers';

const HAZE_SEED = 0xd057;

export interface GalaxyParts extends GlowPlanes {
  galaxy: Group;
  sky: ReturnType<typeof createSky>;
  layers: ThemeLayer[];
}

/** Builds the sky, disk, dust and glow planes that make up the galaxy. */
export function createGalaxyParts(
  tier: HeroTier,
  palette: GalaxyPalette,
  shared: Record<string, IUniform>,
): GalaxyParts {
  const layers: ThemeLayer[] = [];
  const base = {
    time: shared.time!,
    uPixelScale: shared.pixelScale!,
    uPointer: shared.pointer!,
    uPointerActive: shared.pointerActive!,
    uShock: shared.shock!,
    uShockTime: shared.shockTime!,
  };

  const sky = createSky(tier.sky, shared);
  layers.push({ material: sky.material, darkAlpha: 0.55, lightAlpha: 0.32 });

  const galaxy = new Group();
  galaxy.rotation.set(GALAXY.tilt, GALAXY.yaw, GALAXY.positionAngle);

  const planes = createGlowPlanes(palette, shared);
  galaxy.add(planes.core, planes.bar, planes.haloGlow, planes.diskGlow, planes.dustPlane);

  const add = (
    data: GalaxyData,
    fragment: string,
    uniforms: Record<string, IUniform>,
    order: number,
    darkAlpha: number,
    lightAlpha: number,
  ): void => {
    const { points, material } = buildLayer(data, fragment, uniforms, order);
    galaxy.add(points);
    layers.push({ material, darkAlpha, lightAlpha });
  };

  add(
    makeHaze(tier.haze, HAZE_SEED),
    HAZE_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.006 },
      uAlpha: { value: 0.06 },
      uAccent: shared.accent!,
      uGlow: shared.glow!,
      uGlowWarm: shared.warm!,
      uText: shared.text!,
    },
    -10,
    0.06,
    0.03,
  );

  add(
    makeOutskirts(tier.outskirts, 0x0d5),
    STAR_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.0032 },
      uAlpha: { value: 0.35 },
      uTwinkleAmount: { value: 0.35 },
      uText: shared.text!,
      uAccent: shared.accent!,
      uGlowWarm: shared.warm!,
    },
    -8,
    0.35,
    0.32,
  );

  add(
    makeGalaxy(tier.stars, 0x61a),
    STAR_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.0042 },
      uAlpha: { value: 0.7 },
      uTwinkleAmount: { value: 0.5 },
      uText: shared.text!,
      uAccent: shared.accent!,
      uGlowWarm: shared.warm!,
    },
    -8,
    0.7,
    0.55,
  );

  add(
    makeHalo(tier.halo, 0x4a10),
    STAR_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.003 },
      uAlpha: { value: 0.5 },
      uTwinkleAmount: { value: 0.4 },
      uText: shared.text!,
      uAccent: shared.accent!,
      uGlowWarm: shared.warm!,
    },
    -8,
    0.5,
    0.45,
  );

  add(
    makeKnots(tier.knots, 0x6e07),
    KNOT_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.0075 },
      uAlpha: { value: 0.9 },
      uDanger: shared.danger!,
      uAccent: shared.accent!,
    },
    -7,
    0.9,
    0.85,
  );

  return {
    galaxy,
    sky,
    layers,
    ...planes,
  };
}
