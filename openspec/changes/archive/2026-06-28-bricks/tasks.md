## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create/switch to feature branch `feature/003-bricks` (based on the paddle-and-ball branch, since neither it nor the scaffold is merged to `main`)
- [x] 0.2 Verify current branch is `feature/003-bricks`

## 1. Config constants

- [x] 1.1 Add brick + ramp constants to `src/config.ts`: `BRICK_COLS` (8), `BRICK_ROWS` (5), `BRICK_WIDTH`, `BRICK_HEIGHT`, `BRICK_GAP`, `BRICK_TOP_OFFSET`, `BRICK_SIDE_OFFSET`, `BALL_SPEED_MAX` (450), `BALL_SPEED_ROW_INCREMENT` (0.05); reuse existing `BRICK_ROW_COLORS`

## 2. Systems: Grid layout + speed ramp (TDD)

- [x] 2.1 Write failing Vitest test `tests/systems/brickGrid.test.ts`: count = cols×rows, per-row color mapping, horizontally centered with equal side margins, no overlap
- [x] 2.2 Implement `src/systems/brickGrid.ts` `buildBrickGrid(layout)` returning `{ col, row, x, y, color }[]` (Phaser-free) until tests pass
- [x] 2.3 Write failing Vitest test for `nextBallSpeed(current, increment, cap)`: +5% increase, and clamp to the 450 cap
- [x] 2.4 Implement `nextBallSpeed` (in `src/systems/brickGrid.ts` or a small `src/systems/ballSpeed.ts`) until tests pass

## 3. Objects: BrickGrid and Ball speed

- [x] 3.1 Add `src/objects/BrickGrid.ts` wrapping a `Phaser.Physics.Arcade.StaticGroup`: build bricks from `buildBrickGrid` (generated rectangle textures), expose the group, `remaining()`, `remainingInRow(row)`, and `destroy(brick) -> row`
- [x] 3.2 Extend `src/objects/Ball.ts` with a mutable `currentSpeed` (init `BALL_SPEED`) used by paddle/wall bounces, plus `setSpeed(speed)` that rescales the current velocity to the new magnitude

## 4. Scene wiring

- [x] 4.1 In `src/scenes/GameScene.ts`, instantiate `BrickGrid` and add a `physics.add.collider(ball, brickGroup, onHit)`
- [x] 4.2 In `onHit`: destroy exactly one brick (active-state guard), emit `brick-destroyed { row }`; if that row is now empty, apply `nextBallSpeed` via `ball.setSpeed`
- [x] 4.3 When `remaining() === 0`: emit `level-cleared`, stop the ball, and show a minimal "You Win" state

## 5. Review and Update Existing Unit Tests (MANDATORY)

- [x] 5.1 Review existing tests for regressions; ensure `brickGrid` and `nextBallSpeed` tests fully cover the spec scenarios; smoke-test object/scene construction where feasible

## 6. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 6.1 Run targeted tests: `npm test -- tests/systems/brickGrid.test.ts`
- [x] 6.2 Run the full suite `npm test` and confirm it is green
- [x] 6.3 Confirm the `src/systems/` coverage target (≥90%) holds for touched logic

## 7. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Run `npm run lint` and `npm run format:check`; confirm clean
- [x] 7.2 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertions introduced

## 8. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 8.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` confirming the 8×5 grid renders with per-row colors
- [x] 8.2 Verify the ball bounces off bricks and destroys exactly one brick per contact, emitting `brick-destroyed`
- [x] 8.3 Verify clearing a full row increases the ball speed by 5% up to the 450 cap
- [x] 8.4 Verify clearing all bricks emits `level-cleared`, stops the ball, and shows the "You Win" state
- [x] 8.5 Capture snapshots evidencing each verified scenario; close the browser session

## 9. Update Technical Documentation (MANDATORY)

- [x] 9.1 Update `docs/frontend-standards.md` event contract (`brick-destroyed`, `level-cleared`) and confirm `docs/game-design.md` stays consistent (grid, ramp)
