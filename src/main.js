import { BROADCAST_QUOTES, CHAPTER_IDOLS, CHAPTERS, DLC_IDOLS, JUKEBOX_TRACKS } from './core/constants.js';
import { cyrb128, mulberry32, getDailySeedString } from './core/rng.js';
import { getActiveCharacter, getActiveCompanion, getChapterIdol, getIdolLoveRank, getIdolPose, getIdolSyncLevel, getTopLoveIdol, META, resetStorySave, saveMeta, unlockEverythingForDev } from './core/storage.js';
import { computeSongRating, G, getHeadCount, getMaxMisses } from './core/state.js';
import { EDITION, LeaderboardProvider, DlcRegistry, MultiplayerClient } from './core/platform.js';
import { initInputSystem, pollGamepad, setForcedInputMode } from './core/input.js';
import { AudioEngine } from './audio/audioEngine.js';
import { createRenderer } from './render/glRenderer.js';
import { MatrixTransition } from './ui/transition.js';
import { createClipRecorder } from './ui/recorder.js';
import { updateHUD, updateStemLeds, updateReticle, updateBeatRail, spawnPopText } from './ui/hud.js';
import { createMenu2D } from './ui/menu2d.js';
import { createDialogueUI } from './ui/dialogue.js';
import { rollShop, buyShopOffer } from './ui/shop.js';
import { openIdolPoster, renderArmory, renderArmoryFrame } from './ui/armory.js';
import { drawItemIcon } from './ui/icons.js';
import { updatePhysics } from './gameplay/physics.js';
import { resetSpawner, handleBeat, setTrainingBeatHook } from './gameplay/spawner.js';
import { createCombat } from './gameplay/combat.js';
import { getNextNode, getNodeById, isNodeUnlocked } from './gameplay/storyMap.js';
import { handleMapKey, renderStoryMap, renderStoryMapFrame, shiftMapChapter } from './ui/storyMapUi.js';
import { startTutorialCoach, stopTutorialCoach, notifyCoachLane, notifyCoachArm, syncTutorialCoach } from './ui/tutorialCoach.js';
import { showStageClear, triggerStageClearContinue } from './ui/stageClear.js';
import { openIdolTutorial, nextIdolTutorialCard, skipIdolTutorial, isIdolTutorialActive, resetTrainingCheckpoints, checkTrainingCheckpoint } from './ui/idolTutorial.js';
import { createDuel2D } from './gameplay/duel2d.js';

function showFatal(msg) {
  const el = document.getElementById('fallback-msg');
  el.style.display = 'block';
  el.textContent = 'JAWBREAKER // SDF-99 FATAL ERROR:\n\n' + msg;
}

const glCanvas = document.getElementById('gl-canvas');
const duelCanvas = document.getElementById('duel-canvas');
const mapCanvas = document.getElementById('story-map-canvas');
const menuCanvas = document.getElementById('menu-canvas');
const hudEl = document.getElementById('hud');
const beatRail = document.getElementById('beat-rail');
const keyStrip = document.getElementById('key-strip');
const activeRelicsEl = document.getElementById('active-relics');

const renderer = createRenderer(glCanvas, showFatal);
if (!renderer) throw new Error('Renderer init failed');

const clipRecorder = createClipRecorder(glCanvas, menuCanvas, duelCanvas, mapCanvas);
const dialogueUI = createDialogueUI();
let audioUnlocked = false;
let multiPollTimer = null;
let waitingRoomCode = null;
let activeScoreBoard = 'global';
let jbIndex = 0;
let jbPlaying = false;

function flashKeyCap(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('lit');
  setTimeout(() => el.classList.remove('lit'), 110);
}

function getCallsign() {
  const clean = String(META.playerCallsign || 'KLX').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 3);
  return clean || 'KLX';
}

function syncEditionBadges() {
  const edLbl = document.getElementById('menu-edition-lbl');
  if (edLbl) edLbl.textContent = EDITION.isDemo(META) ? 'ITCH.IO DEMO' : 'FULL ED.';
  const demoBtn = document.getElementById('btn-demo-toggle');
  if (demoBtn) demoBtn.textContent = EDITION.isDemo(META) ? 'DEMO ON' : 'FULL ED.';
}

function syncMenuCharBadge() {
  const ch = getActiveCharacter();
  const badge = document.getElementById('menu-char-badge');
  if (badge) {
    badge.textContent = `DECK: ${ch.name}`;
    badge.style.borderColor = ch.color;
    badge.style.color = ch.color;
  }
}

if (new URLSearchParams(window.location.search).get('dev') === '1') {
  unlockEverythingForDev();
}

function syncDevUI() {
  const devBtn = document.getElementById('btn-corner-dev');
  if (devBtn) devBtn.style.display = META.devMode ? 'inline-block' : 'none';
  const titleEd = document.getElementById('title-edition-lbl');
  if (titleEd) {
    titleEd.textContent = META.devMode
      ? 'DEV MODE // ALL UNLOCKED'
      : (EDITION.isDemo(META) ? 'ITCH.IO DEMO // 1999' : 'FULL ED. // 1999');
  }
}

const COHOST_HOVER_LINES = {
  'btn-play': 'LET\'S FREE THE TOWERS~!',
  'btn-marathon': 'ENDLESS GROOVE TIME!',
  'btn-multi': 'SHOW \'EM WHO RUNS FM!',
  'btn-armory': 'PICK A CUTE LOADOUT~',
  'btn-scores': 'TOP OF THE CHARTS!',
  'btn-dlc': 'BONUS TAPES INSIDE~',
  'btn-settings': 'TUNE YOUR DECK!'
};

let ensPatCounts = {};
let ensPatTimers = {};
let ensTipClaimed = {};
let cohostIdleTimer = 0;
let cohostFxCooldown = 0;
let cohostBubbleTimer = null;

function getIdolById(id) {
  return CHAPTER_IDOLS.find(i => i.id === id) || CHAPTER_IDOLS[0];
}

function getIdolGreeting(idol) {
  if (!idol?.greetings) return idol?.feverCall || 'ON-AIR WITH YOU~!';
  const hr = new Date().getHours();
  if (hr >= 5 && hr < 12) return idol.greetings.morning;
  if (hr >= 12 && hr < 17) return idol.greetings.afternoon;
  if (hr >= 17 && hr < 22) return idol.greetings.evening;
  return idol.greetings.night;
}

function spawnIdolFx(glyphs = ['♥', '♪', '★'], burstCount = 1, originX = 68, originY = 38, idol = null) {
  const layer = document.getElementById('menu-idol-fx');
  if (!layer) return;
  for (let i = 0; i < burstCount; i++) {
    const el = document.createElement('span');
    el.className = 'idol-fx-pop';
    el.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    el.style.left = `${Math.max(10, Math.min(92, originX + (Math.random() - 0.5) * 14))}%`;
    el.style.top = `${Math.max(8, Math.min(72, originY + (Math.random() - 0.5) * 16))}%`;
    el.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 70)}px`);
    el.style.color = i % 2 === 0 ? (idol?.accent || '#ff7a00') : (idol?.accent2 || '#00e5ff');
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
}

function setCohostBubble(text, idol = null) {
  const b = document.getElementById('cohost-bubble');
  if (!b || !text) return;
  const label = idol ? `${idol.name}: "${text}"` : `"${text}"`;
  b.textContent = label;
  if (idol?.accent) b.style.borderColor = idol.accent;
  b.classList.add('show');
  clearTimeout(cohostBubbleTimer);
  cohostBubbleTimer = setTimeout(() => {
    b.classList.remove('show');
  }, 3600);
}

function syncMenuCohost(showGreeting = false) {
  const stage = document.getElementById('menu-idol-stage');
  const hud = document.getElementById('menu-cohost-hud');
  if (stage) stage.classList.add('visible');
  if (hud) hud.classList.add('visible');
  if (showGreeting) {
    const greeter = CHAPTER_IDOLS[Math.floor(Math.random() * CHAPTER_IDOLS.length)];
    setCohostBubble(getIdolGreeting(greeter), greeter);
  }
}

// Click ANY of the 5 idols on the Main Menu ensemble for headpat bounce, blush, hearts & secret Bits tip!
document.querySelectorAll('#menu-idol-ensemble .ens-idol').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const id = btn.dataset.idolId;
    const idol = getIdolById(id);
    cohostIdleTimer = 0;
    ensPatCounts[id] = (ensPatCounts[id] || 0) + 1;
    clearTimeout(ensPatTimers[id]);
    ensPatTimers[id] = setTimeout(() => { ensPatCounts[id] = 0; }, 3200);

    btn.classList.remove('pat-bounce');
    void btn.offsetWidth;
    btn.classList.add('pat-bounce');

    const lines = idol.headpatLines || [idol.feverCall || 'KYAA!'];
    const line = lines[(ensPatCounts[id] - 1) % lines.length];
    const rect = btn.getBoundingClientRect();
    const ox = ((rect.left + rect.width * 0.5) / Math.max(1, window.innerWidth)) * 100;
    const oy = ((rect.top + rect.height * 0.22) / Math.max(1, window.innerHeight)) * 100;

    setCohostBubble(line, idol);
    spawnIdolFx(['♥', '★', '♪'], ensPatCounts[id] >= 3 ? 6 : 3, ox, oy, idol);
    AudioEngine.playPerfectCrunch(Math.min(6, ensPatCounts[id] + 1));

    if (ensPatCounts[id] >= 3) {
      btn.classList.add('pat-blush');
      if (id === 'mira99') {
        const miraImg = document.getElementById('ens-img-mira99');
        if (miraImg) {
          miraImg.src = '/src/assets/images/idol_ch1_blush.png';
          setTimeout(() => { miraImg.src = '/src/assets/images/idol_ch1_menu.png'; }, 3400);
        }
      }
      setTimeout(() => btn.classList.remove('pat-blush'), 3400);

      if (!ensTipClaimed[id]) {
        ensTipClaimed[id] = true;
        META.bits = (META.bits || 0) + 15;
        saveMeta();
        const bitsEl = document.getElementById('menu-bits');
        if (bitsEl) bitsEl.textContent = META.bits;
        setCohostBubble(`${line} (+15 BITS TIP!)`, idol);
        spawnIdolFx(['+15B', '♥', '★'], 5, ox, oy, idol);
      }
    }
  });
});

document.getElementById('btn-poster-close')?.addEventListener('click', () => {
  document.getElementById('scr-poster')?.classList.remove('open');
});

function enterMenuFromTitle() {
  if (G.screen !== 'title') return;
  audioUnlocked = true;
  AudioEngine.playPerfectCrunch(2);
  MatrixTransition.trigger(() => {
    showScreen('menu');
    if (!jbPlaying) AudioEngine.startTheme('menu');
  });
}
document.getElementById('btn-title-start')?.addEventListener('click', enterMenuFromTitle);

function unlockThemeOnGesture() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  if (G.screen === 'menu' && !jbPlaying) AudioEngine.startTheme('menu');
  else if (G.screen === 'map' || G.screen === 'dialogue') AudioEngine.startTheme('map');
}
window.addEventListener('pointerdown', unlockThemeOnGesture, { once: true });
window.addEventListener('keydown', unlockThemeOnGesture, { once: true });

function stopMultiPoll() {
  if (multiPollTimer) {
    clearInterval(multiPollTimer);
    multiPollTimer = null;
  }
}

function persistStoryState() {
  if (G.gameMode !== 'story') return;
  if (!META.storySave) META.storySave = {};
  META.storySave.hp = G.hp;
  META.storySave.maxHp = G.maxHp;
  META.storySave.shards = G.shards;
  META.storySave.score = G.score;
  META.storySave.upgrades = { ...G.runUpgrades };
  META.storySave.duelBonuses = { ...G.duelBonuses };
  saveMeta();
}

function hydrateStoryState() {
  const sv = META.storySave || {};
  G.score = sv.score || 0;
  G.hp = (sv.hp !== undefined && sv.hp > 0) ? sv.hp : (sv.maxHp || 3);
  G.maxHp = sv.maxHp || 3;
  G.shards = sv.shards || 0;
  G.runUpgrades = { ...(sv.upgrades || {}) };
  G.duelBonuses = { ...(sv.duelBonuses || {}) };
  G.maxMissesBeforeCrack = getMaxMisses();
}

function syncEnvBodyClass() {
  document.body.classList.toggle('env-construct', G.envMode === 'construct' && G.screen === 'play');
}

function showScreen(name) {
  G.screen = name;
  if (name !== 'play') {
    document.getElementById('scr-pause').classList.remove('open');
    document.getElementById('countdown-overlay').style.display = 'none';
    stopTutorialCoach();
    G.countdown = 0;
    G.countdownMode = null;
  }
  if (name !== 'menu' && jbPlaying) {
    jbPlaying = false;
    AudioEngine.stopPreview();
    syncJukeboxUI();
  }
  syncEnvBodyClass();
  syncEditionBadges();
  syncDevUI();
  const titleEl = document.getElementById('scr-title');
  if (titleEl) {
    titleEl.classList.toggle('open', name === 'title');
  }
  menuCanvas.style.display = (name === 'menu') ? 'block' : 'none';
  duelCanvas.style.display = (name === 'duel2d') ? 'block' : 'none';
  document.getElementById('menu-ui').style.display = (name === 'menu') ? 'flex' : 'none';
  hudEl.style.display = (name === 'play') ? 'flex' : 'none';
  beatRail.style.display = (name === 'play') ? 'block' : 'none';
  if (keyStrip) keyStrip.style.display = (name === 'play') ? 'flex' : 'none';
  activeRelicsEl.style.display = (name === 'play') ? 'flex' : 'none';
  document.getElementById('scr-shop').classList.toggle('open', name === 'shop');
  document.getElementById('scr-clear').classList.toggle('open', name === 'clear');
  document.getElementById('scr-end').classList.toggle('open', name === 'end');
  document.getElementById('scr-map').classList.toggle('open', name === 'map');
  document.getElementById('scr-dialogue').classList.toggle('open', name === 'dialogue');
  document.getElementById('menu-bits').textContent = META.bits;
  document.body.classList.toggle('on-menu', name === 'menu');
  if (name === 'menu') {
    syncMenuCharBadge();
    syncMenuCohost(true);
    cohostIdleTimer = 0;
    const qEl = document.getElementById('menu-quote');
    if (qEl) qEl.textContent = BROADCAST_QUOTES[Math.floor(Math.random() * BROADCAST_QUOTES.length)];
    if (audioUnlocked && !jbPlaying) AudioEngine.startTheme('menu');
  } else if (name === 'map' && audioUnlocked) {
    AudioEngine.startTheme('map');
  }
  updateHUD();
}

function openShop() {
  AudioEngine.stop();
  stopTutorialCoach();
  const { stars, acc } = computeSongRating(G.songHits, G.songPerfects, G.songMisses);
  G.lastWaveStars = stars;
  G.lastWaveAcc = acc;

  if (G.gameMode === 'story') {
    const clearedNode = getNodeById(G.activeNodeId);
    if (clearedNode) {
      META.nodeStars[clearedNode.id] = Math.max(META.nodeStars[clearedNode.id] || 0, stars);
      META.clearedNodes[clearedNode.id] = true;
      META.storySave.nodeStars = { ...(META.storySave.nodeStars || {}), [clearedNode.id]: META.nodeStars[clearedNode.id] };
      META.storySave.clearedNodes = { ...(META.storySave.clearedNodes || {}), [clearedNode.id]: true };
    }
    G.shards += stars === 3 ? 20 : (stars === 2 ? 12 : 6);
    persistStoryState();

    const isFinalBoss = G.activeNodeId === 'CH5_L10';
    const nextNode = getNextNode(G.activeNodeId);
    MatrixTransition.trigger(() => {
      showScreen('clear');
      showStageClear({
        chapterId: G.activeChapter || clearedNode?.chapter || 1,
        nodeId: clearedNode?.id || G.activeNodeId,
        nodeTitle: clearedNode?.title || 'SIGNAL CLEARED',
        stars,
        acc,
        perfects: G.songPerfects,
        misses: G.songMisses,
        combo: G.maxCombo,
        isBoss: clearedNode?.type === 'boss' || G.wave === 3,
        onContinue: () => {
          persistStoryState();
          if (isFinalBoss) {
            endGame(true);
            return;
          }
          MatrixTransition.trigger(() => {
            showScreen('map');
            renderStoryMap(enterStoryNode);
            document.getElementById('map-node-info').textContent = nextNode
              ? `${G.activeNodeId} CLEARED // ${stars}★ • ACC ${acc}% // NEXT: ${nextNode.title}`
              : `${G.activeNodeId} CLEARED // ${stars}★ • ACC ${acc}%`;
          });
        }
      });
    });
    return;
  }

  G.shards += stars === 3 ? 15 : (stars === 2 ? 8 : 0);
  G.shopPurchasesLeft = 1;
  document.getElementById('wave-rating-bar').style.display = '';
  document.getElementById('btn-shop-next').textContent = '[ENTER] NEXT WAVE >>';
  const dojoChapter = ((G.wave - 1) % 5) + 1;
  MatrixTransition.trigger(() => {
    showScreen('clear');
    showStageClear({
      chapterId: dojoChapter,
      nodeId: `DOJO W${G.wave}-${G.loop}`,
      nodeTitle: AudioEngine.getGenreName(),
      stars,
      acc,
      perfects: G.songPerfects,
      misses: G.songMisses,
      combo: G.maxCombo,
      isBoss: G.wave === 3,
      onContinue: () => {
        MatrixTransition.trigger(() => {
          showScreen('shop');
          document.getElementById('wave-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
          document.getElementById('wave-acc-txt').textContent =
            `ACCURACY: ${acc}% • PERFECTS: ${G.songPerfects} • MISSES: ${G.songMisses}`;
          rollShop(true);
        });
      }
    });
  });
}

function endGame(won) {
  AudioEngine.stop();
  stopTutorialCoach();
  duel2D.stop();
  const { stars, acc } = computeSongRating(G.songHits, G.songPerfects, G.songMisses);
  const earnedBits = Math.max(25, Math.floor(G.score / 85));
  META.bits += earnedBits;
  if (G.gameMode === 'story' && !won && META.storySave) {
    META.storySave.hp = G.maxHp;
  }
  saveMeta();
  MatrixTransition.trigger(() => {
    showScreen('end');
    document.getElementById('end-title').textContent = won ? 'VAULT LIBERATED // ON-AIR' : 'DEAD AIR // SIGNAL LOST';
    document.getElementById('end-sub').textContent = `+${earnedBits} BITS EARNED`;
    const endStars = document.getElementById('end-stars');
    endStars.textContent = won
      ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
      : '☆☆☆ // SIGNAL FAILED';
    endStars.style.color = won ? '#ffd700' : '#ff2244';
    document.getElementById('end-stats').innerHTML =
      `MODE: <b>${G.gameMode === 'marathon' ? 'DEAD-AIR DOJO (ENDLESS)' : 'STORY // 5 CHAPTERS'}</b><br/>` +
      `FINAL SCORE: <b>${G.score}</b> • HEADS: <b>${getHeadCount()}/3</b><br/>` +
      `MAX COMBO: <b>x${G.maxCombo}</b> • PERFECTS: <b>${G.perfects}</b><br/>` +
      `ACCURACY: <b>${acc}%</b> • MISSES: <b>${G.songMisses}</b><br/>` +
      `TRACK: <b>${AudioEngine.getGenreName()}</b> (${AudioEngine.getSeedStr()})`;
    const partnerWrap = document.getElementById('end-partner-wrap');
    if (partnerWrap) {
      const top = getTopLoveIdol();
      if (top && top.idol && top.love > 0) {
        const rank = getIdolLoveRank(top.love);
        const line = won
          ? (top.idol.perfectLine || top.idol.feverCall || 'FOREVER ON-AIR TOGETHER~♥')
          : (top.idol.headpatLines?.[0] || 'I\'M WAITING FOR OUR ENCORE~♥');
        partnerWrap.style.display = 'flex';
        partnerWrap.style.borderColor = top.idol.accent || '#ff4da6';
        partnerWrap.innerHTML =
          `<img class="end-partner-photo" src="${getIdolPose(top.idol, won ? 'hype' : 'pinup')}" alt="${top.idol.name}" />` +
          `<div class="end-partner-info">` +
            `<div class="end-partner-kicker" style="color:${top.idol.accent}">♥ ${won ? 'ENCORE PARTNER // HIGHEST LOVE' : 'WAITING FOR YOU // TOP BOND'}</div>` +
            `<div class="end-partner-name" style="color:${top.idol.accent}">${top.idol.name}</div>` +
            `<div class="shop-love-top"><span style="color:${rank.color}">${rank.label}</span><span>${top.love}/100</span></div>` +
            `<div class="shop-love-track"><div class="shop-love-fill" style="width:${top.love}%;background:${top.idol.accent}"></div></div>` +
            `<div class="end-partner-line">"${line}"</div>` +
          `</div>`;
      } else {
        partnerWrap.style.display = 'none';
      }
    }
    const inp = document.getElementById('end-initials');
    if (inp) inp.value = getCallsign();
    document.getElementById('end-initials-wrap').style.display = 'block';
  });
}

function startWave(w, bpmOffset) {
  G.wave = w;
  G.songHits = 0;
  G.songPerfects = 0;
  G.songMisses = 0;
  G.songLoveCaught = 0;
  G.missStreak = 0;
  G.streak = 0;
  G.feverActive = false;
  G.feverTimer = 0;
  G.maxMissesBeforeCrack = getMaxMisses();
  G.targets = [];
  G.inhalingTarget = null;
  G.hitStop = 0;
  AudioEngine.stopInhaleTone();
  const compShield = getActiveCompanion().id === 'boomcat' ? 1 : 0;
  G.mineShield = (META.equippedArtifacts.phalanges ? 1 : 0) + (getActiveCharacter().id === 'beatbot' ? 1 : 0) + compShield;
  G.bossActive = (w === 3);
  G.bossPhase2 = false;
  G.bossMaxHp = 14 + (G.loop - 1) * 6;
  G.bossHp = G.bossMaxHp;
  resetSpawner();
  resetTrainingCheckpoints();

  const chDef = CHAPTERS.find(c => c.id === G.activeChapter) || CHAPTERS[0];
  const defaultBpmOffset = w === 3 ? 6 : 0;
  const waveBpm = w === 3
    ? (174 + (G.loop - 1) * 4)
    : (AudioEngine.getBaseBpm() + (G.loop - 1) * 6 + (bpmOffset === undefined ? defaultBpmOffset : bpmOffset));
  AudioEngine.stop();
  AudioEngine.setBpm(waveBpm);
  AudioEngine.setBossMode(w === 3, false);
  G.paused = false;
  G.headRow = getHeadCount() === 2 ? 0 : 1;
  G.primeHead = 1;
  G.slapTimerL = 0;
  G.slapCooldownL = 0;
  G.slapTimerR = 0;
  G.slapCooldownR = 0;
  showScreen('play');

  if (G.gameMode === 'story' && G.isTutorialLevel) {
    const tutLvl = G.activeNodeId === 'CH1_L1' ? 1 : 2;
    startTutorialCoach(tutLvl);
  } else {
    stopTutorialCoach();
  }
  beginCountdown('start');

  if (w === 3) {
    spawnPopText(`BOSS: ${chDef.bossName || 'WARDEN VEX'}!!`, 0, 0.30, '#ff2244', true);
  } else if (G.envMode === 'construct') {
    spawnPopText(`DOJO LOOP ${G.loop}-${w} // ${AudioEngine.getGenreName()}`, 0, 0.30, '#111111', true);
  } else if (G.isTutorialLevel) {
    spawnPopText(`TRAINING GROUNDS // ${G.activeNodeId}`, 0, 0.30, '#ff7a00', true);
  } else {
    spawnPopText(`${chDef.code} // ${AudioEngine.getGenreName()}`, 0, 0.30, chDef.accent2 || '#d4ff00', true);
  }
}

function startMarathonRun() {
  G.gameMode = 'marathon';
  G.envMode = 'construct';
  G.activeNodeId = null;
  G.activeChapter = 1;
  G.activeArchId = 'dreamcast';
  G.isTutorialLevel = false;
  const seedStr = G.useDailySeed ? getDailySeedString() : ('DJ-' + Math.floor(1000 + Math.random() * 9000));
  G.runRng = mulberry32(cyrb128(seedStr)[0]);
  AudioEngine.generateFromSeed(G.runRng, seedStr);

  G.score = 0; G.combo = 1; G.maxCombo = 1; G.perfects = 0;
  G.hp = 3; G.maxHp = 3; G.shards = 0;
  G.wave = 1; G.loop = 1; G.runUpgrades = {}; G.duelBonuses = {};
  G.shopPurchasesLeft = 1;
  startWave(1);
}

function startStorySession() {
  G.gameMode = 'story';
  G.envMode = 'tunnel';
  G.activeNodeId = null;
  G.isTutorialLevel = false;
  G.combo = 1; G.maxCombo = 1; G.perfects = 0;
  G.wave = 1; G.loop = 1;
  G.shopPurchasesLeft = 1;
  G.targets = [];
  G.inhalingTarget = null;
  G.bossActive = false;
  G.bossPhase2 = false;
  hydrateStoryState();
  showScreen('map');
  renderStoryMap(enterStoryNode);
  if (audioUnlocked) AudioEngine.startTheme('map');
}

function openDialogue(scriptId, afterCb) {
  audioUnlocked = true;
  AudioEngine.startTheme('map');
  showScreen('dialogue');
  dialogueUI.play(scriptId, afterCb);
}

function enterStoryNode(node) {
  if (!node || !isNodeUnlocked(node.id, META)) return;
  G.gameMode = 'story';
  G.envMode = 'tunnel';
  G.activeNodeId = node.id;
  G.activeChapter = node.chapter || 1;
  G.activeArchId = node.archId || 'msr_tokyo';
  G.isTutorialLevel = !!node.isTutorial;
  G.runRng = mulberry32(cyrb128(node.seed)[0]);

  if (node.type === 'shop') {
    const alreadyVisited = !!(META.storySave?.clearedNodes && META.storySave.clearedNodes[node.id]);
    G.shopPurchasesLeft = alreadyVisited ? 0 : 1;
    document.getElementById('wave-rating-bar').style.display = 'none';
    document.getElementById('btn-shop-next').textContent = '[ENTER] RETURN TO MAP >>';
    MatrixTransition.trigger(() => {
      showScreen('shop');
      rollShop(false);
    });
    return;
  }

  if (node.type === 'duel') {
    G.activeDuelId = node.rivalId;
    const launchDuel = () => {
      MatrixTransition.trigger(() => {
        showScreen('duel2d');
        duel2D.start(node.rivalId);
      });
    };
    if (node.introDialogue) {
      MatrixTransition.trigger(() => openDialogue(node.introDialogue, launchDuel));
    } else {
      launchDuel();
    }
    return;
  }

  G.shopPurchasesLeft = 1;
  document.getElementById('wave-rating-bar').style.display = '';
  AudioEngine.generateFromSeed(G.runRng, node.seed, node.archId || null);
  if (node.introDialogue) {
    MatrixTransition.trigger(() => openDialogue(node.introDialogue, () => {
      MatrixTransition.trigger(() => startWave(node.waveType, node.bpmOffset));
    }));
  } else {
    MatrixTransition.trigger(() => startWave(node.waveType, node.bpmOffset));
  }
}

function restartCurrentWave() {
  const node = G.gameMode === 'story' ? getNodeById(G.activeNodeId) : null;
  startWave(G.wave, node ? node.bpmOffset : undefined);
}

const duel2D = createDuel2D(duelCanvas, {
  onFinish(result) {
    const isStandalone = G.gameMode !== 'story';
    if (isStandalone) {
      if (result.won) {
        META.bits += 45;
        saveMeta();
        LeaderboardProvider.submitScore('duel', {
          name: getCallsign(),
          score: 1,
          char: getActiveCharacter().name,
          mode: duel2D.isOnline() ? 'PVP' : 'CPU'
        });
      }
      MatrixTransition.trigger(() => showScreen('menu'));
      return;
    }

    const node = getNodeById(G.activeNodeId);
    if (result.won) {
      const { stars, acc } = computeSongRating(result.hits, result.perfects, result.misses);
      const earnedShards = 25 + stars * 8;
      G.shards += earnedShards;
      G.score += 1200 + result.voltage * 15;
      if (result.bonus && !G.duelBonuses[result.bonus.id]) {
        G.duelBonuses[result.bonus.id] = true;
        if (result.bonus.id === 'tank_patch') {
          G.maxHp = Math.min(6, G.maxHp + 1);
          G.hp = Math.min(G.maxHp, G.hp + 1);
        }
      }
      if (node) {
        META.clearedNodes[node.id] = true;
        META.nodeStars[node.id] = Math.max(META.nodeStars[node.id] || 0, stars);
        META.storySave.clearedNodes = { ...(META.storySave.clearedNodes || {}), [node.id]: true };
        META.storySave.nodeStars = { ...(META.storySave.nodeStars || {}), [node.id]: META.nodeStars[node.id] };
      }
      persistStoryState();

      const returnToMap = () => {
        MatrixTransition.trigger(() => {
          showScreen('map');
          renderStoryMap(enterStoryNode);
          document.getElementById('map-node-info').innerHTML =
            `<b style="color:#d4ff00">DEFEATED ${result.rival.name}!</b> (${stars}★ • ${acc}%) • +${earnedShards} SHARDS • UNLOCKED <b>${result.bonus ? result.bonus.name : 'BONUS'}</b>!`;
        });
      };

      if (node && node.winDialogue) {
        MatrixTransition.trigger(() => openDialogue(node.winDialogue, returnToMap));
      } else {
        returnToMap();
      }
    } else {
      MatrixTransition.trigger(() => {
        showScreen('map');
        renderStoryMap(enterStoryNode);
        document.getElementById('map-node-info').innerHTML =
          `<b style="color:#ff2244">LOST TO ${result.rival.name}.</b> SELECT THE [VS] NODE TO REMATCH!`;
      });
    }
  }
});

const menu2D = createMenu2D(menuCanvas, () => {
  if (G.gameMode === 'story') startStorySession();
  else startMarathonRun();
});
const combat = createCombat({ onOpenShop: openShop, onEndGame: endGame });

setTrainingBeatHook((beatNum) => {
  if (G.gameMode !== 'story' || !G.isTutorialLevel) return false;
  const tutLvl = G.activeNodeId === 'CH1_L1' ? 1 : 2;
  return checkTrainingCheckpoint(
    tutLvl,
    beatNum,
    () => {
      G.paused = true;
      AudioEngine.pause();
    },
    () => {
      G.paused = false;
      AudioEngine.resume();
    }
  );
});

AudioEngine.setOnBeat((beatNum, meta) => {
  if (G.screen === 'duel2d') duel2D.onBeat(beatNum);
  else if (G.screen === 'play') handleBeat(beatNum, meta, openShop);
});

let lastCountdownInt = 4;

function updateCountdownVisual(stepInt) {
  const idol = getChapterIdol(G.activeChapter);
  const lines = idol.countdownLines || ['THREE~!', 'TWO~!', 'ONE~!', 'GO!!'];
  const line = stepInt === 3 ? lines[0] : (stepInt === 2 ? lines[1] : (stepInt === 1 ? lines[2] : lines[3]));
  const numEl = document.getElementById('countdown-text');
  const bubEl = document.getElementById('countdown-voice-bubble');
  const imgEl = document.getElementById('countdown-idol-img');
  const subEl = document.getElementById('countdown-sub');
  if (numEl) {
    numEl.textContent = stepInt > 0 ? String(stepInt) : 'GO!!';
    numEl.style.color = stepInt > 0 ? (idol.accent2 || '#d4ff00') : (idol.accent || '#ff7a00');
  }
  if (bubEl) {
    bubEl.textContent = `${idol.name}: "${line}"`;
    bubEl.style.borderColor = idol.accent || '#ff7a00';
  }
  if (imgEl) {
    imgEl.src = getIdolPose(idol, stepInt === 0 ? 'blush' : 'menu') || '/src/assets/images/idol_ch1_menu.png';
  }
  if (subEl) {
    subEl.textContent = G.envMode === 'construct' ? 'DOJO CALIBRATED' : `${idol.name} // ON-AIR`;
  }
  AudioEngine.playIdolCountdownVoice(stepInt, idol.voicePitch || 1.0);
}

function beginCountdown(mode) {
  G.paused = false;
  G.countdown = 3.0;
  G.countdownMode = mode;
  lastCountdownInt = 3;
  document.getElementById('scr-pause').classList.remove('open');
  const overlay = document.getElementById('countdown-overlay');
  overlay.style.display = 'flex';
  updateCountdownVisual(3);
}

function pauseGame() {
  if (G.screen !== 'play' || G.paused || G.countdown > 0) return;
  G.paused = true;
  AudioEngine.pause();
  document.getElementById('scr-pause').classList.add('open');
}

function shiftHead(dir) {
  const count = getHeadCount();
  if (count >= 3) {
    G.primeHead = Math.max(0, Math.min(2, G.primeHead + dir));
  } else if (count === 2) {
    G.headRow = Math.max(0, Math.min(1, G.headRow + dir));
  } else {
    G.headRow = Math.max(0, Math.min(2, G.headRow + dir));
  }
}

// =========================================================================
// MAIN MENU LIVE SOUND TEST / CD JUKEBOX
// =========================================================================
function syncJukeboxUI() {
  const tr = JUKEBOX_TRACKS[jbIndex] || JUKEBOX_TRACKS[0];
  const titleEl = document.getElementById('jb-title');
  const bpmEl = document.getElementById('jb-bpm');
  const tagEl = document.getElementById('jb-tag');
  const playBtn = document.getElementById('btn-jb-play');
  if (titleEl) { titleEl.textContent = tr.title; titleEl.style.color = tr.color; }
  if (bpmEl) bpmEl.textContent = `${tr.bpm} BPM`;
  if (tagEl) tagEl.textContent = tr.tag;
  if (playBtn) playBtn.textContent = jbPlaying ? '■' : '►';
}

function notifyIdolJukebox(tr) {
  if (!tr) return;
  cohostIdleTimer = 0;
  const tag = String(tr.tag || '');
  const chMatch = tag.match(/CH\.0?(\d)/i);
  const idol = (chMatch && CHAPTER_IDOLS.find(i => String(i.chapterId) === chMatch[1]))
    || CHAPTER_IDOLS[Math.floor(Math.random() * CHAPTER_IDOLS.length)];
  const matchesOwn = Boolean(chMatch && String(idol.chapterId) === chMatch[1]);
  setCohostBubble(matchesOwn ? (idol.jukeboxOwnLine || idol.feverCall) : (idol.jukeboxOtherLine || idol.lines?.[0]), idol);
  spawnIdolFx(matchesOwn ? ['♪', '♥', '★'] : ['♪'], matchesOwn ? 4 : 2, 65, 34, idol);
}

function playSelectedJukeboxTrack() {
  const tr = JUKEBOX_TRACKS[jbIndex] || JUKEBOX_TRACKS[0];
  audioUnlocked = true;
  jbPlaying = true;
  AudioEngine.previewTrack(tr.archId, tr.bpm, tr.id);
  syncJukeboxUI();
  notifyIdolJukebox(tr);
}

function stopJukeboxPreview() {
  jbPlaying = false;
  AudioEngine.stopPreview();
  syncJukeboxUI();
}

document.getElementById('btn-jb-prev').addEventListener('click', () => {
  jbIndex = (jbIndex - 1 + JUKEBOX_TRACKS.length) % JUKEBOX_TRACKS.length;
  if (jbPlaying) playSelectedJukeboxTrack();
  else { syncJukeboxUI(); notifyIdolJukebox(JUKEBOX_TRACKS[jbIndex]); }
});
document.getElementById('btn-jb-next').addEventListener('click', () => {
  jbIndex = (jbIndex + 1) % JUKEBOX_TRACKS.length;
  if (jbPlaying) playSelectedJukeboxTrack();
  else { syncJukeboxUI(); notifyIdolJukebox(JUKEBOX_TRACKS[jbIndex]); }
});
document.getElementById('btn-jb-play').addEventListener('click', () => {
  if (jbPlaying) stopJukeboxPreview();
  else playSelectedJukeboxTrack();
});
syncJukeboxUI();

// =========================================================================
// GLOBAL LEADERBOARDS (Steamworks + REST API + Local)
// =========================================================================
async function loadScoreBoard(board) {
  activeScoreBoard = board;
  const tbody = document.getElementById('scores-tbody');
  const note = document.getElementById('scores-provider-note');
  document.querySelectorAll('#score-tabs .armory-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.board === board);
  });
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">LOADING...</td></tr>';

  let rows = [];
  let sourceLabel = 'LOCAL CACHE';
  if (board === 'local') {
    rows = (META.leaderboard || []).map(r => ({
      name: r.name,
      score: r.score,
      info: r.char || 'LOCAL'
    }));
  } else {
    const data = await LeaderboardProvider.fetchBoard(board);
    if (data && Array.isArray(data.entries) && data.entries.length > 0) {
      sourceLabel = data.source === 'global_api' ? 'GLOBAL API // STEAM READY' : 'STEAM / LOCAL';
      rows = data.entries.map(r => ({
        name: r.name,
        score: r.score,
        info: `${r.char || 'KLAX'} • ${r.mode || board.toUpperCase()}`
      }));
    } else {
      sourceLabel = 'OFFLINE FALLBACK (LOCAL)';
      rows = (META.leaderboard || []).map(r => ({
        name: r.name,
        score: r.score,
        info: 'LOCAL'
      }));
    }
  }

  tbody.innerHTML = rows.slice(0, 12).map((r, i) =>
    `<tr><td>${i + 1}</td><td>${r.name}</td><td class="hud-gold">${r.score}</td><td class="hud-dim">${r.info}</td></tr>`
  ).join('') || '<tr><td colspan="4" style="text-align:center;">NO SCORES YET.</td></tr>';
  if (note) note.textContent = `SOURCE: ${sourceLabel}`;
}

document.querySelectorAll('#score-tabs .armory-tab').forEach(btn => {
  btn.addEventListener('click', () => loadScoreBoard(btn.dataset.board || 'global'));
});

// =========================================================================
// ONLINE MULTIPLAYER 2D TONE BATTLE LOBBY
// =========================================================================
function setMultiStatus(text, col = '#d4ff00') {
  const el = document.getElementById('multi-status');
  if (el) { el.textContent = text; el.style.color = col; }
}

function launchOnlineDuel(code, slot, opponentName, seed) {
  stopMultiPoll();
  waitingRoomCode = null;
  document.getElementById('scr-multi').classList.remove('open');
  G.gameMode = 'duel_online';
  G.activeNodeId = null;
  MatrixTransition.trigger(() => {
    showScreen('duel2d');
    duel2D.startOnline(code, slot, opponentName, seed);
  });
}

async function refreshMultiRooms() {
  const wrap = document.getElementById('multi-rooms-list');
  if (!wrap) return;
  const rooms = await MultiplayerClient.listRooms();
  if (!rooms.length) {
    wrap.innerHTML = '<div class="hud-dim" style="padding:8px;">NO OPEN ROOMS RIGHT NOW — CREATE ONE OR PLAY VS CPU.</div>';
    return;
  }
  wrap.innerHTML = '';
  rooms.forEach(r => {
    const row = document.createElement('div');
    row.className = 'multi-room-row';
    row.innerHTML = `<span><b>[${r.code}]</b> ${r.hostName} (${r.hostChar}) • ${r.bpm} BPM</span>`;
    const btn = document.createElement('button');
    btn.className = 'primary';
    btn.textContent = 'JOIN';
    btn.addEventListener('click', () => joinRoomByCode(r.code));
    row.appendChild(btn);
    wrap.appendChild(row);
  });
}

async function joinRoomByCode(code) {
  const clean = String(code || '').trim().toUpperCase().slice(0, 4);
  if (!clean) { setMultiStatus('ENTER A 4-LETTER ROOM CODE.', '#ff2244'); return; }
  setMultiStatus(`JOINING ROOM ${clean}...`, '#00e5ff');
  try {
    const data = await MultiplayerClient.joinRoom(clean, {
      name: getCallsign(),
      char: getActiveCharacter().name
    });
    if (!data?.ok || !data.room) {
      setMultiStatus(data?.error || 'COULD NOT JOIN ROOM.', '#ff2244');
      return;
    }
    const opp = data.room.p1?.name || 'HOST';
    launchOnlineDuel(data.room.code, 'p2', opp, data.room.seed);
  } catch {
    setMultiStatus('SERVER OFFLINE — TRY VS CPU QUICK.', '#ff2244');
  }
}

document.getElementById('btn-multi').addEventListener('click', () => {
  document.getElementById('scr-multi').classList.add('open');
  refreshMultiRooms();
});
document.getElementById('btn-multi-close').addEventListener('click', () => {
  stopMultiPoll();
  if (waitingRoomCode) {
    MultiplayerClient.leaveRoom(waitingRoomCode);
    waitingRoomCode = null;
  }
  document.getElementById('scr-multi').classList.remove('open');
});
document.getElementById('btn-multi-refresh').addEventListener('click', refreshMultiRooms);
document.getElementById('btn-multi-join').addEventListener('click', () => {
  joinRoomByCode(document.getElementById('multi-code-input').value);
});
document.getElementById('btn-multi-cpu').addEventListener('click', () => {
  stopMultiPoll();
  document.getElementById('scr-multi').classList.remove('open');
  G.gameMode = 'duel_quick';
  G.activeNodeId = null;
  MatrixTransition.trigger(() => {
    showScreen('duel2d');
    duel2D.start('tank');
  });
});
document.getElementById('btn-multi-create').addEventListener('click', async () => {
  stopMultiPoll();
  setMultiStatus('CREATING ROOM...', '#00e5ff');
  try {
    const data = await MultiplayerClient.createRoom({
      name: getCallsign(),
      char: getActiveCharacter().name,
      bpm: 144,
      trackTitle: 'SHIBUYA PVP DUEL'
    });
    if (!data?.ok || !data.room) {
      setMultiStatus('COULD NOT CREATE ROOM.', '#ff2244');
      return;
    }
    waitingRoomCode = data.room.code;
    setMultiStatus(`ROOM [${waitingRoomCode}] OPEN — WAITING FOR OPPONENT...`, '#d4ff00');
    refreshMultiRooms();
    multiPollTimer = setInterval(async () => {
      if (!waitingRoomCode) { stopMultiPoll(); return; }
      try {
        const sync = await MultiplayerClient.syncRoom(waitingRoomCode, { slot: 'p1' });
        const room = sync?.room;
        if (room && room.status === 'playing' && room.p2) {
          launchOnlineDuel(room.code, 'p1', room.p2.name || 'RIVAL', room.seed);
        }
      } catch {}
    }, 1000);
  } catch {
    setMultiStatus('SERVER OFFLINE — TRY VS CPU QUICK.', '#ff2244');
  }
});

// =========================================================================
// STEAM DLC EXPANSION PACKS BROWSER
// =========================================================================
async function renderDlcModal() {
  const grid = document.getElementById('dlc-grid');
  if (!grid) return;
  grid.innerHTML = '<div class="hud-dim">LOADING DLC MANIFEST...</div>';
  const packs = await DlcRegistry.refresh();
  grid.innerHTML = '';
  packs.forEach(pack => {
    const owned = DlcRegistry.isOwned(pack.id, META);
    const card = document.createElement('div');
    card.className = 'card';
    card.style.borderColor = pack.accent || '#00f0ff';
    const dlcIdol = DLC_IDOLS.find(x => x.dlcId === pack.id);
    const idolLine = dlcIdol
      ? `<div style="font-size:10px;color:${dlcIdol.accent};font-weight:900;margin-bottom:6px;">BUNDLED HOST: ${dlcIdol.name} — ${dlcIdol.role}</div>`
      : '';
    card.innerHTML =
      `<div style="font-size:12px;font-weight:bold;color:${pack.accent}">${pack.title}</div>` +
      `<div style="font-size:10px;color:#d4ff00;margin:4px 0;">${pack.subtitle} • ${pack.bpmRange}</div>` +
      idolLine +
      `<div style="font-size:10px;color:#cde4ff;margin-bottom:8px;">${pack.vibe}<br/>APP ID: ${pack.steamAppId} • ${pack.priceLabel}</div>`;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

    const preBtn = document.createElement('button');
    preBtn.textContent = 'PREVIEW TRACK';
    preBtn.addEventListener('click', () => {
      const trArch = pack.tracks?.[0]?.arch || 'msr_tokyo';
      const trBpm = pack.tracks?.[0]?.bpm || 138;
      audioUnlocked = true;
      jbPlaying = true;
      AudioEngine.previewTrack(trArch, trBpm, pack.id);
      syncJukeboxUI();
    });

    const toggleBtn = document.createElement('button');
    toggleBtn.className = owned ? '' : 'primary';
    toggleBtn.textContent = owned ? 'INSTALLED [SIM]' : 'ACTIVATE [SIM]';
    toggleBtn.addEventListener('click', () => {
      if (!META.ownedDlc) META.ownedDlc = {};
      META.ownedDlc[pack.id] = !owned;
      saveMeta();
      renderDlcModal();
    });

    row.appendChild(preBtn);
    row.appendChild(toggleBtn);
    card.appendChild(row);
    grid.appendChild(card);
  });
}

document.getElementById('btn-dlc').addEventListener('click', () => {
  document.getElementById('scr-dlc').classList.add('open');
  renderDlcModal();
});
document.getElementById('btn-dlc-close').addEventListener('click', () => {
  document.getElementById('scr-dlc').classList.remove('open');
});

// =========================================================================
// CENTRALIZED SETTINGS MODAL
// =========================================================================
const INPUT_MODES = ['auto', 'keyboard', 'gamepad'];
const INPUT_LABELS = { auto: 'AUTO', keyboard: 'KEYBOARD', gamepad: 'XBOX PAD' };

function syncSettingsModal() {
  const modeBtn = document.getElementById('btn-mode');
  if (modeBtn) modeBtn.textContent = G.mode ? 'PHOSPHOR' : 'LSD';
  const inputBtn = document.getElementById('btn-input-mode');
  if (inputBtn) inputBtn.textContent = INPUT_LABELS[META.inputMode || 'auto'] || 'AUTO';
  const offsetVal = document.getElementById('set-offset-val');
  if (offsetVal) offsetVal.textContent = `${AudioEngine.getAudioOffsetMs()} MS`;
  const callInp = document.getElementById('set-callsign');
  if (callInp) callInp.value = getCallsign();
  syncEditionBadges();
}

function openSettings() {
  syncSettingsModal();
  document.getElementById('scr-settings').classList.add('open');
}
document.getElementById('btn-settings').addEventListener('click', openSettings);
document.getElementById('btn-corner-settings').addEventListener('click', openSettings);
document.getElementById('btn-settings-close').addEventListener('click', () => {
  document.getElementById('scr-settings').classList.remove('open');
});

document.getElementById('btn-input-mode').addEventListener('click', () => {
  const cur = META.inputMode || 'auto';
  const next = INPUT_MODES[(INPUT_MODES.indexOf(cur) + 1) % INPUT_MODES.length];
  META.inputMode = next;
  saveMeta();
  setForcedInputMode(next);
  syncSettingsModal();
});

document.getElementById('btn-offset-minus').addEventListener('click', () => {
  META.audioOffsetMs = AudioEngine.setAudioOffsetMs((META.audioOffsetMs || 0) - 5);
  saveMeta();
  syncSettingsModal();
});
document.getElementById('btn-offset-plus').addEventListener('click', () => {
  META.audioOffsetMs = AudioEngine.setAudioOffsetMs((META.audioOffsetMs || 0) + 5);
  saveMeta();
  syncSettingsModal();
});

document.getElementById('set-callsign').addEventListener('input', (e) => {
  META.playerCallsign = String(e.target.value || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 3);
  e.target.value = META.playerCallsign;
  saveMeta();
});

document.getElementById('btn-demo-toggle').addEventListener('click', () => {
  META.demoPreview = !META.demoPreview;
  saveMeta();
  syncSettingsModal();
  if (G.screen === 'map') renderStoryMap(enterStoryNode);
});

// =========================================================================
// DEV MODE UNLOCK & INSPECTOR PANEL
// =========================================================================
function openDevInspector() {
  syncDevUI();
  document.getElementById('scr-dev')?.classList.add('open');
}
function closeDevInspector() {
  document.getElementById('scr-dev')?.classList.remove('open');
}
function applyDevUnlock() {
  unlockEverythingForDev();
  hydrateStoryState();
  syncDevUI();
  syncMenuCharBadge();
  syncMenuCohost();
  syncSettingsModal();
  document.getElementById('menu-bits').textContent = META.bits;
  if (G.screen === 'map') renderStoryMap(enterStoryNode);
  AudioEngine.playPerfectCrunch(3);
}
document.getElementById('btn-dev-unlock')?.addEventListener('click', () => {
  applyDevUnlock();
  document.getElementById('scr-settings')?.classList.remove('open');
  openDevInspector();
});
document.getElementById('btn-corner-dev')?.addEventListener('click', openDevInspector);
document.getElementById('btn-dev-close')?.addEventListener('click', closeDevInspector);
document.getElementById('dev-unlock-all')?.addEventListener('click', applyDevUnlock);
document.getElementById('dev-open-title')?.addEventListener('click', () => {
  closeDevInspector();
  showScreen('title');
});
document.getElementById('dev-tut-1')?.addEventListener('click', () => {
  closeDevInspector();
  openIdolTutorial(1);
});
document.getElementById('dev-tut-2')?.addEventListener('click', () => {
  closeDevInspector();
  openIdolTutorial(2);
});
[1, 2, 3, 4, 5].forEach((ch) => {
  document.getElementById(`dev-clear-${ch}`)?.addEventListener('click', () => {
    closeDevInspector();
    showScreen('clear');
    showStageClear({
      chapterId: ch,
      nodeId: `CH${ch}_DEV`,
      nodeTitle: 'DEV PREVIEW SIGN-OFF',
      stars: 3,
      acc: 98,
      perfects: 42,
      misses: 1,
      combo: 28,
      isBoss: ch === 5,
      onContinue: () => showScreen('menu')
    });
  });
});
document.getElementById('dev-duel-tank')?.addEventListener('click', () => {
  closeDevInspector();
  G.gameMode = 'marathon';
  MatrixTransition.trigger(() => {
    showScreen('duel2d');
    duel2D.start('tank');
  });
});
document.getElementById('dev-duel-cypher')?.addEventListener('click', () => {
  closeDevInspector();
  G.gameMode = 'marathon';
  MatrixTransition.trigger(() => {
    showScreen('duel2d');
    duel2D.start('cypher');
  });
});
document.getElementById('dev-boss-ch5')?.addEventListener('click', () => {
  closeDevInspector();
  const bossNode = getNodeById('CH5_L10');
  if (bossNode) enterStoryNode(bossNode);
});
document.getElementById('dev-exit-reset')?.addEventListener('click', () => {
  resetStorySave();
  META.devMode = false;
  saveMeta();
  hydrateStoryState();
  closeDevInspector();
  syncDevUI();
  syncMenuCohost();
  showScreen('menu');
});

// Apply persisted preferences on boot
setForcedInputMode(META.inputMode || 'auto');
AudioEngine.setAudioOffsetMs(META.audioOffsetMs || 0);
syncEditionBadges();
syncDevUI();

// =========================================================================
// UNIFIED XBOX GAMEPAD + KEYBOARD INPUT ROUTING
// =========================================================================
initInputSystem({
  onAction(action, pressed) {
    if (pressed) unlockThemeOnGesture();

    if (isIdolTutorialActive()) {
      if (!pressed) return;
      if (action === 'lane1' || action === 'pause') nextIdolTutorialCard();
      else if (action === 'back' || action === 'lane2') skipIdolTutorial();
      return;
    }

    if (G.screen === 'title') {
      if (pressed && (action === 'lane1' || action === 'pause')) enterMenuFromTitle();
      return;
    }

    if (G.screen === 'play') {
      if (action === 'pause' && pressed) {
        if (G.paused) beginCountdown('resume');
        else pauseGame();
        return;
      }
      if (G.paused || G.countdown > 0) return;

      if (action === 'lane0') {
        if (pressed) { flashKeyCap('kc-s'); notifyCoachLane(0); combat.triggerBite(0); }
        else if (G.inhalingTarget?.row === 0) combat.releaseBite();
      } else if (action === 'lane1') {
        if (pressed) { flashKeyCap('kc-d'); notifyCoachLane(1); combat.triggerBite(1); }
        else if (G.inhalingTarget?.row === 1) combat.releaseBite();
      } else if (action === 'lane2') {
        if (pressed) { flashKeyCap('kc-f'); notifyCoachLane(2); combat.triggerBite(2); }
        else if (G.inhalingTarget?.row === 2) combat.releaseBite();
      } else if (action === 'leftArm' && pressed) {
        flashKeyCap('kc-a'); notifyCoachArm('left'); combat.triggerHandHit('left');
      } else if (action === 'rightArm' && pressed) {
        flashKeyCap('kc-g'); notifyCoachArm('right'); combat.triggerHandHit('right');
      }
      return;
    }

    if (!pressed) return;

    if (G.screen === 'duel2d') {
      if (action === 'lane0') duel2D.triggerLane(0);
      else if (action === 'lane1') duel2D.triggerLane(1);
      else if (action === 'lane2') duel2D.triggerLane(2);
      else if (action === 'back' || action === 'pause') {
        duel2D.stop();
        AudioEngine.stop();
        MatrixTransition.trigger(() => {
          if (G.gameMode === 'story') { showScreen('map'); renderStoryMap(enterStoryNode); }
          else showScreen('menu');
        });
      }
      return;
    }

    if (G.screen === 'map') {
      if (action === 'lb') shiftMapChapter(-1);
      else if (action === 'rb') shiftMapChapter(1);
      else if (action === 'left') handleMapKey({ code: 'ArrowLeft', preventDefault() {} });
      else if (action === 'right') handleMapKey({ code: 'ArrowRight', preventDefault() {} });
      else if (action === 'up') handleMapKey({ code: 'ArrowUp', preventDefault() {} });
      else if (action === 'down') handleMapKey({ code: 'ArrowDown', preventDefault() {} });
      else if (action === 'lane1') document.getElementById('btn-map-enter')?.click();
      else if (action === 'lane2' || action === 'back') document.getElementById('btn-map-menu')?.click();
      return;
    }

    if (G.screen === 'clear') {
      if (action === 'lane1' || action === 'pause') triggerStageClearContinue();
      return;
    }

    if (G.screen === 'dialogue') {
      if (action === 'lane1' || action === 'pause') document.getElementById('btn-dlg-next')?.click();
      else if (action === 'back' || action === 'lane2') document.getElementById('btn-dlg-skip')?.click();
      return;
    }

    if (G.screen === 'shop') {
      if (action === 'lane0') buyShopOffer(0);
      else if (action === 'lane1') buyShopOffer(1);
      else if (action === 'lane2') buyShopOffer(2);
      else if (action === 'pause') document.getElementById('btn-shop-next')?.click();
      return;
    }

    if (G.screen === 'menu' && (action === 'back' || action === 'lane2')) {
      const openModal = Array.from(document.querySelectorAll('.overlay.open')).find(el =>
        el.id !== 'scr-pause' && el.id !== 'scr-shop' && el.id !== 'scr-clear' && el.id !== 'scr-end' && el.id !== 'scr-map' && el.id !== 'scr-dialogue'
      );
      if (openModal) {
        stopMultiPoll();
        openModal.classList.remove('open');
      }
    }
  }
});

// Global button audio + CRT hit flash
document.getElementById('btn-clear-next')?.addEventListener('click', () => {
  triggerStageClearContinue();
});
document.addEventListener('mouseover', (e) => {
  const btn = e.target.closest('button:not(:disabled)');
  if (!btn) return;
  AudioEngine.playUiHover();
  if (G.screen === 'menu' && COHOST_HOVER_LINES[btn.id]) {
    setCohostBubble(COHOST_HOVER_LINES[btn.id]);
  }
});
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button:not(:disabled)');
  if (!btn) return;
  AudioEngine.playUiClick();
  btn.classList.remove('btn-matrix-hit');
  void btn.offsetWidth;
  btn.classList.add('btn-matrix-hit');
});

function syncDojoModal() {
  const ch = getActiveCharacter();
  const nameEl = document.getElementById('dojo-char-name');
  const perkEl = document.getElementById('dojo-char-perk');
  if (nameEl) { nameEl.textContent = ch.name; nameEl.style.color = ch.color; }
  if (perkEl) perkEl.textContent = ch.perk || ch.tag;
  const seedBtn = document.getElementById('btn-seed-toggle');
  if (seedBtn) seedBtn.textContent = G.useDailySeed ? `SEED: ${getDailySeedString()}` : 'SEED: RANDOM';
}

// UI controls
document.getElementById('btn-play').addEventListener('click', () => {
  G.gameMode = 'story';
  menu2D.startLogoEatSequence();
});
document.getElementById('btn-marathon').addEventListener('click', () => {
  syncDojoModal();
  document.getElementById('scr-dojo').classList.add('open');
});
document.getElementById('btn-dojo-close').addEventListener('click', () => {
  document.getElementById('scr-dojo').classList.remove('open');
});
document.getElementById('btn-dojo-start').addEventListener('click', () => {
  document.getElementById('scr-dojo').classList.remove('open');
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
  MatrixTransition.trigger(() => {
    document.getElementById('scr-armory').classList.remove('open');
    syncMenuCharBadge();
    syncMenuCohost();
  });
});
document.getElementById('btn-scores').addEventListener('click', () => {
  MatrixTransition.trigger(() => {
    document.getElementById('scr-scores').classList.add('open');
    loadScoreBoard(activeScoreBoard);
  });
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
  persistStoryState();
  rollShop(true);
});
document.getElementById('btn-shop-next').addEventListener('click', () => {
  if (G.gameMode === 'story') {
    if (G.activeNodeId) {
      META.clearedNodes[G.activeNodeId] = true;
      META.storySave.clearedNodes = { ...(META.storySave.clearedNodes || {}), [G.activeNodeId]: true };
    }
    persistStoryState();
    MatrixTransition.trigger(() => {
      showScreen('map');
      renderStoryMap(enterStoryNode);
    });
    return;
  }
  G.shopPurchasesLeft = 1;
  MatrixTransition.trigger(() => startWave(G.wave + 1));
});

let resetConfirmArmed = false;
let resetConfirmTimer = null;
document.getElementById('btn-map-reset').addEventListener('click', (e) => {
  if (!resetConfirmArmed) {
    resetConfirmArmed = true;
    e.target.textContent = '[ CONFIRM RESET? ]';
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(() => {
      resetConfirmArmed = false;
      e.target.textContent = '[ RESET STORY SAVE ]';
    }, 3000);
    return;
  }
  resetConfirmArmed = false;
  clearTimeout(resetConfirmTimer);
  e.target.textContent = '[ RESET STORY SAVE ]';
  resetStorySave();
  hydrateStoryState();
  if (G.screen === 'map') renderStoryMap(enterStoryNode);
  const info = document.getElementById('map-node-info');
  if (info) info.textContent = 'STORY SAVE CLEARED. STARTING FRESH AT CH1 // L1.';
});
document.getElementById('btn-map-menu').addEventListener('click', () => {
  persistStoryState();
  MatrixTransition.trigger(() => showScreen('menu'));
});
document.getElementById('btn-save-score').addEventListener('click', async () => {
  const inp = document.getElementById('end-initials');
  const name = (inp.value.trim().toUpperCase() || getCallsign()).slice(0, 3);
  META.playerCallsign = name;
  META.leaderboard.push({ name, score: G.score, char: getActiveCharacter().name });
  META.leaderboard.sort((a, b) => b.score - a.score);
  META.leaderboard = META.leaderboard.slice(0, 8);
  saveMeta();
  document.getElementById('end-initials-wrap').style.display = 'none';
  await LeaderboardProvider.submitScore(G.useDailySeed ? 'daily' : 'global', {
    name,
    score: G.score,
    char: getActiveCharacter().name,
    mode: G.gameMode === 'marathon' ? 'DOJO' : 'STORY'
  });
});
document.getElementById('btn-retry').addEventListener('click', () => {
  MatrixTransition.trigger(() => {
    if (G.gameMode === 'story') startStorySession();
    else startMarathonRun();
  });
});
document.getElementById('btn-end-menu').addEventListener('click', () => MatrixTransition.trigger(() => showScreen('menu')));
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
  const btn = document.getElementById('btn-mode');
  if (btn) btn.textContent = G.mode ? 'PHOSPHOR' : 'LSD';
}
document.getElementById('btn-mode').addEventListener('click', toggleMode);
document.getElementById('btn-res').addEventListener('click', () => renderer.cycleResolution());
const SFX_LABELS = { tactile: 'HIT:TAC', musical: 'HIT:MUS', off: 'HIT:OFF' };
AudioEngine.setHitSfxMode(META.hitSfxMode || 'tactile');
const sfxModeBtn = document.getElementById('btn-sfx-mode');
if (sfxModeBtn) {
  sfxModeBtn.textContent = SFX_LABELS[AudioEngine.getHitSfxMode()] || 'HIT:TAC';
  sfxModeBtn.addEventListener('click', () => {
    const next = AudioEngine.cycleHitSfxMode();
    META.hitSfxMode = next;
    saveMeta();
    sfxModeBtn.textContent = SFX_LABELS[next] || 'HIT:TAC';
    if (next !== 'off') AudioEngine.playPerfectCrunch(2);
  });
}
document.getElementById('btn-mute').addEventListener('click', (e) => {
  const m = AudioEngine.toggleMute();
  e.target.textContent = m ? 'SFX:OFF' : 'SFX:ON';
});
document.getElementById('btn-rec').addEventListener('click', () => clipRecorder.toggle());

// Pointer & Keyboard input
duelCanvas.addEventListener('pointerdown', (e) => {
  if (G.screen === 'duel2d') duel2D.handlePointer(e.clientX);
});
window.addEventListener('pointermove', (e) => {
  G.mx = (e.clientX / window.innerWidth) * 2 - 1;
  G.my = -((e.clientY / window.innerHeight) * 2 - 1);
});
window.addEventListener('contextmenu', (e) => {
  if (G.screen === 'play') e.preventDefault();
});
window.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.overlay') || G.screen !== 'play') return;
  if (e.button === 2) { flashKeyCap('kc-g'); notifyCoachArm('right'); combat.triggerHandHit('right'); }
  else if (e.button === 0) { flashKeyCap('kc-a'); notifyCoachArm('left'); combat.triggerHandHit('left'); }
});
window.addEventListener('pointerup', () => {
  if (G.inhalingTarget) combat.releaseBite();
});

window.addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;

  if (isIdolTutorialActive()) {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      nextIdolTutorialCard();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      skipIdolTutorial();
    }
    return;
  }

  if (G.screen === 'title') {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      enterMenuFromTitle();
    }
    return;
  }

  if (G.screen === 'clear') {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      triggerStageClearContinue();
    }
    return;
  }
  if (G.screen === 'dialogue' && dialogueUI.handleKey(e)) return;
  if (G.screen === 'map' && handleMapKey(e)) return;
  if (G.screen === 'duel2d') {
    if (e.code === 'Escape') {
      e.preventDefault();
      duel2D.stop();
      AudioEngine.stop();
      MatrixTransition.trigger(() => {
        if (G.gameMode === 'story') { showScreen('map'); renderStoryMap(enterStoryNode); }
        else showScreen('menu');
      });
      return;
    }
    if (duel2D.handleKey(e)) return;
  }

  // NEW ERGONOMIC KEYBOARD LAYOUT: A / S / D = middle lanes, , / . = left / right arms
  if (e.code === 'Comma') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) {
      e.preventDefault();
      flashKeyCap('kc-a');
      notifyCoachArm('left');
      combat.triggerHandHit('left');
    }
  } else if (e.code === 'KeyA') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) {
      flashKeyCap('kc-s');
      notifyCoachLane(0);
      combat.triggerBite(0);
    }
  } else if (e.code === 'KeyS') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) {
      flashKeyCap('kc-d');
      notifyCoachLane(1);
      combat.triggerBite(1);
    }
  } else if (e.code === 'KeyD') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) {
      flashKeyCap('kc-f');
      notifyCoachLane(2);
      combat.triggerBite(2);
    }
  } else if (e.code === 'Period') {
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) {
      e.preventDefault();
      flashKeyCap('kc-g');
      notifyCoachArm('right');
      combat.triggerHandHit('right');
    }
  } else if (e.code === 'Space') {
    if (G.screen === 'play') e.preventDefault();
    if (G.screen === 'play' && !G.paused && G.countdown <= 0 && !e.repeat) combat.triggerBite();
  } else if (e.code === 'ArrowLeft') {
    if (G.screen === 'play' && !G.paused) { e.preventDefault(); shiftHead(-1); }
  } else if (e.code === 'ArrowRight') {
    if (G.screen === 'play' && !G.paused) { e.preventDefault(); shiftHead(1); }
  } else if (e.code === 'Escape') {
    e.preventDefault();
    const openModal = Array.from(document.querySelectorAll('.overlay.open')).find(el =>
      el.id !== 'scr-pause' && el.id !== 'scr-shop' && el.id !== 'scr-clear' && el.id !== 'scr-end' && el.id !== 'scr-map' && el.id !== 'scr-dialogue'
    );
    if (openModal) {
      if (openModal.id === 'scr-multi') {
        stopMultiPoll();
        if (waitingRoomCode) { MultiplayerClient.leaveRoom(waitingRoomCode); waitingRoomCode = null; }
      }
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
    else if (e.key === 'r' || e.key === 'R') {
      if (G.shards >= 15) {
        G.shards -= 15;
        persistStoryState();
        rollShop(true);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('btn-shop-next').click();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (!G.inhalingTarget) return;
  const rowKey = G.inhalingTarget.row === 0 ? 'KeyA' : (G.inhalingTarget.row === 1 ? 'KeyS' : 'KeyD');
  if (e.code === 'Space' || e.code === rowKey) {
    combat.releaseBite();
  }
});

// Main 60 FPS loop
let lastT = performance.now();
let elapsed = 0;

showScreen('title');

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;

  // Poll Xbox gamepad across ALL screens (menu, map, dialogue, duel, play)
  pollGamepad();

  if (G.paused) {
    MatrixTransition.update(dt);
    renderer.render(elapsed);
    requestAnimationFrame(frame);
    return;
  }
  elapsed += dt;

  MatrixTransition.update(dt);

  if (G.screen === 'title') {
    requestAnimationFrame(frame);
    return;
  }

  if (G.screen === 'menu') {
    AudioEngine.update();
    menu2D.render(dt);
    renderArmoryFrame(dt);

    // Beat-synced bobbing & idle chatter across the whole 5-idol Main Menu ensemble!
    const eq = AudioEngine.getEqLevels();
    const bump = Math.max(eq[0] || 0, eq[1] || 0, Math.abs(Math.sin(elapsed * 5.2)) * 0.35);
    document.getElementById('menu-ui')?.style.setProperty('--beat-bump', bump.toFixed(3));
    cohostFxCooldown = Math.max(0, cohostFxCooldown - dt);
    if (bump > 0.72 && cohostFxCooldown <= 0 && jbPlaying) {
      cohostFxCooldown = 0.55;
      const pick = CHAPTER_IDOLS[Math.floor(Math.random() * CHAPTER_IDOLS.length)];
      spawnIdolFx(['♪', '♥', '★'], 1, 55 + Math.random() * 35, 25 + Math.random() * 25, pick);
    }
    cohostIdleTimer += dt;
    if (cohostIdleTimer >= 14) {
      cohostIdleTimer = 0;
      const speaker = CHAPTER_IDOLS[Math.floor(Math.random() * CHAPTER_IDOLS.length)];
      const idlePool = speaker.lines || [getIdolGreeting(speaker)];
      setCohostBubble(idlePool[Math.floor(Math.random() * idlePool.length)], speaker);
      spawnIdolFx(['♥', '♪'], 2, 65, 32, speaker);
    }

    const dojoModal = document.getElementById('scr-dojo');
    if (dojoModal && dojoModal.classList.contains('open')) {
      const dc = document.getElementById('dojo-char-canvas');
      if (dc) {
        const dctx = dc.getContext('2d');
        if (dctx) drawItemIcon(dctx, 'characters', getActiveCharacter(), 72, elapsed);
      }
    }
    requestAnimationFrame(frame);
    return;
  }
  if (G.screen === 'map') {
    AudioEngine.update();
    renderStoryMapFrame(dt);
    requestAnimationFrame(frame);
    return;
  }
  if (G.screen === 'dialogue') {
    AudioEngine.update();
    dialogueUI.render(dt);
    requestAnimationFrame(frame);
    return;
  }
  if (G.screen === 'duel2d') {
    AudioEngine.update();
    duel2D.render(dt);
    requestAnimationFrame(frame);
    return;
  }

  if (G.countdown > 0) {
    updatePhysics(dt, elapsed);
    updateStemLeds(dt);
    syncTutorialCoach(dt);
    G.countdown = Math.max(0, G.countdown - dt);
    const countdownInt = Math.ceil(G.countdown);
    if (countdownInt > 0 && countdownInt < lastCountdownInt) {
      lastCountdownInt = countdownInt;
      updateCountdownVisual(countdownInt);
    }
    if (G.countdown <= 0) {
      updateCountdownVisual(0);
      setTimeout(() => {
        if (G.countdown <= 0) document.getElementById('countdown-overlay').style.display = 'none';
      }, 420);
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
  syncTutorialCoach(dt);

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