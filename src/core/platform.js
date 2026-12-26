// Platform abstraction layer: itch.io Demo flag, Steamworks Leaderboards, DLC Packs & Online Duel Client

const urlParams = (typeof window !== 'undefined' && window.location)
  ? new URLSearchParams(window.location.search)
  : new URLSearchParams();

const FORCE_DEMO = urlParams.get('demo') === '1' || urlParams.get('edition') === 'demo';

export const EDITION = {
  buildTarget: FORCE_DEMO ? 'ITCH_DEMO' : 'FULL_STEAM',
  version: '1.0.0-rc1',
  demoChaptersAllowed: 1,
  demoLevelsAllowed: 10,
  isDemo(meta) {
    if (FORCE_DEMO) return true;
    return !!(meta && meta.demoPreview);
  },
  getLabel(meta) {
    return this.isDemo(meta) ? 'ITCH.IO DEMO' : 'FULL // STEAM READY';
  }
};

// =========================================================================
// GLOBAL LEADERBOARD PROVIDER (Web API <-> Steamworks ISteamUserStats hook)
// =========================================================================
export const LeaderboardProvider = {
  async fetchBoard(board = 'global') {
    // Future Steam Electron/Tauri wrapper hook:
    if (typeof window !== 'undefined' && window.steamworks?.leaderboards?.download) {
      try {
        return await window.steamworks.leaderboards.download(board);
      } catch {}
    }
    try {
      const res = await fetch(`/api/leaderboard?board=${encodeURIComponent(board)}`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch {
      return { board, source: 'local_offline', entries: [] };
    }
  },
  async submitScore(board, { name, score, char, mode }) {
    if (typeof window !== 'undefined' && window.steamworks?.leaderboards?.upload) {
      try {
        await window.steamworks.leaderboards.upload(board, score, { name, char, mode });
      } catch {}
    }
    try {
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ board, name, score, char, mode })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch {
      return { ok: false, offline: true };
    }
  }
};

// =========================================================================
// DLC REGISTRY (Steam BIsDlcInstalled hook + Express manifest)
// =========================================================================
export const DEFAULT_DLC_PACKS = [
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

export const DlcRegistry = {
  packs: [...DEFAULT_DLC_PACKS],
  async refresh() {
    try {
      const res = await fetch('/api/dlc');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.packs) && data.packs.length) {
          this.packs = data.packs;
        }
      }
    } catch {}
    return this.packs;
  },
  isOwned(packId, meta) {
    if (typeof window !== 'undefined' && window.steamworks?.dlc?.isInstalled) {
      const pack = this.packs.find(p => p.id === packId);
      if (pack && window.steamworks.dlc.isInstalled(pack.steamAppId)) return true;
    }
    return !!(meta?.ownedDlc && meta.ownedDlc[packId]);
  }
};

// =========================================================================
// ONLINE 2D TONE BATTLE MULTIPLAYER CLIENT
// =========================================================================
export const MultiplayerClient = {
  async listRooms() {
    try {
      const res = await fetch('/api/duel/rooms');
      if (!res.ok) return [];
      const data = await res.json();
      return data.rooms || [];
    } catch {
      return [];
    }
  },
  async createRoom(payload) {
    const res = await fetch('/api/duel/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },
  async joinRoom(code, payload) {
    const res = await fetch(`/api/duel/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },
  async syncRoom(code, payload) {
    const res = await fetch(`/api/duel/rooms/${encodeURIComponent(code)}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },
  async leaveRoom(code) {
    if (!code) return;
    try {
      await fetch(`/api/duel/rooms/${encodeURIComponent(code)}`, { method: 'DELETE' });
    } catch {}
  }
};
