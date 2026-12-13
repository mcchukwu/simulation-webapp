import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MultiplyBlending,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type IUniform,
} from 'three';
import { readToken } from '../../design/readToken';
import { GALAXY, makeGalaxy, makeHaze, makeKnots, makeSky, type GalaxyData } from './galaxy';
import { createNova, type NovaHandle } from './nova';
import {
  BACKGROUND_FRAGMENT,
  BACKGROUND_VERTEX,
  CORE_FRAGMENT,
  CORE_VERTEX,
  DISK_GLOW_FRAGMENT,
  DUST_PLANE_FRAGMENT,
  HAZE_FRAGMENT,
  KNOT_FRAGMENT,
  POINT_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
  STAR_FRAGMENT,
} from './shaders';
import type { HeroTier } from './tiers';

const SKY_SEED = 0x5eed;
const HAZE_SEED = 0xd057;

export interface HeroScene {
  root: Group;
  galaxy: Group;
  nova: NovaHandle;
  /** The no-effects tier hides the two full-disk glow planes. */
  setEffects(enabled: boolean): void;
  setPixelScale(scale: number): void;
  setAspect(aspect: number): void;
  setTime(time: number): void;
  dispose(): void;
}

function buildLayer(
  data: GalaxyData,
  fragment: string,
  uniforms: Record<string, IUniform>,
  renderOrder: number,
): { points: Points; material: ShaderMaterial } {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(data.count * 3), 3));
  geometry.setAttribute('orbit', new BufferAttribute(data.orbit, 4));
  geometry.setAttribute('tint', new BufferAttribute(data.tint, 4));
  const material = new ShaderMaterial({
    name: 'HeroGalaxyLayer',
    uniforms,
    vertexShader: POINT_VERTEX,
    fragmentShader: fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = renderOrder;
  return { points, material };
}

function fullscreenTriangle(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  return geometry;
}

/**
 * Builds the whole galaxy scene: a one-triangle night sky, distant stars, and
 * the tilted disk with its warm core, haze, dust lanes, stars and star-forming
 * knots. The hero is a fixed dark window in both themes, so its colours come
 * from the fixed hero tokens.
 */
export function createHeroScene(tier: HeroTier): HeroScene {
  const root = new Group();
  const accent = new Color(readToken('hero-accent'));
  const glow = new Color(readToken('hero-glow'));
  const warm = new Color(readToken('hero-warm'));
  const text = new Color(readToken('hero-text'));
  const danger = new Color(readToken('hero-danger'));
  const bg = new Color(readToken('hero-bg'));

  const shared: Record<string, IUniform> = {
    time: { value: 0 },
    pixelScale: { value: 1 },
    accent: { value: accent },
    glow: { value: glow },
    warm: { value: warm },
    text: { value: text },
    danger: { value: danger },
    bg: { value: bg },
  };

  const backgroundMaterial = new ShaderMaterial({
    name: 'HeroSkyBackdrop',
    uniforms: {
      uBg: shared.bg!,
      uAccent: shared.accent!,
      uGlow: shared.glow!,
      uGlowWarm: shared.warm!,
      uAspect: { value: 1 },
    },
    vertexShader: BACKGROUND_VERTEX,
    fragmentShader: BACKGROUND_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const background = new Mesh(fullscreenTriangle(), backgroundMaterial);
  background.frustumCulled = false;
  background.renderOrder = -20;
  root.add(background);

  const skyCount = tier.sky;
  const skyData = makeSky(skyCount, SKY_SEED);
  const skyGeometry = new BufferGeometry();
  const skyPositions = new Float32Array(skyCount * 3);
  for (let index = 0; index < skyCount; index += 1) {
    skyPositions[index * 3 + 0] = skyData[index * 4 + 0]!;
    skyPositions[index * 3 + 1] = skyData[index * 4 + 1]!;
    skyPositions[index * 3 + 2] = skyData[index * 4 + 2]!;
  }
  skyGeometry.setAttribute('position', new BufferAttribute(skyPositions, 3));
  skyGeometry.setAttribute('sky', new BufferAttribute(skyData, 4));
  const skyMaterial = new ShaderMaterial({
    name: 'HeroSkyStars',
    uniforms: {
      time: shared.time!,
      uPixelScale: shared.pixelScale!,
      uText: shared.text!,
      uAlpha: { value: 0.55 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const sky = new Points(skyGeometry, skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -19;
  root.add(sky);

  const galaxy = new Group();
  galaxy.rotation.set(GALAXY.tilt, 0, GALAXY.positionAngle);
  galaxy.position.set(0, GALAXY.centreY, GALAXY.depth);
  root.add(galaxy);

  const coreMaterial = new ShaderMaterial({
    name: 'HeroCoreGlow',
    uniforms: {
      uWarm: shared.warm!,
      uText: shared.text!,
      uAlpha: { value: 0.6 },
    },
    vertexShader: CORE_VERTEX,
    fragmentShader: CORE_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const core = new Mesh(new PlaneGeometry(3.0, 3.0), coreMaterial);
  core.position.set(0, 0, -0.02);
  core.frustumCulled = false;
  core.renderOrder = -11;
  galaxy.add(core);

  const bar = new Mesh(new PlaneGeometry(1, 1), coreMaterial);
  bar.scale.set(2.6, 0.9, 1);
  bar.position.set(0, 0, -0.015);
  bar.frustumCulled = false;
  bar.renderOrder = -11;
  galaxy.add(bar);

  const diskGlowMaterial = new ShaderMaterial({
    name: 'HeroDiskGlow',
    uniforms: {
      uTime: shared.time!,
      uWarm: shared.warm!,
      uText: shared.text!,
      uAlpha: { value: 0.3 },
    },
    vertexShader: CORE_VERTEX,
    fragmentShader: DISK_GLOW_FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const diskGlow = new Mesh(new PlaneGeometry(4.6, 4.6), diskGlowMaterial);
  diskGlow.position.set(0, 0, -0.01);
  diskGlow.frustumCulled = false;
  diskGlow.renderOrder = -12;
  galaxy.add(diskGlow);

  const base = { time: shared.time!, uPixelScale: shared.pixelScale! };
  const add = (
    data: GalaxyData,
    fragment: string,
    uniforms: Record<string, IUniform>,
    order: number,
    premultipliedAlpha = false,
  ) => {
    const { points, material } = buildLayer(data, fragment, uniforms, order);
    material.premultipliedAlpha = premultipliedAlpha;
    material.blending = premultipliedAlpha ? MultiplyBlending : AdditiveBlending;
    galaxy.add(points);
    return material;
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
  );

  add(
    makeGalaxy(tier.stars, 0x61a),
    STAR_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.0038 },
      uAlpha: { value: 0.7 },
      uTwinkleAmount: { value: 0.5 },
      uText: shared.text!,
      uAccent: shared.accent!,
      uGlow: shared.glow!,
      uGlowWarm: shared.warm!,
    },
    -8,
  );

  // Smooth dust lanes multiply over the starlight, so the arms read as gas.
  const dustMaterial = new ShaderMaterial({
    name: 'HeroDustLanes',
    uniforms: {
      uTime: shared.time!,
      uDust: {
        value: new Color(readToken('hero-bg')).lerp(new Color(readToken('hero-warm')), 0.22),
      },
      uStrength: { value: 0.9 },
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
  galaxy.add(dustPlane);

  add(
    makeKnots(tier.knots, 0x6e07),
    KNOT_FRAGMENT,
    {
      ...base,
      uSizeScale: { value: 0.0065 },
      uAlpha: { value: 0.8 },
      uDanger: shared.danger!,
      uAccent: shared.accent!,
    },
    -7,
  );

  const nova = createNova();
  root.add(nova.mesh);

  const scene: HeroScene = {
    root,
    galaxy,
    nova,

    setEffects(enabled: boolean): void {
      dustPlane.visible = enabled;
      diskGlow.visible = enabled;
    },

    setPixelScale(scale: number): void {
      shared.pixelScale!.value = scale;
    },

    setAspect(aspect: number): void {
      backgroundMaterial.uniforms.uAspect!.value = aspect;
      if (aspect < 1) {
        galaxy.scale.setScalar(0.4);
        galaxy.position.set(0, 0.5, GALAXY.depth);
      } else {
        galaxy.scale.setScalar(0.54);
        galaxy.position.set(0, 0.2, GALAXY.depth);
      }
    },

    setTime(time: number): void {
      shared.time!.value = time;
    },

    dispose(): void {
      for (const child of galaxy.children) {
        if (child instanceof Points) {
          child.geometry.dispose();
          (child.material as ShaderMaterial).dispose();
        } else if (child instanceof Mesh && child !== core) {
          child.geometry.dispose();
          (child.material as ShaderMaterial).dispose();
        }
      }
      core.geometry.dispose();
      coreMaterial.dispose();
      skyGeometry.dispose();
      skyMaterial.dispose();
      background.geometry.dispose();
      backgroundMaterial.dispose();
      nova.dispose();
    },
  };

  return scene;
}
