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
