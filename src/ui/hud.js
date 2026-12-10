import { CENTER_ROW_COLORS, STEM_COLORS } from '../core/constants.js';
import { META } from '../core/storage.js';
import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';

const activeRelicsEl = document.getElementById('active-relics');
const bossBarWrap = document.getElementById('boss-bar-wrap');
const beatPipsEl = document.getElementById('beat-pips');
const lockBracketEl = document.getElementById('lock-bracket');
const approachReticleEl = document.getElementById('approach-reticle');
const approachRowLabelEl = document.getElementById('approach-row-label');
const rowGuideSvg = document.getElementById('row-guides');
const rowGuideLabelsEl = document.getElementById('row-guide-labels');
const centerPreviewEl = document.getElementById('center-preview');
const centerPreviewLabelEl = document.getElementById('center-preview-label');
const centerPreviewValueEl = document.getElementById('center-preview-value');
const fxLayer = document.getElementById('fx-layer');
const ROW_CUES = [
  { row: 0, name: 'BOTTOM', key: 'X', y: -0.34 },
  { row: 1, name: 'MID', key: 'S', y: 0 },
  { row: 2, name: 'TOP', key: 'W', y: 0.34 }
];
const ledEls = {
  lead: document.getElementById('led-lead'),
  bass: document.getElementById('led-bass'),
  brass: document.getElementById('led-brass'),
  drum: document.getElementById('led-drum')
};

export function flashStemLed(stem) {
  if (Object.prototype.hasOwnProperty.call(G.stemFlash, stem)) {
    G.stemFlash[stem] = 0.34;
  }
}

export function updateStemLeds(dt) {
  ['lead', 'bass', 'brass', 'drum'].forEach(st => {
    if (G.stemFlash[st] > 0) G.stemFlash[st] = Math.max(0, G.stemFlash[st] - dt);
    const el = ledEls[st];
    if (el) el.className = 'stem-led' + (G.stemFlash[st] > 0.02 ? (' lit-' + st) : '');
  });
}

export function spawnPopText(text, normX, normY, color, big) {
  const el = document.createElement('div');
  el.className = 'pop-text' + (big ? ' big' : '');
  el.textContent = text;
  el.style.color = color || '#d4ff00';
  el.style.left = ((normX * 0.5 + 0.5) * 100) + '%';
  el.style.top = ((0.5 - normY * 0.5) * 100) + '%';
  fxLayer.appendChild(el);
  setTimeout(() => el.remove(), 680);
}

export function updateHUD() {
  document.getElementById('hud-score').textContent = G.score;
  document.getElementById('hud-combo').textContent = 'x' + G.combo;
  const totalNotes = G.songHits + G.songMisses;
  const accuracy = totalNotes > 0 ? Math.round((G.songHits / totalNotes) * 100) : 100;
  const accuracyEl = document.getElementById('hud-acc');
  accuracyEl.textContent = accuracy + '%';
  accuracyEl.style.color = accuracy >= 92 ? '#d4ff00' : (accuracy >= 75 ? '#00ffff' : '#ff2244');
  document.getElementById('hud-hp').textContent = '█'.repeat(Math.max(0, G.hp)) + '░'.repeat(Math.max(0, G.maxHp - G.hp));
  document.getElementById('hud-shards').textContent = G.shards;
  document.getElementById('hud-wave').textContent = G.wave;
  document.getElementById('hud-loop').textContent = G.loop;
  document.getElementById('hud-section').textContent = G.bossActive
    ? (G.bossPhase2 ? 'NIGHTMARE' : 'BOSS DUEL')
    : AudioEngine.getSection();
  document.getElementById('hud-genre').textContent = AudioEngine.getGenreName();
  document.getElementById('hud-bpm').textContent = Math.round(AudioEngine.getBeatInfo().bpm);
  document.getElementById('hud-seed').textContent = AudioEngine.getSeedStr();
  const teachingEl = document.getElementById('hud-teaching');
  if (teachingEl) {
    teachingEl.textContent = G.teachingStage
      ? `${String(G.teachingSegment || 'INTRO').toUpperCase()}${G.teachingNoFail ? ' // NO FAIL' : ' // HP LIVE'}`
      : '';
  }

  bossBarWrap.style.display = (G.screen === 'play' && G.bossActive) ? 'block' : 'none';
  if (G.bossActive) {
    document.getElementById('boss-hp-txt').textContent = `${Math.max(0, G.bossHp)} / ${G.bossMaxHp}`;
    document.getElementById('boss-bar-fill').style.width = `${Math.max(0, (G.bossHp / G.bossMaxHp) * 100)}%`;
    document.getElementById('boss-name').textContent = G.bossPhase2
      ? 'MORPHEUS.EXE // NIGHTMARE OVERDRIVE'
      : 'MORPHEUS.EXE // GATEKEEPER';
  }

  const tags = [];
  if (META.equippedArtifacts.redpill) tags.push('RED PILL');
  if (META.equippedArtifacts.chrono) tags.push('CHRONO');
  if (META.equippedArtifacts.phalanges) tags.push(`HANDS(${G.mineShield})`);
  if (META.equippedArtifacts.overclock) tags.push('OVERCLOCK');
  if (G.runUpgrades.reach) tags.push('EXT-NECK');
  if (G.runUpgrades.titanium) tags.push('TITANIUM');
  if (G.runUpgrades.ribring) tags.push('RIB-RING');
  activeRelicsEl.innerHTML = tags.map(t => `<span class="relic-tag">${t}</span>`).join('');
}

export function updateReticle(lockedTarget, projectWorldToScreen) {
  updateCenterReadingCues(projectWorldToScreen);
  if (!lockedTarget) {
    lockBracketEl.style.display = 'none';
    approachReticleEl.style.display = 'none';
    approachRowLabelEl.style.display = 'none';
    return;
  }
  const sp = projectWorldToScreen(lockedTarget.x, lockedTarget.y, lockedTarget.z);
  if (!sp) {
    lockBracketEl.style.display = 'none';
    approachReticleEl.style.display = 'none';
    approachRowLabelEl.style.display = 'none';
    return;
  }
  const distZ = Math.abs(lockedTarget.z - 0.85);
  const inStrike = distZ < 1.35;
  const stemCol = STEM_COLORS[lockedTarget.stem] || '#00ffff';
  const targetCol = lockedTarget.type === 1
    ? (CENTER_ROW_COLORS[lockedTarget.row] || stemCol)
    : stemCol;

  lockBracketEl.style.display = 'block';
  lockBracketEl.style.left = sp.x + 'px';
  lockBracketEl.style.top = sp.y + 'px';
  lockBracketEl.style.color = targetCol;
  lockBracketEl.textContent = inStrike ? '][' : '[ + ]';
  lockBracketEl.classList.toggle('strike-now', inStrike);

  const tNorm = Math.max(0, Math.min(1, distZ / 9.0));
  const sz = Math.round(22 + tNorm * 46);
  approachReticleEl.style.display = 'block';
  approachReticleEl.style.left = sp.x + 'px';
  approachReticleEl.style.top = sp.y + 'px';
  approachReticleEl.style.width = sz + 'px';
  approachReticleEl.style.height = sz + 'px';
  approachReticleEl.style.borderColor = targetCol;

  const rowCue = ROW_CUES[lockedTarget.row];
  if (lockedTarget.col === 'center' && rowCue) {
    approachRowLabelEl.style.display = 'block';
    approachRowLabelEl.style.left = `${sp.x + Math.min(sz * 0.55, 34)}px`;
    approachRowLabelEl.style.top = `${sp.y - Math.min(sz * 0.55, 34)}px`;
    approachRowLabelEl.style.color = CENTER_ROW_COLORS[rowCue.row];
    approachRowLabelEl.textContent = `${rowCue.name} [${rowCue.key}]`;
    approachRowLabelEl.classList.toggle('strike-now', inStrike);
  } else {
    approachRowLabelEl.style.display = 'none';
  }
}

function updateCenterReadingCues(projectWorldToScreen) {
  const active = G.screen === 'play';
  rowGuideSvg.style.display = active ? 'block' : 'none';
  rowGuideLabelsEl.style.display = active ? 'block' : 'none';
  centerPreviewEl.style.display = active ? 'flex' : 'none';
  if (!active) return;

  ROW_CUES.forEach(({ row, y, name, key }) => {
    const farLeft = projectWorldToScreen(-0.2, y, -14.5);
    const nearLeft = projectWorldToScreen(-0.2, y, 0.85);
    const farRight = projectWorldToScreen(0.2, y, -14.5);
    const nearRight = projectWorldToScreen(0.2, y, 0.85);
    const color = CENTER_ROW_COLORS[row];
    const path = rowGuideSvg.querySelector(`[data-row-guide="${row}"]`);
    const label = document.querySelector(`[data-row-label="${row}"]`);
    if (!farLeft || !nearLeft || !farRight || !nearRight) return;

    path.setAttribute('d',
      `M ${farLeft.x} ${farLeft.y} L ${nearLeft.x} ${nearLeft.y}` +
      ` M ${farRight.x} ${farRight.y} L ${nearRight.x} ${nearRight.y}` +
      ` M ${nearLeft.x} ${nearLeft.y} L ${nearRight.x} ${nearRight.y}`
    );
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-opacity', row === G.headRow ? '0.72' : '0.32');
    label.textContent = `${name} [${key}]`;
    label.style.left = `${(nearLeft.x + nearRight.x) / 2 - 10}px`;
    label.style.top = `${(nearLeft.y + nearRight.y) / 2}px`;
    label.style.color = color;
    label.classList.toggle('active', row === G.headRow);
  });

  const next = G.inhalingTarget || G.targets
    .filter(target => target.col === 'center' && !target.reflected)
    .sort((a, b) => Math.abs(a.z - 0.85) - Math.abs(b.z - 0.85))[0];
  if (!next) {
    setCenterPreview('NEXT CENTER', '—', '#7aa', 'empty');
    return;
  }

  const cue = ROW_CUES[next.row] || ROW_CUES[1];
  const isHazard = next.type === 3 || next.type === 5;
  const label = G.inhalingTarget ? 'HOLD' : (isHazard ? 'DODGE' : 'NEXT CENTER');
  const value = `${cue.name} [${cue.key}]`;
  setCenterPreview(label, value, CENTER_ROW_COLORS[cue.row], `${label}-${value}`);
}

function setCenterPreview(label, value, color, cueId) {
  if (centerPreviewEl.dataset.cueId === cueId) return;
  centerPreviewEl.dataset.cueId = cueId;
  centerPreviewLabelEl.textContent = label;
  centerPreviewValueEl.textContent = value;
  centerPreviewValueEl.style.color = color;
  centerPreviewEl.style.borderColor = cueId === 'empty' ? '#355' : color;
}

export function updateBeatRail(phase) {
  const pipCls = G.bossActive ? 'beat-pip boss-pip' : 'beat-pip';
  beatPipsEl.innerHTML =
    `<div class="${pipCls}" style="left:${phase * 50}%"></div>` +
    `<div class="${pipCls}" style="left:${100 - phase * 50}%"></div>`;
}