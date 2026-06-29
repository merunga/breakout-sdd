# Frontend Standards — Phaser / TypeScript

Extends `docs/base-standards.md`. This is a frontend-only project: there are no backend standards, API spec or data model. Game rules live in `docs/game-design.md`.

## Project structure

```
src/
├── main.ts              # Phaser.Game config + scene registration
├── scenes/              # One file per scene
├── objects/             # Game objects (Paddle, Ball, BrickGrid, PowerUp, Bolt, AudioManager)
├── audio/               # Web Audio playback engine (browser-coupled, Phaser-free)
├── systems/             # Pure logic, no Phaser deps (scoring, level data, audio recipes/settings)
└── config.ts            # Constants (sizes, speeds, colors, audio gains)
tests/                   # Vitest, mirrors src/
```

## Rules

- **TypeScript strict mode.** No `any`, no non-null assertions.
- **Constants in `config.ts`**, never magic numbers in scenes.
- **Pure logic in `systems/`**: anything testable without a canvas (score calculation, bounce angle math, grid generation) must not import Phaser. This is what gets unit-tested.
- **Scenes are thin**: wire input/physics/rendering, delegate logic to objects and systems.
- **One scene per file**, named `XxxScene`.
- **Events over coupling**: scenes communicate via the Phaser event emitter (`this.events` / registry), never direct references.
- **Lint and format are enforced.** Prettier (`.prettierrc.json`) owns formatting; ESLint (flat config, `eslint.config.js`) lints `src/` and `tests/` and enforces the no-`any` / no-non-null rules above. Run `npm run lint` and `npm run format:check` before committing — CI fails on violations. See [development_guide.md](./development_guide.md).

## Scene events

Scenes emit named events on their event emitter (`this.events`) so other systems can react without direct references. Current contract:

| Event | Emitter | When | Payload |
|---|---|---|---|
| `ball-lost` | `GameScene` | The last ball in play exits the bottom edge of the canvas | none |
| `paddle-bounce` | `GameScene` | A moving ball bounces off the paddle | none |
| `wall-bounce` | `GameScene` | A ball rebounds off the top/left/right world bounds | none |
| `brick-destroyed` | `GameScene` | A brick is destroyed by the ball | `{ row: number }` |
| `level-cleared` | `GameScene` | The last brick is destroyed | none |
| `score-changed` | `GameScene` | The score changes | `{ score: number }` |
| `lives-changed` | `GameScene` | The lives count changes | `{ lives: number }` |
| `game-over` | `GameScene` | Lives reach 0 | `{ score: number }` |
| `powerup-dropped` | `GameScene` | A destroyed brick drops a power-up | `{ type: PowerUpType }` |
| `powerup-collected` | `GameScene` | The paddle catches a power-up | `{ type: PowerUpType }` |
| `powerup-expired` | `GameScene` | A time-boxed power-up effect ends | `{ type: PowerUpType }` |

`GameScene` is the single source of truth for game state (score, lives, status, `level`, and `combo`). It consumes its own `ball-lost` (decrement lives, reset combo), `brick-destroyed` (award points by row × the combo multiplier), and `level-cleared` (advance/win, reset combo) through the pure `systems/scoring.ts` reducer, then emits the derived `score-changed` / `lives-changed` / `game-over` events. The reducer also accepts an internal `paddle-hit` event — **not** a cross-scene emitted event; `GameScene` applies it inline from the ball↔paddle collider on a real bounce to reset the combo — so the emitted-events table above is unchanged. Score now includes the **combo multiplier** (capped at `COMBO_MULTIPLIER_MAX`) on each destruction and an end-of-game **lives-remaining bonus** (`LIVES_BONUS_PER_LIFE` per life) folded into the Victory transition; both are carried by the existing `score-changed` / `game-won` payloads, so no contract changes. The transient `×N` combo popup is asset-free, time-boxed self-cleaning juice in `GameScene` (no HUD field). `UIScene` is pure presentation: it subscribes to those derived events (plus `level-cleared`) to render the HUD and the Game Over / Victory screens, and persists across `GameScene` restarts. While lives remain, the ball resets on the paddle and relaunches on input; at 0 lives the ball stops and the game ends. Destroyed bricks may drop power-ups: `GameScene` spawns and resolves them (catch effects, multiball ball collection, last-ball loss gating) and emits the `powerup-*` events; `UIScene` consumes them to show an active-effect indicator. See [game-design.md](./game-design.md) for power-up rules.

## Audio

Audio is **asset-free**: every sound is synthesized at runtime via the Web Audio API — no audio files ship. The layering mirrors the rest of the project:

- **`systems/audioSynth.ts` (pure, unit-tested).** The sound-recipe catalog: a `SoundSpec` (sequence of oscillator `ToneStep`s) per gameplay moment (`ball-paddle`, `ball-wall`, `brick-break`, `powerup`, `ball-lost`, `level-cleared`, `game-over`, `game-won`), plus the background-music loop data. No Web Audio, no Phaser.
- **`systems/audioSettings.ts` (pure, unit-tested).** Mute-preference persistence through an injectable `StorageLike` (defaults to `localStorage`), following `highScores.ts` — total load (defaults to unmuted), best-effort save.
- **`audio/AudioEngine.ts` (browser-coupled, Phaser-free).** Owns one lazily-created `AudioContext` and a master → sfx/music gain graph. Schedules tones on the Web Audio clock, snaps the master bus to 0 on mute, suspends/resumes the context on pause, and loops the music. Gains (`AUDIO_*_GAIN` in `config.ts`) are kept low and envelopes short so overlapping sounds do not clip.
- **`objects/AudioManager.ts` (Phaser-coupled).** Subscribes once to `GameScene`'s events, maps each to a catalog sound played through the engine, and owns mute + music lifecycle.

`UIScene` owns the single `AudioManager` for the session (it persists across `GameScene` restarts): it seeds the persisted mute state, binds the mute key (`AUDIO_MUTE_KEY`, default `M`) and the bottom-left `SOUND ON`/`SOUND OFF` indicator, unlocks the context on the first welcome-screen gesture (autoplay policy), and suspends/resumes audio with pause. Two additive emissions were added for audio — `paddle-bounce` and `wall-bounce` (the reducer's `paddle-hit` is internal-only and never reaches the emitter); every other moment reuses an existing event, so no gameplay logic changed.

## Testing

- Vitest for `systems/` and pure helpers — this is where the 90% coverage target applies
- Scenes/objects: smoke-test construction only; user-facing changes also require a Playwright MCP browser pass (optional only for pure `systems/` logic) — see [openspec-tasks-mandatory-steps.md](./openspec-tasks-mandatory-steps.md)
- TDD: failing test first for any logic in `systems/`

## Git workflow

- Feature branches per OpenSpec change (e.g. `feature/002-paddle-and-ball`)
- Conventional commits, small and focused
- One change archived before starting the next

## Visual theme

The game's look is a **retro arcade** theme (Arkanoid-style) unified by a **horizontal stripe motif**, centralized and asset-free. Keep visuals consistent with these decisions:

- **One palette.** All presentation colors derive from the `THEME` object in `config.ts` (background, surface, accent, danger, success, text/textMuted, the five per-row brick colors, paddle, ball). The brick rows use a bright saturated retro set (top→bottom: red `#ff3b54`, orange `#ff8a2b`, yellow `#ffd23b`, green `#3bd96b`, cyan `#3bc4ff`). `BACKGROUND_COLOR`, `BRICK_ROW_COLORS`, `PADDLE_COLOR`, and `BALL_COLOR` are derived from `THEME` — never reintroduce standalone color literals in scenes/objects.
- **Horizontal stripe motif.** Bricks, the paddle, and power-up pickups render the same motif — a lighter top band, base middle, darker bottom band, plus a thin dark border. The bands come from the pure `systems/stripes.ts` (`stripeBands(base, count, amount)`, unit-tested, no Phaser), drawn via the shared `objects/stripeRender.ts` (`drawStripeMotif`). The ball is intentionally exempt: a clean white sphere with a soft glow, no stripe. Stripe/vault parameters (`STRIPE_*`, `VAULT_*`) live in `config.ts`.
- **Vault backdrop.** `objects/Background.ts` draws a deep-blue (`#0a1556`) tiled "vault" pattern of embossed bevel tiles once at the lowest depth (never per-frame), kept low-contrast so the bright bricks and HUD stay legible.
- **Power-up icons.** Power-up types are shown as asset-free `Graphics` icons via `objects/powerUpIcon.ts`, never as letters — one per type (wide-paddle = a short wide bar; multiball = a dot cluster; laser = a thin vertical bolt; slow-ball = a ring outline; sticky = an upward cup; extra-life = a plus/cross) — drawn as the hidden indicator in a brick's **top-left corner** (on a dark backing chip) and centered on the falling pickup. `POWERUP_TYPES[].glyph` stays as the internal type id; the icon is derived from the type and changes no power-up behavior or drop determinism. Laser bolts (`objects/Bolt.ts`) are a separate asset-free entity fired upward by the laser effect.
- **HUD typography & effect tunables live in `config.ts`** too (chunky retro monospace: `HUD_FONT_STYLE`/`HUD_LETTER_SPACING`/`HUD_SHADOW_*`, the `NUP`/`SCORE` font sizes, end-screen sizes/panel, vault + stripe constants, particle/squash/flash/shake durations and magnitudes). The HUD shows a top-left `NUP` lives indicator (`3UP`/`2UP`/`1UP`, formatted by `systems/lives.ts#formatLivesIndicator`) with the score below it, a center `SCORE` value, and a bottom-right power-up indicator — **no heart glyphs**. No magic numbers in scenes for presentation.
- **Decorative vs. physics.** Decorative geometry (brick/paddle/power-up stripe overlays, ball glow, vault backdrop) must never change an Arcade body. The paddle and power-up are `Container`s whose stripe geometry moves/scales with the body but is sized independently; bricks keep a body-bearing `Rectangle` under a stripe overlay. Bodies stay at their `config.ts` sizes (`BRICK_WIDTH×BRICK_HEIGHT`, `PADDLE_WIDTH`/`WIDE_PADDLE_WIDTH×PADDLE_HEIGHT`, `BALL_RADIUS`). A regression test (`tests/config.test.ts`) locks these constants.
- **Asset-free feedback.** "Juice" (brick-destroy particle bursts, paddle squash, ball-lost camera flash/shake, power-up HUD cue) is built with `Graphics`, runtime-generated particle textures, tweens, and camera effects — no image/font/bitmap-font assets. Every effect is time-boxed and self-cleaning (auto-destroyed emitters/tweens).
- **Effects react to existing events/colliders** (`onBrickHit`/`brick-destroyed`, `onBallPaddle`, `ball-lost`, `powerup-collected`) — no new gameplay branches and **no new events** were added, so the Scene events table above is unchanged.
- **Determinism guard.** Power-up drops are decided once at grid construction via `Math.random()` (`assignBrickPowerUps`). Visual randomness (e.g. particle spread) is Phaser-internal and runs only after construction, so it cannot shift drop outcomes; the stripe/vault rendering is fully deterministic and presentation code calls no `Math.random()` of its own. See `tests/systems/dropDeterminism.test.ts`.
- **Layering still applies.** Pure, Phaser-free helpers (`systems/color.ts`, `systems/lives.ts`, `systems/stripes.ts`, `systems/highScores.ts`) are unit-tested; Phaser-coupled rendering/effects stay in scenes/objects (`objects/stripeRender.ts`). Browser-only APIs such as `localStorage` are reached through an injectable accessor (see `systems/highScores.ts`) so the pure module stays testable in the node test environment.

## Assets

- Prefer generated textures (`Graphics`) over image files while prototyping — keeps the repo asset-free and diffs reviewable
- If images are added: `public/assets/`, kebab-case names
