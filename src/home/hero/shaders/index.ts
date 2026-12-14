/**
 * GLSL for the galaxy hero. The disk populations share one orbit vertex
 * shader: a flat-rotation-curve orbit in the galaxy's local disk, with the
 * group transform applying the tilt and position angle. They differ only in
 * their fragment shader and blending. The sky stars have their own vertex
 * shader because they sit still behind the disk.
 */
import pointVertex from './point.vertex.glsl?raw';
import starFragment from './star.fragment.glsl?raw';
import hazeFragment from './haze.fragment.glsl?raw';
import knotFragment from './knot.fragment.glsl?raw';
import dustFragment from './dust.fragment.glsl?raw';
import skyVertex from './sky.vertex.glsl?raw';
import skyFragment from './sky.fragment.glsl?raw';
import novaVertex from './nova.vertex.glsl?raw';
import novaFragment from './nova.fragment.glsl?raw';
import diskGlowFragment from './disk-glow.fragment.glsl?raw';
import coreVertex from './core.vertex.glsl?raw';
import coreFragment from './core.fragment.glsl?raw';
import burstVertex from './burst.vertex.glsl?raw';
import burstFragment from './burst.fragment.glsl?raw';
import auraFragment from './aura.fragment.glsl?raw';
import haloGlowFragment from './halo-glow.fragment.glsl?raw';
import flashFragment from './flash.fragment.glsl?raw';

export const POINT_VERTEX = pointVertex;
export const STAR_FRAGMENT = starFragment;
export const HAZE_FRAGMENT = hazeFragment;
export const KNOT_FRAGMENT = knotFragment;
export const DUST_PLANE_FRAGMENT = dustFragment;
export const SKY_VERTEX = skyVertex;
export const SKY_FRAGMENT = skyFragment;
export const NOVA_VERTEX = novaVertex;
export const NOVA_FRAGMENT = novaFragment;
export const DISK_GLOW_FRAGMENT = diskGlowFragment;
export const CORE_VERTEX = coreVertex;
export const CORE_FRAGMENT = coreFragment;
export const BURST_VERTEX = burstVertex;
export const BURST_FRAGMENT = burstFragment;
export const AURA_FRAGMENT = auraFragment;
export const HALO_GLOW_FRAGMENT = haloGlowFragment;
export const FLASH_FRAGMENT = flashFragment;
