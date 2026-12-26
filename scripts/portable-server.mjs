import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = fs.existsSync(path.join(__dirname, 'index.html'))
  ? __dirname
  : path.resolve(__dirname, '..');

const DATA_DIR = path.join(ROOT, 'data');
const LB_FILE = path.join(DATA_DIR, 'leaderboards.json');
const NO_OPEN = process.argv.includes('--no-open');
const PREFERRED_PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm'
};

const SEED_LEADERBOARDS = {
  global: [
    { name: 'KLX', score: 24500, char: 'KLAX', mode: 'STORY', date: '2026-12-01' },
    { name: 'MSR', score: 22100, char: 'GOLDIE-X', mode: 'DOJO', date: '2026-12-04' },
    { name: 'NYX', score: 19800, char: 'NYX-88', mode: 'STORY', date: '2026-12-06' },
    { name: 'PT7', score: 17400, char: 'BEAT-BOT', mode: 'DOJO', date: '2026-12-08' },
    { name: 'STC', score: 15800, char: 'ZERO-K', mode: 'STORY', date: '2026-12-10' }
  ],
  daily: [
    { name: 'MSR', score: 14200, char: 'KLAX', mode: 'DAILY', date: new Date().toISOString().slice(0, 10) }
  ],
  duel: [
    { name: 'STC', score: 18, char: 'NYX-88', mode: 'DUEL', date: '2026-12-14' }
  ]
};

const DLC_MANIFEST = [
  {
    id: 'dlc_midnight_express',
    steamAppId: 3990010,
    title: 'VOL.01 // MIDNIGHT EXPRESS',
    subtitle: 'CHAPTER 06 + 10 NEW TRACKS',
    priceLabel: '$4.99 (STEAM)',
    bpmRange: '136-142 BPM',
    vibe: 'SILKY DREAMCAST GARAGE & SAX',
    accent: '#00f0ff',
    chapterCount: 1,
    trackCount: 10
  },
  {
    id: 'dlc_eurobeat_overdrive',
    steamAppId: 3990020,
    title: 'VOL.02 // EUROBEAT OVERDRIVE',
    subtitle: 'CHAPTER 07 + 10 HIGH-BPM TRACKS',
    priceLabel: '$4.99 (STEAM)',
    bpmRange: '168-180 BPM',
    vibe: 'HYPER-FUNK & BRASS ANTHEMS',
    accent: '#ff22bb',
    chapterCount: 1,
    trackCount: 10
  },
  {
    id: 'dlc_gold_radio_pack',
    steamAppId: 3990030,
    title: 'VOL.03 // PIRATE GOLD SOUNDTEST',
    subtitle: 'CLASSIC REMIXES + BONUS SKINS',
    priceLabel: '$2.99 (STEAM)',
    bpmRange: '130-174 BPM',
    vibe: 'REMASTERED Y2K ARCHIVE',
    accent: '#ffd700',
    chapterCount: 0,
    trackCount: 6
  }
];

function readLeaderboards() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(LB_FILE)) {
      fs.writeFileSync(LB_FILE, JSON.stringify(SEED_LEADERBOARDS, null, 2));
      return JSON.parse(JSON.stringify(SEED_LEADERBOARDS));
    }
    return { ...SEED_LEADERBOARDS, ...JSON.parse(fs.readFileSync(LB_FILE, 'utf8')) };
  } catch {
    return JSON.parse(JSON.stringify(SEED_LEADERBOARDS));
  }
}

function writeLeaderboards(data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(LB_FILE, JSON.stringify(data, null, 2));
  } catch {}
}

function sanitizeBoard(b) {
  return String(b || 'global').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'global';
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= 131072) chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

const rooms = new Map();
const ROOM_TTL_MS = 10 * 60 * 1000;

function cleanupRooms() {
  const now = Date.now();
  for (const [code, r] of rooms.entries()) {
    if (now - r.updatedAt > ROOM_TTL_MS) rooms.delete(code);
  }
}

function makeRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) code += chars[crypto.randomInt(chars.length)];
  return rooms.has(code) ? makeRoomCode() : code;
}

function serveStaticFile(res, safeRoot, relPath) {
  const target = path.resolve(safeRoot, relPath);
  if (target !== safeRoot && !target.startsWith(safeRoot + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.stat(target, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(target).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const p = decodeURIComponent(url.pathname);

  if (p === '/api/leaderboard' && req.method === 'GET') {
    const board = sanitizeBoard(url.searchParams.get('board'));
    const all = readLeaderboards();
    const rows = Array.isArray(all[board]) ? all[board] : [];
    sendJson(res, 200, { board, source: 'local_portable', steamAppIdReady: true, entries: rows.slice(0, 50) });
    return;
  }

  if (p === '/api/leaderboard' && req.method === 'POST') {
    const body = await readBody(req);
    const board = sanitizeBoard(body?.board);
    const name = String(body?.name || 'KLX').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 6) || 'KLX';
    const score = Math.max(0, Math.min(99999999, Math.round(Number(body?.score) || 0)));
    const char = String(body?.char || 'KLAX').toUpperCase().slice(0, 12);
    const mode = String(body?.mode || 'STORY').toUpperCase().slice(0, 12);
    if (score <= 0) {
      sendJson(res, 400, { error: 'Score must be positive.' });
      return;
    }
    const all = readLeaderboards();
    const list = Array.isArray(all[board]) ? all[board] : [];
    const entry = { name, score, char, mode, date: new Date().toISOString().slice(0, 10) };
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    all[board] = list.slice(0, 50);
    writeLeaderboards(all);
    const rank = all[board].findIndex(r => r === entry) + 1;
    sendJson(res, 200, { ok: true, board, rank, entry, entries: all[board].slice(0, 50) });
    return;
  }

  if (p === '/api/dlc' && req.method === 'GET') {
    sendJson(res, 200, { schema: 1, steamReady: true, itchDemoSupported: true, packs: DLC_MANIFEST });
    return;
  }

  if (p === '/api/duel/rooms' && req.method === 'GET') {
    cleanupRooms();
    const list = [];
    for (const r of rooms.values()) {
      if (r.status === 'waiting') {
        list.push({ code: r.code, hostName: r.p1.name, hostChar: r.p1.char, bpm: r.bpm, trackTitle: r.trackTitle, createdAt: r.createdAt });
      }
    }
    sendJson(res, 200, { rooms: list.slice(0, 20) });
    return;
  }

  if (p === '/api/duel/rooms' && req.method === 'POST') {
    cleanupRooms();
    const body = await readBody(req);
    const code = makeRoomCode();
    const now = Date.now();
    const room = {
      code,
      seed: `MP-${code}-${Math.round(Number(body?.bpm) || 166)}`,
      bpm: Math.max(110, Math.min(200, Math.round(Number(body?.bpm) || 166))),
      trackTitle: String(body?.trackTitle || 'TOKYO DUEL').slice(0, 28),
      status: 'waiting',
      startAt: 0,
      createdAt: now,
      updatedAt: now,
      p1: { name: String(body?.name || 'KLAX').toUpperCase().slice(0, 10), char: String(body?.char || 'KLAX').toUpperCase().slice(0, 12), push: 0, combo: 0, stunOut: 0, lastHit: 0, hp: 50, finished: false },
      p2: null
    };
    rooms.set(code, room);
    sendJson(res, 200, { ok: true, slot: 'p1', room });
    return;
  }

  const duelMatch = p.match(/^\/api\/duel\/rooms\/([^/]+)(?:\/(join|sync))?$/);
  if (duelMatch) {
    cleanupRooms();
    const code = duelMatch[1].toUpperCase();
    const action = duelMatch[2];
    const room = rooms.get(code);
    if (req.method === 'DELETE' && !action) {
      rooms.delete(code);
      sendJson(res, 200, { ok: true });
      return;
    }
    if (!room) {
      sendJson(res, 404, { error: 'Room not found.' });
      return;
    }
    if (action === 'join' && req.method === 'POST') {
      if (room.p2 && room.status !== 'waiting') {
        sendJson(res, 409, { error: 'Room is already full.' });
        return;
      }
      const body = await readBody(req);
      room.p2 = { name: String(body?.name || 'RIVAL').toUpperCase().slice(0, 10), char: String(body?.char || 'NYX-88').toUpperCase().slice(0, 12), push: 0, combo: 0, stunOut: 0, lastHit: 0, hp: 50, finished: false };
      room.status = 'playing';
      room.startAt = Date.now() + 2600;
      room.updatedAt = Date.now();
      sendJson(res, 200, { ok: true, slot: 'p2', room });
      return;
    }
    if (action === 'sync' && req.method === 'POST') {
      const body = await readBody(req);
      const slot = body?.slot === 'p2' ? 'p2' : 'p1';
      const me = room[slot];
      if (me) {
        if (typeof body?.push === 'number') me.push = Math.max(-100, Math.min(200, body.push));
        if (typeof body?.combo === 'number') me.combo = Math.max(0, Math.round(body.combo));
        if (typeof body?.stunOut === 'number') me.stunOut = Math.max(0, Math.round(body.stunOut));
        if (typeof body?.finished === 'boolean') me.finished = body.finished;
        me.lastHit = Date.now();
      }
      if (room.p1 && room.p2) {
        const net = Math.max(0, Math.min(100, 50 + (room.p1.push - room.p2.push)));
        room.p1.hp = Math.round(net);
        room.p2.hp = Math.round(100 - net);
        if (net <= 0 || net >= 100 || (room.p1.finished && room.p2.finished)) room.status = 'finished';
      }
      room.updatedAt = Date.now();
      sendJson(res, 200, { ok: true, serverTime: Date.now(), room });
      return;
    }
  }

  if (p.startsWith('/src/')) {
    serveStaticFile(res, path.join(ROOT, 'src'), p.slice('/src/'.length));
    return;
  }
  if (p.startsWith('/styles/')) {
    serveStaticFile(res, path.join(ROOT, 'styles'), p.slice('/styles/'.length));
    return;
  }
  serveStaticFile(res, ROOT, 'index.html');
});

function openGameWindow(url) {
  if (process.platform === 'win32') {
    // Try Edge/Chrome chromeless app window, fall back to default browser
    const edgePaths = [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    ];
    for (const exe of edgePaths) {
      if (fs.existsSync(exe)) {
        const child = spawn(exe, [`--app=${url}`, '--window-size=1280,720'], { detached: true, stdio: 'ignore' });
        child.unref();
        return;
      }
    }
    execFile('cmd', ['/c', 'start', '', url], () => {});
  } else if (process.platform === 'darwin') {
    const chromeApp = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    if (fs.existsSync(chromeApp)) {
      const child = spawn(chromeApp, [`--app=${url}`, '--window-size=1280,720'], { detached: true, stdio: 'ignore' });
      child.unref();
      return;
    }
    execFile('open', [url], () => {});
  } else {
    execFile('xdg-open', [url], () => {});
  }
}

function listenWithFallback(port, attemptsLeft = 5) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      listenWithFallback(port + 1, attemptsLeft - 1);
    } else if (err.code === 'EADDRINUSE') {
      server.listen(0, '127.0.0.1');
    } else {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    const addr = server.address();
    const activePort = typeof addr === 'object' && addr ? addr.port : port;
    const gameUrl = `http://127.0.0.1:${activePort}`;
    console.log('');
    console.log('===============================================');
    console.log('  JAWBREAKER // SDF-99 — PORTABLE ARCADE DECK  ');
    console.log(`  Playing at: ${gameUrl}`);
    console.log('  Close this window or press Ctrl+C to quit.   ');
    console.log('===============================================');
    console.log('');
    if (!NO_OPEN) openGameWindow(gameUrl);
  });
}

listenWithFallback(PREFERRED_PORT);
