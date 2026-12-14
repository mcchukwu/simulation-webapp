uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uHighlight;

varying vec3 vNormal;
varying vec3 vWorld;
varying float vHeight;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  vec3 keyDir = normalize(vec3(-0.45, 0.85, 0.3));

  float diffuse = max(dot(normal, keyDir), 0.0);
  float ambient = 0.22 + 0.12 * max(normal.y, 0.0);
  vec3 color = mix(uDeep, uShallow, clamp(0.5 + vHeight * 2.0, 0.0, 1.0));
  color *= ambient + diffuse * 0.9;

  vec3 halfDir = normalize(keyDir + viewDir);
  float specular = pow(max(dot(normal, halfDir), 0.0), 64.0);
  color += uHighlight * specular * 0.7;

  float rim = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
  color += uHighlight * rim * 0.12;

  gl_FragColor = vec4(color, 1.0);
}
