import { META_KEY, DEFAULT_META } from './constants.js';

function loadMeta() {
  const base = JSON.parse(JSON.stringify(DEFAULT_META));
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      ...base,
      ...parsed,
      nodeStars: { ...base.nodeStars, ...(parsed.nodeStars || {}) },
      clearedNodes: { ...base.clearedNodes, ...(parsed.clearedNodes || {}) },
      ownedCosmetics: { ...base.ownedCosmetics, ...(parsed.ownedCosmetics || {}) },
      equippedCosmetics: { ...base.equippedCosmetics, ...(parsed.equippedCosmetics || {}) },
      ownedArtifacts: { ...base.ownedArtifacts, ...(parsed.ownedArtifacts || {}) },
      equippedArtifacts: { ...base.equippedArtifacts, ...(parsed.equippedArtifacts || {}) },
      leaderboard: Array.isArray(parsed.leaderboard) && parsed.leaderboard.length
        ? parsed.leaderboard
        : base.leaderboard
    };
  } catch (e) {
    return base;
  }
}

export const META = loadMeta();

export function saveMeta() {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(META));
  } catch (e) {}
}