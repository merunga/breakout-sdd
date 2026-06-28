## Why

Every brick currently dies in one hit, so the grid has no durability and later
levels can't be made harder. `docs/game-design.md` already reserves multi-HP
bricks ("variants with 2+ HP are a later change"). Adding 2-HP "hard" bricks
introduces durability and a clear difficulty lever, and makes both ball hits and
laser bolts (#19) chip a brick down rather than always destroy it.

## What Changes

- Bricks gain a `hitPoints` field (default `1`); designated **hard** bricks start
  at `2`.
- A brick hit now **decrements** hit points instead of always destroying:
  - First hit on a hard brick: HP `2 → 1`, the brick survives — no destruction,
    no power-up drop, no row-clear/ramp/score, with a distinct **damaged** visual
    (crack/darken). Optional chip feedback.
  - Final hit (HP reaches `0`): destroys normally — drops the assigned power-up,
    awards points, counts toward row-clear and the ball-speed ramp, and toward
    the win check.
- **BREAKING** (internal API): `BrickGrid.destroy(brick)` is replaced by
  `BrickGrid.hit(brick)` returning `{ destroyed, row, powerUp }`. `remaining()`
  and `remainingInRow()` still count active bricks only.
- Hard bricks render with a distinct **armored** look so their extra durability
  reads clearly before any hit.
- Laser bolts (#19) deal `LASER_BOLT_DAMAGE` (1) per hit, consistent with ball
  hits — a bolt chips a hard brick rather than destroying it outright. The shared
  brick-hit path already routes both ball and bolt contacts through one place.
- `docs/game-design.md` Brick section updated to describe hit points and hard
  bricks.

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `bricks`: bricks gain hit points; destruction becomes multi-hit (a hard brick
  survives its first hit with a damaged visual, and only its final hit drops the
  power-up, scores, ramps, and counts toward the win); hard bricks carry a
  distinct armored look; the grid exposes `hit(brick) → { destroyed, row,
  powerUp }` in place of `destroy(brick)`.

## Impact

- `src/systems/brickGrid.ts`: pure layout gains per-brick `hitPoints`
  (hard-brick assignment) — kept Phaser-free and unit-tested.
- `src/objects/BrickGrid.ts`: bricks store `hitPoints`; `destroy()` → `hit()`
  with decrement + damaged/armored rendering; result reports `destroyed`.
- `src/scenes/GameScene.ts`: `onBrickHit` acts on the `{ destroyed }` result —
  only a final hit drops/scores/ramps/wins; both ball and bolt paths unchanged
  in routing.
- `src/config.ts`: constants for hard-brick selection and HP.
- `docs/game-design.md`: Brick section.
- Tests: `tests/systems/brickGrid.*` for hit-point assignment.
