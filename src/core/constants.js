export const META_KEY = 'jawbreaker_sdf99_meta_v1';

export const RES_PRESETS = [
  [224, 140],
  [160, 100],
  [320, 200]
];

export const BROADCAST_QUOTES = [
  '"JACK THE FREQUENCY. CRUNCH THE BREAKBEAT."',
  '"SHIBUYA NIGHT DRIVE // 132 BPM LIQUID GARAGE."',
  '"FIVE CHAPTERS. FIFTY TRACKS. ZERO MERCY."',
  '"PIRATE SIGNAL 99.9 FM // BROADCASTING LIVE FROM THE BONE DECK."',
  '"MID LANES [A][S][D] // ARMS [,][.] — OR PLUG IN YOUR PAD."',
  '"WARDEN VEX LOCKED THE VAULT. BITE THROUGH THE STATIC."'
];

export const CHAPTERS = [
  {
    id: 1,
    code: 'CH.01',
    name: 'TOKYO EXPRESSWAY',
    subtitle: 'SHIBUYA SUNSET // TRAINING GROUNDS',
    archId: 'msr_tokyo',
    bpmRange: [130, 136],
    accent: '#ff7a00',
    accent2: '#00e5ff',
    bgTop: '#1a0f2e',
    bgBot: '#ff5e1a',
    grid: '#33d6ff',
    bossName: 'WARDEN VEX MK-I',
    demoFree: true
  },
  {
    id: 2,
    code: 'CH.02',
    name: 'MIDNIGHT HARBOR',
    subtitle: 'RAIN-SLICKED // INTELLIGENT DNB',
    archId: 'noir',
    bpmRange: [160, 164],
    accent: '#00e5ff',
    accent2: '#b44dff',
    bgTop: '#041224',
    bgBot: '#1b2b52',
    grid: '#00ffff',
    bossName: 'REAPER ECHO',
    demoFree: false
  },
  {
    id: 3,
    code: 'CH.03',
    name: 'NEON ARCADE',
    subtitle: 'SHIBUYA BOUNCE // FUNK HOUSE',
    archId: 'shibuya_funk',
    bpmRange: [142, 148],
    accent: '#ff22bb',
    accent2: '#ffd700',
    bgTop: '#240424',
    bgBot: '#5c0e44',
    grid: '#ff33cc',
    bossName: 'DISCO CIPHER',
    demoFree: false
  },
  {
    id: 4,
    code: 'CH.04',
    name: 'SKYWAY COBALT',
    subtitle: 'DREAMCAST ANTHEM // HIGH ALTITUDE',
    archId: 'dreamcast',
    bpmRange: [166, 170],
    accent: '#00b7ff',
    accent2: '#b6ff00',
    bgTop: '#001c4d',
    bgBot: '#0055aa',
    grid: '#b6ff00',
    bossName: 'SKYLINE AGENT',
    demoFree: false
  },
  {
    id: 5,
    code: 'CH.05',
    name: 'CRIMSON VAULT',
    subtitle: 'HYPER-FUNK JUNGLE // FINAL BROADCAST',
    archId: 'hyperfunk',
    bpmRange: [172, 176],
    accent: '#ff2244',
    accent2: '#ffd700',
    bgTop: '#1f0208',
    bgBot: '#4a0714',
    grid: '#ff5522',
    bossName: 'PRIME WARDEN VEX',
    demoFree: false
  }
];

export const CHAPTER_IDOLS = [
  {
    chapterId: 1,
    id: 'mira99',
    name: 'MIRA-99',
    role: 'EXPRESSWAY RACE QUEEN',
    image: '/src/assets/images/idol_ch1.jpg',
    poses: {
      menu: '/src/assets/images/idol_ch1_menu.png',
      blush: '/src/assets/images/idol_ch1_blush.png',
      pinup: '/src/assets/images/idol_ch1.jpg',
      coach: '/src/assets/images/idol_ch1_coach.jpg',
      angle: '/src/assets/images/idol_ch1_dyn.jpg',
      overdrive: '/src/assets/images/idol_ch1_overdrive_1798292693843.jpg',
      hype: '/src/assets/images/idol_ch1_hype.jpg'
    },
    poseUnlocks: [
      { key: 'pinup',     label: 'PIN-UP',    reqNode: 'CH1_L1',  reqLabel: 'CH.01-L1' },
      { key: 'coach',     label: 'COACH',     reqNode: 'CH1_L2',  reqLabel: 'CH.01-L2' },
      { key: 'angle',     label: 'DYNAMIC',   reqNode: 'CH1_L5',  reqLabel: 'CH.01-L5' },
      { key: 'overdrive', label: 'OVERDRIVE', reqNode: 'CH1_L8',  reqLabel: 'CH.01-L8' },
      { key: 'hype',      label: 'ENCORE',    reqNode: 'CH1_L10', reqLabel: 'CH.01 BOSS' }
    ],
    menuPoses: ['menu', 'blush'],
    accent: '#ff7a00',
    accent2: '#00e5ff',
    bonusType: 'bits',
    rewardTag: 'PIT-LANE TIP',
    syncPerkTag: '+4% SCORE / LV',
    voicePitch: 1.55,
    countdownLines: ['THREE~!', 'TWO~!', 'ONE~!', 'GREEN LIGHT, GO!!'],
    feverCall: 'REDLINE IT, DARLING!!',
    bossHint: 'WATCH THE BLUE STATIC—SMASH IT BACK!',
    duelCheer: 'SHIFT UP! STEAL THAT GOLD!',
    greetings: {
      morning: 'MORNING, KLAX! EXPRESSWAY\'S WIDE OPEN~',
      afternoon: 'HIGH NOON CRUISE! READY FOR A RUN?',
      evening: 'SUNSET SHIFT! SHIBUYA\'S LIGHTING UP~',
      night: 'LATE-NIGHT RADIO~ JUST YOU & ME, ACE!'
    },
    headpatLines: [
      'KYAA! HEY, WATCH THE HEADPHONES~!',
      'E-EH? DON\'T JUST PAT ME ON AIR...!',
      'HEHE... OKAY, MAYBE ONE MORE~'
    ],
    jukeboxOwnLine: 'MY TRACK! TURN THAT GARAGE UP!!',
    jukeboxOtherLine: 'OOH, NICE PICK—BUT CH.01 STILL SLAPS!',
    lore: 'Former Tokyo Expressway traffic android hijacked by Warden Vex. Every song you clear opens her lane back to the midnight cruisers.',
    lines: [
      'WHOA, SMOOTH DRIVING, BONE-BOY! HERE IS A LITTLE TIP FROM THE EXPRESSWAY.',
      'NOT BAD AT ALL~ MY SERVOS ARE STILL WARMING UP. KEEP THAT RPM HIGH!',
      'SHIBUYA JUST TUNED IN TO WATCH YOU. DON\'T MAKE ME BLUSH ON AIR!'
    ],
    perfectLine: '3-STAR POLE POSITION!! TAKE MY CHECKERED FLAG AND EXTRA BITS, DARLING~!'
  },
  {
    chapterId: 2,
    id: 'velvet02',
    name: 'VELVET-02',
    role: 'RAINY LOUNGE DIVA',
    image: '/src/assets/images/idol_ch2.jpg',
    poses: {
      menu: '/src/assets/images/idol_ch2_menu.png',
      pinup: '/src/assets/images/idol_ch2.jpg',
      angle: '/src/assets/images/idol_ch2_dyn.jpg',
      lounge: '/src/assets/images/idol_ch2_lounge_1798291955490.jpg',
      hype: '/src/assets/images/idol_ch2_hype.jpg'
    },
    poseUnlocks: [
      { key: 'pinup',  label: 'PIN-UP',  reqNode: 'CH2_L1',  reqLabel: 'CH.02-L1' },
      { key: 'angle',  label: 'DYNAMIC', reqNode: 'CH2_L5',  reqLabel: 'CH.02-L5' },
      { key: 'lounge', label: 'LOUNGE',  reqNode: 'CH2_L8',  reqLabel: 'CH.02-L8' },
      { key: 'hype',   label: 'ENCORE',  reqNode: 'CH2_L10', reqLabel: 'CH.02 BOSS' }
    ],
    menuPoses: ['menu'],
    accent: '#00e5ff',
    accent2: '#b44dff',
    bonusType: 'shards',
    rewardTag: 'BOOTLEG VINYL',
    syncPerkTag: '+5% SHARDS / LV',
    voicePitch: 1.28,
    countdownLines: ['THREE...', 'TWO...', 'ONE...', 'GROOVE, DARLING~'],
    feverCall: 'MIDNIGHT ENCORE, BABY~',
    bossHint: 'PHASE 2! STAY ON THE BEAT THROUGH THE FOG!',
    duelCheer: 'SILKY REFLECT! STUN THEM!',
    greetings: {
      morning: 'EARLY BIRD, KLAX? HARBOR MIST IS SOFT.',
      afternoon: 'COOL BREEZE ON THE DOCKS~ CARE TO JAM?',
      evening: 'NEON RAIN\'S STARTING. MY FAVORITE HOUR.',
      night: '3 AM CLUB FREQUENCY... STAY AWHILE~'
    },
    headpatLines: [
      'OH MY... BOLD, AREN\'T WE, KLAX?',
      'HMPH, YOU\'LL MESS UP MY CHROME BOB~',
      'MM... FINE. JUST DON\'T TELL THE CROWD.'
    ],
    jukeboxOwnLine: 'MY SLOW-BURN DNB. LISTEN CLOSE, SUGAR~',
    jukeboxOtherLine: 'CHIC CHOICE... BUT PLAY MY HARBOR MIX NEXT.',
    lore: 'Midnight Harbor\'s velvet-voiced synth hostess. Vex muted her late-night jazz frequency until you cracked the dock relay.',
    lines: [
      'MM, THAT GROOVE HIT RIGHT THROUGH THE RAIN. CAUGHT A FEW SHARDS FOR YOU~',
      'STAY AFTER THE SHOW, KLAX... THE HARBOR SOUNDS BETTER WHEN YOU PLAY.',
      'ONE MORE ENCORE AND I MIGHT DEDICATE THE NEXT SLOW JAM TO YOU.'
    ],
    perfectLine: 'FLAWLESS, SUGAR. PURE CHROME VELVET—HERE IS MY PRIVATE DUBPLATE STASH.'
  },
  {
    chapterId: 3,
    id: 'kikidx',
    name: 'KIKI-DX',
    role: 'ARCADE PIN-UP IDOL',
    image: '/src/assets/images/idol_ch3.jpg',
    poses: {
      menu: '/src/assets/images/idol_ch3_menu.png',
      pinup: '/src/assets/images/idol_ch3.jpg',
      angle: '/src/assets/images/idol_ch3_dyn.jpg',
      arcade: '/src/assets/images/idol_ch3_arcade_1798291958267.jpg',
      hype: '/src/assets/images/idol_ch3_hype.jpg'
    },
    poseUnlocks: [
      { key: 'pinup',  label: 'PIN-UP',  reqNode: 'CH3_L1',  reqLabel: 'CH.03-L1' },
      { key: 'angle',  label: 'DYNAMIC', reqNode: 'CH3_L5',  reqLabel: 'CH.03-L5' },
      { key: 'arcade', label: 'ARCADE',  reqNode: 'CH3_L8',  reqLabel: 'CH.03-L8' },
      { key: 'hype',   label: 'ENCORE',  reqNode: 'CH3_L10', reqLabel: 'CH.03 BOSS' }
    ],
    menuPoses: ['menu'],
    accent: '#ff22bb',
    accent2: '#ffd700',
    bonusType: 'both',
    rewardTag: 'JACKPOT SHOWER',
    syncPerkTag: '+5% FEVER / LV',
    voicePitch: 1.82,
    countdownLines: ['3-2-1—THREE!', 'TWO! YAY!', 'ONE! READY?', 'GO-GO-GO!! ♥'],
    feverCall: 'JACKPOT MODE! KYAA!!',
    bossHint: 'SPEED UP!! SLAP WITH , AND . NOW!',
    duelCheer: 'WOO!! COMBO QUEEN APPROVED!',
    greetings: {
      morning: 'YAY!! MORNING ARCADE CHECK-IN!',
      afternoon: 'HIGH-SCORE TIME! GOT MY COINS READY~',
      evening: 'RUSH HOUR IN SHIBUYA! LET\'S BOUNCE!',
      night: 'ALL-NIGHTER AT KIKI\'S ARCADE! WOO!'
    },
    headpatLines: [
      'EHEHE! TICKLES! MY SPEAKERS ARE BUZZING!',
      'POKE-POKE! BONUS COMBO HEART!! ♥',
      'KYAA! STOP OR I\'LL DROP ALL MY TOKENS!'
    ],
    jukeboxOwnLine: 'SHIBUYA BOUNCE!! DANCE WITH ME, HOTSHOT!',
    jukeboxOtherLine: 'SUPER CATCHY~ WANNA TRY MY FUNK TRACK TOO?',
    lore: 'Cheeky mascot android of the shuttered 1998 Shibuya rhythm arcade. Her coin-slot heart overflows whenever someone breaks a combo.',
    lines: [
      'KYAA! THAT COMBO MADE MY SUBWOOFERS TINGLE! CATCH THESE TOKENS~!',
      'HEHE, EYES ON THE NOTES, HOTSHOT... OR ON ME? I DON\'T MIND EITHER!',
      'BOOM! HIGH SCORE VIBES! KIKI\'S FAVORITE PIRATE DJ STRIKES AGAIN!'
    ],
    perfectLine: 'S-RANK JACKPOT!! ♥ ALL HEARTS, ALL COINS, ALL EYES ON YOU, SUPERSTAR!'
  },
  {
    chapterId: 4,
    id: 'aerox4',
    name: 'AERO-X4',
    role: 'SKYWAY JET-IDOL',
    image: '/src/assets/images/idol_ch4.jpg',
    poses: {
      menu: '/src/assets/images/idol_ch4_menu.png',
      pinup: '/src/assets/images/idol_ch4.jpg',
      angle: '/src/assets/images/idol_ch4_dyn.jpg',
      skyway: '/src/assets/images/idol_ch4_skyway_1798292057530.jpg',
      hype: '/src/assets/images/idol_ch4_hype.jpg'
    },
    poseUnlocks: [
      { key: 'pinup',  label: 'PIN-UP',  reqNode: 'CH4_L1',  reqLabel: 'CH.04-L1' },
      { key: 'angle',  label: 'DYNAMIC', reqNode: 'CH4_L5',  reqLabel: 'CH.04-L5' },
      { key: 'skyway', label: 'SKYWAY',  reqNode: 'CH4_L8',  reqLabel: 'CH.04-L8' },
      { key: 'hype',   label: 'ENCORE',  reqNode: 'CH4_L10', reqLabel: 'CH.04 BOSS' }
    ],
    menuPoses: ['menu'],
    accent: '#00b7ff',
    accent2: '#b6ff00',
    bonusType: 'heal_or_bits',
    rewardTag: 'AIR-DROP CARE',
    syncPerkTag: '+5MS WINDOW / LV',
    voicePitch: 1.48,
    countdownLines: ['THREE! CLEAR!', 'TWO! LOCKED!', 'ONE! IGNITE!', 'TAKEOFF! GO!!'],
    feverCall: 'AFTERBURNERS ON, ACE!!',
    bossHint: 'TURBULENCE! LOCK ONTO THOSE RED CORES!',
    duelCheer: 'AIRSTRIKE STEAL! NICE!',
    greetings: {
      morning: 'CLEAR SKIES, ACE! CLEARED FOR TAKEOFF!',
      afternoon: 'HIGH ALTITUDE GROOVE—SYSTEMS 100%!',
      evening: 'GOLDEN HOUR FLYBY! CHECKING IN, PILOT~',
      night: 'NIGHT-FLIGHT RELAY ACTIVE. FLY WITH ME!'
    },
    headpatLines: [
      'WHOA! DON\'T BUMP MY WING FINS, ACE!',
      'H-HEY! PILOTS AREN\'T SUPPOSED TO BLUSH!',
      'ROGER THAT~ HEADPAT LOGGED IN FLIGHT REC!'
    ],
    jukeboxOwnLine: 'SKYWAY ANTHEM! FULL AFTERBURNER!!',
    jukeboxOtherLine: 'SOLID FREQUENCY! READY FOR CH.04 NEXT?',
    lore: 'High-altitude relay satellite idol keeping pirate signals bouncing above the clouds. Drops emergency hull repairs to her favorite ace.',
    lines: [
      'MACH 2 CLEAR, ACE! CHECKING YOUR CHASSIS... NEED A QUICK TUNE-UP?',
      'LOVE THE VIEW FROM UP HERE—ESPECIALLY WHEN YOU\'RE CRUSHING THE SKYWAY!',
      'WHOO! TURBINE KISSES FROM 30,000 FEET. FLY SAFE OUT THERE!'
    ],
    perfectLine: 'TOP-GUN CLEARANCE!! FULL THRUST, ZERO SCRATCHES—YOU OWN MY AIRSPACE!'
  },
  {
    chapterId: 5,
    id: 'empress00',
    name: 'EMPRESS-00',
    role: 'PRIME SIGNAL VALKYRIE',
    image: '/src/assets/images/idol_ch5.jpg',
    poses: {
      menu: '/src/assets/images/idol_ch5_menu.png',
      pinup: '/src/assets/images/idol_ch5.jpg',
      angle: '/src/assets/images/idol_ch5_dyn.jpg',
      throne: '/src/assets/images/idol_ch5_throne_1798291958329.jpg',
      hype: '/src/assets/images/idol_ch5_hype.jpg'
    },
    poseUnlocks: [
      { key: 'pinup',  label: 'PIN-UP',  reqNode: 'CH5_L1',  reqLabel: 'CH.05-L1' },
      { key: 'angle',  label: 'DYNAMIC', reqNode: 'CH5_L5',  reqLabel: 'CH.05-L5' },
      { key: 'throne', label: 'THRONE',  reqNode: 'CH5_L8',  reqLabel: 'CH.05-L8' },
      { key: 'hype',   label: 'ENCORE',  reqNode: 'CH5_L10', reqLabel: 'CH.05 BOSS' }
    ],
    menuPoses: ['menu'],
    accent: '#ff2244',
    accent2: '#ffd700',
    bonusType: 'royal',
    rewardTag: 'ROYAL TRIBUTE',
    syncPerkTag: '+5% ALL / LV',
    voicePitch: 1.18,
    countdownLines: ['THREE.', 'TWO.', 'ONE.', 'SHOWTIME. GO!!'],
    feverCall: 'BOW TO THE FREQUENCY!!',
    bossHint: 'BREAK VEX\'S SHIELD—CLAIM THE CROWN!',
    duelCheer: 'MAGNIFICENT! CRUSH THEM!',
    greetings: {
      morning: 'GOOD MORNING, CHAMPION. MY COURT AWAITS.',
      afternoon: 'THE GRID HUMS STRONGER WITH YOU HERE.',
      evening: 'DUSK SUITS A REBEL, KLAX. SHALL WE PLAY?',
      night: 'THE VAULT IS QUIET... ONLY FOR US TWO.'
    },
    headpatLines: [
      'OH? DARING TO TOUCH THE CROWN, REBEL?',
      'SUCH IMPUDENCE... I\'LL ALLOW IT ONCE.',
      'HMPH. YOU\'RE LUCKY I\'M FOND OF YOU~'
    ],
    jukeboxOwnLine: 'VAULT BREAKER!! MY ROYAL FINALE!',
    jukeboxOtherLine: 'AMUSING. WAIT UNTIL YOU HEAR CH.05.',
    lore: 'The original master-clock AI locked inside the Crimson Vault by Warden Vex. Winning her favor frees the entire city\'s broadcast grid.',
    lines: [
      'IMPRESSIVE, LITTLE REBEL. KNEEL—OR DANCE—BEFORE MY FREQUENCY.',
      'MY CROWN HALO HUMS FOR YOU, KLAX. TAKE YOUR ROYAL PAYOUT.',
      'WARDEN VEX IS SHAKING. FINISH THIS AND THE NIGHT IS OURS.'
    ],
    perfectLine: 'ABSOLUTE PERFECTION. MY VAULT, MY THRONE, AND THIS ENCORE—ALL YOURS.'
  }
];

export const DLC_IDOLS = [
  {
    id: 'dlc_sax_noir',
    dlcId: 'dlc_midnight_express',
    name: 'SAX-06',
    role: 'EXPRESS CONDUCTRESS (DLC)',
    accent: '#00f0ff',
    accent2: '#ffd700',
    syncPerkTag: 'CH.06 DLC HOST',
    lore: 'Exclusive Midnight Express host bundled with Steam DLC Vol.01. Smooth garage-sax shoutouts & late-night bonus tips.'
  },
  {
    id: 'dlc_turbo_valk',
    dlcId: 'dlc_eurobeat_overdrive',
    name: 'TURBO-176',
    role: 'TOUGE DRIFT QUEEN (DLC)',
    accent: '#ff22bb',
    accent2: '#ff7a00',
    syncPerkTag: 'CH.07 DLC HOST',
    lore: 'High-BPM Eurobeat Overdrive mascot bundled with Steam DLC Vol.02. Fires hype sirens above 170 BPM.'
  },
  {
    id: 'dlc_gold_muse',
    dlcId: 'dlc_gold_radio_pack',
    name: 'AURORA-98',
    role: 'PIRATE GOLD MUSE (DLC)',
    accent: '#ffd700',
    accent2: '#ffffff',
    syncPerkTag: 'ARCHIVE DLC HOST',
    lore: 'Limited remastered 1998 broadcast idol included with Steam DLC Vol.03 Pirate Gold Soundtest.'
  }
];

export const JUKEBOX_TRACKS = [
  { id: 'main_msr',   title: 'TOKYO BREEZE // AERO × MSR',   archId: 'msr_tokyo',    bpm: 126, tag: 'CH.01 / MENU',  color: '#ff7a00' },
  { id: 'ch2_noir',   title: 'AQUA PLAZA // GLASS DNB',      archId: 'noir',         bpm: 158, tag: 'CH.02',         color: '#00e5ff' },
  { id: 'ch3_funk',   title: 'SHIBUYA BOSSA // SC5 × JSR',   archId: 'shibuya_funk', bpm: 134, tag: 'CH.03',         color: '#ff22bb' },
  { id: 'ch4_dc',     title: 'SKYWAY AERO // SONIC × WII',   archId: 'dreamcast',    bpm: 148, tag: 'CH.04',         color: '#b6ff00' },
  { id: 'ch5_hyper',  title: 'CRIMSON TURNTABLE // HYPER',   archId: 'hyperfunk',    bpm: 172, tag: 'CH.05 BOSS',    color: '#ff2244' },
  { id: 'dlc_ex',     title: 'MIDNIGHT EXPRESS (DLC PRE)',   archId: 'msr_tokyo',    bpm: 132, tag: 'DLC PACK 01',   color: '#ffd700', dlcId: 'dlc_midnight_express' },
  { id: 'dlc_euro',   title: 'OVERDRIVE 176 (DLC PRE)',      archId: 'hyperfunk',    bpm: 176, tag: 'DLC PACK 02',   color: '#ff5500', dlcId: 'dlc_eurobeat_overdrive' }
];

export const LOVE_RANKS = [
  { min: 100, label: 'SOULMATE ♥', color: '#ff2299' },
  { min: 70,  label: 'DEVOTED ♥',  color: '#ff66b8' },
  { min: 45,  label: 'CRUSH',      color: '#ffd700' },
  { min: 20,  label: 'FRIEND',     color: '#00e5ff' },
  { min: 0,   label: 'STRANGER',   color: '#9ab2de' }
];

export const COMPANIONS_CATALOG = [
  {
    id: 'none',
    name: 'SOLO DECK',
    tag: 'NO COMPANION',
    cost: 0,
    modelId: 0,
    color: '#8899aa',
    perk: 'PURE RUN',
    desc: 'Fly solo with no passive orbital drone attached.'
  },
  {
    id: 'tapepup',
    name: 'TAPE-PUP',
    tag: 'CASSETTE PET',
    cost: 110,
    modelId: 1,
    color: '#ff7a00',
    perk: '+15% SHARD DROPS',
    desc: 'Spinning micro-cassette companion that magnetizes extra shards on every bite.'
  },
  {
    id: 'eqorb',
    name: 'EQ-ORB',
    tag: 'TIMING DRONE',
    cost: 160,
    modelId: 2,
    color: '#00e5ff',
    perk: '+0.03s PERFECT WIN',
    desc: 'Floating oscilloscope sphere that calibrates your beat lock window wider.'
  },
  {
    id: 'boomcat',
    name: 'BOOM-CAT',
    tag: 'SHIELD FAMILIAR',
    cost: 210,
    modelId: 3,
    color: '#b6ff00',
    perk: '+12% SCORE & SHIELD',
    desc: 'Mini speaker cat that deflects 1 mine per wave and boosts total score.'
  },
  {
    id: 'golddisc',
    name: 'GOLD-DISC',
    tag: 'FEVER SPINNER',
    cost: 260,
    modelId: 4,
    color: '#ffd700',
    perk: 'FEVER -2 STREAK',
    desc: '24K orbital mini-CD that triggers AMEN FEVER two hits sooner.'
  }
];

export const CHARACTERS_CATALOG = [
  {
    id: 'klax',
    name: 'KLAX',
    tag: 'BONEHEAD-99',
    cost: 0,
    color: '#00ffff',
    color2: '#d4ff00',
    tint: [0.0, 0.96, 1.0],
    perk: 'BALANCED STARTER',
    desc: 'Pirate DJ skull trapped in the 1998 Vault. Crisp all-around timing.'
  },
  {
    id: 'nyx',
    name: 'NYX-88',
    tag: 'NEON VIXEN',
    cost: 160,
    color: '#ff22bb',
    color2: '#00ffff',
    tint: [1.0, 0.14, 0.72],
    perk: '+15% FEVER SCORE',
    desc: 'High-voltage Shibuya club skull with razor-magenta visor flare.'
  },
  {
    id: 'beatbot',
    name: 'BEAT-BOT',
    tag: 'TAPE DECK UNIT',
    cost: 220,
    color: '#b6ff00',
    color2: '#ff8800',
    tint: [0.68, 1.0, 0.08],
    perk: '+1 MINE SHIELD / WAVE',
    desc: 'Armored CRT boombox rig built to soak firewall blasts on beat.'
  },
  {
    id: 'goldie',
    name: 'GOLDIE-X',
    tag: 'DUBPLATE KING',
    cost: 280,
    color: '#ffd700',
    color2: '#ff5500',
    tint: [1.0, 0.80, 0.10],
    perk: '+20% SHARD DROPS',
    desc: 'Solid 24K gilded street legend. Prints extra shards every crunch.'
  },
  {
    id: 'zerok',
    name: 'ZERO-K',
    tag: 'GHOST SIGNAL',
    cost: 360,
    color: '#a8f0ff',
    color2: '#7b5cff',
    tint: [0.65, 0.94, 1.0],
    perk: 'WIDER PERFECT WINDOW',
    desc: 'Sub-zero pirate frequency phantom tuned for effortless S-ranks.'
  }
];

export const COSMETICS_CATALOG = [
  { id: 'shades', name: 'DECK VISOR',    cost: 100, perk: 'COSMETIC // 3D SDF', desc: 'Glossy pirate-radio visor lenses sculpted directly onto the skull.' },
  { id: 'halo',   name: 'CYBER HALO',    cost: 120, perk: 'COSMETIC // 3D SDF', desc: 'Spinning iridescent SDF torus floating over the cranium.' },
  { id: 'horns',  name: 'ONI HORNS',     cost: 150, perk: 'COSMETIC // 3D SDF', desc: 'Twin curved phosphor horns blended into the brow ridge.' },
  { id: 'grillz', name: 'CHROME GRILLZ', cost: 180, perk: 'COSMETIC // 3D SDF', desc: 'Solid 24K specular gold teeth ridges.' }
];

export const ARTIFACTS_CATALOG = [
  { id: 'redpill',   name: 'CRIMSON CHIP',      cost: 140, perk: '+0.06s WIN & 2.5X',  desc: 'Wider PERFECT beat window + 2.5x on-beat multiplier.' },
  { id: 'chrono',    name: 'CHRONO VERTEBRAE',  cost: 160, perk: '-15% NOTE SPEED',    desc: 'Slows incoming Z-space projectiles by 15%.' },
  { id: 'phalanges', name: 'PHANTOM PHALANGES', cost: 180, perk: '+1 SHIELD & RADIUS', desc: 'Floating SDF hands expand bite radius & deflect 1 mine/wave.' },
  { id: 'overclock', name: 'OVERCLOCKED JAW',   cost: 200, perk: '+25% BITE NET',      desc: '25% wider bite net + faster jaw recoil lunge.' }
];

export const DEFAULT_STORY_SAVE = {
  currentNodeId: 'CH1_L1',
  selectedChapter: 1,
  clearedNodes: {},
  nodeStars: {},
  hp: 3,
  maxHp: 3,
  shards: 0,
  score: 0,
  upgrades: {},
  duelBonuses: {},
  shopStocks: {}
};

export const DEFAULT_META = {
  bits: 250,
  playerCallsign: 'KLX',
  hitSfxMode: 'tactile',
  inputMode: 'auto', // 'auto' | 'keyboard' | 'gamepad'
  audioOffsetMs: 0,
  demoPreview: false,
  nodeStars: {},
  clearedNodes: {},
  ownedCharacters: { klax: true },
  equippedCharacter: 'klax',
  ownedCompanions: { none: true },
  equippedCompanion: 'none',
  ownedDlc: {},
  unlockedIdols: {},
  idolAffinity: {},
  idolLove: {},
  idolPerfects: {},
  pinnedIdol: '',
  pinnedPose: 'menu',
  devMode: false,
  ownedCosmetics: {},
  equippedCosmetics: {},
  ownedArtifacts: {},
  equippedArtifacts: {},
  storySave: { ...DEFAULT_STORY_SAVE },
  leaderboard: [
    { name: 'KLX', score: 24500 },
    { name: 'PT7', score: 19200 },
    { name: 'STC', score: 15800 },
    { name: 'VEX', score: 12400 },
    { name: 'AMN', score: 9600 },
    { name: 'DUB', score: 7200 },
    { name: 'JGL', score: 5100 },
    { name: 'B99', score: 3400 }
  ]
};

export const HAND_X_OFFSET = 0.92;
export const HEAD_COLS = [-0.36, 0.0, 0.36];
export const HEAD_ROWS = HEAD_COLS; // backwards alias for color/row helpers
export const CENTER_ROW_COLORS = {
  0: '#b44dff',
  1: '#d4ff00',
  2: '#00ffff'
};

export const SOFT_RAILS = [
  { x: -HAND_X_OFFSET, y: 0.00 }, // Left Hand (,) / LT
  { x: HEAD_COLS[0],   y: 0.00 }, // Center-Left Head (A) / X
  { x: HEAD_COLS[1],   y: 0.00 }, // Center-Mid Head (S) / A
  { x: HEAD_COLS[2],   y: 0.00 }, // Center-Right Head (D) / B
  { x:  HAND_X_OFFSET, y: 0.00 }  // Right Hand (.) / RT
];

export const LANE_SLOTS = {
  left:      { x: -HAND_X_OFFSET, y: 0.00, col: 'left',   row: 1 },
  centerBot: { x: HEAD_COLS[0],   y: 0.00, col: 'center', row: 0 }, // Left-Mid (A / X)
  centerMid: { x: HEAD_COLS[1],   y: 0.00, col: 'center', row: 1 }, // Center (S / A)
  centerTop: { x: HEAD_COLS[2],   y: 0.00, col: 'center', row: 2 }, // Right-Mid (D / B)
  right:     { x:  HAND_X_OFFSET, y: 0.00, col: 'right',  row: 1 }
};

export const RUN_UPGRADES = [
  { id: 'twinHead',        name: 'TWIN SKULL [2 HEADS]',  cost: 35, desc: 'Sprout a 2nd linked SDF skull to chomp 2 adjacent middle lanes at once!' },
  { id: 'triHead',         name: 'TRI-SKULL [3 HEADS]',   cost: 55, requires: 'twinHead', desc: 'Command all 3 middle lanes at once! Shift your Golden Prime Crown for bonus shatter.' },
  { id: 'reach',           name: 'CERVICAL EXTENSION',    cost: 20, desc: 'Longer lunge reach & wider chomp radius across every head.' },
  { id: 'titanium',        name: 'TITANIUM ENAMEL',       cost: 25, desc: 'Shatter Gold Brass Prisms in 1 bite even on Graze.' },
  { id: 'ribring',         name: 'RESONANT RIBCAGE',      cost: 30, desc: 'PERFECT crunches emit a shockwave clearing nearby orbs.' },
  { id: 'feverCap',        name: 'FEVER CAPACITOR',       cost: 28, desc: 'Trigger AMEN FEVER at 12 streak (instead of 16) and extend duration.' },
  { id: 'cursedOverclock', name: 'CURSED OVERCLOCK',      cost: 15, desc: '+30% Score forever, but miss limit drops from 3 to 2.' },
  { id: 'heal',            name: 'SPARE BATTERY',         cost: 18, desc: 'Restore +1 Integrity bar immediately.' }
];

export const DUEL_BONUSES = {
  tank_patch: {
    id: 'tank_patch',
    name: 'SUB-HARMONIC PATCH',
    short: 'SUB-PATCH',
    desc: '+1 Max Integrity & +15% Shard drops for the entire Story run.'
  },
  cypher_steak: {
    id: 'cypher_steak',
    name: 'GOLD DUBPLATE',
    short: 'DUBPLATE',
    desc: '+20% Score multiplier & wider PERFECT window for the entire Story run.'
  }
};

export const DUEL_RIVALS = {
  tank: {
    id: 'tank',
    speaker: 'patch',
    name: 'PATCH-07',
    title: 'DECKHAND // HARDLINE 01',
    accent: '#00ff66',
    accent2: '#00ffff',
    bpm: 166,
    bars: 16,
    accuracy: 0.72,
    staticRate: 0.20,
    bonusId: 'tank_patch',
    seed: 'DUEL-PATCH-07',
    introLine: '"CHECK YOUR LEVELS, BONEHEAD. 166 BPM."',
    winLine: '"CLEAN CHOP! TAKE MY SUB-PATCH."',
    loseLine: '"CLIPPING IN THE RED, KLAX. RETRY!"'
  },
  cypher: {
    id: 'cypher',
    speaker: 'static',
    name: 'DJ STATIC',
    title: 'SIGNAL PIRATE // HARDLINE 02',
    accent: '#ff00aa',
    accent2: '#ffd700',
    bpm: 174,
    bars: 16,
    accuracy: 0.84,
    staticRate: 0.30,
    bonusId: 'cypher_steak',
    seed: 'DUEL-STATIC-99',
    introLine: '"HANDS OFF MY GOLD DUBPLATE, SKULL."',
    winLine: '"OKAY, YOU OWN THE AIRWAVES."',
    loseLine: '"BACK TO DEAD AIR, KLAX."'
  }
};

export const DIALOGUE_SCRIPTS = {
  patch_intro: {
    rivalId: 'patch',
    rivalName: 'PATCH-07',
    rivalTitle: 'TAPE DECKHAND // CHANNEL 01',
    accent: '#00ff66',
    lines: [
      { speaker: 'patch', name: 'PATCH-07', text: 'HOLD UP, KLAX. VEX LOCKED THE MAIN BUS. NO SIGNAL GETS PAST MY DECK.' },
      { speaker: 'klax',  name: 'KLAX',     text: 'TELL VEX HIS 1998 FIREWALL SOUNDS LIKE A BROKEN CASSETTE.' },
      { speaker: 'patch', name: 'PATCH-07', text: 'BIG TALK FOR A FLYING SKULL! MATCH MY BREAKS ON [A] [S] [D] (OR X/A/B)!' },
      { speaker: 'klax',  name: 'KLAX',     text: 'CRANK THE AMEN. IF I WIN, I AM TAKING THAT SUB-HARMONIC PATCH.' }
    ]
  },
  patch_win: {
    rivalId: 'patch',
    rivalName: 'PATCH-07',
    rivalTitle: 'TAPE DECKHAND // CHANNEL 01',
    accent: '#00ff66',
    lines: [
      { speaker: 'patch', name: 'PATCH-07', text: 'WOAH... ZERO DRIFT. NOT EVEN A SINGLE MISSED GHOST SNARE.' },
      { speaker: 'klax',  name: 'KLAX',     text: 'TOLD YOU. BONEHEAD-99 RUNS CRYSTAL TIGHT.' },
      { speaker: 'patch', name: 'PATCH-07', text: 'HERE — SUB-HARMONIC PATCH. +1 MAX INTEGRITY & EXTRA SHARDS. GO WRECK VEX!' }
    ]
  },
  static_intro: {
    rivalId: 'static',
    rivalName: 'DJ STATIC',
    rivalTitle: 'SIGNAL PIRATE // CHANNEL 02',
    accent: '#ff00aa',
    lines: [
      { speaker: 'static', name: 'DJ STATIC', text: 'WELL, WELL. THE SKULL THAT HIJACKED SECTOR 01.' },
      { speaker: 'klax',   name: 'KLAX',      text: 'YOUR TOWER IS NEXT, STATIC. I NEED CLEAR BANDWIDTH TO THE VAULT.' },
      { speaker: 'static', name: 'DJ STATIC', text: 'THEN STEAL MY GOLD DUBPLATE! WATCH OUT FOR MY BLUE STATIC JAMMERS.' },
      { speaker: 'klax',   name: 'KLAX',      text: 'CHOMP THEM ON-BEAT AND I SEND THEM RIGHT BACK.' }
    ]
  },
  static_win: {
    rivalId: 'static',
    rivalName: 'DJ STATIC',
    rivalTitle: 'SIGNAL PIRATE // CHANNEL 02',
    accent: '#ff00aa',
    lines: [
      { speaker: 'static', name: 'DJ STATIC', text: 'STATIC... OVERLOADED... MY BEAUTIFUL DUBPLATE!' },
      { speaker: 'klax',   name: 'KLAX',      text: 'SOUNDS WAY CLEANER ON MY DECK. +20% SCORE LOCKED IN.' },
      { speaker: 'static', name: 'DJ STATIC', text: 'WARDEN VEX IS WAITING AT THE CITADEL. DO NOT DROP THE TEMPO.' }
    ]
  },
  vex_intro: {
    rivalId: 'vex',
    rivalName: 'WARDEN VEX',
    rivalTitle: 'BROADCAST KING // THE VAULT',
    accent: '#ff2244',
    lines: [
      { speaker: 'vex',  name: 'WARDEN VEX', text: 'KLAX. UNIT BONEHEAD-99. YOUR PIRATE SIGNAL ENDS HERE.' },
      { speaker: 'klax', name: 'KLAX',       text: 'YOU KEPT 90S JUNGLE LOCKED IN A DUSTY SERVER FOR TWENTY YEARS, VEX.' },
      { speaker: 'vex',  name: 'WARDEN VEX', text: 'EAT THE CRIMSON CHIPS TO BREAK MY SHIELD. DODGE MY BLUE JAMMERS.' },
      { speaker: 'klax', name: 'KLAX',       text: 'TONIGHT THE WHOLE CITY HEARS THE BREAKBEAT. ROLL TAPE!' }
    ]
  }
};

export const CHEER_WORDS = ['CRUNCH!!', 'PERFECT!!', 'SICK!!', 'ON BEAT!!', 'JUNGLE!!', 'GROOVE!!', 'CHORD!!'];

export const STEM_COLORS = {
  lead:  '#00ffff',
  bass:  '#ff00cc',
  brass: '#ffd700',
  drum:  '#ff8800',
  boss:  '#ff2244'
};