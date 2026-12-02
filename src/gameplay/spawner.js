import { SOFT_RAILS } from '../core/constants.js';
import { META } from '../core/storage.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { spawnPopText, updateHUD } from '../ui/hud.js';

let lastAnnouncedSection = '';

export function resetSpawner() {
  lastAnnouncedSection = '';
}

export function spawnTarget(type, x, y, travelBeats, startZ, holdBeats, stem, noteFreq) {
  const z0 = (startZ !== undefined) ? startZ : -14.5;
  const bpm = AudioEngine.getBeatInfo().bpm || 124;
  const secPerBeat = 60.0 / bpm;
  const slowMult = META.equippedArtifacts.chrono ? 0.85 : 1.0;
  const dist = 0.85 - z0;
  const speed = (dist / ((travelBeats || 4.0) * secPerBeat)) * slowMult;
  const holdLen = holdBeats ? (holdBeats * secPerBeat * speed) : 0.0;
  G.targets.push({
    type, x, y, z: z0, vz: speed, scale: 1.0,
    hp: type === 2 ? 2 : 1,
    holdLen,
    origHoldLen: holdLen,
    noteFreq: noteFreq || 0,
    stem: stem || (type === 6 ? 'bass' : (type === 2 ? 'brass' : (type === 7 ? 'drum' : 'lead')))
  });
}

function pickRailForStem(stem, deg, beatNum) {
  const side = (beatNum % 2 === 0) ? 0 : 1;
  if (stem === 'bass') return SOFT_RAILS[3 + side];
  if (stem === 'brass') return SOFT_RAILS[2];
  if (stem === 'drum') return SOFT_RAILS[side === 0 ? 0 : 4];
  if (deg >= 6) return SOFT_RAILS[side];
  if (deg >= 3) return SOFT_RAILS[2];
  return SOFT_RAILS[3 + side];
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
    const ev = chart[targetBeat];
    if (!ev) return;

    const stem = ev.stem || 'lead';
    const rail = pickRailForStem(stem, ev.deg, targetBeat);

    if (ev.section === 'INTRO') {
      if (targetBeat % 2 === 0) {
        spawnTarget(stemToType(stem), rail.x, rail.y, 4.0, -14.5, 0, stem, ev.noteFreq);
      }
    } else if (ev.section === 'VERSE') {
      const skipWave1 = (G.wave === 1 && G.loop === 1 && targetBeat % 2 === 1 && !ev.isCadenceHold);
      if ((ev.hasNote || stem === 'bass' || stem === 'drum') && !skipWave1) {
        const isHold = (stem === 'lead' && ev.isCadenceHold);
        spawnTarget(stemToType(stem), rail.x, rail.y, 4.0, -14.5, isHold ? 1.5 : 0, stem, ev.noteFreq);
      }
    } else if (ev.section === 'BUILD') {
      if (targetBeat % 4 === 3 && G.runRng() > 0.38) {
        const mineRail = SOFT_RAILS[(targetBeat + 2) % SOFT_RAILS.length];
        spawnTarget(3, mineRail.x, mineRail.y, 4.0, -14.5, 0, 'hazard');
      } else {
        spawnTarget(stemToType(stem), rail.x, rail.y, 4.0, -14.5, 0, stem, ev.noteFreq);
      }
    } else if (ev.section === 'CHORUS') {
      if (ev.hasNote || ev.isDownbeat || stem === 'drum') {
        if (!ev.isDownbeat && !ev.isCadenceHold && G.runRng() > 0.84) {
          spawnTarget(3, SOFT_RAILS[(targetBeat + 1) % 5].x, SOFT_RAILS[(targetBeat + 1) % 5].y, 4.0, -14.5, 0, 'hazard');
        } else {
          const isHold = (stem === 'lead' && ev.isCadenceHold);
          spawnTarget(stemToType(stem), rail.x, rail.y, 4.0, -14.5, isHold ? 1.6 : 0, stem, ev.noteFreq);
        }
      }
    } else if (ev.section === 'FINALE') {
      if (ev.isFinaleHit) {
        spawnTarget(1, SOFT_RAILS[2].x, SOFT_RAILS[2].y, 4.0, -14.5, 2.0, 'lead', ev.noteFreq);
      } else if (ev.hasNote && targetBeat < 60) {
        spawnTarget(stemToType(stem), rail.x, rail.y, 4.0, -14.5, 0, stem, ev.noteFreq);
      }
    }
  } else {
    // WAVE 3 BOSS: NIGHTMARE MORPHEUS
    if (!G.bossPhase2 && G.bossHp <= G.bossMaxHp * 0.5) {
      G.bossPhase2 = true;
      G.glitch = 0.9;
      AudioEngine.setBpm(AudioEngine.getBaseBpm() + 12);
      AudioEngine.playBossRoar();
      spawnPopText('NIGHTMARE OVERDRIVE!!', 0, 0.25, '#ff2244', true);
      updateHUD();
    }
    const cadence = G.bossPhase2 ? 2 : 3;
    if (beatNum % cadence === 0) {
      const rIdx = Math.floor(G.runRng() * SOFT_RAILS.length);
      const rail = SOFT_RAILS[rIdx];
      const isBlue = G.runRng() < 0.34;
      spawnTarget(isBlue ? 5 : 4, rail.x, rail.y, G.bossPhase2 ? 3.0 : 4.0, -6.6, 0, 'boss');
      if (G.bossPhase2 && !isBlue) {
        const opp = SOFT_RAILS[(rIdx + 2) % SOFT_RAILS.length];
        spawnTarget(5, opp.x, opp.y, 3.0, -6.6, 0, 'boss');
      }
    }
  }
}