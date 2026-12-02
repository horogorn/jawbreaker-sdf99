export const BOSSES_SDF = `
// Nightmare Morpheus Boss SDF
// matId: 12=skin, 13=shades, 14=coat, 15=teeth, 16=palmCores, 17=dataHalo
vec2 mapBossMorpheus(vec3 p) {
  vec3 bp = p - uBossPos;
  if (uBossPhase2 > 0.5) {
    bp.x += sin(uTime * 42.0) * 0.05;
    bp.xy *= rot2D(sin(uTime * 19.0) * 0.07);
  }
  float ax = abs(bp.x);

  float dHead = sdEllipsoid(bp - vec3(0.0, 0.55, 0.0), vec3(0.68, 0.86, 0.68));
  float dHollow = -sdEllipsoid(vec3(ax - 0.52, bp.y - 0.30, bp.z - 0.36), vec3(0.24, 0.28, 0.28));
  dHead = smax(dHead, dHollow, 0.12);
  float dBrow = sdCapsule(bp, vec3(-0.42, 0.78, 0.52), vec3(0.42, 0.78, 0.52), 0.12);
  dHead = smin(dHead, dBrow, 0.10);

  float d = dHead;
  float mat = 12.0;

  float dMouth = sdEllipsoid(bp - vec3(0.0, 0.06, 0.58), vec3(0.32, 0.14 + uBossPhase2 * 0.07, 0.16));
  d = smax(d, -dMouth, 0.03);
  float dTeeth = sdEllipsoid(bp - vec3(0.0, 0.06, 0.56), vec3(0.28, 0.09, 0.10));
  dTeeth += 0.025 * cos(bp.x * 44.0);
  if (dTeeth < d) { d = dTeeth; mat = 15.0; }

  float dLens = sdEllipsoid(vec3(ax - 0.26, bp.y - 0.62, bp.z - 0.66), vec3(0.22, 0.15, 0.06));
  float dBridge = sdCapsule(bp, vec3(-0.08, 0.62, 0.70), vec3(0.08, 0.62, 0.70), 0.03);
  float dShades = min(dLens, dBridge);
  if (dShades < d) { d = dShades; mat = 13.0; }

  float dTorso = sdEllipsoid(bp - vec3(0.0, -1.35, -0.10), vec3(1.55, 1.35, 0.85));
  float dCollar = sdCapsule(vec3(ax, bp.y, bp.z), vec3(0.72, -0.25, -0.10), vec3(0.95, 0.55, -0.35), 0.18);
  float dCoat = smin(dTorso, dCollar, 0.20);
  if (dCoat < d) { d = dCoat; mat = 14.0; }

  vec3 hlp = bp - vec3(0.0, 0.58, -0.65);
  hlp.xy *= rot2D(uTime * (1.2 + uBossPhase2 * 2.2));
  float dHalo = sdTorus(hlp.xzy, vec2(1.45, 0.055 + 0.025 * sin(atan(hlp.y, hlp.x) * 8.0)));
  if (dHalo < d) { d = dHalo; mat = 17.0; }

  vec3 hl = p - uBossHandL;
  vec3 hr = p - uBossHandR;
  float dPalmL = sdEllipsoid(hl, vec3(0.42, 0.48, 0.20));
  float dPalmR = sdEllipsoid(hr, vec3(0.42, 0.48, 0.20));
  for (int f = -2; f <= 2; f++) {
    float fx = float(f) * 0.15;
    float fy = 0.32 - abs(float(f)) * 0.06;
    dPalmL = smin(dPalmL, sdCapsule(hl, vec3(fx, 0.22, 0.0), vec3(fx * 1.25, fy + 0.42, 0.22), 0.065), 0.06);
    dPalmR = smin(dPalmR, sdCapsule(hr, vec3(fx, 0.22, 0.0), vec3(fx * 1.25, fy + 0.42, 0.22), 0.065), 0.06);
  }
  float dHands = min(dPalmL, dPalmR);
  if (dHands < d) { d = dHands; mat = 12.0; }

  float dCoreL = length(hl - vec3(0.0, 0.02, 0.24)) - (0.20 + uBeatPulse * 0.05);
  float dCoreR = length(hr - vec3(0.0, 0.02, 0.24)) - (0.20 + uBeatPulse * 0.05);
  float dCores = min(dCoreL, dCoreR);
  if (dCores < d) { d = dCores; mat = 16.0; }

  return vec2(d, mat);
}
`;