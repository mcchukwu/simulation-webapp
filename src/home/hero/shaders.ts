/**
 * GLSL for the galaxy hero. Every star population shares one orbit vertex
 * shader: a flat-rotation-curve orbit in the galaxy's local disk, with the
 * group transform applying the tilt and position angle. Populations differ
 * only in their fragment shader and blending.
 */

export const POINT_VERTEX = /* glsl */ `
attribute vec4 orbit;
attribute vec4 tint;

uniform float time;
uniform float uPixelScale;
uniform float uSizeScale;
uniform float uTwinkle;
uniform vec3 uPointer;
uniform float uPointerActive;
uniform vec3 uShock;
uniform float uShockTime;

varying float vSeed;
varying float vBranch;
varying float vTwinkle;
varying float vDepth;
varying float vRadius;

void main() {
  float angle = orbit.y + orbit.z * time;
  float radius = orbit.x;
  float warp =
    (sin(angle * 2.0 + radius * 2.5) * 0.07 + sin(angle + 1.3) * 0.03) *
    smoothstep(0.8, 2.0, radius);
  float lopsided = 1.0 + 0.05 * sin(angle + 0.9);
  vec3 local = vec3(cos(angle) * radius * lopsided, sin(angle) * radius * lopsided, orbit.w + warp);

  // The hand of god: nearby stars lean towards the pointer.
  vec2 toPointer = uPointer.xy - local.xy;
  float pdist = length(toPointer);
  local.xy += toPointer / max(pdist, 1e-3) * exp(-pdist * pdist * 12.0) * 0.1 * uPointerActive;

  // A nova sends a ring of displacement through the disk.
  float age = time - uShockTime;
  vec2 toShock = local.xy - uShock.xy;
  float sdist = length(toShock);
  float wave = exp(-pow((sdist - age * 1.5) * 2.6, 2.0)) * exp(-age * 1.6);
  local.xy += toShock / max(sdist, 1e-3) * wave * 0.22;

  vec4 mv = modelViewMatrix * vec4(local, 1.0);
  vDepth = -mv.z;
  gl_PointSize = clamp(tint.y * uSizeScale * uPixelScale / max(-mv.z, 0.1), 0.6, 180.0);
  gl_Position = projectionMatrix * mv;
  vSeed = tint.x;
  vBranch = tint.w;
  vRadius = radius;
  vTwinkle = 0.72 + 0.28 * sin(time * (0.7 + tint.z * 0.5) + tint.z * 17.0);
}
`;

export const STAR_FRAGMENT = /* glsl */ `
varying float vSeed;
varying float vBranch;
varying float vTwinkle;
varying float vDepth;
varying float vRadius;

uniform vec3 uText;
uniform vec3 uAccent;
uniform vec3 uGlow;
uniform vec3 uGlowWarm;
uniform float uAlpha;
uniform float uTwinkleAmount;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.08, d);
  vec3 color = mix(uText, uAccent, step(0.55, vSeed));
  color = mix(color, uGlow, step(0.9, vSeed));
  color = mix(color, uGlowWarm, step(0.78, vSeed));
  if (vBranch < 0.0) color = mix(color, uGlowWarm, 0.45);
  if (vBranch > 1.5) color = mix(color, uText, 0.3);
  float depth = mix(0.45, 1.0, smoothstep(3.6, 2.1, vDepth));
  float rim = mix(1.0, 0.5, smoothstep(1.2, 2.05, vRadius));
  float twinkle = mix(1.0, vTwinkle, uTwinkleAmount);
  gl_FragColor = vec4(color, soft * uAlpha * twinkle * depth * rim);
}
`;

export const HAZE_FRAGMENT = /* glsl */ `
varying float vSeed;
varying float vBranch;
varying float vTwinkle;
varying float vDepth;
varying float vRadius;

uniform vec3 uAccent;
uniform vec3 uGlow;
uniform vec3 uGlowWarm;
uniform vec3 uText;
uniform float uAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = pow(max(0.0, 1.0 - d * 2.0), 2.6);
  vec3 color = mix(uAccent, uGlow, step(0.45, vSeed));
  color = mix(color, uGlowWarm, step(0.75, vSeed));
  if (vBranch > 1.5) color = mix(uText, uGlowWarm, 0.4);
  float depth = mix(0.5, 1.0, smoothstep(3.6, 2.1, vDepth));
  float rim = mix(1.0, 0.55, smoothstep(1.3, 2.05, vRadius));
  gl_FragColor =
    vec4(color, soft * uAlpha * (0.35 + vSeed * 0.65) * vTwinkle * depth * rim);
}
`;

export const KNOT_FRAGMENT = /* glsl */ `
varying float vSeed;
varying float vTwinkle;
varying float vDepth;

uniform vec3 uDanger;
uniform vec3 uAccent;
uniform float uAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.02, d);
  vec3 color = mix(uDanger, uAccent, step(0.5, vSeed));
  float depth = mix(0.55, 1.0, smoothstep(3.6, 2.1, vDepth));
  gl_FragColor = vec4(color, soft * uAlpha * vTwinkle * depth);
}
`;

export const DUST_PLANE_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform float uTime;
uniform vec3 uDust;
uniform float uStrength;

const float PI = 3.14159265;

void main() {
  vec2 p = (vUv - 0.5) * 4.6;
  float r = length(p);
  float angle = atan(p.y, p.x) + uTime * 0.02;
  float spiral = 2.4 * log(1.0 + max(r - 0.2, 0.0) * 2.2);

  // One soft lane just inside each arm, where the dust piles up.
  float d0 = angle - spiral - 0.14;
  float d1 = angle - spiral - PI - 0.22 - 0.14;
  float a0 = abs(atan(sin(d0), cos(d0)));
  float a1 = abs(atan(sin(d1), cos(d1)));
  float lane = smoothstep(0.3, 0.02, a0) + smoothstep(0.3, 0.02, a1);

  float grain = 0.6 + 0.4 * sin(r * 18.0 + angle * 4.0) * sin(r * 7.0 - angle * 3.0);
  float radial = smoothstep(0.55, 0.9, r) * smoothstep(2.05, 1.6, r);
  float density = clamp(lane * radial * grain, 0.0, 1.0);

  vec3 color = mix(vec3(1.0), uDust, density * uStrength);
  gl_FragColor = vec4(color, 1.0);
}
`;

export const SKY_VERTEX = /* glsl */ `
attribute vec4 sky;

uniform float time;
uniform float uPixelScale;

varying float vTwinkle;

void main() {
  vec4 mv = modelViewMatrix * vec4(sky.xyz, 1.0);
  gl_PointSize = clamp(sky.w * uPixelScale * 0.0016 / max(-mv.z, 0.5), 0.7, 3.2);
  gl_Position = projectionMatrix * mv;
  vTwinkle = 0.55 + 0.45 * sin(time * (0.4 + sky.w * 0.25) + sky.x * 4.0);
}
`;

export const SKY_FRAGMENT = /* glsl */ `
varying float vTwinkle;

uniform vec3 uText;
uniform float uAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.1, d);
  gl_FragColor = vec4(uText, soft * uAlpha * vTwinkle);
}
`;

export const BACKGROUND_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const BACKGROUND_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform vec3 uBg;
uniform vec3 uAccent;
uniform vec3 uGlow;
uniform vec3 uGlowWarm;
uniform vec3 uPoolColor;
uniform float uPool;
uniform float uAspect;
uniform float uVignette;

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
  vec3 color = uBg;

  // A soft nebula pool behind the galaxy, so a light page can hold a luminous sky.
  float poolDist = length(vec2((vUv.x - 0.5) / 0.66, (vUv.y - 0.72) / 0.5));
  float pool = smoothstep(1.05, 0.2, poolDist) * uPool;
  color = mix(color, uPoolColor, pool);
  vec2 g = p - vec2(-0.5, 0.24);
  color += uGlow * max(0.0, 1.0 - dot(g, g) * 1.6) * 0.1;
  vec2 w = p - vec2(0.62, -0.3);
  color += uGlowWarm * max(0.0, 1.0 - dot(w, w) * 1.9) * 0.06;
  vec2 a = p - vec2(0.06, 0.34);
  color += uAccent * max(0.0, 1.0 - dot(a, a) * 4.0) * 0.08;
  float vignette = smoothstep(1.25, 0.25, length(p));
  color = mix(color * uVignette, color, vignette);
  gl_FragColor = vec4(color, 1.0);
}
`;

export const NOVA_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const NOVA_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform float uProgress;
uniform vec3 uColor;
uniform vec3 uCore;

void main() {
  float r = length(vUv - 0.5) * 2.0;
  float ring = smoothstep(0.06, 0.0, abs(r - uProgress));
  float flash = smoothstep(0.8, 0.0, r) * exp(-uProgress * 6.0) * 0.9;
  vec3 color = mix(uColor, uCore, flash + ring * 0.2);
  float alpha = (ring * 0.8 + flash) * (1.0 - uProgress);
  gl_FragColor = vec4(color, alpha);
}
`;

export const DISK_GLOW_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform float uTime;
uniform vec3 uWarm;
uniform vec3 uText;
uniform float uAlpha;

void main() {
  vec2 p = (vUv - 0.5) * 4.6;
  float r = length(p);
  float angle = atan(p.y, p.x) + uTime * 0.02;
  float spiral = 2.4 * log(1.0 + max(r - 0.2, 0.0) * 2.2);
  float arm = 0.5 + 0.5 * cos(2.0 * (angle - spiral));
  float density = exp(-r * 1.6) * smoothstep(2.1, 1.55, r) * smoothstep(0.0, 0.12, r);
  float light = density * (0.72 + 0.28 * arm);
  vec3 color = mix(uWarm, uText, 0.42);
  gl_FragColor = vec4(color, light * uAlpha);
}
`;

export const CORE_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const CORE_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform vec3 uWarm;
uniform vec3 uText;
uniform float uAlpha;

void main() {
  float d = length(vUv - 0.5) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 2.0);
  vec3 color = mix(uWarm, uText, 0.28);
  gl_FragColor = vec4(color, glow * uAlpha);
}
`;

export const BURST_VERTEX = /* glsl */ `
attribute vec3 direction;
attribute float seed;

uniform vec3 uOrigin;
uniform float uProgress;
uniform float uPixelScale;

varying float vSeed;

void main() {
  vec3 p = uOrigin + direction * uProgress * 0.62;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float shrink = 1.0 - uProgress * 0.6;
  gl_PointSize = clamp((2.0 + seed * 4.4) * uPixelScale * 0.007 / max(-mv.z, 0.1), 0.8, 34.0) * shrink;
  gl_Position = projectionMatrix * mv;
  vSeed = seed;
}
`;

export const BURST_FRAGMENT = /* glsl */ `
varying float vSeed;

uniform vec3 uAccent;
uniform vec3 uWarm;
uniform float uProgress;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.05, d);
  vec3 color = mix(uAccent, uWarm, vSeed);
  gl_FragColor = vec4(color, soft * pow(1.0 - uProgress, 2.0));
}
`;

export const AURA_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform float uTime;
uniform vec3 uAccent;
uniform vec3 uText;
uniform float uActive;

void main() {
  vec2 p = vUv - 0.5;
  float d = length(p) * 2.0;
  float core = smoothstep(0.16, 0.0, d);
  float ring = smoothstep(0.46, 0.42, d) * smoothstep(0.36, 0.4, d);
  float angle = atan(p.y, p.x);
  float rays = 0.5 + 0.5 * sin(angle * 8.0 + uTime * 1.6);
  vec3 color = mix(uAccent, uText, core);
  float alpha = (core * 0.5 + ring * 0.16 * rays) * uActive;
  gl_FragColor = vec4(color, alpha);
}
`;

export const HALO_GLOW_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform vec3 uWarm;
uniform vec3 uText;
uniform float uAlpha;

void main() {
  float d = length(vUv - 0.5) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 2.6);
  vec3 color = mix(uWarm, uText, 0.35);
  gl_FragColor = vec4(color, glow * uAlpha);
}
`;

export const FLASH_FRAGMENT = /* glsl */ `
varying vec2 vUv;

uniform vec3 uWarm;
uniform vec3 uAccent;
uniform float uProgress;

void main() {
  float d = length(vUv - 0.5) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 2.2);
  vec3 color = mix(uWarm, uAccent, 0.45);
  gl_FragColor = vec4(color, glow * pow(1.0 - uProgress, 4.0));
}
`;
