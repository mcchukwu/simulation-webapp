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
