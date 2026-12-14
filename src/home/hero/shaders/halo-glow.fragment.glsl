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
