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
