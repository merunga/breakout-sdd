## 1. Config

- [x] 1.1 Add to `src/config.ts`, documented against `docs/game-design.md`: `TOTAL_LEVELS` (`10`), `LEVEL_BALL_SPEED_STEP` (per-level start-speed increment), `MULTIBALL_LEVEL` (designated guaranteed-multiball level, not `1`), and the pause keys (`P` and `Esc`).

## 2. Levels data module (TDD)

- [x] 2.1 In `tests/systems/levels.test.ts`, add failing tests: there are exactly `TOTAL_LEVELS` levels; `parseLevel` turns `.`/space into empty cells and a digit into a present cell whose `hitPoints` equals the digit; `getLevel(n)` returns the 1-based level; `isValidLevel` accepts every shipped level and rejects out-of-bounds / empty / HP-`0` layouts.
- [x] 2.2 Add a failing curve test: the count of hard (2+ HP) bricks is non-decreasing across levels 1→10 and level 10 has more hard bricks than level 1.
- [x] 2.3 Add failing tests for `levelStartSpeed(level)`: level 1 returns `BALL_SPEED`, each later level is ≥ the previous, and the value is clamped to `BALL_SPEED_MAX`.
- [x] 2.4 Add a failing test that the `MULTIBALL_LEVEL` layout declares a guaranteed `multiball` power-up and that level 1 does not depend on it.
- [x] 2.5 Implement `src/systems/levels.ts` (pure, Phaser-free): `CellSpec`/`LevelLayout` types (with optional `ballSpeed` and `guaranteedPowerUps`), `parseLevel`, `isValidLevel`, `getLevel`, `levelStartSpeed`, and the 10 level templates forming the escalating curve (more hard bricks, denser/patterned layouts), with `MULTIBALL_LEVEL` guaranteeing a multiball. Make the tests pass.

## 3. Pure layout: cells-based build (TDD)

- [x] 3.1 In `tests/systems/brickGrid.test.ts`, add failing tests: `buildBrickGrid` consumes a `cells` grid (presence + per-cell `hitPoints`), emits one descriptor per present cell with the cell's `hitPoints`, skips empty cells, keeps placement centered within the `BRICK_COLS`-wide bounding box, and colors each brick by its row.
- [x] 3.2 Refactor `buildBrickGrid` in `src/systems/brickGrid.ts` to take a `cells` grid instead of `rows`/`hardRows`; keep geometry/centering math unchanged. Update existing tests; make all pass.

## 4. Reducer: level field + advance/win (TDD)

- [x] 4.1 In `tests/systems/scoring.test.ts`, add failing tests: `initialGameState()` starts at `level: 1`; a `level-cleared` event below `TOTAL_LEVELS` increments `level`, keeps status `playing`, and leaves score/lives unchanged; a `level-cleared` at `TOTAL_LEVELS` sets status `won`; terminal states ignore further events.
- [x] 4.2 Add `level` to `GameState`, initialize it in `initialGameState()`, and update `reduceGameState` so `level-cleared` advances (carrying score/lives) below `TOTAL_LEVELS` and wins at `TOTAL_LEVELS` (import `TOTAL_LEVELS` from config). Make the tests pass.

## 5. BrickGrid object: per-level build + guaranteed power-ups

- [x] 5.1 Construct `BrickGrid` from a `LevelLayout` (its `cells`) in `src/objects/BrickGrid.ts`, building present bricks with their `hitPoints` and dropping the `hardRows` path; keep the armored/damaged visuals driven by per-brick `hitPoints`.
- [x] 5.2 Honor the layout's `guaranteedPowerUps`: force-assign each guaranteed power-up to a present brick (with its on-brick hint) before `assignBrickPowerUps` fills the remaining bricks, so the designated multiball level always hides a multiball and other levels stay on the deterministic drop logic.
- [x] 5.3 Add a `BrickGrid.destroy()` teardown that destroys every remaining brick's decorative overlays (stripe `decor`, hard-brick `armor`, power-up `hintText`) and then the static group, so a level rebuild leaves no loose overlay graphics behind regardless of how the level ended. Reuse the same brick-data keys `hit()` uses.

## 6. GameScene: progression wiring

- [x] 6.1 Build the initial grid from `getLevel(1)` and set the ball's starting speed from `levelStartSpeed(1)` (i.e. `BALL_SPEED`).
- [x] 6.2 On `level-cleared`, drive the reducer (`applyEvent`); when the new state's `level` increased, run a level transition: stop balls, tear down falling power-ups/bolts/extra balls/active effects/timers and released sticky-held balls (reuse the restart teardown), reset the paddle width and a single ball on the paddle, tear down the old grid via `BrickGrid.destroy()` (destroying every remaining brick's overlays, not only the group bodies) and build the new level's grid, re-register the ball↔brick and bolt↔brick colliders against the new group, set the ball's starting speed from `levelStartSpeed(level)`, and emit `level-changed { level }`.
- [x] 6.3 When the new state's status becomes `won` (final level cleared), emit `game-won { score }` and stop the balls (no further level loaded).
- [x] 6.4 Emit the starting `level-changed` so the HUD shows level 1 on a fresh game / restart.

## 7. Pause / resume

- [x] 7.1 Bind `P` and `Esc` in `GameScene` to a pause toggle, active only while the game status is `playing` and the welcome screen is not up; pausing calls `scene.pause('GameScene')` and emits `paused`, resuming calls `scene.resume('GameScene')` and emits `resumed`. Confirm physics, motion, and power-up `delayedCall` timers all freeze and resume with their remaining time.
- [x] 7.2 In `UIScene`, show a "PAUSED" overlay on `paused` (reusing the end-screen styling), remove it on `resumed`, and listen for `P`/`Esc` to trigger resume while paused.

## 8. Welcome screen

- [x] 8.1 In `UIScene`, show a welcome overlay at initial game start (reusing the end-screen panel styling) listing the controls (move ←/→ or mouse, launch/fire Space, pause `P`/`Esc`) and the clear-all-`TOTAL_LEVELS`-levels objective, with `GameScene` paused so no ball moves and the pause toggle inactive while it is shown.
- [x] 8.2 Dismiss the welcome screen on Space or pointer, resuming `GameScene` so play begins with the ball resting on the paddle; ensure it is shown only at initial start, not on level transitions (and define the restart behavior — straight to level 1 play).

## 9. UIScene: HUD level + banner + victory

- [x] 9.1 Add a HUD current-level readout that updates from `level-changed`, showing level 1 on a fresh game; reset it on restart.
- [x] 9.2 Show a brief, self-dismissing "LEVEL n" banner on `level-changed` (for advances), reusing the existing toast/end-screen styling.
- [x] 9.3 Drive the Victory ("YOU WIN") end screen from `game-won` instead of `level-cleared`, and ensure restart resets the HUD level to 1 (and the game returns to level 1).

## 10. Documentation

- [x] 10.1 Update `docs/game-design.md`: revise the Core loop to describe progression through `TOTAL_LEVELS` levels; add a Levels section (10 layouts, per-cell present/empty + HP templates, escalating curve, per-level accelerating start speed, guaranteed multiball at `MULTIBALL_LEVEL`, carry-over of score/lives, per-level reset, "LEVEL n" banner, HUD level, restart to level 1); document the pause control (`P`/`Esc`) and the welcome/controls screen.

## 11. Verification

- [x] 11.1 Run unit tests, type-check, and lint; all green.
- [x] 11.2 Browser pass: a welcome screen lists the controls at start and dismisses on Space/click; the game starts on level 1 (HUD shows it); `P`/`Esc` pause/resume freezes and restores gameplay and power-up countdowns (and do nothing on end screens / welcome); clearing a level shows the "LEVEL n" banner, advances with score/lives carried over and a fresh board (no leftover power-ups/bolts/extra balls/effects), and the ball destroys bricks on every level (colliders rewired); later levels are visibly harder (more hard bricks, denser layouts) and the ball starts a little faster each level; the designated level reliably offers a multiball; clearing level 10 shows the Victory screen; restart returns to level 1.

## 12. Extra-life availability gated by level (TDD)

- [x] 12.1 Add `EXTRA_LIFE_MIN_LEVEL` (`3`) and `EXTRA_LIFE_MAX_PER_LEVEL` (`1`) to `src/config.ts`, documented against `docs/game-design.md`.
- [x] 12.2 In `tests/systems/powerUps.test.ts`, add failing tests: `eligiblePowerUpTypes(types, level, minLevel)` excludes `extra-life` when `level < minLevel` and includes it otherwise (other types always present); `capPowerUpType(assignments, type, max)` keeps at most `max` occurrences of a type and turns the rest into `null`, leaving other entries untouched.
- [x] 12.3 Implement `eligiblePowerUpTypes` and `capPowerUpType` in `src/systems/powerUps.ts` (pure, Phaser-free) until the tests pass.
- [x] 12.4 In `src/objects/BrickGrid.ts`, accept the current `level`, build assignments from `eligiblePowerUpTypes(POWERUP_TYPES, level, EXTRA_LIFE_MIN_LEVEL)`, then apply `capPowerUpType(..., 'extra-life', EXTRA_LIFE_MAX_PER_LEVEL)` before the guaranteed-power-up overrides.
- [x] 12.5 Pass `this.state.level` into `BrickGrid` at both the initial build and the level-transition rebuild in `src/scenes/GameScene.ts`.
- [x] 12.6 Update `docs/game-design.md` Power-ups section: extra-life is excluded below level `EXTRA_LIFE_MIN_LEVEL`, capped at one per level, and stays chance-based (not in every later level).
- [x] 12.7 Run unit tests, type-check, lint; all green.
- [x] 12.8 Browser pass (deterministic, via dynamic import + forced rng): levels 1–2 hide zero extra-life even when forced; levels 3 and 5 hide exactly one (capped); build/console clean. Preview deploy happens when the `level-progression` change is committed and a PR is opened (per-PR Surge convention).

## 13. Per-level power-up budget + offensive guarantee (TDD)

- [x] 13.1 Add `MAX_POWERUPS_LEVEL_1` (`2`), `MAX_POWERUPS_LEVEL_STEP` (`1.5`), and `PREFERRED_POWERUP_TYPES` (`['multiball','laser']`) to `src/config.ts`, documented against `docs/game-design.md`.
- [x] 13.2 In `tests/systems/powerUps.test.ts`, add failing tests: `maxPowerUpsForLevel(level, base, step)` returns 2 for level 1 and grows by 1.5 floored (2,3,5,6,8,…); `capTotalPowerUps(assignments, max, rng)` keeps at most `max` non-null entries (randomly, leaving the rest `null`) and is a no-op when already within budget; `ensurePreferredPowerUp(assignments, preferred, rng)` converts one present power-up to a preferred type only when power-ups are present and none is already preferred, never changing the total count, and is a no-op on an all-null list.
- [x] 13.3 Implement `maxPowerUpsForLevel`, `capTotalPowerUps`, and `ensurePreferredPowerUp` in `src/systems/powerUps.ts` (pure, Phaser-free) until the tests pass.
- [x] 13.4 In `src/objects/BrickGrid.ts`, after the extra-life cap, trim the random assignments with `capTotalPowerUps` to `maxPowerUpsForLevel(level) − guaranteedCount`, apply the guaranteed overrides, then run `ensurePreferredPowerUp` so any level with power-ups offers multiball or laser. Thread `Math.random` as the rng.
- [x] 13.5 Update `docs/game-design.md` Power-ups section: per-level power-up budget (2 at level 1, +1.5/level floored, upper bound only) and the multiball-or-laser guarantee whenever a level hides power-ups.
- [x] 13.6 Run unit tests, type-check, lint; all green.
- [x] 13.7 Browser pass (40 builds/level via dynamic import): every level's power-up count ≤ its budget (2,3,5,6,8,9,11,12,14,15) with the cap actually reached, and zero over-budget; every level with power-ups included multiball or laser (0 missing across 400 builds); extra-life re-checked under the full pipeline (levels 1–2 = 0, levels 3/5/8 ≤ 1, chance-based); build/console clean.

## 14. Restart confirmation on the paused overlay

- [x] 14.1 In `src/scenes/UIScene.ts`, change the paused overlay's RESTART control to open a confirmation dialog (reusing the overlay panel styling) warning the run will be lost, with confirm and cancel controls, instead of restarting immediately. Keep `GameScene` paused while it is shown.
- [x] 14.2 Confirm performs the existing reset-and-restart (level 1, score 0, full lives, resume); cancel dismisses the dialog and restores the paused overlay with the game still paused and the run intact. Guard `P`/`Esc` so they do not bypass or strand the confirmation.
- [x] 14.3 Update `docs/game-design.md` pause description: the RESTART button now asks for confirmation before discarding the run.
- [x] 14.4 Type-check, lint, build; all green.
- [x] 14.5 Browser pass: pause → RESTART shows the confirm dialog ("RESTART? / Your current run will be lost." + CONFIRM/CANCEL), game still paused and state unchanged (score 100/level 3), paused overlay hidden behind it; CANCEL restores the paused overlay with the run intact; CONFIRM restarts to level 1 with score 0 and full lives and resumes (overlays cleared); `P`/`Esc` guarded while the dialog is up. Screenshot captured.

## 15. Hidden developer level-skip shortcut

- [x] 15.1 In `src/scenes/GameScene.ts`, register a hidden `Shift`+`L` chord and, in `update()` (which already only runs while playing), call the existing `clearLevel()` when it is pressed — reusing the real completion path (advance + banner, or Victory after the final level). No effect while paused / welcome / end screen.
- [x] 15.2 Add a brief "Developer" note in `docs/game-design.md` documenting the hidden `Shift`+`L` level-skip (explicitly not a player control).
- [x] 15.3 Type-check, lint, build; all green.
- [x] 15.4 Browser pass: `Shift`+`L` (real keypress) at level 10 reached the Victory screen (status `won`, end screen shown); the completion path walked levels 1→10; the chord is inert on the welcome and end screens.

## 16. Expand brick grid to 8 rows (taller higher levels) + re-tiered scoring

- [x] 16.1 Raise `BRICK_ROWS` 5→8 in `src/config.ts`; extend `THEME.brickRows` to 8 distinct retro colors (continue the red→cyan ramp with blue/violet/magenta) and update its comment; derive `BRICK_ROW_POINTS` as `(BRICK_ROWS − row) × 10` → 80,70,60,50,40,30,20,10.
- [x] 16.2 Tune `LEVEL_TEMPLATES` in `src/systems/levels.ts` so row counts are L1=3, L2=4, L3–4=5, L5–6=6, L7–8=7, L9–10=8, keeping the hard-brick curve non-decreasing (L10 hardest) and within `BRICK_COLS`×`BRICK_ROWS`.
- [x] 16.3 Update `tests/systems/scoring.test.ts` (pointsForRow now 80…10) and `tests/config.test.ts` (now 8 distinct brick-row colors); confirm `levels.test.ts` curve/validity still pass with the taller layouts.
- [x] 16.4 In the change's `score-and-lives` delta, add a MODIFIED "Per-row scoring" requirement reflecting `(BRICK_ROWS − row) × 10` over 8 rows (top 80 … bottom 10).
- [x] 16.5 Update the `levels` delta "Escalating difficulty curve" requirement to include growing row counts in later tiers.
- [x] 16.6 Update `docs/game-design.md`: scoring table (8 rows, 80…10), the Brick entity line (up to 8×8), and the Levels section (per-tier row counts).
- [x] 16.7 Type-check, lint, build, full unit suite; all green.
- [x] 16.8 Browser pass (dynamic-import builds): row counts L1=3, L2=4, L3–4=5, L5–6=6, L7–8=7, L9–10=8; all bricks fit above the paddle (lowest brick bottom 308 vs paddle top 552); level 10 renders 8 distinct row colors (screenshot); power-up budget holds with the new 1.2-rounded cap + bigger grid (50 builds each: L5≤7, L7≤9, L10≤13, zero over-budget; live level 10 = 13).
