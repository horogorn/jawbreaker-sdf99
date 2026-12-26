import { CHEER_WORDS, HEAD_COLS } from '../core/constants.js';
import { addIdolLove, getActiveCharacter, getActiveCompanion, getChapterIdol, getIdolSyncLevel, META } from '../core/storage.js';
import {
  G,
  getFeverThreshold,
  getHeadCount,
  getMaxMisses,
  getOccupiedHeadCols,
  getScoreMultiplier
} from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { flashStemLed, spawnPopText, updateHUD } from '../ui/hud.js';

export function createCombat({ onOpenShop, onEndGame }) {
  function recordSongHit(isPerfect) {
    G.songHits++;
    G.missStreak = 0;
    if (isPerfect) {
      G.songPerfects++;
      if (!G.feverActive) {
        G.streak++;
        const threshold = getFeverThreshold();
        if (G.streak >= threshold) {
          G.feverActive = true;
          G.feverDuration = G.runUpgrades.feverCap ? 13.5 : 10.0;
          G.feverTimer = G.feverDuration;
          G.shockTime = 0.0;
          G.glitch = 0.72;
          AudioEngine.playCrowdCheer(true);
          const idol = getChapterIdol(G.activeChapter);
          spawnPopText(`${idol.name}: ${idol.feverCall || 'AMEN FEVER 2X!!'}`, 0, 0.36, idol.accent2 || '#d4ff00', true);
        }
      }
    }
  }

  function addShards(amount) {
    let bonus = G.duelBonuses.tank_patch ? 1.15 : 1.0;
    if (getActiveCharacter().id === 'goldie') bonus *= 1.20;
    if (getActiveCompanion().id === 'tapepup') bonus *= 1.15;
    const idol = getChapterIdol(G.activeChapter);
    if (idol.id === 'velvet02') {
      const lv = getIdolSyncLevel(idol.id);
      if (lv > 1) bonus *= (1 + (lv - 1) * 0.05);
    }
    G.shards += Math.max(1, Math.round(amount * bonus));
  }

  function triggerCrunchImpact(stem) {
    if (stem === 'brass' || stem === 'boss') {
      G.hitStop = 0.045;
      G.shakeX = (Math.random() < 0.5 ? -1 : 1) * 2.0;
      G.shakeY = 2.0;
    } else if (stem === 'bass') {
      G.hitStop = 0.032;
      G.shakeX = 0.5;
      G.shakeY = 2.3;
    } else if (stem === 'drum') {
      G.hitStop = 0.028;
      G.shakeX = (Math.random() < 0.5 ? -1 : 1) * 2.3;
      G.shakeY = 0.6;
    } else {
      G.hitStop = 0.024;
      G.shakeX = (Math.random() < 0.5 ? -1 : 1) * 1.2;
      G.shakeY = 1.2;
    }
  }

  function takeDamage(label) {
    G.hp--;
    G.combo = 1;
    G.streak = 0;
    G.feverActive = false;
    G.feverTimer = 0;
    G.damageFlash = 1.0;
    G.glitch = 0.85;
    G.shakeX = (Math.random() < 0.5 ? -1 : 1) * 3.0;
    G.shakeY = 2.5;
    AudioEngine.playDamage();
    spawnPopText(label || 'CRACKED!', 0, 0.08, '#ff2244', true);
    updateHUD();
    if (G.hp <= 0) onEndGame(false);
  }

  function releaseBite() {
    if (!G.inhalingTarget) return;
    const tg = G.inhalingTarget;
    G.inhalingTarget = null;
    AudioEngine.stopInhaleTone();

    const idx = G.targets.indexOf(tg);
    const finished = tg.holdLen <= 0.45;
    recordSongHit(finished);
    if (idx !== -1) G.targets.splice(idx, 1);

    G.jawAngle = 0.06;
    G.jawTimer = 0.0;
    if (finished) {
      G.combo++;
      G.maxCombo = Math.max(G.maxCombo, G.combo);
      G.score += Math.round(320 * G.combo * getScoreMultiplier());
      addShards(8);
      G.perfects++;
      G.biteCam = 1.0;
      G.glitch = 0.65;
      triggerCrunchImpact('lead');
      flashStemLed('lead');
      AudioEngine.playStemCrunch('lead', true, G.combo);
      spawnPopText('STREAM CRUNCH!!', tg.x * 0.7, 0.14, '#d4ff00', true);
    } else {
      AudioEngine.playGrazeCrunch();
      spawnPopText('EARLY RELEASE', tg.x * 0.7, 0.10, '#00ffff', false);
    }
    updateHUD();
  }

  function getPerfWindow() {
    let win = 0.18;
    if (META.equippedArtifacts.redpill) win += 0.06;
    if (G.duelBonuses.cypher_steak) win += 0.04;
    if (G.feverActive) win += 0.04;
    if (getActiveCharacter().id === 'zerok') win += 0.04;
    if (getActiveCompanion().id === 'eqorb') win += 0.03;
    const idol = getChapterIdol(G.activeChapter);
    if (idol.id === 'aerox4') {
      const lv = getIdolSyncLevel(idol.id);
      if (lv > 1) win += (lv - 1) * 0.005;
    }
    return win;
  }

  function triggerBite(laneIdx) {
    if (G.screen !== 'play' || G.paused || G.countdown > 0) return;

    const headCount = getHeadCount();
    // One-row A/S/D (or Xbox X/A/B) lane targeting: snap head formation or Golden Prime Crown
    if (laneIdx === 0 || laneIdx === 1 || laneIdx === 2) {
      if (headCount === 1) {
        G.headRow = laneIdx;
      } else if (headCount === 2) {
        if (laneIdx === 0) G.headRow = 0;
        else if (laneIdx === 2) G.headRow = 1;
      } else {
        G.primeHead = laneIdx;
      }
    }

    const occupied = getOccupiedHeadCols();
    const lunge = (G.runUpgrades.reach || META.equippedArtifacts.overclock) ? -10.5 : -8.5;
    const jawDur = META.equippedArtifacts.overclock ? 0.08 : 0.12;
    G.headVel[2] += lunge;
    G.jawAngle = 0.64;
    G.jawTimer = jawDur;
    for (let h = 0; h < occupied.length; h++) {
      G.extraHeadVel[h][2] += lunge;
      G.jawAngles[h] = 0.66;
      G.jawTimers[h] = jawDur;
    }

    const { distFromBeat } = AudioEngine.getBeatInfo();
    const onBeat = distFromBeat <= getPerfWindow();

    let catchZ = 1.55;
    if (META.equippedArtifacts.overclock) catchZ *= 1.16;
    if (G.runUpgrades.reach) catchZ += 0.24;
    if (META.equippedArtifacts.phalanges) catchZ += 0.16;

    const scoreMult = getScoreMultiplier();
    let hitAny = 0;
    let hitBossDead = false;
    const hitCols = new Set();

    // Order occupied lanes so the explicitly pressed lane resolves first
    const ordered = [...occupied];
    if (laneIdx === 0 || laneIdx === 1 || laneIdx === 2) {
      const pi = ordered.indexOf(laneIdx);
      if (pi > 0) {
        ordered.splice(pi, 1);
        ordered.unshift(laneIdx);
      }
    }

    // Check every occupied head lane independently so 2/3 heads can chomp chords in one press!
    for (let hi = 0; hi < ordered.length; hi++) {
      const colIdx = ordered[hi];
      const h = occupied.indexOf(colIdx);
      const isPrimeLane = headCount >= 3 && colIdx === G.primeHead;
      let bestIdx = -1;
      let bestDz = 1e5;

      for (let i = 0; i < G.targets.length; i++) {
        const tg = G.targets[i];
        if (tg.col !== 'center' || tg.row !== colIdx || tg.reflected) continue;
        const dz = Math.abs(tg.z - 0.85);
        if (dz < catchZ && dz < bestDz) {
          bestDz = dz;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) continue;

      const tg = G.targets[bestIdx];
      const popX = HEAD_COLS[colIdx] * 0.72;

      if (tg.type === 3) {
        G.targets.splice(bestIdx, 1);
        if (G.mineShield > 0) {
          G.mineShield--;
          spawnPopText('HAND DEFLECT!', popX, 0.08, '#00ffff', false);
          G.glitch = 0.5;
        } else {
          takeDamage('MINE BITE!');
          return;
        }
        continue;
      }
      if (tg.type === 5) {
        G.targets.splice(bestIdx, 1);
        takeDamage('STATIC JAMMED!!');
        return;
      }

      if (tg.type === 8) {
        G.targets.splice(bestIdx, 1);
        const isLovePerf = onBeat || bestDz < 0.72;
        const idol = getChapterIdol(G.activeChapter);
        const gain = isLovePerf ? 8 : 4;
        const newLove = addIdolLove(idol.id, gain);
        G.songLoveCaught = (G.songLoveCaught || 0) + 1;
        G.jawAngles[h] = 1.02;
        recordSongHit(isLovePerf);
        if (isLovePerf) {
          G.combo++;
          G.maxCombo = Math.max(G.maxCombo, G.combo);
          G.perfects++;
          G.score += Math.round(180 * G.combo * scoreMult);
          addShards(6);
          G.shockTime = 0.0;
          G.biteCam = 0.85;
          G.glitch = Math.max(G.glitch, 0.25);
        } else {
          G.score += Math.round(80 * scoreMult);
          addShards(3);
        }
        AudioEngine.playLoveChime(newLove);
        spawnPopText(`♥ ${idol.name} +${gain}!`, popX, 0.18, idol.accent || '#ff4da6', isLovePerf);
        hitAny++;
        hitCols.add(colIdx);
        continue;
      }

      const isPerfect = onBeat || (isPrimeLane && bestDz < 0.75);
      G.jawAngles[h] = 1.05;

      // Hold-to-inhale data stream
      if (tg.type === 1 && tg.holdLen > 0.25 && !G.inhalingTarget) {
        G.inhalingTarget = tg;
        G.inhaleTick = 0;
        G.jawAngle = 0.96;
        G.jawAngles[h] = 0.96;
        flashStemLed('lead');
        AudioEngine.startInhaleTone(tg.noteFreq);
        spawnPopText('INHALE!!', popX, 0.14, '#00ffff', false);
        updateHUD();
        return;
      }

      if (tg.type === 4) {
        G.targets.splice(bestIdx, 1);
        const dmg = (isPerfect ? 2 : 1) + (isPrimeLane ? 1 : 0);
        recordSongHit(isPerfect);
        G.bossHp -= dmg;
        G.bossFlash = 1.0;
        G.shockTime = 0.0;
        G.glitch = isPerfect ? 0.75 : 0.35;
        if (isPerfect) {
          G.perfects++;
          G.combo++;
          G.maxCombo = Math.max(G.maxCombo, G.combo);
          G.biteCam = 1.0;
          G.jawAngle = 1.05;
          G.score += Math.round(400 * G.combo * scoreMult);
          triggerCrunchImpact('boss');
          AudioEngine.playPerfectCrunch(G.combo);
          AudioEngine.playCrowdCheer(true);
          spawnPopText(isPrimeLane ? 'PRIME CORE!!' : 'CORE CRUNCH!!', popX, 0.16, '#d4ff00', true);
        } else {
          G.score += Math.round(120 * G.combo * scoreMult);
          AudioEngine.playGrazeCrunch();
          spawnPopText('GRAZE', popX, 0.08, '#00ffff', false);
        }
        hitAny++;
        hitCols.add(colIdx);
        if (G.bossHp <= 0) {
          hitBossDead = true;
          break;
        }
        continue;
      }

      if (tg.type === 2 && !isPerfect && !G.runUpgrades.titanium && !isPrimeLane && tg.hp > 1) {
        tg.hp--;
        recordSongHit(false);
        tg.z -= 1.2;
        AudioEngine.playGrazeCrunch();
        spawnPopText('ARMORED!', popX, 0.08, '#ffd700', false);
        G.glitch = 0.35;
        hitAny++;
        continue;
      }

      G.targets.splice(bestIdx, 1);
      recordSongHit(isPerfect);
      const stem = tg.stem || 'lead';
      flashStemLed(stem);
      hitAny++;
      hitCols.add(colIdx);

      const primeBonus = isPrimeLane ? 1.25 : 1.0;
      if (isPerfect) {
        const mult = META.equippedArtifacts.redpill ? 2.5 : 2.0;
        G.combo++;
        G.maxCombo = Math.max(G.maxCombo, G.combo);
        G.score += Math.round(100 * mult * G.combo * scoreMult * primeBonus);
        addShards(isPrimeLane ? 8 : 6);
        G.perfects++;
        G.glitch = Math.max(G.glitch, G.feverActive ? 0.62 : 0.45);
        G.biteCam = 1.0;
        G.jawAngle = 1.05;
        triggerCrunchImpact(stem);
        AudioEngine.playStemCrunch(stem, true, G.combo);
        const stemCol = isPrimeLane ? '#ffd700' : (stem === 'bass' ? '#ff00cc' : (stem === 'brass' ? '#ffd700' : (stem === 'drum' ? '#ff8800' : '#d4ff00')));
        const stemTag = isPrimeLane ? 'PRIME CRUNCH!' : (stem === 'bass' ? 'BASS THUMP!' : (stem === 'brass' ? 'BRASS BLAST!' : (stem === 'drum' ? 'SNARE CRACK!' : CHEER_WORDS[Math.floor(Math.random() * CHEER_WORDS.length)])));
        spawnPopText(stemTag, popX, 0.14, stemCol, G.combo >= 4 || isPrimeLane);

        if (G.runUpgrades.ribring || G.feverActive) {
          G.shockTime = 0.0;
          if (G.runUpgrades.ribring) {
            for (let j = G.targets.length - 1; j >= 0; j--) {
              const ot = G.targets[j];
              if ((ot.type === 1 || ot.type === 6 || ot.type === 7) && ot.holdLen <= 0 && ot.z > -3.5) {
                G.targets.splice(j, 1);
                G.score += Math.round(100 * G.combo * scoreMult);
                addShards(3);
              }
            }
          }
        }
      } else {
        G.score += Math.round(60 * G.combo * scoreMult);
        addShards(3);
        G.glitch = Math.max(G.glitch, 0.18);
        AudioEngine.playStemCrunch(stem, false, G.combo);
        spawnPopText('GRAZE', popX, 0.06, '#00ffff', false);
      }
    }

    // Multi-head horizontal chord bonus!
    if (hitCols.size >= 2) {
      const chordLabel = hitCols.size >= 3 ? 'TRI-SKULL CHORD!!' : 'TWIN CHORD!!';
      G.score += Math.round(220 * hitCols.size * scoreMult);
      addShards(hitCols.size * 4);
      G.shockTime = 0.0;
      spawnPopText(chordLabel, 0, 0.28, '#ffd700', true);
      AudioEngine.playCrowdCheer(true);
    }

    if (hitAny === 0) AudioEngine.playJawSnap();
    if (hitAny > 0) updateHUD();
    if (hitBossDead) {
      AudioEngine.playCrowdCheer(true);
      G.score += Math.round(2500 * G.loop * scoreMult);
      addShards(40);
      G.loop++;
      G.wave = 0;
      onOpenShop();
    }
  }

  function triggerHandHit(side) {
    if (G.screen !== 'play' || G.paused || G.countdown > 0 || (side !== 'left' && side !== 'right')) return;
    const isLeft = side === 'left';
    const cooldown = isLeft ? G.slapCooldownL : G.slapCooldownR;
    if (cooldown > 0) return;
    if (isLeft) {
      G.slapTimerL = 0.16;
      G.slapCooldownL = 0.18;
    } else {
      G.slapTimerR = 0.16;
      G.slapCooldownR = 0.18;
    }

    const { distFromBeat } = AudioEngine.getBeatInfo();
    const onBeat = distFromBeat <= getPerfWindow();
    const scoreMult = getScoreMultiplier();
    let closest = null;
    let closestDist = 1e5;

    for (let i = 0; i < G.targets.length; i++) {
      const tg = G.targets[i];
      if (tg.col !== side || tg.reflected) continue;
      const dz = Math.abs(tg.z - 0.85);
      if (dz >= 1.55) continue;
      if (dz < closestDist) {
        closest = tg;
        closestDist = dz;
      }
    }

    if (!closest) {
      AudioEngine.playParrySlap(false);
      return;
    }

    if (closest.type === 3 || closest.type === 5) {
      closest.reflected = true;
      closest.vz = -18.0;
      recordSongHit(onBeat);
      G.score += Math.round(150 * G.combo * scoreMult);
      addShards(5);
      if (onBeat) {
        G.combo++;
        G.maxCombo = Math.max(G.maxCombo, G.combo);
        G.perfects++;
      }
      G.hitStop = 0.032;
      G.shakeX = isLeft ? -2.4 : 2.4;
      G.glitch = 0.42;
      AudioEngine.playParrySlap(onBeat);
      spawnPopText(closest.type === 5 ? 'UNJAMMED!!' : 'PARRY!!', isLeft ? -0.62 : 0.62, 0.06, '#00ffff', onBeat);
      updateHUD();
      return;
    }

    G.targets.splice(G.targets.indexOf(closest), 1);
    recordSongHit(onBeat);
    const stem = closest.stem || (closest.type === 6 ? 'bass' : (closest.type === 7 ? 'drum' : 'lead'));
    flashStemLed(stem);
    G.hitStop = 0.032;
    G.shakeX = isLeft ? -1.6 : 1.6;
    G.shakeY = 0.5;
    G.glitch = onBeat ? 0.5 : 0.18;
    if (onBeat) {
      const mult = META.equippedArtifacts.redpill ? 2.5 : 2.0;
      G.combo++;
      G.maxCombo = Math.max(G.maxCombo, G.combo);
      G.score += Math.round(100 * mult * G.combo * scoreMult);
      addShards(6);
      G.perfects++;
    } else {
      G.score += Math.round(60 * G.combo * scoreMult);
      addShards(3);
    }
    AudioEngine.playStemCrunch(stem, onBeat, G.combo);
    const stemColor = stem === 'bass' ? '#ff00cc' : (stem === 'drum' ? '#ff8800' : '#00ffff');
    const stemLabel = stem === 'bass' ? 'BASS THUMP!' : (stem === 'drum' ? 'SNARE CRACK!' : 'SMASH!!');
    spawnPopText(onBeat ? stemLabel : 'GRAZE', isLeft ? -0.62 : 0.62, 0.06, onBeat ? stemColor : '#00ffff', onBeat);
    updateHUD();
  }

  function updateTargets(simDt) {
    const occupied = getOccupiedHeadCols();
    if (G.inhalingTarget) {
      const itg = G.inhalingTarget;
      const stillCovered = occupied.includes(itg.row);
      itg.z = G.headPos[2] - 0.15;
      itg.holdLen -= itg.vz * simDt;
      const prog = itg.origHoldLen > 0 ? Math.max(0, Math.min(1, 1.0 - itg.holdLen / itg.origHoldLen)) : 0;
      AudioEngine.bendInhaleTone(prog);
      G.inhaleTick += simDt;
      if (G.inhaleTick >= 0.10) {
        G.inhaleTick = 0;
        G.score += Math.round(18 * G.combo * getScoreMultiplier());
        addShards(1);
        flashStemLed('lead');
        updateHUD();
      }
      if (itg.holdLen <= 0.05 || !stillCovered) releaseBite();
    }

    let lockedTarget = null;
    let lockedDist = 99;
    const maxMisses = getMaxMisses();
    G.maxMissesBeforeCrack = maxMisses;

    for (let i = G.targets.length - 1; i >= 0; i--) {
      const tg = G.targets[i];
      if (tg !== G.inhalingTarget) tg.z += tg.vz * simDt;
      const dx = Math.abs(tg.x - G.headPos[0]);

      if (tg.reflected) {
        if (G.bossActive && tg.type === 5 && tg.z <= G.bossPos[2] + 1.4) {
          G.targets.splice(i, 1);
          G.bossHp -= 1;
          G.bossFlash = 1.0;
          G.shockTime = 0.0;
          G.glitch = 0.65;
          AudioEngine.playPerfectCrunch(G.combo);
          spawnPopText('COUNTERED!!', 0, 0.2, '#d4ff00', true);
          updateHUD();
          if (G.bossHp <= 0) {
            AudioEngine.playCrowdCheer(true);
            G.score += Math.round(2500 * G.loop * getScoreMultiplier());
            addShards(40);
            G.loop++;
            G.wave = 0;
            onOpenShop();
          }
        } else if (tg.z < -16.0) {
          G.targets.splice(i, 1);
        }
        continue;
      }

      if (tg.col === 'center' && occupied.includes(tg.row) && tg.type !== 3 && tg.type !== 5 && tg.z > -9.5 && tg.z < 1.55) {
        const scoreDist = Math.abs(tg.z - 0.85) + dx * 0.45;
        if (scoreDist < lockedDist) {
          lockedDist = scoreDist;
          lockedTarget = tg;
        }
      }

      if (tg.z > 2.0) {
        if (tg === G.inhalingTarget) releaseBite();
        if (tg.type === 3 && tg.col === 'center' && occupied.includes(tg.row)) {
          if (G.mineShield > 0) {
            G.mineShield--;
            spawnPopText('HAND DEFLECT!', tg.x * 0.7, 0.06, '#00ffff', false);
          } else {
            takeDamage('MINE HIT!');
          }
        } else if (tg.type === 4) {
          takeDamage('MISSED CORE!');
        } else if (tg.type === 5) {
          G.score += Math.round(50 * G.combo * getScoreMultiplier());
          updateHUD();
        } else if (tg.type === 1 || tg.type === 2 || tg.type === 6 || tg.type === 7) {
          G.combo = 1;
          G.streak = 0;
          G.songMisses++;
          G.missStreak++;
          AudioEngine.muffleStem(tg.stem || 'lead');
          if (G.missStreak >= maxMisses) {
            G.missStreak = 0;
            takeDamage('SIGNAL LOST!');
            if (G.hp <= 0) {
              G.targets.splice(i, 1);
              return lockedTarget;
            }
          } else {
            spawnPopText('MISS (' + G.missStreak + '/' + maxMisses + ')', tg.x * 0.5, 0.08, '#ff2244', false);
          }
          updateHUD();
        }
        G.targets.splice(i, 1);
      }
    }

    return lockedTarget;
  }

  return { triggerBite, releaseBite, triggerHandHit, takeDamage, updateTargets };
}