varying vec2 vUv;

uniform float uTime;
uniform vec3 uDust;
uniform vec3 uPaper;
uniform float uStrength;
uniform float uInverse;

const float PI = 3.14159265;

void main() {
  vec2 p = (vUv - 0.5) * 4.6;
  float r = length(p);
  float angle = atan(p.y, p.x) + uTime * 0.02;
  float spiral = 2.4 * log(1.0 + max(r - 0.2, 0.0) * 2.2);

  // One soft lane just inside each arm, where the dust piles up.
  float d0 = angle - spiral - 0.14;
  float d1 = angle - spiral - PI - 0.22 - 0.14;
  float a0 = abs(atan(sin(d0), cos(d0)));
  float a1 = abs(atan(sin(d1), cos(d1)));
  float lane = smoothstep(0.3, 0.02, a0) + smoothstep(0.3, 0.02, a1);

  float grain = 0.6 + 0.4 * sin(r * 18.0 + angle * 4.0) * sin(r * 7.0 - angle * 3.0);
  float radial = smoothstep(0.55, 0.9, r) * smoothstep(2.05, 1.6, r);
  float coverage = clamp(lane * radial * grain, 0.0, 1.0) * uStrength;

  // Premultiplied multiply: dst * (src.rgb + 1 - src.a) = dst * mix(1, uDust, coverage).
  vec3 color = uInverse > 0.5 ? uPaper : uDust * coverage;
  gl_FragColor = vec4(color, coverage);
}
