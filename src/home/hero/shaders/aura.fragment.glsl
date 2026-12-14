varying vec2 vUv;

uniform float uTime;
uniform vec3 uAccent;
uniform vec3 uText;
uniform float uActive;

void main() {
  vec2 p = vUv - 0.5;
  float d = length(p) * 2.0;
  float core = smoothstep(0.16, 0.0, d);
  float ring = smoothstep(0.46, 0.42, d) * smoothstep(0.36, 0.4, d);
  float angle = atan(p.y, p.x);
  float rays = 0.5 + 0.5 * sin(angle * 8.0 + uTime * 1.6);
  vec3 color = mix(uAccent, uText, core);
  float alpha = (core * 0.5 + ring * 0.16 * rays) * uActive;
  gl_FragColor = vec4(color, alpha);
}
