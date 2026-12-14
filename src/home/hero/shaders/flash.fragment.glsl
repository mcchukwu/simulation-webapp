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
