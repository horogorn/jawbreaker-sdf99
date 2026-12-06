import { G } from '../core/state.js';
import { HEAD_ROWS } from '../core/constants.js';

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

  // Hit-stop freeze frames pause world Z-motion briefly on heavy PERFECT crunches
  const frozen = G.hitStop > 0;
  if (frozen) G.hitStop = Math.max(0, G.hitStop - dt);
  const simDt = frozen ? 0.0 : dt;

  // The skull moves only between the three center-column rows.
  G.headRow = Math.max(0, Math.min(2, G.headRow | 0));
  const tz = 0.85;
  const tx = 0.0;
  const ty = HEAD_ROWS[G.headRow];

  // Snappy skull spring
  const prevHy = G.headPos[1];
  for (let k = 0; k < 3; k++) {
    const target = k === 0 ? tx : (k === 1 ? ty : tz);
    const acc = (target - G.headPos[k]) * 215.0 - G.headVel[k] * 24.0;
    G.headVel[k] += acc * dt;
    G.headPos[k] += G.headVel[k] * dt;
  }

  const vy = (G.headPos[1] - prevHy) / Math.max(dt, 0.001);
  G.headRot[0] += (0.0 - G.headRot[0]) * Math.min(1, dt * 18.0);
  G.headRot[1] += (Math.max(-0.35, Math.min(0.35, vy * 0.04)) - G.headRot[1]) * Math.min(1, dt * 18.0);

  if (G.inhalingTarget) {
    G.jawAngle += (0.98 - G.jawAngle) * Math.min(1, dt * 22.0);
  } else if (G.jawTimer > 0) {
    G.jawTimer -= dt;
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

  const handBob = Math.sin(elapsed * 4.2) * 0.05;
  const leftIdle = [G.ribPos[0] - 0.68, G.headPos[1] - 0.24 + handBob, G.headPos[2] - 0.08];
  const rightIdle = [G.ribPos[0] + 0.68, G.headPos[1] - 0.24 - handBob, G.headPos[2] - 0.08];
  let leftTarget = leftIdle;
  let rightTarget = rightIdle;
  let targetCurl = 0.55 + Math.sin(elapsed * 3.5) * 0.12;
  let targetTilt = Math.sin(elapsed * 2.2) * 0.15;

  if (G.inhalingTarget) {
    leftTarget = [-0.34, G.headPos[1] - 0.08, G.headPos[2] - 0.36];
    rightTarget = [0.34, G.headPos[1] - 0.08, G.headPos[2] - 0.36];
    targetCurl = 0.85;
  }
  if (G.jawTimer > 0) {
    targetCurl = 0.08;
  }
  if (G.slapTimerL > 0) {
    leftTarget = [-0.78, 0.04, 0.42];
  }
  if (G.slapTimerR > 0) {
    rightTarget = [0.78, 0.04, 0.42];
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

  // Morpheus boss hover & palm sway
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