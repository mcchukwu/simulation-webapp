uniform sampler2D uHeight;
uniform float uHeightScale;
uniform float uCell;
uniform float uTexel;

varying vec3 vNormal;
varying vec3 vWorld;
varying float vHeight;

void main() {
  float height = texture2D(uHeight, uv).r;
  float left = texture2D(uHeight, uv - vec2(uTexel, 0.0)).r;
  float right = texture2D(uHeight, uv + vec2(uTexel, 0.0)).r;
  float down = texture2D(uHeight, uv - vec2(0.0, uTexel)).r;
  float up = texture2D(uHeight, uv + vec2(0.0, uTexel)).r;

  vec3 displaced = position;
  displaced.y += height * uHeightScale;

  float slopeX = (right - left) * uHeightScale / (2.0 * uCell);
  float slopeZ = (up - down) * uHeightScale / (2.0 * uCell);
  vNormal = normalize(vec3(-slopeX, 1.0, -slopeZ));
  vHeight = height;

  vec4 world = modelMatrix * vec4(displaced, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
