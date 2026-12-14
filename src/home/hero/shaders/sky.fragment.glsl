varying float vTwinkle;

uniform vec3 uText;
uniform float uAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.1, d);
  gl_FragColor = vec4(uText, soft * uAlpha * vTwinkle);
}
