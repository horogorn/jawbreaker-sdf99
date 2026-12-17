# HANDOFF.md — JAWBREAKER // SDF-99

Living handoff between Google AI Studio and the coding/design team. This file is the source of truth for **what the repo does today**, **what is locked and ready to build**, and **what to do next**. Operating rules are in [`AGENTS.md`](AGENTS.md).

Repository: [horogorn/jawbreaker-sdf99](https://github.com/horogorn/jawbreaker-sdf99). Owner: [@horogorn](https://github.com/horogorn).

Read this file at the start of every session. At the end of a milestone, append a Session Log entry and rewrite **Next Up** in the same pull request.

---

## Current State (as of 17 Dec 2026)

### Git and pull requests

- Default branch is **`master`**. There is no `main` branch.
- `master` HEAD: `7e99c79893889d6964cd9657dd6db74906719e58` (6 Dec 2026) — "Gameplay Highway, Music Engine v3.0 & Story Mode Update".
- Commit before that: `c56a9fd61716c5d8e54efc4e02c2ef24aca63713` (2 Dec 2026) — "Jawbreaker v1.0" (ghost-stem unmuting, approach reticle, hit-stop, Music Engine v2.5).
- Module split that this tree still sits on: `8e2d2a10b77f83e13471294b9763184c140b74bd` (2 Dec 2026) — "refactor(core): complete Phase 1 ES module split".
- Remote branches on 17 Dec 2026: `master`, and `feature/stage-teaching-order-v1` (not merged).
- GitHub pull requests **before this docs PR**: none. Zero open, zero merged, zero closed.

### Unmerged teaching-order branch (not the baseline)

`origin/feature/stage-teaching-order-v1` is 3 commits ahead of `master`. Tip: `5fadb4eafbb3e0e74bc279098e2c4ded32d978e3` (10 Dec 2026, message "v1.1"). Parents: `aa77b67` (center-chomp registration fix) and `05289c9` (first teaching-order implementation). **No pull request exists for it.** Do not merge it unless the owner says so.

That branch is a first pass, not an accepted build:

- It adds `src/gameplay/teachingCharts.js`, three story nodes (`TEACH_HANDS`, `TEACH_HEAD`, `TEACH_HAZARDS`) before `S1_N1`, W/S/X absolute row keys, whiff lock, row-exact mine damage, side-mine damage, chart-anchored holds, no-fail segments, and HUD row guides.
- Stage 2 practice on that branch is **three different progressive reps** (`practiceReps` in `teachingCharts.js`). The locked spec repeats **one** 4-bar pattern three times. See the locked chart below.
- The tip commit's own notes say the acceptance suite and the FPS / input-latency check were not run. The `audioEngine.js` import versus `audioengine.js` filename mismatch was left in place.
- `master` does not contain any of that code. Treat `master` as what is shipping until a reviewed PR lands.

### What `master` implements and runs

Verified by reading the tree at `7e99c79`, not the older design docs.

- **Boot.** `index.html` is a DOM shell (canvases, HUD, overlays). `<script type="module" src="./src/main.js">` starts the game. `src/main.js` creates the renderer, audio, combat, menu, and a `requestAnimationFrame` loop. `dt` is clamped to 0.05 s.
- **Rendering.** WebGL2, no antialias, two passes. Pass 1 raymarches into an FBO (`RAYMARCH_FRAG_SRC`). Pass 2 dithers, scanlines, reactive tears, chromatic aberration, beat pulse, damage flash, and shake (`POST_FRAG_SRC`). Internal resolutions cycle **224×140 → 160×100 → 320×200** (nearest-filter upscale). No device-pixel-ratio scaling and no background dim slider yet.
- **Camera and rig.** Over-the-shoulder highway camera (`ro` / `ta` / `fov` above). The drawn rig is a skull plus two hands and optional cosmetics (shades, halo, horns, grillz). Spine and ribcage are **not** in `skeleton.glsl.js`. `physics.js` still integrates `spinePos` / `ribPos` and uses them to place the hands. Skull X stays 0. Three center rows. Five neon runways: left magenta `x=-0.78`, top cyan `y=+0.34`, mid lime `y=0`, bottom violet `y=-0.34`, right orange `x=+0.78`. Strike plane `z = 0.85`.
- **Play modes.** Start menu: Story Mode, Marathon Mode, Armory, High Scores, How To Play, daily-or-random seed toggle. Story map is Sector 01 only, six nodes (`storyMap.js`). Marathon is endless seeded waves. Wave 3 / story node `S1_N6` is the Morpheus boss. Boss phase 2 starts at 50% HP.
- **Charting on `master` is procedural.** `AudioEngine.generateFromSeed` builds a 16-bar / 64-beat chart (INTRO 0–1, VERSE 2–5, BUILD 6–7, CHORUS 8–13, FINALE 14–15) from one of six genre archetypes. `spawner.js` spawns targets 4 beats early so they cross `z = 0.85` on the beat (`z0 = -14.5`). There is no authored chart module and no `.chart` importer.
- **Judgement.** Center bite: same row, `|z - headZ| < 1.50`, `|dy| < 0.28`, `dxy < 0.80` (widened by overclock / reach / phalanges). PERFECT when `AudioEngine.getBeatInfo().distFromBeat <= 0.18` (0.24 with the redpill artifact). That distance is the **global beat grid**, not the note's own arrival time. Hands: 0.16 s slap, 0.18 s cooldown, hit if `|z - 0.85| < 1.55`. A miss past `z > 2.0` increments a streak; 3 misses cost 1 HP ("SIGNAL LOST"). HP starts at 3. Stars: 3 at accuracy ≥ 92% and perfect ratio ≥ 0.55; 2 at accuracy ≥ 75% (`computeSongRating`).
- **Holds.** A lead note with `holdLen > 0.25` world units starts a hold. Duration counts down from the **press**, not from a chart tail. Release at `holdLen <= 0.45` is "STREAM CRUNCH"; earlier is "EARLY RELEASE". Space keyup and pointer-up both release the hold.
- **Audio.** Procedural only. Six archetypes (SHONEN ANTHEM 132–144, CYBER-NOIR JAZZ 112–124, DARK SEINEN DRAMA 118–132, BITTERSWEET ED 96–108, HYPER-CYBER OP 138–148, TOKYO MATH-ROCK 126–138). Lookahead scheduler (`update` schedules while `nextNoteTime < currentTime + 0.11`). Per-stem gain/filter buses: a hit calls `boostStem`, a miss calls `muffleStem` for about 2 beats. Master compressor, waveshaper bass, drum kit, inhale vibrato, boss ostinato, drum-dropout hook, `pause`/`resume` via `AudioContext.suspend`/`resume`, countdown ticks. `[REC]` taps `compressor → mediaDest`.
- **Meta.** Bits, 4 SDF cosmetics, 4 artifacts, top-8 leaderboard, per-node stars and clears. Shop offers 1 purchase on a story shop node. Between-wave marathon shop exists.
- **Pause.** Esc pauses and suspends audio. Resume and song start use a 3 second 3-2-1 countdown. Restart is `[R]` **while paused**, not a one-key restart during play. Clip recorder writes a **WebM** (MediaRecorder, 60 FPS canvas capture, 30 s cap), not MP4.

### What is still prototype or unbuilt

- Stage Teaching Order v1 (locked, not on `master`).
- The 8 web-demo rhythm QoL features listed in `AGENTS.md`. Partial pieces that already exist and must not be thrown away: Esc pause, 3-2-1 countdown on start/resume, global `SFX:OFF`, paused-only restart, stem-colored approach reticle, ghost-stem muffling.
- Art-locked visual restyle, grayscale silhouette pass, 0–100% dim slider, adaptive DPR.
- Authored demo tracks and a composed boss stem. Today's songs are seeded arrangements, not fixed stem tracks.
- Clone Hero `.chart` import and a Center Head chord sanitizer.
- MP4 export (WebCodecs + `mp4-muxer`) and shareable seed scorecards.
- Electron, Steamworks, achievements, cloud saves. Not open.
- Older roadmap items that are not the current priority: Fever Mode, 1-bit announcer, Agent Swarm, Sentinel, Architect, 2D Hardline Duels, Sectors 02–04, cutscenes. They remain in `docs/master_roadmap_2d_story_duel_design.md` and are not scheduled by this handoff.

### Known issues on `master` (flag, do not silently "clean up" outside the task)

1. **Case-sensitive import break.** Every `AudioEngine` import uses `audioEngine.js`. The file is `src/audio/audioengine.js`. This fails on Linux and other case-sensitive hosts. Fix only when the owner asks. Until then, local macOS/Windows checkouts can hide it.
2. **Adjacent-row mines still hit.** A mine past `z > 2.0` damages when `dxy < 0.55`. Row spacing is 0.34, so an adjacent row is inside that radius. A mid-row mine cannot be dodged. Side-lane mines that are ignored do nothing, because the head is at `x = 0`. The locked teaching spec replaces this with row-exact center damage and −1 HP for an unparried side mine outside no-fail segments.
3. **`docs/master_roadmap_2d_story_duel_design.md` and `docs/playtest_critique_polish_plan.md` are older than `7e99c79`.** They still describe a single-file page, a 3/4 puppet camera, a drawn spine/ribcage, and (in the roadmap) "Electron/Tauri". Several playtest items (ghost stems, reticle, hit-stop) are already in the code. Binding rules are `AGENTS.md` and this file: desktop packaging is Electron with `steamworks.js` or GemShell, and Tauri is disallowed.
4. **`SOFT_RAILS` is dead data.** Nothing outside `constants.js` reads it.

---

## Codebase Architecture and File Map

### How a frame fits together

```
index.html
  └─ src/main.js          screens, input, countdown, rAF loop
       ├─ core/           constants, seeded RNG, mutable state G, localStorage META
       ├─ audio/audioengine.js
       │     lookahead scheduler → onBeat(beatNum) → gameplay/spawner.js
       ├─ gameplay/physics.js    spring head / hands; returns simDt (0 during hit-stop)
       ├─ gameplay/combat.js     bite, hand slap, holds, misses, boss HP
       ├─ render/glRenderer.js   upload uniforms, pass 1 FBO, pass 2 screen
       └─ ui/                    HUD, 240×160 menu, shop, armory, map, WebM recorder, rain wipe
```

`G` (`src/core/state.js`) is the only runtime store. `META` (`src/core/storage.js`) is the only persisted store. Modules mutate `G` directly. `main.js` is the only place that should register DOM listeners and `AudioEngine.setOnBeat`.

### Every file

| Path | Role |
| --- | --- |
| `index.html` | DOM shell, HUD, overlays, module entry. 214 lines. |
| `styles/arcade.css` | CRT/terminal CSS, z-index stack, `border-radius: 0`. |
| `AGENTS.md` | Guardrails for assistants. |
| `HANDOFF.md` | This file. |
| `README.md` | Short public pointer. |
| `docs/master_roadmap_2d_story_duel_design.md` | Older 6-phase design doc (story, 2D duels, future bosses). Stale where it disagrees with `AGENTS.md`. |
| `docs/playtest_critique_polish_plan.md` | Older playtest notes. Items 1–3 are largely already in `c56a9fd`. |
| `src/main.js` | Boot, screen router, story/marathon flow, input, 60 FPS loop. |
| `src/core/constants.js` | `RES_PRESETS`, catalogs, `HEAD_ROWS`, `LANE_SLOTS`, `RUN_UPGRADES`, `META` defaults. |
| `src/core/rng.js` | `cyrb128`, `mulberry32`, `getDailySeedString` → `DAILY-YYYY-MM-DD`. |
| `src/core/state.js` | `G` and `computeSongRating`. |
| `src/core/storage.js` | Load/save `jawbreaker_sdf99_meta_v1` with default merge. |
| `src/audio/audioengine.js` | Seeded chiptune engine, SFX, beat clock, `mediaDest`. |
| `src/render/glRenderer.js` | WebGL2 context, FBO, uniform upload, camera basis, resolution cycle. |
| `src/render/shaders/vert.glsl.js` | Fullscreen triangle, `#version 300 es`. |
| `src/render/shaders/sdfCommon.glsl.js` | `rot2D`, `smin`, `smax`, `sdEllipsoid`, `sdCapsule`, `sdTorus`, `sdBox`, `sdOctahedron`, `lsdPalette`. |
| `src/render/shaders/skeleton.glsl.js` | `mapSkeleton`. matId 1 bone, 2 teeth/grillz, 3 halo/rib-ring, 4 shades, 5 horns, 6 bite ring. |
| `src/render/shaders/bosses.glsl.js` | `mapBossMorpheus`. matId 12 skin, 13 shades, 14 coat, 15 teeth, 16 palm cores, 17 data halo. |
| `src/render/shaders/raymarch.glsl.js` | Assembles pass 1: tunnel, 5 runways, `mapWorld` (max 10 targets), skeleton, boss. |
| `src/render/shaders/post.glsl.js` | Pass 2. Bayer 4×4, 5 levels per channel, scanlines, tears, shake. |
| `src/gameplay/physics.js` | Springs, jaw, hand slaps, boss hover. Hit-stop zeroes `simDt`. |
| `src/gameplay/spawner.js` | Beat-synced spawns from `AudioEngine.getBeatChart()`. |
| `src/gameplay/combat.js` | `triggerBite`, `releaseBite`, `triggerHandHit`, `updateTargets`, damage. |
| `src/gameplay/storyMap.js` | Six Sector 01 nodes and unlock-by-previous-clear. |
| `src/ui/hud.js` | Score/HP/stems, boss bar, beat rail, shrinking reticle, pop text. |
| `src/ui/menu2d.js` | 240×160 menu canvas. |
| `src/ui/transition.js` | 160×100 Matrix rain wipe. Callback at mid-wipe. |
| `src/ui/shop.js` | Between-wave and story-shop offers. |
| `src/ui/armory.js` | Meta shop and top-8 leaderboard. |
| `src/ui/storyMapUi.js` | DOS map render. Enter/Space select a focused node only. |
| `src/ui/recorder.js` | WebM `[REC]` / `V`. |

z-index (from `arcade.css`): `#gl-canvas` 1, HUD 10, relics/boss bar 11–12, reticle/bracket 13–14, `#fx-layer` 15, `#menu-canvas` 20, `#menu-ui` 25, countdown 28, `.overlay` 30, `.corner-strip` 40, `#trans-canvas` 60, `#fallback-msg` 99.

### Rendering contract

Pass 1 uniforms registered in `glRenderer.js`: `uRes`, `uTime`, `uMode`, `uHeadPos`, `uHeadRot`, `uJawAngle`, `uBeatPulse`, `uShockTime`, `uBiteCam`, `uHandL`, `uHandR`, `uSlapFlash`, `uHandCurl`, `uHandTilt`, `uHasHands`, `uHasRibRing`, `uCosShades`, `uCosHalo`, `uCosHorns`, `uCosGrillz`, `uTargets`, `uTargetMeta`, `uBossActive`, `uBossPos`, `uBossHandL`, `uBossHandR`, `uBossFlash`, `uBossPhase2`.

`uTargets[i] = (x, y, z, type)`. `type == 0` is empty.

| type | What it is | Lane on `master` |
| --- | --- | --- |
| 1 | Lead orb, or a hold ribbon when `uTargetMeta.z` (hold length) is large | Center row from melody degree |
| 2 | Gold brass prism. `hp` 2 unless PERFECT or the titanium upgrade | Center mid |
| 3 | Red spiked mine | Center, random row, in BUILD/CHORUS |
| 4 | Morpheus red pill. Bite on beat to damage the boss | Center |
| 5 | Morpheus blue pill. Biting it deals "BACK TO SLEEP..." | Center or a side during the boss |
| 6 | Bass block | Left |
| 7 | Drum ring | Right |

`uTargetMeta[i] = (scale, strikeFlash, holdLen, 0)`.

`uMode` 0 is LSD, 1 is Matrix (`T` toggles, sets a short glitch).

### Audio contract

- `secPer16 = 60 / (bpm * 4)`. `getBeatInfo()` returns `{ phase, distFromBeat, bpm }` with `distFromBeat` in `[0, 0.5]`.
- `spawnTarget` sets `vz = (0.85 - z0) / (travelBeats * secPerBeat) * slowMult`. `slowMult` is 0.85 when the chrono artifact is equipped.
- Signal chain: stem buses and SFX → `master` → compressor → `ctx.destination`, and compressor → `mediaDest`.
- Genre, BPM, and the beat chart are pure functions of `runRng` after `generateFromSeed`. Daily seed is `DAILY-YYYY-MM-DD`.

### Input on `master` (this changes when Teaching Order lands)

Handled in `src/main.js` with `e.code`, except shop keys which use `e.key`. Ignored while an `INPUT` is focused.

| Input | `master` behavior |
| --- | --- |
| `W` / `ArrowUp` | Step one row up (index + 1, clamp 0–2). Does not bite. |
| `S` / `ArrowDown` | Step one row down. |
| `Space` | Bite. Keyup releases a hold. Repeat ignored. |
| Pointer up | Also releases a hold. |
| `A` / left click | Left-hand slap. |
| `D` / right click | Right-hand slap. |
| `Esc` | Close a non-pause overlay, or pause / resume play. |
| `R` while paused | Restart the current wave. |
| `M` while paused | Main menu. |
| `T`, `V` | LSD/Matrix, record. |
| `1` `2` `3` `R` `Enter` on the shop | Buy, reroll, continue. |

Row index 0 is bottom (`#b44dff`), 1 is mid (`#d4ff00`), 2 is top (`#00ffff`).

### How to run and test

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`. Then `node --check` on touched JS. Confirm `#fallback-msg` stays hidden. For render or timing changes, confirm a steady frame rate and that a key press shows up on the skull or jaw within one frame at 60 FPS.

There is no automated test suite.

---

## Locked Spec Ready to Build

**Stage Teaching Order v1 is locked (10 Dec 2026) and ready to implement.** The spec and its engineer brief are **not in this repository**. They are held outside the repo. This section is the repo copy of what is locked. If a future edit of the external spec disagrees with this section, the owner updates this section in a PR before implementation follows the new text.

Build it on a new branch from current `master` (or continue `feature/stage-teaching-order-v1` only after reconciling the Stage 2 chart drift below) and open a PR. Do not merge it.

### Locked decisions

1. **Three teaching stages, fixed tempo, 4/4, authored.** Hands 96 BPM, Center Head 100 BPM, Chomp-Holds & Hazard Parries 104 BPM. Cap for stages 1–3 is 108. No seeded chart and no tempo drift.
2. **Same shape each stage.** Intro (no-fail, one input at a time) → Practice (no-fail, repeated pattern) → Test (HP live). Countdown is the existing 3 seconds. No-fail means `G.hp` stays 3; a hit that would damage shows a red flash and `HIT (NO PENALTY)`. Misses still count.
3. **Controls.** `W` = top row (index 2), `S` = mid (index 1), `X` = bottom (index 0). A press snaps to that row and bites in one action. Holding the key sustains a Chomp-Hold. Releasing that key ends it. A press on a row whose catch zone contains only hazards snaps and does not bite. `A` / left click = left hand. `D` / right click = right hand. Mouse hands stay as they are. `Space`, `ArrowUp`, and `ArrowDown` do nothing in play. Bind with `e.code`. Shop keys, Esc, `T`, and `V` stay.
4. **Press order.** Guard (`play`, not paused, countdown ≤ 0, `e.repeat` false). If a hold is active, grade the release, then continue. Set the target row. Candidates: center column, pressed row, not reflected, `|z - 0.85| < 1.50` (the strike plane, not the live head Z). Empty → whiff (lunge, jaw snap, 0.18 s bite lock; snaps during the lock do not bite). Hazard-only (types 3 and 5) → dodge-move (snap only, no lock, hazard stays). Otherwise bite the non-hazard with the smallest `|dz|`. Two row keys in one frame each resolve in event order; the skull ends on the last row.
5. **Mines.** At `z = 2.0` a center mine hurts only when the skull's **row index** equals the mine's row. A side-lane mine that crosses unparried costs 1 HP outside no-fail. A hand slap within `|z - 0.85| < 1.55` reflects it; on-beat (`≤ 0.18` beat) is PARRY with combo +1.
6. **Holds anchor to the chart tail** (note beat + hold beats). A late press shortens the hold. Release with `≤ 0.117` beat left is STREAM CRUNCH. Earlier is EARLY RELEASE (no combo reset, no HP loss). The `dxy > 1.05` auto-drop goes away. Pointer-up no longer releases a hold.
7. **PERFECT stays on the global beat grid.** Teaching charts use whole beats only, so PERFECT is reachable. No separate GOOD window.
8. **Pass.** HP ≥ 1 and ≥ 75% of notes hit. Stages 1 and 2: ≥ 23/30 (22/30 fails). Stage 3: ≥ 9/12 notes and ≥ 8/10 hazards (7 side parries + 3 center move-offs). Unlimited retries. `[RETRY TEST]` restarts at the test. `[PRACTICE AGAIN]` loops practice. No skip and no HP assist.
9. **Practice reps.** Stages 1 and 2: 3 reps of the same 4-bar pattern. Stage 3: 2 reps per act. Show `REP n/N`.
10. **Charts are plain JS modules**, one per teaching stage. Not JSON, not `.chart`.
11. **Teaching nodes are inserted before `S1_N1`.** Do not rename `S1_N1`…`S1_N6` (`META.clearedNodes` and `nodeStars` use those ids). The first teaching node becomes the start node because unlock is "previous node cleared".
12. **Artifacts and run upgrades are ignored** on teaching nodes, so windows stay at the base values above.
13. **Blue Pill counts as a hazard** for the mine-only snap rule.
14. **How To Play** on `master` still says W/S, arrows, and Space (`index.html` controls block). New text: `[W]` top, `[S]` mid, `[X]` bottom — press to snap and bite, hold to the tail. `[A]` or left click is the left hand. `[D]` or right click is the right hand. `[ESC]` pauses.

### Chart notation

Bars use four beat slots. `.` rest. `L`/`R` hand notes. `B`/`M`/`T` bottom/mid/top. `L!`/`R!` side mines. `B!`/`M!`/`T!` center mines. `M~2` is a 2.0-beat mid hold (`-` is a beat covered by the hold). `+` joins events on the same beat. Travel stays 4 beats, `z0 = -14.5`.

### Stage 1 — HANDS (96 BPM, 24 bars, 60.0 s, 74 notes)

Hands only. Skull stays on mid. No center notes.

Intro bars 1–4 (no-fail), 8 notes:

```
L . L . | L . L . | R . R . | R . R .
```

Practice bars 5–16 (no-fail): 3 reps, 12 notes each, 36 total:

```
L . R . | R . L . | L L R R | L R L R
```

Test bars 17–24 (HP live), 30 notes (15 L, 15 R):

```
L R L R | L L R R | R L L R | R R L L | L R . L | R L . R | L L R R | L R L R
```

Pass ≥ 23/30. With the 3 s countdown the stage is 63 s ± 1 s. No two notes on the same beat. Same-lane gap ≥ 1 beat.

### Stage 2 — CENTER HEAD (100 BPM, 26 bars, 62.4 s, 78 notes)

Intro bars 1–6, 12 notes, 4 per row, mid first:

```
M . M . | M . M . | B . B . | B . B . | T . T . | T . T .
```

Practice bars 7–18: **the same** 4-bar pattern, 3 times (12 notes per rep). This is the locked pattern. The unmerged branch's three progressive `practiceReps` are not this pattern and need to be replaced or reconciled before that branch can be called done.

```
M . T . | M . B . | T T B B | B M T M
```

Test bars 19–26, 26 center notes + 4 hand notes:

```
M T M B | T T B B | B M T M | T . B . | M L T R | B R M L | T B T B | B M T M
```

No hazards, no holds. No center event shares a beat with a hand event.

### Stage 3 — CHOMP-HOLDS & HAZARD PARRIES (104 BPM, 34 bars, 78.5 s)

One stage, two acts. Act A holds, Act B hazards.

Act A intro bars 1–4, four 2.0-beat holds:

```
M~2 - . . | M~2 - . . | T~2 - . . | B~2 - . .
```

Act A practice bars 5–12, 2 reps. Each rep is 4 holds + 4 taps:

```
M~2 - . T | T~2 - . M | B~1.5 - . M | M~2 - . B
```

Act B intro bars 13–18. 4 side mines, 2 center mines, 4 taps:

```
L! . . . | R! . . . | . L! . . | . . R! . | M . M!+T . | T . T!+B .
```

Act B practice bars 19–26, 2 reps. Each rep: 3 side mines, 2 center mines, 4 taps, 2 hand notes:

```
L! . R . | R! . L . | M . M!+T . | T . T!+B L!
```

Test bars 27–34. 4 holds, 8 taps, 7 side mines, 3 center mines:

```
M~2 - . L! | T . T!+B . | B~2 R! . . | M . M!+T L! | T~2 - . R! | B . B!+M L! | M~2 R! . T | T . . R!
```

### Acceptance checks to list in the implementation PR

Controls: AC-C1 row press at `|dz| = 0.2` sets `G.headRow` the same frame, consumes the note, leaves HP, head Z velocity −8.5. AC-C2 one press from top to bottom both moves and bites. AC-C3 a second press on the occupied row bites again. AC-C4 mine-only press does not bite or cost HP. AC-C5 mine + note on the same row bites the note and leaves the mine. AC-C6 mine crossing damages only the matching row, including "adjacent row is safe". AC-C7 hold starts on a type-1 note with `holdLen > 0.25` and ends on that row key's keyup. AC-C8 a new row press mid-hold grades the hold, then resolves on the new row. AC-C9 holding a row key for 2 s bites once. AC-C10 two row keys in one frame resolve in order. AC-C11 whiff locks bites for 0.18 s (a press at +0.10 s snaps only; a press at +0.20 s bites). AC-C12 hand timing and cooldown unchanged; row and hand actions overlap. AC-C13 row keys do nothing while paused or during countdown; a key held across pause does not resume the hold. AC-C14 W/S/X are absolute rows, not steps. AC-C15 arrows and Space do nothing in play. AC-C16 A/D and mouse clicks keep current hand behavior.

Stage 1: AC-1.1 counts 8 / 36 / 30, zero center notes, zero types 1–5, bars 4/12/8, BPM 96. AC-1.2 no input through bar 16 leaves HP 3 and `songMisses` 44. AC-1.3 a no-input test ends at the 9th consecutive miss. AC-1.4 slap at +100 ms is PERFECT; +125 ms is GRAZE and still a hit. AC-1.5 23/30 passes; 22/30 fails with both retry buttons. AC-1.6 same-lane gap ≥ 1 beat and no shared beats. AC-1.7 length with countdown is 63 s ± 1 s.

Stage 2: AC-2.1 counts 12 / 36 / 30 (26 center + 4 hand), zero hazards, zero holds, BPM 100, bars 6/12/8. AC-2.2 rows match letters and `CENTER_ROW_COLORS`. AC-2.3 the listed control checks pass. AC-2.4 no input through bar 18 leaves HP 3 and `songMisses` 48. AC-2.5 a wrong-row intro press costs no HP and starts the whiff lock. AC-2.6 23/30 passes; 22/30 fails. AC-2.7 no shared center/hand beat.

Stage 3: AC-3.1 the totals in the chart section, 34 bars, BPM 104. AC-3.2 hold to the tail, or release 0.10 beat early, is STREAM CRUNCH; release 0.50 beat early is EARLY RELEASE with combo and HP unchanged. AC-3.3 a bite 0.3 beat late still ends at the chart tail. AC-3.4 side-mine slap at ±0.16 beat is PARRY + combo; ±0.30 reflects with no combo; ±0.45 misses and, in the test, costs 1 HP at `z = 2.0`. AC-3.5 same as AC-C6. AC-3.6 mine-only press changes the row, keeps the mine, does not lunge, does not lock. AC-3.7 debug spawn of note + mine on one row bites the note only. AC-3.8 9/12 notes and 8/10 hazards passes; 8/12 or 7/10 fails. AC-3.9 no input through bar 26 leaves HP 3. AC-3.10 chart lint: no center event inside a hold's `[start, tail + 1 beat)`, no same-lane note/mine pair under 1 beat.

Also: the three teaching nodes sit before `S1_N1`, old node ids still load saved progress, artifacts and upgrades do nothing on those nodes, and How To Play shows W/S/X and A/D with no Space or arrow controls.

### Touchpoints (no code in this PR)

`src/main.js` input, `src/gameplay/combat.js` (`triggerBite`, `releaseBite`, `updateTargets`), `src/gameplay/spawner.js` (authored path beside the seeded chart), new `src/gameplay/teachingCharts.js` (or one module per chart), `src/gameplay/storyMap.js`, `src/core/state.js`, `src/core/constants.js` (key map), `src/ui/hud.js`, `index.html` How To Play. `physics.js` and `audioengine.js` should not need rule changes. `audioengine.js` keeps the global beat grid.

### Open question (does not block the build)

Whether these three stages count as demo tracks 1–3 of the 3–5 track web demo was left undecided when the spec was locked. The tracklist spec has to answer it. Implementation of the three stages does not wait on that answer.

### Music

One fixed tempo per stage, section boundaries on the bars above, bass stem = left hand, drum stem = right hand, lead pitch bands = rows (degrees 0–2 bottom, 3–5 mid, 6+ top). Mines get a short in-key dissonant stab on the arrival beat. Exact stem layers are a later spec. Do not rework the procedural generator beyond what these charts need.

---

## Prioritized Backlog

Older roadmap phase numbers are not this list. The modular split (that doc's Phase 1) is already on `master`.

### Phase 1 — Restyle and core demo (Dec 2026–Jan 2027)

1. **Implement Stage Teaching Order v1.** Spec above is locked and ready. Tracklist and the boss-track spec come next. The open "are these demo tracks 1–3?" question does not block this item.
2. **Eight mandatory rhythm QoL features in the web demo.** (1) separate audio and visual ms offsets, (2) scroll-speed multiplier, (3) section Practice Mode — the teaching no-fail machinery should be the same code path, (4) full keyboard preset plus mouse-hybrid controls, (5) trimmed low-latency hitsounds with volume and mute, (6) one-key instant restart, (7) live hit-error bar and a post-song timing graph, (8) lockstep pause with 3-2-1-Go. Esc pause and the 3-2-1 countdown already exist; the rest of lockstep pause still has to match the QoL spec when it is written.
3. **Stylized 3D/SDF restyle.** Grayscale-readable note silhouettes, 0–100% background dim slider, adaptive WebGL2 DPR/resolution scaling aimed at 60–120 FPS. Final visuals wait on an art-direction lock. Dimming and adaptive DPR can be plumbed before that lock. No Steam Coming Soon page until the restyle is locked. The current CRT/DOS look is not the store art.
4. **Wire 3–5 demo tracks plus 1 boss track** once the stems and charts exist. Loopable original stems. Streamer-safe. No Content ID.

### Phase 2 — Web launch and Gate 1 (Jan–Feb 2027, itch.io and Newgrounds free web demo)

5. **Local Clone Hero `.chart` importer** (drag-and-drop or a local folder) plus a Center Head chord sanitizer. Never host, bundle, upload, or cloud-sync user audio or user charts.
6. **`[REC]` MP4 clip exporter** (WebCodecs + `mp4-muxer`) and shareable seed scorecards. Today's recorder is WebM via `MediaRecorder` in `src/ui/recorder.js`.

### Phase 3 and later — only when the owner explicitly opens them

7. **Electron desktop packaging** with `steamworks.js` or GemShell. Tauri is disallowed. Steamworks, achievements, and Steam Cloud saves that exclude custom charts. Aimed at Steam Rhythm Fest (Mar 2027), Next Fest (Jun 2027), and 1.0 (Jul–Nov 2027). Do not start this phase from a coding session unless the owner has opened it.

---

## Repo-Based Exchange Protocol

Google AI Studio and the coding team talk through this repository. Chat transcripts are not the source of truth. If `HANDOFF.md` and a chat disagree, `HANDOFF.md` wins until a PR changes it.

### Starting a Google AI Studio session

Attach or paste only:

1. `AGENTS.md`
2. `HANDOFF.md`
3. The source files for the task. For Teaching Order v1 that set is: `src/main.js`, `src/gameplay/combat.js`, `src/gameplay/spawner.js`, `src/gameplay/physics.js`, `src/gameplay/storyMap.js`, `src/core/state.js`, `src/core/constants.js`, `src/ui/hud.js`, `index.html`. Add `src/audio/audioengine.js` only if the task touches timing or music. Do not paste the whole tree, `docs/master_roadmap_2d_story_duel_design.md`, or shader files unless the task changes them.

Tell the session which **Next Up** item it is allowed to do, and that it must not merge.

### How Google AI Studio returns work

Return either a unified diff or the complete updated files, plus the edited `HANDOFF.md` sections:

- **Session Log / Latest Changes** — one new entry (template below).
- **Next Up** — rewrite it to the single next task.

Do not return a parallel status file. Do not include secrets, private mail, or internal links.

### How the team integrates it

1. Owner or coding agent creates a branch from `master` (`feat/…` or `docs/…`).
2. Apply the returned diff. Re-read the touched files against `HANDOFF.md` so a stale studio context cannot overwrite newer `master` work.
3. Run the verification list in `AGENTS.md`.
4. Commit `HANDOFF.md` in the same commit as the milestone, or in a commit on that same branch before the PR opens.
5. Open a pull request against `master`. The owner merges. Nobody else merges, force-pushes, deletes the branch, or deploys.

### Session Log entry template

```
### YYYY-MM-DD — short title
- Author/Tool: Google AI Studio | coding agent | @horogorn
- Branch/PR: branch name and pull request link
- What Changed: systems and files, in a few lines
- Verified Checks: node --check, local HTTP console, FPS/latency if relevant, acceptance ids pass/fail
- Open Issues: bugs left on purpose, spec questions
- Next Task: one task, matching Next Up
```

---

## Session Log / Latest Changes

### 2026-12-17 — Repo handoff for Google AI Studio
- Author/Tool: coding agent
- Branch/PR: [`docs/handoff`](https://github.com/horogorn/jawbreaker-sdf99/pull/1) against `master` (not merged). Docs commit `36aaf65937f7c9ba7f2395f15bd09ca84908a0df`.
- What Changed: Replaced the stale `AGENTS.md` (it still described a single-file prototype and a 3/4 puppet camera) with current guardrails. Added this `HANDOFF.md`. Added `README.md`, which did not exist, as a short pointer. No game code. The external Stage Teaching Order v1 spec was summarized here and was not committed.
- Verified Checks: Diff is documentation only. The external spec files were not added. Privacy read of the three files. `git diff --check`. Game code was not run because it was not modified.
- Open Issues: Teaching Order is locked and unbuilt on `master`. `feature/stage-teaching-order-v1` (`5fadb4e`) is an unmerged first pass whose Stage 2 practice chart does not match the locked repeated pattern, and whose acceptance/FPS checks were not recorded as run. `audioEngine.js` vs `audioengine.js` import case is still broken on case-sensitive hosts.
- Next Task: Implement Stage Teaching Order v1 from the locked section above, on a PR against `master`, and reconcile or replace the unmerged branch.

---

## Next Up

Implement **Stage Teaching Order v1** on a branch from `master`, using the locked section in this file as the spec. Open a pull request. Do not merge. Reconcile `feature/stage-teaching-order-v1` rather than stacking a second divergent chart. First code task inside that work: W/S/X absolute row press (snap + bite), Space and arrows inert in play, then the plain-JS charts and the three teaching nodes.
