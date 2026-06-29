## Context

Bricks today are single-hit. `BrickGrid.destroy(brick)` removes the brick and
reports `{ row, powerUp }`; both the ball path (`onBallBrick`) and the laser-bolt
path (`onBoltBrick`) funnel through one `GameScene.onBrickHit`, which destroys
the brick, bursts particles, drops the power-up, ramps speed on a cleared row,
and checks for the win. Power-ups are assigned once at grid construction (pure
`assignBrickPowerUps`), aligned to the descriptor order from the pure
`buildBrickGrid`. Bricks are asset-free `Phaser.GameObjects.Rectangle`s with a
decorative stripe `Graphics` overlay and an optional power-up hint icon, tracked
via `setData`.

This change introduces 2-HP "hard" bricks: a first hit damages, a final hit
destroys. The single shared hit path makes this a localized change — ball and
bolt damage already converge in one place.

## Goals / Non-Goals

**Goals:**
- Per-brick hit points (`hitPoints`), default `1`, hard bricks start at `2`.
- A hit decrements HP; destruction (drop, score, row-clear ramp, win) happens
  only on the final hit (HP → 0).
- Deterministic, layout-driven hard-brick assignment (no per-run randomness),
  computed in pure logic and unit-tested.
- Distinct **armored** look for an undamaged hard brick and a **damaged** look
  once it has taken a hit, both asset-free.
- `BrickGrid.hit(brick) → { destroyed, row, powerUp }` replacing `destroy`.

**Non-Goals:**
- HP higher than 2, or per-row HP tables beyond a single hard tier.
- Multi-level progression / difficulty curves (this only enables them).
- New power-up behavior. Laser already deals 1 damage; no laser spec change.
- Changing scoring values, drop chance, or row-clear/ramp math.

## Decisions

### Hard-brick assignment: deterministic by row

Hard bricks are selected by **row** via a config constant
`HARD_BRICK_ROWS` (a set of row indices), resolved in the pure
`buildBrickGrid` so every `BrickDescriptor` carries a `hitPoints` value. Default:
the top row (row `0`, highest point value) is hard.

- *Why:* deterministic and visible (mirrors the power-up determinism
  philosophy — fixed for the run, not rolled per hit), trivially unit-testable in
  the existing pure layer, and a natural difficulty lever for later levels.
- *Alternatives:* (a) random HP per brick — rejected, adds nondeterminism and is
  harder to test/read; (b) HP encoded in `BRICK_ROW_POINTS`-style per-row table —
  more config than needed for one hard tier; a row set is simpler and extensible.

### `hit()` decrements; `destroyed` flag drives side effects

`BrickGrid.hit(brick)` reads `hitPoints` from brick data, decrements it, and:
- if the new value `> 0`: updates the brick's visual to **damaged**, returns
  `{ destroyed: false, row, powerUp: null }` (no drop reported);
- if it reaches `0`: destroys the brick and its overlays (as `destroy` does
  today) and returns `{ destroyed: true, row, powerUp }`.

`GameScene.onBrickHit` switches on `destroyed`: only a `true` result emits
`brick-destroyed`, bursts particles, drops the power-up, runs the row-clear ramp,
and checks the win. A `false` result may play optional lightweight chip feedback
(presentation only) and otherwise does nothing.

- *Why:* one return shape covers both outcomes and keeps the scene's branching
  trivial; the existing `!brick.active` guard still protects against double
  overlaps because a destroyed brick goes inactive.
- *Alternative:* keep `destroy` and add a separate `damage` method — rejected; it
  would split the shared hit path in the scene and duplicate the active-brick
  guard.

### Visuals: armored and damaged are graphics overlays

Hard bricks reuse the existing decorative `Graphics` overlay approach (like
`drawStripeMotif`): an undamaged hard brick gets an **armored** treatment (e.g.
a heavier border / rivet accents distinct from normal bricks); after the first
hit it switches to a **damaged** treatment (crack lines / darkened fill). The
Arcade static body stays `BRICK_WIDTH × BRICK_HEIGHT`; visuals never affect
collision.

- *Why:* consistent with the asset-free, generated-graphics style already in
  `BrickGrid`/`stripeRender`; purely presentational, so it stays out of the pure
  layer and unit tests.

## Risks / Trade-offs

- [A hard brick that hides a power-up could drop on the first (non-destroying)
  hit] → `hit()` returns `powerUp: null` unless `destroyed`, and the scene only
  drops on `destroyed`; the assignment/hint remains visible until the final hit.
- [Row-clear ramp or win firing while a hard brick is merely damaged] → both are
  gated behind `destroyed` and `remaining*()` counts only active bricks; a
  damaged brick is still active, so neither fires early.
- [Double-overlap in one physics step double-damaging a brick] → the
  `!brick.active` guard already short-circuits; a damaged brick stays active, but
  two bolts/balls genuinely landing in one step dealing 2 damage is acceptable
  and consistent with single-hit behavior today.
- [Armored/damaged visuals reading poorly on bright row colors] → verified in the
  browser pass; the damaged treatment darkens/cracks rather than recolors, so it
  reads on any row.
