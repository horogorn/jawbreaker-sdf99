# JAWBREAKER // SDF-99 — Playtest Critique & High-Impact Improvements

The current build (`index.html`) has a solid foundation: the 3D SDF skull cavities pop again, the 3/4 aiming is way snappier, and the 6 Anime OST archetypes give each run a distinct vibe. Looking closely at what is currently running in the code, here are the **6 biggest gaps** holding it back from feeling like a truly addictive arcade rhythm game.

## 1. True "Ghost-Stem" Unmuting (Make You *Feel* Like You're Playing the Song)

* **Current gap:** Right now, `AudioEngine.scheduleStep()` plays the Lead, Bass, Brass, and Drums at full volume whether you chomp their orbs or miss them. Biting an orb layers a crunch *on top*, rather than driving the track.

* **The fix:** Route the 4 instruments through separate Web Audio gain buses (`leadBus`, `bassBus`, `brassBus`, `drumBus`).

  * When you land a `PERFECT` crunch on a **Bass Block**, `bassBus` snaps to `100%` clarity with a quick filter-open punch.

  * When you miss an orb, its matching stem briefly ducks/muffles (`35%` + low-pass) for 2 beats so you **physically hear the hole in the song** and want to lock back in immediately.

## 2. Timing Countdown on the Lock-On Bracket (Eliminate Z-Depth Guesswork)

* **Current gap:** The Lock-On Bracket flips from `[ + ]` to `][` once an orb enters the `1.35` Z-window, which tells you *you're aligned*, but doesn't show the smooth countdown to the exact millisecond of the beat.

* **The fix:**

  * **Shrinking Approach Ring:** Add a crisp 2-pixel square/diamond reticle around the locked target that shrinks smoothly toward the center as $z \to 0.85$, snapping flush right on the beat (classic *Osu!* / *Rez* timing cue).

  * **Stem-Colored Brackets:** Color-code the Lock-On Bracket to match the locked orb (`Cyan` Lead, `Magenta` Bass, `Gold` Brass, `Orange` Drum) so your peripheral vision instantly knows what instrument is coming.

## 3. Physical "Crunch" Weight (Hit-Stop + Micro-Shake)

* **Current gap:** `G.biteCam` punches the FOV nicely, but the simulation keeps running at full speed through the impact—so heavy hits (Gold Brass Prisms, Bass Blocks, Morpheus Red Pills) feel a little weightless.

* **The fix:**

  * **35ms–50ms Hit-Stop Freeze:** Freeze world Z-movement for 2–3 frames right on a `PERFECT` Brass/Boss crunch while letting the skull's teeth flash white.

  * **Directional Micro-Shake:** Add a tight 1–2 pixel post-process camera jitter scaled by stem weight (heavy vertical thump on **Bass**, sharp horizontal snap on **Drum**, big punch on **Brass**).

## 4. Deeper Genre Identity in Music Engine v2

* **Current gap:** Even though the 6 archetypes have different scales, chords, and drum patterns, **the bassline rhythm is still identical across all 6 genres** (always hitting steps `0, 4, 6, 8, 12, 14`), and the lead melody uses a fixed 4-beat grid.

* **The fix:**

  * **Genre-Specific Basslines:** Give `CYBER-NOIR JAZZ` a walking/syncopated bounce, `DARK SEINEN` brooding sustained roots + 8th-note swells, `BITTERSWEET ED` sparse half-time sub drops, and `TOKYO MATH-ROCK` bouncy root–5th–9th tapped bass.

  * **Interactive Hold-to-Inhale Pitch:** Right now `startInhaleTone()` holds one static chord note. Syncing its pitch to the **actual melody note of the stream** (and bending it upward slightly right before release) will make long notes feel euphoric.

## 5. Low-Res Silhouette Readability & Hold-Stream Juice

* **Current gap:** At `224x140` with Bayer 4×4 dithering, distant Stem Orbs can look similar until they get close, and inhaling a Data Stream just shortens a capsule in front of the mouth.

* **The fix:**

  * **Distinct Idle Motion per Stem:** Make **Bass Blocks** throb larger on every kick drum, **Drum Rings** spin fast on a wider radius, and **Brass Prisms** pulse with a bright specular glint on beat 1.

  * **Inhale Vortex:** While holding a Data Stream, smoothly pull (`smin`-style bend) the front of the ribbon straight into the open mandible and fire a steady stream of cyan pixel sparks from the teeth.

## 6. Boss Fight Structure & Pacing (Morpheus.EXE)

* **Current gap:** Waves 1–2 follow a dramatic 16-bar song arc (`INTRO → VERSE → BUILD → CHORUS → FINALE`), whereas Wave 3 Morpheus throws pills at a steady cadence until his HP hits 0.

* **The fix:** Add the **Call-and-Response Boss Drop** from the roadmap—every 2 bars, drop the drums for 2 beats while Morpheus raises both hands and flashes a stark 1-line taunt (`"FREE YOUR JAW"`), then unleashes a tight 4-beat Red/Blue combo. Nailing all 4 beats cracks his shades and opens a brief **rapid-chomp stun window**.

## Recommended Priority Order

1. **Quickest High-Impact Win:** **#1 (Ghost-Stem Unmuting) + #2 (Approach Reticle + Stem-Colored Brackets) + #3 (Hit-Stop & Micro-Shake)** — immediately transforms how "playable" and crunchy the game feels.

2. **Musical Depth Pass:** **#4 (Genre-Specific Basslines + Melody-Synced Inhale Pitch)** — makes every Anime OST seed sound genuinely distinct.

3. **Boss Polish:** **#6 (Morpheus Call-and-Response Drops & Stun Window)** — makes Wave 3 feel like a true arcade climax.