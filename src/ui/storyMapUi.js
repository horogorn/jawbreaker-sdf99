import { CHAPTERS, COMPANIONS_CATALOG, DUEL_BONUSES } from '../core/constants.js';
import { getActiveCharacter, getActiveCompanion, getChapterIdol, getIdolSyncLevel, META, saveMeta } from '../core/storage.js';
import { G, getHeadCount } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import {
  getEdgesForChapter,
  getNodeById,
  getNodesForChapter,
  isChapterLockedByDemo,
  isNodeUnlocked,
  resolveTrackMeta,
  STORY_NODES
} from '../gameplay/storyMap.js';
import { drawCharacterMini, drawTrackDisc } from './icons.js';

const W = 320;
const H = 180;

const TYPE_COLORS = {
  song: '#00f0ff',
  shop: '#ffd700',
  duel: '#ff22bb',
  boss: '#ff2244'
};

let mapState = {
  chapterId: 1,
  selectedId: 'CH1_L1',
  avatarX: 24,
  avatarY: 132,
  targetX: 24,
  targetY: 132,
  pendingLaunch: false,
  onSelectCb: null,
  time: 0,
  bound: false
};

function getCleared() {
  return (META.storySave && META.storySave.clearedNodes) || META.clearedNodes || {};
}

function getStars() {
  return (META.storySave && META.storySave.nodeStars) || META.nodeStars || {};
}

function getChapterDef(chId) {
  return CHAPTERS.find(c => c.id === chId) || CHAPTERS[0];
}

function renderChapterTabs() {
  const wrap = document.getElementById('map-chapter-tabs');
  if (!wrap) return;
  const cleared = getCleared();
  wrap.innerHTML = '';
  CHAPTERS.forEach(ch => {
    const btn = document.createElement('button');
    const demoLock = isChapterLockedByDemo(ch.id, META);
    const chNodes = getNodesForChapter(ch.id);
    const doneCount = chNodes.filter(n => !!cleared[n.id]).length;
    btn.className = 'ch-tab' + (mapState.chapterId === ch.id ? ' active' : '') + (demoLock ? ' demo-locked' : '');
    btn.style.borderColor = mapState.chapterId === ch.id ? ch.accent : '';
    btn.innerHTML = `${ch.code}${demoLock ? ' [LOCK]' : ` ${doneCount}/10`}`;
    btn.addEventListener('click', () => {
      AudioEngine.playUiClick();
      setMapChapter(ch.id);
    });
    wrap.appendChild(btn);
  });
}

function renderCompanionStrip() {
  const el = document.getElementById('map-companion-btn');
  if (!el) return;
  const comp = getActiveCompanion();
  el.textContent = `PET: ${comp.name}`;
  el.style.borderColor = comp.color;
  el.title = comp.perk;
}

function updateMapBar() {
  renderChapterTabs();
  renderCompanionStrip();

  document.getElementById('map-shards').textContent = G.shards;
  document.getElementById('map-hp').textContent =
    '█'.repeat(Math.max(0, G.hp)) + '░'.repeat(Math.max(0, G.maxHp - G.hp));
  const headEl = document.getElementById('map-heads');
  if (headEl) headEl.textContent = `${getHeadCount()}/3`;

  const bonuses = Object.keys(G.duelBonuses || {}).map(id => DUEL_BONUSES[id]?.short || id);
  const bonusEl = document.getElementById('map-bonuses');
  if (bonusEl) {
    bonusEl.textContent = bonuses.length ? bonuses.join(' • ') : 'NONE';
  }

  const node = getNodeById(mapState.selectedId);
  const info = document.getElementById('map-node-info');
  const enterBtn = document.getElementById('btn-map-enter');
  if (!node || !info) return;

  const tmeta = resolveTrackMeta(node);
  const ch = getChapterDef(node.chapter);
  const demoLock = isChapterLockedByDemo(node.chapter, META);
  const unlocked = isNodeUnlocked(node.id, META);
  const cleared = !!getCleared()[node.id];
  const stars = Number(getStars()[node.id]) || 0;
  const tag = demoLock
    ? 'STEAM FULL ED.'
    : (node.type === 'shop'
      ? (cleared ? 'VISITED' : 'STORE OPEN')
      : (stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : (unlocked ? (node.isTutorial ? 'TUTORIAL' : 'READY') : 'LOCKED')));

  const idol = getChapterIdol(node.chapter);
  const idolLv = getIdolSyncLevel(idol.id);
  const idolMark = (META.unlockedIdols && META.unlockedIdols[idol.id]) ? `LV.${idolLv}` : 'LOCKED';
  info.innerHTML =
    `<b style="color:${demoLock ? '#ff7a00' : TYPE_COLORS[node.type]}">${node.title}</b> ` +
    `<span style="color:${ch.accent2}">[${tmeta.bpm} BPM • ${tmeta.genre}]</span> [${tag}]<br/>` +
    `<span style="color:#cde4ff">${demoLock ? 'DEMO LIMIT: CHAPTERS 2–5 ARE IN THE FULL STEAM EDITION. (TOGGLE IN SETTINGS TO PREVIEW.)' : node.desc}</span><br/>` +
    `<span style="color:${idol.accent};font-size:10px;font-weight:900;">HOST: ${idol.name} [${idolMark}] • ${idol.syncPerkTag}</span>`;

  if (enterBtn) {
    enterBtn.disabled = !unlocked || demoLock;
    enterBtn.textContent = demoLock
      ? 'FULL ED. ONLY'
      : (node.type === 'duel'
        ? '[ENTER] TONE BATTLE'
        : (node.type === 'shop' ? '[ENTER] OPEN STORE' : '[ENTER] JACK IN'));
  }
}

function drawPixelRect(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawCityBlock(ctx, x, y, w, h, roofCol, wallCol, winCol) {
  drawPixelRect(ctx, x, y, w, h, wallCol);
  drawPixelRect(ctx, x - 1, y - 2, w + 2, 3, roofCol);
  ctx.fillStyle = winCol;
  for (let wy = y + 3; wy < y + h - 3; wy += 5) {
    for (let wx = x + 2; wx < x + w - 3; wx += 4) {
      ctx.fillRect(wx, wy, 2, 2);
    }
  }
}

function drawBroadcastTower(ctx, x, y, h, t, col) {
  drawPixelRect(ctx, x - 1, y - h, 2, h, '#283660');
  drawPixelRect(ctx, x - 5, y - h + 7, 10, 1, '#5878cc');
  drawPixelRect(ctx, x - 7, y - h + 14, 14, 1, '#5878cc');
  const blink = Math.floor(t * 5 + x) % 2 === 0;
  drawPixelRect(ctx, x - 2, y - h - 2, 4, 3, blink ? '#fff' : col);
}

function drawAvatarSkull(ctx, x, y, t) {
  const ch = getActiveCharacter();
  const comp = getActiveCompanion();
  const bob = Math.round(Math.sin(t * 7.5) * 1.6);
  const cx = Math.round(x);
  const cy = Math.round(y) - 10 + bob;
  const heads = getHeadCount();

  drawPixelRect(ctx, cx - 7, Math.round(y) + 1, 14, 2, '#090914');

  if (heads >= 3) {
    drawCharacterMini(ctx, ch, cx - 8, cy + 3, 0.34, 0.1, t);
    drawCharacterMini(ctx, ch, cx + 8, cy + 3, 0.34, 0.1, t);
    drawCharacterMini(ctx, { ...ch, color: '#ffd700', color2: '#ff8800' }, cx, cy - 2, 0.40, 0.2, t);
  } else if (heads === 2) {
    drawCharacterMini(ctx, ch, cx - 5, cy + 1, 0.36, 0.1, t);
    drawCharacterMini(ctx, ch, cx + 5, cy + 1, 0.36, 0.1, t);
  } else {
    drawCharacterMini(ctx, ch, cx, cy, 0.44, 0.15, t);
  }

  // Orbiting mini companion dot
  if (comp.id !== 'none') {
    const ox = Math.round(cx + Math.cos(t * 4.5) * 10);
    const oy = Math.round(cy - 2 + Math.sin(t * 4.5) * 4);
    drawPixelRect(ctx, ox - 2, oy - 2, 5, 5, '#090914');
    drawPixelRect(ctx, ox - 1, oy - 1, 3, 3, comp.color);
  }
}

function renderSelectedDiscCard(t) {
  const discCanvas = document.getElementById('map-disc-canvas');
  if (!discCanvas) return;
  const dctx = discCanvas.getContext('2d');
  if (!dctx) return;
  const node = getNodeById(mapState.selectedId) || STORY_NODES[0];
  const demoLock = isChapterLockedByDemo(node.chapter, META);
  const unlocked = isNodeUnlocked(node.id, META) && !demoLock;
  const tmeta = resolveTrackMeta(node);

  dctx.clearRect(0, 0, discCanvas.width, discCanvas.height);
  dctx.fillStyle = '#0d1430';
  dctx.fillRect(0, 0, discCanvas.width, discCanvas.height);
  drawTrackDisc(dctx, node, 32, 32, 26, t, !unlocked);

  dctx.fillStyle = '#090914';
  dctx.fillRect(28, 48, 34, 13);
  dctx.fillStyle = TYPE_COLORS[node.type] || '#00ffff';
  dctx.font = 'bold 8px "Courier New", monospace';
  dctx.fillText(tmeta.badge, 31, 57);
}

export function renderStoryMapFrame(dt) {
  const canvas = document.getElementById('story-map-canvas');
  if (!canvas || G.screen !== 'map') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  mapState.time += dt;
  const t = mapState.time;
  const ch = getChapterDef(mapState.chapterId);
  const nodes = getNodesForChapter(mapState.chapterId);
  const edges = getEdgesForChapter(mapState.chapterId);
  const demoLock = isChapterLockedByDemo(mapState.chapterId, META);

  const dx = mapState.targetX - mapState.avatarX;
  const dy = mapState.targetY - mapState.avatarY;
  const dist = Math.hypot(dx, dy);
  const walkSpeed = 152;
  if (dist > 1.5) {
    const step = Math.min(dist, walkSpeed * dt);
    mapState.avatarX += (dx / dist) * step;
    mapState.avatarY += (dy / dist) * step;
  } else {
    mapState.avatarX = mapState.targetX;
    mapState.avatarY = mapState.targetY;
    if (mapState.pendingLaunch) {
      mapState.pendingLaunch = false;
      const node = getNodeById(mapState.selectedId);
      if (node && isNodeUnlocked(node.id, META) && !isChapterLockedByDemo(node.chapter, META) && mapState.onSelectCb) {
        mapState.onSelectCb(node);
      }
    }
  }

  // 1. Unique Y2K Chapter Backdrop (changes colors per chapter!)
  drawPixelRect(ctx, 0, 0, W, 56, ch.bgTop);
  drawPixelRect(ctx, 0, 56, W, 62, ch.bgBot);
  drawPixelRect(ctx, 0, 118, W, 62, ch.bgTop);

  // Diagonal Y2K speed stripe accent
  ctx.fillStyle = ch.accent;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.lineTo(W, 68);
  ctx.lineTo(W, 96);
  ctx.lineTo(0, 176);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // Sunset / horizon bars
  drawPixelRect(ctx, 202, 16, 102, 4, ch.accent);
  drawPixelRect(ctx, 218, 24, 74, 3, ch.accent2);
  drawPixelRect(ctx, 238, 31, 46, 2, '#ffffff');

  // Isometric cyber-grid lines
  ctx.fillStyle = ch.grid;
  ctx.globalAlpha = 0.14;
  for (let y = 16; y < H; y += 16) ctx.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 24) ctx.fillRect(x, 0, 1, H);
  ctx.globalAlpha = 1.0;

  // Stylized district city blocks
  drawCityBlock(ctx, 8, 46, 26, 28, ch.accent, '#121830', ch.accent2);
  drawCityBlock(ctx, 40, 32, 22, 36, ch.accent2, '#1d1838', '#ffe040');
  drawCityBlock(ctx, 136, 14, 24, 28, '#d4ff00', '#182442', ch.accent);
  drawCityBlock(ctx, 202, 138, 24, 26, ch.accent2, '#221438', '#ffe040');
  drawCityBlock(ctx, 284, 134, 26, 30, ch.accent, '#281020', '#ffffff');

  // Radio relay towers
  drawBroadcastTower(ctx, 72, 40, 22, t, ch.accent2);
  drawBroadcastTower(ctx, 176, 30, 20, t, ch.accent);

  // Flowing Data River
  for (let x = 0; x < W; x += 2) {
    const ry = Math.round(104 + Math.sin(x * 0.036 + mapState.chapterId) * 14);
    drawPixelRect(ctx, x, ry - 5, 2, 10, 'rgba(0,0,0,0.35)');
    if (((x + Math.floor(t * 36)) % 14) < 6) {
      drawPixelRect(ctx, x, ry - 1, 2, 2, ch.grid);
    }
  }

  // Tiny EQ bars
  const eq = AudioEngine.getEqLevels();
  for (let i = 0; i < eq.length; i++) {
    const eh = Math.max(2, Math.round(eq[i] * 16));
    drawPixelRect(ctx, 8 + i * 5, H - 5 - eh, 3, eh, i % 2 === 0 ? ch.accent : ch.accent2);
  }

  // Chapter banner pill
  drawPixelRect(ctx, 6, 5, 168, 12, '#090914');
  drawPixelRect(ctx, 7, 6, 166, 10, ch.accent);
  ctx.fillStyle = '#090914';
  ctx.font = 'bold 7px monospace';
  ctx.fillText(`${ch.code} // ${ch.name}`, 11, 14);

  const cleared = getCleared();
  const stars = getStars();

  // 2. Glowing Data Highway Paths
  edges.forEach(([fromId, toId]) => {
    const a = getNodeById(fromId);
    const b = getNodeById(toId);
    if (!a || !b) return;
    const edgeOpen = !demoLock && !!cleared[fromId];
    const edgeDone = !demoLock && !!cleared[fromId] && !!cleared[toId];
    const segs = 10;
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const arch = Math.sin(f * Math.PI) * (i % 2 === 0 ? -4 : 4);
      const px = Math.round(a.x + (b.x - a.x) * f);
      const py = Math.round(a.y + (b.y - a.y) * f + arch);
      drawPixelRect(ctx, px - 2, py - 2, 4, 4, '#090914');
      if (edgeDone) {
        drawPixelRect(ctx, px - 1, py - 1, 2, 2, '#d4ff00');
      } else if (edgeOpen) {
        const pulse = ((i + Math.floor(t * 10)) % 3 === 0) ? '#ffffff' : ch.accent2;
        drawPixelRect(ctx, px - 1, py - 1, 2, 2, pulse);
      } else {
        drawPixelRect(ctx, px - 1, py - 1, 2, 2, '#405078');
      }
    }
  });

  // 3. Draw 10 Nodes + Spinning Track Disc & BPM Badge
  nodes.forEach(node => {
    const unlocked = isNodeUnlocked(node.id, META) && !demoLock;
    const isCleared = !!cleared[node.id];
    const isSelected = mapState.selectedId === node.id;
    const baseCol = unlocked ? TYPE_COLORS[node.type] : '#52608a';
    const tmeta = resolveTrackMeta(node);
    const rx = node.x;
    const ry = node.y;

    drawPixelRect(ctx, rx - 8, ry - 4, 16, 8, '#090914');
    drawPixelRect(ctx, rx - 7, ry - 3, 14, 6, isCleared ? '#d4ff00' : baseCol);
    if (isSelected) {
      ctx.strokeStyle = (Math.floor(t * 8) % 2 === 0) ? '#ffffff' : '#d4ff00';
      ctx.lineWidth = 1;
      ctx.strokeRect(rx - 9.5, ry - 5.5, 19, 11);
    }

    const floatY = Math.round(Math.sin(t * 3.8 + rx * 0.1) * 1.5);
    const discRad = node.type === 'boss' ? 10.5 : (isSelected ? 9.5 : 7.5);
    const discY = ry - (node.type === 'boss' ? 19 : 15) + floatY;
    drawTrackDisc(ctx, node, rx, discY, discRad, isSelected ? t * 1.5 : t, !unlocked);

    if (isSelected) {
      ctx.strokeStyle = (Math.floor(t * 8) % 2 === 0) ? '#d4ff00' : '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rx, discY, discRad + 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    const badgeW = 22;
    drawPixelRect(ctx, rx - badgeW / 2, ry + 5, badgeW, 7, '#090914');
    drawPixelRect(ctx, rx - badgeW / 2 + 1, ry + 6, badgeW - 2, 5, unlocked ? '#142048' : '#1c2030');
    ctx.fillStyle = unlocked ? (node.type === 'shop' ? '#ffd700' : '#ffffff') : '#6a789c';
    ctx.font = 'bold 4.5px monospace';
    const bTxt = tmeta.badge === 'SHOP' ? 'SHOP' : `${tmeta.badge}`;
    ctx.fillText(bTxt, rx - (bTxt.length * 1.3) - 1, ry + 10);

    ctx.fillStyle = unlocked ? '#090914' : '#6a789c';
    ctx.font = 'bold 5px monospace';
    ctx.fillText(node.short, rx - 3, ry + 2);

    // Tutorial star badge on Ch.1 L1-L2
    if (node.isTutorial) {
      drawPixelRect(ctx, rx - 8, discY - discRad - 8, 16, 6, '#ff7a00');
      ctx.fillStyle = '#090914';
      ctx.font = 'bold 4px monospace';
      ctx.fillText('TUT', rx - 5, discY - discRad - 3.5);
    }

    const st = Number(stars[node.id]) || 0;
    if (st > 0) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 6px monospace';
      ctx.fillText('★'.repeat(st), rx - st * 3, discY - discRad - 2);
    }
  });

  // 4. Demo Lock Watermark for Ch.2-5
  if (demoLock) {
    drawPixelRect(ctx, 56, 70, 208, 42, 'rgba(9,9,20,0.92)');
    ctx.strokeStyle = '#ff7a00';
    ctx.lineWidth = 2;
    ctx.strokeRect(57, 71, 206, 40);
    ctx.fillStyle = '#ff7a00';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('ITCH.IO DEMO BUILD', 94, 88);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6px monospace';
    ctx.fillText('CH.02–05 AVAILABLE IN STEAM FULL EDITION', 78, 102);
  } else {
    drawAvatarSkull(ctx, mapState.avatarX, mapState.avatarY, t);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);

  renderSelectedDiscCard(t);
}

function selectNode(nodeId, autoEnterIfSame) {
  const node = getNodeById(nodeId);
  if (!node) return;
  const alreadyHere = mapState.selectedId === nodeId;
  mapState.chapterId = node.chapter;
  mapState.selectedId = nodeId;
  mapState.targetX = node.x;
  mapState.targetY = node.y;
  if (META.storySave) {
    META.storySave.currentNodeId = nodeId;
    META.storySave.selectedChapter = node.chapter;
    saveMeta();
  }
  AudioEngine.playUiHover();
  updateMapBar();
  if (autoEnterIfSame && alreadyHere && isNodeUnlocked(nodeId, META) && !isChapterLockedByDemo(node.chapter, META)) {
    mapState.pendingLaunch = true;
  }
}

export function setMapChapter(chId) {
  const clamped = Math.max(1, Math.min(CHAPTERS.length, chId));
  mapState.chapterId = clamped;
  const chNodes = getNodesForChapter(clamped);
  const firstNode = chNodes[0];
  if (firstNode) {
    mapState.selectedId = firstNode.id;
    mapState.avatarX = firstNode.x;
    mapState.avatarY = firstNode.y;
    mapState.targetX = firstNode.x;
    mapState.targetY = firstNode.y;
    if (META.storySave) {
      META.storySave.selectedChapter = clamped;
      saveMeta();
    }
  }
  updateMapBar();
}

export function shiftMapChapter(delta) {
  const next = ((mapState.chapterId - 1 + delta + CHAPTERS.length) % CHAPTERS.length) + 1;
  setMapChapter(next);
}

function cycleEquippedCompanion() {
  const owned = COMPANIONS_CATALOG.filter(c => c.id === 'none' || META.ownedCompanions[c.id]);
  if (owned.length <= 1) return;
  const idx = owned.findIndex(c => c.id === META.equippedCompanion);
  const next = owned[(idx + 1) % owned.length];
  META.equippedCompanion = next.id;
  saveMeta();
  AudioEngine.playUiClick();
  updateMapBar();
}

function stepDirection(dx, dy) {
  const nodes = getNodesForChapter(mapState.chapterId);
  const cur = getNodeById(mapState.selectedId);
  if (!cur) return;
  let best = null;
  let bestScore = 1e9;
  for (const node of nodes) {
    if (node.id === cur.id) continue;
    const vx = node.x - cur.x;
    const vy = node.y - cur.y;
    const dot = vx * dx + vy * dy;
    if (dot <= 6) continue;
    const perp = Math.abs(vx * dy - vy * dx);
    const score = perp * 1.4 + Math.hypot(vx, vy);
    if (score < bestScore) {
      bestScore = score;
      best = node;
    }
  }
  if (best) selectNode(best.id, false);
}

function bindMapEvents() {
  if (mapState.bound) return;
  mapState.bound = true;

  const canvas = document.getElementById('story-map-canvas');
  if (canvas) {
    canvas.addEventListener('click', (e) => {
      if (G.screen !== 'map') return;
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * W;
      const my = ((e.clientY - rect.top) / rect.height) * H;
      const nodes = getNodesForChapter(mapState.chapterId);
      let hit = null;
      let bestD = 22;
      for (const node of nodes) {
        const dPad = Math.hypot(mx - node.x, my - node.y);
        const dDisc = Math.hypot(mx - node.x, my - (node.y - 15));
        const d = Math.min(dPad, dDisc);
        if (d < bestD) { bestD = d; hit = node; }
      }
      if (hit) {
        AudioEngine.playUiClick();
        selectNode(hit.id, true);
      }
    });
  }

  const enterBtn = document.getElementById('btn-map-enter');
  if (enterBtn) {
    enterBtn.addEventListener('click', () => {
      if (G.screen !== 'map') return;
      const node = getNodeById(mapState.selectedId);
      if (node && isNodeUnlocked(node.id, META) && !isChapterLockedByDemo(node.chapter, META) && mapState.onSelectCb) {
        mapState.onSelectCb(node);
      }
    });
  }

  const compBtn = document.getElementById('map-companion-btn');
  if (compBtn) {
    compBtn.addEventListener('click', cycleEquippedCompanion);
  }
}

export function handleMapKey(e) {
  if (G.screen !== 'map') return false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); stepDirection(1, 0); return true; }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); stepDirection(-1, 0); return true; }
  if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); stepDirection(0, -1); return true; }
  if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); stepDirection(0, 1); return true; }
  if (e.code === 'BracketLeft' || e.code === 'KeyQ') { e.preventDefault(); shiftMapChapter(-1); return true; }
  if (e.code === 'BracketRight' || e.code === 'KeyE') { e.preventDefault(); shiftMapChapter(1); return true; }
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    const node = getNodeById(mapState.selectedId);
    if (node && isNodeUnlocked(node.id, META) && !isChapterLockedByDemo(node.chapter, META) && mapState.onSelectCb) {
      AudioEngine.playUiClick();
      mapState.onSelectCb(node);
    }
    return true;
  }
  return false;
}

export function renderStoryMap(onSelectNode) {
  mapState.onSelectCb = onSelectNode;
  bindMapEvents();

  const savedId = META.storySave?.currentNodeId;
  const startNode = getNodeById(savedId) || STORY_NODES[0];
  mapState.chapterId = startNode.chapter || 1;
  mapState.selectedId = startNode.id;
  mapState.avatarX = startNode.x;
  mapState.avatarY = startNode.y;
  mapState.targetX = startNode.x;
  mapState.targetY = startNode.y;
  mapState.pendingLaunch = false;

  updateMapBar();
  renderStoryMapFrame(0);
}
