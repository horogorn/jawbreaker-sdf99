# AGENTS.md — AI Developer Guide for JAWBREAKER // SDF-99

This document is the authoritative technical reference and guardrail spec for AI coding agents modifying **JAWBREAKER // SDF-99**. Read this before editing `index.html`, refactoring into ES modules, or executing any phase of `roadmap_and_2d_duel_design.md`.

## 1. Project Identity & Core Constraints

**JAWBREAKER // SDF-99** is a zero-dependency, browser-based **WebGL2 raymarched 3D Signed Distance Field (SDF) rhythm-roguelike** with a psychedelic LSD / Matrix cyber-hologram aesthetic and a procedural Web Audio rock-chiptune engine.

### Non-Negotiable Invariants (DO NOT VIOLATE)

1. **Zero Runtime Dependencies:** No frameworks, no npm runtime packages, no external image/audio files, no CDN fonts. Everything (geometry, textures, dithering, music, SFX, UI) is procedurally generated in HTML/CSS/JS/GLSL.

2. **Stark 90s Arcade CRT / DOS ROM UI:**

   * **NEVER** use `border-radius`, `box-shadow`, `backdrop-filter`, soft gradients, or SaaS/glassmorphism styling. The global CSS enforces `border-radius: 0 !important; box-shadow: none !important;`.

   * Use high-contrast `#000` backgrounds, `2px` solid neon borders (`--c-main`, `--c-alt`, `--c-lime`, `--c-red`), uppercase monospace (`'Courier New', Courier, monospace`), and `image-rendering: pixelated`.

3. **Glitch Restraint:** At rest, keep the image clean and readable—only a subtle `1px` RGB chromatic aberration fringe and light CRT scanlines. Heavy horizontal scanline tears (`G.glitch`) must remain **reactive** (triggered only on bites, damage, mode toggles, or boss phase shifts), never constant visual noise.

4. **In-Tune Musical Feedback:** All gameplay crunches, UI clicks, and cheers are synthesized in `AudioEngine` and **locked to the active run's procedural scale and chord progression**. Do not add untuned harsh beeps.

5. **Frustum-Safe 3/4 Puppeteer Camera:** The skull (`headPos`) is clamped to $X \in [-0.88, 0.88]$, $Y \in [-0.48, 0.48]$ around the 5 `SOFT_RAILS` so that wide jaw hinges, Oni Horns, and Cyber Halo never clip out of frame. Do not alter `ro`, `ta`, or `fov` in `RAYMARCH_FRAG_SRC` without re-verifying all 5 rail extremes.

## 2. Current Prototype Map (Pre-Refactor)

### Current Files

* `index.html` — The complete playable single-file prototype (HTML + CSS + WebGL2 shaders + Web Audio + 2D pixel-art menu + game loop).

* `roadmap_and_2d_duel_design.md` — The 6-phase master roadmap, Grim Reaper story campaign, and 2D Pixel-Art Hardline Duel design spec.

* `AGENTS.md` — This file.

### Canvas & DOM Layering (`z-index` Stack)

| Element | `z-index` | Purpose | 
| ----- | ----- | ----- | 
| `#gl-canvas` | `1` | WebGL2 3D raymarched game ($160 \times 100$, $224 \times 140$, or $320 \times 200$ upscaled). | 
| `#hud` / `#active-relics` / `#boss-bar-wrap` | `10–12` | Edge-pinned arcade HUD, beat rail, active relics, boss HP bar. | 
| `#fx-layer` | `15` | Transient arcade exclamation pop-ups (`.pop-text`). | 
| `#menu-canvas` | `20` | Low-res $240 \times 160$ 2D pixel-art start menu (Morpheus shadow, hands, 3-bite logo eater). | 
| `#menu-ui` | `25` | Top bar (seed toggle, bits) and bottom controls/quote ticker over `#menu-canvas`. | 
| `.overlay` (`#scr-*`) | `30` | Fullscreen modal terminals (`scr-htp`, `scr-armory`, `scr-scores`, `scr-shop`, `scr-end`). | 
| `.corner-strip` | `40` | Always-accessible hardware toggles (`[REC]`, `LSD/MTX`, resolution, mute, `?`). | 
| `#trans-canvas` | `60` | $160 \times 100$ Matrix digital-rain curtain wipe (`MatrixTransition`). | 
| `#fallback-msg` | `99` | WebGL2 / shader compilation error display. | 

### Internal Sections of `index.html` (Inside the IIFE)

 1. **Seeded PRNG (`cyrb128`, `mulberry32`)** — Deterministic RNG for Daily Construct & random seeds.

 2. **Persistent Meta-Storage (`META`, `COSMETICS_CATALOG`, `ARTIFACTS_CATALOG`)** — `localStorage` key `jawbreaker_sdf99_meta_v1`.

 3. **WebGL2 Setup & Shaders (`VERT_SRC`, `RAYMARCH_FRAG_SRC`, `POST_FRAG_SRC`)** — Two-pass FBO pipeline.

 4. **Procedural Rock/Punk Chiptune Engine (`AudioEngine`)** — 16th-note lookahead scheduler + master compressor + waveshaper bass + rock drums + SFX.

 5. **Matrix Menu Transition (`MatrixTransition`)** — `0.28s` digital-rain column wipe executing a midpoint callback.

 6. **Clip Recorder (`ClipRecorder`)** — 60 FPS `canvas.captureStream(60)` + Web Audio `MediaStreamAudioDestinationNode` -> `.webm`.

 7. **2D Pixel-Art Start Menu (`MenuAnim`, `renderMenuCanvas`)** — Background Morpheus silhouette, foreground pill hands, 3-chunk logo-eating skull animation.

 8. **Game State & HUD (`SOFT_RAILS`, `RUN_UPGRADES`, `G`, `updateHUD`)**.

 9. **Beat-Synced Spawner (`spawnTarget`, `AudioEngine.setOnBeat`)**.

10. **Precision Bite & Damage (`triggerBite`, `takeDamage`)** — Dual-axis `PERFECT` vs `GRAZE` evaluation.

11. **Menu, Armory, Leaderboard & Run Flow (`renderArmory`, `startWave`, `openShop`, `endGame`)**.

12. **Input & Event Listeners** — Mouse, keyboard (`Space`, `T`, `V`, `Esc`, `1-3`, `R`, `Enter`), and global button glitch/crunch hooks.

13. **Main 60 FPS Loop (`frame`)** — Spring physics, target movement, uniform uploads, Pass 1 + Pass 2 draw calls.

## 3. WebGL2 Two-Pass Shader Contract

### Pass 1: Raymarcher (`RAYMARCH_FRAG_SRC` -> `fbo` / `sceneTex`)

* **Raymarch Budgets:**

  * World (`mapWorld`): max `50` steps, $t > 20.0$, hit threshold `0.015`.

  * Foreground Skeleton (`mapSkeleton`): culled by a bounding sphere ($r = 1.65$ centered at $(\text{uHeadPos} + \text{uRibPos}) \times 0.5$), max `44` steps, hit threshold `0.005`.

  * **Important:** If you add large 3D SDF cosmetics or anatomical mutations (e.g., *Split Mandible*, *Wings*, *Third Eye Laser*), verify they fit inside the `1.65` bounding sphere or expand `cSph` accordingly, otherwise they will clip.

#### Target Packing (`uTargets[10]` & `uTargetMeta[10]`)

* `uTargets[i] = vec4(x, y, z, type)` — `type == 0.0` means inactive slot.

  * `1.0`: Cyan/Green Phosphor Node (standard edible).

  * `2.0`: Gold Armored Cipher (requires `PERFECT`, `titanium`, or 2 hits).

  * `3.0`: Red Spiked Firewall Mine (hazard; deflectable by `mineShield`).

  * `4.0`: Morpheus **Red Pill** (eat on beat to damage Boss).

  * `5.0`: Morpheus **Blue Pill** (dodge; biting deals `"BACK TO SLEEP..."` damage).

* `uTargetMeta[i] = vec4(scale, strikeFlash, 0.0, 0.0)` — $\text{strikeFlash} \in [0, 1]$ peaks as $\vert{}z - 0.85\vert{} \to 0$ to cue the player visually.

#### Material ID (`matId`) Lookup Tables

* **`mapSkeleton` (`vec2(dist, matId)`):**

  * `1.0`: Skull/spine/ribcage/hands bone

  * `2.0`: Teeth (switches to metallic gold when `uCosGrillz == 1`)

  * `3.0`: Iridescent Halo / Resonant Ribcage ring

  * `4.0`: Pince-Nez Shades

  * `5.0`: Oni Horns

  * `6.0`: Bite-Cam cyan impact ring

* **`mapWorld` (`vec3(dist, matId, strikeFlash)`):**

  * `1.0–5.0`: Target types (matches `uTargets[i].w`)

  * `6.0`: Nightmare Morpheus skin (reacts to `uBossPhase2` & `uBossFlash`)

  * `7.0`: Morpheus Pince-Nez shades (emerald glint -> red glare in Phase 2)

  * `8.0`: Morpheus leather trenchcoat & collar

  * `9.0`: Morpheus glowing serrated teeth

  * `10.0`: Morpheus glowing Red (left) & Blue (right) palm cores

  * `11.0`: Morpheus rotating jagged data-halo

### Pass 2: Post-Process (`POST_FRAG_SRC` -> Screen)

* Applies reactive horizontal tear bands (`uGlitch`), `1px` + glitch-scaled RGB chromatic aberration, Bayer $4 \times 4$ ordered dithering (quantized to 5 levels per channel), CRT scanlines, beat-synced cyan border pulse (`uBeatPulse`), and red damage flash (`uDamageFlash`).

## 4. Audio, Rhythm & Determinism Contract

* **Lookahead Sequencer:** `AudioEngine.update()` runs every frame and schedules Web Audio nodes `0.1s` ahead in 16th-note increments ($\text{secPer16} = \frac{60}{\text{bpm} \times 4}$).

* **Beat Synchronization Math:**

  * `AudioEngine.getBeatInfo()` returns `{ phase, distFromBeat, bpm }` where $\text{distFromBeat} \in [0, 0.5]$ (`0.0` = exact beat).

  * `spawnTarget(type, x, y, travelBeats, startZ)` computes $v_z = \frac{0.85 - z_0}{\text{travelBeats} \times \text{secPerBeat}} \times \text{slowMult}$ so every target crosses the skull's Z-plane ($z = 0.85$) **on the exact beat**.

* **Seeded Determinism:**

  * `startNewRun()` hashes either `getDailySeedString()` (`DAILY-YYYY-MM-DD`) or a random string via `cyrb128` -> `mulberry32` to create `runRng`.

  * Both `AudioEngine.generateFromSeed(runRng, seedStr)` and wave/shop rolls consume `runRng`. **Never use `Math.random()` for gameplay spawns, scale selection, or shop rolls**—reserve `Math.random()` strictly for purely cosmetic particles/text.

* **Clip Recorder Audio Tap:** All audio routes `master -> compressor -> ctx.destination` AND `compressor -> mediaDest`. Any new Web Audio synth channels **must** connect into `master` (not `ctx.destination`) so they are captured by `[REC]` and respect `SFX:OFF`.

## 5. State & Persistence Schema

### Persistent `META` (`localStorage['jawbreaker_sdf99_meta_v1']`)

```
{
  bits: 250,                    // Persistent meta-currency
  ownedCosmetics: { shades: true, ... },
  equippedCosmetics: { shades: true, ... },
  ownedArtifacts: { redpill: true, ... },
  equippedArtifacts: { redpill: true, ... },
  leaderboard: [ { name: 'NEO', score: 24500 }, ... ] // Top 8
}

```

* **Backwards Compatibility:** When adding new keys to `META` (e.g., `ownedPalettes`, `storySector`, `dailyBest`), always merge defaults on load (`{ ...defaultMeta, ...parsed }`) so existing players' saves never crash.

### Runtime State `G`

* `G.screen`: `'menu' | 'play' | 'shop' | 'end'` (future: `'map' | 'duel2d' | 'cutscene'`).

* `G.mode`: `0` (LSD) or `1` (Matrix).

* Spring chains (`headPos/Vel`, `spinePos/Vel`, `ribPos/Vel`) are integrated every frame in `frame()` with `dt` clamped to $\le 0.05\text{s}$ to prevent spring explosion on tab-switch.

## 6. Common Pitfalls & Guardrails for AI Agents

1. **Duplicate GLSL Uniforms / Variable Redeclarations:** Always search all shader chunks before declaring a new `uniform`, and ensure the matching name is added to the `rmU` or `postU` uniform location array.

2. **Global Button Click Hook:** There is a document-level `click` listener that plays `AudioEngine.playUiClick()` and triggers `.btn-matrix-hit` on every `<button:not(:disabled)>`. Do not attach duplicate click SFX to standard UI buttons unless overriding with a special sound (like purchase crunches).

3. **Matrix Transition Timing:** `MatrixTransition.trigger(cb)` executes `cb()` at the midpoint (`0.14s`) when the screen is covered by digital rain. Never start gameplay timers or audio before the midpoint callback fires.

4. **WebGL2 Performance:** Keep `RAYMARCH_FRAG_SRC` branch-light inside the raymarch loops. Use `uBossActive == 1` (or `uBossType`) to skip boss SDF evaluations during Waves 1–2, and keep `uTargets` capped at `10`.

5. **Input Focus Guard:** Keyboard shortcuts (`Space`, `T`, `V`, `R`, `1-3`) check `document.activeElement?.tagName === 'INPUT'` so typing 3-letter high-score initials doesn't trigger game actions. Preserve this guard when adding new keybindings.

## 7. Modular Decomposition Blueprint (Phase 1 Target Architecture)

To safely scale **JAWBREAKER // SDF-99** across 3D bosses, SDF mutations, Story Mode, and 2D Hardline Duels without breaking shaders or introducing duplicate declarations, break the single-file prototype into **native browser ES modules** (`<script type="module" src="./src/main.js"></script>`). No bundler is required during development.

### Target GitHub Repository Directory Structure

```
jawbreaker-sdf99/
├── index.html                        # Thin DOM shell (canvases, HUD, overlays, module entry)
├── AGENTS.md                         # AI agent guardrails & architecture spec
├── README.md                         # Quickstart, controls, dev server instructions
├── docs/
│   └── roadmap_and_2d_duel_design.md # Master roadmap, story arc, 2D duel spec
├── styles/
│   └── arcade.css                    # Stark 90s CRT/ROM CSS & button glitch keyframes
└── src/
    ├── main.js                       # Boot sequence, 60 FPS loop, screen router, input wiring
    ├── core/
    │   ├── constants.js              # SOFT_RAILS, RES_PRESETS, MATRIX_QUOTES, catalogs
    │   ├── rng.js                    # cyrb128, mulberry32, getDailySeedString
    │   ├── storage.js                # META load/save with schema migration defaults
    │   └── state.js                  # Shared mutable runtime state G + reset helpers
    ├── audio/
    │   ├── audioEngine.js            # Seeded 5-scale rock-chiptune sequencer, SFX, mediaDest
    │   └── announcer.js              # (Phase 2) Pure Web Audio 1-bit formant announcer
    ├── render/
    │   ├── glRenderer.js             # WebGL2 context, FBO setup, uniform upload, Pass 1 & 2
    │   └── shaders/
    │       ├── vert.glsl.js          # Fullscreen triangle vertex shader
    │       ├── sdfCommon.glsl.js     # Primitives (smin, smax, sdCapsule, lsdPalette, rot2D)
    │       ├── skeleton.glsl.js      # mapSkeleton() + cosmetics + future SDF mutations
    │       ├── bosses.glsl.js        # mapBossMorpheus() + future Agent Swarm / Sentinel
    │       ├── raymarch.glsl.js      # Assembles Pass 1 fragment shader (tunnel + main())
    │       └── post.glsl.js          # Pass 2: Bayer 4x4 dithering, 1px CA, scanlines, tears
    ├── gameplay/
    │   ├── physics.js                # Spring-chain marionette solver (head/spine/rib/hands)
    │   ├── spawner.js                # Beat-synced wave spawner, 4-beat phrases, boss patterns
    │   ├── combat.js                 # triggerBite(), PERFECT vs GRAZE, damage, shockwaves
    │   ├── duel2d.js                 # (Phase 5) 240x160 2D pixel-art Hardline Duel mode
    │   └── storyMap.js               # (Phase 5) 4-Sector DOS Network Topology map
    └── ui/
        ├── hud.js                    # HUD bars, beat rail pips, pop-text exclamations
        ├── menu2d.js                 # 240x160 start menu (Morpheus shadow, hands, logo eater)
        ├── transition.js             # 160x100 Matrix digital-rain curtain wipe
        ├── shop.js                   # Between-wave Ossuary Terminal logic & rendering
        ├── armory.js                 # Persistent Meta-Shop & Top-8 Leaderboard UI
        └── recorder.js               # 60 FPS WebM ClipRecorder (canvas + Web Audio stream)

```

### Strict Module Dependency Graph (No Circular Imports)

Enforce a one-way Directed Acyclic Graph (DAG) so any module can be edited in isolation:

1. **Layer 0 (`core/constants.js`, `core/rng.js`, `render/shaders/*.glsl.js`):** Pure data and functions. Zero internal imports.

2. **Layer 1 (`core/storage.js`, `core/state.js`, `audio/audioEngine.js`):** May only import Layer 0.

3. **Layer 2 (`render/glRenderer.js`, `ui/transition.js`, `ui/recorder.js`, `ui/hud.js`):** May import Layers 0–1.

4. **Layer 3 (`gameplay/*`, `ui/menu2d.js`, `ui/shop.js`, `ui/armory.js`):** May import Layers 0–2.

5. **Layer 4 (`src/main.js`):** Orchestrates everything; registers callbacks (`AudioEngine.setOnBeat`, button listeners, `requestAnimationFrame`).

### Zero-Bundler GLSL Shader Assembly Pattern

Because native ES modules cannot directly `import` raw `.glsl` files without a bundler, export each shader chunk as a JS template string in `src/render/shaders/*.glsl.js` and concatenate them in `raymarch.glsl.js`:

```
// src/render/shaders/raymarch.glsl.js
import { SDF_COMMON } from './sdfCommon.glsl.js';
import { SKELETON_SDF } from './skeleton.glsl.js';
import { BOSSES_SDF } from './bosses.glsl.js';

export const RAYMARCH_FRAG_SRC = `#version 300 es
precision highp float;
// ... uniforms ...
${SDF_COMMON}
${SKELETON_SDF}
${BOSSES_SDF}
// ... mapWorld(), renderTunnel(), main() ...
`;

```

* **Rule:** `#version 300 es` **MUST** remain on line 1 with zero leading whitespace or newlines.

### Safe Step-by-Step Extraction Order (Phase 1 Execution Plan)

Do **not** rewrite the entire file in one giant commit. Extract one slice at a time, verifying the game runs cleanly after each commit:

1. **Step 1 — Styles & Pure Core:** Extract `styles/arcade.css`, `src/core/constants.js`, `src/core/rng.js`, `src/core/storage.js`, and `src/core/state.js`.

2. **Step 2 — Audio Engine:** Extract `src/audio/audioEngine.js`. Verify rock-chiptune playback, scale-locked crunches, and menu SFX.

3. **Step 3 — Shaders & WebGL2 Renderer:** Split GLSL into `src/render/shaders/*.glsl.js` and `src/render/glRenderer.js`. Verify zero shader compile errors and identical visual output.

4. **Step 4 — UI Subsystems:** Extract `transition.js`, `recorder.js`, `menu2d.js`, `hud.js`, `shop.js`, and `armory.js`.

5. **Step 5 — Gameplay & Entrypoint:** Extract `physics.js`, `spawner.js`, `combat.js`, and `src/main.js`. Delete the legacy inline `<script>` from `index.html`.

## 8. GitHub Repository & Safe Development Workflow

### Running Locally (ES Modules Requirement)

Browsers block `type="module"` scripts over `file://` due to CORS. Always run a local static server from the repo root:

```
# Option A (Python 3 — zero setup)
python3 -m http.server 8080

# Option B (Node)
npx serve .

```

Open `http://localhost:8080`.

### Branching Strategy

* **`main`:** Always playable and shippable. Protect `main` from direct force-pushes. Tag playable milestones (`v0.1-prototype`, `v0.2-modular`, `v0.3-fever-mode`, `v1.0-steam-demo`).

* **Short-Lived Feature / Refactor Branches:** Branch directly off `main` for every discrete task and merge via Pull Request once verified:

  * `refactor/phase1-audio`

  * `refactor/phase1-shaders`

  * `feat/phase2-fever-mode`

  * `feat/phase3-boss-agent-swarm`

  * `feat/phase5-duel-2d`

  * `fix/camera-frustum-clip`

### Commit Message Convention (Conventional Commits)

Use concise, scoped commits so `git log` and `git bisect` can pinpoint shader or rhythm regressions instantly:

* `refactor(shaders): extract mapSkeleton and cosmetics into skeleton.glsl.js`

* `feat(audio): add 1-bit Web Audio formant announcer`

* `feat(boss): implement Wave 6 Agent Swarm SDF and dagger pattern`

* `fix(combat): clamp Bite-Cam FOV zoom during Phase 2 transitions`

* `docs(agents): update uniform table for uBossType`

### Mandatory Pre-Merge Verification Checklist

Before marking any PR or AI-assisted edit complete, verify all 7 checks:

1. **Zero Console / Shader Errors:** `#fallback-msg` does not appear; browser console has 0 errors/warnings.

2. **Start Menu & Transition:** Morpheus shadow, foreground hands, 3-bite logo eater, and Matrix digital-rain wipe transition cleanly into Wave 1.

3. **Frustum & Cosmetics Check:** Equip all 4 cosmetics (`shades`, `halo`, `horns`, `grillz`) and sweep the cursor to all 4 screen corners—skull and cosmetics stay in frame.

4. **Rhythm & Audio Sync:** Targets flash white/cyan on the beat; `PERFECT` crunches play scale-locked chords; `GRAZE` plays dry crunch; Boss Phase 2 triggers below 50% HP.

5. **Daily Seed Determinism:** Toggle `SEED: DAILY-...` twice and confirm identical scale name, BPM, and Wave 1 pattern.

6. **Clip Recorder (`V` / `[REC]`):** Record a 3-second clip and confirm the downloaded `.webm` contains both crisp pixel-art video and Web Audio sound.

7. **Persistence Compatibility:** Reload the page and verify `META` bits, equipped items, and Top-8 leaderboard persist without corrupting existing `localStorage` keys.

## 9. Quick Recipes for Future Tasks

### Adding a New 3D SDF Cosmetic

1. Add entry to `COSMETICS_CATALOG` (`id`, `name`, `cost`, `desc`) in `src/core/constants.js`.

2. Add `uniform int uCos<Name>;` to `raymarch.glsl.js` and register it in `rmU` inside `glRenderer.js`.

3. Add the SDF primitive inside `mapSkeleton(vec3 p)` (`skeleton.glsl.js`) gated by `if (uCos<Name> == 1)`, assign an unused `matId` (or reuse `3.0–5.0`), and shade it in the skeleton hit block.

4. Upload `gl.uniform1i(rmU.uCos<Name>, META.equippedCosmetics.<id> ? 1 : 0);` in `glRenderer.js`.

### Adding a New 3D SDF Boss (Phase 3)

1. Replace the boolean `uBossActive` with an integer `uBossType` (`0 = none`, `1 = Morpheus`, `2 = Agent Swarm`, `3 = Sentinel`, `4 = Architect`).

2. Isolate each boss's SDF math in its own helper inside `src/render/shaders/bosses.glsl.js` (`vec2 mapBossMorpheus(vec3 p)`, `vec2 mapBossAgents(vec3 p)`, etc.) called inside `mapWorld` only when `uBossType` matches.

3. Add the matching beat-pattern controller in `src/gameplay/spawner.js` so boss logic stays cleanly separated from shader code.