## Why

Power-ups currently appear out of nowhere: the drop is rolled by RNG at the instant a brick is destroyed (`decidePowerUpDrop`), so the brick that held it looks identical to every other brick. Players cannot make any informed choice about which bricks to aim for. Showing, up front, which bricks hide a power-up — and a hint of which type — turns blind luck into a readable, strategic target.

## What Changes

- **Move the drop decision from destruction-time to grid-construction time.** Instead of rolling RNG when a brick is destroyed, the game pre-assigns power-ups across the grid once, when bricks are built. Each brick is assigned a power-up (or nothing) using the **same** `POWERUP_DROP_CHANCE` probability and weighted type selection that exist today — only the timing moves. A destroyed brick drops its pre-assigned power-up (or nothing).
- **Render a hidden-power-up indicator on bricks.** A brick that hides a power-up SHALL display that power-up's single-letter **glyph** (`W` = wide-paddle, `M` = multiball) rendered in that power-up's **color**, reusing the `glyph`/`color` already defined per type in `POWERUP_TYPES`. Bricks without a power-up show no indicator.
- **Tie the indicator's lifetime to the brick.** When a brick is destroyed, its glyph indicator is removed at the same time (no orphaned overlay text).
- Add a pure, unit-tested assignment helper in `systems/` with an **injected RNG** (no `Math.random()` inside the system), delegating to the existing `decidePowerUpDrop` per brick.

No change to drop probability, type weighting, the falling `PowerUp` entity, catching, effects, or the `powerup-dropped` / `powerup-collected` / `powerup-expired` events.

## Capabilities

### New Capabilities
<!-- None. This change modifies the existing power-ups capability only. -->

### Modified Capabilities
- `power-ups`: The drop decision moves from destruction-time to grid-construction time (assignment is decided once per brick when the grid is built, with the unchanged drop chance and weighted selection; a destroyed brick drops its pre-assigned power-up). Adds a requirement that bricks hiding a power-up display that power-up's glyph in its color, and that the indicator is removed with the brick.

## Impact

- **Modified code**: `src/systems/powerUps.ts` + `tests/systems/powerUps.test.ts` (add a pure `assignBrickPowerUps` helper that maps each brick through the existing `decidePowerUpDrop`, injected RNG); `src/objects/BrickGrid.ts` (assign power-ups at build, store the assigned type per brick, render the glyph indicator for assigned bricks, destroy the indicator with the brick, expose the assigned type on destroy); `src/scenes/GameScene.ts` (`onBrickHit` spawns the brick's pre-assigned power-up instead of rolling `maybeDropPowerUp`); `src/config.ts` (indicator presentation constant(s), e.g. glyph font size — reusing `POWERUP_TYPES` for `glyph`/`color`).
- **Events**: unchanged — `powerup-dropped` (`{ type }`) still fires when a destroyed brick drops a power-up.
- **Dependencies**: none new — Phaser 3 and Vitest already in place. Builds on the archived `power-ups` capability.
- **Docs**: update the **Power-ups** section of `docs/game-design.md` (power-ups are now visible on bricks via glyph + color and assigned at grid construction; drop chance and type weighting unchanged). `docs/frontend-standards.md` only if the scene-event contract changes — it does not.
- **Assets**: none — generated text and shapes only.
