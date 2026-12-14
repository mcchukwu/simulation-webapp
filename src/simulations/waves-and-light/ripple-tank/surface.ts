import {
  BufferAttribute,
  BufferGeometry,
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  FloatType,
  Mesh,
  NearestFilter,
  RedFormat,
  ShaderMaterial,
  type Scene,
} from 'three';
import { readToken } from '../../../design/readToken';
import type { ColorScheme } from '../../../engine/contract';
import { waterFragment, waterVertex } from './shaders';
import { HEIGHT_SCALE } from './tuning';

export interface WaterSurface {
  setGrid(n: number): void;
  upload(heights: Float32Array): void;
  setTheme(theme: ColorScheme): void;
  dispose(): void;
}

function buildGeometry(n: number, size: number): BufferGeometry {
  const positions = new Float32Array(n * n * 3);
  const uvs = new Float32Array(n * n * 2);
  const half = size / 2;
  const step = size / (n - 1);

  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const k = j * n + i;
      positions[k * 3] = -half + i * step;
      positions[k * 3 + 1] = 0;
      positions[k * 3 + 2] = -half + j * step;
      uvs[k * 2] = i / (n - 1);
      uvs[k * 2 + 1] = j / (n - 1);
    }
  }

  const indices = new Uint16Array((n - 1) * (n - 1) * 6);
  let index = 0;
  for (let j = 0; j < n - 1; j += 1) {
    for (let i = 0; i < n - 1; i += 1) {
      const a = j * n + i;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      indices[index] = a;
      indices[index + 1] = c;
      indices[index + 2] = b;
      indices[index + 3] = b;
      indices[index + 4] = c;
      indices[index + 5] = d;
      index += 6;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

/** The lit water sheet: geometry, the height texture and the shader around both. */
export function createWaterSurface(scene: Scene, grid: number, size: number): WaterSurface {
  const uniforms = {
    uHeight: { value: null as DataTexture | null },
    uHeightScale: { value: HEIGHT_SCALE },
    uCell: { value: 1 },
    uTexel: { value: 1 },
    uDeep: { value: new Color() },
    uShallow: { value: new Color() },
    uHighlight: { value: new Color() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
  });

  function createTexture(heights: Float32Array, n: number): DataTexture {
    const next = new DataTexture(heights, n, n, RedFormat, FloatType);
    next.minFilter = NearestFilter;
    next.magFilter = NearestFilter;
    next.wrapS = ClampToEdgeWrapping;
    next.wrapT = ClampToEdgeWrapping;
    next.generateMipmaps = false;
    next.needsUpdate = true;
    return next;
  }

  let geometry = buildGeometry(grid, size);
  let data = new Float32Array(grid * grid);
  let texture = createTexture(data, grid);
  uniforms.uHeight.value = texture;
  uniforms.uCell.value = size / (grid - 1);
  uniforms.uTexel.value = 1 / grid;

  const mesh = new Mesh(geometry, material);
  scene.add(mesh);

  const bg = new Color();
  const accent = new Color();
  const shadow = new Color();
  const glow = new Color();
  const surface = new Color();

  return {
    setGrid(n: number) {
      geometry.dispose();
      texture.dispose();
      geometry = buildGeometry(n, size);
      data = new Float32Array(n * n);
      texture = createTexture(data, n);
      mesh.geometry = geometry;
      uniforms.uHeight.value = texture;
      uniforms.uCell.value = size / (n - 1);
      uniforms.uTexel.value = 1 / n;
    },
    upload(heights: Float32Array) {
      if (heights.length !== data.length) return;
      data.set(heights);
      texture.needsUpdate = true;
    },
    setTheme(theme: ColorScheme) {
      bg.set(readToken('bg'));
      accent.set(readToken('accent'));
      shadow.set(readToken('shadow'));
      glow.set(readToken('glow'));
      surface.set(readToken('surface'));

      if (theme === 'dark') {
        uniforms.uDeep.value.copy(shadow).lerp(accent, 0.3);
        uniforms.uShallow.value.copy(accent).lerp(glow, 0.22);
        uniforms.uHighlight.value.copy(accent).lerp(surface, 0.08);
      } else {
        uniforms.uDeep.value.copy(shadow).lerp(accent, 0.55);
        uniforms.uShallow.value.copy(accent).lerp(bg, 0.35);
        uniforms.uHighlight.value.copy(bg).lerp(accent, 0.1);
      }
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      texture.dispose();
      material.dispose();
    },
  };
}
