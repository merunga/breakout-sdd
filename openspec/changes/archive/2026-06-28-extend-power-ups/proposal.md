## Why

The power-up catalog ships with only two types (wide paddle, multiball), so every match leans on the same two advantages. Issue #009 grows the catalog to six to make matches feel richer and to seed the difficulty curve for later level/brick work. The architecture already anticipates this — new entries plug into `POWERUP_TYPES` and `GameScene.applyPowerUp` — so the work is adding four effects plus the two new effect *patterns* they introduce (instant, and input-coupled fire/release).

## What Changes

- Add four power-up types to `POWERUP_TYPES`, growing the catalog from 2 to 6:
  - **Laser paddle** (`L`, ~8 s): while active, paddle input fires bolts that travel upward and deal 1 damage to bricks on contact.
  - **Slow ball** (`S`, ~6 s): drops every ball's speed below the normal speed floor, then reverts to normal speed on expiry.
  - **Sticky paddle** (`C`, ~8 s): a ball touching the paddle is caught and held instead of bouncing; the next launch input releases all held balls (works with multiball — every held ball releases together).
  - **Extra life** (`+`, instant): adds one life through the existing lives system; no duration, no HUD countdown.
- Introduce two new effect patterns alongside the existing time-boxed pattern:
  - **Instant** (extra life): applied immediately with no timer and no HUD entry.
  - **Input-coupled** (laser fire, sticky release): the existing fire/launch input now also drives laser bolts and sticky releases.
- Time-box laser, slow ball, and sticky exactly like wide paddle: fixed duration, **refresh-on-recatch (no stacking)**, `powerup-expired` on expiry, and a HUD countdown. The HUD indicator generalizes from a single active effect to **multiple concurrent** time-boxed effects, each with its own remaining time.
- Introduce a **laser bolt** entity (`objects/Bolt.ts`): a generated, asset-free projectile with an Arcade body that travels straight up, deals 1 damage on brick contact via a new bolt↔brick collider, and is removed on hit or when it exits the top edge.
- Generalize ball-speed handling so slow ball can set/restore a speed below the normal floor across all live balls.
- Extend **restart cleanup** to also remove in-flight bolts, cancel the laser/slow-ball/sticky effects (restoring normal paddle behavior and ball speed), and release any sticky-held balls.
- Update the power-up table in `docs/game-design.md` (the four new types, their glyphs/durations, and the sticky↔multiball interaction).

## Capabilities

### New Capabilities
<!-- None. This extends the existing power-ups capability. -->

### Modified Capabilities
- `power-ups`: expand the catalog to six types and add the **Laser paddle**, **Slow ball**, **Sticky paddle**, and **Extra life** effects (with the laser-bolt entity and bolt↔brick collider, and the fire/release input coupling); generalize the **Active-effect HUD indicator** to render multiple concurrent time-boxed effects with countdowns; and extend **Power-up state resets on restart** to clear bolts, cancel the new effects, and release sticky-held balls.
- `score-and-lives`: extend the **Lives counter** so an `extra-life` event increases lives by one through the pure reducer (lives may now go up, not only down), keeping the logic Phaser-free and unit-testable.

## Impact

- **New code**: `src/objects/Bolt.ts` (asset-free upward projectile with an Arcade body). Helpers on `src/objects/Ball.ts` (set/restore a slowed speed) and `src/objects/Paddle.ts` (catch/hold/release for sticky, fire origin for laser) to keep `GameScene` thin.
- **Modified code**:
  - `src/config.ts`: four new `POWERUP_TYPES` entries (glyphs `L`/`S`/`C`/`+`, colors); `LASER_DURATION_MS`, `LASER_BOLT_SPEED`, `LASER_BOLT_SIZE`, `LASER_FIRE_COOLDOWN_MS`, `LASER_BOLT_DAMAGE`; `SLOW_BALL_DURATION_MS`, `SLOW_BALL_SPEED`; `STICKY_DURATION_MS`.
  - `src/scenes/GameScene.ts`: route the four new types in `applyPowerUp`; laser fire on input + bolt group + bolt↔brick collider; sticky catch on the ball↔paddle path + release on launch input (including multiball); slow-ball apply/revert across live balls; per-effect refresh timers; extended restart cleanup.
  - `src/systems/scoring.ts`: add an `extra-life` `GameEvent` that increments lives.
  - `src/scenes/UIScene.ts`: render multiple concurrent active-effect countdowns driven purely by `powerup-collected` / `powerup-expired` events.
- **Events**: reuses the existing `powerup-dropped` / `powerup-collected` / `powerup-expired` contract (now carrying the four new types); extra life emits `powerup-collected` but no `powerup-expired`.
- **Dependencies**: none new — Phaser 3 Arcade physics and Vitest are already in place. Builds on the implemented `power-ups` and `score-and-lives` capabilities.
- **Docs**: update the **Power-ups** section of `docs/game-design.md` (new types, durations, sticky↔multiball interaction). No new assets — generated textures and text only.
