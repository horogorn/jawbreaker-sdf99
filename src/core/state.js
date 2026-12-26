import { mulberry32 } from './rng.js';
import { getActiveCharacter, getActiveCompanion, getChapterIdol, getIdolSyncLevel } from './storage.js';

export const G = {
  screen: 'menu',
  mode: 0,
  envMode: 'tunnel', // 'tunnel' | 'construct' (Matrix Training Room for Marathon)
  useDailySeed: false,
  runRng: mulberry32(1337),
  gameMode: 'story',
  activeNodeId: null,
  activeDuelId: null,
  activeChapter: 1,
  activeArchId: 'msr_tokyo',
  isTutorialLevel: false,
  shopPurchasesLeft: 1,

  score: 0,
  combo: 1,
  maxCombo: 1,
  perfects: 0,
  streak: 0,
  feverActive: false,
  feverTimer: 0,
  feverDuration: 10.0,
  songHits: 0,
  songPerfects: 0,
  songMisses: 0,
  songLoveCaught: 0,
  missStreak: 0,
  maxMissesBeforeCrack: 3,
  lastWaveStars: 0,
  lastWaveAcc: 0,
  hp: 3,
  maxHp: 3,
  shards: 0,
  wave: 1,
  loop: 1,
  runUpgrades: {},
  duelBonuses: {},
  mineShield: 0,

  mx: 0,
  my: 0,
  headRow: 1, // horizontal lane anchor index (0=left-mid, 1=center, 2=right-mid)
  primeHead: 1, // golden boosted skull lane when at 3 heads
  headPos: [0, 0, 0.85],
  headVel: [0, 0, 0],
  headRot: [0, 0],
  extraHeadPos: [
    [-0.36, 0, 0.85],
    [ 0.00, 0, 0.85],
    [ 0.36, 0, 0.85]
  ],
  extraHeadVel: [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0]
  ],
  jawAngles: [0.06, 0.06, 0.06],
  jawTimers: [0, 0, 0],
  spinePos: [0, -0.34, 1.07],
  spineVel: [0, 0, 0],
  ribPos: [0, -0.76, 1.25],
  ribVel: [0, 0, 0],
  jawAngle: 0.06,
  jawTimer: 0,
  handCurl: 0.45,
  handTilt: 0.0,
  handLPos: [-0.82, -0.35, 0.95],
  handLVel: [0, 0, 0],
  handRPos: [0.82, -0.35, 0.95],
  handRVel: [0, 0, 0],
  slapTimerL: 0,
  slapCooldownL: 0,
  slapTimerR: 0,
  slapCooldownR: 0,
  paused: false,
  countdown: 0,
  countdownMode: null,

  glitch: 0,
  shockTime: 9.0,
  biteCam: 0,
  hitStop: 0,
  shakeX: 0,
  shakeY: 0,
  damageFlash: 0,
  beatPulse: 0,
  targets: [],
  inhalingTarget: null,
  inhaleTick: 0,
  stemFlash: { lead: 0, bass: 0, brass: 0, drum: 0 },

  bossActive: false,
  bossHp: 14,
  bossMaxHp: 14,
  bossPos: [0, 0.25, -7.8],
  bossHandL: [-1.55, -0.3, -6.6],
  bossHandR: [ 1.55, -0.3, -6.6],
  bossFlash: 0,
  bossPhase2: false
};

export function getHeadCount() {
  if (G.runUpgrades.triHead) return 3;
  if (G.runUpgrades.twinHead) return 2;
  return 1;
}

export function getOccupiedHeadCols() {
  const count = getHeadCount();
  if (count >= 3) return [0, 1, 2];
  if (count === 2) {
    const start = Math.max(0, Math.min(1, G.headRow | 0));
    return [start, start + 1];
  }
  return [Math.max(0, Math.min(2, G.headRow | 0))];
}

export function getFeverThreshold() {
  let th = G.runUpgrades.feverCap ? 12 : 16;
  if (getActiveCompanion().id === 'golddisc') th -= 2;
  const idol = getChapterIdol(G.activeChapter);
  if (idol.id === 'empress00' && getIdolSyncLevel(idol.id) >= 4) th -= 1;
  return Math.max(8, th);
}

export function getScoreMultiplier() {
  let mult = 1.0;
  const idol = getChapterIdol(G.activeChapter);
  const syncLv = getIdolSyncLevel(idol.id);
  const syncBonus = Math.max(0, syncLv - 1);
  if (G.feverActive) {
    mult *= 2.0;
    if (getActiveCharacter().id === 'nyx') mult *= 1.15;
    if (idol.id === 'kikidx' && syncBonus > 0) mult *= (1 + syncBonus * 0.05);
  }
  if (idol.id === 'mira99' && syncBonus > 0) mult *= (1 + syncBonus * 0.04);
  if (idol.id === 'empress00' && syncBonus > 0) mult *= (1 + syncBonus * 0.05);
  if (G.runUpgrades.cursedOverclock) mult *= 1.3;
  if (G.duelBonuses.cypher_steak) mult *= 1.2;
  if (getActiveCompanion().id === 'boomcat') mult *= 1.12;
  return mult;
}

export function getMaxMisses() {
  return G.runUpgrades.cursedOverclock ? 2 : 3;
}

export function computeSongRating(hits, perfects, misses) {
  const total = hits + misses;
  const acc = total > 0 ? Math.round((hits / total) * 100) : 100;
  const perfRatio = total > 0 ? (perfects / total) : 1.0;
  const stars = acc >= 92 && perfRatio >= 0.55 ? 3 : (acc >= 75 ? 2 : 1);
  return { stars, acc };
}