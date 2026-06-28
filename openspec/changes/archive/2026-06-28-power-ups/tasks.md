## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create/switch to feature branch `feature/005-power-ups` (based on the score-and-lives branch, since neither it nor the prior changes are merged to `main`)
- [x] 0.2 Verify current branch is `feature/005-power-ups`

## 1. Config constants

- [x] 1.1 Add power-up constants to `src/config.ts`: `POWERUP_DROP_CHANCE`, `POWERUP_FALL_SPEED`, `POWERUP_SIZE` (w/h), `WIDE_PADDLE_WIDTH`, `WIDE_PADDLE_DURATION_MS`, `MULTIBALL_EXTRA_COUNT`
- [x] 1.2 Add the `POWERUP_TYPES` table to `src/config.ts` as the single source for selection and rendering: `{ type, weight, color, glyph }[]` covering at least `wide-paddle` and `multiball`

## 2. Systems: Drop decision + type selection (TDD)

- [x] 2.1 Write failing Vitest test `tests/systems/powerUps.test.ts`: a drop occurs when the injected random value is within `POWERUP_DROP_CHANCE`; no drop otherwise; weighted type selection maps injected random values to the expected `POWERUP_TYPES` entries (boundary cases included)
- [x] 2.2 Implement `src/systems/powerUps.ts` (Phaser-free): `decidePowerUpDrop(rng, chance, types)` returning a type or `null`, and `selectPowerUpType(rng, types)` weighted selection — RNG injected as `() => number`, no `Math.random()` inside — until tests pass

## 3. Objects: PowerUp entity and helpers

- [x] 3.1 Add `src/objects/PowerUp.ts`: a generated rectangle/capsule with an Arcade body, carrying its `type` in data, spawned at a given position, falling at `POWERUP_FALL_SPEED` (no gravity), rendered with its type's color + glyph from `POWERUP_TYPES`
- [x] 3.2 Add a widen/revert helper to `src/objects/Paddle.ts` (set width to `WIDE_PADDLE_WIDTH` / back to `PADDLE_WIDTH`, re-clamping to canvas bounds on both)
- [x] 3.3 Add a spawn-with-velocity helper to `src/objects/Ball.ts` to create an extra ball at a position with a diverging velocity (reusing existing bounce/speed behavior)

## 4. Scene wiring: drops and catching

- [x] 4.1 In `src/scenes/GameScene.ts`, on `brick-destroyed` call `decidePowerUpDrop(Math.random, ...)`; when a type is returned, spawn a `PowerUp` at the brick position and emit `powerup-dropped { type }`; track active power-up entities
- [x] 4.2 Add a paddle↔power-up Arcade collider: on contact destroy the power-up, emit `powerup-collected { type }`, and dispatch to the effect handler
- [x] 4.3 In `update`, remove power-ups that exit the bottom edge (same pattern as the ball bottom-edge check)

## 5. Scene wiring: wide-paddle effect

- [x] 5.1 On catching a wide-paddle power-up, widen the paddle and start a `WIDE_PADDLE_DURATION_MS` Phaser timer; if already active, refresh (restart) the timer without stacking width or time
- [x] 5.2 On timer expiry, revert the paddle to `PADDLE_WIDTH` (re-clamped) and emit `powerup-expired { type }`

## 6. Scene wiring: multiball and last-ball loss

- [x] 6.1 Generalize `GameScene` from a single `ball` to a `balls: Ball[]` collection; route ball↔paddle and ball↔brick colliders, `followPaddle`, and the per-row speed ramp over every ball
- [x] 6.2 On catching a multiball power-up, spawn `MULTIBALL_EXTRA_COUNT` extra balls from an active ball's position with diverging velocities
- [x] 6.3 Update the bottom-edge loss logic: if other balls remain, remove only the lost ball silently (no `ball-lost`, no reset); when the last ball is lost, emit `ball-lost` and run the existing reset/lives flow unchanged

## 7. Scene wiring: HUD indicator and restart cleanup

- [x] 7.1 In `src/scenes/UIScene.ts`, listen for `powerup-collected` / `powerup-expired` and show an active wide-paddle indicator with remaining time; clear it on expiry (event-driven, no game logic in `UIScene`)
- [x] 7.2 Extend the existing `score-and-lives` restart path in `GameScene` to destroy all power-up entities and extra balls, cancel the wide-paddle timer, reset the paddle width, and resume with a single ball

## 8. Review and Update Existing Unit Tests (MANDATORY)

- [x] 8.1 Review existing tests for regressions from the ball-collection refactor; ensure `powerUps` tests fully cover the drop/selection scenarios; smoke-test `PowerUp` and updated object/scene construction where feasible

## 9. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 9.1 Run targeted tests: `npm test -- tests/systems/powerUps.test.ts`
- [x] 9.2 Run the full suite `npm test` and confirm it is green
- [x] 9.3 Confirm the `src/systems/` coverage target (≥90%) holds for the touched logic

## 10. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 10.1 Run `npm run lint` and `npm run format:check`; confirm clean
- [x] 10.2 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertions introduced

## 11. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 11.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` confirming the canvas renders at 800×600 and gameplay starts
- [x] 11.2 Verify destroying bricks occasionally drops a falling power-up (distinct color + glyph) and that `powerup-dropped` fires; verify an uncaught power-up is removed at the bottom edge
- [x] 11.3 Verify catching a wide-paddle power-up widens the paddle, the HUD shows a countdown, the paddle reverts after the duration (and stays on-screen at the edges), and re-catching refreshes the timer without stacking
- [x] 11.4 Verify catching a multiball power-up spawns extra balls that bounce and destroy bricks; verify losing a non-last ball costs no life and losing the last ball triggers the normal `ball-lost` reset/lives flow
- [x] 11.5 Verify restarting from an end screen clears all power-up entities/extra balls, cancels the wide-paddle effect, and resumes with a single normal-width paddle and one ball
- [x] 11.6 Capture snapshots evidencing each verified scenario; close the browser session

## 12. Update Technical Documentation (MANDATORY)

- [x] 12.1 Add a **Power-ups** section to `docs/game-design.md` (types, drop chance, durations, multiball last-ball loss rule) and extend the scene-event contract in `docs/frontend-standards.md` with `powerup-dropped`, `powerup-collected`, and `powerup-expired`
