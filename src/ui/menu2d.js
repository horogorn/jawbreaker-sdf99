import { AudioEngine } from '../audio/audioEngine.js';
import { getActiveCharacter } from '../core/storage.js';
import { MatrixTransition } from './transition.js';
import { drawCharacterMini } from './icons.js';

const BG_SRC = '/src/assets/images/menu_stage_bg_1798293280834.jpg';
const DESIGN_H = 720;

export function createMenu2D(menuCanvas, onStartRun) {
  const mctx = menuCanvas.getContext('2d');
  let W = 1280;
  let H = 720;
  let bgRect = { dx: 0, dy: 0, dw: 1280, dh: 720 };

  const bgImg = new Image();
  bgImg.decoding = 'async';
  bgImg.src = BG_SRC;

  function syncCanvasSize() {
    const vw = Math.max(320, window.innerWidth || 1280);
    const vh = Math.max(240, window.innerHeight || 720);
    const targetH = Math.min(900, Math.max(540, vh));
    const targetW = Math.round(targetH * (vw / vh));
    if (menuCanvas.width !== targetW || menuCanvas.height !== targetH) {
      menuCanvas.width = targetW;
      menuCanvas.height = targetH;
    }
    W = menuCanvas.width;
    H = menuCanvas.height;
  }
  syncCanvasSize();

  const anim = {
    t: 0,
    eating: false,
    eatTimer: 0,
    bitesDone: 0,
    shake: 0,
    flash: 0,
    crumbs: [],
    bubbles: Array.from({ length: 14 }, (_, i) => ({
      nx: i <= 9 ? 0.03 + ((i * 0.083) % 0.42) : 0.48 + ((i * 0.13) % 0.48),
      ny: (i * 0.091) % 1,
      r: 8 + (i % 5) * 6,
      spd: 0.02 + (i % 4) * 0.01,
      phase: i * 1.13,
      wobble: 8 + (i % 3) * 5,
      alpha: 0.26 + (i % 3) * 0.1
    })),
    streaks: Array.from({ length: 6 }, (_, i) => ({
      nx: (i * 0.21) % 1.2 - 0.1,
      ny: 0.08 + (i * 0.11) % 0.52,
      w: 90 + (i % 3) * 58,
      h: i % 2 === 0 ? 5 : 3,
      spd: 0.075 + (i % 3) * 0.035,
      col: i % 3 === 0 ? 'rgba(255,255,255,0.48)' : (i % 3 === 1 ? 'rgba(0,229,255,0.34)' : 'rgba(212,255,0,0.36)')
    })),
    sparkles: Array.from({ length: 16 }, (_, i) => ({
      nx: 0.42 + ((i * 0.067) % 0.55),
      ny: 0.12 + ((i * 0.079) % 0.56),
      phase: i * 0.87,
      size: 4 + (i % 3) * 3,
      col: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#ffe66d' : '#7ef9ff')
    }))
  };

  function spawnCrumbs(cx, cy) {
    const ch = getActiveCharacter();
    for (let i = 0; i < 24; i++) {
      anim.crumbs.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 48,
        vx: (Math.random() - 0.5) * 480,
        vy: -160 - Math.random() * 300,
        sz: 8 + Math.random() * 10,
        col: i % 3 === 0 ? ch.color : (i % 3 === 1 ? '#d4ff00' : '#ff22bb'),
        life: 0.55 + Math.random() * 0.35
      });
    }
  }

  function startLogoEatSequence() {
    if (anim.eating) return;
    AudioEngine.init();
    anim.eating = true;
    anim.eatTimer = 0;
    anim.bitesDone = 0;
    anim.crumbs = [];
    document.getElementById('menu-ui').style.display = 'none';
  }

  // Draw crisp cover-fitted backdrop matching CSS `object-fit: cover; object-position: center bottom`
  function drawBackdrop(ctx) {
    if (!bgImg.complete || bgImg.naturalWidth <= 0) return;
    const iw = bgImg.naturalWidth;
    const ih = bgImg.naturalHeight;
    const scale = Math.max(W / iw, H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) * 0.5;
    const dy = H - dh;
    bgRect = { dx, dy, dw, dh };
    ctx.drawImage(bgImg, dx, dy, dw, dh);
  }

  // Soft stage spotlight cones locked to the curved overhead truss lamps in backdrop coordinates
  function drawStageBeams(ctx, t, beatBump) {
    const lamps = [
      { ux: 0.586, uy: 0.415, tx: 0.54, col: '255, 224, 150' },
      { ux: 0.700, uy: 0.440, tx: 0.695, col: '126, 249, 255' },
      { ux: 0.753, uy: 0.440, tx: 0.80, col: '255, 190, 230' },
      { ux: 0.805, uy: 0.438, tx: 0.915, col: '212, 255, 110' }
    ];
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < lamps.length; i++) {
      const lp = lamps[i];
      const lx = bgRect.dx + lp.ux * bgRect.dw;
      const ly = bgRect.dy + lp.uy * bgRect.dh;
      const ltx = bgRect.dx + lp.tx * bgRect.dw;
      const sway = Math.sin(t * 1.1 + i * 1.45) * (H * 0.06);
      const spread = bgRect.dw * 0.1;
      const alpha = 0.08 + beatBump * 0.14;
      const grad = ctx.createLinearGradient(lx, ly, ltx + sway, H);
      grad.addColorStop(0, `rgba(${lp.col}, ${(alpha * 1.45).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${lp.col}, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${lp.col}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(lx - 10, ly);
      ctx.lineTo(lx + 10, ly);
      ctx.lineTo(ltx + sway + spread, H);
      ctx.lineTo(ltx + sway - spread, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Glossy translucent Frutiger Aero bubbles floating gently across the sunlit sky
  function drawBubble(ctx, b, t, beatBump) {
    const bx = b.nx * W + Math.sin(t * 0.9 + b.phase) * b.wobble;
    const by = b.ny * H;
    const r = b.r * (H / DESIGN_H) * (1 + beatBump * 0.06);
    ctx.save();
    const grad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
    grad.addColorStop(0, `rgba(255,255,255,${(b.alpha * 1.15).toFixed(3)})`);
    grad.addColorStop(0.65, `rgba(170,245,255,${(b.alpha * 0.25).toFixed(3)})`);
    grad.addColorStop(0.92, `rgba(255,180,235,${(b.alpha * 0.45).toFixed(3)})`);
    grad.addColorStop(1, `rgba(140,255,240,${(b.alpha * 0.72).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,255,${(b.alpha * 1.2).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glossy specular crescent
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, b.alpha * 1.9).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(bx - r * 0.34, by - r * 0.34, r * 0.28, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle 4-point star sparkles around the sunlit rooftop & stage
  function drawSparkle(ctx, sp, t, beatBump) {
    const pulse = Math.max(0, Math.sin(t * 2.6 + sp.phase));
    const sc = pulse * (0.65 + beatBump * 0.65);
    if (sc < 0.08) return;
    const sz = sp.size * (H / DESIGN_H) * sc;
    ctx.save();
    ctx.translate(sp.nx * W, sp.ny * H);
    ctx.globalAlpha = Math.min(0.9, pulse * 0.85);
    ctx.fillStyle = sp.col;
    ctx.beginPath();
    ctx.moveTo(0, -sz * 2);
    ctx.quadraticCurveTo(sz * 0.25, -sz * 0.25, sz * 2, 0);
    ctx.quadraticCurveTo(sz * 0.25, sz * 0.25, 0, sz * 2);
    ctx.quadraticCurveTo(-sz * 0.25, sz * 0.25, -sz * 2, 0);
    ctx.quadraticCurveTo(-sz * 0.25, -sz * 0.25, 0, -sz * 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crisp cel-shaded Dreamcast graffiti logo placed cleanly in the open left sky
  // Uses measureText() so JAW / BREA / KER never overlap regardless of OS font fallback!
  function getLogoChunks(ctx, s) {
    const chunks = ['JAW', 'BREA', 'KER'];
    ctx.font = `italic 900 ${Math.round(64 * s)}px "Arial Black", "Impact", "Courier New", sans-serif`;
    const widths = chunks.map(c => ctx.measureText(c).width);
    const gap = Math.round(4 * s);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (chunks.length - 1);
    const maxW = anim.eating ? W * 0.72 : W * 0.44;
    const fit = totalW > maxW ? (maxW / totalW) : 1;
    const fontPx = Math.max(24, Math.round(64 * s * fit));
    ctx.font = `italic 900 ${fontPx}px "Arial Black", "Impact", "Courier New", sans-serif`;
    const finalWidths = chunks.map(c => ctx.measureText(c).width);
    const finalGap = Math.round(5 * s * fit);
    const finalTotal = finalWidths.reduce((a, b) => a + b, 0) + finalGap * (chunks.length - 1);
    let cursor = anim.eating ? (W - finalTotal) * 0.5 : Math.round(42 * s);
    const items = chunks.map((text, i) => {
      const x = cursor;
      const w = finalWidths[i];
      cursor += w + finalGap;
      return { text, x, w, cx: x + w * 0.5 };
    });
    return { items, fontPx, fit, totalW: finalTotal };
  }

  function drawLogo(ctx, t, beatBump) {
    const s = Math.min(W / 1280, H / 720);
    const dropP = Math.min(1.0, t / 0.42);
    const easeOut = 1.0 - Math.pow(1.0 - dropP, 3);
    const baseY = anim.eating ? H * 0.46 : Math.round((130 + easeOut * 60) * s + Math.max(0, (H - 720 * s) * 0.14));
    const scaleY = 1 + beatBump * 0.02;

    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    const { items, fontPx, fit } = getLogoChunks(ctx, s);
    const eff = s * fit;

    for (let i = 0; i < items.length; i++) {
      if (anim.eating && anim.bitesDone > i) continue;
      const it = items[i];
      const wave = Math.sin(t * 3.8 + i * 0.95) * 3.5 * eff;
      const y = baseY + wave;

      ctx.save();
      ctx.translate(it.x, y);
      ctx.scale(1, scaleY);

      // Bold comic ink drop shadow
      ctx.fillStyle = '#09182e';
      ctx.fillText(it.text, 6 * eff, 6 * eff);

      // Dreamcast tangerine-pink offset stripe
      ctx.fillStyle = i === 1 ? '#ff2e93' : '#ff7a00';
      ctx.fillText(it.text, 3 * eff, 3 * eff);

      // Crisp dark ink outline
      ctx.strokeStyle = '#09182e';
      ctx.lineWidth = Math.max(3, 9 * eff);
      ctx.strokeText(it.text, 0, 0);

      // Glossy sunlit gradient fill
      const g = ctx.createLinearGradient(0, -fontPx * 0.85, 0, fontPx * 0.06);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#efff6b');
      g.addColorStop(1, '#99e600');
      ctx.fillStyle = g;
      ctx.fillText(it.text, 0, 0);

      // Subtle glossy top highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = Math.max(1, 1.5 * eff);
      ctx.strokeText(it.text, 0, -1 * eff);

      ctx.restore();
    }

    if (!anim.eating) {
      // Crisp skewed subtitle ribbon anchored cleanly below logo
      const ribW = Math.max(220 * s, Math.min(340 * s, items[items.length - 1].x + items[items.length - 1].w - items[0].x));
      ctx.save();
      ctx.translate(items[0].x + 6 * s, baseY + 18 * s);
      ctx.transform(1, 0, -0.22, 1, 0, 0);
      ctx.fillStyle = '#09182e';
      ctx.fillRect(4 * s, 4 * s, ribW, 28 * s);
      ctx.fillStyle = '#00c8ff';
      ctx.fillRect(0, 0, ribW, 28 * s);
      ctx.strokeStyle = '#09182e';
      ctx.lineWidth = Math.max(2, 2.5 * s);
      ctx.strokeRect(0, 0, ribW, 28 * s);
      ctx.fillStyle = '#09182e';
      ctx.font = `900 ${Math.max(10, Math.round(14 * s))}px "Courier New", monospace`;
      ctx.fillText('SDF-99 · TOKYO FM ARCADE', 14 * s, 19 * s);
      ctx.restore();
    }
    ctx.restore();
  }

  function render(dt) {
    syncCanvasSize();
    anim.t += dt;
    const t = anim.t;
    const ch = getActiveCharacter();
    const eq = AudioEngine.getEqLevels();
    const beatBump = Math.max(eq[0] || 0, eq[1] || 0, Math.abs(Math.sin(t * 5.2)) * 0.35);

    if (anim.eating) {
      anim.eatTimer += dt;
      const biteTimes = [0.32, 0.72, 1.12];
      for (let b = 0; b < 3; b++) {
        if (anim.bitesDone === b && anim.eatTimer >= biteTimes[b]) {
          anim.bitesDone++;
          anim.shake = 18;
          anim.flash = 0.28;
          AudioEngine.playPerfectCrunch(b + 2);
          spawnCrumbs(W * (0.29 + b * 0.17), H * 0.43);
        }
      }
      if (anim.eatTimer >= 1.55) {
        anim.eating = false;
        MatrixTransition.trigger(() => onStartRun());
      }
    }
    anim.shake = Math.max(0, anim.shake - dt * 78);
    anim.flash = Math.max(0, anim.flash - dt * 1.4);

    const sx = anim.shake > 0 ? Math.round((Math.random() - 0.5) * anim.shake * 2) : 0;
    const sy = anim.shake > 0 ? Math.round((Math.random() - 0.5) * anim.shake * 2) : 0;

    mctx.clearRect(0, 0, W, H);
    mctx.save();
    mctx.translate(sx, sy);

    // 1. Crisp Dreamcast × Frutiger Aero rooftop stage backdrop (also captured cleanly by [REC]!)
    drawBackdrop(mctx);

    // 2. Soft sunlit radial warmth pulsing gently behind the 5-idol stage arch
    const sunX = bgRect.dx + 0.775 * bgRect.dw;
    const sunY = bgRect.dy + 0.62 * bgRect.dh;
    const sunR = Math.max(W, H) * (0.28 + beatBump * 0.06);
    const sunGrad = mctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, sunR);
    sunGrad.addColorStop(0, `rgba(255, 240, 175, ${(0.22 + beatBump * 0.16).toFixed(3)})`);
    sunGrad.addColorStop(0.5, `rgba(255, 180, 120, ${(0.10 + beatBump * 0.08).toFixed(3)})`);
    sunGrad.addColorStop(1, 'rgba(255, 160, 100, 0)');
    mctx.fillStyle = sunGrad;
    mctx.fillRect(0, 0, W, H);

    // 3. Soft diagonal Y2K broadcast light streaks across the sky
    for (const sl of anim.streaks) {
      sl.nx += sl.spd * dt;
      if (sl.nx > 1.18) sl.nx = -0.18;
      const sxp = sl.nx * W;
      const syp = sl.ny * H;
      mctx.fillStyle = sl.col;
      mctx.beginPath();
      mctx.moveTo(sxp, syp);
      mctx.lineTo(sxp + sl.w, syp);
      mctx.lineTo(sxp + sl.w - 22, syp + sl.h);
      mctx.lineTo(sxp - 22, syp + sl.h);
      mctx.closePath();
      mctx.fill();
    }

    // 4. Overhead truss concert spotlight beams reacting to audio EQ
    drawStageBeams(mctx, t, beatBump);

    // 5. Drifting translucent Frutiger Aero bubbles
    for (const b of anim.bubbles) {
      b.ny -= b.spd * dt;
      if (b.ny < -0.08) b.ny = 1.08;
      drawBubble(mctx, b, t, beatBump);
    }

    // 6. Subtle sunlit sparkles framing the stage arch
    for (const sp of anim.sparkles) {
      drawSparkle(mctx, sp, t, beatBump);
    }

    // 7. Grounded Y2K glass-bar audio EQ along the lower rooftop deck behind the idols
    const barCount = Math.max(8, eq.length * 2);
    const eqStart = W * 0.42;
    const eqSpan = W * 0.56;
    const step = eqSpan / barCount;
    const barW = Math.max(12, step * 0.68);
    for (let i = 0; i < barCount; i++) {
      const lv = Math.max(eq[i % eq.length] || 0, 0.14 + Math.abs(Math.sin(t * 4.0 + i * 0.65)) * 0.2);
      const bh = Math.round(lv * H * 0.13);
      const bx = eqStart + i * step;
      const by = H - 38 - bh;
      mctx.fillStyle = 'rgba(10, 18, 42, 0.28)';
      mctx.fillRect(bx, by, barW, bh);
      mctx.fillStyle = i % 3 === 0 ? 'rgba(0, 229, 255, 0.42)' : (i % 3 === 1 ? 'rgba(212, 255, 0, 0.42)' : 'rgba(255, 110, 180, 0.38)');
      mctx.fillRect(bx + 2, by + 2, barW - 4, Math.max(0, bh - 2));
      mctx.fillStyle = 'rgba(255,255,255,0.75)';
      mctx.fillRect(bx + 2, by + 2, barW - 4, 4);
    }

    // 8. Bold Dreamcast comic logo in the open left sky (clear of buttons and idols!)
    drawLogo(mctx, t, beatBump);

    // 9. Playful 3-bite logo-eating skull animation when launching Story Mode
    if (anim.eating) {
      const et = anim.eatTimer;
      const s = Math.min(W / 1280, H / 720);
      let kx = W * 0.28, ky = H * 0.44, ksc = 4.6 * s, jaw = 0.2;
      if (et < 1.25) {
        const seg = Math.min(2, Math.floor(et / 0.4));
        const lp = (et % 0.4) / 0.4;
        kx = W * (0.27 + seg * 0.18);
        ky = H * 0.43 - Math.sin(lp * Math.PI) * 58 * s;
        jaw = lp < 0.72 ? (lp / 0.72) : (1.0 - (lp - 0.72) / 0.28);
      } else {
        const lp = (et - 1.25) / 0.30;
        kx = W * 0.5; ky = H * 0.47;
        ksc = (4.8 + lp * 13.0) * s;
        jaw = 1.0;
      }
      drawCharacterMini(mctx, ch, kx, ky, ksc, jaw, t);
    }

    for (let i = anim.crumbs.length - 1; i >= 0; i--) {
      const c = anim.crumbs[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 820 * dt;
      c.life -= dt;
      if (c.life <= 0) { anim.crumbs.splice(i, 1); continue; }
      mctx.fillStyle = '#091026';
      mctx.fillRect(Math.round(c.x) - 2, Math.round(c.y) - 2, c.sz + 4, c.sz + 4);
      mctx.fillStyle = c.col;
      mctx.fillRect(Math.round(c.x), Math.round(c.y), c.sz, c.sz);
    }

    if (anim.flash > 0) {
      mctx.fillStyle = `rgba(212, 255, 0, ${anim.flash})`;
      mctx.fillRect(0, 0, W, H);
    }

    mctx.restore();
  }

  return { startLogoEatSequence, render };
}