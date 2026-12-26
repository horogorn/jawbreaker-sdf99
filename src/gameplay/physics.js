import { G, getHeadCount, getOccupiedHeadCols } from '../core/state.js';
import { HAND_X_OFFSET, HEAD_COLS } from '../core/constants.js';

export function updatePhysics(dt, elapsed) {
  // Decay transient FX & directional micro-shake
  G.slapTimerL = Math.max(0, G.slapTimerL - dt);
  G.slapCooldownL = Math.max(0, G.slapCooldownL - dt);
  G.slapTimerR = Math.max(0, G.slapTimerR - dt);
  G.slapCooldownR = Math.max(0, G.slapCooldownR - dt);
  G.glitch = Math.max(0, G.glitch - dt * 2.2);
  G.biteCam = Math.max(0, G.biteCam - dt * 7.5);
  G.damageFlash = Math.max(0, G.damageFlash - dt * 3.0);
  G.beatPulse = Math.max(0, G.beatPulse - dt * 4.5);
  G.bossFlash = Math.max(0, G.bossFlash - dt * 4.0);
  G.shakeX *= Math.pow(0.001, dt);
  G.shakeY *= Math.pow(0.001, dt);
  G.shockTime += dt;

  // Fever Mode countdown (bullet-time)
  if (G.feverActive) {
    G.feverTimer -= dt;
    if (G.feverTimer <= 0) {
      G.feverActive = false;
      G.feverTimer = 0;
      G.streak = 0;
    }
  }

  // Hit-stop freeze frames pause world Z-motion briefly on heavy PERFECT crunches
  const frozen = G.hitStop > 0;
  if (frozen) G.hitStop = Math.max(0, G.hitStop - dt);
  const bulletScale = G.feverActive ? 0.78 : 1.0;
  const simDt = frozen ? 0.0 : dt * bulletScale;

  const headCount = getHeadCount();
  const occupied = getOccupiedHeadCols();
  const anchorMin = 0;
  const anchorMax = headCount === 1 ? 2 : (headCount === 2 ? 1 : 2);
  G.headRow = Math.max(anchorMin, Math.min(anchorMax, G.headRow | 0));
  G.primeHead = Math.max(0, Math.min(2, G.primeHead | 0));

  // Primary spine/focus X follows average of occupied head lanes + beat groove!
  const avgX = occupied.reduce((sum, idx) => sum + HEAD_COLS[idx], 0) / occupied.length;
  const tz = 0.85;
  const feverSway = G.feverActive ? Math.sin(elapsed * 8.5) * 0.05 : 0.0;
  const beatBob = G.beatPulse * 0.055 + Math.sin(elapsed * 5.2) * 0.015;
  const damageJolt = G.damageFlash > 0 ? Math.sin(elapsed * 42.0) * 0.06 * G.damageFlash : 0.0;
  const tx = (headCount === 1 ? HEAD_COLS[occupied[0]] : avgX) + feverSway + damageJolt;
  const ty = beatBob;

  const prevHx = G.headPos[0];
  for (let k = 0; k < 3; k++) {
    const target = k === 0 ? tx : (k === 1 ? ty : tz);
    const acc = (target - G.headPos[k]) * 225.0 - G.headVel[k] * 24.0;
    G.headVel[k] += acc * dt;
    G.headPos[k] += G.headVel[k] * dt;
  }

  const vx = (G.headPos[0] - prevHx) / Math.max(dt, 0.001);
  // Snappy yaw + beat nod + damage stagger tilt + Fever head groove
  const comboGroove = G.combo >= 6 ? Math.sin(elapsed * 6.0) * 0.08 : 0.0;
  const nodPitch = G.beatPulse * 0.14 - G.jawAngle * 0.18 + (G.damageFlash * 0.35);
  G.headRot[0] += (Math.max(-0.46, Math.min(0.46, -vx * 0.055 + comboGroove)) - G.headRot[0]) * Math.min(1, dt * 18.0);
  G.headRot[1] += (nodPitch - G.headRot[1]) * Math.min(1, dt * 16.0);

  // Per-head independent spring positions & jaws for 1/2/3 skulls
  for (let i = 0; i < 3; i++) {
    const slotIdx = i < occupied.length ? occupied[i] : occupied[occupied.length - 1];
    const hx = HEAD_COLS[slotIdx];
    const bob = headCount > 1 ? Math.sin(elapsed * 4.8 + i * 1.9) * 0.025 : 0.0;
    const hTargets = [hx, bob, tz];
    const hp = G.extraHeadPos[i];
    const hv = G.extraHeadVel[i];
    for (let k = 0; k < 3; k++) {
      hv[k] += ((hTargets[k] - hp[k]) * 235.0 - hv[k] * 24.0) * dt;
      hp[k] += hv[k] * dt;
    }

    if (G.inhalingTarget && G.inhalingTarget.row === slotIdx) {
      G.jawAngles[i] += (0.98 - G.jawAngles[i]) * Math.min(1, dt * 22.0);
    } else if (G.jawTimers[i] > 0) {
      G.jawTimers[i] = Math.max(0, G.jawTimers[i] - dt);
    } else {
      G.jawAngles[i] += (0.06 - G.jawAngles[i]) * Math.min(1, dt * 22.0);
    }
  }

  if (G.inhalingTarget) {
    G.jawAngle += (0.98 - G.jawAngle) * Math.min(1, dt * 22.0);
  } else if (G.jawTimer > 0) {
    G.jawTimer = Math.max(0, G.jawTimer - dt);
  } else {
    G.jawAngle += (0.06 - G.jawAngle) * Math.min(1, dt * 22.0);
  }

  // Spring-chained cervical spine & pendulum ribcage
  const stx = G.headPos[0], sty = G.headPos[1] - 0.34, stz = G.headPos[2] + 0.22;
  for (let k = 0; k < 3; k++) {
    const tVal = k === 0 ? stx : (k === 1 ? sty : stz);
    G.spineVel[k] += ((tVal - G.spinePos[k]) * 68.0 - G.spineVel[k] * 10.5) * dt;
    G.spinePos[k] += G.spineVel[k] * dt;
  }
  const rtx = G.spinePos[0], rty = G.spinePos[1] - 0.42, rtz = G.spinePos[2] + 0.18;
  for (let k = 0; k < 3; k++) {
    const tVal = k === 0 ? rtx : (k === 1 ? rty : rtz);
    G.ribVel[k] += ((tVal - G.ribPos[k]) * 34.0 - G.ribVel[k] * 6.0) * dt;
    G.ribPos[k] += G.ribVel[k] * dt;
  }

  const handBob = Math.sin(elapsed * 4.8) * 0.055 + G.beatPulse * 0.06;
  const handSway = G.feverActive ? Math.cos(elapsed * 9.0) * 0.08 : 0.0;
  const leftIdle = [-HAND_X_OFFSET, -0.22 + handBob + handSway * 0.4, 0.78];
  const rightIdle = [HAND_X_OFFSET, -0.22 - handBob - handSway * 0.4, 0.78];
  let leftTarget = leftIdle;
  let rightTarget = rightIdle;
  let targetCurl = 0.55 + Math.sin(elapsed * 3.5) * 0.12 - G.beatPulse * 0.18;
  let targetTilt = Math.sin(elapsed * 2.6) * 0.18 + (G.feverActive ? Math.sin(elapsed * 7.5) * 0.25 : 0.0);

  if (G.inhalingTarget) {
    leftTarget = [-0.62, -0.08, 0.52];
    rightTarget = [0.62, -0.08, 0.52];
    targetCurl = 0.85;
  }
  if (G.jawTimer > 0) {
    targetCurl = 0.08;
  }
  if (G.slapTimerL > 0) {
    leftTarget = [-HAND_X_OFFSET, 0.04, 0.42];
  }
  if (G.slapTimerR > 0) {
    rightTarget = [HAND_X_OFFSET, 0.04, 0.42];
  }
  if (G.slapTimerL > 0 || G.slapTimerR > 0) {
    targetCurl = 0.02;
    targetTilt = G.slapTimerL > 0 && G.slapTimerR > 0 ? 0.0 : (G.slapTimerL > 0 ? -0.95 : 0.95);
  }
  G.handCurl += (targetCurl - G.handCurl) * Math.min(1, dt * 14.0);
  G.handTilt += (targetTilt - G.handTilt) * Math.min(1, dt * 14.0);

  const handTargets = [leftTarget, rightTarget];
  const handPos = [G.handLPos, G.handRPos];
  const handVel = [G.handLVel, G.handRVel];
  for (let h = 0; h < 2; h++) {
    const activeSlap = h === 0 ? G.slapTimerL > 0 : G.slapTimerR > 0;
    const stiffness = activeSlap ? 260.0 : 115.0;
    for (let k = 0; k < 3; k++) {
      const acc = (handTargets[h][k] - handPos[h][k]) * stiffness - handVel[h][k] * 15.0;
      handVel[h][k] += acc * dt;
      handPos[h][k] += handVel[h][k] * dt;
    }
  }

  // Warden Vex boss hover & palm sway
  if (G.bossActive) {
    const spd = G.bossPhase2 ? 3.8 : 2.1;
    G.bossPos[0] = Math.sin(elapsed * spd * 0.5) * 0.45;
    G.bossPos[1] = 0.22 + Math.cos(elapsed * spd * 0.7) * 0.16;
    G.bossHandL[0] = G.bossPos[0] - 1.55 + Math.sin(elapsed * spd) * 0.25;
    G.bossHandL[1] = G.bossPos[1] - 0.45 + Math.cos(elapsed * spd) * 0.28;
    G.bossHandR[0] = G.bossPos[0] + 1.55 - Math.sin(elapsed * spd) * 0.25;
    G.bossHandR[1] = G.bossPos[1] - 0.45 - Math.cos(elapsed * spd) * 0.28;
  }

  return simDt;
}