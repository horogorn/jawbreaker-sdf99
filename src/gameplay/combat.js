import { CHEER_WORDS } from '../core/constants.js';
import { META } from '../core/storage.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { flashStemLed, spawnPopText, updateHUD } from '../ui/hud.js';

export function createCombat({ onOpenShop, onEndGame }) {
  function recordSongHit(isPerfect) {
    G.songHits++;
    if (G.teachingSegment === 'test') G.teachingTestHits++;
    G.missStreak = 0;
    if (isPerfect) G.songPerfects++;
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
    G.damageFlash = 1.0;
    G.glitch = 0.85;
    G.shakeX = (Math.random() < 0.5 ? -1 : 1) * 3.0;
    G.shakeY = 2.5;
    AudioEngine.playDamage();
    spawnPopText(label || 'CRACKED!', G.mx, G.my, '#ff2244', true);
    updateHUD();
    if (G.hp <= 0) onEndGame(false);
  }

  function releaseBite() {
    if (!G.inhalingTarget) return;
    const tg = G.inhalingTarget;
    G.inhalingTarget = null;
    G.holdKeyCode = null;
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
      G.score += 320 * G.combo;
      G.shards += 8;
      G.perfects++;
      G.biteCam = 1.0;
      G.glitch = 0.65;
      triggerCrunchImpact('lead');
      flashStemLed('lead');
      AudioEngine.playStemCrunch('lead', true, G.combo);
      AudioEngine.playCrowdCheer(G.combo >= 4);
      spawnPopText('STREAM CRUNCH!!', G.mx, G.my, '#d4ff00', true);
    } else {
      AudioEngine.playGrazeCrunch();
      spawnPopText('EARLY RELEASE', G.mx, G.my, '#00ffff', false);
    }
    updateHUD();
  }

  function triggerBite(row, keyCode) {
    if (G.screen !== 'play' || G.paused || G.countdown > 0) return;

    if (G.inhalingTarget) releaseBite();
    G.headRow = row;

    if (G.biteLockout > 0) {
      G.headVel[2] -= 8.5;
      G.jawAngle = 0.64;
      G.jawTimer = 0.12;
      spawnPopText('DODGE', G.mx, G.my, '#00ffff', false);
      return;
    }

    const candidates = [];
    for (let i = G.targets.length - 1; i >= 0; i--) {
      const tg = G.targets[i];
      if (tg.col === 'center' && tg.row === row && !tg.reflected && Math.abs(tg.z - 0.85) < 1.50) {
        candidates.push(tg);
      }
    }

    if (candidates.length === 0) {
      G.headVel[2] -= 8.5;
      G.jawAngle = 0.64;
      G.jawTimer = 0.12;
      G.biteLockout = 0.18;
      AudioEngine.playJawSnap();
      return;
    }

    const hazardsOnly = candidates.every(tg => tg.type === 3 || tg.type === 5);
    if (hazardsOnly) {
      G.headVel[2] -= 8.5;
      spawnPopText('DODGE', G.mx, G.my, '#00ffff', false);
      if (G.teachingSegment === 'test' && candidates.some(tg => tg.type === 3)) {
        G.teachingHazardsHandled++;
      }
      return;
    }

    let tg = null;
    let nearestDz = Infinity;
    for (const candidate of candidates) {
      if (candidate.type === 3 || candidate.type === 5) continue;
      const dz = Math.abs(candidate.z - 0.85);
      if (dz < nearestDz) {
        nearestDz = dz;
        tg = candidate;
      }
    }
    if (!tg) return;

    G.headVel[2] -= (G.runUpgrades.reach || META.equippedArtifacts.overclock) ? 10.5 : 8.5;
    G.jawAngle = 0.64;
    G.jawTimer = META.equippedArtifacts.overclock ? 0.08 : 0.12;
    AudioEngine.playJawSnap();

    const { distFromBeat } = AudioEngine.getBeatInfo();
    const perfWin = G.teachingStage ? 0.18 : (META.equippedArtifacts.redpill ? 0.24 : 0.18);
    const onBeat = distFromBeat <= perfWin;

    let catchR = 0.80;
    if (!G.teachingStage) {
      if (META.equippedArtifacts.overclock) catchR *= 1.25;
      if (G.runUpgrades.reach) catchR += 0.18;
      if (META.equippedArtifacts.phalanges) catchR += 0.14;
    }
    const tightR = catchR * 0.70;

    const dxy = Math.hypot(tg.x - G.headPos[0], tg.y - G.headPos[1]);
    const isPerfect = onBeat && dxy <= tightR;

        if (tg.type === 1 && tg.holdLen > 0.25) {
          G.inhalingTarget = tg;
          G.holdKeyCode = keyCode || null;
          if (tg.holdTailZ !== undefined) {
            tg.holdLen = Math.max(0.05, tg.holdTailZ - tg.z);
          }
          G.inhaleTick = 0;
          G.jawAngle = 0.96;
          flashStemLed('lead');
          AudioEngine.startInhaleTone(tg.noteFreq);
          spawnPopText('INHALE!!', G.mx, G.my, '#00ffff', false);
          return;
        }

        if (tg.type === 4) {
          G.targets.splice(G.targets.indexOf(tg), 1);
          const dmg = isPerfect ? 2 : 1;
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
            G.score += 400 * G.combo;
            triggerCrunchImpact('boss');
            AudioEngine.playPerfectCrunch(G.combo);
            AudioEngine.playCrowdCheer(true);
            spawnPopText('RED PILLED!!', G.mx, G.my, '#d4ff00', true);
          } else {
            G.score += Math.round(120 * G.combo);
            AudioEngine.playGrazeCrunch();
            spawnPopText('GRAZE', G.mx, G.my, '#00ffff', false);
          }
          updateHUD();
          if (G.bossHp <= 0) {
            AudioEngine.playCrowdCheer(true);
            G.score += 2500 * G.loop;
            G.shards += 40;
            G.loop++;
            G.wave = 0;
            onOpenShop();
          }
          return;
        }

        if (tg.type === 2 && !isPerfect && !G.runUpgrades.titanium && tg.hp > 1) {
          tg.hp--;
          recordSongHit(false);
          tg.z -= 1.2;
          AudioEngine.playGrazeCrunch();
          spawnPopText('ARMORED!', G.mx, G.my, '#ffd700', false);
          G.glitch = 0.35;
          updateHUD();
          return;
        }

        G.targets.splice(G.targets.indexOf(tg), 1);
        recordSongHit(isPerfect);
        const stem = tg.stem || 'lead';
        flashStemLed(stem);

        if (isPerfect) {
          const mult = META.equippedArtifacts.redpill ? 2.5 : 2.0;
          G.combo++;
          G.maxCombo = Math.max(G.maxCombo, G.combo);
          G.score += Math.round(100 * mult * G.combo);
          G.shards += 6;
          G.perfects++;
          G.glitch = 0.50;
          G.biteCam = 1.0;
          G.jawAngle = 1.05;
          triggerCrunchImpact(stem);
          AudioEngine.playStemCrunch(stem, true, G.combo);
          const stemCol = stem === 'bass' ? '#ff00cc' : (stem === 'brass' ? '#ffd700' : (stem === 'drum' ? '#ff8800' : '#d4ff00'));
          const stemTag = stem === 'bass' ? 'BASS THUMP!' : (stem === 'brass' ? 'BRASS BLAST!' : (stem === 'drum' ? 'SNARE CRACK!' : CHEER_WORDS[Math.floor(Math.random() * CHEER_WORDS.length)]));
          spawnPopText(stemTag, G.mx, G.my, stemCol, G.combo >= 4);
          if (G.combo % 3 === 0 || G.combo >= 5) AudioEngine.playCrowdCheer(G.combo >= 6);

          if (G.runUpgrades.ribring) {
            G.shockTime = 0.0;
            for (let j = G.targets.length - 1; j >= 0; j--) {
              const ot = G.targets[j];
              if ((ot.type === 1 || ot.type === 6 || ot.type === 7) && ot.holdLen <= 0 && ot.z > -4.0) {
                G.targets.splice(j, 1);
                G.score += 100 * G.combo;
                G.shards += 3;
              }
            }
          }
        } else {
          G.score += Math.round(60 * G.combo);
          G.shards += 3;
          G.glitch = 0.18;
          AudioEngine.playStemCrunch(stem, false, G.combo);
          spawnPopText('GRAZE', G.mx, G.my, '#00ffff', false);
        }
        updateHUD();
        return;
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
    const perfWin = G.teachingStage ? 0.18 : (META.equippedArtifacts.redpill ? 0.24 : 0.18);
    const onBeat = distFromBeat <= perfWin;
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
      if (G.teachingSegment === 'test') G.teachingHazardsHandled++;
      G.score += 150 * G.combo;
      G.shards += 5;
      if (onBeat) {
        G.combo++;
        G.maxCombo = Math.max(G.maxCombo, G.combo);
        G.perfects++;
      }
      G.hitStop = 0.032;
      G.shakeX = isLeft ? -2.4 : 2.4;
      G.glitch = 0.42;
      AudioEngine.playParrySlap(onBeat);
      spawnPopText(closest.type === 5 ? 'NO SLEEP!!' : 'PARRY!!', isLeft ? -0.45 : 0.45, 0, '#00ffff', onBeat);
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
      G.score += Math.round(100 * mult * G.combo);
      G.shards += 6;
      G.perfects++;
    } else {
      G.score += Math.round(60 * G.combo);
      G.shards += 3;
    }
    AudioEngine.playStemCrunch(stem, onBeat, G.combo);
    AudioEngine.playParrySlap(onBeat);
    const stemColor = stem === 'bass' ? '#ff00cc' : (stem === 'drum' ? '#ff8800' : '#00ffff');
    const stemLabel = stem === 'bass' ? 'BASS THUMP!' : (stem === 'drum' ? 'SNARE CRACK!' : 'SMASH!!');
    spawnPopText(onBeat ? stemLabel : 'GRAZE', isLeft ? -0.45 : 0.45, 0, onBeat ? stemColor : '#00ffff', onBeat);
    updateHUD();
  }

  function updateTargets(simDt) {
    G.biteLockout = Math.max(0, G.biteLockout - simDt);
    if (G.inhalingTarget) {
      const itg = G.inhalingTarget;
      itg.z = G.headPos[2] - 0.15;
      itg.holdLen -= itg.vz * simDt;
      const prog = itg.origHoldLen > 0 ? Math.max(0, Math.min(1, 1.0 - itg.holdLen / itg.origHoldLen)) : 0;
      AudioEngine.bendInhaleTone(prog);
      G.inhaleTick += simDt;
      if (G.inhaleTick >= 0.10) {
        G.inhaleTick = 0;
        G.score += 18 * G.combo;
        G.shards += 1;
        flashStemLed('lead');
        updateHUD();
      }
      if (itg.holdLen <= 0.05) releaseBite();
    }

    let lockedTarget = null;
    let lockedDist = 99;

    for (let i = G.targets.length - 1; i >= 0; i--) {
      const tg = G.targets[i];
      if (tg !== G.inhalingTarget) tg.z += tg.vz * simDt;
      const dxy = Math.hypot(tg.x - G.headPos[0], tg.y - G.headPos[1]);
      if (tg.reflected) {
        if (G.bossActive && tg.type === 5 && tg.z <= G.bossPos[2] + 1.4) {
          G.targets.splice(i, 1);
          G.bossHp -= 1;
          G.bossFlash = 1.0;
          G.shockTime = 0.0;
          G.glitch = 0.65;
          AudioEngine.playPerfectCrunch(G.combo);
          spawnPopText('COUNTERED!!', G.mx, G.my, '#d4ff00', true);
          updateHUD();
          if (G.bossHp <= 0) {
            AudioEngine.playCrowdCheer(true);
            G.score += 2500 * G.loop;
            G.shards += 40;
            G.loop++;
            G.wave = 0;
            onOpenShop();
          }
        } else if (tg.z < -16.0) {
          G.targets.splice(i, 1);
        }
        continue;
      }
      if (tg.col === 'center' && tg.type !== 3 && tg.type !== 5 && tg.z > -9.5 && tg.z < 1.55) {
        const scoreDist = Math.abs(tg.z - 0.85) + dxy * 2.0;
        if (scoreDist < lockedDist) {
          lockedDist = scoreDist;
          lockedTarget = tg;
        }
      }
      if (tg.z > 2.0) {
        if (tg === G.inhalingTarget) releaseBite();
        if (tg.type === 3 && tg.col === 'center' && tg.row === G.headRow) {
          if (G.mineShield > 0) {
            G.mineShield--;
            spawnPopText('HAND DEFLECT!', G.mx, G.my, '#00ffff', false);
          } else if (G.teachingNoFail) {
            G.damageFlash = 1.0;
            spawnPopText('HIT (NO PENALTY)', G.mx, G.my, '#ff2244', true);
          } else {
            takeDamage('MINE HIT!');
          }
        } else if (tg.type === 3 && (tg.col === 'left' || tg.col === 'right')) {
          if (G.teachingNoFail) {
            G.damageFlash = 1.0;
            spawnPopText('HIT (NO PENALTY)', G.mx, G.my, '#ff2244', true);
          } else {
            takeDamage('MINE HIT!');
          }
        } else if (tg.type === 4) {
          takeDamage('MISSED RED PILL!');
        } else if (tg.type === 5) {
          G.score += 50 * G.combo;
          updateHUD();
        } else if (tg.type === 1 || tg.type === 2 || tg.type === 6 || tg.type === 7) {
          G.combo = 1;
          G.songMisses++;
          if (G.teachingSegment === 'test') G.teachingTestMisses++;
          G.missStreak++;
          AudioEngine.muffleStem(tg.stem || 'lead');
          if (G.teachingNoFail) {
            spawnPopText('MISS', G.mx, G.my, '#ff2244', false);
          } else if (G.missStreak >= G.maxMissesBeforeCrack) {
            G.missStreak = 0;
            takeDamage('SIGNAL LOST!');
            if (G.hp <= 0) {
              G.targets.splice(i, 1);
              return lockedTarget;
            }
          } else {
            spawnPopText('MISS (' + G.missStreak + '/' + G.maxMissesBeforeCrack + ')', G.mx, G.my, '#ff2244', false);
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