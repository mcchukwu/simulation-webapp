attribute vec4 orbit;
attribute vec4 tint;

uniform float time;
uniform float uPixelScale;
uniform float uSizeScale;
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
