import { getPromptLabels } from '../core/input.js';

// Animated side coach panel (DJ PATCH-07) for Training Grounds (Ch.1 L1-L2)
let state = {
  active: false,
  level: 1,
  step: 0,
  hitLanes: new Set(),
  hitArms: new Set(),
  timer: 0,
  cheer: '',
  cheerTimer: 0
};

function drawCoachFace(canvas, t, happy) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 48, 48);
  ctx.fillStyle = '#0a1428';
  ctx.fillRect(0, 0, 48, 48);
  const bob = Math.round(Math.sin(t * 7) * 1.5);
  // Shoulders
  ctx.fillStyle = '#182c26';
  ctx.fillRect(8, 34 + bob, 32, 14);
  ctx.fillStyle = '#ff7a00';
  ctx.fillRect(8, 34 + bob, 6, 3);
  ctx.fillRect(34, 34 + bob, 6, 3);
  // Head
  ctx.fillStyle = happy ? '#d4ff00' : '#00ff88';
  ctx.fillRect(13, 12 + bob, 22, 22);
  ctx.fillStyle = '#0a1428';
  ctx.fillRect(15, 14 + bob, 18, 18);
  // Headphones
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(8, 16 + bob, 5, 12);
  ctx.fillRect(35, 16 + bob, 5, 12);
  ctx.fillRect(12, 9 + bob, 24, 4);
  // Visor eyes
  ctx.fillStyle = '#00ff88';
  if (happy) {
    ctx.fillRect(17, 20 + bob, 5, 2);
    ctx.fillRect(26, 20 + bob, 5, 2);
    ctx.fillRect(18, 18 + bob, 3, 2);
    ctx.fillRect(27, 18 + bob, 3, 2);
  } else {
    const w = 2 + (Math.floor(t * 10) % 4);
    ctx.fillRect(17, 20 + bob, w, 3);
    ctx.fillRect(26, 20 + bob, 5 - (w % 3), 3);
  }
  // Mouth VU
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(19, 27 + bob, 10, happy ? 3 : 2);
}

function getMessage() {
  const L = getPromptLabels();
  if (state.cheerTimer > 0 && state.cheer) return state.cheer;
  if (state.level === 1) {
    if (state.hitLanes.size < 3) {
      return `TRAINING 01: TRY ALL 3 MID LANES! [${L.lane0}] [${L.lane1}] [${L.lane2}] (${state.hitLanes.size}/3)`;
    }
    return `AWESOME!! CHOMP DISCS ON THE FLASH. [${L.lane0}/${L.lane1}/${L.lane2}] TO GROOVE!`;
  }
  if (state.hitArms.size < 2) {
    return `TRAINING 02: PARRY WITH YOUR ARMS! [${L.leftArm}] LEFT / [${L.rightArm}] RIGHT (${state.hitArms.size}/2)`;
  }
  return `SICK REFLEXES!! YOU ARE READY FOR SHIBUYA!`;
}

export function startTutorialCoach(level) {
  state = {
    active: true,
    level: level || 1,
    step: 0,
    hitLanes: new Set(),
    hitArms: new Set(),
    timer: 0,
    cheer: level === 1 ? 'YO KLAX! I AM PATCH-07. WATCH THE LANES!' : 'ROUND 2! LET US TEST THOSE HANDS!',
    cheerTimer: 2.6
  };
  const el = document.getElementById('tutorial-coach');
  if (el) el.classList.add('open');
  syncTutorialCoach(0);
}

export function stopTutorialCoach() {
  state.active = false;
  const el = document.getElementById('tutorial-coach');
  if (el) el.classList.remove('open');
}

export function notifyCoachLane(laneIdx) {
  if (!state.active) return;
  if (!state.hitLanes.has(laneIdx)) {
    state.hitLanes.add(laneIdx);
    state.cheer = state.hitLanes.size >= 3 ? 'NICE!! ALL 3 MID LANES LOCKED IN!' : 'CLEAN SNAP!! KEEP GOING!';
    state.cheerTimer = 1.6;
  }
}

export function notifyCoachArm(side) {
  if (!state.active) return;
  if (!state.hitArms.has(side)) {
    state.hitArms.add(side);
    state.cheer = state.hitArms.size >= 2 ? 'YES!! BOTH ARMS CALIBRATED!' : 'BOOM! NICE PARRY SLAP!';
    state.cheerTimer = 1.6;
  }
}

export function syncTutorialCoach(dt) {
  if (!state.active) return;
  state.timer += dt;
  state.cheerTimer = Math.max(0, state.cheerTimer - dt);
  const txt = document.getElementById('coach-text');
  if (txt) txt.textContent = getMessage();
  const cv = document.getElementById('coach-canvas');
  drawCoachFace(cv, state.timer, state.cheerTimer > 0);
}
