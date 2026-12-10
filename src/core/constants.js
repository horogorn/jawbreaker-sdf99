export const META_KEY = 'jawbreaker_sdf99_meta_v1';

export const RES_PRESETS = [
  [224, 140],
  [160, 100],
  [320, 200]
];

export const MATRIX_QUOTES = [
  '"THERE IS NO SPOON. ONLY TEETH."',
  '"FREE YOUR JAW. THE REST WILL FOLLOW."',
  '"TAKE THE RED PILL. CRUNCH THE RABBIT HOLE."',
  '"WELCOME TO THE DESERT OF THE REAL."',
  '"STOP TRYING TO BITE ME AND BITE ME."',
  '"YOU HAVE BEEN LIVING IN A DREAM WORLD, REAPER."',
  '"FATAL EXCEPTION: DEATH.EXE QUARANTINED."'
];

export const COSMETICS_CATALOG = [
  { id: 'shades', name: 'PINCE-NEZ SHADES', cost: 100, desc: 'Glossy cyber-noir lenses sculpted directly onto the skull.' },
  { id: 'halo',   name: 'CYBER HALO',       cost: 120, desc: 'Spinning iridescent SDF torus floating over the cranium.' },
  { id: 'horns',  name: 'ONI HORNS',        cost: 150, desc: 'Twin curved phosphor horns blended into the brow ridge.' },
  { id: 'grillz', name: 'CHROME GRILLZ',    cost: 180, desc: 'Solid 24K specular gold teeth ridges.' }
];

export const ARTIFACTS_CATALOG = [
  { id: 'redpill',   name: 'RED PILL METABOLISM', cost: 140, desc: 'Wider PERFECT beat window + 2.5x on-beat multiplier.' },
  { id: 'chrono',    name: 'CHRONO VERTEBRAE',    cost: 160, desc: 'Slows incoming Z-space projectiles by 15%.' },
  { id: 'phalanges', name: 'PHANTOM PHALANGES',   cost: 180, desc: 'Floating SDF hands expand bite radius & deflect 1 mine/wave.' },
  { id: 'overclock', name: 'OVERCLOCKED JAW',     cost: 200, desc: '25% wider bite net + faster jaw recoil lunge.' }
];

export const DEFAULT_META = {
  bits: 250,
  nodeStars: {},
  clearedNodes: {},
  ownedCosmetics: {},
  equippedCosmetics: {},
  ownedArtifacts: {},
  equippedArtifacts: {},
  leaderboard: [
    { name: 'NEO', score: 24500 },
    { name: 'TRN', score: 19200 },
    { name: 'MRP', score: 15800 },
    { name: 'TNK', score: 12400 },
    { name: 'CYP', score: 9600 },
    { name: 'RPR', score: 7200 },
    { name: 'SMT', score: 5100 },
    { name: 'ORC', score: 3400 }
  ]
};

export const SOFT_RAILS = [
  { x: -0.78, y:  0.34 }, // Top-Left
  { x:  0.78, y:  0.34 }, // Top-Right
  { x:  0.00, y:  0.00 }, // Center
  { x: -0.78, y: -0.34 }, // Bottom-Left
  { x:  0.78, y: -0.34 }  // Bottom-Right
];

export const HEAD_ROWS = [-0.34, 0.0, 0.34];
export const ROW_KEY_MAP = {
  KeyW: 2,
  KeyS: 1,
  KeyX: 0
};
export const CENTER_ROW_COLORS = {
  0: '#b44dff',
  1: '#d4ff00',
  2: '#00ffff'
};

export const LANE_SLOTS = {
  left:      { x: -0.78, y:  0.00, col: 'left',   row: 1 },
  centerBot: { x:  0.00, y: -0.34, col: 'center', row: 0 },
  centerMid: { x:  0.00, y:  0.00, col: 'center', row: 1 },
  centerTop: { x:  0.00, y:  0.34, col: 'center', row: 2 },
  right:     { x:  0.78, y:  0.00, col: 'right',  row: 1 }
};

export const RUN_UPGRADES = [
  { id: 'reach',    name: 'CERVICAL EXTENSION', cost: 20, desc: 'Longer lunge reach & wider chomp radius.' },
  { id: 'titanium', name: 'TITANIUM ENAMEL',    cost: 25, desc: 'Shatter Gold Brass Prisms in 1 bite even on Graze.' },
  { id: 'ribring',  name: 'RESONANT RIBCAGE',   cost: 30, desc: 'PERFECT crunches emit a shockwave clearing nearby orbs.' },
  { id: 'heal',     name: 'RINGING PAYPHONE',   cost: 18, desc: 'Restore +1 Integrity bar immediately.' }
];

export const CHEER_WORDS = ['CRUNCH!!', 'PERFECT!!', 'SICK!!', 'ON BEAT!!', 'MATRIX!!', 'GROOVE!!'];

export const STEM_COLORS = {
  lead:  '#00ffff',
  bass:  '#ff00cc',
  brass: '#ffd700',
  drum:  '#ff8800',
  boss:  '#ff2244'
};