## Why

With scoring, lives, and end-game flow in place (`score-and-lives`, #4), the game is winnable but every match plays the same way. Power-ups that drop from destroyed bricks and grant temporary advantages add variety and replay value (issue #5).

## What Changes

- Introduce **power-up drops**: when a brick is destroyed, it MAY spawn a falling power-up. Whether a drop occurs (`POWERUP_DROP_CHANCE`) and which type is chosen (weighted selection) is decided by pure, unit-tested logic in `systems/` with an **injected RNG** (no `Math.random()` inside the system).
- Introduce a **falling power-up entity** (`objects/PowerUp.ts`): a generated rectangle/capsule with an Arcade body that spawns at the destroyed brick, falls straight down at `POWERUP_FALL_SPEED`, is identifiable by a distinct per-type color **and** glyph, and is removed when caught or when it exits the bottom edge.
- Introduce **catching + effects** via a paddle↔power-up collider in `GameScene`. At least two types:
  - **Wide paddle** — temporarily widen the paddle to `WIDE_PADDLE_WIDTH` for `WIDE_PADDLE_DURATION_MS`, then revert (re-catch refreshes the timer, does not stack); the paddle stays clamped on-screen on widen and revert.
  - **Multiball** — spawn `MULTIBALL_EXTRA_COUNT` additional balls from the active ball's position with diverging velocities.
- Generalize `GameScene` from a single ball to a **ball collection** so multiball works. **BREAKING (internal)**: ball↔paddle/brick colliders, `followPaddle`, the speed ramp, and bottom-edge loss now operate per ball. A life is lost (`ball-lost`) **only when the last ball leaves the field**; extra balls leaving while others remain are removed silently.
- Add a **temporary-effect indicator** to the HUD (`UIScene`): timed effects (wide paddle) show a label and remaining time, driven purely by listening to `GameScene` events.
- Introduce new scene events `powerup-dropped`, `powerup-collected`, and `powerup-expired` on the `GameScene` emitter, consumed by `UIScene`.

## Capabilities

### New Capabilities
- `power-ups`: Brick-drop power-ups with paddle catching and temporary effects — a pure drop-decision + weighted type-selection system (injected RNG), a falling `PowerUp` entity caught by the paddle, a time-boxed **wide paddle** effect with a HUD countdown, a **multiball** effect built on a generalized ball collection with last-ball loss semantics, and `powerup-dropped` / `powerup-collected` / `powerup-expired` events from `GameScene` to `UIScene`.

### Modified Capabilities
<!-- None at the spec level. `paddle-and-ball`, `bricks`, and `score-and-lives` are not yet archived into openspec/specs/, so their requirements are unchanged here. The multiball ball-collection refactor and last-ball loss gating are GameScene orchestration owned by the new `power-ups` capability and are captured there as ADDED requirements rather than deltas. -->

## Impact

- **New code**: `src/systems/powerUps.ts` + `tests/systems/powerUps.test.ts` (pure drop decision + weighted type selection over `POWERUP_TYPES`, injected RNG); `src/objects/PowerUp.ts` (falling entity).
- **Modified code**: `src/config.ts` (`POWERUP_DROP_CHANCE`, `POWERUP_FALL_SPEED`, `POWERUP_SIZE`, `POWERUP_TYPES`, `WIDE_PADDLE_WIDTH`, `WIDE_PADDLE_DURATION_MS`, `MULTIBALL_EXTRA_COUNT`); `src/scenes/GameScene.ts` (spawn drops on `brick-destroyed`, paddle↔power-up collider, effect apply/expire timers, ball collection + per-ball loss with last-ball gating, restart cleanup); `src/scenes/UIScene.ts` (active-effect HUD indicator); small helpers on `src/objects/Paddle.ts` (widen/revert) and `src/objects/Ball.ts` (spawn-with-velocity) to keep the scene thin.
- **Events**: introduces `powerup-dropped` (`{ type }`), `powerup-collected` (`{ type }`), and `powerup-expired` (`{ type }`) on the `GameScene` emitter, consumed by `UIScene`.
- **Dependencies**: none new — Phaser 3 Arcade physics and Vitest already in place. Depends on `score-and-lives` (restart and lives-gating flow), which is implemented but not yet archived.
- **Docs**: add a **Power-ups** section to `docs/game-design.md` (types, drop chance, durations, multiball loss rule) and extend the scene-event contract in `docs/frontend-standards.md`.
- **Assets**: none — generated textures and text only.
