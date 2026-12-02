import { RUN_UPGRADES } from '../core/constants.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { updateHUD } from './hud.js';

let currentShopOffers = [];

export function rollShop() {
  const pool = [...RUN_UPGRADES];
  currentShopOffers = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const idx = Math.floor(G.runRng() * pool.length);
    currentShopOffers.push(pool.splice(idx, 1)[0]);
  }
  renderShop();
}

export function renderShop() {
  document.getElementById('shop-shards').textContent = G.shards;
  const wrap = document.getElementById('shop-cards');
  wrap.innerHTML = currentShopOffers.map((item, idx) => {
    const owned = item.id !== 'heal' && !!G.runUpgrades[item.id];
    const canBuy = !owned && G.shards >= item.cost;
    return `<div class="term-card ${owned ? 'equipped' : ''}">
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
  if (!item || G.shards < item.cost) return;
  if (item.id !== 'heal' && G.runUpgrades[item.id]) return;
  G.shards -= item.cost;
  if (item.id === 'heal') G.hp = Math.min(G.maxHp, G.hp + 1);
  else G.runUpgrades[item.id] = true;
  AudioEngine.playPerfectCrunch(4);
  renderShop();
  updateHUD();
}