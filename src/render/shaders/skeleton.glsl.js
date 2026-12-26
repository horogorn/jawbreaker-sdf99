export const SKELETON_SDF = `
// Foreground Skeleton SDF
// matId: 1=bone, 2=teeth/grillz, 3=halo/ribring, 4=shades, 5=horns, 6=biteRing/jawSight, 7=primeCrown, 8=companion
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

vec2 sdSingleSkull(vec3 p, vec3 headPos, float jawAng, float sc, bool isPrime) {
  vec3 hp = (p - headPos) / sc;
  float bound = length(hp) - 0.96;
  if (bound > 0.25) return vec2(bound * sc, 1.0);

  // Subtle squash-and-stretch on beat pulse for juicy Dreamcast arcade feel
  float sq = 1.0 + uBeatPulse * 0.07;
  hp.y /= sq;
  hp.xz *= sqrt(sq);

  hp.xz *= rot2D(uHeadRot.x);
  hp.yz *= rot2D(uHeadRot.y);
  hp.z = -hp.z;
  float ax = abs(hp.x);

  float d = 1e5;
  float mat = 1.0;

  if (uCharModel == 2) {
    // MODEL 2: BEAT-BOT — Chunky CRT Boombox Head + Earcups + Radio Antenna!
    d = sdBox(hp - vec3(0.0, 0.05, -0.02), vec3(0.28, 0.25, 0.24)) - 0.04;
    // Recessed screen face visor
    float scr = sdBox(hp - vec3(0.0, 0.08, 0.24), vec3(0.21, 0.12, 0.05)) - 0.012;
    d = smax(d, -scr, 0.012);
    // Chunky side headphone earcups
    float cup = sdEllipsoid(vec3(ax - 0.34, hp.y - 0.06, hp.z + 0.01), vec3(0.07, 0.14, 0.13));
    float band = sdTorus(vec3(hp.x, hp.y - 0.14, hp.z), vec2(0.32, 0.028));
    band = max(band, -hp.y + 0.12);
    d = min(d, min(cup, band));
    // Twin whip antennas
    float ant = sdCapsule(vec3(ax - 0.14, hp.y - 0.30, hp.z + 0.06), vec3(0.0), vec3(0.09, 0.24, -0.04), 0.014);
    float tip = length(vec3(ax - 0.23, hp.y - 0.54, hp.z + 0.02)) - 0.036;
    if (min(ant, tip) < d) { d = min(ant, tip); mat = 3.0; }
    // Glow eyes inside CRT screen
    float ey = sdBox(vec3(ax - 0.09, hp.y - 0.08, hp.z - 0.20), vec3(0.045, 0.026, 0.02)) - 0.008;
    if (ey < d) { d = ey; mat = 4.0; }
  } else {
    // Base sculpted cranium for models 0, 1, 3, 4
    d = sdEllipsoid(hp - vec3(0.0, 0.07, -0.02), vec3(0.28, 0.30, 0.31));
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

    if (uCharModel == 1) {
      // MODEL 1: NYX-88 — Sculpted Cat Ears + Sleek Wrap Visor!
      vec3 ep = vec3(ax - 0.19, hp.y - 0.28, hp.z + 0.02);
      float earOuter = sdCapsule(ep, vec3(-0.04, 0.0, 0.0), vec3(0.07, 0.22, -0.02), 0.058 * (1.0 - clamp(ep.y * 2.6, 0.0, 0.65)));
      d = smin(d, earOuter, 0.03);
      float visor = sdBox(hp - vec3(0.0, 0.03, 0.265), vec3(0.24, 0.055, 0.045)) - 0.018;
      if (visor < d) { d = visor; mat = 4.0; }
    } else if (uCharModel == 3) {
      // MODEL 3: GOLDIE-X — Heavy Dubplate Crown + Star Wide Shades!
      vec3 cp = hp - vec3(0.0, 0.34, 0.0);
      float band = sdTorus(cp, vec2(0.22, 0.032));
      float spike1 = sdOctahedron(cp - vec3(0.0, 0.10, 0.20), 0.075);
      float spike2 = sdOctahedron(vec3(abs(cp.x) - 0.18, cp.y - 0.09, cp.z - 0.08), 0.068);
      float dCr = min(band, min(spike1, spike2));
      if (dCr < d) { d = dCr; mat = 7.0; }
      float wide = sdBox(hp - vec3(0.0, 0.02, 0.28), vec3(0.26, 0.068, 0.026)) - 0.016;
      if (wide < d) { d = wide; mat = 4.0; }
    } else if (uCharModel == 4) {
      // MODEL 4: ZERO-K — Winged Aero Fins + Floating Diamond Core!
      vec3 wp = vec3(ax - 0.28, hp.y - 0.08, hp.z + 0.06);
      wp.xy *= rot2D(-0.42);
      float wing1 = sdBox(wp - vec3(0.14, 0.04, 0.0), vec3(0.18, 0.028, 0.08)) - 0.012;
      float wing2 = sdBox(wp - vec3(0.10, -0.09, -0.04), vec3(0.12, 0.022, 0.06)) - 0.010;
      float wD = min(wing1, wing2);
      if (wD < d) { d = wD; mat = 3.0; }
      vec3 dp = hp - vec3(0.0, 0.44 + sin(uTime * 4.2) * 0.03, 0.0);
      dp.xz *= rot2D(uTime * 3.0);
      float gem = sdOctahedron(dp, 0.085);
      if (gem < d) { d = gem; mat = 6.0; }
    }
  }

  // Articulated jaw (all models!)
  vec3 jp = hp - vec3(0.0, -0.08, 0.02);
  jp.yz *= rot2D(-jawAng);
  float dJaw = (uCharModel == 2)
    ? sdBox(jp - vec3(0.0, -0.14, 0.12), vec3(0.18, 0.065, 0.12)) - 0.02
    : sdEllipsoid(jp - vec3(0.0, -0.13, 0.13), vec3(0.15, 0.085, 0.13));
  float dJawCav = sdEllipsoid(jp - vec3(0.0, -0.07, 0.13), vec3(0.11, 0.07, 0.12));
  dJaw = smax(dJaw, -dJawCav, 0.015);
  if (dJaw < d) { d = dJaw; mat = 1.0; }

  float dTeethUp = sdEllipsoid(hp - vec3(0.0, -0.155, 0.175), vec3(0.125, 0.032, 0.075));
  dTeethUp += 0.008 * cos(hp.x * 95.0);
  float dTeethLo = sdEllipsoid(jp - vec3(0.0, -0.105, 0.175), vec3(0.115, 0.028, 0.070));
  dTeethLo += 0.008 * cos(jp.x * 95.0);
  float dTeeth = min(dTeethUp, dTeethLo);
  if (dTeeth < d) { d = dTeeth; mat = 2.0; }

  if (uCosShades == 1 && uCharModel != 1 && uCharModel != 3) {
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
  if (isPrime) {
    vec3 crp = hp - vec3(0.0, 0.46 + sin(uTime * 5.0) * 0.025, 0.02);
    crp.xz *= rot2D(uTime * 3.0);
    float dCr = sdTorus(crp, vec2(0.22, 0.028));
    float dSpk = sdOctahedron(crp - vec3(0.0, 0.09, 0.0), 0.075);
    float dCrown = min(dCr, dSpk);
    if (dCrown < d) { d = dCrown; mat = 7.0; }
  }

  return vec2(d * sc, mat);
}

// Orbiting 3D Companion Pet!
float sdCompanion(vec3 p) {
  if (uCompanionId <= 0) return 1e5;
  vec3 orbit = vec3(
    uHeadPos.x + 0.56 + cos(uTime * 2.2) * 0.08,
    uHeadPos.y + 0.34 + sin(uTime * 4.4) * 0.07 + uBeatPulse * 0.04,
    uHeadPos.z - 0.14
  );
  vec3 q = p - orbit;
  q.xz *= rot2D(uTime * 2.6);
  if (uCompanionId == 1) {
    // TAPE-PUP: mini spinning cassette box + reels
    float body = sdBox(q, vec3(0.10, 0.068, 0.032)) - 0.012;
    float reels = sdTorus(vec3(abs(q.x) - 0.042, q.y, q.z - 0.025).xzy, vec2(0.022, 0.008));
    return min(body, reels);
  } else if (uCompanionId == 2) {
    // EQ-ORB: pulsing sphere + tilted gyro ring
    float orb = length(q) - (0.072 + uBeatPulse * 0.018);
    vec3 rq = q; rq.xy *= rot2D(uTime * 3.2);
    float ring = sdTorus(rq, vec2(0.12, 0.012));
    return min(orb, ring);
  } else if (uCompanionId == 3) {
    // BOOM-CAT: mini speaker cube + cute cat ears
    float box = sdBox(q, vec3(0.078, 0.068, 0.065)) - 0.018;
    float ear = sdCapsule(vec3(abs(q.x) - 0.052, q.y - 0.062, q.z), vec3(0.0), vec3(0.022, 0.065, 0.0), 0.016);
    return min(box, ear);
  } else {
    // GOLD-DISC: spinning 24K mini-CD
    q.xy *= rot2D(0.55);
    float disc = sdTorus(q.xzy, vec2(0.098, 0.024));
    float gem = sdOctahedron(q, 0.046);
    return min(disc, gem);
  }
}

vec2 mapSkeleton(vec3 p) {
  float d = 1e5;
  float mat = 1.0;
  float sc = (uHeadCount >= 3) ? 0.68 : ((uHeadCount == 2) ? 0.78 : 1.0);

  for (int i = 0; i < 3; i++) {
    if (i >= uHeadCount) break;
    bool isPrime = (uHeadCount >= 3 && i == uPrimeHead);
    vec2 hs = sdSingleSkull(p, uHeads[i], uJaws[i], sc, isPrime);
    if (hs.x < d) {
      d = hs.x;
      mat = hs.y;
    }

    vec3 sp = p - (uHeads[i] + vec3(0.0, -0.04, -0.44 * sc));
    float sightR = (0.16 + uBiteCam * 0.14) * sc;
    float sightT = 0.008 + uBiteCam * 0.016;
    float dSight = sdTorus(sp.xzy, vec2(sightR, sightT));
    if (dSight < d) { d = dSight; mat = 6.0; }
  }

  float dComp = sdCompanion(p);
  if (dComp < d) { d = dComp; mat = 8.0; }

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
    float dRR = sdTorus(rrp, vec2(0.38 + float(uHeadCount - 1) * 0.14 + uBeatPulse * 0.04, 0.016));
    if (dRR < d) { d = dRR; mat = 3.0; }
  }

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