varying vec2 vUv;

uniform float uProgress;
uniform vec3 uColor;
uniform vec3 uCore;

void main() {
  float r = length(vUv - 0.5) * 2.0;
  float ring = smoothstep(0.06, 0.0, abs(r - uProgress));
  float flash = smoothstep(0.8, 0.0, r) * exp(-uProgress * 6.0) * 0.9;
  vec3 color = mix(uColor, uCore, flash + ring * 0.2);
  float alpha = (ring * 0.8 + flash) * (1.0 - uProgress);
  gl_FragColor = vec4(color, alpha);
}
