// Procedural pixel-art icons, character sprites & spinning track disc artwork

export function drawCharacterMini(ctx, charObj, cx, cy, scale = 1, jawOpen = 0, t = 0) {
  const id = charObj?.id || 'klax';
  const c1 = charObj?.color || '#00ffff';
  const c2 = charObj?.color2 || '#d4ff00';
  const jy = 5 + Math.round(jawOpen * 8);

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.scale(scale, scale);

  // Subtle drop silhouette for crisp Y2K cel contrast
  ctx.fillStyle = '#090910';
  ctx.fillRect(-14, -18, 28, jy + 13);

  // Character-specific headgear / crest
  if (id === 'nyx') {
    // Twin neon cat-ear / DJ antennae horns
    ctx.fillStyle = c2;
    ctx.fillRect(-13, -22, 5, 7);
    ctx.fillRect(8, -22, 5, 7);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-11, -20, 2, 3);
    ctx.fillRect(9, -20, 2, 3);
  } else if (id === 'beatbot') {
    // Boombox armored headphones & top antenna
    ctx.fillStyle = c2;
    ctx.fillRect(-16, -12, 4, 14);
    ctx.fillRect(12, -12, 4, 14);
    ctx.fillRect(-12, -19, 24, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-1, -24, 2, 6);
    ctx.fillStyle = (Math.floor(t * 8) % 2 === 0) ? '#ff2244' : c2;
    ctx.fillRect(-2, -26, 4, 3);
  } else if (id === 'goldie') {
    // 24K spiked dubplate crown
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-11, -21, 22, 5);
    ctx.fillRect(-11, -25, 4, 4);
    ctx.fillRect(-2, -27, 4, 6);
    ctx.fillRect(7, -25, 4, 4);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-1, -23, 2, 2);
  } else if (id === 'zerok') {
    // Floating ice halo + ghost wing fins
    const hover = Math.round(Math.sin(t * 6) * 1.4);
    ctx.fillStyle = c2;
    ctx.fillRect(-11, -23 + hover, 22, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-7, -22 + hover, 14, 1);
    ctx.fillStyle = c1;
    ctx.fillRect(-16, -10, 3, 6);
    ctx.fillRect(13, -10, 3, 6);
  } else {
    // KLAX signature pirate-DJ top trim
    ctx.fillStyle = c2;
    ctx.fillRect(-11, -18, 22, 3);
  }

  // Cranium main block
  ctx.fillStyle = c1;
  ctx.fillRect(-12, -15, 24, 17);
  // Highlight bevel strip
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.45;
  ctx.fillRect(-10, -14, 10, 2);
  ctx.globalAlpha = 1.0;

  // Cheek accent bars
  ctx.fillStyle = c2;
  ctx.fillRect(-13, -9, 2, 8);
  ctx.fillRect(11, -9, 2, 8);

  // Eyes / Visor
  if (id === 'nyx') {
    // Sleek angled club visor
    ctx.fillStyle = '#090910';
    ctx.fillRect(-10, -10, 20, 6);
    ctx.fillStyle = c2;
    const sweep = Math.round(Math.sin(t * 5) * 2);
    ctx.fillRect(-8 + sweep, -8, 6, 2);
    ctx.fillRect(2 + sweep, -8, 6, 2);
  } else if (id === 'beatbot') {
    // Square LED EQ eyes
    ctx.fillStyle = '#090910';
    ctx.fillRect(-9, -10, 7, 6);
    ctx.fillRect(2, -10, 7, 6);
    const eq = 2 + (Math.floor(t * 10) % 4);
    ctx.fillStyle = c2;
    ctx.fillRect(-8, -5 - eq, 5, eq);
    ctx.fillRect(3, -5 - Math.max(2, 5 - eq), 5, Math.max(2, 5 - eq));
  } else if (id === 'goldie') {
    // Dark shades with gold glint
    ctx.fillStyle = '#090910';
    ctx.fillRect(-10, -10, 9, 6);
    ctx.fillRect(1, -10, 9, 6);
    ctx.fillRect(-2, -9, 4, 2);
    ctx.fillStyle = '#fff5aa';
    ctx.fillRect(-8, -9, 3, 2);
    ctx.fillRect(3, -9, 3, 2);
  } else if (id === 'zerok') {
    // Narrow razor cyan-violet slit eyes
    ctx.fillStyle = '#090910';
    ctx.fillRect(-9, -9, 7, 5);
    ctx.fillRect(2, -9, 7, 5);
    ctx.fillStyle = c2;
    ctx.fillRect(-8, -7, 5, 2);
    ctx.fillRect(3, -7, 5, 2);
  } else {
    // Classic KLAX skull sockets
    ctx.fillStyle = '#090910';
    ctx.fillRect(-9, -10, 6, 6);
    ctx.fillRect(3, -10, 6, 6);
    ctx.fillStyle = '#ff2244';
    ctx.fillRect(-7, -8, 2, 2);
    ctx.fillRect(5, -8, 2, 2);
  }

  // Nose triangle pixel
  ctx.fillStyle = '#090910';
  ctx.fillRect(-2, -3, 4, 3);

  // Upper teeth
  ctx.fillStyle = id === 'goldie' ? '#fff3a0' : '#ffffff';
  for (let tx = -7; tx <= 5; tx += 3) {
    ctx.fillRect(tx, 2, 2, 3);
  }

  // Hinged jaw
  ctx.fillStyle = c1;
  ctx.fillRect(-10, jy, 20, 6);
  ctx.fillStyle = '#090910';
  ctx.fillRect(-10, jy + 5, 20, 1);
  ctx.fillStyle = id === 'goldie' ? '#fff3a0' : '#ffffff';
  for (let tx = -7; tx <= 5; tx += 3) {
    ctx.fillRect(tx, jy - 2, 2, 2);
  }

  ctx.restore();
}

export function drawItemIcon(ctx, kind, item, size, t = 0) {
  const w = size;
  const h = size;
  ctx.clearRect(0, 0, w, h);

  // Vibrant Y2K stepped checkerboard backdrop inside icon frame
  ctx.fillStyle = '#0b1024';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#151f40';
  const sq = Math.max(4, Math.floor(w / 6));
  for (let y = 0; y < h; y += sq) {
    for (let x = ((y / sq) % 2) * sq; x < w; x += sq * 2) {
      ctx.fillRect(x, y, sq, sq);
    }
  }

  const cx = w / 2;
  const cy = h / 2;
  const bob = Math.sin(t * 4.5) * (w * 0.03);

  if (kind === 'characters') {
    const jaw = (Math.sin(t * 3.8) * 0.5 + 0.5) * 0.28;
    drawCharacterMini(ctx, item, cx, cy + w * 0.08 + bob, (w / 42), jaw, t);
    return;
  }

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + bob));
  const s = w / 32;
  ctx.scale(s, s);

  if (kind === 'cosmetics') {
    if (item.id === 'shades') {
      // Deck Visor
      ctx.fillStyle = '#000';
      ctx.fillRect(-13, -6, 26, 12);
      ctx.fillStyle = '#ff00aa';
      ctx.fillRect(-12, -5, 11, 9);
      ctx.fillRect(1, -5, 11, 9);
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(-10, -4, 4, 2);
      ctx.fillRect(3, -4, 4, 2);
      ctx.fillStyle = '#d4ff00';
      ctx.fillRect(-13, -6, 26, 2);
    } else if (item.id === 'halo') {
      // Cyber Halo torus
      const spin = Math.floor(t * 6) % 2;
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(-11, -5, 22, 10);
      ctx.fillStyle = '#0b1024';
      ctx.fillRect(-7, -2, 14, 4);
      ctx.fillStyle = spin ? '#d4ff00' : '#ff00aa';
      ctx.fillRect(-13, -2, 3, 4);
      ctx.fillRect(10, -2, 3, 4);
      ctx.fillRect(-5, -7, 10, 2);
      ctx.fillRect(-5, 5, 10, 2);
    } else if (item.id === 'horns') {
      // Oni Horns
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(-12, 2, 7, 7);
      ctx.fillRect(-11, -4, 5, 7);
      ctx.fillRect(-9, -10, 4, 7);
      ctx.fillRect(5, 2, 7, 7);
      ctx.fillRect(6, -4, 5, 7);
      ctx.fillRect(5, -10, 4, 7);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-8, -11, 2, 3);
      ctx.fillRect(6, -11, 2, 3);
      ctx.fillStyle = '#d4ff00';
      ctx.fillRect(-10, 0, 4, 2);
      ctx.fillRect(6, 0, 4, 2);
    } else if (item.id === 'grillz') {
      // 24K Chrome Grillz
      ctx.fillStyle = '#000';
      ctx.fillRect(-12, -5, 24, 11);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-11, -4, 22, 9);
      ctx.fillStyle = '#b8860b';
      for (let gx = -6; gx <= 6; gx += 4) ctx.fillRect(gx, -4, 1, 9);
      ctx.fillRect(-11, 0, 22, 1);
      ctx.fillStyle = '#ffffff';
      const shine = -9 + (Math.floor(t * 14) % 16);
      ctx.fillRect(shine, -3, 3, 3);
    }
  } else if (kind === 'artifacts') {
    if (item.id === 'redpill') {
      // Crimson Chip cartridge
      ctx.fillStyle = '#14040a';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = '#ff2244';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#ffd700';
      for (let p = -6; p <= 4; p += 4) {
        ctx.fillRect(p, -11, 2, 3);
        ctx.fillRect(p, 8, 2, 3);
        ctx.fillRect(-11, p, 3, 2);
        ctx.fillRect(8, p, 3, 2);
      }
      ctx.fillStyle = '#fff';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillStyle = '#ff00aa';
      ctx.fillRect(-2, -2, 4, 4);
    } else if (item.id === 'chrono') {
      // Chrono Vertebrae hourglass / spine gear
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(-8, -11, 16, 3);
      ctx.fillRect(-8, 8, 16, 3);
      ctx.fillStyle = '#d4ff00';
      ctx.fillRect(-6, -8, 12, 4);
      ctx.fillRect(-3, -4, 6, 4);
      ctx.fillRect(-1, -1, 2, 2);
      ctx.fillRect(-3, 0, 6, 4);
      ctx.fillRect(-6, 4, 12, 4);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-2, -6, 4, 2);
      ctx.fillRect(-4, 6, 8, 2);
    } else if (item.id === 'phalanges') {
      // Phantom Phalanges cyber hand + shield ring
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(-11, -11, 22, 22);
      ctx.fillStyle = '#0b1024';
      ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = '#d4ff00';
      ctx.fillRect(-5, -1, 10, 8);
      ctx.fillRect(-6, -6, 2, 6);
      ctx.fillRect(-3, -8, 2, 8);
      ctx.fillRect(0, -8, 2, 8);
      ctx.fillRect(3, -6, 2, 6);
      ctx.fillRect(5, 1, 3, 3);
    } else if (item.id === 'overclock') {
      // Overclocked Jaw lightning bolt
      ctx.fillStyle = '#ff8800';
      ctx.fillRect(-3, -12, 8, 5);
      ctx.fillRect(-6, -7, 9, 5);
      ctx.fillRect(-8, -2, 16, 4);
      ctx.fillRect(-2, 2, 9, 5);
      ctx.fillRect(-5, 7, 7, 5);
      ctx.fillStyle = '#d4ff00';
      ctx.fillRect(-2, -10, 5, 4);
      ctx.fillRect(-4, -5, 6, 3);
      ctx.fillRect(-5, -1, 10, 2);
      ctx.fillRect(-1, 3, 5, 3);
    }
  } else if (kind === 'companions') {
    if (item.id === 'tapepup') {
      // Micro cassette pet
      ctx.fillStyle = '#090914';
      ctx.fillRect(-11, -7, 22, 15);
      ctx.fillStyle = '#ff7a00';
      ctx.fillRect(-10, -6, 20, 13);
      ctx.fillStyle = '#141428';
      ctx.fillRect(-8, -3, 16, 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-6, -2, 3, 3);
      ctx.fillRect(3, -2, 3, 3);
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-5, 4, 10, 2);
    } else if (item.id === 'eqorb') {
      // Pulsing oscilloscope orb
      const r = 7 + Math.round(Math.sin(t * 7) * 1);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = '#090914';
      ctx.fillRect(-r + 2, -2, r * 2 - 4, 4);
      ctx.fillStyle = '#d4ff00';
      ctx.fillRect(-4, -1, 2, 2);
      ctx.fillRect(-1, -3, 2, 6);
      ctx.fillRect(2, -1, 2, 2);
    } else if (item.id === 'boomcat') {
      // Speaker cat
      ctx.fillStyle = '#b6ff00';
      ctx.fillRect(-9, -6, 18, 14);
      ctx.fillRect(-9, -11, 5, 5);
      ctx.fillRect(4, -11, 5, 5);
      ctx.fillStyle = '#090914';
      ctx.fillRect(-6, -2, 5, 5);
      ctx.fillRect(1, -2, 5, 5);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-5, -1, 2, 2);
      ctx.fillRect(2, -1, 2, 2);
      ctx.fillStyle = '#ff22bb';
      ctx.fillRect(-2, 4, 4, 2);
    } else if (item.id === 'golddisc') {
      // 24K orbital mini-CD
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = '#ff7700';
      ctx.fillRect(-10, 2, 20, 8);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-7, -7, 6, 3);
      ctx.fillStyle = '#090914';
      ctx.fillRect(-3, -3, 6, 6);
    } else {
      // Solo deck slash
      ctx.fillStyle = '#556677';
      ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = '#0b1024';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = '#8899aa';
      ctx.fillRect(-5, -1, 10, 2);
    }
  }

  ctx.restore();
}

const CHAPTER_DISC_COLORS = {
  1: { bg: '#ff7a00', ac: '#00e5ff', ac2: '#1a0f2e' },
  2: { bg: '#00c8ff', ac: '#b44dff', ac2: '#07142e' },
  3: { bg: '#ff22bb', ac: '#ffd700', ac2: '#240424' },
  4: { bg: '#00b7ff', ac: '#b6ff00', ac2: '#001c4d' },
  5: { bg: '#ff2244', ac: '#ffd700', ac2: '#1f0208' }
};

export function drawTrackDisc(ctx, node, cx, cy, rad, t = 0, locked = false) {
  const chCol = CHAPTER_DISC_COLORS[node?.chapter || 1] || CHAPTER_DISC_COLORS[1];
  const motif = node?.type === 'boss' ? 'boss'
    : (node?.type === 'duel' ? 'duel_p'
      : (node?.type === 'shop' ? 'store'
        : ((node?.level || 1) % 3 === 0 ? 'grid' : ((node?.level || 1) % 2 === 0 ? 'bolts' : 'wave'))));
  const th = {
    bg: node?.type === 'shop' ? '#ffb800' : (node?.type === 'boss' ? '#ff1838' : chCol.bg),
    ac: node?.type === 'boss' ? '#ffd700' : chCol.ac,
    ac2: node?.type === 'shop' ? '#141428' : chCol.ac2,
    motif
  };
  const angle = locked ? 0 : t * (node?.type === 'boss' ? 4.4 : (node?.type === 'duel' ? 3.5 : 2.3));

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  // Crisp dark rim
  ctx.fillStyle = '#090914';
  ctx.beginPath();
  ctx.arc(0, 0, rad + 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Clip inside disc circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.clip();

  // Spin disc artwork
  ctx.rotate(angle);

  ctx.fillStyle = locked ? '#2d3348' : th.bg;
  ctx.fillRect(-rad, -rad, rad * 2, rad * 2);

  if (!locked) {
    // Diagonal split cover color
    ctx.fillStyle = th.ac2;
    ctx.beginPath();
    ctx.moveTo(-rad, rad);
    ctx.lineTo(rad, -rad);
    ctx.lineTo(rad, rad);
    ctx.closePath();
    ctx.fill();

    // Unique geometric cover motif per track
    ctx.fillStyle = th.ac;
    if (th.motif === 'wave') {
      for (let i = -3; i <= 3; i++) {
        ctx.fillRect(i * (rad * 0.24), Math.sin(i * 1.1) * (rad * 0.28) - 2, rad * 0.16, rad * 0.5);
      }
    } else if (th.motif === 'bolts') {
      ctx.fillRect(-rad * 0.7, -rad * 0.15, rad * 1.4, rad * 0.28);
      ctx.fillRect(-rad * 0.15, -rad * 0.7, rad * 0.28, rad * 1.4);
    } else if (th.motif === 'grid') {
      ctx.fillRect(-rad, -rad * 0.35, rad * 2, 2);
      ctx.fillRect(-rad, rad * 0.35, rad * 2, 2);
      ctx.fillRect(-rad * 0.35, -rad, 2, rad * 2);
      ctx.fillRect(rad * 0.35, -rad, 2, rad * 2);
    } else if (th.motif === 'duel_p' || th.motif === 'duel_s') {
      ctx.fillRect(-rad, -rad * 0.18, rad * 2, rad * 0.36);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-rad * 0.5, -rad * 0.5, rad * 0.35, rad * 0.35);
      ctx.fillRect(rad * 0.15, rad * 0.15, rad * 0.35, rad * 0.35);
    } else if (th.motif === 'boss') {
      // Warning hazard stripes
      for (let i = -4; i <= 4; i++) {
        ctx.fillRect(i * rad * 0.35 - 2, -rad, rad * 0.15, rad * 2);
      }
    } else {
      // Store disc star bars
      ctx.fillRect(-rad * 0.55, -rad * 0.55, rad * 1.1, rad * 0.22);
      ctx.fillRect(-rad * 0.55, rad * 0.33, rad * 1.1, rad * 0.22);
    }

    // Glossy CD rainbow sheen wedge
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rad, -0.6, 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, rad, Math.PI - 0.6, Math.PI + 0.25);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Outer vinyl/CD groove highlight
  ctx.strokeStyle = locked ? '#525b76' : '#ffffff';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1.0;

  // Spindle ring + center hole
  ctx.fillStyle = locked ? '#1a1e2a' : '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.2, rad * 0.26), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090914';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, rad * 0.14), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
