import { MATRIX_QUOTES } from './core/constants.js';
import { cyrb128, mulberry32, getDailySeedString } from './core/rng.js';
import { META, saveMeta } from './core/storage.js';
import { G } from './core/state.js';
import { AudioEngine } from './audio/audioEngine.js';
import { createRenderer } from './render/glRenderer.js';
import { MatrixTransition } from './ui/transition.js';
import { createClipRecorder } from './ui/recorder.js';
import { updateHUD, updateStemLeds, updateReticle, updateBeatRail, spawnPopText } from './ui/hud.js';
import { createMenu2D } from './ui/menu2d.js';
import { rollShop, buyShopOffer } from './ui/shop.js';
import { renderArmory, renderLeaderboard } from './ui/armory.js';
import { updatePhysics } from './gameplay/physics.js';
import { resetSpawner, handleBeat } from './gameplay/spawner.js';
import { createCombat } from './gameplay/combat.js';

function showFatal(msg) {
  const el = document.getElementById('fallback-msg');
  el.style.display = 'block';
  el.textContent = 'JAWBREAKER // SDF-99 FATAL ERROR:\n\n' + msg;
}

const glCanvas = document.getElementById('gl-canvas');
const menuCanvas = document.getElementById('menu-canvas');
const hudEl = document.getElementById('hud');
const beatRail = document.getElementById('beat-rail');
const activeRelicsEl = document.getElementById('active-relics');

const renderer = createRenderer(glCanvas, showFatal);
if (!renderer) throw new Error('Renderer init failed');

const clipRecorder = createClipRecorder(glCanvas, menuCanvas);

function showScreen(name) {
  G.screen = name;
  menuCanvas.style.display = (name === 'menu') ? 'block' : 'none';
  document.getElementById('menu-ui').style.display = (name === 'menu') ? 'flex' : 'none';
  hudEl.style.display = (name === 'play') ? 'flex' : 'none';
  beatRail.style.display = (name === 'play') ? 'block' : 'none';
  activeRelicsEl.style.display = (name === 'play') ? 'flex' : 'none';
  document.getElementById('scr-shop').classList.toggle('open', name === 'shop');
  document.getElementById('scr-end').classList.toggle('open', name === 'end');
  document.getElementById('menu-bits').textContent = META.bits;
  if (name === 'menu') {
    document.getElementById('menu-quote').textContent = MATRIX_QUOTES[Math.floor(Math.random() * MATRIX_QUOTES.length)];
  }
  updateHUD();
}

function openShop() {
  AudioEngine.stop();
  MatrixTransition.trigger(() => {
    showScreen('shop');
    rollShop();
  });
}

function endGame(won) {
  AudioEngine.stop();
  const earnedBits = Math.max(25, Math.floor(G.score / 85));
  META.bits += earnedBits;
  saveMeta();
  MatrixTransition.trigger(() => {
    showScreen('end');
    document.getElementById('end-title').textContent = won ? 'CONSTRUCT BREACHED' : 'SIGNAL TERMINATED';
    document.getElementById('end-sub').textContent = `+${earnedBits} BITS EARNED`;
    document.getElementById('end-stats').innerHTML =
      `FINAL SCORE: <b>${G.score}</b><br/>` +
      `MAX COMBO: <b>x${G.maxCombo}</b> • PERFECT CRUNCHES: <b>${G.perfects}</b><br/>` +
      `TRACK: <b>${AudioEngine.getGenreName()}</b> (${AudioEngine.getSeedStr()})`;
    document.getElementById('end-initials-wrap').style.display = 'block';
  });
}

function startWave(w) {
  G.wave = w;
  G.targets = [];
  G.inhalingTarget = null;
  G.hitStop = 0;
  AudioEngine.stopInhaleTone();
  G.mineShield = META.equippedArtifacts.phalanges ? 1 : 0;
  G.bossActive = (w === 3);
  G.bossPhase2 = false;
  G.bossMaxHp = 14 + (G.loop - 1) * 6;
  G.bossHp = G.bossMaxHp;
  resetSpawner();

  const waveBpm = AudioEngine.getBaseBpm() + (G.loop - 1) * 8 + (w === 3 ? 6 : 0);
  AudioEngine.setBpm(waveBpm);
  AudioEngine.start();
  showScreen('play');

  if (w === 3) {
    AudioEngine.playBossRoar();
    spawnPopText('BOSS: MORPHEUS.EXE!!', 0, 0.30, '#ff2244', true);
  } else {
    spawnPopText(`WAVE ${w} // ${AudioEngine.getGenreName()}`, 0, 0.30, '#d4ff00', true);
  }
}

function startNewRun() {
  const seedStr = G.useDailySeed ? getDailySeedString() : ('RND-' + Math.floor(1000 + Math.random() * 9000));
  G.runRng = mulberry32(cyrb128(seedStr)[0]);
  AudioEngine.generateFromSeed(G.runRng, seedStr);

  G.score = 0; G.combo = 1; G.maxCombo = 1; G.perfects = 0;
  G.hp = 3; G.maxHp = 3; G.shards = 0;
  G.wave = 1; G.loop = 1; G.runUpgrades = {};
  startWave(1);
}

const menu2D = createMenu2D(menuCanvas, startNewRun);
const combat = createCombat({ onOpenShop: openShop, onEndGame: endGame });

AudioEngine.setOnBeat((beatNum, meta) => handleBeat(beatNum, meta, openShop));

// Global button audio + matrix flash
document.addEventListener('mouseover', (e) => {
  if (e.target.closest('button:not(:disabled)')) AudioEngine.playUiHover();
});
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button:not(:disabled)');
  if (!btn) return;
  AudioEngine.playUiClick();
  btn.classList.remove('btn-matrix-hit');
  void btn.offsetWidth;
  btn.classList.add('btn-matrix-hit');
});

// UI controls
document.getElementById('btn-play').addEventListener('click', () => menu2D.startLogoEatSequence());
document.getElementById('btn-seed-toggle').addEventListener('click', (e) => {
  G.useDailySeed = !G.useDailySeed;
  e.target.textContent = G.useDailySeed ? `SEED: ${getDailySeedString()}` : 'SEED: RANDOM';
});
document.getElementById('btn-armory').addEventListener('click', () => {
  MatrixTransition.trigger(() => { renderArmory(); document.getElementById('scr-armory').classList.add('open'); });
});
document.getElementById('btn-armory-close').addEventListener('click', () => {
  MatrixTransition.trigger(() => document.getElementById('scr-armory').classList.remove('open'));
});
document.getElementById('btn-scores').addEventListener('click', () => {
  MatrixTransition.trigger(() => { renderLeaderboard(); document.getElementById('scr-scores').classList.add('open'); });
});
document.getElementById('btn-scores-close').addEventListener('click', () => {
  MatrixTransition.trigger(() => document.getElementById('scr-scores').classList.remove('open'));
});

function openHtp() { document.getElementById('scr-htp').classList.add('open'); }
document.getElementById('btn-htp').addEventListener('click', openHtp);
document.getElementById('btn-hud-htp').addEventListener('click', openHtp);
document.getElementById('btn-htp-close').addEventListener('click', () => document.getElementById('scr-htp').classList.remove('open'));

document.getElementById('btn-shop-reroll').addEventListener('click', () => {
  if (G.shards < 15) return;
  G.shards -= 15;
  rollShop();
});
document.getElementById('btn-shop-next').addEventListener('click', () => {
  MatrixTransition.trigger(() => startWave(G.wave + 1));
});
document.getElementById('btn-save-score').addEventListener('click', () => {
  const inp = document.getElementById('end-initials');
  const name = (inp.value.trim().toUpperCase() || 'RPR').slice(0, 3);
  META.leaderboard.push({ name, score: G.score });
  META.leaderboard.sort((a, b) => b.score - a.score);
  META.leaderboard = META.leaderboard.slice(0, 8);
  saveMeta();
  document.getElementById('end-initials-wrap').style.display = 'none';
});
document.getElementById('btn-retry').addEventListener('click', () => MatrixTransition.trigger(startNewRun));
document.getElementById('btn-end-menu').addEventListener('click', () => MatrixTransition.trigger(() => showScreen('menu')));

function toggleMode() {
  G.mode = G.mode ? 0 : 1;
  G.glitch = 0.45;
  document.getElementById('btn-mode').textContent = G.mode ? 'MATRIX' : 'LSD';
}
document.getElementById('btn-mode').addEventListener('click', toggleMode);
document.getElementById('btn-res').addEventListener('click', () => renderer.cycleResolution());
document.getElementById('btn-mute').addEventListener('click', (e) => {
  const m = AudioEngine.toggleMute();
  e.target.textContent = m ? 'SFX:OFF' : 'SFX:ON';
});
document.getElementById('btn-rec').addEventListener('click', () => clipRecorder.toggle());

// Pointer & Keyboard input
window.addEventListener('pointermove', (e) => {
  G.mx = (e.clientX / window.innerWidth) * 2 - 1;
  G.my = -((e.clientY / window.innerHeight) * 2 - 1);
});
window.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.overlay') || G.screen !== 'play') return;
  G.mx = (e.clientX / window.innerWidth) * 2 - 1;
  G.my = -((e.clientY / window.innerHeight) * 2 - 1);
  combat.triggerBite();
});
window.addEventListener('pointerup', () => {
  if (G.inhalingTarget) combat.releaseBite();
});

window.addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (G.screen === 'play' && !e.repeat) combat.triggerBite();
  } else if (e.key === 't' || e.key === 'T') {
    toggleMode();
  } else if (e.key === 'v' || e.key === 'V') {
    clipRecorder.toggle();
  } else if (e.key === 'Escape') {
    document.querySelectorAll('.overlay.open').forEach(el => {
      if (el.id !== 'scr-shop' && el.id !== 'scr-end') el.classList.remove('open');
    });
  } else if (G.screen === 'shop') {
    if (e.key === '1') buyShopOffer(0);
    else if (e.key === '2') buyShopOffer(1);
    else if (e.key === '3') buyShopOffer(2);
    else if (e.key === 'r' || e.key === 'R') { if (G.shards >= 15) { G.shards -= 15; rollShop(); } }
    else if (e.key === 'Enter') MatrixTransition.trigger(() => startWave(G.wave + 1));
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && G.inhalingTarget) combat.releaseBite();
});

// Main 60 FPS loop
let lastT = performance.now();
let elapsed = 0;

showScreen('menu');

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  elapsed += dt;

  AudioEngine.update();
  MatrixTransition.update(dt);

  if (G.screen === 'menu') {
    menu2D.render(dt);
  }

  const simDt = updatePhysics(dt, elapsed, renderer.projectCursorToStrikePlane);
  updateStemLeds(dt);

  const beatInfo = AudioEngine.getBeatInfo();
  if (G.screen === 'play') {
    const lockedTarget = combat.updateTargets(simDt);
    updateReticle(lockedTarget, renderer.projectWorldToScreen);
    updateBeatRail(beatInfo.phase);
  } else {
    updateReticle(null, renderer.projectWorldToScreen);
  }

  renderer.render(elapsed);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);