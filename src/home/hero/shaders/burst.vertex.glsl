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
