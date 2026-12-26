import { CENTER_ROW_COLORS, DUEL_BONUSES, STEM_COLORS } from '../core/constants.js';
import { META } from '../core/storage.js';
import { G, getFeverThreshold, getHeadCount } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';

const activeRelicsEl = document.getElementById('active-relics');
const bossBarWrap = document.getElementById('boss-bar-wrap');
const beatPipsEl = document.getElementById('beat-pips');
const lockBracketEl = document.getElementById('lock-bracket');
const approachReticleEl = document.getElementById('approach-reticle');
const fxLayer = document.getElementById('fx-layer');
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

  const feverWrap = document.getElementById('fever-wrap');
  const feverFill = document.getElementById('fever-fill');
  const feverTxt = document.getElementById('fever-txt');
  if (feverWrap && feverFill && feverTxt) {
    if (G.feverActive) {
      const pct = Math.max(0, Math.min(100, (G.feverTimer / Math.max(1, G.feverDuration)) * 100));
      feverWrap.classList.add('active');
      feverFill.style.width = `${pct}%`;
      feverTxt.textContent = `FEVER 2X ${G.feverTimer.toFixed(1)}s`;
    } else {
      const req = getFeverThreshold();
      const pct = Math.max(0, Math.min(100, (G.streak / req) * 100));
      feverWrap.classList.remove('active');
      feverFill.style.width = `${pct}%`;
      feverTxt.textContent = `FEVER ${G.streak}/${req}`;
    }
  }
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
  const headEl = document.getElementById('hud-heads');
  if (headEl) headEl.textContent = `${getHeadCount()}/3`;
  const envEl = document.getElementById('hud-env');
  if (envEl) envEl.textContent = G.envMode === 'construct' ? 'DOJO' : 'STORY';

  document.getElementById('hud-wave').textContent = G.wave;
  document.getElementById('hud-loop').textContent = G.loop;
  document.getElementById('hud-section').textContent = G.bossActive
    ? (G.bossPhase2 ? 'NIGHTMARE' : 'BOSS DUEL')
    : AudioEngine.getSection();
  document.getElementById('hud-genre').textContent = AudioEngine.getGenreName();
  document.getElementById('hud-bpm').textContent = Math.round(AudioEngine.getBeatInfo().bpm);
  document.getElementById('hud-seed').textContent = AudioEngine.getSeedStr();

  bossBarWrap.style.display = (G.screen === 'play' && G.bossActive) ? 'block' : 'none';
  if (G.bossActive) {
    document.getElementById('boss-hp-txt').textContent = `${Math.max(0, G.bossHp)} / ${G.bossMaxHp}`;
    document.getElementById('boss-bar-fill').style.width = `${Math.max(0, (G.bossHp / G.bossMaxHp) * 100)}%`;
    document.getElementById('boss-name').textContent = G.bossPhase2
      ? 'WARDEN VEX // NIGHTMARE OVERDRIVE'
      : 'WARDEN VEX // BROADCAST KING';
  }

  const tags = [];
  if (META.equippedArtifacts.redpill) tags.push('CRIMSON CHIP');
  if (META.equippedArtifacts.chrono) tags.push('CHRONO');
  if (META.equippedArtifacts.phalanges) tags.push(`HANDS(${G.mineShield})`);
  if (META.equippedArtifacts.overclock) tags.push('OVERCLOCK');
  if (G.runUpgrades.twinHead && !G.runUpgrades.triHead) tags.push('2-HEAD');
  if (G.runUpgrades.triHead) tags.push('3-HEAD CROWN');
  if (G.runUpgrades.reach) tags.push('EXT-NECK');
  if (G.runUpgrades.titanium) tags.push('TITANIUM');
  if (G.runUpgrades.ribring) tags.push('RIB-RING');
  if (G.runUpgrades.feverCap) tags.push('FEVER-CAP');
  if (G.runUpgrades.cursedOverclock) tags.push('CURSED +30%');
  Object.keys(G.duelBonuses || {}).forEach(id => {
    if (DUEL_BONUSES[id]) tags.push(DUEL_BONUSES[id].short);
  });
  activeRelicsEl.innerHTML = tags.map(t => `<span class="relic-tag">${t}</span>`).join('');
}

export function updateReticle(lockedTarget, projectWorldToScreen) {
  if (!lockedTarget) {
    lockBracketEl.style.display = 'none';
    approachReticleEl.style.display = 'none';
    return;
  }
  const sp = projectWorldToScreen(lockedTarget.x, lockedTarget.y, lockedTarget.z);
  if (!sp) {
    lockBracketEl.style.display = 'none';
    approachReticleEl.style.display = 'none';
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
}

export function updateBeatRail(phase) {
  const pipCls = G.bossActive ? 'beat-pip boss-pip' : 'beat-pip';
  beatPipsEl.innerHTML =
    `<div class="${pipCls}" style="left:${phase * 50}%"></div>` +
    `<div class="${pipCls}" style="left:${100 - phase * 50}%"></div>`;
}