import {
  CHARACTERS_CATALOG,
  COMPANIONS_CATALOG,
  COSMETICS_CATALOG,
  ARTIFACTS_CATALOG,
  CHAPTER_IDOLS,
  DLC_IDOLS
} from '../core/constants.js';
import {
  getActiveCharacter,
  getIdolLove,
  getIdolLoveRank,
  getIdolPosterCounts,
  getIdolPosterList,
  getIdolSyncLevel,
  META,
  saveMeta
} from '../core/storage.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { drawItemIcon } from './icons.js';

let activeTab = 'characters';
let animTime = 0;
let sparkMap = new Map();
let bound = false;

const ALL_IDOLS = [
  ...CHAPTER_IDOLS.map(i => ({ ...i, isDlc: false })),
  ...DLC_IDOLS.map(i => ({ ...i, isDlc: true }))
];

export function openIdolPoster(idol, initialPose = null) {
  if (!idol || !idol.image) return;
  const scr = document.getElementById('scr-poster');
  const img = document.getElementById('poster-img');
  const lockedOverlay = document.getElementById('poster-locked-overlay');
  const lockedReq = document.getElementById('poster-locked-req');
  const name = document.getElementById('poster-name');
  const role = document.getElementById('poster-role');
  const lore = document.getElementById('poster-lore');
  const badge = document.getElementById('poster-badge');
  const unlockSummary = document.getElementById('poster-unlock-txt');
  const panel = document.getElementById('poster-panel');
  const poseWrap = document.getElementById('poster-pose-tabs');
  if (!scr) return;

  const posters = getIdolPosterList(idol);
  const counts = getIdolPosterCounts(idol);
  const syncLv = getIdolSyncLevel(idol.id);
  const love = getIdolLove(idol.id);
  const rank = getIdolLoveRank(love);
  const encore = !!(META.idolPerfects && META.idolPerfects[idol.id]);

  if (panel) panel.style.borderColor = idol.accent || '#ff7a00';
  if (name) { name.textContent = idol.name; name.style.color = idol.accent || '#fff'; }
  if (role) { role.textContent = `${idol.role} // ${idol.syncPerkTag || ''}`; role.style.color = idol.accent2 || '#00e5ff'; }
  if (lore) lore.textContent = idol.lore || '';
  if (badge) badge.textContent = `SYNC LV.${syncLv} • LOVE ${love}/100 (${rank.label})${encore ? ' • ★ 3-STAR' : ''}`;
  if (unlockSummary) unlockSummary.textContent = `STORY POSTERS UNLOCKED: ${counts.unlocked} / ${counts.total}`;

  function showEntry(entry) {
    if (!entry) return;
    if (entry.unlocked) {
      if (img) {
        img.src = entry.src;
        img.alt = `${idol.name} — ${entry.label}`;
        img.style.display = 'block';
      }
      if (lockedOverlay) lockedOverlay.style.display = 'none';
    } else {
      if (img) img.style.display = 'none';
      if (lockedOverlay) lockedOverlay.style.display = 'flex';
      if (lockedReq) lockedReq.textContent = `CLEAR ${entry.reqLabel} IN STORY MODE TO UNLOCK "${entry.label}"`;
    }
  }

  let initialEntry = null;
  if (initialPose) initialEntry = posters.find(p => p.key === initialPose);
  if (!initialEntry) initialEntry = posters.find(p => p.unlocked) || posters[0];

  if (poseWrap) {
    poseWrap.innerHTML = '';
    posters.forEach(entry => {
      const btn = document.createElement('button');
      btn.className = 'armory-tab poster-pose-tab' + (entry === initialEntry ? ' active' : '') + (entry.unlocked ? '' : ' locked');
      btn.textContent = entry.unlocked ? entry.label : `🔒 ${entry.label} · ${entry.reqLabel}`;
      btn.addEventListener('click', () => {
        poseWrap.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        showEntry(entry);
        AudioEngine.playUiClick();
      });
      poseWrap.appendChild(btn);
    });
  }

  showEntry(initialEntry);
  scr.classList.add('open');
  AudioEngine.playUiClick();
}

function getCatalog(tab) {
  if (tab === 'characters') return CHARACTERS_CATALOG;
  if (tab === 'companions') return COMPANIONS_CATALOG;
  if (tab === 'cosmetics') return COSMETICS_CATALOG;
  if (tab === 'idols') return ALL_IDOLS;
  return ARTIFACTS_CATALOG;
}

function spawnSparks(id, col) {
  const list = sparkMap.get(id) || [];
  for (let i = 0; i < 20; i++) {
    const a = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
    const spd = 44 + Math.random() * 110;
    list.push({
      x: 82,
      y: 82,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      col: i % 2 === 0 ? col : '#d4ff00',
      life: 0.5 + Math.random() * 0.28
    });
  }
  sparkMap.set(id, list);
}

function isOwned(tab, id) {
  if (tab === 'characters') return !!(META.ownedCharacters && META.ownedCharacters[id]);
  if (tab === 'companions') return id === 'none' || !!(META.ownedCompanions && META.ownedCompanions[id]);
  if (tab === 'cosmetics') return !!META.ownedCosmetics[id];
  if (tab === 'idols') {
    const item = ALL_IDOLS.find(x => x.id === id);
    if (!item) return false;
    if (item.isDlc) return !!(META.ownedDlc && META.ownedDlc[item.dlcId]);
    return getIdolPosterCounts(item).unlocked > 0;
  }
  return !!META.ownedArtifacts[id];
}

function isEquipped(tab, id) {
  if (tab === 'characters') return (META.equippedCharacter || 'klax') === id;
  if (tab === 'companions') return (META.equippedCompanion || 'none') === id;
  if (tab === 'cosmetics') return !!META.equippedCosmetics[id];
  return !!META.equippedArtifacts[id];
}

function handleCardAction(item) {
  if (!item) return;

  if (activeTab === 'idols') {
    if (item.isDlc || !item.image) return;
    openIdolPoster(item);
    return;
  }

  if (activeTab === 'characters') {
    if (!META.ownedCharacters) META.ownedCharacters = { klax: true };
    if (!META.ownedCharacters[item.id]) {
      if (META.bits < item.cost) return;
      META.bits -= item.cost;
      META.ownedCharacters[item.id] = true;
      META.equippedCharacter = item.id;
      AudioEngine.playPerfectCrunch(6);
      spawnSparks(item.id, item.color || '#00ffff');
    } else {
      META.equippedCharacter = item.id;
      AudioEngine.playUiClick();
      spawnSparks(item.id, item.color || '#00ffff');
    }
  } else if (activeTab === 'companions') {
    if (!META.ownedCompanions) META.ownedCompanions = { none: true };
    if (item.id !== 'none' && !META.ownedCompanions[item.id]) {
      if (META.bits < item.cost) return;
      META.bits -= item.cost;
      META.ownedCompanions[item.id] = true;
      META.equippedCompanion = item.id;
      AudioEngine.playPerfectCrunch(6);
      spawnSparks(item.id, item.color || '#ff7a00');
    } else {
      META.equippedCompanion = item.id;
      AudioEngine.playUiClick();
      spawnSparks(item.id, item.color || '#ff7a00');
    }
  } else {
    const ownedMap = activeTab === 'cosmetics' ? META.ownedCosmetics : META.ownedArtifacts;
    const eqMap = activeTab === 'cosmetics' ? META.equippedCosmetics : META.equippedArtifacts;
    if (!ownedMap[item.id]) {
      if (META.bits < item.cost) return;
      META.bits -= item.cost;
      ownedMap[item.id] = true;
      eqMap[item.id] = true;
      AudioEngine.playPerfectCrunch(5);
      spawnSparks(item.id, '#00ffff');
    } else {
      eqMap[item.id] = !eqMap[item.id];
      AudioEngine.playUiClick();
      spawnSparks(item.id, eqMap[item.id] ? '#d4ff00' : '#ff22bb');
    }
  }

  saveMeta();
  const menuBits = document.getElementById('menu-bits');
  if (menuBits) menuBits.textContent = META.bits;
  const badge = document.getElementById('menu-char-badge');
  if (badge) {
    const ch = getActiveCharacter();
    badge.textContent = `DECK: ${ch.name}`;
    badge.style.borderColor = ch.color;
    badge.style.color = ch.color;
  }
  renderArmory();
}

function bindArmoryEvents() {
  if (bound) return;
  bound = true;
  document.querySelectorAll('#scr-armory .armory-tab').forEach(tabBtn => {
    tabBtn.addEventListener('click', () => {
      activeTab = tabBtn.dataset.tab || 'characters';
      AudioEngine.playUiHover();
      const carousel = document.getElementById('armory-carousel');
      if (carousel) carousel.scrollLeft = 0;
      renderArmory();
    });
  });

  document.getElementById('btn-armory-prev')?.addEventListener('click', () => {
    const carousel = document.getElementById('armory-carousel');
    if (carousel) carousel.scrollBy({ left: -272, behavior: 'smooth' });
    AudioEngine.playUiHover();
  });
  document.getElementById('btn-armory-next')?.addEventListener('click', () => {
    const carousel = document.getElementById('armory-carousel');
    if (carousel) carousel.scrollBy({ left: 272, behavior: 'smooth' });
    AudioEngine.playUiHover();
  });
}

function buildCardHtml(item) {
  const owned = isOwned(activeTab, item.id);
  const eq = isEquipped(activeTab, item.id);
  const accent = item.accent || item.color || (eq ? '#d4ff00' : '#00e5ff');

  if (activeTab === 'idols') {
    const lv = getIdolSyncLevel(item.id);
    const love = getIdolLove(item.id);
    const rank = getIdolLoveRank(love);
    const counts = item.isDlc ? { unlocked: 0, total: 0 } : getIdolPosterCounts(item);
    const posters = item.isDlc ? [] : getIdolPosterList(item);
    const firstUnlocked = posters.find(p => p.unlocked);
    const encore = !!(META.idolPerfects && META.idolPerfects[item.id]);

    const statusTxt = item.isDlc
      ? (owned ? 'DLC HOST' : 'STEAM DLC')
      : `POSTERS ${counts.unlocked}/${counts.total}`;

    const photoHtml = (!item.isDlc && firstUnlocked)
      ? `<img class="shop-idol-photo" src="${firstUnlocked.src}" alt="${item.name}" />`
      : `<div class="shop-idol-locked" style="border-color:${accent};color:${accent}"><span>${item.isDlc ? 'DLC' : '🔒'}</span><small>${item.isDlc ? 'EXPANSION' : 'CLEAR CH.0' + item.chapterId + '-L1'}</small></div>`;

    const primaryLabel = item.isDlc
      ? 'STEAM DLC PACK'
      : `OPEN GALLERY (${counts.unlocked}/${counts.total})`;
    const primaryDisabled = item.isDlc ? 'disabled' : '';

    return `<div class="shop-showcase-card idol-card ${firstUnlocked ? 'owned' : 'locked'}" style="--card-accent:${accent}">
      <div class="shop-card-head">
        <span class="shop-card-tag" style="border-color:${accent};color:${accent}">${statusTxt}</span>
        ${encore ? '<span class="shop-encore-star">★3</span>' : `<span class="shop-card-kind">LV.${lv}</span>`}
      </div>
      <div class="shop-stage idol-stage" ${(!item.isDlc && item.image) ? `data-open-poster="${item.id}" style="cursor:pointer;"` : ''}>${photoHtml}</div>
      <div class="shop-card-body">
        <h3 style="color:var(--dc-text)">${item.name}</h3>
        <div class="shop-card-perk" style="color:var(--dc-dim)">${item.syncPerkTag || item.role}</div>
        <div class="shop-love-wrap">
          <div class="shop-love-top">
            <span style="color:${rank.color}">♥ ${rank.label}</span>
            <span>${love}/100</span>
          </div>
          <div class="shop-love-track"><div class="shop-love-fill" style="width:${love}%;background:${accent}"></div></div>
        </div>
        <div class="shop-card-desc">${item.lore || ''}</div>
        <div class="shop-card-actions">
          <button class="shop-btn-main ${firstUnlocked ? 'primary' : ''}" data-buy="${item.id}" ${primaryDisabled}>${primaryLabel}</button>
        </div>
      </div>
    </div>`;
  }

  const badgeTxt = eq ? 'EQUIPPED ★' : (owned ? 'OWNED' : `${item.cost} BITS`);
  const perkTxt = item.perk || (activeTab === 'characters' ? item.tag : 'UPGRADE');
  let btnTxt = '';
  let btnDisabled = '';
  if (!owned) {
    btnTxt = `BUY // ${item.cost} BITS`;
    if (META.bits < item.cost) btnDisabled = 'disabled';
  } else if (activeTab === 'characters' || activeTab === 'companions') {
    btnTxt = eq ? 'EQUIPPED ★' : (activeTab === 'companions' ? 'EQUIP PET' : 'EQUIP SKULL');
    if (eq) btnDisabled = 'disabled';
  } else {
    btnTxt = eq ? 'UNEQUIP' : 'EQUIP';
  }

  return `<div class="shop-showcase-card ${eq ? 'equipped' : (owned ? 'owned' : '')}" style="--card-accent:${accent}">
    <div class="shop-card-head">
      <span class="shop-card-tag" style="border-color:var(--dc-ink);background:${eq ? 'var(--c-lime)' : 'var(--dc-surface-deep)'};color:var(--dc-ink)">${badgeTxt}</span>
      <span class="shop-card-kind">${activeTab.slice(0, -1).toUpperCase()}</span>
    </div>
    <div class="shop-stage">
      <canvas class="shop-big-canvas" data-id="${item.id}" width="164" height="164"></canvas>
    </div>
    <div class="shop-card-body">
      <h3 style="color:var(--dc-text)">${item.name}</h3>
      <div class="shop-card-perk" style="color:var(--dc-dim)">${perkTxt}</div>
      <div class="shop-card-desc">${item.desc || ''}</div>
      <div class="shop-card-actions">
        <button class="shop-btn-main ${(!owned || (!eq && (activeTab === 'characters' || activeTab === 'companions'))) ? 'primary' : ''}" data-buy="${item.id}" ${btnDisabled}>${btnTxt}</button>
      </div>
    </div>
  </div>`;
}

export function renderArmory() {
  bindArmoryEvents();
  const bitsEl = document.getElementById('armory-bits');
  if (bitsEl) bitsEl.textContent = META.bits;

  document.querySelectorAll('#scr-armory .armory-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });

  const list = getCatalog(activeTab);
  const carousel = document.getElementById('armory-carousel');
  if (carousel) {
    carousel.innerHTML = list.map(buildCardHtml).join('');
    carousel.querySelectorAll('button[data-buy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = list.find(x => x.id === btn.dataset.buy);
        handleCardAction(item);
      });
    });
    carousel.querySelectorAll('[data-open-poster]').forEach(el => {
      el.addEventListener('click', () => {
        const item = list.find(x => x.id === el.dataset.openPoster);
        if (item && !item.isDlc && item.image) openIdolPoster(item);
      });
    });
  }

  renderArmoryFrame(0);
}

export function renderArmoryFrame(dt) {
  const modal = document.getElementById('scr-armory');
  if (!modal || !modal.classList.contains('open')) return;
  animTime += dt;

  const list = getCatalog(activeTab);
  modal.querySelectorAll('canvas.shop-big-canvas').forEach(cv => {
    const id = cv.dataset.id;
    const item = list.find(x => x.id === id);
    if (!item) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    drawItemIcon(ctx, activeTab, item, 164, animTime);

    const sparks = sparkMap.get(id);
    if (sparks && sparks.length) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = s.col;
        ctx.fillRect(Math.round(s.x) - 2, Math.round(s.y) - 2, 5, 5);
      }
      if (sparks.length === 0) sparkMap.delete(id);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 164; y += 4) ctx.fillRect(0, y, 164, 1);
  });
}

export function renderLeaderboard() {
  const sorted = [...META.leaderboard].sort((a, b) => b.score - a.score).slice(0, 8);
  document.getElementById('scores-tbody').innerHTML = sorted.map((row, i) =>
    `<tr><td>#${i + 1}</td><td>${row.name}</td><td class="hud-gold">${row.score}</td></tr>`
  ).join('');
}