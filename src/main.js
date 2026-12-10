import { MATRIX_QUOTES } from './core/constants.js';
import { cyrb128, mulberry32, getDailySeedString } from './core/rng.js';
import { META, saveMeta } from './core/storage.js';
import { computeSongRating, G } from './core/state.js';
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
import { getNextNode, getNodeById, isNodeUnlocked } from './gameplay/storyMap.js';
import { renderStoryMap } from './ui/storyMapUi.js';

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
  if (name !== 'play') {
    document.getElementById('scr-pause').classList.remove('open');
    document.getElementById('countdown-overlay').style.display = 'none';
    G.countdown = 0;
    G.countdownMode = null;
  }
  menuCanvas.style.display = (name === 'menu') ? 'block' : 'none';
  document.getElementById('menu-ui').style.display = (name === 'menu') ? 'flex' : 'none';
  hudEl.style.display = (name === 'play') ? 'flex' : 'none';
  beatRail.style.display = (name === 'play') ? 'block' : 'none';
  activeRelicsEl.style.display = (name === 'play') ? 'flex' : 'none';
  document.getElementById('scr-shop').classList.toggle('open', name === 'shop');
  document.getElementById('scr-end').classList.toggle('open', name === 'end');
  document.getElementById('scr-map').classList.toggle('open', name === 'map');
  document.getElementById('menu-bits').textContent = META.bits;
  if (name === 'menu') {
    document.getElementById('menu-quote').textContent = MATRIX_QUOTES[Math.floor(Math.random() * MATRIX_QUOTES.length)];
  }
  updateHUD();
}

function openShop() {
  AudioEngine.stop();
  const { stars, acc } = computeSongRating(G.songHits, G.songPerfects, G.songMisses);
  G.lastWaveStars = stars;
  G.lastWaveAcc = acc;

  if (G.teachingStage) {
    const hitsPass = G.teachingStage === 'hazards'
      ? G.teachingTestHits >= 9
      : G.teachingTestHits >= 23;
    const hazardPass = G.teachingStage !== 'hazards' || G.teachingHazardsHandled >= 8;
    if (G.hp >= 1 && hitsPass && hazardPass) {
      const clearedNode = getNodeById(G.activeNodeId);
      if (clearedNode) {
        META.nodeStars[clearedNode.id] = Math.max(META.nodeStars[clearedNode.id] || 0, stars);
        META.clearedNodes[clearedNode.id] = true;
        saveMeta();
      }
      const nextNode = getNextNode(G.activeNodeId);
      MatrixTransition.trigger(() => {
        showScreen('map');
        renderStoryMap(enterStoryNode);
        document.getElementById('map-node-info').textContent = nextNode
          ? `${G.activeNodeId} PASSED // NEXT: ${nextNode.title}`
          : `${G.activeNodeId} PASSED`;
      });
    } else {
      MatrixTransition.trigger(() => {
        showScreen('end');
        document.getElementById('end-title').textContent = 'TEST FAILED';
        document.getElementById('end-sub').textContent = 'TEST CHECKPOINT';
        document.getElementById('end-stars').textContent = '☆☆☆';
        document.getElementById('end-stats').innerHTML =
          `TEST HITS: <b>${G.teachingTestHits}</b><br/>TEST HAZARDS: <b>${G.teachingHazardsHandled}</b><br/>INTEGRITY: <b>${G.hp}</b>`;
        document.getElementById('btn-retry').textContent = '[ RETRY TEST ]';
        document.getElementById('btn-end-menu').textContent = '[ PRACTICE AGAIN ]';
      });
    }
    return;
  }

  if (G.gameMode === 'story') {
    const clearedNode = getNodeById(G.activeNodeId);
    if (clearedNode) {
      META.nodeStars[clearedNode.id] = Math.max(META.nodeStars[clearedNode.id] || 0, stars);
      META.clearedNodes[clearedNode.id] = true;
      saveMeta();
    }
    G.shards += stars === 3 ? 20 : (stars === 2 ? 12 : 6);
    if (G.activeNodeId === 'S1_N6') {
      endGame(true);
      return;
    }
    const nextNode = getNextNode(G.activeNodeId);
    MatrixTransition.trigger(() => {
      showScreen('map');
      renderStoryMap(enterStoryNode);
      document.getElementById('map-node-info').textContent = nextNode
        ? `${G.activeNodeId} CLEARED // ${stars} STAR${stars === 1 ? '' : 'S'} • ACCURACY ${acc}% // NEXT: ${nextNode.title}`
        : `${G.activeNodeId} CLEARED // ${stars} STARS • ACCURACY ${acc}%`;
    });
    return;
  }

  G.shards += stars === 3 ? 15 : (stars === 2 ? 8 : 0);
  G.shopPurchasesLeft = 1;
  document.getElementById('wave-rating-bar').style.display = '';
  document.getElementById('btn-shop-next').textContent = '[ENTER] NEXT WAVE >>';
  MatrixTransition.trigger(() => {
    showScreen('shop');
    document.getElementById('wave-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('wave-acc-txt').textContent =
      `ACCURACY: ${acc}% • PERFECTS: ${G.songPerfects} • MISSES: ${G.songMisses}`;
    rollShop();
  });
}

function endGame(won) {
  AudioEngine.stop();
  const { stars, acc } = computeSongRating(G.songHits, G.songPerfects, G.songMisses);
  const earnedBits = Math.max(25, Math.floor(G.score / 85));
  META.bits += earnedBits;
  saveMeta();
  MatrixTransition.trigger(() => {
    showScreen('end');
    document.getElementById('end-title').textContent = won ? 'CONSTRUCT BREACHED' : 'SIGNAL TERMINATED';
    document.getElementById('end-sub').textContent = `+${earnedBits} BITS EARNED`;
    const endStars = document.getElementById('end-stars');
    endStars.textContent = won
      ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
      : '☆☆☆ // SIGNAL FAILED';
    endStars.style.color = won ? '#ffd700' : '#ff2244';
    document.getElementById('end-stats').innerHTML =
      `FINAL SCORE: <b>${G.score}</b><br/>` +
      `MAX COMBO: <b>x${G.maxCombo}</b> • PERFECT CRUNCHES: <b>${G.perfects}</b><br/>` +
      `ACCURACY: <b>${acc}%</b> • MISSES: <b>${G.songMisses}</b><br/>` +
      `TRACK: <b>${AudioEngine.getGenreName()}</b> (${AudioEngine.getSeedStr()})`;
    document.getElementById('end-initials-wrap').style.display = 'block';
  });
}

function startWave(w, bpmOffset) {
  G.wave = w;
  G.songHits = 0;
  G.songPerfects = 0;
  G.songMisses = 0;
  G.missStreak = 0;
  G.targets = [];
  G.inhalingTarget = null;
  G.biteLockout = 0;
  G.holdKeyCode = null;
  G.teachingTestHits = 0;
  G.teachingTestMisses = 0;
  G.teachingHazardsHandled = 0;
  G.hitStop = 0;
  AudioEngine.stopInhaleTone();
  G.mineShield = G.teachingStage ? 0 : (META.equippedArtifacts.phalanges ? 1 : 0);
  G.bossActive = (w === 3);
  G.bossPhase2 = false;
  G.bossMaxHp = 14 + (G.loop - 1) * 6;
  G.bossHp = G.bossMaxHp;
  resetSpawner();

  const defaultBpmOffset = w === 3 ? 6 : 0;
  const teachingBpms = { hands: 96, head: 100, hazards: 104 };
  const waveBpm = G.teachingStage
    ? teachingBpms[G.teachingStage]
    : (AudioEngine.getBaseBpm() + (G.loop - 1) * 8
      + (bpmOffset === undefined ? defaultBpmOffset : bpmOffset));
  AudioEngine.stop();
  AudioEngine.setBpm(waveBpm);
  AudioEngine.setBossMode(w === 3, false);
  G.paused = false;
  G.headRow = 1;
  G.slapTimerL = 0;
  G.slapCooldownL = 0;
  G.slapTimerR = 0;
  G.slapCooldownR = 0;
  showScreen('play');
  beginCountdown('start');

  if (w === 3) {
    spawnPopText('BOSS: MORPHEUS.EXE!!', 0, 0.30, '#ff2244', true);
  } else {
    spawnPopText(`WAVE ${w} // ${AudioEngine.getGenreName()}`, 0, 0.30, '#d4ff00', true);
  }
}

function startMarathonRun() {
  G.gameMode = 'marathon';
  G.activeNodeId = null;
  const seedStr = G.useDailySeed ? getDailySeedString() : ('RND-' + Math.floor(1000 + Math.random() * 9000));
  G.runRng = mulberry32(cyrb128(seedStr)[0]);
  AudioEngine.generateFromSeed(G.runRng, seedStr);

  G.score = 0; G.combo = 1; G.maxCombo = 1; G.perfects = 0;
  G.hp = 3; G.maxHp = 3; G.shards = 0;
  G.wave = 1; G.loop = 1; G.runUpgrades = {};
  G.shopPurchasesLeft = 1;
  startWave(1);
}

function startStorySession() {
  G.gameMode = 'story';
  G.activeNodeId = null;
  G.score = 0; G.combo = 1; G.maxCombo = 1; G.perfects = 0;
  G.hp = 3; G.maxHp = 3; G.shards = 0;
  G.wave = 1; G.loop = 1; G.runUpgrades = {};
  G.shopPurchasesLeft = 1;
  G.targets = [];
  G.inhalingTarget = null;
  G.bossActive = false;
  G.bossPhase2 = false;
  AudioEngine.stop();
  showScreen('map');
  renderStoryMap(enterStoryNode);
}

function enterStoryNode(node) {
  if (!node || !isNodeUnlocked(node.id, META)) return;
  G.activeNodeId = node.id;
  G.runRng = mulberry32(cyrb128(node.seed)[0]);
  G.teachingStage = node.type === 'teaching' ? node.stage : null;
  G.teachingNoFail = false;
  G.teachingSegment = null;
  G.teachingChartBeat = 0;
  G.teachingHazardsHandled = 0;
  G.teachingHazardsTotal = 0;
  if (G.teachingStage) {
    G.hp = 3;
    G.maxHp = 3;
    G.runUpgrades = {};
  }

  if (node.type === 'shop') {
    AudioEngine.stop();
    G.shopPurchasesLeft = META.clearedNodes[node.id] ? 0 : 1;
    document.getElementById('wave-rating-bar').style.display = 'none';
    document.getElementById('btn-shop-next').textContent = '[ENTER] RETURN TO MAP >>';
    showScreen('shop');
    rollShop();
    return;
  }

  G.shopPurchasesLeft = 1;
  document.getElementById('wave-rating-bar').style.display = '';
  AudioEngine.generateFromSeed(G.runRng, node.seed);
  startWave(node.waveType, node.bpmOffset);
}

function restartCurrentWave() {
  const node = G.gameMode === 'story' ? getNodeById(G.activeNodeId) : null;
  startWave(G.wave, node ? node.bpmOffset : undefined);
}

const menu2D = createMenu2D(menuCanvas, () => {
  if (G.gameMode === 'story') startStorySession();
  else startMarathonRun();
});
const combat = createCombat({ onOpenShop: openShop, onEndGame: endGame });

AudioEngine.setOnBeat((beatNum, meta) => handleBeat(beatNum, meta, openShop));

let lastCountdownInt = 4;

function beginCountdown(mode) {
  G.paused = false;
  G.countdown = 3.0;
  G.countdownMode = mode;
  lastCountdownInt = 4;
  document.getElementById('scr-pause').classList.remove('open');
  const overlay = document.getElementById('countdown-overlay');
  document.getElementById('countdown-text').textContent = '3';
  document.getElementById('countdown-sub').textContent = 'GET READY';
  overlay.style.display = 'flex';
}

function pauseGame() {
  if (G.screen !== 'play' || G.paused || G.countdown > 0) return;
  if (G.inhalingTarget) combat.releaseBite();
  G.holdKeyCode = null;
  G.paused = true;
  AudioEngine.pause();
  document.getElementById('scr-pause').classList.add('open');
}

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
document.getElementById('btn-play').addEventListener('click', () => {
  G.gameMode = 'story';
  menu2D.startLogoEatSequence();
});
document.getElementById('btn-marathon').addEventListener('click', () => {
  G.gameMode = 'marathon';
  menu2D.startLogoEatSequence();
});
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
  if (G.gameMode === 'story') {
    if (G.activeNodeId) {
      META.clearedNodes[G.activeNodeId] = true;
      saveMeta();
    }
    MatrixTransition.trigger(() => {
      showScreen('map');
      renderStoryMap(enterStoryNode);
    });
    return;
  }
  G.shopPurchasesLeft = 1;
  MatrixTransition.trigger(() => startWave(G.wave + 1));
});
document.getElementById('btn-map-reset').addEventListener('click', () => {
  META.clearedNodes = {};
  META.nodeStars = {};
  saveMeta();
  renderStoryMap(enterStoryNode);
});
document.getElementById('btn-map-menu').addEventListener('click', () => {
  MatrixTransition.trigger(() => showScreen('menu'));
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
document.getElementById('btn-retry').addEventListener('click', () => {
  MatrixTransition.trigger(() => {
    if (G.teachingStage) restartCurrentWave();
    else if (G.gameMode === 'story') startStorySession();
    else startMarathonRun();
  });
});
document.getElementById('btn-end-menu').addEventListener('click', () => MatrixTransition.trigger(() => {
  if (G.teachingStage) restartCurrentWave();
  else showScreen('menu');
}));
document.getElementById('btn-pause-resume').addEventListener('click', () => beginCountdown('resume'));
document.getElementById('btn-pause-restart').addEventListener('click', () => MatrixTransition.trigger(restartCurrentWave));
document.getElementById('btn-pause-menu').addEventListener('click', () => {
  AudioEngine.stop();
  G.paused = false;
  MatrixTransition.trigger(() => showScreen('menu'));
});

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
window.addEventListener('contextmenu', (e) => {
  if (G.screen === 'play') e.preventDefault();
});
window.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.overlay') || G.screen !== 'play') return;
  if (e.button === 2) combat.triggerHandHit('right');
  else if (e.button === 0) combat.triggerHandHit('left');
});

window.addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;
  if (e.code === 'KeyW' || e.code === 'KeyS' || e.code === 'KeyX') {
    e.preventDefault();
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) {
      const row = e.code === 'KeyW' ? 2 : (e.code === 'KeyS' ? 1 : 0);
      combat.triggerBite(row, e.code);
    }
  } else if (e.code === 'KeyA') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) combat.triggerHandHit('left');
  } else if (e.code === 'KeyD') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) combat.triggerHandHit('right');
  } else if (e.code === 'Space') {
    e.preventDefault();
  } else if (e.code === 'Escape') {
    e.preventDefault();
    const openModal = Array.from(document.querySelectorAll('.overlay.open')).find(el =>
      el.id !== 'scr-pause' && el.id !== 'scr-shop' && el.id !== 'scr-end'
    );
    if (openModal) {
      openModal.classList.remove('open');
    } else if (G.screen === 'play') {
      if (G.paused) beginCountdown('resume');
      else pauseGame();
    }
  } else if (G.paused && e.code === 'KeyR' && !e.repeat) {
    e.preventDefault();
    MatrixTransition.trigger(restartCurrentWave);
  } else if (G.paused && e.code === 'KeyM' && !e.repeat) {
    e.preventDefault();
    AudioEngine.stop();
    G.paused = false;
    MatrixTransition.trigger(() => showScreen('menu'));
  } else if (e.key === 't' || e.key === 'T') {
    toggleMode();
  } else if (e.key === 'v' || e.key === 'V') {
    clipRecorder.toggle();
  } else if (G.screen === 'shop') {
    if (e.key === '1') buyShopOffer(0);
    else if (e.key === '2') buyShopOffer(1);
    else if (e.key === '3') buyShopOffer(2);
    else if (e.key === 'r' || e.key === 'R') { if (G.shards >= 15) { G.shards -= 15; rollShop(); } }
    else if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('btn-shop-next').click();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (G.holdKeyCode === e.code && G.inhalingTarget) combat.releaseBite();
});

function releaseActiveHold() {
  if (G.inhalingTarget) combat.releaseBite();
  G.holdKeyCode = null;
}

window.addEventListener('blur', releaseActiveHold);
window.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseActiveHold();
});

// Main 60 FPS loop
let lastT = performance.now();
let elapsed = 0;

showScreen('menu');

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (G.paused) {
    MatrixTransition.update(dt);
    renderer.render(elapsed);
    requestAnimationFrame(frame);
    return;
  }
  elapsed += dt;

  MatrixTransition.update(dt);

  if (G.screen === 'menu') {
    menu2D.render(dt);
  }

  if (G.countdown > 0) {
    updatePhysics(dt, elapsed);
    updateStemLeds(dt);
    G.countdown = Math.max(0, G.countdown - dt);
    const countdownInt = Math.ceil(G.countdown);
    if (countdownInt > 0 && countdownInt < lastCountdownInt) {
      lastCountdownInt = countdownInt;
      document.getElementById('countdown-text').textContent = countdownInt;
      AudioEngine.playCountdownTick(false);
    }
    if (G.countdown <= 0) {
      document.getElementById('countdown-overlay').style.display = 'none';
      AudioEngine.playCountdownTick(true);
      if (G.countdownMode === 'start') {
        AudioEngine.start();
        if (G.bossActive) AudioEngine.playBossRoar();
      }
      else if (G.countdownMode === 'resume') AudioEngine.resume();
      G.countdownMode = null;
    }
    updateReticle(null, renderer.projectWorldToScreen);
    renderer.render(elapsed);
    requestAnimationFrame(frame);
    return;
  }

  AudioEngine.update();
  const simDt = updatePhysics(dt, elapsed);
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