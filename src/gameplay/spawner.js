import { LANE_SLOTS } from '../core/constants.js';
import { getChapterIdol, META } from '../core/storage.js';
import { G, getHeadCount } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { spawnPopText, updateHUD } from '../ui/hud.js';

let lastAnnouncedSection = '';
let trainingBeatHook = null;

export function setTrainingBeatHook(cb) {
  trainingBeatHook = cb;
}

export function resetSpawner() {
  lastAnnouncedSection = '';
}

export function spawnTarget(type, slot, travelBeats, startZ, holdBeats, stem, noteFreq) {
  const z0 = (startZ !== undefined) ? startZ : -14.5;
  const bpm = AudioEngine.getBeatInfo().bpm || 124;
  const secPerBeat = 60.0 / bpm;
  const slowMult = META.equippedArtifacts.chrono ? 0.85 : 1.0;
  const dist = 0.85 - z0;
  const speed = (dist / ((travelBeats || 4.0) * secPerBeat)) * slowMult;
  const holdLen = holdBeats ? (holdBeats * secPerBeat * speed) : 0.0;
  G.targets.push({
    type, x: slot.x, y: slot.y, z: z0, vz: speed, scale: 1.0,
    col: slot.col, row: slot.row,
    hp: type === 2 ? 2 : 1,
    holdLen,
    origHoldLen: holdLen,
    noteFreq: noteFreq || 0,
    stem: stem || (type === 6 ? 'bass' : (type === 2 ? 'brass' : (type === 7 ? 'drum' : 'lead')))
  });
}

function centerSlotForPitch(deg) {
  if (deg >= 6) return LANE_SLOTS.centerTop;
  if (deg >= 3) return LANE_SLOTS.centerMid;
  return LANE_SLOTS.centerBot;
}

function slotForStem(stem, deg) {
  if (stem === 'bass') return LANE_SLOTS.left;
  if (stem === 'drum') return LANE_SLOTS.right;
  if (stem === 'brass') return LANE_SLOTS.centerMid;
  return centerSlotForPitch(deg);
}

function randomCenterSlot() {
  const slots = [LANE_SLOTS.centerBot, LANE_SLOTS.centerMid, LANE_SLOTS.centerTop];
  return slots[Math.floor(G.runRng() * slots.length)];
}

function spawnChartEvent(ev) {
  const stem = ev.stem || 'lead';
  const holdBeats = stem === 'lead' && ev.isCadenceHold
    ? (ev.section === 'CHORUS' ? 1.6 : 1.5)
    : 0;
  const slot = slotForStem(stem, ev.deg);
  spawnTarget(stemToType(stem), slot, 4.0, -14.5, holdBeats, stem, ev.noteFreq);

  // Reward Twin/Trinity Skulls with horizontal chord notes during high-energy sections
  const headCount = getHeadCount();
  if (headCount >= 2 && stem === 'lead' && !holdBeats && (ev.section === 'CHORUS' || ev.section === 'BUILD') && ev.isDownbeat) {
    const pairSlot = slot.row === 0 ? LANE_SLOTS.centerMid : (slot.row === 2 ? LANE_SLOTS.centerMid : LANE_SLOTS.centerTop);
    spawnTarget(1, pairSlot, 4.0, -14.5, 0, 'lead', ev.noteFreq);
    if (headCount >= 3 && ev.section === 'CHORUS') {
      const thirdSlot = (slot.row !== 0 && pairSlot.row !== 0)
        ? LANE_SLOTS.centerBot
        : ((slot.row !== 1 && pairSlot.row !== 1) ? LANE_SLOTS.centerMid : LANE_SLOTS.centerTop);
      spawnTarget(2, thirdSlot, 4.0, -14.5, 0, 'brass', ev.noteFreq);
    }
  }
}

function spawnDownbeatChord(ev) {
  const centerStem = ev.stem === 'brass' ? 'brass' : 'lead';
  const centerType = centerStem === 'brass' ? 2 : 1;
  const centerSlot = centerStem === 'brass' ? LANE_SLOTS.centerMid : centerSlotForPitch(ev.deg);
  const holdBeats = centerStem === 'lead' && ev.isFinaleHit ? 2.0 : 0;
  spawnTarget(6, LANE_SLOTS.left, 4.0, -14.5, 0, 'bass');
  spawnTarget(centerType, centerSlot, 4.0, -14.5, holdBeats, centerStem, ev.noteFreq);
  spawnTarget(7, LANE_SLOTS.right, 4.0, -14.5, 0, 'drum');

  if (getHeadCount() >= 2 && !holdBeats) {
    const altSlot = centerSlot.row === 2 ? LANE_SLOTS.centerMid : LANE_SLOTS.centerTop;
    spawnTarget(1, altSlot, 4.0, -14.5, 0, 'lead', ev.noteFreq);
  }
}

function stemToType(stem) {
  if (stem === 'bass') return 6;
  if (stem === 'brass') return 2;
  if (stem === 'drum') return 7;
  return 1;
}

export function handleBeat(beatNum, meta, onWaveClear) {
  if (G.screen !== 'play') return;
  G.beatPulse = 1.0;

  const beatRail = document.getElementById('beat-rail');
  if (beatRail) {
    beatRail.classList.add('pulse');
    setTimeout(() => beatRail.classList.remove('pulse'), 90);
  }

  if (G.isTutorialLevel && trainingBeatHook) {
    const pausedByTutorial = trainingBeatHook(beatNum);
    if (pausedByTutorial) return;
  }

  if (G.wave < 3 && beatNum === 31) {
    spawnPopText(G.envMode === 'construct' ? '...SIGNAL CHECK...' : '...WAIT FOR IT...', 0, 0.30, G.envMode === 'construct' ? '#111111' : '#ff00aa', false);
  }

  if (G.wave < 3) {
    const sec = (meta && meta.section) ? meta.section : AudioEngine.getSection();
    if (sec !== lastAnnouncedSection && beatNum < 64) {
      lastAnnouncedSection = sec;
      updateHUD();
      const construct = G.envMode === 'construct';
      if (sec === 'VERSE') spawnPopText(construct ? '>> CALIBRATE: GROOVE <<' : '>> VERSE GROOVE <<', 0, 0.34, construct ? '#007766' : '#00ffff', false);
      else if (sec === 'BUILD') spawnPopText(construct ? '>> TEMPO RISER <<' : '>> BUILD UP!! <<', 0, 0.34, '#ff00aa', true);
      else if (sec === 'CHORUS') {
        G.glitch = 0.45;
        spawnPopText(construct ? '>> AMEN DROP!! <<' : '>> CHORUS DROP!! <<', 0, 0.34, construct ? '#111111' : '#d4ff00', true);
        AudioEngine.playCrowdCheer(false);
      } else if (sec === 'FINALE') {
        spawnPopText(construct ? '>> FINAL CHECK <<' : '>> FINALE!! <<', 0, 0.34, '#ffd700', true);
      }
    }

    if (beatNum >= 64) {
      if (G.targets.length === 0 || beatNum >= 68) onWaveClear();
      return;
    }

    const chart = AudioEngine.getBeatChart();
    const targetBeat = beatNum + 4;
    if (targetBeat >= 64) return;
    if (targetBeat === 31) return;
    const ev = chart[targetBeat];
    if (!ev) return;

    if ((ev.section === 'CHORUS' || ev.section === 'FINALE') && ev.isDownbeat) {
      spawnDownbeatChord(ev);
      return;
    }

    const stem = ev.stem || 'lead';
    // Training Grounds Ch.1 L1: Middle lanes only (A/S/D), no hazards, plus 2 Love Notes!
    if (G.isTutorialLevel && G.activeNodeId === 'CH1_L1') {
      if (targetBeat === 10 || targetBeat === 28) {
        spawnTarget(8, LANE_SLOTS.centerMid, 4.0, -14.5, 0, 'love');
        return;
      }
      if (targetBeat % 2 === 0 && targetBeat < 60) {
        const lanes = [LANE_SLOTS.centerBot, LANE_SLOTS.centerMid, LANE_SLOTS.centerTop];
        spawnTarget(1, lanes[(targetBeat / 2) % 3], 4.0, -14.5, 0, 'lead', ev.noteFreq);
      }
      return;
    }
    // Training Grounds Ch.1 L2: Gentle intro to Left/Right Arms (,/.) + center lanes + 2 Love Notes!
    if (G.isTutorialLevel && G.activeNodeId === 'CH1_L2') {
      if (targetBeat === 10 || targetBeat === 28) {
        spawnTarget(8, LANE_SLOTS.centerMid, 4.0, -14.5, 0, 'love');
        return;
      }
      if (targetBeat % 2 === 0 && targetBeat < 60) {
        const step = targetBeat / 2;
        if (step % 4 === 0) spawnTarget(6, LANE_SLOTS.left, 4.0, -14.5, 0, 'bass');
        else if (step % 4 === 2) spawnTarget(7, LANE_SLOTS.right, 4.0, -14.5, 0, 'drum');
        else spawnTarget(1, randomCenterSlot(), 4.0, -14.5, 0, 'lead', ev.noteFreq);
      }
      return;
    }

    // Standard Levels: spawn cute heart Love Notes on fixed readable beats!
    if (targetBeat === 10 || targetBeat === 24 || targetBeat === 40 || targetBeat === 52) {
      const loveSlots = [LANE_SLOTS.centerMid, LANE_SLOTS.centerTop, LANE_SLOTS.centerBot, LANE_SLOTS.centerMid];
      const idx = targetBeat === 10 ? 0 : (targetBeat === 24 ? 1 : (targetBeat === 40 ? 2 : 3));
      spawnTarget(8, loveSlots[idx], 4.0, -14.5, 0, 'love');
      return;
    }

    if (ev.section === 'INTRO') {
      if (targetBeat % 2 === 0) {
        spawnChartEvent(ev);
      }
    } else if (ev.section === 'VERSE') {
      const skipWave1 = (G.wave === 1 && G.loop === 1 && targetBeat % 2 === 1 && !ev.isCadenceHold);
      if ((ev.hasNote || stem === 'bass' || stem === 'drum') && !skipWave1) {
        spawnChartEvent(ev);
      }
    } else if (ev.section === 'BUILD') {
      if (targetBeat % 4 === 3 && G.runRng() > 0.38) {
        spawnTarget(3, randomCenterSlot(), 4.0, -14.5, 0, 'hazard');
      } else {
        spawnChartEvent(ev);
      }
    } else if (ev.section === 'CHORUS') {
      if (ev.hasNote || ev.isDownbeat || stem === 'drum') {
        if (!ev.isDownbeat && !ev.isCadenceHold && G.runRng() > 0.84) {
          spawnTarget(3, randomCenterSlot(), 4.0, -14.5, 0, 'hazard');
        } else {
          spawnChartEvent(ev);
        }
      }
    } else if (ev.section === 'FINALE') {
      if (ev.isFinaleHit) {
        spawnTarget(1, centerSlotForPitch(ev.deg), 4.0, -14.5, 2.0, 'lead', ev.noteFreq);
      } else if (ev.hasNote && targetBeat < 60) {
        spawnChartEvent(ev);
      }
    }
  } else {
    // WAVE 3 BOSS: WARDEN VEX
    if (!G.bossPhase2 && G.bossHp <= G.bossMaxHp * 0.5) {
      G.bossPhase2 = true;
      G.glitch = 0.9;
      AudioEngine.setBpm(AudioEngine.getBaseBpm() + 12);
      AudioEngine.setBossMode(true, true);
      AudioEngine.triggerDrumDropout(2);
      AudioEngine.playBossRoar();
      const idol = getChapterIdol(G.activeChapter);
      spawnPopText('NIGHTMARE OVERDRIVE!!', 0, 0.25, '#ff2244', true);
      spawnPopText(`${idol.name}: ${idol.bossHint || 'STAY SHARP!'}`, 0, 0.11, idol.accent2 || '#00ffff', false);
      updateHUD();
    }
    const cadence = G.bossPhase2 ? 2 : 3;
    if (beatNum % cadence === 0) {
      const isBlue = G.runRng() < 0.34;
      if (isBlue) {
        const blueLane = Math.floor(G.runRng() * 3);
        const blueSlot = blueLane === 0 ? randomCenterSlot() : (blueLane === 1 ? LANE_SLOTS.left : LANE_SLOTS.right);
        spawnTarget(5, blueSlot, G.bossPhase2 ? 3.0 : 4.0, -6.6, 0, 'boss');
      } else {
        spawnTarget(4, randomCenterSlot(), G.bossPhase2 ? 3.0 : 4.0, -6.6, 0, 'boss');
      }
      if (G.bossPhase2 && !isBlue) {
        spawnTarget(5, G.runRng() < 0.5 ? LANE_SLOTS.left : LANE_SLOTS.right, 3.0, -6.6, 0, 'boss');
      }
    }
  }
}