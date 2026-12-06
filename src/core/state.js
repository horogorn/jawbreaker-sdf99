import { mulberry32 } from './rng.js';

export const G = {
  screen: 'menu',
  mode: 0,
  useDailySeed: false,
  runRng: mulberry32(1337),
  gameMode: 'story',
  activeNodeId: null,
  shopPurchasesLeft: 1,

  score: 0,
  combo: 1,
  maxCombo: 1,
  perfects: 0,
  songHits: 0,
  songPerfects: 0,
  songMisses: 0,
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
  mineShield: 0,

  mx: 0,
  my: 0,
  headRow: 1,
  headPos: [0, 0, 0.85],
  headVel: [0, 0, 0],
  headRot: [0, 0],
  spinePos: [0, -0.34, 1.07],
  spineVel: [0, 0, 0],
  ribPos: [0, -0.76, 1.25],
  ribVel: [0, 0, 0],
  jawAngle: 0.06,
  jawTimer: 0,
  handCurl: 0.45,
  handTilt: 0.0,
  handLPos: [-0.62, -0.45, 0.95],
  handLVel: [0, 0, 0],
  handRPos: [0.62, -0.45, 0.95],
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

export function computeSongRating(hits, perfects, misses) {
  const total = hits + misses;
  const acc = total > 0 ? Math.round((hits / total) * 100) : 100;
  const perfRatio = total > 0 ? (perfects / total) : 1.0;
  const stars = acc >= 92 && perfRatio >= 0.55 ? 3 : (acc >= 75 ? 2 : 1);
  return { stars, acc };
}