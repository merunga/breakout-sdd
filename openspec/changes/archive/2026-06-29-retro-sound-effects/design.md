## Context

The game is currently silent. Issue #014 asks for retro / 8-bit sound effects on the key gameplay moments, a mute toggle, and (as a stretch) light background music — all **asset-free**, synthesized at runtime, consistent with the project's generated-texture approach.

Current state relevant to this change:

- **Architecture** (see `docs/frontend-standards.md`): pure logic lives in `src/systems/` (no Phaser, unit-tested in Vitest node env); scenes are thin and communicate via Phaser event emitters; all constants live in `src/config.ts`.
- **Event source of truth**: `GameScene` emits gameplay events on its own scene emitter — `brick-destroyed`, `powerup-dropped`, `powerup-collected`, `ball-lost`, `level-cleared`, `game-over`, `game-won`, plus an internal `paddle-hit`. Wall bounces are handled internally by Arcade Physics world bounds (`setBoundsCollision`), with **no event emitted**.
- **Cross-scene wiring precedent**: `UIScene` is launched once by `GameScene` and **persists across `GameScene` restarts**. It subscribes to `GameScene.events` in `create()` (once), unsubscribes on `SHUTDOWN`, owns the keyboard bindings (P/Esc) and the welcome/pause overlays. The first user gesture is captured in `showWelcomeScreen()` → `startGame()` (`keydown-SPACE` / `pointerdown`).
- **Persistence precedent**: `systems/highScores.ts` uses an injectable `StorageLike` interface defaulting to `window.localStorage`, keeping logic pure and node-testable.
- **Asset-free precedent**: textures are drawn with Phaser `Graphics` / `generateTexture()` (e.g. `Background.ts`, particle texture in `GameScene`); no image/audio files ship.

## Goals / Non-Goals

**Goals:**

- Synthesize all sound at runtime via the Web Audio API — zero audio asset files added.
- Play a distinct, retro/8-bit-flavored sound on each key moment: ball→paddle bounce, ball→wall bounce, brick break, power-up collected, ball lost, level cleared, game over, game won.
- Mute/unmute via a keyboard shortcut and an on-screen indicator, persisted across sessions (localStorage), defaulting to unmuted.
- Comply with browser autoplay policy: create/resume the `AudioContext` on the first user gesture (the existing welcome-screen start interaction).
- Suspend audio while the game is paused; resume on unpause.
- Keep the testable parts pure and node-unit-tested; verify actual playback via the Playwright browser pass.

**Non-Goals:**

- No bundled audio files, no external audio library, no streaming.
- No per-sound volume mixer UI (single master mute only).
- No changes to gameplay rules, scoring, or existing spec requirements — audio only observes events.
- Background music is a **stretch** goal, gated behind the same mute and implemented last; the core SFX must stand on their own.

## Decisions

### 1. Split into pure "sound recipes" + an impure Web Audio engine + a thin manager

Three layers, matching the project's pure/impure separation:

- **`src/systems/audioSynth.ts` (pure, node-testable):** a catalog mapping each sound id (`ball-paddle`, `ball-wall`, `brick-break`, `powerup`, `ball-lost`, `level-cleared`, `game-over`, `game-won`, …) to a **`SoundSpec`** — a plain data description of one or more tone steps (`{ wave: 'square' | 'triangle' | …, startFreq, endFreq, duration, gain }`). No Web Audio, no Phaser. Unit tests assert every gameplay moment has an entry and that values are within sane/retro ranges.
- **`src/audio/AudioEngine.ts` (impure, browser-coupled, Phaser-free):** owns one `AudioContext` and a master `GainNode`; exposes `unlock()` (resume on gesture), `play(spec: SoundSpec)` (schedules oscillator + gain envelope per step), `setMuted(bool)`, `suspend()/resume()`, `close()`. Scheduling uses the Web Audio clock, not timers.
- **`src/objects/AudioManager.ts` (impure, Phaser-coupled):** subscribes to `GameScene.events`, maps each event to `engine.play(catalog[id])`, holds mute state, and is created/owned by `UIScene` (the natural persistent home — see decision 3).

*Why:* keeps the only realistically testable logic (which sounds exist, their shape, and mute persistence) pure and covered by unit tests; isolates the untestable Web Audio side effects in one place; follows the existing systems/objects split.

*Alternative considered:* a single Phaser-coupled `AudioManager` doing everything. Rejected — it would leave the sound catalog untestable and entangle synthesis params with scene code.

### 2. Reuse existing events; add `paddle-bounce` and `wall-bounce` emissions

Most moments already have cross-scene events (`brick-destroyed`, `powerup-collected`, `ball-lost`, `level-cleared`, `game-over`, `game-won`). Two gaps need additive emissions:

- **Wall bounce** is handled silently by world bounds. We enable `ball.body.onWorldBounds = true` and listen on `this.physics.world.on('worldbounds', …)` in `GameScene`, emitting a new `wall-bounce` event.
- **Paddle bounce**: the reducer's `paddle-hit` event is applied *inline* by `GameScene` (it is internal-only and never reaches the scene emitter, per frontend-standards), so audio cannot subscribe to it. `GameScene` emits a new `paddle-bounce` event from the ball↔paddle collider for the audio layer.

Both are additive — no physics or behavior change. Audio subscribes to events only; it never reaches into physics directly.

*Why:* honors the events-over-coupling convention and the proposal's "no gameplay logic changes." Optional chip-vs-break distinction for hard bricks can reuse a separate event later but is out of scope here (brick-break covers destruction).

### 3. `UIScene` owns the `AudioManager`

`UIScene` already (a) persists across `GameScene` restarts, (b) subscribes once to `GameScene.events`, (c) owns keyboard bindings, and (d) captures the first user gesture in `startGame()`. The `AudioManager` is instantiated in `UIScene.create()`, subscribes to `GameScene.events` once, and is torn down on `SHUTDOWN`. The mute key (`keydown-M`) and the on-screen mute indicator live in `UIScene`. `unlock()` is called from `startGame()` (the SPACE/pointer gesture).

*Why:* the subscription/lifecycle/gesture pattern is already proven here; no new persistent scene needed.

*Alternative considered:* a dedicated always-on `AudioScene`. Rejected as unnecessary scene overhead given `UIScene` already fits.

### 4. Mute persistence mirrors `highScores.ts`

New `src/systems/audioSettings.ts` with an injectable `StorageLike`, `AUDIO_MUTE_STORAGE_KEY` constant in `config.ts`, `loadAudioMuted()` / `saveAudioMuted()`. Pure, node-unit-tested. Default = unmuted. Muting sets the master gain to 0 (engine keeps running so unmute is instant) and updates the indicator.

### 5. Pause handling

`UIScene` already drives pause/resume. On pause it calls `audioManager.suspend()` (context suspend / stop music); on resume `audioManager.resume()`. No SFX fire while paused because gameplay events stop.

### 6. Background music (stretch, last)

If reached: a short looping retro sequence scheduled on the Web Audio clock through the same engine on a separate, lower-gain music bus, started at `startGame()` and governed by the same mute and pause. Implemented and verified only after all SFX are done.

## Risks / Trade-offs

- **Web Audio / Phaser objects can't be unit-tested in node** → cover the catalog and mute persistence with pure unit tests; verify real playback, mute toggle, and pause behavior via the Playwright browser pass.
- **Browser autoplay policy blocks audio before a gesture** → create the context lazily and `resume()` on the first welcome-screen interaction; never assume sound before the first gesture.
- **Overlapping sounds (rapid brick breaks, multiball) could clip/peak** → keep per-sound gains low, envelopes short, and route through a master gain (optionally a soft limiter); each `play()` uses its own short-lived oscillator nodes that auto-disconnect on stop.
- **HMR could stack a second `AudioContext`** → `main.ts` already destroys the game on `import.meta.hot.dispose`; `AudioManager` must `engine.close()` on `SHUTDOWN` so no orphan context survives a hot update.
- **GameScene restart re-subscription** → subscribe once on the persistent `GameScene.events` emitter (same pattern UIScene already uses for HUD events), so restarts don't double-bind or drop bindings.

## Open Questions

- Mute keyboard key: `M` is the natural choice and unused today — assumed unless it conflicts with a future binding.
- Whether the stretch music ships in this change or is deferred — decided at implementation time based on remaining effort; SFX + mute are the committed deliverable.
