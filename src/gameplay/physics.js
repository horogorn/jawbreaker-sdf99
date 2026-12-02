import { G } from '../core/state.js';

export function updatePhysics(dt, elapsed, projectCursorToStrikePlane) {
  // Decay transient FX & directional micro-shake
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

  // 3/4 camera-plane projection + subtle magnetic aim assist
  const tz = 0.85;
  const proj = projectCursorToStrikePlane(G.mx, G.my, tz);
  let tx = proj.x;
  let ty = proj.y;

  if (G.screen === 'play') {
    for (let i = 0; i < G.targets.length; i++) {
      const tg = G.targets[i];
      if ((tg.type === 1 || tg.type === 2 || tg.type === 4 || tg.type === 6 || tg.type === 7) && Math.abs(tg.z - tz) < 2.2) {
        const d = Math.hypot(tg.x - tx, tg.y - ty);
        if (d < 0.46) {
          tx += (tg.x - tx) * 0.25;
          ty += (tg.y - ty) * 0.25;
          break;
        }
      }
    }
  }

  // Snappy skull spring
  const prevHx = G.headPos[0];
  const prevHy = G.headPos[1];
  for (let k = 0; k < 3; k++) {
    const target = k === 0 ? tx : (k === 1 ? ty : tz);
    const acc = (target - G.headPos[k]) * 215.0 - G.headVel[k] * 24.0;
    G.headVel[k] += acc * dt;
    G.headPos[k] += G.headVel[k] * dt;
  }

  const vx = (G.headPos[0] - prevHx) / Math.max(dt, 0.001);
  const vy = (G.headPos[1] - prevHy) / Math.max(dt, 0.001);
  G.headRot[0] += ((-G.mx * 0.42 - Math.max(-0.45, Math.min(0.45, vx * 0.05))) - G.headRot[0]) * Math.min(1, dt * 18.0);
  G.headRot[1] += ((G.my * 0.32 + Math.max(-0.35, Math.min(0.35, vy * 0.04))) - G.headRot[1]) * Math.min(1, dt * 18.0);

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