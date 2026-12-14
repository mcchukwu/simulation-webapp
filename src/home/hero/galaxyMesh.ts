import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MultiplyBlending,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import type { ColorScheme } from '../../engine/contract';
import {
  GALAXY,
  makeGalaxy,
  makeHalo,
  makeHaze,
  makeKnots,
  makeOutskirts,
  makeSky,
  type GalaxyData,
} from './galaxy';
import { applyGalaxyTheme, type ThemeLayer, type ThemeTargets } from './galaxyTheme';
import { createNova, type NovaHandle } from './nova';
import {
  BACKGROUND_FRAGMENT,
  BACKGROUND_VERTEX,
  CORE_FRAGMENT,
  CORE_VERTEX,
  DISK_GLOW_FRAGMENT,
  DUST_PLANE_FRAGMENT,
  HALO_GLOW_FRAGMENT,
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
  setTheme(theme: ColorScheme): void;
  /** The no-effects tier hides the two full-disk glow planes. */
  setEffects(enabled: boolean): void;
  setPixelScale(scale: number): void;
  setAspect(aspect: number): void;
  setPointer(x: number, y: number, active: boolean): void;
  impact(x: number, y: number, time: number): void;
  update(dt: number, time: number): void;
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
 * Builds the whole galaxy scene: a one-triangle sky, distant stars, the tilted
 * disk with its warm core, bar, haze, dust lanes, stars and star-forming
 * knots, plus a faint outskirts population. Both themes are supported; the
 * page switches colours and blending through applyGalaxyTheme.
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
    bg: new Color(),
    shadow: new Color(),
    dust: new Color(),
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
    bg: { value: palette.bg },
    pointer: { value: new Vector3() },
    pointerActive: { value: 0 },
    shock: { value: new Vector3() },
    shockTime: { value: -1e9 },
  };

  const backgroundMaterial = new ShaderMaterial({
    name: 'HeroSkyBackdrop',
    uniforms: {
      uBg: shared.bg!,
      uAccent: shared.accent!,
      uGlow: shared.glow!,
      uGlowWarm: shared.warm!,
      uAspect: { value: 1 },
      uVignette: { value: 0.7 },
      uPoolColor: { value: new Color() },
      uPool: { value: 0 },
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

  const layers: ThemeLayer[] = [];
  const base = {
    time: shared.time!,
    uPixelScale: shared.pixelScale!,
    uPointer: shared.pointer!,
    uPointerActive: shared.pointerActive!,
    uShock: shared.shock!,
    uShockTime: shared.shockTime!,
  };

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
  });
  const sky = new Points(skyGeometry, skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -19;
  root.add(sky);
  layers.push({ material: skyMaterial, darkAlpha: 0.55, lightAlpha: 0.32 });

  const galaxy = new Group();
  galaxy.rotation.set(GALAXY.tilt, GALAXY.yaw, GALAXY.positionAngle);
  galaxy.position.set(0, GALAXY.centreY, GALAXY.depth);
  root.add(galaxy);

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
  galaxy.add(core);

  const bar = new Mesh(new PlaneGeometry(1, 1), coreMaterial);
  bar.scale.set(2.6, 0.9, 1);
  bar.position.set(0, 0, -0.015);
  bar.frustumCulled = false;
  bar.renderOrder = -11;
  galaxy.add(bar);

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
  galaxy.add(haloGlow);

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
  galaxy.add(diskGlow);

  const add = (
    data: GalaxyData,
    fragment: string,
    uniforms: Record<string, IUniform>,
    order: number,
    darkAlpha: number,
    lightAlpha: number,
  ): ShaderMaterial => {
    const { points, material } = buildLayer(data, fragment, uniforms, order);
    galaxy.add(points);
    layers.push({ material, darkAlpha, lightAlpha });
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
    0.06,
    0.035,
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
      uGlow: shared.glow!,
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
      uGlow: shared.glow!,
      uGlowWarm: shared.warm!,
    },
    -8,
    0.7,
    0.5,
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
      uGlow: shared.glow!,
      uGlowWarm: shared.warm!,
    },
    -8,
    0.5,
    0.42,
  );

  // Smooth dust lanes multiply over the starlight, so the arms read as gas.
  const dustMaterial = new ShaderMaterial({
    name: 'HeroDustLanes',
    uniforms: {
      uTime: shared.time!,
      uDust: { value: palette.dust },
      uStrength: { value: 0.55 },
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
      uSizeScale: { value: 0.0075 },
      uAlpha: { value: 0.9 },
      uDanger: shared.danger!,
      uAccent: shared.accent!,
    },
    -7,
    0.9,
    0.9,
  );

  const nova = createNova(theme);
  root.add(nova.mesh);
  root.add(nova.flash);
  root.add(nova.burst);
  root.add(nova.aura);

  const targets: ThemeTargets = {
    palette,
    layers,
    dust: dustMaterial,
    core: coreMaterial,
    diskGlow: diskGlowMaterial,
    haloGlow: haloGlowMaterial,
    background: backgroundMaterial,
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
      dustPlane.visible = enabled;
      diskGlow.visible = enabled;
    },

    setPixelScale(scale: number): void {
      shared.pixelScale!.value = scale;
      nova.setPixelScale(scale);
    },

    setAspect(aspect: number): void {
      backgroundMaterial.uniforms.uAspect!.value = aspect;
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
        if (child === core || child === bar) continue;
        if (child instanceof Points || child instanceof Mesh) {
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
