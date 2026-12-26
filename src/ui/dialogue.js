import { DIALOGUE_SCRIPTS } from '../core/constants.js';
import { getActiveCharacter } from '../core/storage.js';
import { getHeadCount } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';
import { drawCharacterMini } from './icons.js';

const W = 240;
const H = 84;

export function createDialogueUI() {
  const overlay = document.getElementById('scr-dialogue');
  const canvas = document.getElementById('dlg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const speakerEl = document.getElementById('dlg-speaker');
  const titleEl = document.getElementById('dlg-title');
  const textEl = document.getElementById('dlg-text');
  const nextBtn = document.getElementById('btn-dlg-next');
  const skipBtn = document.getElementById('btn-dlg-skip');

  let active = false;
  let script = null;
  let lineIdx = 0;
  let charPos = 0;
  let charTimer = 0;
  let animTime = 0;
  let onDoneCb = null;

  function currentLine() {
    if (!script || lineIdx >= script.lines.length) return null;
    return script.lines[lineIdx];
  }

  function finish() {
    if (!active) return;
    active = false;
    if (overlay) overlay.classList.remove('open');
    const cb = onDoneCb;
    onDoneCb = null;
    script = null;
    if (cb) cb();
  }

  function syncTextUI() {
    const line = currentLine();
    if (!line) return;
    const isKlax = line.speaker === 'klax';
    const ch = getActiveCharacter();
    if (speakerEl) {
      speakerEl.textContent = isKlax ? ch.name : line.name;
      speakerEl.style.color = isKlax ? ch.color : (script.accent || '#d4ff00');
    }
    if (titleEl) {
      titleEl.textContent = isKlax ? `${ch.tag} // PIRATE DJ` : (script.rivalTitle || 'SIGNAL SOURCE');
    }
    if (textEl) {
      textEl.textContent = line.text.slice(0, charPos);
    }
    if (nextBtn) {
      const doneLine = charPos >= line.text.length;
      const isLast = lineIdx >= script.lines.length - 1;
      nextBtn.textContent = doneLine ? (isLast ? '[ENTER] JACK IN >>' : '[ENTER] NEXT >>') : '[ENTER] ...';
    }
  }

  function advance() {
    if (!active) return;
    const line = currentLine();
    if (!line) { finish(); return; }
    if (charPos < line.text.length) {
      charPos = line.text.length;
      syncTextUI();
      return;
    }
    lineIdx++;
    if (lineIdx >= script.lines.length) {
      AudioEngine.playUiClick();
      finish();
      return;
    }
    charPos = 0;
    charTimer = 0;
    AudioEngine.playUiClick();
    syncTextUI();
  }

  function play(scriptId, onDone) {
    const found = DIALOGUE_SCRIPTS[scriptId];
    if (!found || !overlay) {
      if (onDone) onDone();
      return;
    }
    script = found;
    lineIdx = 0;
    charPos = 0;
    charTimer = 0;
    animTime = 0;
    onDoneCb = onDone || null;
    active = true;
    overlay.classList.add('open');
    syncTextUI();
    render(0);
  }

  function drawKlax(x, y, talking, t) {
    const ch = getActiveCharacter();
    const bob = Math.round(Math.sin(t * (talking ? 14 : 4)) * (talking ? 1.8 : 1.0));
    const jaw = talking ? (Math.floor(t * 14) % 2) * 0.65 : 0.08;
    const heads = getHeadCount();

    if (heads >= 3) {
      drawCharacterMini(ctx, ch, x - 20, y + 6 + bob, 0.72, jaw * 0.8, t);
      drawCharacterMini(ctx, ch, x + 20, y + 6 + bob, 0.72, jaw * 0.8, t);
      drawCharacterMini(ctx, { ...ch, color: '#ffd700', color2: '#ff8800' }, x, y - 2 + bob, 0.86, jaw, t);
    } else if (heads === 2) {
      drawCharacterMini(ctx, ch, x - 14, y + 2 + bob, 0.82, jaw, t);
      drawCharacterMini(ctx, ch, x + 14, y + 2 + bob, 0.82, jaw, t);
    } else {
      drawCharacterMini(ctx, ch, x, y + bob, 1.05, jaw, t);
    }
  }

  function drawRival(x, y, talking, t) {
    const bob = Math.round(Math.sin(t * (talking ? 12 : 3.5)) * (talking ? 1.8 : 1.0));
    const rid = script?.rivalId || 'patch';
    const accent = script?.accent || '#00ff66';

    if (rid === 'vex') {
      // Towering CRT-monitor Broadcast King
      ctx.fillStyle = '#18060c';
      ctx.fillRect(x - 26, y + 10 + bob, 52, 20);
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(x - 26, y + 10 + bob, 6, 3);
      ctx.fillRect(x + 20, y + 10 + bob, 6, 3);
      // Antenna crown
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(x - 14, y - 28 + bob, 2, 12);
      ctx.fillRect(x + 12, y - 28 + bob, 2, 12);
      ctx.fillRect(x - 1, y - 32 + bob, 2, 16);
      // Monitor head
      ctx.fillStyle = '#22282a';
      ctx.fillRect(x - 20, y - 16 + bob, 40, 26);
      ctx.fillStyle = '#080c0d';
      ctx.fillRect(x - 16, y - 12 + bob, 32, 18);
      // Glowing eye beam / voice waveform
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(x - 12, y - 7 + bob, 8, 3);
      ctx.fillRect(x + 4, y - 7 + bob, 8, 3);
      const bars = talking ? 8 : 5;
      for (let i = 0; i < bars; i++) {
        const bh = talking ? (2 + ((Math.floor(t * 24 + i * 3)) % 6)) : 1;
        ctx.fillStyle = i % 2 === 0 ? '#ffd700' : '#ff2244';
        ctx.fillRect(x - 11 + i * 3, y + 2 - bh + bob, 2, bh);
      }
      return;
    }

    const isStatic = rid === 'static';
    // Deck jacket
    ctx.fillStyle = isStatic ? '#200a28' : '#0b1e16';
    ctx.fillRect(x - 22, y + 12 + bob, 44, 18);
    ctx.fillStyle = accent;
    ctx.fillRect(x - 22, y + 12 + bob, 6, 2);
    ctx.fillRect(x + 16, y + 12 + bob, 6, 2);
    // Head
    ctx.fillStyle = isStatic ? '#301440' : '#182f28';
    ctx.fillRect(x - 14, y - 14 + bob, 28, 25);
    // Headphones
    ctx.fillStyle = isStatic ? '#ffd700' : '#00ffff';
    ctx.fillRect(x - 18, y - 8 + bob, 4, 14);
    ctx.fillRect(x + 14, y - 8 + bob, 4, 14);
    ctx.fillRect(x - 14, y - 17 + bob, 28, 3);
    if (isStatic) {
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(x + 9, y - 28 + bob, 2, 11);
      ctx.fillStyle = (Math.floor(t * 10) % 2 === 0) ? '#ff00aa' : '#fff';
      ctx.fillRect(x + 8, y - 31 + bob, 4, 3);
    }
    // Visor
    ctx.fillStyle = '#040606';
    ctx.fillRect(x - 12, y - 7 + bob, 24, 9);
    ctx.fillStyle = accent;
    const eqW = talking ? 2 + (Math.floor(t * 18) % 6) : 3;
    ctx.fillRect(x - 10, y - 4 + bob, eqW, 3);
    ctx.fillRect(x + 2, y - 4 + bob, 8 - (eqW % 4), 3);
    // Mouth bar
    const mouthH = talking ? (1 + (Math.floor(t * 16) % 4)) : 1;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 7, y + 5 + bob, 14, mouthH);
  }

  function render(dt) {
    if (!active || !ctx || !script) return;
    animTime += dt;

    const line = currentLine();
    if (line && charPos < line.text.length) {
      charTimer += dt;
      const step = 0.022;
      while (charTimer >= step && charPos < line.text.length) {
        charTimer -= step;
        charPos++;
        const ch = line.text[charPos - 1];
        if (ch !== ' ' && charPos % 2 === 0) {
          AudioEngine.playVoiceBlip(line.speaker);
        }
      }
      syncTextUI();
    }

    const eq = AudioEngine.getEqLevels();
    const klaxTalk = !!line && line.speaker === 'klax';
    const rivalTalk = !!line && line.speaker !== 'klax';

    // Backdrop split stage
    ctx.fillStyle = '#04090a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0a181a';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1);

    // Subtle live EQ floor bars
    for (let i = 0; i < eq.length; i++) {
      const h = Math.round(eq[i] * 20);
      ctx.fillStyle = i % 2 === 0 ? '#003838' : '#2a0d22';
      ctx.fillRect(i * 30 + 2, H - h, 26, h);
    }

    // Active spotlight boxes
    ctx.fillStyle = klaxTalk ? 'rgba(0,255,255,0.12)' : 'rgba(0,0,0,0.45)';
    ctx.fillRect(4, 4, 108, H - 8);
    ctx.fillStyle = rivalTalk ? 'rgba(255,0,170,0.12)' : 'rgba(0,0,0,0.45)';
    ctx.fillRect(128, 4, 108, H - 8);

    // Center VS divider
    ctx.fillStyle = (Math.floor(animTime * 8) % 2 === 0) ? '#d4ff00' : (script.accent || '#ff00aa');
    ctx.fillRect(119, 0, 2, H);
    ctx.fillStyle = '#000';
    ctx.fillRect(112, 34, 16, 14);
    ctx.fillStyle = '#d4ff00';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('VS', 115, 44);

    // Draw characters
    ctx.save();
    ctx.globalAlpha = klaxTalk ? 1.0 : 0.45;
    drawKlax(58, 46, klaxTalk && charPos < (line?.text.length || 0), animTime);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = rivalTalk ? 1.0 : 0.45;
    drawRival(182, 46, rivalTalk && charPos < (line?.text.length || 0), animTime);
    ctx.restore();

    // Scanline pass
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);
  }

  function handleKey(e) {
    if (!active) return false;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      advance();
      return true;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      AudioEngine.playUiClick();
      finish();
      return true;
    }
    return false;
  }

  if (nextBtn) nextBtn.addEventListener('click', advance);
  if (skipBtn) skipBtn.addEventListener('click', () => {
    AudioEngine.playUiClick();
    finish();
  });
  if (canvas) canvas.addEventListener('click', advance);

  return { play, render, handleKey, isActive: () => active, skip: finish };
}
