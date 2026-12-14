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
