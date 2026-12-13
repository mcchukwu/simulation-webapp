import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial, type IUniform } from 'three';
import { readToken } from '../../design/readToken';
import { NOVA_FRAGMENT, NOVA_VERTEX } from './shaders';

export interface NovaHandle {
  mesh: Mesh;
  fire(x: number, y: number): void;
  update(dt: number): void;
  dispose(): void;
}

const DURATION = 1.25;

/** The expanding ring and flash of a supernova at the clicked point. */
export function createNova(): NovaHandle {
  const uniforms: Record<string, IUniform> = {
    uProgress: { value: 1 },
    uColor: { value: new Color(readToken('hero-accent')) },
    uCore: { value: new Color(readToken('hero-warm')) },
  };
  const material = new ShaderMaterial({
    name: 'HeroNova',
    uniforms,
    vertexShader: NOVA_VERTEX,
    fragmentShader: NOVA_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.visible = false;

  let active = false;
  let progress = 0;

  return {
    mesh,

    fire(x: number, y: number): void {
      mesh.position.set(x, y, 0.9);
      mesh.visible = true;
      active = true;
      progress = 0;
    },

    update(dt: number): void {
      if (!active) return;
      progress = Math.min(1, progress + dt / DURATION);
      uniforms.uProgress!.value = progress;
      mesh.scale.setScalar(0.5 + progress * 4.2);
      if (progress >= 1) {
        active = false;
        mesh.visible = false;
      }
    },

    dispose(): void {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
