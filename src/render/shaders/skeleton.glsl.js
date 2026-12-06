export const SKELETON_SDF = `
// Foreground Skeleton SDF
// matId: 1=bone, 2=teeth/grillz, 3=halo/ribring, 4=shades, 5=horns, 6=biteRing/jawSight
float sdSkeletonHand(vec3 p, float side, float curl) {
  p.x *= side;
  float d = sdEllipsoid(p - vec3(0.0, -0.10, 0.0), vec3(0.055, 0.038, 0.032));

  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float fx = -0.068 + fi * 0.045;
    float ky = 0.02 + ((i == 1 || i == 2) ? 0.012 : -0.006);
    vec3 knuckle = vec3(fx, ky, 0.012);
    vec3 mid = vec3(fx * 1.12, ky + 0.075 * (1.0 - curl * 0.25), 0.012 - 0.045 * curl);
    vec3 tip = vec3(fx * 1.16, ky + 0.135 * (1.0 - curl * 0.55), 0.012 - 0.115 * curl);

    d = min(d, sdCapsule(p, vec3(fx * 0.45, -0.09, 0.0), vec3(fx, ky, 0.01), 0.013));
    d = min(d, length(p - knuckle) - 0.020);
    d = min(d, sdCapsule(p, knuckle, mid, 0.012));
    d = min(d, sdCapsule(p, mid, tip, 0.0095));
    d = min(d, length(p - mid) - 0.015);
  }

  d = min(d, sdCapsule(p, vec3(-0.05, -0.06, 0.01), vec3(-0.115, -0.005, -0.03), 0.014));
  d = min(d, sdCapsule(p, vec3(-0.115, -0.005, -0.03), vec3(-0.135 + curl * 0.03, 0.055, -0.075 - curl * 0.03), 0.011));
  return d;
}

vec2 mapSkeleton(vec3 p) {
  vec3 hp = p - uHeadPos;
  hp.xz *= rot2D(uHeadRot.x);
  hp.yz *= rot2D(uHeadRot.y);
  hp.z = -hp.z;
  float ax = abs(hp.x);

  float d = sdEllipsoid(hp - vec3(0.0, 0.07, -0.02), vec3(0.28, 0.30, 0.31));
  float dChk = sdEllipsoid(vec3(ax - 0.16, hp.y + 0.04, hp.z - 0.08), vec3(0.11, 0.085, 0.12));
  d = smin(d, dChk, 0.06);
  float dMax = sdEllipsoid(hp - vec3(0.0, -0.10, 0.12), vec3(0.16, 0.10, 0.13));
  d = smin(d, dMax, 0.05);

  float dEye = sdEllipsoid(vec3(ax - 0.105, hp.y - 0.02, hp.z - 0.23), vec3(0.088, 0.078, 0.12));
  d = smax(d, -dEye, 0.018);
  float dNose = sdEllipsoid(hp - vec3(0.0, -0.08, 0.25), vec3(0.045, 0.070, 0.10));
  d = smax(d, -dNose, 0.014);
  float dTmp = sdEllipsoid(vec3(ax - 0.26, hp.y + 0.12, hp.z - 0.02), vec3(0.085, 0.11, 0.14));
  d = smax(d, -dTmp, 0.035);

  vec3 jp = hp - vec3(0.0, -0.08, 0.02);
  jp.yz *= rot2D(-uJawAngle);
  float dJaw = sdEllipsoid(jp - vec3(0.0, -0.13, 0.13), vec3(0.15, 0.085, 0.13));
  float dJawCav = sdEllipsoid(jp - vec3(0.0, -0.07, 0.13), vec3(0.11, 0.07, 0.12));
  dJaw = smax(dJaw, -dJawCav, 0.015);

  float mat = 1.0;
  if (dJaw < d) d = dJaw;

  float dTeethUp = sdEllipsoid(hp - vec3(0.0, -0.155, 0.175), vec3(0.125, 0.032, 0.075));
  dTeethUp += 0.008 * cos(hp.x * 95.0);
  float dTeethLo = sdEllipsoid(jp - vec3(0.0, -0.105, 0.175), vec3(0.115, 0.028, 0.070));
  dTeethLo += 0.008 * cos(jp.x * 95.0);
  float dTeeth = min(dTeethUp, dTeethLo);
  if (dTeeth < d) { d = dTeeth; mat = 2.0; }

  if (uCosShades == 1) {
    float dLens = sdEllipsoid(vec3(ax - 0.105, hp.y - 0.02, hp.z - 0.29), vec3(0.09, 0.06, 0.022));
    float dBr = sdCapsule(hp, vec3(-0.04, 0.02, 0.30), vec3(0.04, 0.02, 0.30), 0.012);
    float dSh = min(dLens, dBr);
    if (dSh < d) { d = dSh; mat = 4.0; }
  }
  if (uCosHalo == 1) {
    vec3 hlp = hp - vec3(0.0, 0.44 + sin(uTime * 4.0) * 0.02, -0.02);
    hlp.xz *= rot2D(uTime * 2.4);
    float dHa = sdTorus(hlp, vec2(0.24, 0.022));
    if (dHa < d) { d = dHa; mat = 3.0; }
  }
  if (uCosHorns == 1) {
    vec3 hrp = vec3(ax - 0.18, hp.y - 0.24, hp.z - 0.04);
    float dHo = sdCapsule(hrp, vec3(0.0, 0.0, 0.0), vec3(0.13, 0.22, -0.08), 0.032 * (1.0 - clamp(hrp.y * 2.5, 0.0, 0.65)));
    if (dHo < d) { d = dHo; mat = 5.0; }
  }

  vec3 lh = p - uHandL;
  if (length(lh) - 0.36 < d) {
    lh.xy *= rot2D(0.18 + uHandTilt);
    lh.yz *= rot2D(0.35);
    float dHL = sdSkeletonHand(lh, -1.0, uHandCurl);
    if (dHL < d) { d = dHL; mat = 1.0; }
  }
  vec3 rh = p - uHandR;
  if (length(rh) - 0.36 < d) {
    rh.xy *= rot2D(-0.18 - uHandTilt);
    rh.yz *= rot2D(0.35);
    float dHR = sdSkeletonHand(rh, 1.0, uHandCurl);
    if (dHR < d) { d = dHR; mat = 1.0; }
  }

  if (uHasHands == 1) {
    vec3 lr = p - uHandL - vec3(0.0, -0.14, 0.0);
    lr.xz *= rot2D(uTime * 2.2);
    vec3 rr = p - uHandR - vec3(0.0, -0.14, 0.0);
    rr.xz *= rot2D(-uTime * 2.2);
    float dRings = min(sdTorus(lr, vec2(0.14, 0.012)), sdTorus(rr, vec2(0.14, 0.012)));
    if (dRings < d) { d = dRings; mat = 3.0; }
  }
  if (uHasRibRing == 1) {
    vec3 rrp = p - uHeadPos;
    rrp.xz *= rot2D(uTime * 2.8);
    float dRR = sdTorus(rrp, vec2(0.38 + uBeatPulse * 0.04, 0.016));
    if (dRR < d) { d = dRR; mat = 3.0; }
  }

  vec3 sp = p - (uHeadPos + vec3(0.0, -0.05, -0.44));
  float sightR = 0.16 + uBiteCam * 0.14;
  float sightT = 0.008 + uBiteCam * 0.016;
  float dSight = sdTorus(sp.xzy, vec2(sightR, sightT));
  if (dSight < d) { d = dSight; mat = 6.0; }

  return vec2(d, mat);
}

float calcAOSkel(vec3 p, vec3 n) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.025 + 0.055 * float(i);
    float d = mapSkeleton(p + h * n).x;
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.6 * occ, 0.08, 1.0);
}
`;