import { LANE_SLOTS } from '../core/constants.js';
import { META } from '../core/storage.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { spawnPopText, updateHUD } from '../ui/hud.js';
import { TEACHING_CHARTS, getTeachingBars } from './teachingCharts.js';

let lastAnnouncedSection = '';

export function resetSpawner() {
  lastAnnouncedSection = '';
}

export function spawnTarget(type, slot, travelBeats, startZ, holdBeats, stem, noteFreq) {
  const z0 = (startZ !== undefined) ? startZ : -14.5;
  const bpm = AudioEngine.getBeatInfo().bpm || 124;
  const secPerBeat = 60.0 / bpm;
  const slowMult = (!G.teachingStage && META.equippedArtifacts.chrono) ? 0.85 : 1.0;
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
  if (holdBeats) {
    const tg = G.targets[G.targets.length - 1];
    tg.holdBeats = holdBeats;
    tg.holdTailZ = 0.85 + holdLen;
  }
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
  spawnTarget(stemToType(stem), slotForStem(stem, ev.deg), 4.0, -14.5, holdBeats, stem, ev.noteFreq);
}

function spawnDownbeatChord(ev) {
  const centerStem = ev.stem === 'brass' ? 'brass' : 'lead';
  const centerType = centerStem === 'brass' ? 2 : 1;
  const centerSlot = centerStem === 'brass' ? LANE_SLOTS.centerMid : centerSlotForPitch(ev.deg);
  const holdBeats = centerStem === 'lead' && ev.isFinaleHit ? 2.0 : 0;
  spawnTarget(6, LANE_SLOTS.left, 4.0, -14.5, 0, 'bass');
  spawnTarget(centerType, centerSlot, 4.0, -14.5, holdBeats, centerStem, ev.noteFreq);
  spawnTarget(7, LANE_SLOTS.right, 4.0, -14.5, 0, 'drum');
}

function stemToType(stem) {
  if (stem === 'bass') return 6;
  if (stem === 'brass') return 2;
  if (stem === 'drum') return 7;
  return 1;
}

function spawnTeachingSlot(slotText) {
  if (!slotText || slotText === '.' || slotText === '-') return;
  for (const token of slotText.split('+')) {
    const mine = token.endsWith('!');
    const base = mine ? token.slice(0, -1) : token;
    const holdMatch = /^([BMT])~([0-9.]+)$/.exec(base);
    const holdBeats = holdMatch ? Number(holdMatch[1] === 'X' ? 0 : holdMatch[2]) : 0;
    const letter = holdMatch ? holdMatch[1] : base;

    if (letter === 'L') spawnTarget(mine ? 3 : 6, LANE_SLOTS.left, 4.0, -14.5, 0, mine ? 'hazard' : 'bass');
    else if (letter === 'R') spawnTarget(mine ? 3 : 7, LANE_SLOTS.right, 4.0, -14.5, 0, mine ? 'hazard' : 'drum');
    else if (letter === 'B') spawnTarget(mine ? 3 : 1, LANE_SLOTS.centerBot, 4.0, -14.5, holdBeats, holdBeats ? 'lead' : 'lead');
    else if (letter === 'M') spawnTarget(mine ? 3 : 1, LANE_SLOTS.centerMid, 4.0, -14.5, holdBeats, holdBeats ? 'lead' : 'lead');
    else if (letter === 'T') spawnTarget(mine ? 3 : 1, LANE_SLOTS.centerTop, 4.0, -14.5, holdBeats, holdBeats ? 'lead' : 'lead');
  }
}

function handleTeachingBeat(beatNum, onWaveClear) {
  const chart = TEACHING_CHARTS[G.teachingStage];
  if (!chart) return;

  const barsByBeat = [];
  const appendBars = (bars, segment, reps = 1, repOffset = 0, repCount = reps) => {
    for (let rep = 0; rep < reps; rep++) {
      for (const bar of bars) {
        barsByBeat.push(...bar.trim().split(/\s+/).map((slot, slotIndex) => ({
          segment,
          rep: rep + repOffset,
          repCount,
          barBeat: barsByBeat.length % 4,
          slot,
          slotIndex
        })));
      }
    }
  };

  if (G.teachingStage === 'hands') {
    appendBars(chart.intro, 'intro');
    appendBars(chart.practice, 'practice', 3);
    appendBars(chart.test, 'test');
  } else if (G.teachingStage === 'head') {
    appendBars(chart.intro, 'intro');
    chart.practiceReps.forEach((bars, rep) => {
      appendBars(bars, 'practice', 1, rep, chart.practiceReps.length);
    });
    appendBars(chart.test, 'test');
  } else {
    appendBars(chart.introA, 'introA');
    appendBars(chart.practiceA, 'practiceA', 2);
    appendBars(chart.introB, 'introB');
    appendBars(chart.practiceB, 'practiceB', 2);
    appendBars(chart.test, 'test');
  }

  if (beatNum < barsByBeat.length) {
    const event = barsByBeat[beatNum];
    G.teachingNoFail = event.segment !== 'test';
    G.teachingSegment = event.segment;
    G.teachingChartBeat = beatNum;
    if (event.segment === 'test' && event.slotIndex === 0) G.missStreak = 0;
    spawnTeachingSlot(event.slot);

    if (event.slotIndex === 0) {
      if (event.segment.startsWith('practice')) {
        const hits = G.songHits;
        spawnPopText(`REP ${event.rep + 1}/${event.repCount} · ${hits} HITS`, 0, 0.20, '#00ffff', false);
      } else if (event.segment === 'test') {
        spawnPopText('TEST // HP LIVE', 0, 0.20, '#ff2244', true);
      } else {
        spawnPopText(event.segment.toUpperCase(), 0, 0.20, '#d4ff00', false);
      }
    }
  }

  if (beatNum >= barsByBeat.length + 4) onWaveClear();
}

export function handleBeat(beatNum, meta, onWaveClear) {
  if (G.screen !== 'play') return;
  G.beatPulse = 1.0;

  if (G.teachingStage) {
    handleTeachingBeat(beatNum, onWaveClear);
    return;
  }

  const beatRail = document.getElementById('beat-rail');
  if (beatRail) {
    beatRail.classList.add('pulse');
    setTimeout(() => beatRail.classList.remove('pulse'), 90);
  }

  if (G.wave < 3 && beatNum === 31) {
    spawnPopText('...WAIT FOR IT...', 0, 0.30, '#ff00aa', false);
  }

  if (G.wave < 3) {
    const sec = (meta && meta.section) ? meta.section : AudioEngine.getSection();
    if (sec !== lastAnnouncedSection && beatNum < 64) {
      lastAnnouncedSection = sec;
      updateHUD();
      if (sec === 'VERSE') spawnPopText('>> VERSE GROOVE <<', 0, 0.34, '#00ffff', false);
      else if (sec === 'BUILD') spawnPopText('>> BUILD UP!! <<', 0, 0.34, '#ff00aa', true);
      else if (sec === 'CHORUS') {
        G.glitch = 0.45;
        spawnPopText('>> CHORUS DROP!! <<', 0, 0.34, '#d4ff00', true);
        AudioEngine.playCrowdCheer(false);
      } else if (sec === 'FINALE') {
        spawnPopText('>> FINALE!! <<', 0, 0.34, '#ffd700', true);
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
    // WAVE 3 BOSS: NIGHTMARE MORPHEUS
    if (!G.bossPhase2 && G.bossHp <= G.bossMaxHp * 0.5) {
      G.bossPhase2 = true;
      G.glitch = 0.9;
      AudioEngine.setBpm(AudioEngine.getBaseBpm() + 12);
      AudioEngine.setBossMode(true, true);
      AudioEngine.triggerDrumDropout(2);
      AudioEngine.playBossRoar();
      spawnPopText('NIGHTMARE OVERDRIVE!!', 0, 0.25, '#ff2244', true);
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