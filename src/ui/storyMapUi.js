import { META } from '../core/storage.js';
import { G } from '../core/state.js';
import { getNodeById, isNodeUnlocked, STORY_NODES } from '../gameplay/storyMap.js';

const TYPE_BADGES = {
  song: '[SONG]',
  shop: '[SHOP]',
  boss: '[BOSS]'
};

export function renderStoryMap(onSelectNode) {
  document.getElementById('map-shards').textContent = G.shards;
  document.getElementById('map-hp').textContent =
    '█'.repeat(Math.max(0, G.hp)) + '░'.repeat(Math.max(0, G.maxHp - G.hp));

  const track = document.getElementById('story-map-track');
  const info = document.getElementById('map-node-info');
  track.innerHTML = STORY_NODES.map((node, index) => {
    const unlocked = isNodeUnlocked(node.id, META);
    const cleared = !!META.clearedNodes[node.id];
    const rating = Math.max(0, Math.min(3, Number(META.nodeStars[node.id]) || 0));
    const status = node.type === 'shop'
      ? (cleared ? 'VISITED' : (unlocked ? '1 PICK' : 'LOCKED'))
      : (rating
        ? '★'.repeat(rating) + '☆'.repeat(3 - rating)
        : (unlocked ? 'READY' : 'LOCKED'));
    const classes = [
      'map-node',
      `${node.type}-node`,
      unlocked ? '' : 'locked',
      cleared ? 'cleared' : ''
    ].filter(Boolean).join(' ');
    const item = `<div class="${classes}" data-node-id="${node.id}" role="button" tabindex="${unlocked ? '0' : '-1'}" aria-disabled="${!unlocked}">
      <span class="map-node-type">${TYPE_BADGES[node.type]}</span>
      <span class="map-node-title">${node.title}</span>
      <span class="map-node-status">${status}</span>
    </div>`;
    return index < STORY_NODES.length - 1 ? item + '<div class="map-link">==&gt;</div>' : item;
  }).join('');

  track.querySelectorAll('.map-node').forEach(element => {
    const node = getNodeById(element.dataset.nodeId);
    const showDescription = () => {
      info.textContent = `${node.title} // ${node.desc}`;
    };
    const selectNode = () => {
      if (isNodeUnlocked(node.id, META)) onSelectNode(node);
    };
    element.addEventListener('pointerenter', showDescription);
    element.addEventListener('focus', showDescription);
    element.addEventListener('click', selectNode);
    element.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectNode();
      }
    });
  });

  info.textContent = 'SELECT AN UNLOCKED NODE TO JACK IN.';
}
