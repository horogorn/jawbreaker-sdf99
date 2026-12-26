// Unified Keyboard (A/S/D + , / .) & Xbox Gamepad Input Manager with Live UI Switching

export const KEY_LABELS = {
  keyboard: {
    leftArm:  ',',
    lane0:    'A',
    lane1:    'S',
    lane2:    'D',
    rightArm: '.',
    confirm:  'ENTER',
    back:     'ESC'
  },
  gamepad: {
    leftArm:  'LT',
    lane0:    'X',
    lane1:    'A',
    lane2:    'B',
    rightArm: 'RT',
    confirm:  'A',
    back:     'B'
  }
};

const prevButtons = new Map();
const prevDirs = new Set();
let activeMode = 'keyboard'; // 'keyboard' | 'gamepad'
let forcedMode = 'auto';     // 'auto' | 'keyboard' | 'gamepad'
let onActionCb = null;
let onModeChangeCb = null;
let gamepadConnected = false;

export function getInputMode() {
  if (forcedMode === 'keyboard' || forcedMode === 'gamepad') return forcedMode;
  return activeMode;
}

export function setForcedInputMode(mode) {
  forcedMode = (mode === 'keyboard' || mode === 'gamepad') ? mode : 'auto';
  syncInputUI();
}

export function setActiveInputMode(mode) {
  if (mode !== 'keyboard' && mode !== 'gamepad') return;
  if (activeMode !== mode) {
    activeMode = mode;
    syncInputUI();
  }
}

export function isGamepadConnected() {
  return gamepadConnected;
}

export function getPromptLabels() {
  return KEY_LABELS[getInputMode()];
}

export function syncInputUI() {
  const mode = getInputMode();
  const isPad = mode === 'gamepad';
  const labels = KEY_LABELS[mode];
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('input-gamepad', isPad);
    const setCap = (id, keyTxt, roleTxt) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<b>${keyTxt}</b> ${roleTxt}`;
    };
    setCap('kc-a', labels.leftArm,  'L-ARM');
    setCap('kc-s', labels.lane0,    'LANE 1');
    setCap('kc-d', labels.lane1,    'LANE 2');
    setCap('kc-f', labels.lane2,    'LANE 3');
    setCap('kc-g', labels.rightArm, 'R-ARM');

    const ind = document.getElementById('input-mode-pill');
    if (ind) {
      ind.textContent = isPad ? 'PAD: XBOX' : 'KEY: A/S/D , .';
    }
    if (onModeChangeCb) onModeChangeCb(mode, labels);
  }
}

export function initInputSystem({ onAction, onModeChange } = {}) {
  onActionCb = onAction || null;
  onModeChangeCb = onModeChange || null;

  if (typeof window !== 'undefined') {
    window.addEventListener('gamepadconnected', () => {
      gamepadConnected = true;
      setActiveInputMode('gamepad');
    });
    window.addEventListener('gamepaddisconnected', () => {
      gamepadConnected = false;
      setActiveInputMode('keyboard');
    });
    window.addEventListener('keydown', () => {
      if (forcedMode === 'auto') setActiveInputMode('keyboard');
    }, { passive: true });
    window.addEventListener('pointerdown', () => {
      if (forcedMode === 'auto') setActiveInputMode('keyboard');
    }, { passive: true });
  }
  syncInputUI();
}

function fireAction(action, pressed) {
  if (onActionCb) onActionCb(action, pressed);
}

// Xbox standard mapping:
// 0=A (middle lane 1 / confirm), 1=B (right lane 2 / back), 2=X (left lane 0),
// 6=LT/L2 (left arm), 7=RT/R2 (right arm), 9=Start (pause), 12..15=D-Pad
export function pollGamepad() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
  const pads = navigator.getGamepads();
  if (!pads) return;
  let pad = null;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
  }
  if (!pad) {
    gamepadConnected = false;
    return;
  }
  gamepadConnected = true;

  const isPressed = (idx) => {
    const b = pad.buttons[idx];
    if (!b) return false;
    return b.pressed || (b.value > 0.35);
  };

  const buttonMap = [
    { idx: 2, action: 'lane0' },    // X -> middle-left
    { idx: 0, action: 'lane1' },    // A -> middle-center / confirm
    { idx: 1, action: 'lane2' },    // B -> middle-right / back
    { idx: 6, action: 'leftArm' },  // LT / L2 -> left arm
    { idx: 7, action: 'rightArm' }, // RT / R2 -> right arm
    { idx: 9, action: 'pause' },    // Start -> pause
    { idx: 8, action: 'back' },     // Select/Back
    { idx: 4, action: 'lb' },       // LB -> chapter prev
    { idx: 5, action: 'rb' },       // RB -> chapter next
    { idx: 12, action: 'up' },
    { idx: 13, action: 'down' },
    { idx: 14, action: 'left' },
    { idx: 15, action: 'right' }
  ];

  for (const { idx, action } of buttonMap) {
    const now = isPressed(idx);
    const was = !!prevButtons.get(idx);
    if (now !== was) {
      prevButtons.set(idx, now);
      if (now && forcedMode === 'auto') setActiveInputMode('gamepad');
      fireAction(action, now);
    }
  }

  // Left stick digital directions for crisp menu/map navigation
  const ax = pad.axes[0] || 0;
  const ay = pad.axes[1] || 0;
  const dirs = {
    left: ax < -0.55,
    right: ax > 0.55,
    up: ay < -0.55,
    down: ay > 0.55
  };
  for (const [d, on] of Object.entries(dirs)) {
    const key = 'stick_' + d;
    if (on && !prevDirs.has(key)) {
      prevDirs.add(key);
      if (forcedMode === 'auto') setActiveInputMode('gamepad');
      fireAction(d, true);
    } else if (!on && prevDirs.has(key)) {
      prevDirs.delete(key);
    }
  }
}
