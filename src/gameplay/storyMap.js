export const STORY_NODES = [
  { id: 'TEACH_HANDS', type: 'teaching', stage: 'hands', title: 'T1 // HANDS', seed: 'TEACH-HANDS', waveType: 1, bpmOffset: 0, desc: 'Learn left and right hand slaps.' },
  { id: 'TEACH_HEAD', type: 'teaching', stage: 'head', title: 'T2 // CENTER HEAD', seed: 'TEACH-HEAD', waveType: 1, bpmOffset: 0, desc: 'Learn W, S and X row controls.' },
  { id: 'TEACH_HAZARDS', type: 'teaching', stage: 'hazards', title: 'T3 // HOLDS & PARRIES', seed: 'TEACH-HAZARDS', waveType: 1, bpmOffset: 0, desc: 'Learn Chomp-Holds and hazard parries.' },
  { id: 'S1_N1', type: 'song', title: '01 // UPLINK', seed: 'STORY-01-ALPHA', waveType: 1, bpmOffset: 0, desc: 'Full 64-beat warm-up track.' },
  { id: 'S1_N2', type: 'shop', title: '02 // OSSUARY', seed: 'STORY-02-SHOP', waveType: 0, bpmOffset: 0, desc: 'Install 1 of 3 cyber-upgrades.' },
  { id: 'S1_N3', type: 'song', title: '03 // OVERCLOCK', seed: 'STORY-03-BETA', waveType: 2, bpmOffset: 4, desc: 'Dense polyphonic chords & hazards.' },
  { id: 'S1_N4', type: 'shop', title: '04 // BLACKMKT', seed: 'STORY-04-SHOP', waveType: 0, bpmOffset: 0, desc: 'Install 1 of 3 cyber-upgrades.' },
  { id: 'S1_N5', type: 'song', title: '05 // HARDLINE', seed: 'STORY-05-GAMMA', waveType: 2, bpmOffset: 10, desc: 'High-speed pre-boss gauntlet.' },
  { id: 'S1_N6', type: 'boss', title: '06 // MORPHEUS', seed: 'STORY-06-BOSS', waveType: 3, bpmOffset: 6, desc: 'Dedicated Boss Duel: MORPHEUS.EXE.' }
];

export function getNodeById(id) {
  return STORY_NODES.find(node => node.id === id) || null;
}

export function isNodeUnlocked(id, meta) {
  const index = STORY_NODES.findIndex(node => node.id === id);
  if (index < 0) return false;
  if (index === 0) return true;
  const previous = STORY_NODES[index - 1];
  return !!(meta.clearedNodes && meta.clearedNodes[previous.id]);
}

export function getNextNode(id) {
  const index = STORY_NODES.findIndex(node => node.id === id);
  return index < 0 ? null : (STORY_NODES[index + 1] || null);
}
