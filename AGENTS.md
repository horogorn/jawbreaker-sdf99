# AGENTS.md — JAWBREAKER // SDF-99

Operating rules for every AI assistant and human contributor, including Google AI Studio and coding agents. Architecture, current build state, and the exchange log live in [`HANDOFF.md`](HANDOFF.md). Read `HANDOFF.md` before editing. When a milestone finishes, update `HANDOFF.md` in the same branch and pull request.

Repository: [horogorn/jawbreaker-sdf99](https://github.com/horogorn/jawbreaker-sdf99). The repo owner is [@horogorn](https://github.com/horogorn).

## What this project is

JAWBREAKER // SDF-99 is a zero-dependency browser **3D rhythm-action roguelike**. It raymarches a signed-distance-field scene in WebGL2 and plays a procedural rock/chiptune score through Web Audio. The playable prototype on `master` is heading toward a Steam 1.0 (web demo first, desktop packaging only when the owner opens that phase).

Entry point: `index.html`, which loads `src/main.js` as a native ES module. There is no bundler and no runtime npm package.

## Hard guardrails

### Product gates

1. **Visual restyle before any Steam Coming Soon page.** The current CRT/DOS terminal look is prototype UI, not store art. Do not publish a Coming Soon page until the stylized 3D/SDF restyle is art-locked. Note silhouettes must stay readable in grayscale. Ship a 0–100% background dim slider. Scale the WebGL2 drawing buffer with device pixel ratio and resolution so play holds 60–120 FPS. Dimming and adaptive DPR can be plumbed before final art; do not invent a second visual language while the restyle is unlocked.
2. **Eight rhythm quality-of-life features ship in the web demo:** (1) separate audio and visual millisecond offsets, (2) scroll-speed multiplier, (3) section Practice Mode, (4) full keyboard preset plus mouse-hybrid controls, (5) trimmed low-latency hitsounds with their own volume and mute, (6) one-key instant restart, (7) live hit-error bar plus a post-song timing graph, (8) lockstep pause with a 3-2-1-Go countdown.
3. **Clone Hero `.chart` import stays on the player's machine.** Drag-and-drop or a local folder only. Never host, bundle, upload, or cloud-sync user audio or user charts.
4. **Desktop packaging is a later phase and is not open.** When it opens: Electron with `steamworks.js` or GemShell. Tauri is disallowed. Steam Cloud saves must exclude custom charts.
5. **Audio is original only.** Procedural Web Audio plus original chiptune stems. Streamer-safe. No Content ID. No licensed or third-party tracks.

### Git

Work on a feature or docs branch and open a pull request. Never merge, force-push, delete branches, or deploy unless the repo owner explicitly says so in the thread that authorizes that action. This includes the owner's own agents.

### Technical invariants (verified against `master`)

1. **Zero runtime dependencies.** No frameworks, no npm runtime packages, no external image or audio files, no CDN fonts. Geometry, dithering, music, SFX, and UI are generated in HTML, CSS, JS, and GLSL.
2. **Prototype CSS stays stark until the restyle.** `styles/arcade.css` forces `border-radius: 0` and `box-shadow: none`. No `backdrop-filter`, soft gradients, or glassmorphism. High-contrast `#000`, 2px neon borders, uppercase `'Courier New', Courier, monospace`, `image-rendering: pixelated`.
3. **Glitch stays reactive.** Resting image: about 1px RGB chromatic aberration and light scanlines. Heavy tears (`G.glitch`) fire on bites, damage, mode toggles, and boss phase shifts only.
4. **Musical feedback stays in tune.** Crunches, UI clicks, and cheers come from `AudioEngine` and follow the active scale and chord. No untuned beeps. New Web Audio nodes connect into `master` (then the compressor), never straight to `ctx.destination`, so `[REC]` and `SFX:OFF` still apply.
5. **Highway camera.** Skull X is locked at `0`. Y springs across `HEAD_ROWS` (`-0.34 / 0 / 0.34`) with stiffness 215 and damping 24. Camera in both `raymarch.glsl.js` and `glRenderer.js`: `ro = (0.0, 1.05, 3.25)`, `ta = (0.0, -0.22, -2.5)`, `fov = 1.38`, plus the bite-cam offsets already in those files. Do not change `ro`, `ta`, or `fov` without checking all 5 lanes and the four cosmetics in frame. `SOFT_RAILS` in `constants.js` is unused by physics.
6. **Shader budget.** Pass 1 world march is 60 steps. The skeleton march is 46 steps inside a sphere of radius `2.35` centered on `uHeadPos`. New cosmetics or mutations must fit that sphere or the radius has to grow. `uTargets` stays capped at 10. `#version 300 es` is the first line of every shader string, with no leading whitespace or newline.
7. **Seeded gameplay RNG.** `cyrb128` / `mulberry32` for seeds, charts, and shop rolls. `Math.random()` is for cosmetic particles and popup text only.
8. **Persistence.** `localStorage` key `jawbreaker_sdf99_meta_v1`. New keys merge over `DEFAULT_META` on load so old saves keep working.
9. **Input focus.** Shortcuts bail out when `document.activeElement` is an `INPUT`, so high-score initials are not game actions. The document `click` listener already plays `playUiClick()` on every enabled button. Do not add a second click sound unless the action needs a different one.
10. **Transitions.** `MatrixTransition.trigger(cb)` runs `cb` at the midpoint, when the rain covers the screen. Do not start gameplay timers or music before that callback.
11. **Import case must match the filename.** The audio module on disk is `src/audio/audioengine.js`. Existing imports say `audioEngine.js`, which fails on case-sensitive hosts. New imports use the on-disk name. Leave the existing mismatch alone unless the owner asks for the fix, and record it in the PR.

## Code conventions

- Native browser ES modules. No bundler. GLSL lives in `src/render/shaders/*.glsl.js` as template strings and is concatenated in `raymarch.glsl.js` and `post.glsl.js`.
- One-way imports: `core/` and shader chunks stay free of gameplay imports; `main.js` wires callbacks and the frame loop.
- Conventional Commits: `feat(combat): …`, `fix(audio): …`, `docs(handoff): …`.
- Gameplay comments name the system they change. Do not add narrating comments.
- Do not edit `HANDOFF.md` history away. Append a Session Log entry.

## Run locally

ES modules do not load on `file://`. From the repo root:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`. Entry file is `index.html`.

Syntax check for touched JavaScript (there is no project linter or test runner):

```bash
node --check path/to/file.js
```

## Verification before calling work done

1. `node --check` on every touched `.js` file.
2. Load the game through the local HTTP server. `#fallback-msg` stays hidden. The browser console shows no new errors or warnings.
3. Anything that touches rendering or timing: steady frame rate in play, and a key press moves the skull or jaw within one frame at 60 FPS. Target 60–120 FPS once adaptive DPR exists.
4. Run the acceptance checks in the spec for the change (Stage Teaching Order checks are listed in `HANDOFF.md`). In the PR, mark each check pass or fail with one line of evidence.
5. Update the Session Log and Next Up sections of `HANDOFF.md` in the same PR.

Manual play pass when the change is user-visible: start menu, Matrix wipe into a wave, a bite, a hand slap, pause and the 3-2-1 countdown, and a reload that keeps Bits and the leaderboard.
