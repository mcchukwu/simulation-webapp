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
