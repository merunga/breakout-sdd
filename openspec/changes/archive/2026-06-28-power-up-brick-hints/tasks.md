## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create/switch to feature branch `feature/006-power-up-brick-hints` from `feature/005-power-ups` (the power-ups code this change builds on lives there; it is not yet merged to `main`)
- [x] 0.2 Verify current branch is `feature/006-power-up-brick-hints`

## 1. Config

- [x] 1.1 Add the indicator presentation constant(s) to `src/config.ts` (e.g. `POWERUP_HINT_FONT_SIZE`); reuse the existing `glyph`/`color` from `POWERUP_TYPES` (do not duplicate them)

## 2. Systems: Build-time power-up assignment (TDD)

- [x] 2.1 Write a failing Vitest test in `tests/systems/powerUps.test.ts` for `assignBrickPowerUps(brickCount, rng, chance, types)`: output length equals `brickCount`; an injected `rng` controls which entries are a type vs `null`; weighted type selection is respected; aligned one-per-brick
- [x] 2.2 Implement `assignBrickPowerUps` in `src/systems/powerUps.ts`, delegating per brick to the existing `decidePowerUpDrop(rng, chance, types)`, until the test passes
- [x] 2.3 Confirm the existing `decidePowerUpDrop` / `selectPowerUpType` tests and behavior are unchanged

## 3. Objects: BrickGrid assignment, indicator rendering, and lifetime

- [x] 3.1 In `src/objects/BrickGrid.ts` constructor, after building descriptors, call `assignBrickPowerUps(descriptors.length, Math.random, POWERUP_DROP_CHANCE, POWERUP_TYPES)` and store each brick's assigned type via `brick.setData('powerUp', type)`
- [x] 3.2 For each brick assigned a power-up, look up its `POWERUP_TYPES` descriptor and add a centered `scene.add.text` glyph tinted with the type `color`, rendered above the brick (depth); keep the reference via `brick.setData('hintText', text)`
- [x] 3.3 Update `destroy(brick)` to also destroy the `hintText` (if any) and return the row plus the assigned `PowerUpType | null` (returned together as `DestroyedBrick` so the existing per-row ramp logic keeps the row)

## 4. Scene wiring: drop the pre-assigned power-up

- [x] 4.1 In `src/scenes/GameScene.ts` `onBrickHit`, read the brick's assigned type (from `BrickGrid.destroy` or `brick.getData('powerUp')`) and spawn the matching `PowerUp` at the brick position when non-null; remove the destruction-time `maybeDropPowerUp` RNG roll
- [x] 4.2 Keep `powerup-dropped { type }` emitting exactly as before; remove now-unused destruction-time drop helper if fully superseded

## 5. Review and Update Existing Unit Tests (MANDATORY)

- [x] 5.1 Update any tests affected by the assignment move; ensure new `assignBrickPowerUps` coverage is in place and `brickGrid`/`powerUps` system tests stay green

## 6. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 6.1 Run targeted tests: `npm test -- tests/systems/powerUps.test.ts`
- [x] 6.2 Run the full suite `npm test` and confirm green
- [x] 6.3 Confirm the coverage target holds for touched `src/systems/` logic

## 7. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertions introduced

## 8. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 8.1 Start the dev server and `browser_navigate` to the local URL; snapshot the 800x600 canvas
- [x] 8.2 Verify at game start that some bricks show a `W` or `M` glyph in the matching power-up color, and others show none
- [x] 8.3 Destroy a marked brick and confirm the matching power-up falls; confirm the glyph disappears with its brick (no orphaned text)
- [x] 8.4 Destroy an unmarked brick and confirm nothing drops
- [x] 8.5 Restart and confirm a fresh assignment renders with no leftover indicators from the prior grid
- [x] 8.6 Capture snapshots for each verified scenario into the change's `evidence/`; close the browser session

## 9. Update Technical Documentation (MANDATORY)

- [x] 9.1 Update `docs/game-design.md` Power-ups section: power-ups are visible on bricks (glyph + color) and assigned at grid construction; drop chance and type weighting unchanged
- [x] 9.2 `docs/frontend-standards.md`: no change required — the `powerup-*` event contract and `BrickGrid` structure are unchanged (`powerup-dropped` still fires when a destroyed brick drops a power-up)
