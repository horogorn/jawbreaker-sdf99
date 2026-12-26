import { RUN_UPGRADES } from '../core/constants.js';
import { META, saveMeta } from '../core/storage.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { updateHUD } from './hud.js';

let currentShopOffers = [];

function syncStoryAfterShop() {
  if (G.gameMode !== 'story') return;
  if (!META.storySave) META.storySave = {};
  META.storySave.shards = G.shards;
  META.storySave.hp = G.hp;
  META.storySave.maxHp = G.maxHp;
  META.storySave.upgrades = { ...G.runUpgrades };
  if (G.activeNodeId) {
    META.storySave.clearedNodes = { ...(META.storySave.clearedNodes || {}), [G.activeNodeId]: true };
    META.clearedNodes[G.activeNodeId] = true;
  }
  saveMeta();
}

export function rollShop(forceReroll = false) {
  const savedStock = (!forceReroll && G.gameMode === 'story' && G.activeNodeId && META.storySave?.shopStocks)
    ? META.storySave.shopStocks[G.activeNodeId]
    : null;

  if (savedStock && savedStock.length) {
    currentShopOffers = savedStock
      .map(id => RUN_UPGRADES.find(u => u.id === id))
      .filter(Boolean);
    renderShop();
    return;
  }

  const eligible = RUN_UPGRADES.filter(item => {
    if (item.requires && !G.runUpgrades[item.requires]) return false;
    if (item.id !== 'heal' && G.runUpgrades[item.id]) return false;
    return true;
  });

  currentShopOffers = [];

  // Always surface Multi-Head upgrades prominently so players can build Twin/Trinity Skulls!
  const multiHeadPriority = eligible.find(u => u.id === 'twinHead' || u.id === 'triHead');
  if (multiHeadPriority) {
    currentShopOffers.push(multiHeadPriority);
  }

  const pool = eligible.filter(u => !currentShopOffers.includes(u));
  while (currentShopOffers.length < 3 && pool.length) {
    const idx = Math.floor(G.runRng() * pool.length);
    currentShopOffers.push(pool.splice(idx, 1)[0]);
  }

  // Fallback fill with heal if almost everything is installed
  if (!currentShopOffers.length) {
    const heal = RUN_UPGRADES.find(u => u.id === 'heal');
    if (heal) currentShopOffers.push(heal);
  }

  if (G.gameMode === 'story' && G.activeNodeId && META.storySave) {
    META.storySave.shopStocks = META.storySave.shopStocks || {};
    META.storySave.shopStocks[G.activeNodeId] = currentShopOffers.map(u => u.id);
    saveMeta();
  }

  renderShop();
}

export function renderShop() {
  document.getElementById('shop-shards').textContent = G.shards;
  const scopeLabel = G.gameMode === 'story' ? 'PERMANENT FOR FULL STORY' : 'ACTIVE FOR MARATHON RUN';
  document.getElementById('shop-limit-txt').textContent = G.shopPurchasesLeft > 0
    ? `${scopeLabel} • PICK 1 UPGRADE (${G.shopPurchasesLeft} LEFT)`
    : `${scopeLabel} • LIMIT REACHED — PROCEED`;
  const wrap = document.getElementById('shop-cards');
  wrap.innerHTML = currentShopOffers.map((item, idx) => {
    const owned = item.id !== 'heal' && !!G.runUpgrades[item.id];
    const canBuy = G.shopPurchasesLeft > 0 && !owned && G.shards >= item.cost;
    const isHead = item.id === 'twinHead' || item.id === 'triHead';
    return `<div class="term-card ${owned ? 'equipped' : (isHead ? 'owned' : '')}">
      <div><h4>[${idx + 1}] ${item.name}</h4><p>${item.desc}</p></div>
      <button data-shop-idx="${idx}" ${canBuy ? '' : 'disabled'}>${owned ? 'INSTALLED' : `BUY (${item.cost} SHARDS)`}</button>
    </div>`;
  }).join('');
  wrap.querySelectorAll('button[data-shop-idx]').forEach(btn => {
    btn.addEventListener('click', () => buyShopOffer(Number(btn.dataset.shopIdx)));
  });
}

export function buyShopOffer(idx) {
  const item = currentShopOffers[idx];
  if (G.shopPurchasesLeft <= 0) return;
  if (!item || G.shards < item.cost) return;
  if (item.id !== 'heal' && G.runUpgrades[item.id]) return;
  G.shards -= item.cost;
  G.shopPurchasesLeft--;
  if (item.id === 'heal') {
    G.hp = Math.min(G.maxHp, G.hp + 1);
  } else {
    G.runUpgrades[item.id] = true;
    if (item.id === 'twinHead') G.headRow = Math.min(1, G.headRow);
    if (item.id === 'triHead') G.primeHead = 1;
  }
  syncStoryAfterShop();
  AudioEngine.playPerfectCrunch(4);
  renderShop();
  updateHUD();
}