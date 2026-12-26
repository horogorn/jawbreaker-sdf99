import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '128kb' }));
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache');
  next();
});

// =========================================================================
// 1. PERSISTENT GLOBAL LEADERBOARDS (Steamworks-compatible REST adapter)
// =========================================================================
const DATA_DIR = path.join(__dirname, 'data');
const LB_FILE = path.join(DATA_DIR, 'leaderboards.json');

const SEED_LEADERBOARDS = {
  global: [
    { name: 'KLX', score: 24500, char: 'KLAX', mode: 'STORY', date: '2026-12-01' },
    { name: 'MSR', score: 22100, char: 'GOLDIE-X', mode: 'DOJO', date: '2026-12-04' },
    { name: 'NYX', score: 19800, char: 'NYX-88', mode: 'STORY', date: '2026-12-06' },
    { name: 'PT7', score: 17400, char: 'BEAT-BOT', mode: 'DOJO', date: '2026-12-08' },
    { name: 'STC', score: 15800, char: 'ZERO-K', mode: 'STORY', date: '2026-12-10' },
    { name: 'VEX', score: 12400, char: 'KLAX', mode: 'DOJO', date: '2026-12-12' },
    { name: 'AMN', score: 9600, char: 'NYX-88', mode: 'STORY', date: '2026-12-15' },
    { name: 'DUB', score: 7200, char: 'GOLDIE-X', mode: 'STORY', date: '2026-12-18' }
  ],
  daily: [
    { name: 'MSR', score: 14200, char: 'KLAX', mode: 'DAILY', date: new Date().toISOString().slice(0, 10) },
    { name: 'NYX', score: 11800, char: 'NYX-88', mode: 'DAILY', date: new Date().toISOString().slice(0, 10) },
    { name: 'JSR', score: 9400, char: 'GOLDIE-X', mode: 'DAILY', date: new Date().toISOString().slice(0, 10) }
  ],
  duel: [
    { name: 'STC', score: 18, char: 'NYX-88', mode: 'DUEL', date: '2026-12-14' },
    { name: 'PT7', score: 12, char: 'BEAT-BOT', mode: 'DUEL', date: '2026-12-16' },
    { name: 'KLX', score: 9, char: 'KLAX', mode: 'DUEL', date: '2026-12-20' }
  ]
};

function readLeaderboards() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(LB_FILE)) {
      fs.writeFileSync(LB_FILE, JSON.stringify(SEED_LEADERBOARDS, null, 2));
      return JSON.parse(JSON.stringify(SEED_LEADERBOARDS));
    }
    const raw = JSON.parse(fs.readFileSync(LB_FILE, 'utf8'));
    return { ...SEED_LEADERBOARDS, ...raw };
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
  const clean = String(b || 'global').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return clean || 'global';
}

app.get('/api/leaderboard', (req, res) => {
  const board = sanitizeBoard(req.query.board);
  const all = readLeaderboards();
  const rows = Array.isArray(all[board]) ? all[board] : [];
  res.json({
    board,
    source: 'global_api',
    steamAppIdReady: true,
    entries: rows.slice(0, 50)
  });
});

app.post('/api/leaderboard', (req, res) => {
  const board = sanitizeBoard(req.body?.board);
  const rawName = String(req.body?.name || 'KLX').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 6);
  const name = rawName || 'KLX';
  const score = Math.max(0, Math.min(99999999, Math.round(Number(req.body?.score) || 0)));
  const char = String(req.body?.char || 'KLAX').toUpperCase().slice(0, 12);
  const mode = String(req.body?.mode || 'STORY').toUpperCase().slice(0, 12);
  if (score <= 0) {
    res.status(400).json({ error: 'Score must be positive.' });
    return;
  }
  const all = readLeaderboards();
  const list = Array.isArray(all[board]) ? all[board] : [];
  const entry = {
    name,
    score,
    char,
    mode,
    date: new Date().toISOString().slice(0, 10)
  };
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  all[board] = list.slice(0, 50);
  writeLeaderboards(all);
  const rank = all[board].findIndex(r => r === entry) + 1;
  res.json({ ok: true, board, rank, entry, entries: all[board].slice(0, 50) });
});

// =========================================================================
// 2. STEAM DLC MANIFEST (Chapters & Music Pack Registry)
// =========================================================================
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
    trackCount: 10,
    tracks: [
      { id: 'DLC1_T1', title: 'SHUTO EXPRESSWAY 99', bpm: 136, arch: 'msr_tokyo' },
      { id: 'DLC1_T2', title: 'RAIN ON RAINBOW BRIDGE', bpm: 138, arch: 'noir' },
      { id: 'DLC1_T3', title: 'GINZA MIDNIGHT DRIFT', bpm: 142, arch: 'shibuya_funk' }
    ]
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
    trackCount: 10,
    tracks: [
      { id: 'DLC2_T1', title: 'REDLINE AMEN 176', bpm: 176, arch: 'hyperfunk' },
      { id: 'DLC2_T2', title: 'TURBO DUBPLATE', bpm: 178, arch: 'dreamcast' },
      { id: 'DLC2_T3', title: 'ZERO-G TOUGE', bpm: 180, arch: 'hyperfunk' }
    ]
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
    trackCount: 6,
    tracks: [
      { id: 'DLC3_T1', title: 'TOKYO BONUS MIX (99)', bpm: 132, arch: 'msr_tokyo' },
      { id: 'DLC3_T2', title: 'DEAD-AIR LOUNGE', bpm: 128, arch: 'noir' }
    ]
  }
];

app.get('/api/dlc', (req, res) => {
  res.json({
    schema: 1,
    steamReady: true,
    itchDemoSupported: true,
    packs: DLC_MANIFEST
  });
});

// =========================================================================
// 3. ONLINE 2D TONE BATTLE MULTIPLAYER ROOMS (REST Matchmaking + State Sync)
// =========================================================================
const rooms = new Map(); // code -> room object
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

app.get('/api/duel/rooms', (req, res) => {
  cleanupRooms();
  const list = [];
  for (const r of rooms.values()) {
    if (r.status === 'waiting') {
      list.push({
        code: r.code,
        hostName: r.p1.name,
        hostChar: r.p1.char,
        bpm: r.bpm,
        trackTitle: r.trackTitle,
        createdAt: r.createdAt
      });
    }
  }
  res.json({ rooms: list.slice(0, 20) });
});

app.post('/api/duel/rooms', (req, res) => {
  cleanupRooms();
  const code = makeRoomCode();
  const name = String(req.body?.name || 'KLAX').toUpperCase().slice(0, 10);
  const char = String(req.body?.char || 'KLAX').toUpperCase().slice(0, 12);
  const bpm = Math.max(110, Math.min(200, Math.round(Number(req.body?.bpm) || 166)));
  const trackTitle = String(req.body?.trackTitle || 'TOKYO DUEL').slice(0, 28);
  const seed = 'MP-' + code + '-' + bpm;
  const now = Date.now();
  const room = {
    code,
    seed,
    bpm,
    trackTitle,
    status: 'waiting', // waiting | playing | finished
    startAt: 0,
    createdAt: now,
    updatedAt: now,
    p1: { name, char, push: 0, combo: 0, stunOut: 0, lastHit: 0, hp: 50, finished: false },
    p2: null
  };
  rooms.set(code, room);
  res.json({ ok: true, slot: 'p1', room });
});

app.post('/api/duel/rooms/:code/join', (req, res) => {
  cleanupRooms();
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'Room not found.' });
    return;
  }
  if (room.p2 && room.status !== 'waiting') {
    res.status(409).json({ error: 'Room is already full.' });
    return;
  }
  const name = String(req.body?.name || 'RIVAL').toUpperCase().slice(0, 10);
  const char = String(req.body?.char || 'NYX-88').toUpperCase().slice(0, 12);
  room.p2 = { name, char, push: 0, combo: 0, stunOut: 0, lastHit: 0, hp: 50, finished: false };
  room.status = 'playing';
  room.startAt = Date.now() + 2600;
  room.updatedAt = Date.now();
  res.json({ ok: true, slot: 'p2', room });
});

app.post('/api/duel/rooms/:code/sync', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    res.status(404).json({ error: 'Room expired.' });
    return;
  }
  const slot = req.body?.slot === 'p2' ? 'p2' : 'p1';
  const me = room[slot];
  if (me) {
    if (typeof req.body?.push === 'number') me.push = Math.max(-100, Math.min(200, req.body.push));
    if (typeof req.body?.combo === 'number') me.combo = Math.max(0, Math.round(req.body.combo));
    if (typeof req.body?.stunOut === 'number') me.stunOut = Math.max(0, Math.round(req.body.stunOut));
    if (typeof req.body?.finished === 'boolean') me.finished = req.body.finished;
    me.lastHit = Date.now();
  }
  if (room.p1 && room.p2) {
    const netVoltage = Math.max(0, Math.min(100, 50 + (room.p1.push - room.p2.push)));
    room.p1.hp = Math.round(netVoltage);
    room.p2.hp = Math.round(100 - netVoltage);
    if (netVoltage <= 0 || netVoltage >= 100 || (room.p1.finished && room.p2.finished)) {
      room.status = 'finished';
    }
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, serverTime: Date.now(), room });
});

app.delete('/api/duel/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  rooms.delete(code);
  res.json({ ok: true });
});

// =========================================================================
// 4. STATIC ASSETS
// =========================================================================
const setMime = (res, filePath) => {
  if (filePath.endsWith('.js')) {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  } else if (filePath.endsWith('.css')) {
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
  }
};

app.use('/src', express.static(path.join(__dirname, 'src'), { setHeaders: setMime }));
app.use('/styles', express.static(path.join(__dirname, 'styles'), { setHeaders: setMime }));

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`JAWBREAKER // SDF-99 running at http://${HOST}:${PORT}`);
});
