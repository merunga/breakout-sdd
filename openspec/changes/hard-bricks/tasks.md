## 1. Config

- [x] 1.1 Add `HARD_BRICK_ROWS` (set/array of hard row indices, default the top row `[0]`) and `BRICK_DEFAULT_HIT_POINTS` (`1`) / `BRICK_HARD_HIT_POINTS` (`2`) constants to `src/config.ts`, documented against `docs/game-design.md`.

## 2. Pure layout: hit points (TDD)

- [x] 2.1 In `tests/systems/brickGrid.test.ts`, add failing tests: every `BrickDescriptor` carries `hitPoints >= 1`; bricks in a hard row get `2`; all other bricks get `1`; assignment is deterministic for the same layout.
- [x] 2.2 Extend `BrickGridLayout` with hard-row input and `BrickDescriptor` with `hitPoints`; set `hitPoints` per row in `buildBrickGrid` (pure, no Phaser). Make the tests pass.

## 3. BrickGrid object: hit() with decrement

- [x] 3.1 Store `hitPoints` on each brick at construction (from the descriptor) in `src/objects/BrickGrid.ts`.
- [x] 3.2 Replace `DestroyedBrick`/`destroy()` with `hit(brick) → { destroyed, row, powerUp }`: decrement `hitPoints`; if still `> 0` return `{ destroyed: false, row, powerUp: null }` and apply the damaged visual; if `0` destroy the brick and its overlays and return `{ destroyed: true, row, powerUp }`.
- [x] 3.3 Confirm `remaining()` / `remainingInRow()` still count only active bricks (a damaged brick stays active).

## 4. Hard / damaged visuals

- [x] 4.1 Render an undamaged hard brick with a distinct **armored** look (asset-free `Graphics` overlay, body unchanged), reusing the stripe/decor pattern.
- [x] 4.2 Apply a **damaged** look (crack/darken) when a hard brick survives a hit; optional lightweight chip feedback.

## 5. GameScene wiring

- [x] 5.1 Update `onBrickHit` to call `bricks.hit(brick)` and branch on `destroyed`: only a final hit emits `brick-destroyed`, bursts particles, drops the power-up, runs the row-clear ramp, and checks the win; a non-destroying hit does nothing beyond optional chip feedback.
- [x] 5.2 Confirm the bolt path (`onBoltBrick`) and ball path (`onBallBrick`) both route through the updated `onBrickHit` so a bolt deals exactly `1` damage, and the `!brick.active` guard still holds.

## 6. Documentation

- [x] 6.1 Update the Brick section of `docs/game-design.md` to describe hit points (default 1) and 2-HP hard bricks (armored look, first hit damages, second destroys).

## 7. Verification

- [x] 7.1 Run unit tests, type-check, and lint; all green.
- [x] 7.2 Browser pass: hard bricks read as armored, survive the first ball hit (damaged look), are destroyed on the second (drop/score/ramp/win as normal), and a laser bolt chips a hard brick by 1; the level does not clear while a damaged hard brick remains.
