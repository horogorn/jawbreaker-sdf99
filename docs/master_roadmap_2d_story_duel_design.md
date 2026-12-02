# JAWBREAKER // SDF-99 — Master Design Document & Project Roadmap

## 0. Current Prototype Baseline (Already Built in `index.html`)

* **Engine & Visuals:** Two-pass WebGL2 `#version 300 es` raymarched 3D SDF pipeline with Bayer 4×4 ordered dithering, 1px RGB chromatic aberration, CRT scanlines, reactive horizontal glitch tears, and Matrix digital-rain menu transitions.

* **Camera & Controls:** Frustum-safe calibrated 3/4 Puppeteer camera, spring-chained skull/spine/ribcage marionette physics, 5 invisible authored Soft Rails with Z-strike flashing, dual-axis `PERFECT` vs `GRAZE` scoring, and 4-frame Bite-Cam punch.

* **Audio:** Seeded procedural 5-scale upbeat rock/punk chiptune sequencer (`cyrb128` + `mulberry32`) with waveshaper bass, rock drum kit, master limiter, curated scale-locked crunches, menu button crunches, and arcade crowd cheers.

* **Meta & Tools:** Pixel-art Start Menu (ominous Morpheus shadow, foreground pill hands, 3-bite logo-eating skull), Armory Meta-Shop (4 3D SDF cosmetics + 4 passive artifacts), Top-8 Arcade Leaderboard, Between-Wave Ossuary Shop, Nightmare Morpheus Boss (Phase 1 & 2), Daily Seed groundwork, and built-in 60 FPS `[REC]` WebM Clip Recorder.

## 1. Story Arc: "THE REAPER IN THE CONSTRUCT"

**Premise:** While harvesting a rogue hacker mid-upload, the Grim Reaper gets accidentally quarantined inside the Matrix's Sandbox OS. Stripped of his cloak and scythe—reduced to a bare floating SDF skull, spine, and ribcage—Death must literally **chew his way through firewalls, out-score Matrix rivals, and shatter the system's bosses** to crash the construct and escape via a ringing hardline phone.

### DOS Network Topology Map (4 Sectors)

Between runs in **Solo Story Mode**, the player navigates a stark green-on-black CRT network map with branching risk/reward nodes (`[DATA WAVE]`, `[OSSUARY SHOP]`, `[GLITCH SHRINE]`, `[2D HARDLINE DUEL]`, `[SECTOR BOSS]`):

1. **Sector 01 — THE LOADING CONSTRUCT:** White/cyan void. Tutorial waves & **Boss: MORPHEUS.EXE**.

2. **Sector 02 — THE SUBWAY HARDLINE:** Flickering sodium-vapor scanlines. Fast data-ciphers & **Boss: THE AGENT SWARM**.

3. **Sector 03 — THE SENTINEL SEWERS:** Pitch-black acid-green rain. Tentacle sweeps & **Boss: THE SENTINEL (SQUID-09)**.

4. **Sector 04 — THE SOURCE CORE:** Blinding gold-code architecture. **Final Boss: THE ARCHITECT**.

### Story Cutscenes & Thematic In-Run Objects

* **Cutscene 01 — `FATAL EXCEPTION: DEATH.EXE` (Intro):** Pixel-art hooded Reaper swings his scythe at a glowing CRT; the monitor swallows the scythe, dissolves his cloak into green rain, and drops his bare skull into the neon tunnel.

* **Cutscene 02 — `THE OFFER` (Pre-Boss Dialogue):** Stark 90s arcade split-screen portraits before Wave 3. Morpheus's shades flash white while the Reaper's jaw clatters impatiently on-beat (`"[CLACK-CLACK] ...I ONLY EAT RED."`).

* **Cutscene 03 — `RECLAIMING THE SCYTHE` (Mid-Campaign):** Chomp a corrupted hardline phone after Sector 01 to unlock a neon pixel-art Scythe screen-clearing super-move.

* **Cutscene 04 — `HARDLINE EXIT` (True Ending):** Death chomps through the ringing rotary phone, ripping back into the real world as an iridescent glitching skeleton while the CRT behind him reads `NO SIGNAL`.

* **Thematic Objects:** **Soul-Packets** (Cyan Orbs), **Payphone Shards** (Gold Armored Ciphers), **Corrupted Hourglasses** (Mutagen Pills), and **Ringing Rotary Phones** (Heal Nodes with dial-tone power chords).

## 2. Intermission Mode: 2D Pixel-Art "HARDLINE DUELS"

Between 3D SDF runs (when attempting to jack into a hardline to reach the next Sector), a Matrix rival intercepts your signal and drags Death into a **flat, crunchy 2D pixel-art terminal (`240×160`)** for a **30-second (16-bar) head-to-head rhythm score battle**.

* **Mirrored Split-Track Arena:** Your 2D pixel-art Reaper sits on the left track; the 2D Rival sits on the right track with expressive animated portraits reacting to combos, stuns, and trash-talk. Notes scroll outward from the center simultaneously on the same rock-chiptune beat.

* **Signal Voltage Tug-of-War Bar:** `REAPER [◄════⚡════►] RIVAL`. Out-scoring the rival pushes the voltage spark toward their side; holding >50% at 16 bars (or hitting 100% for an instant **SIGNAL K.O.**) wins the Hardline.

* **Contested Center Notes & Counter-Bite Clash:** Stealing shared **Golden Soul-Packets** on-beat dumps **Blue Pill Static (Garbage Notes)** onto the rival's track. Chomping incoming Garbage Static on the exact downbeat *reflects* it into their portrait, stunning them for 2 beats.

| Encounter | Rival | Unique 2D Gimmick | Arcade Banter | Reward | 
| ----- | ----- | ----- | ----- | ----- | 
| **Duel 01** | **TANK.SYS** *(Operator)* | Clean, fair rhythm duel to test your code before Sector 02. | *"Hold still, skeleton. Let's see if your jaw runs at 60Hz."* | Unlocks Sector 02 + 150 Bits | 
| **Duel 02** | **CYPHER** *(Glitch-Eater)* | Eats **Virtual Steak** notes to steal score and spams Blue Pill static. | *"Ignorance is bliss, Bonehead. Stop chewing my steak."* | Unlocks *Virtual Steak* Glitch Relic | 
| **Duel 03** | **THE TWINS** *(Phase-Shifters)* | Notes turn translucent 1 beat before the strike line—pure rhythm memory. | *"We are getting aggravated, Reaper."* | Unlocks *Ghost-Phase* Shader Palette | 
| **Duel 04** | **AGENT SMITH** *(Overwrite)* | Mirrors your combo speed; if he leads, your skull glitches into a pixel suit & tie. | *"Mr. Reaper. Mortality is a bug. We are the patch."* | Unlocks Sector 04 (*The Source Core*) | 

## 3. High-Impact 3D Additions

### A. Rhythm & Combat Mechanics

* **"THE ONE" Fever Mode (Bullet Time):** Hitting a 16-beat streak triggers Matrix overdrive—palette shifts to high-contrast ultraviolet/phosphor wireframes, enemy speed drops to 75%, a 5th screaming chiptune lead channel kicks in, and every bite emits a shockwave.

* **Sustained "Data Stream" Notes (Hold-to-Inhale):** Long glowing binary ribbons fly down the tunnel. Hold Left-Click to hinge the jaw wide and "drink" the stream in time with a held synth bass note, releasing on the final beat for a crunch bonus.

* **Synthesized 1-Bit Arcade Announcer:** Pure Web Audio formant filters (zero audio files) delivering crunchy robotic callouts (`"WAKE UP!"`, `"OVERCLOCK!"`, `"SYSTEM FAILURE"`) synced to boss intros and huge combos.

* **Ribcage Whip-Deflect:** Sharply whipping the mouse swings the spring-chained ribcage out with pendulum momentum, lighting up cyan to bat away Blue Pills & Firewall Mines on the off-beat.

* **Déjà Vu Echo Phrases:** A 1-frame horizontal tear + pixel black cat silhouette replays the exact last 4-beat phrase at 1.25× speed with inverted LSD colors and double-time hi-hats for bonus loot.

* **Juice & Timing:** Hit-stop impact frames, dynamic BPM transitions, and a hidden `[C]` Camera Calibrator pass.

### B. New 3D SDF Bosses & Mid-Wave Hazards

* **Morpheus.EXE Expansion (Wave 3):** Add **Call-and-Response Boss Drops** (2-beat drum dropout + stark 1-line interruption + staggered stun window) and **Phase 3 Palm-Strikes**.

* **Wave 6 Boss — THE AGENT SWARM:** Three identical SDF heads in dark shades hovering in formation, tossing spinning binary daggers on-beat. One subtly flickers with green glitch artifacts—biting the wrong clone splits it; biting the real one shatters the formation.

* **Wave 9 Boss — THE SENTINEL (SQUID-09):** A raymarched mechanical squid with undulating SDF tentacles and clustered red eyes. Chomp through incoming tentacle sweeps in a 4-beat pattern to expose its central core.

* **Final Boss — THE ARCHITECT (Sector 04):** Towering geometric SDF head that dynamically shifts the track's BPM mid-song.

* **Mid-Wave Hazards:**

  * **Glitch-Leeches:** Latch onto your ribcage if missed, distorting your audio pitch until you shake the mouse rapidly to fling them off.

  * **Firewall Rings:** Expanding 3D hoops you must duck the skull *through* while still biting targets on beat.

### C. Visible SDF Mutations, Buildcraft & Environments

* **In-Run Anatomical Mutations (Permanent Per Run):** Upgrades that physically alter the skull's SDF math—**Split Mandible** (wider bite hitbox), **Ribcage Reactor** (ribs pulse brighter on the kick drum and auto-zap nearby hazards), and **Third Eye Socket** (fires a beat-synced phosphor laser).

* **Temporary Mutagen Pills (8-Beat Morphs):** **Furnace Jaw** (eat Firewall Mines for bonus score) and **Split-Hinge Leviathan** (1.5× jaw net).

* **Cursed "Glitch" Relics:** High-risk shop items (e.g., *Double BPM / Double Bits*, *Permanent 3px Chromatic Aberration for +100% Boss Damage*).

* **Unlockable Hardware Shader Palettes:** Purchasable Armory presets (`CRT PHOSPHOR`, `VIRTUAL RED`, `GAME BOY POCKET`, `ACID MELT`, `GHOST-PHASE`).

* **The "White Construct" Shop Transition:** Between waves, morph the WebGL2 shader into a stark Bayer-dithered pure white void with black ink outlines on your floating skeleton while the music strips down to a chill 2-channel groove.

### D. Arcade Replayability & Sharing

* **Solo Mode:** Dedicated stage-based single-player campaign with unlockable modifiers, tempo practice scaling, and personal bests.

* **Daily Construct (Seeded Runs):** Date-seeded daily runs where every player gets identical chiptune scales, wave patterns, and shop rolls, with a dedicated Daily High Score leaderboard slot.

* **Built-In Clip Recorder:** Polish the existing `[REC]` (`V` key) WebM capture with a dedicated 15-second lossless-pixel loop preset for instant social/trailer clips.

## 4. Unified Master Project Roadmap

| Phase | Milestone | Key Deliverables | 
| ----- | ----- | ----- | 
| **Phase 1** | **Modular Refactor** | Split single-file `index.html` into clean, zero-dependency ES modules (`shaders.js`, `audio.js`, `entities.js`, `menu.js`, `duel2d.js`, `shop.js`, `main.js`) so 3D SDF bosses, mutations, and 2D duels stay cleanly isolated. | 
| **Phase 2** | **Rhythm & Combat Feel** | Implement **"THE ONE" Fever Mode** (16-beat Bullet Time + 5th lead), **Hold-to-Inhale Data Streams**, **1-Bit Formant Announcer**, **Ribcage Whip-Deflect**, **Déjà Vu Echo Phrases**, hit-stop frames, dynamic BPM transitions, and final Camera Calibration. | 
| **Phase 3** | **3D Boss Gauntlet & Hazards** | Expand **Morpheus.EXE** (Call-and-Response Drops + Phase 3 palm-strikes), build **Wave 6 Agent Swarm** and **Wave 9 Sentinel (Squid-09)** SDF bosses, add **Glitch-Leeches** & **Firewall Rings**, and implement the **White Construct** shader shop transition. | 
| **Phase 4** | **Buildcraft & SDF Mutations** | Add 8+ roguelike upgrades with live 3D SDF geometry morphing (*Split Mandible*, *Ribcage Reactor*, *Third Eye Socket*, *Mutagen Pills*), **Cursed Glitch Relics**, and unlockable **Hardware Shader Palettes** in the Armory. | 
| **Phase 5** | **Story Mode & 2D Hardline Duels** | Build the **4-Sector DOS Network Map**, **2D Pixel-Art Hardline Duels** (Mirrored Tug-of-War, Contested Center Notes, Counter-Bite reflects vs. `TANK.SYS`, `CYPHER`, `THE TWINS`, `AGENT SMITH`), **Story Cutscenes** (`DEATH.EXE`, `THE OFFER`, `HARDLINE EXIT`), and **The Architect** final boss. | 
| **Phase 6** | **Solo Mode, Daily & Steam Demo** | Finalize **Solo Mode**, **Daily Construct** (dedicated leaderboard slot), Endless Loop scaling, 15s Clip Recorder preset, **Audio Latency Calibration**, Gamepad & Pause/Options support, **Electron/Tauri** desktop build, **Steamworks SDK** (Cloud Saves, Leaderboards, Achievements), and Steam Storefront capsule art + trailer. | 