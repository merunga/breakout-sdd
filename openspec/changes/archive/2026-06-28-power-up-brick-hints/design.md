## Context

The archived `power-ups` capability (#5) decides drops **at destruction time**: `GameScene.onBrickHit` destroys the brick, then calls `maybeDropPowerUp(x, y)`, which delegates to the pure `decidePowerUpDrop(rng, chance, types)` in `src/systems/powerUps.ts` — one RNG roll for the `POWERUP_DROP_CHANCE` gate, one for the weighted type pick over `POWERUP_TYPES`. Bricks are plain colored rectangles built by `BrickGrid` from the pure `buildBrickGrid` layout (`src/systems/brickGrid.ts`); they carry only their `row` in data and hold **no** power-up state.

This change makes hidden power-ups visible on the bricks before they are destroyed, with a per-type hint. A hint can only be shown if the brick already knows what it hides, so the drop decision must move from destruction-time to grid-construction time. It must follow project standards — thin scenes, objects in `objects/`, pure testable logic in `systems/`, constants in `config.ts`, generated text (no assets), events over coupling — and must not change drop probability, type weighting, the falling `PowerUp` entity, catching, effects, or the existing events.

## Goals / Non-Goals

**Goals:**
- Assign power-ups across the grid **once, at construction**, using the unchanged `POWERUP_DROP_CHANCE` and weighted `POWERUP_TYPES` selection, via pure unit-tested logic with an injected RNG.
- Display on each brick that hides a power-up that power-up's `glyph` rendered in its `color`; bricks without a power-up show nothing.
- Drop the brick's **pre-assigned** power-up (or nothing) on destruction; keep `powerup-dropped` firing as today.
- Remove the glyph indicator exactly when its brick is destroyed (no orphaned overlay).

**Non-Goals:**
- Changing the drop chance, type weights, or adding power-up types.
- Changing the falling `PowerUp` entity, catching, wide-paddle/multiball effects, the HUD, or the `powerup-*` event payloads.
- Animating, pulsing, or otherwise styling the indicator beyond a static glyph in the type color.
- Persisting or pre-revealing assignment across restarts (each new grid re-assigns).

## Decisions

- **Assign at construction via a pure `assignBrickPowerUps` that reuses `decidePowerUpDrop`.** Add `assignBrickPowerUps(brickCount, rng, chance, types): (PowerUpType | null)[]` to `src/systems/powerUps.ts`: it calls the existing `decidePowerUpDrop(rng, chance, types)` once per brick and returns an array aligned to the brick descriptors. *Rationale:* the per-brick probability and weighted pick are exactly today's logic — reusing `decidePowerUpDrop` guarantees identical semantics, only the timing moves, and the array stays trivially unit-testable with an injected RNG. *Alternative:* fold assignment into `buildBrickGrid` — rejected, that function is pure layout and adding RNG would muddy its single responsibility and its existing tests.
- **`BrickGrid` owns assignment, storage, and indicator rendering.** In the constructor, after building descriptors, `BrickGrid` calls `assignBrickPowerUps(descriptors.length, Math.random, POWERUP_DROP_CHANCE, POWERUP_TYPES)`. For each brick it stores the assigned type via `brick.setData('powerUp', type)` (or `null`). For an assigned brick it looks up the descriptor in `POWERUP_TYPES`, creates a `scene.add.text` glyph tinted with `color`, centered on the brick and rendered above it (depth), and keeps the reference via `brick.setData('hintText', text)`. *Rationale:* `BrickGrid` is already the brick renderer and the single place that knows brick positions; `Math.random` lives in the object (impure boundary), not the system. *Alternative:* a separate overlay manager or `UIScene`-drawn glyphs — rejected, needless indirection and coupling for text that is intrinsically per-brick.
- **`POWERUP_TYPES` remains the single source for `glyph` + `color`.** The indicator reuses the same `{ glyph, color }` already used by the falling `PowerUp`, so a brick's hint and the pickup it drops always match. *Rationale:* one source, no drift. Only an indicator presentation constant (glyph font size, e.g. `POWERUP_HINT_FONT_SIZE`) is added to `config.ts`.
- **Indicator lifetime is bound to the brick in `BrickGrid.destroy`.** `destroy(brick)` destroys the `hintText` (if any) alongside the brick and returns the assigned `PowerUpType | null`. *Rationale:* a single owner guarantees no orphaned text; returning the type gives the scene what it needs to drop without a second lookup.
- **`GameScene.onBrickHit` drops the pre-assigned type instead of rolling.** It reads the type from `BrickGrid.destroy` (or `brick.getData('powerUp')`) and, when non-null, spawns the matching `PowerUp` at the brick position and emits `powerup-dropped { type }` — the `maybeDropPowerUp` RNG roll is removed. *Rationale:* the decision already happened at build; destruction just realizes it. *Alternative:* keep `maybeDropPowerUp` and ignore the assignment — rejected, the visible hint and the actual drop would diverge.

## Risks / Trade-offs

- **Indicator text not destroyed with its brick (orphaned glyph floating after the brick clears)** → mitigate by owning the text in `BrickGrid` and destroying it in `destroy(brick)`; verify in the Playwright pass that destroying a marked brick removes both.
- **Glyph z-order / centering** (text hidden behind the brick or misaligned) → mitigate by setting the text origin to center on the brick coordinates and a depth above the brick; verify visually.
- **Assignment array misaligned with descriptors** (wrong brick shows the hint / drops the wrong type) → mitigate by indexing the assignment array in descriptor iteration order and unit-testing that output length equals brick count; verify a marked `W`/`M` brick drops the matching type in the browser.
- **Gameplay shift is intentional but visible**: drops become deterministic and pre-revealed for the run (previously random per hit). This is the requested behavior; documented in `game-design.md` so it is not mistaken for a regression.
- **Restart leaves stale indicators** → the grid (and its indicators) is rebuilt on restart like today; verify a restart renders a fresh assignment with no leftover glyphs from the prior grid.
