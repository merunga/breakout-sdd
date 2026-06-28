## Why

The paddle and ball provide the core mechanic but there is nothing to play toward. A grid of destructible bricks gives the game its objective — clear them all to win — and is the prerequisite for scoring and lives.

## What Changes

- Introduce a **brick grid**: 8 columns × 5 rows of static bricks laid out near the top of the canvas, each row a distinct color from the existing `BRICK_ROW_COLORS`, each brick with 1 hit point.
- Add **ball↔brick collision**: the ball bounces off bricks (speed preserved) and destroys exactly one brick per contact, emitting a `brick-destroyed` event carrying the brick's row index.
- Add the **per-row ball speed ramp** that the `paddle-and-ball` change deferred: clearing a full brick row increases the ball speed by 5%, capped at 450 px/s (per `docs/game-design.md`).
- Add the **win condition**: when the last brick is destroyed, emit a `level-cleared` event, stop the ball, and surface a minimal "You Win" state.
- Extract brick-grid layout (and the speed-ramp calculation) into pure, unit-tested `systems/` logic; wire the grid and collisions into `GameScene`.

Out of scope (later changes): score point values and the lives / game-over flow (#4 — this change only emits `brick-destroyed` and `level-cleared`), and power-ups (#5).

## Capabilities

### New Capabilities
- `bricks`: The destructible brick grid and its rules — an 8×5 grid with per-row colors and 1 HP bricks, ball↔brick collision that bounces the ball and destroys one brick per hit (emitting `brick-destroyed { row }`), the 5%-per-cleared-row ball speed ramp capped at 450, and the win condition that emits `level-cleared` and stops the ball when the grid is empty.

### Modified Capabilities
<!-- None at the spec level. The paddle-and-ball ball behavior gains a mutable speed to support the ramp, but its existing requirements (constant base speed, bounces, loss/reset) are unchanged. -->

## Impact

- **New code**: `src/systems/brickGrid.ts`, `tests/systems/brickGrid.test.ts`, `src/objects/BrickGrid.ts`.
- **Modified code**: `src/config.ts` (brick layout + speed-ramp constants), `src/objects/Ball.ts` (mutable current speed + `setSpeed`), `src/scenes/GameScene.ts` (grid instantiation, ball↔brick collider, speed ramp, win handling).
- **Dependencies**: none new — Phaser 3 Arcade physics and Vitest already in place.
- **Events**: introduces `brick-destroyed` (payload `{ row }`) and `level-cleared` on the `GameScene` emitter, consumed by the future score-and-lives change.
- **Assets**: none — generated textures only.
