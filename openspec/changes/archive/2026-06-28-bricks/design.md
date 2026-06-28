## Context

`paddle-and-ball` established the paddle, ball, wall/paddle bounces, and the ball-loss flow on an 800×600 Arcade canvas. `config.ts` already defines `BRICK_ROW_COLORS` (5 colors). The ball currently bounces at a constant `BALL_SPEED` (300) and `docs/game-design.md` specifies the grid (8×5, 1 HP, per-row color/points) and the ball ramp (5% per cleared row, cap 450) that `paddle-and-ball` deferred here. This change adds the brick grid, ball↔brick collisions, the speed ramp, and the win condition, following the standards: thin scenes, objects in `objects/`, pure testable logic in `systems/`, constants in `config.ts`, generated textures, event-based communication.

## Goals / Non-Goals

**Goals:**
- An 8×5 destructible brick grid with per-row colors and 1 HP bricks.
- Ball bounces off bricks and destroys exactly one per contact, emitting `brick-destroyed { row }`.
- 5%-per-cleared-row ball speed ramp capped at 450.
- Win condition: emit `level-cleared`, stop the ball, show a "You Win" state.
- Grid layout and ramp math extracted as pure, unit-tested logic.

**Non-Goals:**
- Score point values and lives/game-over (#4 consumes the events emitted here).
- Multi-HP bricks, power-ups (#5).
- Full win/restart presentation (minimal here; refined with game-over in #4).

## Decisions

- **Grid layout as pure logic in `systems/brickGrid.ts`.** `buildBrickGrid(layout)` returns `{ col, row, x, y, color }[]` from cols/rows/size/gap/offsets — no Phaser. *Rationale:* the only non-trivial math (positions, centering, color-by-row) becomes unit-testable; the object just renders descriptors. *Alternative:* compute positions inline in the object — rejected, untestable without a canvas.
- **Speed ramp as pure logic.** `nextBallSpeed(current, increment, cap)` returns `min(current * (1 + increment), cap)`. *Rationale:* deterministic, trivially testable for the 5%/450 rule. The scene applies the result via `Ball.setSpeed`.
- **Bricks as an Arcade `StaticGroup` wrapped by `objects/BrickGrid.ts`.** Exposes the group for the collider, `remaining()`, and `destroy(brick) -> row`. *Rationale:* static bodies are immovable and cheap; the wrapper keeps brick bookkeeping out of the scene. Bricks use generated rectangle textures (no assets).
- **Ball bounces off bricks via Arcade collider, destruction in the callback.** The ball already has `setBounce(1)`, so Arcade reflects it off static brick bodies automatically; the collider callback only destroys the brick and emits the event. *Rationale:* reuse existing bounce behavior; avoid custom reflection. *Alternative:* manual reflection — unnecessary.
- **One-brick-per-contact guard.** The destroy path is idempotent per brick (check the brick is still active before destroying/counting) so a single overlap cannot double-count or destroy neighbors. *Rationale:* satisfies the "exactly one per contact" requirement.
- **Mutable ball speed.** `Ball` gains a `currentSpeed` (initialized to `BALL_SPEED`) used by paddle/wall bounces, plus `setSpeed(speed)` that rescales the current velocity vector to the new magnitude. *Rationale:* the ramp needs to change speed at runtime without touching direction. This extends `paddle-and-ball` behavior without changing its requirements (base speed, bounces, loss/reset unchanged).
- **Row-cleared detection.** After each destruction, check whether that brick's row now has zero remaining bricks; if so, apply the ramp once. *Rationale:* matches "per cleared row" precisely without re-scanning every row each hit.
- **Win presentation minimal, event-first.** On `remaining() === 0`, emit `level-cleared`, stop the ball, and show simple overlay text. *Rationale:* keeps scope tight; #4 owns the full HUD/overlay. *Alternative:* full win screen with restart — deferred.

## Risks / Trade-offs

- **Double-bounce / multi-destroy on a single fast contact** (ball overlaps two bricks in one step) → mitigate with the per-brick active-state guard and processing one destruction per collision callback invocation.
- **Speed ramp + tunneling** (higher speed at 450 increases pass-through risk) → mitigate by keeping the cap at 450 (per game-design) and relying on Arcade bounds; revisit if tunneling is observed in the browser pass.
- **Row-cleared mis-detection** if counting is off by one → mitigate by deriving "remaining in row" from the live group, and unit-testing the ramp math separately from the (browser-verified) row detection.
- **Scene-test limitation**: grid rendering and collisions are hard to assert in Vitest → mitigate by unit-testing `buildBrickGrid` and `nextBallSpeed` thoroughly and verifying integrated behavior via the mandatory Playwright MCP browser pass.
