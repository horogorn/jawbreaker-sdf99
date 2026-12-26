export const POST_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uTime;
uniform float uGlitch;
uniform float uBeatPulse;
uniform float uDamageFlash;
uniform int uMode;
uniform int uEnvMode;
uniform float uFever;
uniform vec2 uShake;

float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  int idx = y * 4 + x;
  float m[16] = float[16](
     0.0,  8.0,  2.0, 10.0,
    12.0,  4.0, 14.0,  6.0,
     3.0, 11.0,  1.0,  9.0,
    15.0,  7.0, 13.0,  5.0
  );
  return (m[idx] / 16.0) - 0.5;
}

void main() {
  vec2 px = floor(vUv * uRes);
  vec2 uv = (px + 0.5 + uShake) / uRes;

  float tear = 0.0;
  if (uGlitch > 0.05) {
    float band = sin(px.y * 0.42 + uTime * 34.0);
    if (band > 0.86) {
      tear = (cos(px.y * 1.7 + uTime * 19.0) * 6.0 * uGlitch) / uRes.x;
    }
  }

  float ca = (1.0 + uGlitch * 3.0) / uRes.x;
  float r = texture(uScene, clamp(vec2(uv.x + tear - ca, uv.y), 0.0, 1.0)).r;
  float g = texture(uScene, clamp(vec2(uv.x + tear,      uv.y), 0.0, 1.0)).g;
  float b = texture(uScene, clamp(vec2(uv.x + tear + ca, uv.y), 0.0, 1.0)).b;
  vec3 col = vec3(r, g, b);

  float d = bayer4(px) * (uEnvMode == 1 ? 0.14 : 0.21);
  float levels = (uEnvMode == 1) ? 7.0 : 5.0;
  col = floor(clamp(col + d, 0.0, 1.0) * levels + 0.5) / levels;

  float scan = (mod(px.y, 2.0) < 1.0) ? 1.0 : (uEnvMode == 1 ? 0.93 : 0.84);
  col *= scan;

  float edge = max(step(px.x, 0.5), max(step(uRes.x - 1.5, px.x), max(step(px.y, 0.5), step(uRes.y - 1.5, px.y))));
  vec3 borderCol = uFever > 0.5
    ? vec3(0.83, 1.0, 0.0)
    : (uEnvMode == 1 ? vec3(0.08, 0.12, 0.12) : ((uMode == 1) ? vec3(0.0, 1.0, 0.4) : vec3(0.0, 1.0, 1.0)));
  col = mix(col, borderCol, edge * (uFever > 0.5 ? 0.85 : uBeatPulse * 0.65));

  col = mix(col, vec3(1.0, 0.05, 0.15), uDamageFlash * 0.52);

  fragColor = vec4(col, 1.0);
}`;