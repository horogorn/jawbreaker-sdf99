import { CHAPTERS, DUEL_RIVALS } from '../core/constants.js';
import { cyrb128, mulberry32 } from '../core/rng.js';
import { EDITION } from '../core/platform.js';

const ARCHETYPE_INFO = [
  { id: 'msr_tokyo',    name: 'MSR TOKYO GARAGE',  bpmRange: [130, 136] },
  { id: 'noir',         name: 'CYBER-NOIR DNB',    bpmRange: [160, 164] },
  { id: 'shibuya_funk', name: 'SHIBUYA BOUNCE',    bpmRange: [142, 148] },
  { id: 'dreamcast',    name: 'DREAMCAST ANTHEM',  bpmRange: [166, 170] },
  { id: 'hyperfunk',    name: 'HYPER-FUNK JUNGLE', bpmRange: [172, 176] }
];

const CHAPTER_LAYOUT = [
  { l: 1,  type: 'song', x: 24,  y: 132, short: '01', waveType: 1, bpmOffset: -6 },
  { l: 2,  type: 'song', x: 54,  y: 96,  short: '02', waveType: 1, bpmOffset: -2 },
  { l: 3,  type: 'song', x: 88,  y: 66,  short: '03', waveType: 2, bpmOffset: 0  },
  { l: 4,  type: 'shop', x: 118, y: 126, short: 'S1', waveType: 0, bpmOffset: 0  },
  { l: 5,  type: 'duel', x: 152, y: 60,  short: 'D1', waveType: 0, bpmOffset: 0  },
  { l: 6,  type: 'song', x: 184, y: 124, short: '06', waveType: 2, bpmOffset: 2  },
  { l: 7,  type: 'song', x: 214, y: 58,  short: '07', waveType: 2, bpmOffset: 4  },
  { l: 8,  type: 'shop', x: 238, y: 130, short: 'S2', waveType: 0, bpmOffset: 0  },
  { l: 9,  type: 'duel', x: 266, y: 64,  short: 'D2', waveType: 0, bpmOffset: 0  },
  { l: 10, type: 'boss', x: 296, y: 108, short: 'B!', waveType: 3, bpmOffset: 4  }
];

const LEVEL_TITLES = {
  1: ['TRAINING: LANES', 'TRAINING: ARMS', 'SHIBUYA ON-RAMP', 'DECK STORE 01', 'PATCH-07 DUEL', 'BAYSIDE CRUISE', 'NEON OVERPASS', 'DECK STORE 02', 'STATIC DUEL', 'VEX MK-I BOSS'],
  2: ['RAIN SIGNAL', 'PIER 09 DNB', 'SUBWAY ECHO', 'HARBOR STORE 01', 'ECHO DUEL I', 'FOG HORIZON', 'DEEP CHANNEL', 'HARBOR STORE 02', 'STATIC DUEL II', 'REAPER ECHO'],
  3: ['ARCADE LOBBY', 'TOKEN BOUNCE', 'SHIBUYA JAM', 'CABINET STORE 01', 'PATCH DUEL II', 'SCRATCH ALLEY', 'FUNK OVERLOAD', 'CABINET STORE 02', 'STATIC DUEL III', 'DISCO CIPHER'],
  4: ['CLOUDBREAK', 'JETSTREAM 168', 'COBALT LOOP', 'SKY STORE 01', 'PATCH DUEL III', 'SOLAR TOWER', 'ORBIT BREAK', 'SKY STORE 02', 'STATIC DUEL IV', 'SKYLINE AGENT'],
  5: ['VAULT AIRLOCK', 'REDLINE AMEN', 'STATIC STORM', 'BLACK STORE 01', 'PATCH FINAL', 'CORE BREACH', 'SIGNAL OVERRUN', 'BLACK STORE 02', 'STATIC FINAL', 'PRIME WARDEN VEX']
};

function buildAllNodesAndEdges() {
  const nodes = [];
  const edges = [];

  CHAPTERS.forEach(ch => {
    const titles = LEVEL_TITLES[ch.id] || LEVEL_TITLES[1];
    CHAPTER_LAYOUT.forEach((slot, idx) => {
      const id = `CH${ch.id}_L${slot.l}`;
      const prevId = slot.l === 1 ? (ch.id > 1 ? `CH${ch.id - 1}_L10` : null) : `CH${ch.id}_L${slot.l - 1}`;
      const isTut = ch.id === 1 && (slot.l === 1 || slot.l === 2);
      const rivalId = slot.l === 5 ? 'tank' : 'cypher';
      const num = String(slot.l).padStart(2, '0');
      const title = `${ch.code}-${num} // ${titles[idx]}`;

      let desc = `${ch.name} — ${ch.subtitle}.`;
      if (isTut && slot.l === 1) {
        desc = 'TRAINING GROUNDS 01: Learn the 3 middle lanes with DJ PATCH-07 by your side!';
      } else if (isTut && slot.l === 2) {
        desc = 'TRAINING GROUNDS 02: Master left & right arm parries and beat timing!';
      } else if (slot.type === 'shop') {
        desc = 'Permanent Story Store. Upgrades & heads persist across all 5 chapters!';
      } else if (slot.type === 'duel') {
        const rv = DUEL_RIVALS[rivalId];
        desc = `2D Tone Battle vs ${rv.name}! Beat them for a permanent Story perk.`;
      } else if (slot.type === 'boss') {
        desc = `${ch.code} Boss: ${ch.bossName}. Defeat to unlock the next chapter!`;
      }

      nodes.push({
        id,
        chapter: ch.id,
        level: slot.l,
        type: slot.type,
        isTutorial: isTut,
        archId: ch.archId,
        rivalId: slot.type === 'duel' ? rivalId : undefined,
        introDialogue: slot.type === 'duel'
          ? (rivalId === 'tank' ? (ch.id === 1 ? 'patch_intro' : undefined) : (ch.id === 1 ? 'static_intro' : undefined))
          : (slot.type === 'boss' && ch.id === 5 ? 'vex_intro' : undefined),
        winDialogue: slot.type === 'duel' && ch.id === 1
          ? (rivalId === 'tank' ? 'patch_win' : 'static_win')
          : undefined,
        title,
        short: slot.short,
        seed: `CH${ch.id}-L${slot.l}-${ch.archId.toUpperCase()}`,
        waveType: slot.waveType,
        bpmOffset: slot.bpmOffset + (ch.id - 1) * 1,
        x: slot.x,
        y: slot.y,
        requires: prevId ? [prevId] : [],
        desc
      });

      if (slot.l > 1) {
        edges.push([`CH${ch.id}_L${slot.l - 1}`, id]);
      }
    });
  });

  return { nodes, edges };
}

const BUILT = buildAllNodesAndEdges();
export const STORY_NODES = BUILT.nodes;
export const STORY_EDGES = BUILT.edges;

export function getNodesForChapter(chId) {
  return STORY_NODES.filter(n => n.chapter === chId);
}

export function getEdgesForChapter(chId) {
  const prefix = `CH${chId}_`;
  return STORY_EDGES.filter(([a, b]) => a.startsWith(prefix) && b.startsWith(prefix));
}

export function isChapterLockedByDemo(chId, meta) {
  return chId > 1 && EDITION.isDemo(meta);
}

const trackMetaCache = new Map();

export function resolveTrackMeta(node) {
  if (!node) return { bpm: 132, genre: 'MSR TOKYO GARAGE', archId: 'msr_tokyo', badge: '132' };
  if (trackMetaCache.has(node.id)) return trackMetaCache.get(node.id);
  const arch = ARCHETYPE_INFO.find(a => a.id === node.archId) || ARCHETYPE_INFO[0];
  let info;
  if (node.type === 'shop') {
    info = { bpm: 132, genre: 'LOUNGE // STORE', archId: node.archId || 'msr_tokyo', badge: 'SHOP' };
  } else if (node.type === 'duel') {
    const rival = DUEL_RIVALS[node.rivalId] || DUEL_RIVALS.tank;
    const adjBpm = rival.id === 'tank'
      ? Math.max(132, arch.bpmRange[0] + node.chapter * 2)
      : Math.max(144, arch.bpmRange[1] + node.chapter * 2);
    info = {
      bpm: adjBpm,
      genre: arch.name,
      archId: arch.id,
      badge: `${adjBpm}`
    };
  } else if (node.type === 'boss') {
    const bBpm = arch.bpmRange[1] + 4;
    info = { bpm: bBpm, genre: `${arch.name} BOSS`, archId: arch.id, badge: `${bBpm}` };
  } else {
    const rng = mulberry32(cyrb128(node.seed)[0]);
    const [bMin, bMax] = arch.bpmRange;
    const baseBpm = Math.floor(bMin + rng() * (bMax - bMin + 1));
    const finalBpm = Math.max(124, baseBpm + (node.bpmOffset || 0));
    info = { bpm: finalBpm, genre: arch.name, archId: arch.id, badge: `${finalBpm}` };
  }
  trackMetaCache.set(node.id, info);
  return info;
}

export function getNodeById(id) {
  return STORY_NODES.find(node => node.id === id) || null;
}

export function isNodeUnlocked(id, meta) {
  const node = getNodeById(id);
  if (!node) return false;
  if (isChapterLockedByDemo(node.chapter, meta)) return false;
  // Allow jumping straight into L1 of any chapter whose previous boss is cleared OR Ch.1 L1
  if (node.level === 1 && node.chapter === 1) return true;
  const cleared = (meta.storySave && meta.storySave.clearedNodes) || meta.clearedNodes || {};
  // Convenience for players who want to test chapters in Full edition: L1 of Ch.2+ unlocks after previous chapter boss
  if (!node.requires || !node.requires.length) return true;
  return node.requires.every(req => !!cleared[req]);
}

export function getNextNode(id) {
  const idx = STORY_NODES.findIndex(n => n.id === id);
  if (idx >= 0 && idx + 1 < STORY_NODES.length) return STORY_NODES[idx + 1];
  return null;
}
