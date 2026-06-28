## Context

`score-and-lives` (#4) completed the core loop: per-row scoring, a 3-life counter, Game Over / Victory screens, and restart, all driven by events on the `GameScene` emitter (`brick-destroyed`, `ball-lost`, `level-cleared`, plus `score-changed` / `lives-changed` / `game-over`) and consumed by `UIScene`. `GameScene` currently owns a **single** `this.ball` and wires ball↔paddle and ball↔brick colliders, `followPaddle`, the per-row speed ramp (`nextBallSpeed` + `Ball.setSpeed`), and bottom-edge loss against that one ball.

This change adds power-ups (#5): bricks may drop a falling pickup the paddle catches for a temporary advantage. It must follow the project standards — thin scenes, game objects in `objects/`, pure testable logic in `systems/`, constants in `config.ts`, generated textures (no assets), and event-based communication — and must integrate cleanly with the existing scoring/lives/restart flow rather than duplicating it.

## Goals / Non-Goals

**Goals:**
- A pure, unit-tested drop decision: given an injected RNG, decide whether a destroyed brick drops a power-up and which type (weighted) — no Phaser, no `Math.random()` inside the system.
- A `PowerUp` falling entity caught by the paddle, removed on catch or on exiting the bottom edge.
- At least two effects: **wide paddle** (time-boxed, reverts, HUD countdown) and **multiball** (spawns extra balls).
- Generalize the ball to a collection so multiball works, with a life lost only when the **last** ball leaves the field.
- New `powerup-dropped` / `powerup-collected` / `powerup-expired` events; HUD active-effect indicator in `UIScene`.
- Effects and entities reset cleanly on restart (no leaked timers or objects).

**Non-Goals:**
- More than the two required power-up types (additional types are additive later via `POWERUP_TYPES`).
- Persisting power-up state across sessions, sound, or animations beyond a simple visual indicator.
- Changing scoring, lives values, or the end-game screens themselves (owned by `score-and-lives`).
- Multi-HP bricks (separate future change).

## Decisions

- **Drop decision as pure logic in `systems/powerUps.ts` with injected RNG.** A `decidePowerUpDrop(rng, types)` (and a `selectPowerUpType(rng, types)` helper) returns `null` or a `PowerUpType` based on `POWERUP_DROP_CHANCE` and the weighted `POWERUP_TYPES` table. *Rationale:* randomness is the only non-trivial logic and must be deterministic to unit-test; injecting `() => number` lets tests feed fixed values. *Alternative:* call `Math.random()` inside the scene — rejected, untestable and violates the systems/ purity rule.
- **`POWERUP_TYPES` as the single source for selection and rendering.** A `config.ts` table of `{ type, weight, color, glyph }` drives both the weighted pick and the entity's appearance. *Rationale:* one place to add a type; selection and rendering can't drift. *Alternative:* separate weight and color tables — rejected, duplication.
- **`PowerUp` as a generated rectangle/capsule with an Arcade body in `objects/PowerUp.ts`.** Carries its `type` in data, falls at `POWERUP_FALL_SPEED` (velocity set on spawn, no gravity), rendered with the type color + a short glyph label. *Rationale:* mirrors the asset-free `Paddle`/`Ball`/brick pattern; keeps the entity self-contained.
- **Catching via a paddle↔power-up Arcade overlap/collider in `GameScene`.** On contact: destroy the entity, emit `powerup-collected { type }`, and dispatch to the effect handler. Power-ups leaving the bottom edge are destroyed in `update` (same bottom-edge check pattern as the ball). *Rationale:* reuses existing collider/`update` patterns; the scene stays the orchestrator.
- **Wide paddle is time-boxed via a single Phaser timer and a `Paddle` widen/revert helper.** Catching sets the paddle width to `WIDE_PADDLE_WIDTH` and starts/refreshes a `WIDE_PADDLE_DURATION_MS` timer; on expiry the paddle reverts to `PADDLE_WIDTH`. Re-catch **refreshes** (resets) the timer rather than stacking. Both widen and revert re-clamp the paddle inside the canvas. *Rationale:* refresh is simpler and predictable; clamping prevents a widened paddle hanging off-screen. *Alternative:* stacking durations — rejected as confusing and unbounded.
- **Multiball generalizes `GameScene` to a ball collection.** Replace `this.ball` with `this.balls: Ball[]`; the ball↔paddle and ball↔brick colliders, `followPaddle`, the speed ramp, and the bottom-edge loss check iterate the collection. A small `Ball` helper spawns an extra ball at a position with a given velocity. *Rationale:* the minimal structural change that supports N balls while preserving existing per-ball behavior. *Alternative:* a second hard-coded ball — rejected, doesn't generalize and duplicates wiring.
- **Last-ball loss gating.** When a ball exits the bottom edge: if other balls remain, remove just that ball silently (no `ball-lost`, no reset). When the **last** ball exits, emit `ball-lost` and run the existing reset-on-paddle / lives flow unchanged. *Rationale:* multiball must not multiply life loss; defers entirely to `score-and-lives` for the actual lives/Game Over decision. The "resting" relaunch behavior applies to the single remaining ball.
- **HUD indicator in `UIScene` is event-driven.** `UIScene` listens for `powerup-collected` / `powerup-expired` and shows active time-boxed effects with a label and remaining time (a depleting readout), consistent with how it already listens for score/lives events. Multiball is instantaneous and event-driven, so it needs no countdown (optionally a brief "Multiball!" flash). *Rationale:* preserves events-over-coupling; no direct scene references.
- **Restart cleanup.** The existing `score-and-lives` restart path is extended to destroy any in-flight power-up entities and extra balls, cancel the wide-paddle timer, and reset the paddle width and ball collection to their initial single-ball state. *Rationale:* a fresh game must be free of leftover effects/timers.

## Risks / Trade-offs

- **Ball-collection refactor regresses single-ball behavior** (loss, ramp, relaunch) → mitigate by keeping per-ball logic identical to today and verifying the single-ball path still works in the Playwright pass before exercising multiball.
- **Leaked Phaser timers or orphaned entities across restarts** (wide-paddle timer fires after restart; power-ups linger) → mitigate by cancelling the timer and destroying all power-up/extra-ball objects in the restart cleanup, and verifying multiple restart cycles in the browser.
- **Widened paddle clipping off-screen** at the canvas edges → mitigate by re-clamping on both widen and revert using the existing `clampX` logic.
- **Effect timing is Phaser-bound and hard to unit-test** → mitigate by keeping only the pure drop/selection logic in `systems/` (fully unit-tested with injected RNG) and verifying timed expiry and the HUD countdown via the mandatory Playwright MCP browser pass.
- **Last-ball detection off-by-one** (life lost while a ball still remains, or never lost) → mitigate by deciding loss from the live ball-collection count after removal and verifying both the multi-ball-drains and final-ball-lost cases in the browser.
- **Dependency on unarchived `score-and-lives`** → restart and lives gating rely on #4's flow; if #4 changes before archive, revisit the integration points (restart cleanup hook, last-ball `ball-lost` emission).
