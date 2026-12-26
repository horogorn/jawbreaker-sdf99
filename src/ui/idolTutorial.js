import { getChapterIdol, getIdolPose } from '../core/storage.js';
import { getPromptLabels } from '../core/input.js';
import { AudioEngine } from '../audio/audioEngine.js';

// Big interactive full-height Idol Training Overlay with live UI spotlight & bouncing pointer!
let cards = [];
let idx = 0;
let active = false;
let doneCb = null;
let bound = false;
let triggeredBeats = new Set();

function getCheckpointDefs(level) {
  const L = getPromptLabels();
  if (level === 2) {
    return [
      {
        beat: 0,
        pose: 'menu',
        target: '#kc-a',
        title: 'OUTER ARMS & PARRYING!',
        text: `Awesome rhythm! Now smash outer bass & drum discs with LEFT ARM [${L.leftArm}] and RIGHT ARM [${L.rightArm}] — and PARRY red mines or blue static right back!`,
        tip: `KEYBOARD: [,] / [.]  •  XBOX PAD: [LT] / [RT]`
      },
      {
        beat: 10,
        pose: 'blush',
        target: '#beat-rail',
        title: 'CATCH MY LOVE NOTES ♥',
        text: `See those glowing spinning HEART crystals? Chomp them on the beat to raise my LOVE METER! Missing them never hurts your HP or combo — collect hearts to unlock my special Ending Encore!`,
        tip: `HIGHEST LOVE METER IDOL JOINS YOU AT THE FINALE ♥`
      }
    ];
  }
  return [
    {
      beat: 0,
      pose: 'menu',
      target: '#hud',
      title: 'WELCOME TO TOKYO EXPRESSWAY!',
      text: `Hey KLAX! I'm MIRA-99! Watch your SCORE, COMBO, INTEGRITY, and HEADS up here. Warden Vex jammed all 5 broadcast towers — clear tracks on the beat to free us!`,
      tip: `KEEP YOUR INTEGRITY ABOVE ZERO TO FINISH THE SONG`
    },
    {
      beat: 4,
      pose: 'menu',
      target: '#key-strip',
      title: 'THE 3 MIDDLE LANES!',
      text: `Incoming center discs line up with these 3 lane keys: [${L.lane0}], [${L.lane1}], and [${L.lane2}]. Press the matching key as the disc reaches your skull — and HOLD on glowing cyan ribbons!`,
      tip: `KEYBOARD: [A] [S] [D]  •  XBOX PAD: [X] [A] [B]`
    },
    {
      beat: 12,
      pose: 'menu',
      target: '#beat-rail',
      title: 'LOCK INTO THE BEAT!',
      text: `Watch the pips glide toward the bright center bar! Pressing right as they collide scores a PERFECT hit and plays a huge scale-locked synth crunch!`,
      tip: `WHITE/CYAN FLASH ON A DISC = STRIKE RIGHT NOW!`
    },
    {
      beat: 24,
      pose: 'blush',
      target: '#fever-wrap',
      title: 'BUILD AMEN FEVER 2X!',
      text: `Stack PERFECT hits to fill the FEVER bar! Once it blasts open, everything turns neon overdrive with 2X points and wider timing windows. You've got this, star~♥`,
      tip: `TIP: CATCH SPINNING HEART LOVE NOTES TO RAISE MY LOVE!`
    }
  ];
}

function positionSpotlight(selector) {
  const spot = document.getElementById('tut-spotlight');
  const ptr = document.getElementById('tut-pointer');
  if (!spot || !ptr) return;

  const target = selector ? document.querySelector(selector) : null;
  if (!target) {
    spot.style.display = 'none';
    ptr.style.display = 'none';
    return;
  }
  const r = target.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) {
    spot.style.display = 'none';
    ptr.style.display = 'none';
    return;
  }

  const pad = 8;
  const left = Math.max(4, r.left - pad);
  const top = Math.max(4, r.top - pad);
  const width = Math.min(window.innerWidth - left - 4, r.width + pad * 2);
  const height = Math.min(window.innerHeight - top - 4, r.height + pad * 2);

  spot.style.display = 'block';
  spot.style.left = `${left}px`;
  spot.style.top = `${top}px`;
  spot.style.width = `${width}px`;
  spot.style.height = `${height}px`;

  // Place bouncing pointer nicely below top-half elements, or above bottom-half elements!
  const isTopHalf = (top + height * 0.5) < window.innerHeight * 0.5;
  ptr.style.display = 'block';
  ptr.classList.toggle('point-up', isTopHalf);
  ptr.classList.toggle('point-down', !isTopHalf);
  ptr.textContent = isTopHalf ? '▲ WATCH HERE ▲' : '▼ WATCH HERE ▼';

  const ptrWidth = 152;
  const px = Math.max(12, Math.min(window.innerWidth - ptrWidth - 12, left + width * 0.5 - ptrWidth * 0.5));
  const py = isTopHalf
    ? Math.min(window.innerHeight - 230, top + height + 10)
    : Math.max(16, top - 42);
  ptr.style.left = `${px}px`;
  ptr.style.top = `${py}px`;
}

function renderCard() {
  const idol = getChapterIdol(1);
  const c = cards[idx] || cards[0];
  const img = document.getElementById('tut-idol-img');
  const stepEl = document.getElementById('tut-step');
  const titleEl = document.getElementById('tut-title');
  const textEl = document.getElementById('tut-text');
  const tipEl = document.getElementById('tut-tip');
  const nextBtn = document.getElementById('btn-tut-next');

  const src = getIdolPose(idol, c.pose || 'menu') || '/src/assets/images/idol_ch1_menu.png';
  if (img) img.src = src;
  if (stepEl) stepEl.textContent = `${idol.name} // LIVE COACHING ${idx + 1}/${cards.length}`;
  if (titleEl) titleEl.textContent = c.title;
  if (textEl) textEl.textContent = c.text;
  if (tipEl) tipEl.textContent = c.tip;
  if (nextBtn) nextBtn.textContent = idx < cards.length - 1 ? '[ENTER / A] NEXT >>' : '[ENTER / A] RESUME TRACK!';

  requestAnimationFrame(() => positionSpotlight(c.target));
}

function finish() {
  if (!active) return;
  active = false;
  document.getElementById('scr-idol-tut')?.classList.remove('open');
  const spot = document.getElementById('tut-spotlight');
  const ptr = document.getElementById('tut-pointer');
  if (spot) spot.style.display = 'none';
  if (ptr) ptr.style.display = 'none';
  const cb = doneCb;
  doneCb = null;
  if (cb) cb();
}

function ensureBound() {
  if (bound) return;
  bound = true;
  document.getElementById('btn-tut-next')?.addEventListener('click', nextIdolTutorialCard);
  document.getElementById('btn-tut-skip')?.addEventListener('click', skipIdolTutorial);
  window.addEventListener('resize', () => {
    if (active && cards[idx]) positionSpotlight(cards[idx].target);
  });
}

export function nextIdolTutorialCard() {
  if (!active) return;
  AudioEngine.playUiClick();
  if (idx < cards.length - 1) {
    idx++;
    renderCard();
  } else {
    finish();
  }
}

export function skipIdolTutorial() {
  if (!active) return;
  AudioEngine.playUiClick();
  finish();
}

export function isIdolTutorialActive() {
  return active;
}

export function resetTrainingCheckpoints() {
  triggeredBeats = new Set();
}

export function checkTrainingCheckpoint(level, beatNum, onOpen, onDone) {
  if (active) return false;
  const defs = getCheckpointDefs(level);
  const hit = defs.find(d => d.beat === beatNum && !triggeredBeats.has(beatNum));
  if (!hit) return false;
  triggeredBeats.add(beatNum);

  ensureBound();
  cards = [hit];
  idx = 0;
  doneCb = onDone || null;
  active = true;
  if (onOpen) onOpen();
  document.getElementById('scr-idol-tut')?.classList.add('open');
  renderCard();
  AudioEngine.playUiHover();
  return true;
}

export function openIdolTutorial(level, onDone) {
  ensureBound();
  cards = getCheckpointDefs(level);
  idx = 0;
  doneCb = onDone || null;
  active = true;
  document.getElementById('scr-idol-tut')?.classList.add('open');
  renderCard();
  AudioEngine.playUiHover();
}
