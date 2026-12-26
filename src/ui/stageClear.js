import { CHAPTER_IDOLS } from '../core/constants.js';
import {
  addIdolLove,
  getIdolLoveRank,
  getIdolPose,
  getIdolPosterList,
  getNewlyUnlockedPoster,
  META,
  saveMeta
} from '../core/storage.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { openIdolPoster } from './armory.js';

let activeOnContinue = null;
let activeIdol = null;
let activePose = 'pinup';
let btnsBound = false;

export function getIdolForChapter(chapterId) {
  const cid = Math.max(1, Math.min(CHAPTER_IDOLS.length, Number(chapterId) || 1));
  return CHAPTER_IDOLS.find(i => i.chapterId === cid) || CHAPTER_IDOLS[0];
}

function getUnlockedEntries(idol) {
  const unlocked = getIdolPosterList(idol).filter(p => p.unlocked);
  if (unlocked.length) return unlocked;
  return [{ key: 'pinup', label: 'PIN-UP', src: getIdolPose(idol, 'pinup'), unlocked: true }];
}

function applyClearPose(poseName) {
  if (!activeIdol) return;
  const entries = getUnlockedEntries(activeIdol);
  const chosen = entries.find(p => p.key === poseName) || entries[0];
  activePose = chosen.key;
  const img = document.getElementById('clear-idol-img');
  if (img) {
    img.src = chosen.src;
    img.alt = `${activeIdol.name} (${chosen.label})`;
  }
  const btn = document.getElementById('btn-clear-pose');
  if (btn) {
    btn.style.display = entries.length > 1 ? 'inline-block' : 'none';
    btn.textContent = `POSE: ${chosen.label} ↻`;
  }
}

export function cycleClearPose() {
  if (!activeIdol) return;
  const entries = getUnlockedEntries(activeIdol);
  if (entries.length <= 1) return;
  const curIdx = entries.findIndex(p => p.key === activePose);
  const next = entries[(curIdx + 1) % entries.length];
  applyClearPose(next.key);
  AudioEngine.playUiClick();
}

export function showStageClear({
  chapterId,
  nodeId,
  nodeTitle,
  stars,
  acc,
  perfects,
  misses,
  combo,
  isBoss,
  onContinue
}) {
  const idol = getIdolForChapter(chapterId);
  activeIdol = idol;
  activeOnContinue = onContinue || null;

  if (!btnsBound) {
    btnsBound = true;
    document.getElementById('btn-clear-pose')?.addEventListener('click', cycleClearPose);
    document.getElementById('btn-clear-poster')?.addEventListener('click', () => {
      if (activeIdol) openIdolPoster(activeIdol, activePose);
    });
  }

  if (!META.unlockedIdols) META.unlockedIdols = {};
  if (!META.idolAffinity) META.idolAffinity = {};
  if (!META.idolPerfects) META.idolPerfects = {};
  META.unlockedIdols[idol.id] = true;
  if (stars >= 3) META.idolPerfects[idol.id] = true;
  META.idolAffinity[idol.id] = (Number(META.idolAffinity[idol.id]) || 0) + 1;
  const hypeVisits = META.idolAffinity[idol.id];
  const hypeLevel = Math.min(10, 1 + Math.floor((hypeVisits - 1) / 2));

  let bitsBonus = 0;
  let shardsBonus = 0;
  let healed = false;
  const hypeMult = 1 + Math.min(0.5, (hypeLevel - 1) * 0.08);

  if (idol.bonusType === 'bits') {
    bitsBonus = Math.round((15 + stars * 10 + (isBoss ? 25 : 0)) * hypeMult);
  } else if (idol.bonusType === 'shards') {
    shardsBonus = Math.round((4 + stars * 3 + (isBoss ? 6 : 0)) * hypeMult);
  } else if (idol.bonusType === 'both') {
    bitsBonus = Math.round((10 + stars * 6) * hypeMult);
    shardsBonus = Math.round((3 + stars * 2) * hypeMult);
  } else if (idol.bonusType === 'heal_or_bits') {
    if (G.hp < G.maxHp) {
      G.hp = Math.min(G.maxHp, G.hp + 1);
      healed = true;
    } else {
      bitsBonus = Math.round((20 + stars * 10) * hypeMult);
    }
  } else if (idol.bonusType === 'royal') {
    bitsBonus = Math.round((30 + stars * 15 + (isBoss ? 40 : 0)) * hypeMult);
    shardsBonus = Math.round((6 + stars * 4) * hypeMult);
  }

  META.bits += bitsBonus;
  G.shards += shardsBonus;
  const loveVal = addIdolLove(idol.id, stars);
  const loveRank = getIdolLoveRank(loveVal);
  saveMeta();

  const quote = stars >= 3
    ? idol.perfectLine
    : idol.lines[Math.floor(Math.random() * idol.lines.length)];

  const rewardParts = [];
  if (bitsBonus > 0) rewardParts.push(`+${bitsBonus} BITS`);
  if (shardsBonus > 0) rewardParts.push(`+${shardsBonus} SHARDS`);
  if (healed) rewardParts.push(`+1 HP REPAIR`);
  const rewardText = rewardParts.join(' • ') || '+10 BITS';

  const newPoster = getNewlyUnlockedPoster(nodeId);
  const unlockBanner = document.getElementById('clear-unlock-banner');
  if (unlockBanner) {
    if (newPoster && newPoster.idol.id === idol.id) {
      unlockBanner.style.display = 'block';
      unlockBanner.textContent = `★ NEW POSTER UNLOCKED: ${newPoster.label}! (CLICK FULL VIEW)`;
    } else {
      unlockBanner.style.display = 'none';
    }
  }

  const scr = document.getElementById('scr-clear');
  const panel = document.getElementById('clear-panel');
  const nameEl = document.getElementById('clear-idol-name');
  const roleEl = document.getElementById('clear-idol-role');
  const nodeEl = document.getElementById('clear-node-title');
  const starsEl = document.getElementById('clear-stars');
  const statsEl = document.getElementById('clear-stats');
  const quoteEl = document.getElementById('clear-idol-quote');
  const loreEl = document.getElementById('clear-idol-lore');
  const rewardEl = document.getElementById('clear-reward-val');
  const rewardTagEl = document.getElementById('clear-reward-tag');
  const hypeEl = document.getElementById('clear-hype-lvl');

  if (panel) panel.style.borderColor = idol.accent;
  const preferredPose = (newPoster && newPoster.idol.id === idol.id)
    ? newPoster.poseKey
    : ((stars >= 3 || isBoss) ? 'hype' : (stars === 2 ? 'angle' : 'pinup'));
  applyClearPose(preferredPose);

  if (nameEl) { nameEl.textContent = idol.name; nameEl.style.color = idol.accent; }
  if (roleEl) { roleEl.textContent = `${idol.role} // CH.0${idol.chapterId}`; roleEl.style.color = idol.accent2; }
  if (nodeEl) nodeEl.textContent = `${nodeId || 'STAGE'} // ${nodeTitle || 'SIGNAL CLEARED'}`;
  if (starsEl) starsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  if (statsEl) statsEl.textContent = `ACC ${acc}% • PERFECTS ${perfects} • MISSES ${misses} • MAX x${combo}`;
  if (quoteEl) quoteEl.textContent = `"${quote}"`;
  if (loreEl) loreEl.textContent = idol.lore;
  if (rewardTagEl) { rewardTagEl.textContent = idol.rewardTag; rewardTagEl.style.background = idol.accent; }
  if (rewardEl) rewardEl.textContent = rewardText;
  if (hypeEl) {
    const encoreMark = META.idolPerfects[idol.id] ? ' • ★ENCORE' : '';
    hypeEl.textContent = `SYNC LV.${hypeLevel} (${idol.syncPerkTag || 'BONUS'})${encoreMark}`;
  }
  const loveFill = document.getElementById('clear-love-fill');
  const loveTxt = document.getElementById('clear-love-txt');
  const loveRankEl = document.getElementById('clear-love-rank');
  if (loveFill) {
    loveFill.style.width = `${Math.min(100, loveVal)}%`;
    loveFill.style.background = idol.accent || '#ff4da6';
  }
  if (loveRankEl) {
    loveRankEl.textContent = `♥ ${loveRank.label}`;
    loveRankEl.style.color = loveRank.color;
  }
  if (loveTxt) {
    loveTxt.textContent = `${loveVal}/100 (${G.songLoveCaught || 0} HEARTS • +${stars} CLEAR)`;
  }

  if (scr) scr.classList.add('open');
  AudioEngine.playPerfectCrunch(3);

  return { idol, bitsBonus, shardsBonus, healed, hypeLevel, loveVal, newPoster };
}

export function triggerStageClearContinue() {
  const cb = activeOnContinue;
  activeOnContinue = null;
  if (cb) cb();
}
