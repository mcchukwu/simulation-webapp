import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, type IUniform } from 'three';
import { type GalaxyData } from './galaxy';
import { makeSky } from './galaxyFields';
import { POINT_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders';

const SKY_SEED = 0x5eed;

export function buildLayer(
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

export function createSky(
  count: number,
  shared: Record<string, IUniform>,
): { points: Points; geometry: BufferGeometry; material: ShaderMaterial } {
  const data = makeSky(count, SKY_SEED);
  const geometry = new BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3 + 0] = data[index * 4 + 0]!;
    positions[index * 3 + 1] = data[index * 4 + 1]!;
    positions[index * 3 + 2] = data[index * 4 + 2]!;
  }
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('sky', new BufferAttribute(data, 4));
  const material = new ShaderMaterial({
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
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -19;
  return { points, geometry, material };
}
