export const AudioEngine = (() => {
  let ctx = null, master = null, compressor = null, musicBus = null, mediaDest = null;
  let echoDelay = null, echoSend = null, echoFb = null;
  let pulse25Wave = null, pulse12Wave = null, noiseBuf = null;
  let stemBuses = {};
  let muted = false, playing = false, paused = false;
  let trackMode = 'song'; // 'song' | 'theme_menu' | 'theme_map' | 'preview'
  let hitSfxMode = 'tactile'; // 'tactile' | 'musical' | 'off'
  let audioOffsetMs = 0;

  let bpm = 168, baseBpm = 168;
  let step16 = 0, nextNoteTime = 0, beatCount = 0;
  let onBeatCb = null;

  let currentSeedStr = 'RND-' + Math.floor(1000 + Math.random() * 9000);
  let currentSection = 'INTRO';
  let currentGenre = null;
  let currentChordFreqs = [174.61, 207.65, 261.63, 311.13]; // Fm7
  let currentChordRootFreq = 174.61;
  let songBars = [];
  let beatChart = [];
  let inhaleNodes = null;
  let bossMode = false;
  let bossPhase2 = false;
  let dropoutSteps = 0;
  let lastLeadFreq = 0;
  let eqLevels = [0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2];

  // =========================================================================
  // 1. HANDCRAFTED Y2K / JUNGLE MELODIC THEMES (Real A/B Songwriting!)
  // =========================================================================

  // THEME A: "DREAMCAST ANTHEM" (Bright, iconic 168 BPM — F Maj9 / D min9)
  // Chords: Dm9 -> G13 -> CMaj9 -> A7b9 (wait: transposed to F key center!)
  // Better: BbMaj9 -> C9 -> Am7 -> Dm9 (classic nostalgic Sega/PS2 arcade progression!)
  const DREAMCAST_CHORDS = [
    [58, 62, 65, 69, 72], // BbMaj9
    [60, 64, 67, 70, 74], // C9
    [57, 60, 64, 67, 71], // Am9
    [50, 57, 60, 64, 65]  // Dm9
  ];
  const DREAMCAST_BASS = [46, 48, 45, 38]; // Bb2, C3, A2, D2
  const DREAMCAST_HOOK_A = [
    // Bar 0 (BbMaj9): soaring heroic pickup + bell hook
    { b: 0, s: 0, m: 74, d: 0.22 }, { b: 0, s: 3, m: 77, d: 0.18 }, { b: 0, s: 6, m: 81, d: 0.30 },
    { b: 0, s: 10, m: 79, d: 0.16 }, { b: 0, s: 12, m: 77, d: 0.22 }, { b: 0, s: 14, m: 74, d: 0.16 },
    // Bar 1 (C9): rising answer
    { b: 1, s: 0, m: 76, d: 0.24 }, { b: 1, s: 3, m: 79, d: 0.20 }, { b: 1, s: 6, m: 84, d: 0.32 },
    { b: 1, s: 11, m: 81, d: 0.18 }, { b: 1, s: 14, m: 79, d: 0.16 },
    // Bar 2 (Am9): emotional leap
    { b: 2, s: 0, m: 79, d: 0.26 }, { b: 2, s: 3, m: 76, d: 0.18 }, { b: 2, s: 6, m: 72, d: 0.24 },
    { b: 2, s: 10, m: 74, d: 0.18 }, { b: 2, s: 12, m: 76, d: 0.28 },
    // Bar 3 (Dm9): crisp arcade turnaround
    { b: 3, s: 0, m: 77, d: 0.26 }, { b: 3, s: 4, m: 74, d: 0.22 }, { b: 3, s: 8, m: 72, d: 0.20 },
    { b: 3, s: 12, m: 69, d: 0.18 }, { b: 3, s: 14, m: 72, d: 0.16 }
  ];
  const DREAMCAST_HOOK_B = [
    // Bar 0: higher soaring climax chorus
    { b: 0, s: 0, m: 81, d: 0.24 }, { b: 0, s: 2, m: 82, d: 0.14 }, { b: 0, s: 4, m: 81, d: 0.22 },
    { b: 0, s: 7, m: 77, d: 0.20 }, { b: 0, s: 10, m: 74, d: 0.18 }, { b: 0, s: 12, m: 77, d: 0.22 },
    // Bar 1
    { b: 1, s: 0, m: 84, d: 0.28 }, { b: 1, s: 4, m: 82, d: 0.18 }, { b: 1, s: 6, m: 79, d: 0.22 },
    { b: 1, s: 10, m: 76, d: 0.18 }, { b: 1, s: 12, m: 79, d: 0.24 },
    // Bar 2
    { b: 2, s: 0, m: 83, d: 0.24 }, { b: 2, s: 3, m: 81, d: 0.18 }, { b: 2, s: 6, m: 79, d: 0.24 },
    { b: 2, s: 10, m: 76, d: 0.18 }, { b: 2, s: 14, m: 74, d: 0.18 },
    // Bar 3: triumphant resolve back up
    { b: 3, s: 0, m: 77, d: 0.22 }, { b: 3, s: 3, m: 79, d: 0.18 }, { b: 3, s: 6, m: 81, d: 0.30 },
    { b: 3, s: 12, m: 84, d: 0.22 }, { b: 3, s: 14, m: 81, d: 0.16 }
  ];

  // THEME B: "CYBER-NOIR ATMOSPHERIC" (Bittersweet PS1 Intelligent DnB — 162 BPM)
  // Progression: Fm9 -> EbMaj9 -> DbMaj7 -> Cm9
  const NOIR_CHORDS = [
    [53, 56, 60, 63, 67], // Fm9
    [51, 55, 58, 62, 65], // EbMaj9
    [49, 53, 56, 60, 63], // DbMaj7
    [48, 51, 55, 58, 62]  // Cm9
  ];
  const NOIR_BASS = [41, 39, 37, 36]; // F2, Eb2, Db2, C2
  const NOIR_HOOK_A = [
    // Bar 0 (Fm9): poignant breathy flute melody
    { b: 0, s: 0, m: 72, d: 0.30 }, { b: 0, s: 3, m: 75, d: 0.24 }, { b: 0, s: 6, m: 79, d: 0.38 },
    { b: 0, s: 11, m: 75, d: 0.20 }, { b: 0, s: 14, m: 72, d: 0.20 },
    // Bar 1 (EbMaj9)
    { b: 1, s: 0, m: 70, d: 0.32 }, { b: 1, s: 3, m: 74, d: 0.24 }, { b: 1, s: 6, m: 77, d: 0.36 },
    { b: 1, s: 11, m: 75, d: 0.22 }, { b: 1, s: 14, m: 74, d: 0.20 },
    // Bar 2 (DbMaj7): bittersweet lift
    { b: 2, s: 0, m: 72, d: 0.30 }, { b: 2, s: 3, m: 75, d: 0.24 }, { b: 2, s: 6, m: 80, d: 0.42 },
    { b: 2, s: 11, m: 77, d: 0.20 }, { b: 2, s: 14, m: 75, d: 0.20 },
    // Bar 3 (Cm9): jazzy cadence
    { b: 3, s: 0, m: 74, d: 0.28 }, { b: 3, s: 4, m: 72, d: 0.26 }, { b: 3, s: 8, m: 70, d: 0.26 },
    { b: 3, s: 12, m: 67, d: 0.22 }, { b: 3, s: 14, m: 68, d: 0.18 }
  ];
  const NOIR_HOOK_B = [
    // Bar 0: floating upper counter-melody
    { b: 0, s: 0, m: 80, d: 0.28 }, { b: 0, s: 3, m: 79, d: 0.22 }, { b: 0, s: 6, m: 75, d: 0.32 },
    { b: 0, s: 10, m: 72, d: 0.22 }, { b: 0, s: 14, m: 75, d: 0.20 },
    // Bar 1
    { b: 1, s: 0, m: 79, d: 0.30 }, { b: 1, s: 3, m: 77, d: 0.22 }, { b: 1, s: 6, m: 74, d: 0.34 },
    { b: 1, s: 12, m: 70, d: 0.24 },
    // Bar 2
    { b: 2, s: 0, m: 77, d: 0.28 }, { b: 2, s: 3, m: 80, d: 0.24 }, { b: 2, s: 6, m: 84, d: 0.38 },
    { b: 2, s: 12, m: 82, d: 0.22 }, { b: 2, s: 14, m: 80, d: 0.18 },
    // Bar 3
    { b: 3, s: 0, m: 79, d: 0.30 }, { b: 3, s: 6, m: 77, d: 0.24 }, { b: 3, s: 10, m: 75, d: 0.22 },
    { b: 3, s: 14, m: 74, d: 0.18 }
  ];

  // THEME C: "HYPER-FUNK BOSS" (Aggressive Shibuya-Kei Breakbeat — 174 BPM, Em9 / CMaj7 / Am9 / B7b9)
  const BOSS_CHORDS = [
    [52, 55, 59, 62, 66], // Em9
    [48, 52, 55, 59, 62], // CMaj9
    [45, 52, 55, 59, 60], // Am9
    [47, 51, 54, 57, 60]  // B7b9 (tense arcade boss dominant!)
  ];
  const BOSS_BASS = [40, 36, 33, 35]; // E2, C2, A1, B1
  const BOSS_HOOK_A = [
    // Syncopated call-and-response (saw = call, brass = answer)
    { b: 0, s: 0, m: 76, d: 0.18, v: 'saw' }, { b: 0, s: 3, m: 79, d: 0.16, v: 'saw' },
    { b: 0, s: 6, m: 83, d: 0.22, v: 'saw' }, { b: 0, s: 10, m: 79, d: 0.14, v: 'brass' },
    { b: 0, s: 12, m: 78, d: 0.16, v: 'brass' }, { b: 0, s: 14, m: 76, d: 0.14, v: 'saw' },
    // Bar 1
    { b: 1, s: 0, m: 79, d: 0.20, v: 'saw' }, { b: 1, s: 3, m: 76, d: 0.16, v: 'saw' },
    { b: 1, s: 6, m: 72, d: 0.22, v: 'saw' }, { b: 1, s: 10, m: 74, d: 0.14, v: 'brass' },
    { b: 1, s: 13, m: 76, d: 0.18, v: 'brass' },
    // Bar 2
    { b: 2, s: 0, m: 81, d: 0.22, v: 'saw' }, { b: 2, s: 3, m: 79, d: 0.16, v: 'saw' },
    { b: 2, s: 6, m: 76, d: 0.20, v: 'saw' }, { b: 2, s: 10, m: 72, d: 0.16, v: 'brass' },
    { b: 2, s: 12, m: 74, d: 0.18, v: 'brass' }, { b: 2, s: 14, m: 76, d: 0.14, v: 'saw' },
    // Bar 3: B7b9 tension spike!
    { b: 3, s: 0, m: 78, d: 0.18, v: 'brass' }, { b: 3, s: 3, m: 81, d: 0.16, v: 'saw' },
    { b: 3, s: 6, m: 84, d: 0.24, v: 'saw' }, { b: 3, s: 10, m: 83, d: 0.16, v: 'brass' },
    { b: 3, s: 12, m: 78, d: 0.16, v: 'brass' }, { b: 3, s: 14, m: 75, d: 0.16, v: 'saw' }
  ];

  // THEME D: "MSR TOKYO HIGHWAY" (Dreamcast 2-Step Liquid Garage — 132 BPM)
  // Inspired by Richard Jacques' Metropolis Street Racer Tokyo Bonus vibes!
  // Progression: DMaj9 -> Bm9 -> GMaj9 -> A13 (silky Tokyo night drive harmony)
  const MSR_CHORDS = [
    [50, 57, 61, 64, 66], // DMaj9
    [47, 54, 57, 61, 62], // Bm9
    [55, 59, 62, 66, 69], // GMaj9
    [57, 61, 64, 67, 73]  // A13
  ];
  const MSR_BASS = [38, 35, 43, 45]; // D2, B1, G2, A2
  const MSR_HOOK_A = [
    // Bar 0 (DMaj9): sparkling Dreamcast Rhodes pickup + airy bell hook
    { b: 0, s: 0, m: 78, d: 0.24 }, { b: 0, s: 2, m: 76, d: 0.16 }, { b: 0, s: 4, m: 73, d: 0.28 },
    { b: 0, s: 8, m: 74, d: 0.18 }, { b: 0, s: 10, m: 76, d: 0.22 }, { b: 0, s: 13, m: 81, d: 0.26 },
    // Bar 1 (Bm9): silky response glide
    { b: 1, s: 0, m: 78, d: 0.28 }, { b: 1, s: 3, m: 74, d: 0.18 }, { b: 1, s: 6, m: 73, d: 0.24 },
    { b: 1, s: 10, m: 71, d: 0.24 }, { b: 1, s: 14, m: 73, d: 0.18 },
    // Bar 2 (GMaj9): soaring Tokyo expressway lift
    { b: 2, s: 0, m: 74, d: 0.24 }, { b: 2, s: 3, m: 78, d: 0.20 }, { b: 2, s: 6, m: 81, d: 0.30 },
    { b: 2, s: 10, m: 83, d: 0.22 }, { b: 2, s: 14, m: 81, d: 0.18 },
    // Bar 3 (A13): jazzy Dreamcast turnaround
    { b: 3, s: 0, m: 79, d: 0.24 }, { b: 3, s: 3, m: 76, d: 0.20 }, { b: 3, s: 6, m: 73, d: 0.22 },
    { b: 3, s: 10, m: 74, d: 0.18 }, { b: 3, s: 12, m: 76, d: 0.18 }, { b: 3, s: 14, m: 78, d: 0.18 }
  ];
  const MSR_HOOK_B = [
    // Bar 0: floating upper flute/bell chorus
    { b: 0, s: 0, m: 85, d: 0.28 }, { b: 0, s: 3, m: 81, d: 0.20 }, { b: 0, s: 6, m: 78, d: 0.26 },
    { b: 0, s: 10, m: 76, d: 0.22 }, { b: 0, s: 14, m: 78, d: 0.18 },
    // Bar 1
    { b: 1, s: 0, m: 81, d: 0.30 }, { b: 1, s: 4, m: 78, d: 0.22 }, { b: 1, s: 7, m: 74, d: 0.26 },
    { b: 1, s: 11, m: 73, d: 0.22 }, { b: 1, s: 14, m: 74, d: 0.18 },
    // Bar 2
    { b: 2, s: 0, m: 83, d: 0.26 }, { b: 2, s: 2, m: 85, d: 0.18 }, { b: 2, s: 6, m: 86, d: 0.34 },
    { b: 2, s: 11, m: 83, d: 0.20 }, { b: 2, s: 14, m: 81, d: 0.18 },
    // Bar 3
    { b: 3, s: 0, m: 81, d: 0.24 }, { b: 3, s: 4, m: 79, d: 0.22 }, { b: 3, s: 8, m: 76, d: 0.24 },
    { b: 3, s: 12, m: 78, d: 0.18 }, { b: 3, s: 14, m: 81, d: 0.22 }
  ];

  // THEME E: "SHIBUYA BOUNCE FUNK" (Bouncy Y2K Arcade House-Funk — 144 BPM)
  // Progression: Cm9 -> Fm9 -> AbMaj7 -> G7alt
  const FUNK_CHORDS = [
    [48, 51, 55, 58, 62], // Cm9
    [53, 56, 60, 63, 67], // Fm9
    [56, 60, 63, 67, 70], // AbMaj9
    [55, 59, 62, 65, 68]  // G7b9
  ];
  const FUNK_BASS = [36, 41, 44, 43]; // C2, F2, Ab2, G2
  const FUNK_HOOK_A = [
    { b: 0, s: 0, m: 72, d: 0.16, v: 'brass' }, { b: 0, s: 3, m: 75, d: 0.18, v: 'main' },
    { b: 0, s: 6, m: 79, d: 0.20, v: 'main' },  { b: 0, s: 10, m: 77, d: 0.16, v: 'brass' },
    { b: 0, s: 12, m: 75, d: 0.18, v: 'main' }, { b: 0, s: 14, m: 74, d: 0.14, v: 'main' },
    { b: 1, s: 0, m: 77, d: 0.20, v: 'main' },  { b: 1, s: 3, m: 80, d: 0.18, v: 'brass' },
    { b: 1, s: 6, m: 79, d: 0.20, v: 'main' },  { b: 1, s: 10, m: 75, d: 0.16, v: 'main' },
    { b: 1, s: 14, m: 72, d: 0.16, v: 'brass' },
    { b: 2, s: 0, m: 80, d: 0.22, v: 'main' },  { b: 2, s: 4, m: 79, d: 0.18, v: 'brass' },
    { b: 2, s: 7, m: 75, d: 0.20, v: 'main' },  { b: 2, s: 11, m: 74, d: 0.18, v: 'main' },
    { b: 2, s: 14, m: 75, d: 0.16, v: 'brass' },
    { b: 3, s: 0, m: 74, d: 0.20, v: 'brass' }, { b: 3, s: 3, m: 77, d: 0.16, v: 'main' },
    { b: 3, s: 6, m: 80, d: 0.22, v: 'main' },  { b: 3, s: 10, m: 79, d: 0.16, v: 'brass' },
    { b: 3, s: 14, m: 74, d: 0.18, v: 'brass' }
  ];
  const FUNK_HOOK_B = [
    { b: 0, s: 0, m: 84, d: 0.22, v: 'main' },  { b: 0, s: 3, m: 82, d: 0.18, v: 'brass' },
    { b: 0, s: 6, m: 79, d: 0.22, v: 'main' },  { b: 0, s: 10, m: 75, d: 0.18, v: 'main' },
    { b: 0, s: 14, m: 79, d: 0.16, v: 'brass' },
    { b: 1, s: 0, m: 80, d: 0.24, v: 'main' },  { b: 1, s: 4, m: 77, d: 0.18, v: 'brass' },
    { b: 1, s: 8, m: 75, d: 0.20, v: 'main' },  { b: 1, s: 12, m: 77, d: 0.18, v: 'main' },
    { b: 2, s: 0, m: 82, d: 0.22, v: 'main' },  { b: 2, s: 3, m: 84, d: 0.18, v: 'brass' },
    { b: 2, s: 6, m: 87, d: 0.28, v: 'main' },  { b: 2, s: 12, m: 84, d: 0.20, v: 'brass' },
    { b: 3, s: 0, m: 83, d: 0.22, v: 'brass' }, { b: 3, s: 4, m: 79, d: 0.20, v: 'main' },
    { b: 3, s: 8, m: 77, d: 0.18, v: 'brass' }, { b: 3, s: 12, m: 74, d: 0.22, v: 'main' }
  ];

  // 5 Distinct Y2K Dreamcast × Wii Frutiger Aero Sub-Styles (1 per Chapter!)
  const ARCHETYPES = [
    {
      name: 'TOKYO BREEZE // AERO × MSR',
      bpmRange: [124, 128],
      id: 'msr_tokyo',
      chords: MSR_CHORDS,
      bass: MSR_BASS,
      hookA: MSR_HOOK_A,
      hookB: MSR_HOOK_B,
      swing: 0.14,
      groove: 'msr_tokyo'
    },
    {
      name: 'AQUA PLAZA // GLASS DNB',
      bpmRange: [154, 160],
      id: 'noir',
      chords: NOIR_CHORDS,
      bass: NOIR_BASS,
      hookA: NOIR_HOOK_A,
      hookB: NOIR_HOOK_B,
      swing: 0.05,
      groove: 'noir'
    },
    {
      name: 'SHIBUYA BOSSA // SC5 × JSR',
      bpmRange: [130, 136],
      id: 'shibuya_funk',
      chords: FUNK_CHORDS,
      bass: FUNK_BASS,
      hookA: FUNK_HOOK_A,
      hookB: FUNK_HOOK_B,
      swing: 0.12,
      groove: 'shibuya_funk'
    },
    {
      name: 'SKYWAY AERO // SONIC × WII',
      bpmRange: [144, 150],
      id: 'dreamcast',
      chords: DREAMCAST_CHORDS,
      bass: DREAMCAST_BASS,
      hookA: DREAMCAST_HOOK_A,
      hookB: DREAMCAST_HOOK_B,
      swing: 0.03,
      groove: 'dreamcast'
    },
    {
      name: 'CRIMSON TURNTABLE // HYPER',
      bpmRange: [170, 174],
      id: 'hyperfunk',
      chords: BOSS_CHORDS,
      bass: BOSS_BASS,
      hookA: BOSS_HOOK_A,
      hookB: BOSS_HOOK_A,
      swing: 0.025,
      groove: 'hyperfunk'
    }
  ];

  // =========================================================================
  // 2. AUDIO CORE & BUS ROUTING (ALL INTO `master` FOR [REC] CAPTURE)
  // =========================================================================

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function buildPulseWave(ac, duty) {
    const N = 32;
    const real = new Float32Array(N);
    const imag = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    }
    return ac.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  function bumpEq(idx, amount) {
    if (idx < 0 || idx >= eqLevels.length) return;
    eqLevels[idx] = Math.min(1.0, Math.max(eqLevels[idx], amount));
  }

  function createStemBus(panVal, dest) {
    const gain = ctx.createGain();
    gain.gain.value = 1.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 18000;
    filter.Q.value = 0.7;
    gain.connect(filter);
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = panVal;
      filter.connect(pan);
      pan.connect(dest);
    } else {
      filter.connect(dest);
    }
    return { gain, filter };
  }

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended' && !paused) ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0.0 : 0.74;

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 14;
    compressor.ratio.value = 4.5;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.14;

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.90;
    musicBus.connect(master);

    stemBuses = {
      lead:  createStemBus(-0.06, musicBus),
      bass:  createStemBus(0.0,   musicBus),
      brass: createStemBus(0.14,  musicBus),
      drum:  createStemBus(0.0,   master)
    };

    const nLen = Math.floor(ctx.sampleRate * 1.0);
    noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nData = noiseBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) nData[i] = Math.random() * 2 - 1;

    // Glossy Y2K stereo ping-pong / tape echo (dotted 8th)
    echoDelay = ctx.createDelay(1.0);
    echoDelay.delayTime.value = (60 / bpm) * 0.75;
    echoFb = ctx.createGain();
    echoFb.gain.value = 0.36;
    echoSend = ctx.createGain();
    echoSend.gain.value = 0.30;
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 2600;
    echoSend.connect(echoDelay);
    echoDelay.connect(echoLp);
    echoLp.connect(echoFb);
    echoFb.connect(echoDelay);
    if (ctx.createStereoPanner) {
      const ep = ctx.createStereoPanner();
      ep.pan.value = 0.28;
      echoLp.connect(ep);
      ep.connect(musicBus);
    } else {
      echoLp.connect(musicBus);
    }

    master.connect(compressor);
    compressor.connect(ctx.destination);

    try {
      mediaDest = ctx.createMediaStreamDestination();
      compressor.connect(mediaDest);
    } catch (e) {}

    pulse25Wave = buildPulseWave(ctx, 0.25);
    pulse12Wave = buildPulseWave(ctx, 0.125);
  }

  function setDrumCutoff(freq, t, glide = 0.08) {
    if (!ctx || !stemBuses.drum) return;
    const f = stemBuses.drum.filter.frequency;
    f.cancelScheduledValues(t);
    f.setTargetAtTime(Math.max(260, Math.min(18000, freq)), t, glide);
  }

  function resetStems() {
    if (!ctx) return;
    const t = ctx.currentTime;
    Object.values(stemBuses).forEach(b => {
      b.gain.gain.cancelScheduledValues(t);
      b.gain.gain.setValueAtTime(1.0, t);
      b.filter.frequency.cancelScheduledValues(t);
      b.filter.frequency.setValueAtTime(18000, t);
    });
  }

  function boostStem(stem) {
    if (!ctx || !stemBuses[stem]) return;
    const t = ctx.currentTime;
    const b = stemBuses[stem];
    b.gain.gain.cancelScheduledValues(t);
    b.gain.gain.setValueAtTime(Math.max(b.gain.gain.value, 0.72), t);
    b.gain.gain.linearRampToValueAtTime(1.14, t + 0.02);
    b.gain.gain.setTargetAtTime(1.0, t + 0.08, 0.12);
    b.filter.frequency.cancelScheduledValues(t);
    b.filter.frequency.setTargetAtTime(18000, t, 0.03);
  }

  function muffleStem(stem) {
    if (!ctx || !stemBuses[stem]) return;
    const t = ctx.currentTime;
    const b = stemBuses[stem];
    const recDur = (60.0 / bpm) * 1.8;
    b.gain.gain.cancelScheduledValues(t);
    b.gain.gain.setTargetAtTime(0.42, t, 0.03);
    b.gain.gain.setTargetAtTime(1.0, t + recDur, 0.22);
    b.filter.frequency.cancelScheduledValues(t);
    b.filter.frequency.setTargetAtTime(760, t, 0.03);
    b.filter.frequency.setTargetAtTime(18000, t + recDur, 0.22);
  }

  function duckMusic(t, depth = 0.66) {
    if (!musicBus) return;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(0.90, t);
    musicBus.gain.linearRampToValueAtTime(depth, t + 0.010);
    musicBus.gain.exponentialRampToValueAtTime(0.90, t + 0.12);
  }

  function playTone(type, freq, t, dur, vol, endFreq, destNode) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(destNode || master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playNoise(t, dur, vol, filterFreq, q, filterType, destNode) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.value = filterFreq || 1800;
    flt.Q.value = q || 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(destNode || master);
    src.start(t, Math.random() * 0.5, dur + 0.02);
  }

  // =========================================================================
  // 3. Y2K HARDWARE SYNTH INSTRUMENTS
  // =========================================================================

  // DX7 / Rhodes Electric Piano (maj7 / min9 chords with glossy bell tine)
  function playDx7Rhodes(freqs, t, dur, vol = 0.068, destNode) {
    const out = destNode || stemBuses.brass.gain;
    bumpEq(3, 0.62);
    bumpEq(4, 0.58);
    freqs.slice(0, 5).forEach((f, idx) => {
      // Warm body sine
      const body = ctx.createOscillator(), bg = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(f, t);
      body.detune.value = (idx % 2 === 0 ? -3 : 3);
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(vol, t + 0.012);
      bg.gain.setTargetAtTime(vol * 0.48, t + 0.08, 0.24);
      bg.gain.exponentialRampToValueAtTime(0.001, t + dur);
      body.connect(bg);
      bg.connect(out);
      if (echoSend && !destNode && idx >= 2) bg.connect(echoSend);
      body.start(t);
      body.stop(t + dur + 0.03);

      // Glossy DX7 bell tine transient (harmonic ratio 4x on upper voices)
      if (idx >= 1) {
        const tine = ctx.createOscillator(), tg = ctx.createGain();
        tine.type = 'triangle';
        tine.frequency.setValueAtTime(f * (idx % 2 === 0 ? 2.0 : 4.0), t);
        tg.gain.setValueAtTime(0.001, t);
        tg.gain.linearRampToValueAtTime(vol * 0.34, t + 0.004);
        tg.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.18, dur * 0.35));
        tine.connect(tg);
        tg.connect(out);
        tine.start(t);
        tine.stop(t + 0.20);
      }
    });
  }

  // Glassy Korg M1-style Digital Pad
  function playM1Pad(freqs, t, dur, vol = 0.042, cutoff = 1650) {
    const out = stemBuses.brass.gain;
    bumpEq(3, 0.48);
    bumpEq(4, 0.42);
    freqs.slice(0, 4).forEach((f, idx) => {
      const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.value = (idx % 2 === 0 ? -6 : 6);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(cutoff * 0.65, t);
      flt.frequency.linearRampToValueAtTime(cutoff, t + Math.min(0.35, dur * 0.4));
      flt.Q.value = 0.9;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.22, dur * 0.28));
      g.gain.setValueAtTime(vol * 0.78, t + Math.max(0.25, dur * 0.72));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(flt);
      flt.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }

  // Glossy Dreamcast FM Synth Bell Lead (2-op FM)
  function playFmBellLead(freq, t, dur, vol = 0.11, destNode) {
    const out = destNode || stemBuses.lead.gain;
    bumpEq(5, 0.85);
    bumpEq(6, 0.95);
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modG = ctx.createGain();
    const g = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, t);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2.0, t);

    // Classic glossy FM brightness envelope
    modG.gain.setValueAtTime(freq * 2.6, t);
    modG.gain.exponentialRampToValueAtTime(freq * 0.18, t + Math.min(0.22, dur * 0.8));

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setTargetAtTime(vol * 0.55, t + 0.05, 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.06);

    mod.connect(modG);
    modG.connect(carrier.frequency);
    carrier.connect(g);
    g.connect(out);
    if (echoSend && !destNode) g.connect(echoSend);

    carrier.start(t);
    mod.start(t);
    carrier.stop(t + dur + 0.09);
    mod.stop(t + dur + 0.09);
  }

  // Detuned Square-Wave Arcade Lead with Pitch-Bend Vibrato
  function playDetunedSquareLead(freq, t, dur, vol = 0.075, destNode) {
    const out = destNode || stemBuses.lead.gain;
    bumpEq(5, 0.72);
    bumpEq(6, 0.86);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(3800, t);
    flt.connect(out);
    if (echoSend && !destNode) flt.connect(echoSend);

    [-5, 5].forEach(cents => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      if (pulse25Wave) osc.setPeriodicWave(pulse25Wave);
      else osc.type = 'square';
      osc.detune.value = cents;
      // Expressive Y2K pitch-bend scoop-in
      osc.frequency.setValueAtTime(freq * 0.96, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.022);

      if (dur > 0.18) {
        const lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 5.8;
        lg.gain.setValueAtTime(0.0, t);
        lg.gain.linearRampToValueAtTime(freq * 0.015, t + 0.10);
        lfo.connect(lg);
        lg.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + dur + 0.03);
      }

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * 0.55, t + 0.008);
      g.gain.setValueAtTime(vol * 0.44, t + Math.max(0.02, dur * 0.7));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(g);
      g.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  // Breathy PS1 Intelligent DnB Synth Flute
  function playSynthFlute(freq, t, dur, vol = 0.11, destNode) {
    const out = destNode || stemBuses.lead.gain;
    bumpEq(5, 0.68);
    bumpEq(6, 0.80);
    const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    osc.type = 'triangle';
    const glide = lastLeadFreq > 0 ? Math.max(freq * 0.75, Math.min(freq * 1.33, lastLeadFreq)) : freq * 0.98;
    osc.frequency.setValueAtTime(glide, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.032);
    lastLeadFreq = freq;

    if (dur > 0.18) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.2;
      lg.gain.setValueAtTime(0.0, t);
      lg.gain.linearRampToValueAtTime(freq * 0.013, t + 0.12);
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.04);
    }

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2400, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.028);
    g.gain.setValueAtTime(vol * 0.82, t + Math.max(0.04, dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.04);
    osc.connect(flt);
    flt.connect(g);
    g.connect(out);
    if (echoSend && !destNode) g.connect(echoSend);
    osc.start(t);
    osc.stop(t + dur + 0.06);

    // Subtle breath chiff on note attack
    playNoise(t, 0.055, vol * 0.28, Math.min(4800, freq * 2.2), 2.8, 'bandpass', out);
  }

  // Soaring Portamento Saw Lead (Boss / Hyper-Funk)
  function playPortamentoSawLead(freq, t, dur, vol = 0.09, destNode) {
    const out = destNode || stemBuses.lead.gain;
    bumpEq(5, 0.86);
    bumpEq(6, 0.96);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 2.2;
    flt.frequency.setValueAtTime(3400, t);
    flt.frequency.exponentialRampToValueAtTime(1400, t + dur);
    flt.connect(out);
    if (echoSend && !destNode) flt.connect(echoSend);

    const startF = lastLeadFreq > 0 ? Math.max(freq * 0.6, Math.min(freq * 1.6, lastLeadFreq)) : freq * 0.95;
    lastLeadFreq = freq;
    [-6, 6].forEach(cents => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.detune.value = cents;
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.040);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * 0.55, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  // Brassy FM Synth Stab (Shibuya-Kei / Boss Call-and-Response)
  function playFmBrassStab(freqs, t, dur, vol = 0.088, destNode) {
    const out = destNode || stemBuses.brass.gain;
    bumpEq(4, 0.90);
    bumpEq(5, 0.78);
    freqs.slice(0, 4).forEach(f => {
      const osc = ctx.createOscillator(), mod = ctx.createOscillator(), modG = ctx.createGain();
      const flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      mod.type = 'square';
      mod.frequency.setValueAtTime(f * 1.0, t);
      modG.gain.setValueAtTime(f * 1.3, t);
      modG.gain.exponentialRampToValueAtTime(f * 0.12, t + 0.08);
      flt.type = 'lowpass';
      flt.Q.value = 1.8;
      flt.frequency.setValueAtTime(2800, t);
      flt.frequency.exponentialRampToValueAtTime(640, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      mod.connect(modG); modG.connect(osc.frequency);
      osc.connect(flt); flt.connect(g); g.connect(out);
      if (echoSend && !destNode) g.connect(echoSend);
      osc.start(t); mod.start(t);
      osc.stop(t + dur + 0.03); mod.stop(t + dur + 0.03);
    });
  }

  // Deep Rolling 808 + Warm Reese Sub-Bass
  function playJungleSub(freq, t, dur, vol = 0.34, warmReese = true, destNode) {
    const out = destNode || stemBuses.bass.gain;
    bumpEq(0, 0.95);
    bumpEq(1, 0.76);
    playTone('sine', freq * 1.02, t, dur, vol, freq, out);
    if (warmReese) {
      [-7, 7].forEach(cents => {
        const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.detune.value = cents;
        flt.type = 'lowpass';
        flt.Q.value = 1.5;
        flt.frequency.setValueAtTime(420, t);
        flt.frequency.exponentialRampToValueAtTime(160, t + dur);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol * 0.22, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(flt); flt.connect(g); g.connect(out);
        osc.start(t); osc.stop(t + dur + 0.02);
      });
    }
  }

  // Punchy Slapped Synth-Bass (Hyper-Funk / Boss)
  function playSlapBass(freq, t, dur, vol = 0.28, isPop = false, destNode) {
    const out = destNode || stemBuses.bass.gain;
    bumpEq(0, 0.88);
    bumpEq(2, 0.82);
    const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    osc.type = isPop ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(freq * (isPop ? 2.0 : 1.0), t);
    flt.type = 'lowpass';
    flt.Q.value = 3.2;
    flt.frequency.setValueAtTime(isPop ? 2600 : 1900, t);
    flt.frequency.exponentialRampToValueAtTime(220, t + Math.min(0.14, dur));
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol * 0.65, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(flt); flt.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + dur + 0.02);
    // Tight sub anchor
    playTone('sine', freq, t, dur * 0.9, vol * 0.78, freq * 0.98, out);
    // String snap transient
    playNoise(t, 0.018, isPop ? 0.16 : 0.10, isPop ? 3200 : 1900, 2.0, 'bandpass', out);
  }

  // Turntable Vinyl Scratch Accent (Boss / Hyper-Funk)
  function playVinylScratch(t, up = true, vol = 0.16, destNode) {
    if (!noiseBuf) return;
    bumpEq(6, 0.92);
    bumpEq(7, 0.84);
    const out = destNode || stemBuses.drum.gain;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 5.5;
    if (up) {
      flt.frequency.setValueAtTime(620, t);
      flt.frequency.exponentialRampToValueAtTime(3400, t + 0.055);
      flt.frequency.exponentialRampToValueAtTime(900, t + 0.11);
    } else {
      flt.frequency.setValueAtTime(2800, t);
      flt.frequency.exponentialRampToValueAtTime(520, t + 0.065);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + (up ? 0.12 : 0.075));
    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t); src.stop(t + 0.14);
  }

  // Crisp Chopped Amen Breakbeat Drums
  function playAmenKick(t, vol = 0.48) {
    duckMusic(t, 0.66);
    bumpEq(0, 1.0);
    const out = stemBuses.drum.gain;
    playTone('sine', 170, t, 0.13, vol, 40, out);
    playTone('triangle', 102, t, 0.055, vol * 0.52, 44, out);
    playNoise(t, 0.015, 0.14, 2400, 1.0, 'bandpass', out);
  }

  function playAmenSnare(t, accent, ghost, destNode) {
    const out = destNode || stemBuses.drum.gain;
    const v = ghost ? 0.095 : (accent ? 0.30 : 0.22);
    if (!ghost) { bumpEq(2, 0.90); bumpEq(5, 0.85); }
    else bumpEq(6, 0.42);
    playNoise(t, ghost ? 0.042 : 0.11, v, ghost ? 2800 : 2150, 1.2, 'bandpass', out);
    playNoise(t, ghost ? 0.032 : 0.075, v * 0.56, 4800, 0.8, 'highpass', out);
    playTone('triangle', ghost ? 245 : 215, t, ghost ? 0.038 : 0.072, ghost ? 0.075 : 0.21, 128, out);
  }

  function playRideTick(t, accent) {
    bumpEq(7, accent ? 0.78 : 0.38);
    playNoise(t, accent ? 0.075 : 0.030, accent ? 0.078 : 0.040, accent ? 9200 : 7800, 1.1, 'highpass', stemBuses.drum.gain);
  }

  function playRiserSweep(t, dur) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.0;
    filter.frequency.setValueAtTime(340, t);
    filter.frequency.exponentialRampToValueAtTime(4800, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + dur - 0.005);
    gain.gain.setValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(gain); gain.connect(stemBuses.drum.gain);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function playCrashImpact(t) {
    const out = stemBuses.drum.gain;
    playNoise(t, 0.55, 0.24, 4200, 0.9, 'highpass', out);
    playTone('sine', 120, t, 0.36, 0.38, 34, out);
  }

  // Wii / Frutiger Aero Woody Marimba / Kalimba Pluck
  function playAeroMarimba(freq, t, dur = 0.22, vol = 0.11, destNode) {
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || !Number.isFinite(dur) || dur <= 0) return;
    const out = destNode || stemBuses.lead.gain;
    bumpEq(4, 0.72);
    bumpEq(6, 0.68);
    // Warm woody fundamental
    const body = ctx.createOscillator(), bg = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(freq, t);
    bg.gain.setValueAtTime(0.001, t);
    bg.gain.linearRampToValueAtTime(vol, t + 0.003);
    bg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    body.connect(bg); bg.connect(out);
    if (echoSend && !destNode) bg.connect(echoSend);
    body.start(t); body.stop(t + dur + 0.03);
    // Sparkling 4x overtone wood knock (classic Wii Shop timbre!)
    const over = ctx.createOscillator(), og = ctx.createGain();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 4.0, t);
    og.gain.setValueAtTime(0.001, t);
    og.gain.linearRampToValueAtTime(vol * 0.28, t + 0.002);
    og.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.048, dur * 0.35));
    over.connect(og); og.connect(out);
    over.start(t); over.stop(t + 0.06);
  }

  // Watery Crystalline Frutiger Aero Glass Droplet / Celesta Ping
  function playAeroGlassDroplet(freq, t, dur = 0.38, vol = 0.065, destNode) {
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t) || !Number.isFinite(dur) || dur <= 0) return;
    const out = destNode || stemBuses.lead.gain;
    bumpEq(6, 0.80);
    bumpEq(7, 0.75);
    const car = ctx.createOscillator(), mod = ctx.createOscillator();
    const mg = ctx.createGain(), g = ctx.createGain();
    car.type = 'sine';
    car.frequency.setValueAtTime(freq, t);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 3.0, t);
    mg.gain.setValueAtTime(freq * 1.4, t);
    mg.gain.exponentialRampToValueAtTime(freq * 0.08, t + 0.14);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    mod.connect(mg); mg.connect(car.frequency);
    car.connect(g); g.connect(out);
    if (echoSend && !destNode) g.connect(echoSend);
    car.start(t); mod.start(t);
    car.stop(t + dur + 0.04); mod.stop(t + dur + 0.04);
  }

  // Sunny Bossa-Nova Sidestick / Rim Click (Wii Sports / Space Channel 5)
  function playBossaRim(t, accent = false) {
    bumpEq(5, accent ? 0.76 : 0.44);
    const out = stemBuses.drum.gain;
    playTone('triangle', accent ? 1680 : 1320, t, 0.022, accent ? 0.15 : 0.095, 580, out);
    playNoise(t, 0.016, accent ? 0.11 : 0.065, 2900, 3.2, 'bandpass', out);
  }

  // Bright 90s Dreamcast House Clap
  function playHouseClap(t, vol = 0.18) {
    bumpEq(3, 0.72);
    bumpEq(6, 0.76);
    const out = stemBuses.drum.gain;
    playNoise(t, 0.018, vol * 0.7, 1700, 2.0, 'bandpass', out);
    playNoise(t + 0.012, 0.085, vol, 1950, 1.3, 'bandpass', out);
  }

  // Funky Shibuya / Arcade Cowbell Accent
  function playCowbell(t, vol = 0.11) {
    bumpEq(4, 0.68);
    const out = stemBuses.drum.gain;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 720;
    flt.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    flt.connect(g); g.connect(out);
    [540, 800].forEach(f => {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(f, t);
      o.connect(flt);
      o.start(t); o.stop(t + 0.11);
    });
  }

  // Helper: trigger the right Y2K voice pair for a style's lead note
  function playStyleLead(styleId, freq, t, dur, vol, voiceHint, octaveLift = 0) {
    const f = freq * Math.pow(2, octaveLift);
    if (styleId === 'msr_tokyo') {
      // Silky Sega Dreamcast Tokyo Bonus: glossy FM bell + warm breathy flute
      playFmBellLead(f, t, dur * 1.05, vol * 0.88);
      playSynthFlute(f, t, dur, vol * 0.56);
    } else if (styleId === 'shibuya_funk') {
      if (voiceHint === 'brass') {
        playFmBrassStab([f * 0.5, f * 0.75, f], t, Math.min(dur, 0.16), vol * 0.85);
      } else {
        playDetunedSquareLead(f, t, dur, vol * 0.85);
      }
    } else if (styleId === 'dreamcast') {
      playFmBellLead(f, t, dur, vol * 0.95);
      playDetunedSquareLead(f, t, dur, vol * 0.56);
    } else if (styleId === 'noir') {
      playSynthFlute(f, t, dur, vol * 1.15);
    } else {
      // Hyper-Funk call-and-response!
      if (voiceHint === 'brass') {
        playFmBrassStab([f * 0.5, f * 0.75, f], t, Math.min(dur, 0.16), vol * 0.80);
      } else {
        playPortamentoSawLead(f, t, dur, vol * 0.95);
      }
    }
  }

  // =========================================================================
  // 4. DETERMINISTIC 16-BAR TRACK COMPILER (A / B / BREAKDOWN / CLIMAX)
  // =========================================================================

  function generateFromSeed(rng, seedStr, preferredArchId = null) {
    currentSeedStr = seedStr;
    lastLeadFreq = 0;
    const matched = preferredArchId ? ARCHETYPES.find(a => a.id === preferredArchId) : null;
    currentGenre = matched || ARCHETYPES[Math.floor(rng() * ARCHETYPES.length)];
    const [bMin, bMax] = currentGenre.bpmRange;
    baseBpm = Math.floor(bMin + rng() * (bMax - bMin + 1));
    bpm = baseBpm;
    if (echoDelay) echoDelay.delayTime.value = (60 / bpm) * 0.75;

    // Small tasteful transposition (-2..+2 semitones) so each seed feels fresh yet stays lush
    const transpose = matched && preferredArchId === 'msr_tokyo' ? 0 : (Math.floor(rng() * 5) - 2);
    const g = currentGenre;

    songBars = [];
    beatChart = [];

    for (let bar = 0; bar < 16; bar++) {
      let sec = 'INTRO';
      if (bar >= 2 && bar < 6) sec = 'VERSE';       // Main Theme A
      else if (bar >= 6 && bar < 8) sec = 'BUILD';  // Breakdown + rising filter sweep
      else if (bar >= 8 && bar < 14) sec = 'CHORUS'; // Theme B -> Octave-up Climax A!
      else if (bar >= 14) sec = 'FINALE';           // Arcade Loop Turnaround

      const chordIdx = bar % 4;
      const rawChord = g.chords[chordIdx].map(m => m + transpose);
      const chordFreqs = rawChord.map(midiToFreq);
      const bassRootMidi = g.bass[chordIdx] + transpose;

      // Pick handcrafted A-section or B-section melodic phrase
      const useHookB = (bar >= 8 && bar < 12);
      const sourceHook = useHookB ? g.hookB : g.hookA;
      const octaveLift = (bar >= 12 && bar < 14) ? 1 : 0; // Triumphant octave-up climax!

      const leadSteps = new Array(16).fill(null);
      for (const n of sourceHook) {
        if (n.b !== chordIdx) continue;
        // Intro plays sparse teaser notes only
        if (sec === 'INTRO' && n.s !== 0 && n.s !== 6) continue;
        leadSteps[n.s] = {
          freq: midiToFreq(n.m + transpose),
          dur: n.d,
          voice: n.v || 'main',
          deg: (n.m + transpose) % 7,
          octLift: octaveLift
        };
      }

      for (let b = 0; b < 4; b++) {
        const stepPos = b * 4;
        const ln = leadSteps[stepPos] || leadSteps[stepPos + 2] || leadSteps[stepPos + 3];
        const isHold = (sec !== 'INTRO' && b === 2 && bar % 2 === 1) || (sec === 'FINALE' && bar === 15 && b === 0);

        let stem = 'lead';
        if (sec === 'INTRO') stem = (b % 2 === 0) ? 'bass' : 'drum';
        else if (sec === 'BUILD') stem = (b === 3) ? 'brass' : (b % 2 === 1 ? 'drum' : 'bass');
        else if (sec === 'CHORUS' && b === 0) stem = 'brass';
        else if (bar % 4 === 3 && b === 3) stem = 'drum';
        else if (b === 1 && rng() < 0.44) stem = 'bass';

        beatChart.push({
          section: sec,
          deg: ln ? ln.deg : ((rawChord[0] + b) % 7),
          hasNote: !!ln,
          isDownbeat: b === 0,
          isCadenceHold: isHold,
          isFinaleHit: (bar === 15 && b === 0),
          stem,
          noteFreq: ln ? ln.freq : midiToFreq(rawChord[2] + 12)
        });
      }

      songBars.push({ sec, chordIdx, rawChord, chordFreqs, bassRootMidi, leadSteps, isTurnaround: (bar % 4 === 3) });
    }
    currentSection = 'INTRO';
  }

  // =========================================================================
  // 5. SIGNATURE MENU (MSR TOKYO BONUS 132 BPM) & MAP THEMES
  // =========================================================================

  function scheduleThemeStep(s16, t) {
    const isMap = trackMode === 'theme_map';
    const barIdx = Math.floor(s16 / 16) % 8;
    const localStep = s16 % 16;
    const secPer16 = 60.0 / (bpm * 4.0);
    const chordIdx = barIdx % 4;
    const useB = barIdx >= 4;

    if (!isMap) {
      // Silky 132 BPM UK Garage / Tokyo Night Highway Main Theme (MSR tribute!)
      const swing = (localStep % 2 === 1) ? (secPer16 * 0.16) : 0.0;
      const ts = t + swing;
      const chordFreqs = MSR_CHORDS[chordIdx].map(midiToFreq);
      const bassFreq = midiToFreq(MSR_BASS[chordIdx]);
      const bassFifth = midiToFreq(MSR_BASS[chordIdx] + 7);
      const hook = useB ? MSR_HOOK_B : MSR_HOOK_A;
      currentChordFreqs = chordFreqs;
      currentChordRootFreq = bassFreq * 2.0;

      setDrumCutoff(14500, ts, 0.10);
      // 2-step swung UK Garage kick/snare/skip-hat groove
      const kick = localStep === 0 || localStep === 10 || (barIdx % 2 === 1 && localStep === 7);
      const snare = localStep === 4 || localStep === 12;
      const skip = localStep === 2 || localStep === 6 || localStep === 10 || localStep === 14 || localStep === 15;
      if (kick) playAmenKick(ts, 0.34);
      if (snare) playAmenSnare(ts, barIdx % 2 === 1, false);
      if (skip) playRideTick(ts, localStep === 6 || localStep === 14);
      if (localStep === 13 && barIdx % 2 === 1) playAmenSnare(ts, false, true);

      // Rolling funky Tokyo bassline
      if (localStep === 0) playJungleSub(bassFreq, ts, secPer16 * 5.2, 0.24, true);
      else if (localStep === 6) playJungleSub(bassFifth * 0.5, ts, secPer16 * 2.4, 0.18, false);
      else if (localStep === 10) playJungleSub(bassFreq * 2.0, ts, secPer16 * 2.0, 0.16, false);
      else if (localStep === 14) playJungleSub(bassFreq, ts, secPer16 * 1.8, 0.19, false);

      // Lush Rhodes chord stab comping (2-step jazz feel)
      if (localStep === 0) {
        playDx7Rhodes(chordFreqs, ts, secPer16 * 9.0, 0.056);
        playM1Pad(chordFreqs, ts, secPer16 * 15.0, 0.026, 1750);
      } else if (localStep === 7 || localStep === 14) {
        playDx7Rhodes(chordFreqs.slice(1, 5), ts, secPer16 * 2.6, 0.036);
      }

      // Glossy FM bell + airy flute lead hook
      for (const n of hook) {
        if (n.b === chordIdx && n.s === localStep) {
          playFmBellLead(midiToFreq(n.m), ts, n.d * 1.05, 0.068);
          playSynthFlute(midiToFreq(n.m), ts, n.d, 0.044);
        }
      }
      return;
    }

    // World map theme: atmospheric Cyber-Noir Flute
    const chords = NOIR_CHORDS;
    const bassArr = NOIR_BASS;
    const hook = useB ? NOIR_HOOK_B : NOIR_HOOK_A;
    const chordFreqs = chords[chordIdx].map(midiToFreq);
    const bassFreq = midiToFreq(bassArr[chordIdx]);
    currentChordFreqs = chordFreqs;
    currentChordRootFreq = bassFreq * 2.0;

    setDrumCutoff(1800, t, 0.12);
    const kick = localStep === 0 || localStep === 10;
    const snare = localStep === 4 || localStep === 12;
    if (kick) playAmenKick(t, 0.24);
    if (snare) playAmenSnare(t, false, true);
    if (localStep % 2 === 0) playRideTick(t, localStep % 4 === 2);

    if (localStep === 0 || localStep === 10) {
      playJungleSub(bassFreq, t, secPer16 * (localStep === 0 ? 9.0 : 5.2), 0.17, false);
    }
    if (localStep === 0) {
      playDx7Rhodes(chordFreqs, t, secPer16 * 14.0, 0.044);
      playM1Pad(chordFreqs, t, secPer16 * 15.0, 0.028, 1100);
    }
    for (const n of hook) {
      if (n.b === chordIdx && n.s === localStep) {
        playSynthFlute(midiToFreq(n.m - 12), t, n.d, 0.068);
      }
    }
  }

  // =========================================================================
  // 6. REAL-TIME SEQUENCER STEP DISPATCHER
  // =========================================================================

  function scheduleStep(s16, t) {
    if (trackMode === 'theme_menu' || trackMode === 'theme_map') {
      scheduleThemeStep(s16, t);
      return;
    }

    const barIdx = Math.floor(s16 / 16) % Math.max(1, songBars.length);
    const localStep = s16 % 16;
    const bar = songBars[barIdx];
    if (!bar) return;

    const secPer16 = 60.0 / (bpm * 4.0);
    const swingDelay = (localStep % 2 === 1) ? (secPer16 * currentGenre.swing) : 0.0;
    const ts = t + swingDelay;

    const fireBeatCallback = (section) => {
      if (localStep % 4 !== 0 || !onBeatCb) return;
      const bNum = beatCount++;
      const delayMs = Math.max(0, (t - ctx.currentTime) * 1000);
      setTimeout(() => {
        if (playing && !paused && onBeatCb) onBeatCb(bNum, { section });
      }, delayMs);
    };

    const inDropout = dropoutSteps > 0;
    if (dropoutSteps > 0) dropoutSteps--;

    // -----------------------------------------------------------------------
    // BOSS BATTLE & HIGH-INTENSITY DUEL: 174 BPM HYPER-FUNK SHIBUYA-KEI!
    // -----------------------------------------------------------------------
    if (bossMode) {
      const bBar = Math.floor(s16 / 16) % 4;
      const bossChordFreqs = BOSS_CHORDS[bBar].map(midiToFreq);
      const bossRootFreq = midiToFreq(BOSS_BASS[bBar]);
      currentChordFreqs = bossChordFreqs;
      currentChordRootFreq = bossRootFreq * 2.0;
      currentSection = bossPhase2 ? 'NIGHTMARE' : 'BOSS DUEL';
      setDrumCutoff(18000, ts, 0.04);

      if (inDropout) {
        if (localStep % 4 === 0) playSlapBass(bossRootFreq, ts, secPer16 * 3.0, 0.28, false);
      } else {
        const kick = localStep === 0 || localStep === 10 || (bossPhase2 && localStep === 2);
        const snare = localStep === 4 || localStep === 12 || (bossPhase2 && localStep === 14);
        const ghost = localStep === 7 || localStep === 9 || localStep === 15;
        if (kick) playAmenKick(ts, 0.52);
        if (snare) playAmenSnare(ts, true, false);
        else if (ghost) playAmenSnare(ts, false, true);
        playRideTick(ts, localStep % 2 === 0);

        // Vinyl scratch accent on turnaround & phase 2
        if (localStep === 15 && bBar % 2 === 1) playVinylScratch(ts, true, 0.14);
        if (bossPhase2 && localStep === 6 && bBar === 3) playVinylScratch(ts, false, 0.14);

        // Punchy slapped synth-bass groove
        if (localStep === 0 || localStep === 10) playSlapBass(bossRootFreq, ts, secPer16 * 3.2, 0.30, false);
        else if (localStep === 6 || localStep === 14) playSlapBass(bossRootFreq, ts, secPer16 * 1.4, 0.22, true);

        // Brassy FM chords on downbeat
        if (localStep === 0) playFmBrassStab(bossChordFreqs.map(f => f * 1.0), ts, secPer16 * 2.8, 0.075);

        // Call-and-response soaring portamento saw vs FM brass!
        for (const n of BOSS_HOOK_A) {
          if (n.b === bBar && n.s === localStep) {
            playStyleLead('hyperfunk', midiToFreq(n.m), ts, n.d, 0.10, n.v, bossPhase2 && bBar >= 2 ? 1 : 0);
          }
        }
      }
      fireBeatCallback(currentSection);
      return;
    }

    // -----------------------------------------------------------------------
    // MAIN STAGE SONG: 5 WILDLY DISTINCT INTROS & DREAMCAST / WII GROOVES!
    // -----------------------------------------------------------------------
    const styleId = currentGenre.id;
    currentSection = bar.sec;
    currentChordFreqs = bar.chordFreqs;
    currentChordRootFreq = midiToFreq(bar.bassRootMidi + 12);

    const bRoot = midiToFreq(bar.bassRootMidi);
    const bFifth = midiToFreq(bar.bassRootMidi + 7);
    const bOct = bRoot * 2.0;
    const isIntro = barIdx < 2;
    const isChorus = bar.sec === 'CHORUS';
    const isBuild = bar.sec === 'BUILD';

    // Distinct filter profile per track so intros never sound identical!
    if (isIntro) {
      if (styleId === 'hyperfunk') setDrumCutoff(18000, ts, 0.04);
      else if (styleId === 'dreamcast') setDrumCutoff(4200 + barIdx * 4000, ts, 0.08);
      else if (styleId === 'shibuya_funk') setDrumCutoff(6500, ts, 0.08);
      else setDrumCutoff(2600 + barIdx * 1800, ts, 0.12);
    } else if (isBuild) {
      setDrumCutoff(barIdx === 6 ? 1500 : 1500 + localStep * 1050, ts, 0.08);
    } else {
      setDrumCutoff(18000, ts, 0.05);
    }

    // Dramatic drop breath & riser before Chorus
    if (barIdx === 7 && localStep >= 12) {
      if (styleId === 'hyperfunk' && localStep === 14) playVinylScratch(ts, true, 0.18);
      else if (styleId === 'msr_tokyo' && localStep === 14) playAeroGlassDroplet(bar.chordFreqs[3 % bar.chordFreqs.length] * 2.0, ts, 0.28, 0.09);
      else if (styleId === 'shibuya_funk' && localStep === 12) playCowbell(ts, 0.14);
      fireBeatCallback(bar.sec);
      return;
    }
    if (barIdx === 7 && localStep === 0) playRiserSweep(ts, secPer16 * 12.0);
    if (barIdx === 8 && localStep === 0) playCrashImpact(ts);

    // ==================== UNIQUE BAR 0-1 INTROS ====================
    if (isIntro) {
      if (styleId === 'msr_tokyo') {
        // CH.01 Wii Shop / Mii Channel × MSR: Sparkling marimba arp + warm Rhodes + soft bossa rim (NO kick yet!)
        const arpNote = bar.chordFreqs[localStep % bar.chordFreqs.length] * (localStep >= 8 ? 2.0 : 1.0);
        if (localStep % 2 === 0) playAeroMarimba(arpNote, ts, 0.18, 0.082);
        if (localStep === 0) playDx7Rhodes(bar.chordFreqs, ts, secPer16 * 14.0, 0.052);
        if (localStep === 0 || localStep === 6 || localStep === 12) playBossaRim(ts, localStep === 0);
        if (localStep % 4 === 2) playRideTick(ts, false);
        if (barIdx === 1 && localStep === 12) playAeroGlassDroplet(bar.chordFreqs[4 % bar.chordFreqs.length] * 2.0, ts, 0.45, 0.085);
      } else if (styleId === 'noir') {
        // CH.02 Underwater Frutiger Glass: pure crystalline pad + echoing bubble droplets + soft sub pulse
        if (localStep === 0) {
          playM1Pad(bar.chordFreqs, ts, secPer16 * 16.0, 0.044, 1550);
          playJungleSub(bRoot, ts, secPer16 * 11.0, 0.22, false);
        }
        if (localStep === 3 || localStep === 7 || localStep === 11 || localStep === 14) {
          const dropF = bar.chordFreqs[(localStep + barIdx) % bar.chordFreqs.length] * 2.0;
          playAeroGlassDroplet(dropF, ts, 0.46, 0.072);
        }
        if (barIdx === 1 && localStep >= 8 && localStep % 2 === 0) playRideTick(ts, localStep === 14);
      } else if (styleId === 'shibuya_funk') {
        // CH.03 Space Channel 5 × JSR: playful bossa rim + cowbell + funky slap bass intro riff!
        if (localStep === 0 || localStep === 3 || localStep === 6 || localStep === 10 || localStep === 12) {
          playBossaRim(ts, localStep === 3 || localStep === 10);
        }
        if (localStep === 4 || localStep === 12) playHouseClap(ts, 0.14);
        if (localStep === 8 || localStep === 14) playCowbell(ts, 0.11);
        if (localStep === 0 || localStep === 6 || localStep === 14) playSlapBass(localStep === 6 ? bFifth * 0.5 : bRoot, ts, secPer16 * 1.8, 0.26, localStep === 14);
        if (barIdx === 1 && (localStep === 0 || localStep === 10)) playFmBrassStab(bar.chordFreqs.slice(1, 4), ts, secPer16 * 1.8, 0.072);
      } else if (styleId === 'dreamcast') {
        // CH.04 Sonic Adventure × Wii Resort: Sunny 4-on-the-floor house clap + glistening chord strums!
        if (localStep % 4 === 0) playAmenKick(ts, 0.34);
        if (localStep === 4 || localStep === 12) playHouseClap(ts, 0.17);
        if (localStep % 2 === 1) playRideTick(ts, true);
        if (localStep === 0 || localStep === 6 || localStep === 12) {
          playAeroMarimba(bar.chordFreqs[localStep % bar.chordFreqs.length] * 2.0, ts, 0.20, 0.078);
        }
        if (localStep === 0) playDx7Rhodes(bar.chordFreqs, ts, secPer16 * 10.0, 0.050);
      } else {
        // CH.05 Crazy Taxi × JSR Hyper-Funk: DJ vinyl scratch solo + punk power-bass gallop + horn blasts!
        if (localStep === 0 || localStep === 6 || localStep === 14) playVinylScratch(ts, localStep !== 6, 0.18);
        if (localStep % 2 === 0) playSlapBass(localStep % 4 === 0 ? bRoot : bOct * 0.5, ts, secPer16 * 1.3, 0.24, localStep % 4 === 2);
        if (localStep === 0 || localStep === 10) playFmBrassStab(bar.chordFreqs, ts, secPer16 * 2.2, 0.082);
        if (barIdx === 1 && localStep >= 8) playAmenSnare(ts, localStep >= 12, localStep < 12);
      }
      const lnIntro = bar.leadSteps[localStep];
      if (lnIntro && (styleId === 'msr_tokyo' || styleId === 'dreamcast' || styleId === 'hyperfunk')) {
        playStyleLead(styleId, lnIntro.freq, ts, lnIntro.dur, 0.072, lnIntro.voice, lnIntro.octLift);
      }
      fireBeatCallback(bar.sec);
      return;
    }

    // ==================== DISTINCT MAIN GROOVES PER CHAPTER ====================
    if (barIdx === 6) {
      // Half-time dramatic breakdown (tailored shimmer per style!)
      if (localStep === 0) playAmenKick(ts, 0.42);
      if (localStep === 8) {
        if (styleId === 'dreamcast' || styleId === 'shibuya_funk') playHouseClap(ts, 0.20);
        else playAmenSnare(ts, true, false);
      }
      if ((styleId === 'msr_tokyo' || styleId === 'noir') && localStep % 4 === 2) {
        playAeroGlassDroplet(bar.chordFreqs[Math.floor(localStep / 4) % bar.chordFreqs.length] * 2.0, ts, 0.42, 0.068);
      }
    } else if (barIdx === 7 && localStep < 12) {
      if (styleId === 'dreamcast' || styleId === 'shibuya_funk') {
        if (localStep % 2 === 0) playHouseClap(ts, 0.14 + localStep * 0.008);
        playBossaRim(ts, localStep >= 8);
      } else {
        playAmenSnare(ts, localStep >= 8, localStep < 8 && localStep % 2 === 1);
      }
    } else if (bar.isTurnaround && localStep >= 12) {
      if (styleId === 'shibuya_funk') {
        if (localStep === 12 || localStep === 14) playBossaRim(ts, true);
        if (localStep === 13) playCowbell(ts, 0.13);
        if (localStep === 15) playHouseClap(ts, 0.20);
      } else if (styleId === 'dreamcast') {
        if (localStep % 2 === 0) playAmenKick(ts, 0.40);
        if (localStep === 14) playHouseClap(ts, 0.22);
      } else {
        if (localStep === 12 || localStep === 14) playAmenSnare(ts, true, false);
        else if (localStep === 13) playAmenSnare(ts, false, true);
        else playAmenKick(ts, 0.44);
        if (styleId === 'hyperfunk' && localStep === 15) playVinylScratch(ts, true, 0.15);
      }
    } else if (styleId === 'msr_tokyo') {
      // Silky 2-Step Wii Garage groove
      if (localStep === 0 || localStep === 10 || (barIdx % 2 === 1 && localStep === 7)) playAmenKick(ts, 0.40);
      if (localStep === 4 || localStep === 12) playAmenSnare(ts, isChorus, false);
      if (localStep === 2 || localStep === 6 || localStep === 10 || localStep === 14) playBossaRim(ts, localStep === 6);
      if (localStep === 15 && barIdx % 2 === 1) playAmenSnare(ts, false, true);
      if (isChorus && localStep % 2 === 0) playAeroMarimba(bar.chordFreqs[(localStep / 2) % bar.chordFreqs.length] * 2.0, ts, 0.12, 0.045);
    } else if (styleId === 'shibuya_funk') {
      // Sunny Bossa-House groove with cowbell bounce!
      if (localStep === 0 || localStep === 4 || localStep === 8 || localStep === 12) playAmenKick(ts, 0.42);
      if (localStep === 4 || localStep === 12) playHouseClap(ts, 0.18);
      if (localStep === 0 || localStep === 3 || localStep === 6 || localStep === 10 || localStep === 12) playBossaRim(ts, localStep === 3);
      if (localStep === 14 || (isChorus && localStep === 6)) playCowbell(ts, 0.10);
    } else if (styleId === 'dreamcast') {
      // Four-on-the-floor Sonic × Wii Resort uplifting house-break!
      if (localStep % 4 === 0) playAmenKick(ts, 0.46);
      if (localStep === 4 || localStep === 12) playHouseClap(ts, 0.21);
      if (localStep % 2 === 1) playRideTick(ts, true);
      if (localStep === 10 && barIdx % 2 === 1) playAmenSnare(ts, false, true);
      if (localStep % 4 === 2) playAeroGlassDroplet(bar.chordFreqs[Math.floor(localStep / 4) % bar.chordFreqs.length] * 2.0, ts, 0.24, 0.050);
    } else {
      // CH.02 Glass DnB & CH.05 Hyper-Funk Jungle breaks
      let kick = (localStep === 0 || localStep === 10);
      let snare = (localStep === 4 || localStep === 12);
      let ghost = (localStep === 7 || localStep === 9 || localStep === 15);
      if (styleId === 'hyperfunk') {
        if (localStep === 2 && barIdx % 2 === 1) kick = true;
        if (localStep === 14 && barIdx % 2 === 1) snare = true;
      }
      if (kick) playAmenKick(ts, styleId === 'hyperfunk' ? 0.50 : 0.40);
      if (snare) playAmenSnare(ts, isChorus, false);
      else if (ghost) playAmenSnare(ts, false, true);
      if (styleId === 'noir' && (localStep === 3 || localStep === 11)) {
        playAeroGlassDroplet(bar.chordFreqs[(localStep + barIdx) % bar.chordFreqs.length] * 2.0, ts, 0.36, 0.052);
      }
    }
    if (styleId !== 'dreamcast') playRideTick(ts, localStep % 4 === 2);

    // 2. Style-Specific Bassline
    if (styleId === 'hyperfunk' || styleId === 'shibuya_funk') {
      if (localStep === 0 || localStep === 10) playSlapBass(bRoot, ts, secPer16 * 2.8, 0.28, false);
      else if (localStep === 6 || localStep === 14) playSlapBass(bFifth * 0.5, ts, secPer16 * 1.4, 0.22, true);
      else if (styleId === 'shibuya_funk' && localStep === 3) playSlapBass(bOct * 0.5, ts, secPer16 * 1.2, 0.16, true);
    } else if (styleId === 'msr_tokyo') {
      if (localStep === 0) playJungleSub(bRoot, ts, secPer16 * 5.2, 0.28, true);
      else if (localStep === 6) playJungleSub(bFifth * 0.5, ts, secPer16 * 2.4, 0.20, false);
      else if (localStep === 10) playJungleSub(bOct, ts, secPer16 * 2.2, 0.17, false);
      else if (localStep === 14) playJungleSub(bRoot, ts, secPer16 * 1.8, 0.19, false);
    } else if (styleId === 'dreamcast') {
      if (localStep === 2 || localStep === 6 || localStep === 10 || localStep === 14) {
        playJungleSub(localStep === 6 ? bFifth * 0.5 : bRoot, ts, secPer16 * 2.1, 0.27, false);
      }
    } else {
      if (localStep === 0) playJungleSub(bRoot, ts, secPer16 * 9.0, 0.32, true);
      else if (localStep === 10) playJungleSub(bRoot, ts, secPer16 * 4.8, 0.27, true);
    }

    // 3. Lush Harmony & Chords
    if (localStep === 0) {
      if (styleId === 'hyperfunk') {
        playFmBrassStab(bar.chordFreqs, ts, secPer16 * 3.0, 0.072);
      } else {
        playDx7Rhodes(bar.chordFreqs, ts, secPer16 * (styleId === 'msr_tokyo' ? 9.5 : 14.5), isChorus ? 0.068 : 0.056);
        playM1Pad(bar.chordFreqs, ts, secPer16 * 15.0, styleId === 'noir' ? 0.036 : 0.028, isChorus ? 1950 : 1350);
      }
    }
    if ((localStep === 7 || localStep === 14) && styleId === 'msr_tokyo') {
      playDx7Rhodes(bar.chordFreqs.slice(1, 5), ts, secPer16 * 2.6, 0.042);
    }
    if (localStep === 10 && isChorus) {
      if (styleId === 'hyperfunk' || styleId === 'shibuya_funk') playFmBrassStab(bar.chordFreqs.slice(1, 4).map(f => f * 2.0), ts, secPer16 * 1.6, 0.055);
      else playDx7Rhodes(bar.chordFreqs.slice(1, 5), ts, secPer16 * 4.5, 0.044);
    }

    // 4. Unforgettable Front-and-Center Y2K Lead Melody!
    const ln = bar.leadSteps[localStep];
    if (ln) {
      const vol = isChorus ? 0.115 : 0.095;
      playStyleLead(styleId, ln.freq, ts, ln.dur, vol, ln.voice, ln.octLift);
    }

    // 5. Beat callback for note spawning
    fireBeatCallback(bar.sec);
  }

  // =========================================================================
  // 7. PUBLIC API
  // =========================================================================

  return {
    init,
    generateFromSeed,
    boostStem,
    muffleStem,
    resetStems,
    getEqLevels() {
      for (let i = 0; i < eqLevels.length; i++) eqLevels[i] *= 0.88;
      return eqLevels;
    },
    getMediaStream() { init(); return mediaDest ? mediaDest.stream : null; },
    getArchetypes() {
      return ARCHETYPES.map(a => ({ id: a.id, name: a.name, bpmRange: a.bpmRange }));
    },
    getGenreName() { return currentGenre ? currentGenre.name : 'MSR TOKYO GARAGE'; },
    getBaseBpm() { return baseBpm; },
    getSeedStr() { return currentSeedStr; },
    getSection() { return currentSection; },
    getBeatChart() { return beatChart; },
    getAudioOffsetMs() { return audioOffsetMs; },
    setAudioOffsetMs(ms) { audioOffsetMs = Math.max(-200, Math.min(200, Math.round(Number(ms) || 0))); return audioOffsetMs; },
    setBpm(newBpm) {
      bpm = newBpm;
      if (echoDelay) echoDelay.delayTime.value = (60 / bpm) * 0.75;
    },
    setBossMode(active, isPhase2 = false) {
      bossMode = !!active;
      bossPhase2 = !!isPhase2;
    },
    triggerDrumDropout(beats) {
      dropoutSteps = Math.max(0, Math.round(beats * 4));
    },
    setOnBeat(cb) { onBeatCb = cb; },
    previewTrack(archId, bpmVal = null, seedStr = 'JUKEBOX-PREVIEW') {
      init();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const hash = Array.from(String(seedStr)).reduce((a, c) => ((a * 31) + c.charCodeAt(0)) | 0, 17);
      let s = hash >>> 0;
      const localRng = () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      this.generateFromSeed(localRng, seedStr, archId);
      if (bpmVal) this.setBpm(bpmVal);
      trackMode = 'preview';
      paused = false;
      bossMode = false;
      bossPhase2 = false;
      lastLeadFreq = 0;
      resetStems();
      playing = true;
      step16 = 0; // Start from Bar 0 so each chapter's unique intro shines!
      beatCount = 0;
      nextNoteTime = ctx.currentTime + 0.05;
    },
    stopPreview() {
      if (trackMode === 'preview') this.startTheme('menu');
    },
    startTheme(mode = 'menu') {
      init();
      if (!ctx) return;
      const desired = mode === 'map' ? 'theme_map' : 'theme_menu';
      if (playing && trackMode === desired) {
        if (ctx.state === 'suspended' && !paused) ctx.resume().catch(() => {});
        return;
      }
      trackMode = desired;
      paused = false;
      bossMode = false;
      bossPhase2 = false;
      lastLeadFreq = 0;
      bpm = desired === 'theme_map' ? 156 : 126;
      if (echoDelay) echoDelay.delayTime.value = (60 / bpm) * 0.75;
      resetStems();
      playing = true;
      step16 = 0;
      beatCount = 0;
      nextNoteTime = ctx.currentTime + 0.06;
    },
    start() {
      init();
      if (!ctx) return;
      trackMode = 'song';
      paused = false;
      lastLeadFreq = 0;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      resetStems();
      dropoutSteps = 0;
      playing = true;
      step16 = 0;
      beatCount = 0;
      nextNoteTime = ctx.currentTime + 0.06;
    },
    stop() {
      playing = false;
      paused = false;
      this.stopInhaleTone();
    },
    pause() {
      paused = true;
      if (ctx && ctx.state === 'running') ctx.suspend();
    },
    resume() {
      paused = false;
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    playCountdownTick(isGo) {
      init();
      if (!ctx || muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      playTone('square', isGo ? 880 : 440, ctx.currentTime, isGo ? 0.14 : 0.07, 0.14, null, master);
    },
    // Cute robot-idol countdown voice (pure Web Audio formant synth + optional speechSynthesis)
    playIdolCountdownVoice(step, pitchMult = 1.5) {
      init();
      if (!ctx || muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      const isGo = step <= 0;
      const notes = { 3: 523.25, 2: 587.33, 1: 659.25, 0: 783.99 };
      const baseF = (notes[step] || 523.25) * Math.max(0.9, Math.min(1.35, pitchMult * 0.72));

      // Sparkling Frutiger Aero bell chime
      playAeroGlassDroplet(baseF * 2.0, t, isGo ? 0.42 : 0.22, isGo ? 0.16 : 0.11, master);
      if (isGo) {
        playAeroMarimba(baseF * 2.5, t + 0.05, 0.28, 0.13, master);
        playAeroGlassDroplet(baseF * 3.0, t + 0.10, 0.45, 0.14, master);
      }

      // Cute dual-formant anime-robot vowel chirp ("mee/three", "two", "wan", "GO!")
      const osc = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const dur = isGo ? 0.28 : 0.18;
      osc.frequency.setValueAtTime(baseF * (isGo ? 1.0 : 0.94), t);
      osc.frequency.exponentialRampToValueAtTime(baseF * (isGo ? 1.48 : 1.08), t + dur);
      bp.type = 'bandpass';
      bp.Q.value = 3.6;
      const formantStart = step === 3 ? 1900 : (step === 2 ? 980 : (step === 1 ? 1280 : 1450));
      bp.frequency.setValueAtTime(formantStart, t);
      bp.frequency.exponentialRampToValueAtTime(isGo ? 2200 : formantStart * 1.25, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(bp); bp.connect(g); g.connect(master);
      osc.start(t); osc.stop(t + dur + 0.03);

      // Cute Web Speech voice (browser-native, graceful fallback if unsupported)
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const word = isGo ? 'Go!' : (step === 3 ? 'Three!' : (step === 2 ? 'Two!' : 'One!'));
          const u = new SpeechSynthesisUtterance(word);
          u.lang = 'en-US';
          u.rate = isGo ? 1.22 : 1.12;
          u.pitch = Math.max(1.0, Math.min(2.0, pitchMult));
          u.volume = 0.72;
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    },
    playLoveChime(loveVal = 0) {
      init();
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const lift = 1 + Math.min(0.25, (Number(loveVal) || 0) * 0.002);
      const chord = [659.25, 783.99, 987.77, 1318.51];
      chord.forEach((f, idx) => {
        playAeroGlassDroplet(f * lift, t + idx * 0.045, 0.34, 0.11, master);
      });
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0.0 : 0.74;
      return muted;
    },
    getHitSfxMode() { return hitSfxMode; },
    setHitSfxMode(mode) {
      if (mode === 'tactile' || mode === 'musical' || mode === 'off') hitSfxMode = mode;
      return hitSfxMode;
    },
    cycleHitSfxMode() {
      const order = ['tactile', 'musical', 'off'];
      hitSfxMode = order[(order.indexOf(hitSfxMode) + 1) % order.length];
      return hitSfxMode;
    },
    update() {
      if (!playing || paused || !ctx) return;
      const secPer16 = 60.0 / (bpm * 4.0);
      while (nextNoteTime < ctx.currentTime + 0.11) {
        scheduleStep(step16, nextNoteTime);
        nextNoteTime += secPer16;
        step16++;
      }
    },
    getBeatInfo() {
      if (!ctx || !playing) return { phase: 0, distFromBeat: 0.5, bpm };
      const secPerBeat = 60.0 / bpm;
      const beatPos = (((ctx.currentTime - (audioOffsetMs / 1000)) - nextNoteTime) / secPerBeat + step16 / 4.0) % 1.0;
      const phase = (beatPos + 1.0) % 1.0;
      const distFromBeat = Math.min(phase, 1.0 - phase);
      return { phase, distFromBeat, bpm };
    },
    playVoiceBlip(speaker) {
      init(); if (!ctx || muted || paused) return;
      const t = ctx.currentTime;
      if (speaker === 'klax') {
        playTone('square', currentChordFreqs[0] * 2.2, t, 0.032, 0.07, currentChordFreqs[0] * 1.9, master);
      } else if (speaker === 'patch') {
        playTone('triangle', 360 + Math.random() * 60, t, 0.035, 0.09, null, master);
      } else if (speaker === 'static') {
        playTone('sawtooth', 480 + Math.random() * 140, t, 0.028, 0.055, null, master);
      } else {
        playTone('sawtooth', 145 + Math.random() * 25, t, 0.045, 0.09, 120, master);
      }
    },
    playUiHover() {
      init(); if (!ctx || muted || paused) return;
      const t = ctx.currentTime;
      playTone('triangle', currentChordFreqs[0] * 2.0, t, 0.035, 0.08, currentChordFreqs[0] * 2.4, master);
    },
    playUiClick() {
      init(); if (!ctx || muted || paused) return;
      const t = ctx.currentTime;
      playTone('square', currentChordFreqs[2] * 2.0, t, 0.06, 0.14, currentChordFreqs[0] * 1.5, master);
      playNoise(t, 0.04, 0.14, 2400, 1.6, 'bandpass', master);
    },
    playJawSnap() {
      init(); if (!ctx || muted || hitSfxMode === 'off') return;
      const t = ctx.currentTime;
      // Subtle dry whiff click only (no tonal clash)
      playNoise(t, 0.024, 0.065, 1900, 2.2, 'bandpass', master);
    },
    playParrySlap(isPerfect) {
      init(); if (!ctx || muted) return;
      if (isPerfect) boostStem('drum');
      if (hitSfxMode === 'off') return;
      const t = ctx.currentTime;
      if (hitSfxMode === 'tactile') {
        playNoise(t, isPerfect ? 0.036 : 0.022, isPerfect ? 0.14 : 0.06, isPerfect ? 4600 : 2800, 2.6, 'bandpass', master);
        if (isPerfect) playTone('triangle', 1200, t, 0.024, 0.075, 620, master);
        return;
      }
      // Musical mode: crisp high chord-locked rim ping with gentle echo
      const chordTone = currentChordFreqs[2] * 2.0;
      playNoise(t, 0.032, 0.10, 4200, 2.2, 'highpass', master);
      if (isPerfect) {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.095, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(chordTone, t);
        osc.connect(g); g.connect(master);
        if (echoSend) g.connect(echoSend);
        osc.start(t); osc.stop(t + 0.15);
      }
    },
    playPerfectCrunch(combo) {
      init(); if (!ctx || muted || hitSfxMode === 'off') return;
      const t = ctx.currentTime;
      if (hitSfxMode === 'tactile') {
        // Ultra-crisp wooden/vinyl arcade hit — zero pitch clash!
        playTone('triangle', 980, t, 0.028, 0.11, 340, master);
        playNoise(t, 0.026, 0.12, 4800, 2.8, 'bandpass', master);
        // Subtle sparkle air tick on streak
        if (combo >= 4) playTone('sine', 2400, t + 0.006, 0.035, 0.035, 2100, master);
        return;
      }
      // MUSICAL MODE: Strictly chord-locked to active progression (ZERO +3% creep!)
      const degIdx = (combo % 3 === 0) ? 3 : ((combo % 2 === 0) ? 2 : 0);
      const safeFreq = (currentChordFreqs[degIdx] || currentChordFreqs[0]) * 2.0;
      const styleId = currentGenre ? currentGenre.id : 'dreamcast';
      const bus = echoSend || master;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(styleId === 'noir' ? 1900 : 3200, t);
      const outG = ctx.createGain();
      outG.gain.setValueAtTime(0.001, t);
      outG.gain.linearRampToValueAtTime(0.11, t + 0.005);
      outG.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      lp.connect(outG);
      outG.connect(master);
      if (echoSend && bus === echoSend) outG.connect(echoSend);

      const osc = ctx.createOscillator();
      osc.type = styleId === 'hyperfunk' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(safeFreq, t);
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + 0.17);
      // Soft harmonic overtone tuned a clean octave up
      if (styleId === 'dreamcast') {
        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(safeFreq * 2.0, t);
        const g2 = ctx.createGain();
        g2.gain.value = 0.25;
        osc2.connect(g2); g2.connect(lp);
        osc2.start(t); osc2.stop(t + 0.14);
      }
      // Tiny crisp percussive attack so timing stays razor clear
      playNoise(t, 0.020, 0.075, 4200, 2.4, 'bandpass', master);
    },
    playGrazeCrunch() {
      init(); if (!ctx || muted || hitSfxMode === 'off') return;
      const t = ctx.currentTime;
      // Soft muted wood/key tick so early/late timing is immediately audible
      playTone('triangle', 320, t, 0.026, 0.075, 190, master);
      playNoise(t, 0.020, 0.055, 1400, 2.2, 'bandpass', master);
    },
    playStemCrunch(stem, isPerfect, combo) {
      init(); if (!ctx || muted) return;
      boostStem(stem);
      if (hitSfxMode === 'off') return;
      if (!isPerfect) { this.playGrazeCrunch(); return; }
      const t = ctx.currentTime;
      if (hitSfxMode === 'tactile') {
        // Distinct crisp non-pitched tactile signature per lane/arm!
        if (stem === 'bass') {
          // Punchy muted sub thump click (zero mud)
          playTone('sine', 160, t, 0.045, 0.15, 72, master);
          playNoise(t, 0.018, 0.07, 1100, 2.0, 'bandpass', master);
        } else if (stem === 'drum') {
          // Crisp brushed shaker / hi-hat tick
          playNoise(t, 0.032, 0.13, 6200, 2.2, 'highpass', master);
          playTone('triangle', 1120, t, 0.018, 0.06, 680, master);
        } else if (stem === 'brass') {
          // Tight crisp snap + air ping
          playTone('triangle', 840, t, 0.032, 0.11, 460, master);
          playNoise(t, 0.028, 0.12, 3600, 2.4, 'bandpass', master);
        } else {
          this.playPerfectCrunch(combo);
        }
        return;
      }
      // MUSICAL MODE: subtle chord-locked accent routed cleanly with echo
      const chord = currentChordFreqs;
      if (stem === 'bass') {
        playTone('sine', chord[0] * 0.5, t, 0.08, 0.18, chord[0] * 0.48, master);
        playNoise(t, 0.018, 0.06, 950, 1.8, 'lowpass', master);
      } else if (stem === 'brass') {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2400;
        lp.connect(g); g.connect(master);
        if (echoSend) g.connect(echoSend);
        [chord[0] * 2.0, chord[2] * 2.0].forEach(f => {
          const o = ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, t);
          o.connect(lp);
          o.start(t); o.stop(t + 0.15);
        });
        playNoise(t, 0.024, 0.08, 3600, 2.2, 'bandpass', master);
      } else if (stem === 'drum') {
        playNoise(t, 0.034, 0.13, 5600, 1.8, 'highpass', master);
        playTone('triangle', chord[0] * 1.0, t, 0.035, 0.09, chord[0] * 0.6, master);
      } else {
        this.playPerfectCrunch(combo);
      }
    },
    startInhaleTone(noteFreq) {
      init(); if (!ctx || muted || hitSfxMode === 'off') return;
      this.stopInhaleTone();
      boostStem('lead');
      const t = ctx.currentTime;
      const baseFreq = noteFreq || (currentChordFreqs[2] * 2.0);
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      // Warm filtered triangle/sine shimmer instead of harsh raw square!
      osc.type = hitSfxMode === 'tactile' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(hitSfxMode === 'tactile' ? 1200 : 1800, t);
      lfo.type = 'sine'; lfo.frequency.value = 5.5;
      lfoG.gain.value = baseFreq * 0.010;
      lfo.connect(lfoG); lfoG.connect(osc.frequency);
      const peak = hitSfxMode === 'tactile' ? 0.045 : 0.085;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.05);
      osc.connect(lp); lp.connect(g); g.connect(master);
      if (echoSend) g.connect(echoSend);
      osc.start(t); lfo.start(t);
      inhaleNodes = { osc, lfo, g, baseFreq };
    },
    bendInhaleTone(progress) {
      if (!inhaleNodes || !ctx) return;
      const bend = progress > 0.72 ? (1.0 + ((progress - 0.72) / 0.28) * 0.03) : 1.0;
      inhaleNodes.osc.frequency.setTargetAtTime(inhaleNodes.baseFreq * bend, ctx.currentTime, 0.04);
    },
    stopInhaleTone() {
      if (!inhaleNodes || !ctx) return;
      const t = ctx.currentTime;
      try {
        inhaleNodes.g.gain.cancelScheduledValues(t);
        inhaleNodes.g.gain.setValueAtTime(inhaleNodes.g.gain.value, t);
        inhaleNodes.g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        inhaleNodes.osc.stop(t + 0.07);
        inhaleNodes.lfo.stop(t + 0.07);
      } catch (e) {}
      inhaleNodes = null;
    },
    playCrowdCheer(big) {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      const dur = big ? 0.50 : 0.28;
      playNoise(t, dur, big ? 0.18 : 0.12, 1400, 2.2, 'bandpass', master);
      playNoise(t + 0.03, dur, big ? 0.14 : 0.09, 2400, 2.6, 'bandpass', master);
    },
    playDamage() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playTone('sawtooth', 140, t, 0.26, 0.34, 48, master);
      playNoise(t, 0.18, 0.26, 700, 1.0, 'lowpass', master);
    },
    playBossRoar() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playTone('sawtooth', 92, t, 0.55, 0.28, 52, master);
      playTone('sawtooth', 130, t, 0.55, 0.24, 73, master);
      playVinylScratch(t + 0.08, false, 0.22, master);
      playNoise(t, 0.45, 0.24, 550, 1.5, 'bandpass', master);
    },
    playDuelReflect() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playFmBellLead(currentChordFreqs[2] * 3.0, t, 0.12, 0.18, master);
      playNoise(t, 0.06, 0.22, 4200, 1.5, 'highpass', master);
    },
    playDuelStun() {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      playVinylScratch(t, false, 0.20, master);
      playTone('sawtooth', currentChordFreqs[0] * 1.5, t, 0.22, 0.24, currentChordFreqs[0] * 0.5, master);
    },
    playDuelKo(won) {
      init(); if (!ctx || muted) return;
      const t = ctx.currentTime;
      const notes = won
        ? [currentChordFreqs[0] * 2.0, currentChordFreqs[1] * 2.0, currentChordFreqs[2] * 2.0, currentChordFreqs[0] * 4.0]
        : [currentChordFreqs[2] * 1.5, currentChordFreqs[1] * 1.25, currentChordFreqs[0] * 0.85];
      notes.forEach((f, idx) => {
        playFmBellLead(f, t + idx * 0.09, 0.22, 0.18, master);
      });
    }
  };
})();