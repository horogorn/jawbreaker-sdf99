import { AudioEngine } from '../audio/audioEngine.js';
import { MatrixTransition } from './transition.js';

export function createMenu2D(menuCanvas, onStartRun) {
  const mctx = menuCanvas.getContext('2d');
  menuCanvas.width = 240;
  menuCanvas.height = 160;

  const anim = {
    t: 0,
    eating: false,
    eatTimer: 0,
    bitesDone: 0,
    shake: 0,
    flash: 0,
    crumbs: [],
    rain: Array.from({ length: 40 }, (_, i) => ({ x: i * 6, y: (i * 29) % 160, spd: 26 + (i % 5) * 11 }))
  };

  function spawnCrumbs(cx, cy) {
    for (let i = 0; i < 18; i++) {
      anim.crumbs.push({
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 110,
        vy: -30 - Math.random() * 70,
        col: i % 3 === 0 ? '#00ffff' : (i % 3 === 1 ? '#d4ff00' : '#ff00aa'),
        life: 0.55 + Math.random() * 0.3
      });
    }
  }

  function drawPixelSkull(ctx, cx, cy, sc, jawOpen) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.scale(sc, sc);
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(-13, -15, 26, 17);
    ctx.fillStyle = '#d4ff00';
    ctx.fillRect(-11, -17, 22, 3);
    ctx.fillStyle = '#ff00aa';
    ctx.fillRect(-14, -10, 2, 9);
    ctx.fillRect(12, -10, 2, 9);
    ctx.fillStyle = '#000';
    ctx.fillRect(-9, -9, 6, 6);
    ctx.fillRect(3, -9, 6, 6);
    ctx.fillRect(-2, -3, 4, 4);
    ctx.fillStyle = '#ff2244';
    ctx.fillRect(-7, -7, 2, 2);
    ctx.fillRect(5, -7, 2, 2);
    ctx.fillStyle = '#fff';
    for (let tx = -7; tx <= 5; tx += 3) ctx.fillRect(tx, 2, 2, 3);
    const jy = 5 + Math.round(jawOpen * 10);
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(-10, jy, 20, 7);
    ctx.fillStyle = '#fff';
    for (let tx = -7; tx <= 5; tx += 3) ctx.fillRect(tx, jy - 2, 2, 2);
    ctx.restore();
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

  function render(dt) {
    anim.t += dt;
    const t = anim.t;

    if (anim.eating) {
      anim.eatTimer += dt;
      const biteTimes = [0.32, 0.72, 1.12];
      for (let b = 0; b < 3; b++) {
        if (anim.bitesDone === b && anim.eatTimer >= biteTimes[b]) {
          anim.bitesDone++;
          anim.shake = 5.0;
          anim.flash = 0.25;
          AudioEngine.playPerfectCrunch(b + 2);
          spawnCrumbs(72 + b * 48, 72);
        }
      }
      if (anim.eatTimer >= 1.55) {
        anim.eating = false;
        MatrixTransition.trigger(() => onStartRun());
      }
    }
    anim.shake = Math.max(0, anim.shake - dt * 24);
    anim.flash = Math.max(0, anim.flash - dt * 1.4);

    const sx = anim.shake > 0 ? Math.round((Math.random() - 0.5) * anim.shake * 2) : 0;
    const sy = anim.shake > 0 ? Math.round((Math.random() - 0.5) * anim.shake * 2) : 0;

    mctx.save();
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, 240, 160);
    mctx.translate(sx, sy);

    for (const r of anim.rain) {
      r.y = (r.y + r.spd * dt) % 170;
      mctx.fillStyle = '#003818';
      mctx.fillRect(r.x, Math.floor(r.y) - 12, 2, 12);
      mctx.fillStyle = '#00aa44';
      mctx.fillRect(r.x, Math.floor(r.y), 2, 3);
    }

    const mBob = Math.round(Math.sin(t * 1.6) * 2);
    mctx.fillStyle = '#060c0a';
    mctx.fillRect(60, 56 + mBob, 120, 104);
    mctx.fillRect(74, 40 + mBob, 92, 22);
    mctx.fillStyle = '#005528';
    mctx.fillRect(74, 40 + mBob, 4, 24);
    mctx.fillRect(162, 40 + mBob, 4, 24);
    mctx.fillStyle = '#08100d';
    mctx.fillRect(96, 14 + mBob, 48, 44);
    mctx.fillStyle = '#004422';
    mctx.fillRect(96, 14 + mBob, 48, 2);
    const glint = Math.sin(t * 3.0) > 0.7 ? '#ccffdd' : '#00ff66';
    mctx.fillStyle = '#002211';
    mctx.fillRect(102, 29 + mBob, 14, 9);
    mctx.fillRect(124, 29 + mBob, 14, 9);
    mctx.fillStyle = glint;
    mctx.fillRect(104, 30 + mBob, 5, 2);
    mctx.fillRect(126, 30 + mBob, 5, 2);
    mctx.fillRect(116, 33 + mBob, 8, 2);

    const logoY = Math.min(68, 22 + t * 28) + Math.round(Math.sin(t * 2.4) * 2);
    const chunks = ['JAW', 'BREA', 'KER'];
    const chunkX = [48, 96, 154];
    mctx.font = 'bold 20px "Courier New", monospace';
    for (let i = 0; i < 3; i++) {
      if (anim.eating && anim.bitesDone > i) continue;
      mctx.fillStyle = '#ff00aa';
      mctx.fillText(chunks[i], chunkX[i] - 1, logoY);
      mctx.fillStyle = '#00ffff';
      mctx.fillText(chunks[i], chunkX[i] + 1, logoY);
      mctx.fillStyle = '#d4ff00';
      mctx.fillText(chunks[i], chunkX[i], logoY);
    }
    if (!anim.eating) {
      mctx.font = 'bold 8px "Courier New", monospace';
      mctx.fillStyle = '#00ff66';
      mctx.fillText('SDF-99 // MATRIX RHYTHM ROGUELIKE', 42, logoY + 12);
    }

    const hBob = Math.round(Math.sin(t * 2.2) * 2);
    mctx.fillStyle = '#181014';
    mctx.fillRect(18, 92 + hBob, 46, 18);
    mctx.fillRect(12, 84 + hBob, 10, 14);
    mctx.fillRect(54, 82 + hBob, 10, 14);
    mctx.fillStyle = '#ff2244';
    mctx.fillRect(18, 92 + hBob, 46, 2);
    mctx.fillStyle = '#ff1133';
    mctx.fillRect(34, 81 + hBob, 14, 7);
    mctx.fillStyle = '#ffaaaa';
    mctx.fillRect(36, 82 + hBob, 6, 2);

    mctx.fillStyle = '#10141c';
    mctx.fillRect(176, 92 - hBob, 46, 18);
    mctx.fillRect(176, 82 - hBob, 10, 14);
    mctx.fillRect(218, 84 - hBob, 10, 14);
    mctx.fillStyle = '#2288ff';
    mctx.fillRect(176, 92 - hBob, 46, 2);
    mctx.fillStyle = '#1166ff';
    mctx.fillRect(192, 81 - hBob, 14, 7);
    mctx.fillStyle = '#aaddff';
    mctx.fillRect(194, 82 - hBob, 6, 2);

    if (anim.eating) {
      const et = anim.eatTimer;
      let kx = 72, ky = 68, ksc = 1.3, jaw = 0.2;
      if (et < 1.25) {
        const seg = Math.min(2, Math.floor(et / 0.4));
        const lp = (et % 0.4) / 0.4;
        kx = 64 + seg * 50;
        ky = 64 - Math.sin(lp * Math.PI) * 14;
        jaw = lp < 0.72 ? (lp / 0.72) : (1.0 - (lp - 0.72) / 0.28);
      } else {
        const lp = (et - 1.25) / 0.30;
        kx = 120; ky = 72;
        ksc = 1.4 + lp * 3.8;
        jaw = 1.0;
      }
      drawPixelSkull(mctx, kx, ky, ksc, jaw);
    }

    for (let i = anim.crumbs.length - 1; i >= 0; i--) {
      const c = anim.crumbs[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 190 * dt;
      c.life -= dt;
      if (c.life <= 0) { anim.crumbs.splice(i, 1); continue; }
      mctx.fillStyle = c.col;
      mctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 3);
    }

    if (anim.flash > 0) {
      mctx.fillStyle = `rgba(0, 255, 255, ${anim.flash})`;
      mctx.fillRect(0, 0, 240, 160);
    }

    mctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < 160; y += 2) mctx.fillRect(0, y, 240, 1);
    mctx.restore();
  }

  return { startLogoEatSequence, render };
}