import {
  META_KEY,
  DEFAULT_META,
  DEFAULT_STORY_SAVE,
  CHARACTERS_CATALOG,
  COMPANIONS_CATALOG,
  CHAPTER_IDOLS,
  COSMETICS_CATALOG,
  ARTIFACTS_CATALOG,
  LOVE_RANKS
} from './constants.js';

function cloneStoryDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_STORY_SAVE));
}

function loadMeta() {
  const base = JSON.parse(JSON.stringify(DEFAULT_META));
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    const rawStory = parsed.storySave || {};
    const legacyCleared = parsed.clearedNodes || {};
    const legacyStars = parsed.nodeStars || {};
    const migratedNode = rawStory.currentNodeId && String(rawStory.currentNodeId).startsWith('CH')
      ? rawStory.currentNodeId
      : 'CH1_L1';
    return {
      ...base,
      ...parsed,
      playerCallsign: (parsed.playerCallsign || 'KLX').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'KLX',
      hitSfxMode: ['tactile', 'musical', 'off'].includes(parsed.hitSfxMode) ? parsed.hitSfxMode : 'tactile',
      inputMode: ['auto', 'keyboard', 'gamepad'].includes(parsed.inputMode) ? parsed.inputMode : 'auto',
      audioOffsetMs: Number.isFinite(Number(parsed.audioOffsetMs)) ? Number(parsed.audioOffsetMs) : 0,
      demoPreview: !!parsed.demoPreview,
      nodeStars: { ...base.nodeStars, ...legacyStars },
      clearedNodes: { ...base.clearedNodes, ...legacyCleared },
      ownedCharacters: { ...base.ownedCharacters, ...(parsed.ownedCharacters || {}) },
      equippedCharacter: parsed.equippedCharacter || base.equippedCharacter,
      ownedCompanions: { ...base.ownedCompanions, ...(parsed.ownedCompanions || {}) },
      equippedCompanion: parsed.equippedCompanion || base.equippedCompanion,
      ownedDlc: { ...base.ownedDlc, ...(parsed.ownedDlc || {}) },
      unlockedIdols: { ...base.unlockedIdols, ...(parsed.unlockedIdols || {}) },
      idolAffinity: { ...base.idolAffinity, ...(parsed.idolAffinity || {}) },
      idolLove: { ...base.idolLove, ...(parsed.idolLove || {}) },
      idolPerfects: { ...base.idolPerfects, ...(parsed.idolPerfects || {}) },
      pinnedIdol: typeof parsed.pinnedIdol === 'string' ? parsed.pinnedIdol : '',
      pinnedPose: ['menu', 'blush', 'pinup', 'hype', 'coach'].includes(parsed.pinnedPose) ? parsed.pinnedPose : 'menu',
      devMode: !!parsed.devMode,
      ownedCosmetics: { ...base.ownedCosmetics, ...(parsed.ownedCosmetics || {}) },
      equippedCosmetics: { ...base.equippedCosmetics, ...(parsed.equippedCosmetics || {}) },
      ownedArtifacts: { ...base.ownedArtifacts, ...(parsed.ownedArtifacts || {}) },
      equippedArtifacts: { ...base.equippedArtifacts, ...(parsed.equippedArtifacts || {}) },
      storySave: {
        ...cloneStoryDefault(),
        ...rawStory,
        currentNodeId: migratedNode,
        selectedChapter: Math.max(1, Math.min(5, Number(rawStory.selectedChapter) || 1)),
        clearedNodes: { ...(rawStory.clearedNodes || legacyCleared) },
        nodeStars: { ...(rawStory.nodeStars || legacyStars) },
        upgrades: { ...(rawStory.upgrades || {}) },
        duelBonuses: { ...(rawStory.duelBonuses || {}) },
        shopStocks: { ...(rawStory.shopStocks || {}) }
      },
      leaderboard: Array.isArray(parsed.leaderboard) && parsed.leaderboard.length
        ? parsed.leaderboard
        : base.leaderboard
    };
  } catch (e) {
    return base;
  }
}

export const META = loadMeta();

export function getActiveCharacter() {
  return CHARACTERS_CATALOG.find(c => c.id === META.equippedCharacter) || CHARACTERS_CATALOG[0];
}

export function getActiveCharacterModelIndex() {
  const idx = CHARACTERS_CATALOG.findIndex(c => c.id === META.equippedCharacter);
  return idx >= 0 ? idx : 0;
}

export function getActiveCompanion() {
  return COMPANIONS_CATALOG.find(c => c.id === META.equippedCompanion) || COMPANIONS_CATALOG[0];
}

export function getChapterIdol(chapterId) {
  const cid = Math.max(1, Math.min(CHAPTER_IDOLS.length, Number(chapterId) || 1));
  return CHAPTER_IDOLS.find(i => i.chapterId === cid) || CHAPTER_IDOLS[0];
}

export function getIdolSyncLevel(idolId) {
  const visits = Number(META.idolAffinity && META.idolAffinity[idolId]) || 0;
  if (visits <= 0) return 1;
  return Math.min(10, 1 + Math.floor((visits - 1) / 2));
}

export function getIdolPose(idol, poseName = 'pinup') {
  if (!idol) return '';
  if (idol.poses && idol.poses[poseName]) return idol.poses[poseName];
  if (idol.poses && idol.poses.pinup) return idol.poses.pinup;
  return idol.image || '';
}

export function isPosterUnlocked(idol, poseKey) {
  if (!idol) return false;
  if (META.devMode) return true;
  const defs = Array.isArray(idol.poseUnlocks) ? idol.poseUnlocks : [];
  const def = defs.find(p => p.key === poseKey);
  if (!def) return !!(META.unlockedIdols && META.unlockedIdols[idol.id]);
  if (META.clearedNodes?.[def.reqNode] || META.storySave?.clearedNodes?.[def.reqNode]) return true;
  if (poseKey === 'pinup' && META.unlockedIdols?.[idol.id]) return true;
  return false;
}

export function getIdolPosterList(idol) {
  if (!idol) return [];
  const defs = Array.isArray(idol.poseUnlocks) && idol.poseUnlocks.length
    ? idol.poseUnlocks
    : [{ key: 'pinup', label: 'PIN-UP', reqNode: `CH${idol.chapterId}_L1`, reqLabel: `CH.0${idol.chapterId}-L1` }];
  return defs.map(d => ({
    ...d,
    src: getIdolPose(idol, d.key),
    unlocked: isPosterUnlocked(idol, d.key)
  }));
}

export function getIdolPosterCounts(idol) {
  const list = getIdolPosterList(idol);
  return {
    unlocked: list.filter(x => x.unlocked).length,
    total: list.length
  };
}

export function getNewlyUnlockedPoster(nodeId) {
  if (!nodeId) return null;
  for (const idol of CHAPTER_IDOLS) {
    const def = (idol.poseUnlocks || []).find(p => p.reqNode === nodeId);
    if (def) {
      return { idol, poseKey: def.key, label: def.label, src: getIdolPose(idol, def.key), reqLabel: def.reqLabel };
    }
  }
  return null;
}

export function getIdolLove(idolId) {
  return Math.max(0, Math.min(100, Number(META.idolLove && META.idolLove[idolId]) || 0));
}

export function addIdolLove(idolId, amount) {
  if (!idolId) return 0;
  if (!META.idolLove) META.idolLove = {};
  const next = Math.max(0, Math.min(100, (Number(META.idolLove[idolId]) || 0) + Number(amount || 0)));
  META.idolLove[idolId] = next;
  saveMeta();
  return next;
}

export function getIdolLoveRank(loveVal) {
  const v = Math.max(0, Number(loveVal) || 0);
  return LOVE_RANKS.find(r => v >= r.min) || LOVE_RANKS[LOVE_RANKS.length - 1];
}

export function getTopLoveIdol() {
  let best = CHAPTER_IDOLS[0];
  let bestScore = -1;
  for (const idol of CHAPTER_IDOLS) {
    const lv = getIdolLove(idol.id);
    if (lv > bestScore) {
      bestScore = lv;
      best = idol;
    }
  }
  return { idol: best, love: Math.max(0, bestScore), rank: getIdolLoveRank(bestScore) };
}

export function getPinnedIdol() {
  if (META.pinnedIdol && META.unlockedIdols && META.unlockedIdols[META.pinnedIdol]) {
    return CHAPTER_IDOLS.find(i => i.id === META.pinnedIdol) || null;
  }
  const firstUnlocked = CHAPTER_IDOLS.find(i => META.unlockedIdols && META.unlockedIdols[i.id]);
  return firstUnlocked || null;
}

export function unlockEverythingForDev() {
  META.devMode = true;
  META.demoPreview = false;
  META.bits = Math.max(META.bits || 0, 9999);
  CHARACTERS_CATALOG.forEach(c => { META.ownedCharacters[c.id] = true; });
  COMPANIONS_CATALOG.forEach(c => { META.ownedCompanions[c.id] = true; });
  COSMETICS_CATALOG.forEach(c => { META.ownedCosmetics[c.id] = true; });
  ARTIFACTS_CATALOG.forEach(c => { META.ownedArtifacts[c.id] = true; });
  ['dlc_midnight_express', 'dlc_eurobeat_overdrive', 'dlc_gold_radio_pack'].forEach(id => {
    if (!META.ownedDlc) META.ownedDlc = {};
    META.ownedDlc[id] = true;
  });
  if (!META.unlockedIdols) META.unlockedIdols = {};
  if (!META.idolAffinity) META.idolAffinity = {};
  if (!META.idolLove) META.idolLove = {};
  if (!META.idolPerfects) META.idolPerfects = {};
  const devLoves = { mira99: 92, velvet02: 74, kikidx: 85, aerox4: 68, empress00: 78 };
  CHAPTER_IDOLS.forEach(idol => {
    META.unlockedIdols[idol.id] = true;
    META.idolPerfects[idol.id] = true;
    META.idolAffinity[idol.id] = Math.max(Number(META.idolAffinity[idol.id]) || 0, 9); // SYNC LV.5
    META.idolLove[idol.id] = Math.max(Number(META.idolLove[idol.id]) || 0, devLoves[idol.id] || 60);
  });
  if (!META.pinnedIdol) META.pinnedIdol = 'mira99';
  if (!META.storySave) META.storySave = cloneStoryDefault();
  META.storySave.shards = Math.max(META.storySave.shards || 0, 999);
  META.storySave.clearedNodes = META.storySave.clearedNodes || {};
  META.storySave.nodeStars = META.storySave.nodeStars || {};
  for (let ch = 1; ch <= 5; ch++) {
    for (let lv = 1; lv <= 10; lv++) {
      const id = `CH${ch}_L${lv}`;
      META.clearedNodes[id] = true;
      META.storySave.clearedNodes[id] = true;
      META.nodeStars[id] = Math.max(META.nodeStars[id] || 0, 3);
      META.storySave.nodeStars[id] = Math.max(META.storySave.nodeStars[id] || 0, 3);
    }
  }
  saveMeta();
}

export function saveMeta() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(META));
  } catch (e) {}
}

export function resetStorySave() {
  META.storySave = cloneStoryDefault();
  META.clearedNodes = {};
  META.nodeStars = {};
  saveMeta();
}