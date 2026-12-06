import { SDF_COMMON } from './sdfCommon.glsl.js';
import { SKELETON_SDF } from './skeleton.glsl.js';
import { BOSSES_SDF } from './bosses.glsl.js';

export const RAYMARCH_FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform int uMode;
uniform vec3 uHeadPos;
uniform vec2 uHeadRot;
uniform float uJawAngle;
uniform float uBeatPulse;
uniform float uShockTime;
uniform float uBiteCam;
uniform vec3 uHandL;
uniform vec3 uHandR;
uniform float uSlapFlash;
uniform float uHandCurl;
uniform float uHandTilt;

uniform int uHasHands;
uniform int uHasRibRing;
uniform int uCosShades;
uniform int uCosHalo;
uniform int uCosHorns;
uniform int uCosGrillz;

uniform vec4 uTargets[10];
uniform vec4 uTargetMeta[10];

uniform int uBossActive;
uniform vec3 uBossPos;
uniform vec3 uBossHandL;
uniform vec3 uBossHandR;
uniform float uBossFlash;
uniform float uBossPhase2;

${SDF_COMMON}
${SKELETON_SDF}
${BOSSES_SDF}

vec4 mapWorld(vec3 p) {
  float bestD = 1e5;
  float bestM = 0.0;
  float bestFl = 0.0;
  float bestRow = 1.0;

  for (int i = 0; i < 10; i++) {
    vec4 tg = uTargets[i];
    if (tg.w < 0.5) continue;
    vec3 q = p - tg.xyz;
    float sc = max(0.2, uTargetMeta[i].x);
    float fl = uTargetMeta[i].y;
    float holdLen = uTargetMeta[i].z;
    float d = 1e5;

    if (tg.w < 1.5) {
      if (holdLen > 0.15) {
        d = sdCapsule(q, vec3(0.0, 0.0, 0.0), vec3(0.0, 0.0, -holdLen), 0.17 * sc);
        d += 0.018 * sin(q.z * 14.0 - uTime * 16.0);
      } else {
        d = length(q) - 0.24 * sc;
      }
    } else if (tg.w < 2.5) {
      vec3 rq = q;
      rq.xz *= rot2D(uTime * 2.6 + float(i));
      rq.xy *= rot2D(uTime * 1.8);
      d = sdOctahedron(rq, 0.36 * sc);
    } else if (tg.w < 3.5) {
      vec3 rq = q;
      rq.xy *= rot2D(uTime * 3.8);
      rq.yz *= rot2D(uTime * 2.4);
      d = length(rq) - 0.20 * sc;
      float sp = sin(rq.x * 16.0) * sin(rq.y * 16.0) * sin(rq.z * 16.0);
      d -= abs(sp) * 0.075;
    } else if (tg.w < 5.5) {
      vec3 rq = q;
      rq.xy *= rot2D(uTime * 3.2 + float(i));
      rq.xz *= rot2D(0.6);
      d = sdCapsule(rq, vec3(-0.15 * sc, 0.0, 0.0), vec3(0.15 * sc, 0.0, 0.0), 0.135 * sc);
    } else if (tg.w < 6.5) {
      vec3 rq = q;
      rq.xz *= rot2D(uTime * 1.9 + float(i));
      rq.yz *= rot2D(0.45);
      d = sdBox(rq, vec3(0.19 * sc)) - 0.055;
    } else {
      vec3 rq = q;
      rq.xy *= rot2D(uTime * 5.2 + float(i));
      rq.xz *= rot2D(uTime * 2.7);
      d = sdTorus(rq.xzy, vec2(0.24 * sc, 0.065 * sc));
    }

    if (d < bestD) {
      bestD = d;
      bestM = tg.w;
      bestFl = fl;
      bestRow = uTargetMeta[i].w;
    }
  }

  if (uBossActive == 1) {
    vec2 bm = mapBossMorpheus(p);
    if (bm.x < bestD) { bestD = bm.x; bestM = bm.y; bestFl = uBossFlash; bestRow = 1.0; }
  }

  return vec4(bestD, bestM, bestFl, bestRow);
}

vec3 calcNormalWorld(vec3 p) {
  vec2 e = vec2(0.008, 0.0);
  float d = mapWorld(p).x;
  return normalize(vec3(
    mapWorld(p + e.xyy).x - d,
    mapWorld(p + e.yxy).x - d,
    mapWorld(p + e.yyx).x - d
  ));
}
vec3 calcNormalSkel(vec3 p) {
  vec2 e = vec2(0.005, 0.0);
  float d = mapSkeleton(p).x;
  return normalize(vec3(
    mapSkeleton(p + e.xyy).x - d,
    mapSkeleton(p + e.yxy).x - d,
    mapSkeleton(p + e.yyx).x - d
  ));
}

vec3 renderTunnel(vec3 ro, vec3 rd) {
  float rad = 3.6;
  float a = dot(rd.xy, rd.xy);
  float b = 2.0 * dot(ro.xy, rd.xy);
  float c = dot(ro.xy, ro.xy) - rad * rad;
  float disc = b * b - 4.0 * a * c;
  if (disc < 0.0) return vec3(0.0);
  float t = (-b + sqrt(disc)) / max(2.0 * a, 1e-4);
  vec3 p = ro + rd * t;
  float ang = atan(p.y, p.x);
  float zFlow = p.z - uTime * 9.0;

  float ring = smoothstep(0.92, 0.99, abs(sin(zFlow * 0.85)));
  float rail = smoothstep(0.95, 0.995, abs(sin(ang * 6.0)));
  float grid = max(ring * 0.72, rail * 0.55);

  float colId = floor((ang + 3.14159) * 9.0);
  float rain = pow(fract(p.z * 0.14 - uTime * 1.4 + sin(colId * 12.9898) * 4.0), 8.0);

  float fog = exp(-t * 0.115);
  vec3 baseCol = (uMode == 1)
    ? vec3(0.0, 0.85, 0.30)
    : mix(vec3(0.0, 0.85, 1.0), vec3(0.95, 0.05, 0.75), 0.5 + 0.5 * sin(p.z * 0.25 + uTime));

  float shock = 0.0;
  if (uShockTime < 1.2) {
    float sr = uShockTime * 14.0;
    shock = exp(-abs(t - sr) * 1.6) * (1.0 - uShockTime / 1.2);
  }

  return (baseCol * (grid * (0.28 + uBeatPulse * 0.18) + rain * 0.22) + vec3(0.8, 1.0, 1.0) * shock * 0.7) * fog;
}

vec3 renderRunways(vec3 ro, vec3 rd, float maxT) {
  const vec2 lanePos[5] = vec2[5](
    vec2(-0.78,  0.00),
    vec2( 0.00,  0.34),
    vec2( 0.00,  0.00),
    vec2( 0.00, -0.34),
    vec2( 0.78,  0.00)
  );
  const vec3 laneCol[5] = vec3[5](
    vec3(0.95, 0.05, 0.85),
    vec3(0.00, 0.95, 1.00),
    vec3(0.83, 1.00, 0.00),
    vec3(0.70, 0.28, 1.00),
    vec3(1.00, 0.52, 0.06)
  );

  int activeCenter = 2;
  float activeDist = abs(uHeadPos.y);
  if (abs(uHeadPos.y - 0.34) < activeDist) {
    activeCenter = 1;
    activeDist = abs(uHeadPos.y - 0.34);
  }
  if (abs(uHeadPos.y + 0.34) < activeDist) activeCenter = 3;

  if (abs(rd.z) < 1e-4) return vec3(0.0);
  float tStart = (0.85 - ro.z) / rd.z;
  float tEnd = (-15.5 - ro.z) / rd.z;
  float tLo = max(0.0, min(tStart, tEnd));
  float tHi = min(maxT, max(tStart, tEnd));
  if (tHi < tLo) return vec3(0.0);

  vec3 col = vec3(0.0);
  float xyDenom = max(dot(rd.xy, rd.xy), 1e-4);
  for (int i = 0; i < 5; i++) {
    vec2 lane = lanePos[i];
    float tClosest = dot(lane - ro.xy, rd.xy) / xyDenom;
    float t = clamp(tClosest, tLo, tHi);
    vec3 rp = ro + rd * t;
    float dist = length(rp.xy - lane);
    float dash = 0.65 + 0.35 * smoothstep(0.4, 0.9, sin(rp.z * 2.2 - uTime * 14.0));
    float lineGlow = exp(-dist * 38.0) * exp(-t * 0.10) * dash;
    float strike = exp(-abs(rp.z - 0.85) * 18.0) * (0.6 + uBeatPulse * 0.6) * exp(-dist * 38.0);
    float activeBoost = (i == activeCenter) ? 1.45 : 1.0;
    col += laneCol[i] * activeBoost * (lineGlow + strike);
  }
  return col;
}

void main() {
  vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);

  vec3 ro = vec3(0.0, 1.05 - uBiteCam * 0.06, 3.25 - uBiteCam * 0.18);
  vec3 ta = vec3(0.0, -0.22, -2.5);
  vec3 cw = normalize(ta - ro);
  vec3 cu = normalize(cross(cw, vec3(0.0, 1.0, 0.0)));
  vec3 cv = cross(cu, cw);
  float fov = 1.38 + uBiteCam * 0.16;
  vec3 rd = normalize(uv.x * cu + uv.y * cv + fov * cw);

  vec3 lightDir = normalize(vec3(0.55, 0.78, 0.62));
  vec3 col = renderTunnel(ro, rd);

  float tw = 0.2;
  float hitW = 0.0;
  vec4 resW = vec4(0.0);
  for (int i = 0; i < 60; i++) {
    vec3 p = ro + rd * tw;
    resW = mapWorld(p);
    if (resW.x < 0.008) { hitW = 1.0; break; }
    tw += resW.x * 0.92;
    if (tw > 22.0) break;
  }

  if (hitW > 0.5) {
    vec3 p = ro + rd * tw;
    vec3 n = calcNormalWorld(p);
    float diff = max(dot(n, lightDir), 0.0);
    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 2.6);
    float spec = pow(max(dot(reflect(-lightDir, n), -rd), 0.0), 18.0);
    float m = resW.y;
    float fl = resW.z;
    vec3 objCol = vec3(1.0);

    if (m < 1.5) {
      float row = resW.w;
      vec3 c1;
      if (uMode == 1) c1 = vec3(0.1, 1.0, 0.45);
      else if (row > 1.5) c1 = vec3(0.0, 0.95, 1.0);
      else if (row > 0.5) c1 = vec3(0.83, 1.0, 0.0);
      else c1 = vec3(0.72, 0.30, 1.0);
      objCol = c1 * (0.22 + 0.85 * diff) + mix(c1, vec3(1.0), 0.72) * (rim * 1.1 + spec * 1.1);
    } else if (m < 2.5) {
      objCol = vec3(1.0, 0.80, 0.12) * (0.20 + 0.90 * diff) + vec3(1.0, 0.98, 0.75) * (rim * 1.0 + spec * 1.3);
    } else if (m < 3.5) {
      objCol = vec3(1.0, 0.08, 0.18) * (0.25 + 0.85 * diff) + vec3(1.0, 0.5, 0.2) * (rim * 1.2 + spec * 0.8);
    } else if (m < 4.5) {
      objCol = vec3(1.0, 0.08, 0.14) * (0.25 + 0.85 * diff) + vec3(1.0, 0.9, 0.9) * (spec * 1.6 + rim * 0.8);
    } else if (m < 5.5) {
      objCol = vec3(0.08, 0.42, 1.0) * (0.25 + 0.85 * diff) + vec3(0.85, 0.95, 1.0) * (spec * 1.6 + rim * 0.8);
    } else if (m < 6.5) {
      objCol = vec3(0.95, 0.06, 0.85) * (0.22 + 0.88 * diff) + vec3(0.65, 0.25, 1.0) * (rim * 1.15 + spec * 1.1);
    } else if (m < 7.5) {
      objCol = vec3(1.0, 0.52, 0.06) * (0.22 + 0.85 * diff) + vec3(1.0, 0.95, 0.8) * (rim * 1.1 + spec * 1.1);
    } else if (m < 12.5) {
      vec3 skin = mix(vec3(0.32, 0.19, 0.16), vec3(0.55, 0.06, 0.10), uBossPhase2);
      objCol = skin * (0.14 + 0.92 * diff) + mix(vec3(0.0, 1.0, 0.45), vec3(1.0, 0.1, 0.25), uBossPhase2) * rim * 1.1;
    } else if (m < 13.5) {
      vec3 glint = mix(vec3(0.0, 1.0, 0.45), vec3(1.0, 0.05, 0.15), uBossPhase2);
      objCol = vec3(0.02, 0.05, 0.04) + glint * (0.55 + rim * 1.2 + spec * 1.0);
    } else if (m < 14.5) {
      objCol = vec3(0.04, 0.05, 0.07) * (0.4 + diff) + vec3(0.0, 0.85, 0.35) * rim * 0.7;
    } else if (m < 15.5) {
      objCol = mix(vec3(0.88, 1.0, 0.92), vec3(1.0, 0.22, 0.22), uBossPhase2) * (0.85 + 0.35 * diff);
    } else if (m < 16.5) {
      objCol = (p.x < uBossPos.x ? vec3(1.0, 0.1, 0.2) : vec3(0.1, 0.55, 1.0)) * (1.25 + uBeatPulse * 0.5);
    } else {
      objCol = mix(vec3(0.0, 1.0, 0.45), vec3(1.0, 0.1, 0.3), uBossPhase2) * (0.95 + rim);
    }

    if (m <= 7.5) objCol = mix(objCol, vec3(1.0, 1.0, 1.0), fl * 0.82);
    else objCol = mix(objCol, vec3(1.0, 1.0, 1.0), fl * 0.65);

    col = objCol;
  }

  col += renderRunways(ro, rd, hitW > 0.5 ? tw : 20.0);

  vec3 cSph = uHeadPos;
  vec3 oc = ro - cSph;
  float bs = dot(oc, rd);
  float cs = dot(oc, oc) - 2.35 * 2.35;
  float ds = bs * bs - cs;
  if (ds > 0.0) {
    float ts = max(0.05, -bs - sqrt(ds));
    float tMaxS = min(hitW > 0.5 ? tw : 12.0, -bs + sqrt(ds));
    float hitS = 0.0;
    vec2 resS = vec2(0.0);
    for (int i = 0; i < 46; i++) {
      if (ts > tMaxS) break;
      vec3 p = ro + rd * ts;
      resS = mapSkeleton(p);
      if (resS.x < 0.0045) { hitS = 1.0; break; }
      ts += resS.x * 0.90;
    }

    if (hitS > 0.5) {
      vec3 ps = ro + rd * ts;
      vec3 ns = calcNormalSkel(ps);
      float ao = calcAOSkel(ps, ns);
      float diff = max(dot(ns, lightDir), 0.0);
      float rim = pow(1.0 - max(dot(ns, -rd), 0.0), 2.5);
      float spec = pow(max(dot(reflect(-lightDir, ns), -rd), 0.0), 22.0);
      float ms = resS.y;
      vec3 skelCol;

      if (ms < 1.5) {
        float shade = (0.10 + 0.82 * diff) * ao + 0.62 * rim;
        if (uMode == 1) {
          skelCol = mix(vec3(0.02, 0.25, 0.08), vec3(0.25, 1.0, 0.45), clamp(shade, 0.0, 1.0)) + vec3(0.5, 0.2, 1.0) * rim * 0.55;
        } else {
          float hueT = 0.42 * ns.x + 0.34 * ns.y + 0.48 * clamp(shade, 0.0, 1.0) + uTime * 0.14;
          skelCol = lsdPalette(hueT) * clamp(shade * 1.15, 0.0, 1.35) + vec3(0.9, 1.0, 1.0) * spec * 0.45 * ao;
        }
        if (uSlapFlash > 0.05) {
          skelCol = mix(skelCol, vec3(0.55, 1.0, 1.0), uSlapFlash * (0.38 + spec * 0.62));
        }
        skelCol *= smoothstep(0.08, 0.45, ao);
      } else if (ms < 2.5) {
        if (uCosGrillz == 1) {
          skelCol = vec3(1.0, 0.82, 0.18) * (0.25 + 0.85 * diff) * ao + vec3(1.0, 0.98, 0.85) * (spec * 1.8 + rim * 0.9);
        } else {
          skelCol = vec3(0.92, 0.98, 1.0) * (0.28 + 0.80 * diff) * ao + vec3(0.0, 1.0, 1.0) * (rim * 0.6 + uBiteCam * 0.8);
        }
      } else if (ms < 3.5) {
        skelCol = lsdPalette(uTime * 0.5 + ps.x) * (0.95 + rim * 0.8);
      } else if (ms < 4.5) {
        skelCol = vec3(0.02, 0.04, 0.05) + vec3(0.0, 1.0, 0.55) * (rim * 1.3 + spec * 1.6);
      } else if (ms < 5.5) {
        skelCol = vec3(1.0, 0.12, 0.55) * (0.25 + 0.85 * diff) * ao + vec3(1.0, 0.85, 0.2) * (rim * 1.1 + spec * 0.9);
      } else {
        vec3 sightCol = mix(vec3(0.0, 0.95, 1.0), vec3(1.0, 1.0, 1.0), uBiteCam);
        skelCol = mix(col, sightCol, 0.52 + uBiteCam * 0.48);
      }

      if (ms < 1.5 && abs(ps.x) < 0.42) {
        float fresnel = pow(1.0 - max(dot(ns, -rd), 0.0), 2.2);
        vec3 rimCol = (uMode == 1) ? vec3(0.0, 1.0, 0.45) : vec3(0.0, 0.95, 1.0);
        skelCol += rimCol * fresnel * 0.45;
        float skelAlpha = mix(0.42, 0.96, fresnel);
        col = mix(col, skelCol, skelAlpha);
      } else {
        col = skelCol;
      }
    }
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;