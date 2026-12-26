import { DUEL_BONUSES, DUEL_RIVALS } from '../core/constants.js';
import { getActiveCharacter, getChapterIdol, getIdolPose, META } from '../core/storage.js';
import { cyrb128, mulberry32 } from '../core/rng.js';
import { G, getHeadCount } from '../core/state.js';
import { getInputMode, getPromptLabels } from '../core/input.js';
import { MultiplayerClient } from '../core/platform.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { drawCharacterMini } from '../ui/icons.js';

const W = 240;
const H = 160;
const STRIKE_Y = 132;
const SPAWN_Y = 66;
const TRAVEL_BEATS = 3.0;

const LANE_COLORS = ['#b44dff', '#d4ff00', '#00ffff'];

const PLAYER_LANE_X = [24, 58, 92];
const RIVAL_LANE_X = [148, 182, 216];

export function createDuel2D(canvas, { onFinish }) {
  const ctx = canvas.getContext('2d');
  let active = false;
  let rival = DUEL_RIVALS.tank;
  let rng = mulberry32(1);
  let voltage = 50; // 0 = Rival KO, 100 = Player KO
  let barCount = 0;
  let totalBeats = 64;
  let currentBeat = 0;
  let elapsed = 0;
  let playerCombo = 0;
  let playerHits = 0;
  let playerPerfects = 0;
  let playerMisses = 0;
  let rivalCombo = 0;
  let rivalStunBeats = 0;
  let rivalHitFlash = 0;
  let playerHitFlash = 0;
  let shake = 0;
  let banterText = '';
  let banterTimer = 0;
  let notes = []; // { side:'p'|'r', lane:0..2, kind:'norm'|'gold'|'static', y, vy, alive, id }
  let sparks = []; // { x, y, vx, vy, col, life }
  let bolts = []; // { x1, y1, x2, y2, col, life }
  let pops = []; // { text, x, y, col, life }
  let nextPairId = 1;
  let ended = false;
  let endTimer = 0;
  let endWon = false;
  let laneFlash = [0, 0, 0];
  let rivalLaneFlash = [0, 0, 0];
  let online = false;
  let roomCode = null;
  let roomSlot = null;
  let pendingPush = 0;
  let totalPush = 0;
  let totalStunOut = 0;
  let lastOppStunSeen = 0;
  let syncTimer = 0;
  let syncInFlight = false;
  let cameoTimer = 0;
  let cameoText = '';
  let cameoImg = null;
  let cameoIdol = null;

  function triggerIdolCameo(customText) {
    cameoIdol = getChapterIdol(G.activeChapter);
    const src = getIdolPose(cameoIdol, 'hype');
    if (cameoIdol && src && (!cameoImg || cameoImg.datasetSrc !== src)) {
      cameoImg = new Image();
      cameoImg.datasetSrc = src;
      cameoImg.src = src;
    }
    cameoText = customText || cameoIdol.duelCheer || 'NICE HIT!!';
    cameoTimer = 2.0;
  }

  function addPop(text, x, y, col) {
    pops.push({ text, x, y, col, life: 0.72 });
  }

  function addBurst(x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 55;
      sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, col, life: 0.35 + Math.random() * 0.2 });
    }
  }

  function setBanter(text, dur = 2.6) {
    banterText = text;
    banterTimer = dur;
  }

  function finishDuel(won) {
    if (ended) return;
    ended = true;
    endWon = won;
    endTimer = 2.2;
    AudioEngine.playDuelKo(won);
    setBanter(won ? rival.winLine : rival.loseLine, 3.5);
    if (won) triggerIdolCameo('K.O.!! THAT\'S MY DJ!!');
    addPop(won ? 'SIGNAL K.O.!!' : 'SIGNAL LOST', 120, 82, won ? '#d4ff00' : '#ff2244');
    shake = 5.0;
  }

  function start(rivalId) {
    online = false;
    roomCode = null;
    roomSlot = null;
    rival = DUEL_RIVALS[rivalId] || DUEL_RIVALS.tank;
    rng = mulberry32(cyrb128(rival.seed)[0]);
    active = true;
    ended = false;
    endTimer = 0;
    voltage = 50;
    barCount = 0;
    currentBeat = 0;
    totalBeats = rival.bars * 4;
    elapsed = 0;
    playerCombo = 0;
    playerHits = 0;
    playerPerfects = 0;
    playerMisses = 0;
    rivalCombo = 0;
    rivalStunBeats = 0;
    rivalHitFlash = 0;
    playerHitFlash = 0;
    shake = 0;
    notes = [];
    sparks = [];
    bolts = [];
    pops = [];
    laneFlash = [0, 0, 0];
    rivalLaneFlash = [0, 0, 0];
    setBanter(rival.introLine, 3.0);

    AudioEngine.generateFromSeed(rng, rival.seed);
    AudioEngine.setBpm(rival.bpm);
    AudioEngine.setBossMode(true, rival.id === 'cypher');
    AudioEngine.start();
  }

  function startOnline(code, slot, opponentName, seed) {
    start('cypher');
    online = true;
    roomCode = code;
    roomSlot = slot;
    pendingPush = 0;
    totalPush = 0;
    totalStunOut = 0;
    lastOppStunSeen = 0;
    syncTimer = 0;
    rival = {
      ...DUEL_RIVALS.cypher,
      name: (opponentName || 'OPPONENT').slice(0, 7),
      seed: seed || `PVP-${code}`,
      bpm: 144,
      bars: 20,
      introLine: `LIVE PVP ROOM ${code} // FIGHT!`,
      winLine: 'PVP K.O.!! YOU OWN THE SIGNAL!',
      loseLine: 'OUT-GROOVED! REMATCH?'
    };
    totalBeats = rival.bars * 4;
    rng = mulberry32(cyrb128(rival.seed)[0]);
    setBanter(rival.introLine, 3.2);
    AudioEngine.generateFromSeed(rng, rival.seed, 'shibuya_funk');
    AudioEngine.setBpm(144);
    AudioEngine.setBossMode(false, false);
    AudioEngine.start();
  }

  function stop() {
    if (online && roomCode) {
      MultiplayerClient.leaveRoom(roomCode);
    }
    online = false;
    roomCode = null;
    active = false;
    notes = [];
  }

  function onBeat(beatNum) {
    if (!active || ended) return;
    currentBeat = beatNum;
    barCount = Math.floor(beatNum / 4) + 1;
    if (rivalStunBeats > 0) rivalStunBeats--;

    if (beatNum >= totalBeats) {
      finishDuel(voltage >= 50);
      return;
    }

    const bpm = AudioEngine.getBeatInfo().bpm || rival.bpm;
    const secPerBeat = 60.0 / bpm;
    const vy = (STRIKE_Y - SPAWN_Y) / (TRAVEL_BEATS * secPerBeat);

    const lane = Math.floor(rng() * 3);
    const isGold = beatNum > 3 && beatNum % 4 === 0 && rng() < 0.7;
    const pairId = nextPairId++;

    // Player note
    notes.push({ side: 'p', lane, kind: isGold ? 'gold' : 'norm', y: SPAWN_Y, vy, alive: true, pairId });
    // Rival note
    if (rivalStunBeats <= 0) {
      notes.push({ side: 'r', lane, kind: isGold ? 'gold' : 'norm', y: SPAWN_Y, vy, alive: true, pairId });
    }

    // Extra rival harmony note in later bars for fun tension
    if (beatNum >= 24 && beatNum % 2 === 1 && rng() < 0.45) {
      const altLane = (lane + 1 + Math.floor(rng() * 2)) % 3;
      notes.push({ side: 'p', lane: altLane, kind: 'norm', y: SPAWN_Y, vy, alive: true, pairId: 0 });
    }

    // Occasional Rival Blue Static sent to your track
    if (beatNum >= 6 && beatNum % 6 === 2 && rivalStunBeats <= 0 && rng() < rival.staticRate + 0.35) {
      const sLane = Math.floor(rng() * 3);
      notes.push({ side: 'p', lane: sLane, kind: 'static', y: SPAWN_Y - 12, vy: vy * 0.94, alive: true, pairId: 0 });
      bolts.push({ x1: 182, y1: 42, x2: PLAYER_LANE_X[sLane], y2: SPAWN_Y, col: '#3388ff', life: 0.25 });
      addPop('STATIC!', PLAYER_LANE_X[sLane], 74, '#3388ff');
    }
  }

  function triggerLane(lane) {
    if (!active || ended || lane < 0 || lane > 2) return;
    laneFlash[lane] = 0.16;

    // Find closest active player note in this lane near STRIKE_Y
    let best = null;
    let bestDist = 26;
    for (const n of notes) {
      if (!n.alive || n.side !== 'p' || n.lane !== lane) continue;
      const d = Math.abs(n.y - STRIKE_Y);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }

    const px = PLAYER_LANE_X[lane];
    if (!best) {
      AudioEngine.playGrazeCrunch();
      voltage = Math.max(0, voltage - 1.2);
      return;
    }

    best.alive = false;
    const isPerfect = bestDist <= 11;
    playerHits++;
    if (isPerfect) playerPerfects++;
    playerCombo++;

    if (best.kind === 'static') {
      const push = isPerfect ? 9.5 : 5.5;
      voltage = Math.min(100, voltage + push);
      if (online) { totalPush += push; totalStunOut += 1; }
      rivalStunBeats = isPerfect ? 3 : 2;
      rivalHitFlash = 1.0;
      shake = 3.2;
      AudioEngine.playDuelReflect();
      AudioEngine.playDuelStun();
      bolts.push({ x1: px, y1: STRIKE_Y, x2: 182, y2: 40, col: '#00ffff', life: 0.3 });
      addBurst(px, STRIKE_Y, '#00ffff', 10);
      addPop('REFLECT!!', px, STRIKE_Y - 16, '#00ffff');
      setBanter('GAAAH! SIGNAL STUNNED!', 1.8);
      triggerIdolCameo(getChapterIdol(G.activeChapter).duelCheer);
    } else if (best.kind === 'gold') {
      const partner = notes.find(o => o.alive && o.side === 'r' && o.pairId === best.pairId);
      if (partner) partner.alive = false;
      const push = (isPerfect ? 7.5 : 4.5) + Math.min(3.5, playerCombo * 0.25);
      voltage = Math.min(100, voltage + push);
      if (online) totalPush += push;
      rivalHitFlash = 0.7;
      shake = 2.6;
      AudioEngine.playPerfectCrunch(playerCombo);
      bolts.push({ x1: px, y1: STRIKE_Y, x2: RIVAL_LANE_X[lane], y2: 48, col: '#ffd700', life: 0.28 });
      addBurst(px, STRIKE_Y, '#ffd700', 10);
      addPop(isPerfect ? 'STEAL!!' : 'GRAB!', px, STRIKE_Y - 16, '#ffd700');
      if (isPerfect) triggerIdolCameo(getChapterIdol(G.activeChapter).feverCall);
    } else {
      const push = (isPerfect ? 3.8 : 2.1) + Math.min(2.2, playerCombo * 0.16);
      voltage = Math.min(100, voltage + push);
      if (online) totalPush += push;
      AudioEngine.playStemCrunch(lane === 0 ? 'bass' : (lane === 2 ? 'drum' : 'lead'), isPerfect, playerCombo);
      addBurst(px, STRIKE_Y, LANE_COLORS[lane], isPerfect ? 7 : 4);
      addPop(isPerfect ? 'PERF!' : 'GOOD', px, STRIKE_Y - 14, isPerfect ? '#d4ff00' : '#00ffff');
    }

    if (voltage >= 100) finishDuel(true);
  }

  function handleKey(e) {
    if (!active || ended) return false;
    if (e.repeat) return false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') { e.preventDefault(); triggerLane(0); return true; }
    if (e.code === 'KeyS' || e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); triggerLane(1); return true; }
    if (e.code === 'KeyD' || e.code === 'ArrowRight') { e.preventDefault(); triggerLane(2); return true; }
    return false;
  }

  function handlePointer(clientX) {
    if (!active || ended) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    if (x < 40) triggerLane(0);
    else if (x < 76) triggerLane(1);
    else if (x < 120) triggerLane(2);
  }

  function drawReaperPortrait(x, y, flash, heads, t) {
    const ch = getActiveCharacter();
    const bob = Math.round(Math.sin(t * 6) * 1);
    const activeChar = flash > 0.1 ? { ...ch, color: '#ff2244', color2: '#ffffff' } : ch;
    const jaw = Math.abs(Math.sin(t * 8)) * 0.28;
    if (heads >= 3) {
      drawCharacterMini(ctx, activeChar, x - 13, y + 3 + bob, 0.48, jaw, t);
      drawCharacterMini(ctx, activeChar, x + 13, y + 3 + bob, 0.48, jaw, t);
      drawCharacterMini(ctx, { ...activeChar, color: '#ffd700', color2: '#ff8800' }, x, y - 3 + bob, 0.56, jaw, t);
    } else if (heads === 2) {
      drawCharacterMini(ctx, activeChar, x - 9, y + bob, 0.52, jaw, t);
      drawCharacterMini(ctx, activeChar, x + 9, y + bob, 0.52, jaw, t);
    } else {
      drawCharacterMini(ctx, activeChar, x, y + bob, 0.62, jaw, t);
    }
  }

  function drawRivalPortrait(x, y, t) {
    const stunned = rivalStunBeats > 0;
    const bob = stunned ? Math.round(Math.sin(t * 30) * 2) : Math.round(Math.cos(t * 5) * 1);
    const isStatic = rival.id === 'cypher';
    // Deck jacket shoulders
    ctx.fillStyle = isStatic ? '#1e0e26' : '#0f1f18';
    ctx.fillRect(x - 14, y + 6 + bob, 28, 12);
    ctx.fillStyle = rival.accent;
    ctx.fillRect(x - 14, y + 6 + bob, 4, 2);
    ctx.fillRect(x + 10, y + 6 + bob, 4, 2);
    // Head & headphones / antenna
    ctx.fillStyle = rivalHitFlash > 0.1 ? '#ffffff' : (isStatic ? '#2a1638' : '#182c26');
    ctx.fillRect(x - 8, y - 9 + bob, 16, 15);
    // Headphones / Pirate broadcast earcups
    ctx.fillStyle = rival.accent2;
    ctx.fillRect(x - 11, y - 5 + bob, 3, 8);
    ctx.fillRect(x + 8, y - 5 + bob, 3, 8);
    ctx.fillRect(x - 8, y - 11 + bob, 16, 2);
    if (isStatic) {
      // Broadcast antenna
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(x + 5, y - 18 + bob, 1, 7);
      ctx.fillStyle = Math.floor(t * 8) % 2 === 0 ? '#ff00aa' : '#fff';
      ctx.fillRect(x + 4, y - 20 + bob, 3, 2);
    }
    // Visor / Stun X eyes
    if (stunned) {
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(x - 6, y - 4 + bob, 4, 2);
      ctx.fillRect(x + 2, y - 4 + bob, 4, 2);
    } else {
      ctx.fillStyle = '#050808';
      ctx.fillRect(x - 7, y - 5 + bob, 14, 5);
      ctx.fillStyle = rival.accent;
      const barW = 2 + (Math.floor(t * 10) % 4);
      ctx.fillRect(x - 6, y - 3 + bob, barW, 2);
      ctx.fillRect(x + 2, y - 3 + bob, 5 - (barW % 3), 2);
    }
    // VU meter mouth
    ctx.fillStyle = rival.accent2;
    ctx.fillRect(x - 4, y + 2 + bob, 8, stunned ? 3 : 1);
    // Name tag
    ctx.fillStyle = rival.accent;
    ctx.font = 'bold 6px monospace';
    ctx.fillText(rival.name, x - 18, y - 13);
  }

  function render(dt) {
    if (!active) return;
    elapsed += dt;
    rivalHitFlash = Math.max(0, rivalHitFlash - dt * 3.5);
    playerHitFlash = Math.max(0, playerHitFlash - dt * 3.5);
    shake = Math.max(0, shake - dt * 14.0);
    banterTimer = Math.max(0, banterTimer - dt);
    cameoTimer = Math.max(0, cameoTimer - dt);
    for (let i = 0; i < 3; i++) {
      laneFlash[i] = Math.max(0, laneFlash[i] - dt);
      rivalLaneFlash[i] = Math.max(0, rivalLaneFlash[i] - dt);
    }

    if (ended) {
      endTimer -= dt;
      if (endTimer <= 0) {
        active = false;
        AudioEngine.stop();
        onFinish({
          won: endWon,
          rival,
          bonus: endWon ? DUEL_BONUSES[rival.bonusId] : null,
          voltage: Math.round(voltage),
          hits: playerHits,
          perfects: playerPerfects,
          misses: playerMisses
        });
        return;
      }
    }

    // Update falling notes
    if (!ended) {
      for (const n of notes) {
        if (!n.alive) continue;
        n.y += n.vy * dt;

        if (n.side === 'r' && n.y >= STRIKE_Y - 2) {
          n.alive = false;
          if (online) continue; // In online PvP, opponent voltage is driven by real server sync!
          if (rivalStunBeats > 0) continue;
          const hit = rng() < rival.accuracy;
          rivalLaneFlash[n.lane] = 0.14;
          if (hit) {
            rivalCombo++;
            const pull = (n.kind === 'gold' ? 5.8 : 2.8) + Math.min(1.6, rivalCombo * 0.1);
            voltage = Math.max(0, voltage - pull);
            if (n.kind === 'gold') {
              const pPartner = notes.find(o => o.alive && o.side === 'p' && o.pairId === n.pairId);
              if (pPartner) pPartner.alive = false;
              addBurst(RIVAL_LANE_X[n.lane], STRIKE_Y, '#ffd700', 5);
            }
            if (voltage <= 0) finishDuel(false);
          } else {
            rivalCombo = 0;
          }
          continue;
        }

        if (n.side === 'p' && n.y > STRIKE_Y + 18) {
          n.alive = false;
          playerCombo = 0;
          playerMisses++;
          playerHitFlash = 0.7;
          voltage = Math.max(0, voltage - (n.kind === 'static' ? 6.0 : 3.2));
          addPop(n.kind === 'static' ? 'ZAPPED!' : 'MISS', PLAYER_LANE_X[n.lane], STRIKE_Y - 10, '#ff2244');
          if (voltage <= 0) finishDuel(false);
        }
      }
      notes = notes.filter(n => n.alive);
    }

    // Online PvP voltage & stun synchronization (~160ms)
    if (online && roomCode && roomSlot && !syncInFlight) {
      syncTimer += dt;
      if (syncTimer >= 0.16) {
        syncTimer = 0;
        syncInFlight = true;
        MultiplayerClient.syncRoom(roomCode, {
          slot: roomSlot,
          push: totalPush,
          combo: playerCombo,
          stunOut: totalStunOut,
          finished: ended
        }).then(data => {
          syncInFlight = false;
          const room = data?.room;
          if (!room || !active) return;
          const me = room[roomSlot];
          const opp = roomSlot === 'p1' ? room.p2 : room.p1;
          if (me && typeof me.hp === 'number') {
            voltage = Math.max(0, Math.min(100, me.hp));
          }
          if (opp) {
            if (opp.name) rival.name = opp.name.slice(0, 7);
            if ((opp.stunOut || 0) > lastOppStunSeen) {
              lastOppStunSeen = opp.stunOut;
              playerHitFlash = 1.0;
              shake = 3.0;
              addPop('JAMMED!', 58, 72, '#3388ff');
            }
          }
          if (room.status === 'finished' && !ended) {
            finishDuel(voltage >= 50);
          }
        }).catch(() => { syncInFlight = false; });
      }
    }

    // Update sparks, bolts & pops
    sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; });
    sparks = sparks.filter(s => s.life > 0);
    bolts.forEach(b => { b.life -= dt; });
    bolts = bolts.filter(b => b.life > 0);
    pops.forEach(p => { p.y -= 18 * dt; p.life -= dt; });
    pops = pops.filter(p => p.life > 0);

    // Draw scene
    const sx = shake > 0.1 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0.1 ? (Math.random() - 0.5) * shake : 0;
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));

    // Background CRT Terminal
    ctx.fillStyle = '#04080a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#081414';
    for (let y = 26; y < H; y += 8) ctx.fillRect(0, y, W, 1);

    // Top Voltage Tug-of-War Bar
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, 24);
    ctx.strokeStyle = '#00ffff';
    ctx.strokeRect(1.5, 1.5, W - 3, 21);

    const barX = 48;
    const barY = 7;
    const barW = 144;
    const barH = 10;
    ctx.fillStyle = '#1f0612';
    ctx.fillRect(barX, barY, barW, barH);
    const fillW = Math.round((voltage / 100) * barW);
    ctx.fillStyle = voltage >= 50 ? '#d4ff00' : '#ff00aa';
    ctx.fillRect(barX, barY, fillW, barH);
    // Center tick
    ctx.fillStyle = '#fff';
    ctx.fillRect(barX + barW / 2 - 1, barY - 2, 2, barH + 4);
    // Live spark cursor
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(barX + fillW - 2, barY - 2, 4, barH + 4);

    const ch = getActiveCharacter();
    ctx.fillStyle = ch.color || '#d4ff00';
    ctx.font = 'bold 7px monospace';
    ctx.fillText(ch.name.slice(0, 7), 6, 15);
    ctx.fillStyle = rival.accent;
    ctx.fillText(rival.name.slice(0, 7), 196, 15);

    ctx.fillStyle = '#7aa';
    ctx.font = 'bold 6px monospace';
    ctx.fillText(`BAR ${String(Math.min(rival.bars, barCount)).padStart(2, '0')}/${rival.bars}`, 98, 32);

    // Portraits
    drawReaperPortrait(58, 44, playerHitFlash, getHeadCount(), elapsed);
    drawRivalPortrait(182, 44, elapsed);

    // Track lane guides with live Keyboard / Xbox Gamepad labels!
    const L = getPromptLabels();
    const laneKeys = [L.lane0, L.lane1, L.lane2];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = laneFlash[i] > 0 ? '#1c3a32' : '#0a1414';
      ctx.fillRect(PLAYER_LANE_X[i] - 12, SPAWN_Y, 24, STRIKE_Y - SPAWN_Y + 6);
      ctx.fillStyle = LANE_COLORS[i];
      ctx.fillRect(PLAYER_LANE_X[i] - 12, STRIKE_Y, 24, laneFlash[i] > 0 ? 5 : 2);
      ctx.font = 'bold 6px monospace';
      ctx.fillText(laneKeys[i], PLAYER_LANE_X[i] - 2, STRIKE_Y + 12);

      ctx.fillStyle = rivalLaneFlash[i] > 0 ? '#2c1020' : '#0e0a12';
      ctx.fillRect(RIVAL_LANE_X[i] - 12, SPAWN_Y, 24, STRIKE_Y - SPAWN_Y + 6);
      ctx.fillStyle = rival.accent;
      ctx.fillRect(RIVAL_LANE_X[i] - 12, STRIKE_Y, 24, rivalLaneFlash[i] > 0 ? 5 : 2);
    }

    // Center divider wire
    ctx.fillStyle = (Math.floor(elapsed * 12) % 2 === 0) ? '#00ffff' : '#ff00aa';
    ctx.fillRect(119, 24, 2, H - 40);

    // Falling Y2K cel-shaded notes
    for (const n of notes) {
      const x = n.side === 'p' ? PLAYER_LANE_X[n.lane] : RIVAL_LANE_X[n.lane];
      const y = Math.round(n.y);
      const near = Math.abs(y - STRIKE_Y) < 12;
      if (n.kind === 'gold') {
        // Bold Gold Diamond Steal Disc
        ctx.fillStyle = '#090914';
        ctx.fillRect(x - 10, y - 5, 20, 10);
        ctx.fillStyle = near ? '#ffffff' : '#ffd700';
        ctx.fillRect(x - 9, y - 4, 18, 8);
        ctx.fillStyle = '#ff6600';
        ctx.fillRect(x - 9, y + 1, 18, 3);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - 6, y - 3, 6, 2);
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else if (n.kind === 'static') {
        // Hazard Blue Static Jammer Chip
        ctx.fillStyle = '#090914';
        ctx.fillRect(x - 11, y - 5, 22, 10);
        ctx.fillStyle = (Math.floor(elapsed * 18) % 2 === 0) ? '#3388ff' : '#00d8ff';
        ctx.fillRect(x - 10, y - 4, 20, 8);
        ctx.fillStyle = '#090914';
        ctx.fillRect(x - 6, y - 1, 12, 2);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - 8, y - 3, 4, 2);
        ctx.fillRect(x + 4, y + 1, 4, 2);
      } else {
        // Crisp Cel-Shaded Mini CD / Beat Chip
        const nc = n.side === 'p' ? LANE_COLORS[n.lane] : rival.accent;
        ctx.fillStyle = '#090914';
        ctx.fillRect(x - 10, y - 4, 20, 8);
        ctx.fillStyle = near ? '#ffffff' : nc;
        ctx.fillRect(x - 9, y - 3, 18, 6);
        // Glossy top bevel slash
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(x - 7, y - 2, 7, 2);
        // Inner spindle bar
        ctx.fillStyle = '#090914';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }

    // Lightning bolts
    for (const b of bolts) {
      ctx.strokeStyle = b.col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2 + (Math.random() - 0.5) * 14);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }

    // Sparks
    for (const s of sparks) {
      ctx.fillStyle = s.col;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }

    // Pops
    ctx.font = 'bold 7px monospace';
    for (const p of pops) {
      ctx.fillStyle = p.col;
      ctx.fillText(p.text, Math.round(p.x - p.text.length * 2), Math.round(p.y));
    }

    // Idol Live Cameo Pop-In during high-hype moments!
    if (cameoTimer > 0 && cameoIdol) {
      const cw = 96;
      const chH = 26;
      const cx = W - cw - 2;
      const cy = H - 15 - chH - 2;
      ctx.fillStyle = 'rgba(8, 10, 22, 0.94)';
      ctx.fillRect(cx, cy, cw, chH);
      ctx.strokeStyle = cameoIdol.accent || '#ff7a00';
      ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, chH - 1);
      if (cameoImg && cameoImg.complete && cameoImg.naturalWidth > 0) {
        const sw = cameoImg.naturalWidth;
        ctx.drawImage(cameoImg, 0, 0, sw, sw * 0.9, cx + 2, cy + 2, 22, 22);
      }
      ctx.fillStyle = cameoIdol.accent || '#ff7a00';
      ctx.font = 'bold 5px monospace';
      ctx.fillText(cameoIdol.name, cx + 27, cy + 9);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 5px monospace';
      ctx.fillText(cameoText.slice(0, 14), cx + 27, cy + 19);
    }

    // Bottom Banter Strip
    ctx.fillStyle = '#000';
    ctx.fillRect(0, H - 15, W, 15);
    ctx.strokeStyle = rival.accent;
    ctx.strokeRect(0.5, H - 14.5, W - 1, 14);
    ctx.fillStyle = banterTimer > 0 ? '#fff' : '#7aa';
    ctx.font = 'bold 6px monospace';
    const padStr = getInputMode() === 'gamepad'
      ? 'PAD: [X] LEFT • [A] MID • [B] RIGHT'
      : 'KEYS: [A] LEFT • [S] MID • [D] RIGHT';
    ctx.fillText(
      banterTimer > 0 ? banterText.slice(0, 38) : padStr,
      6, H - 5
    );

    ctx.restore();
  }

  return { start, startOnline, stop, onBeat, triggerLane, handleKey, handlePointer, render, isActive: () => active, isOnline: () => online };
}
