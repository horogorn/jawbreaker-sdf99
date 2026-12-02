import { COSMETICS_CATALOG, ARTIFACTS_CATALOG } from '../core/constants.js';
import { META, saveMeta } from '../core/storage.js';
import { AudioEngine } from '../audio/audioEngine.js';

export function renderArmory() {
  document.getElementById('armory-bits').textContent = META.bits;
  const renderList = (elId, list, ownedMap, eqMap) => {
    const el = document.getElementById(elId);
    el.innerHTML = list.map(item => {
      const owned = !!ownedMap[item.id];
      const eq = !!eqMap[item.id];
      const label = owned ? (eq ? 'EQUIPPED' : 'EQUIP') : `BUY (${item.cost} BITS)`;
      return `<div class="term-card ${eq ? 'equipped' : (owned ? 'owned' : '')}">
        <div><h4>${item.name}</h4><p>${item.desc}</p></div>
        <button data-item="${item.id}" ${(!owned && META.bits < item.cost) ? 'disabled' : ''}>${label}</button>
      </div>`;
    }).join('');
    el.querySelectorAll('button[data-item]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.item;
        const item = list.find(x => x.id === id);
        if (!ownedMap[id]) {
          if (META.bits < item.cost) return;
          META.bits -= item.cost;
          ownedMap[id] = true;
          eqMap[id] = true;
          AudioEngine.playPerfectCrunch(5);
        } else {
          eqMap[id] = !eqMap[id];
        }
        saveMeta();
        renderArmory();
        document.getElementById('menu-bits').textContent = META.bits;
      });
    });
  };
  renderList('armory-cosmetics', COSMETICS_CATALOG, META.ownedCosmetics, META.equippedCosmetics);
  renderList('armory-artifacts', ARTIFACTS_CATALOG, META.ownedArtifacts, META.equippedArtifacts);
}

export function renderLeaderboard() {
  const sorted = [...META.leaderboard].sort((a, b) => b.score - a.score).slice(0, 8);
  document.getElementById('scores-tbody').innerHTML = sorted.map((row, i) =>
    `<tr><td>#${i + 1}</td><td>${row.name}</td><td class="hud-gold">${row.score}</td></tr>`
  ).join('');
}