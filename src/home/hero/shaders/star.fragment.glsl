varying float vSeed;
varying float vBranch;
varying float vTwinkle;
varying float vDepth;
varying float vRadius;

uniform vec3 uText;
uniform vec3 uAccent;
uniform vec3 uGlowWarm;
uniform float uAlpha;
uniform float uTwinkleAmount;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.08, d);
  vec3 color = mix(uText, uAccent, step(0.55, vSeed));
  color = mix(color, uGlowWarm, step(0.78, vSeed));
  if (vBranch < 0.0) color = mix(color, uGlowWarm, 0.45);
  if (vBranch > 1.5) color = mix(color, uText, 0.3);
  float depth = mix(0.45, 1.0, smoothstep(3.6, 2.1, vDepth));
  float rim = mix(1.0, 0.5, smoothstep(1.2, 2.05, vRadius));
  float twinkle = mix(1.0, vTwinkle, uTwinkleAmount);
  gl_FragColor = vec4(color, soft * uAlpha * twinkle * depth * rim);
}
