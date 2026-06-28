## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create/switch to feature branch `feature/002-paddle-and-ball` (based on the scaffold branch, since `project-scaffold` is not yet merged to `main`)
- [x] 0.2 Verify current branch is `feature/002-paddle-and-ball` and the working tree is clean

## 1. Config constants

- [x] 1.1 Add paddle/ball constants to `src/config.ts`: `PADDLE_WIDTH`, `PADDLE_HEIGHT`, `PADDLE_Y`, `PADDLE_SPEED` (400), `PADDLE_COLOR`, `BALL_SIZE`/`BALL_RADIUS`, `BALL_SPEED` (300), `BALL_COLOR`, `MAX_BOUNCE_ANGLE_DEG` (60)

## 2. Systems: Bounce-angle logic (TDD)

- [x] 2.1 Write failing Vitest test `tests/systems/bounceAngle.test.ts` covering: center hit → straight up (`vx≈0`, `vy<0`), full left/right edge → ±60° toward that side, offsets beyond the edge clamp to ±60°, and speed magnitude preserved (`hypot(vx,vy)≈speed`)
- [x] 2.2 Implement `src/systems/bounceAngle.ts` `paddleBounceVelocity(hitOffset, paddleHalfWidth, speed)` (Phaser-free) until the tests pass

## 3. Objects: Paddle and Ball

- [x] 3.1 Add `src/objects/Paddle.ts` (Arcade body, generated texture): keyboard `update(delta)` at `PADDLE_SPEED`, pointer-follow, horizontal clamp via `clamp()` from `src/systems/clamp.ts`
- [x] 3.2 Add `src/objects/Ball.ts` (Arcade body, generated texture): `resetOn(paddle)`, `launch()`, and apply `paddleBounceVelocity` on paddle collision; world-bounds bounce with bottom collision disabled

## 4. Scene wiring

- [x] 4.1 In `src/scenes/GameScene.ts`, remove the placeholder text and instantiate Paddle + Ball; set world bounds with the bottom open
- [x] 4.2 Wire input: arrow keys + pointer move for the paddle; Space / pointer-down to launch the resting ball
- [x] 4.3 Add the ball↔paddle Arcade collider with the custom bounce callback; in `update(_, delta)` drive paddle movement, keep a resting ball on the paddle, and detect bottom-edge loss → emit `ball-lost` and reset the ball

## 5. Review and Update Existing Unit Tests (MANDATORY)

- [x] 5.1 Review existing tests for regressions; ensure `bounceAngle` tests fully cover the spec scenarios; smoke-test object/scene construction only where feasible

## 6. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 6.1 Run targeted tests: `npm test -- tests/systems/bounceAngle.test.ts`
- [x] 6.2 Run the full suite `npm test` and confirm it is green
- [x] 6.3 Confirm the `src/systems/` coverage target (≥90%) holds for touched logic

## 7. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Run `npm run lint` and `npm run format:check`; confirm clean
- [x] 7.2 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertions introduced

## 8. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 8.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` confirming the canvas renders at 800×600
- [x] 8.2 Verify the paddle moves with arrow keys and the pointer, and is clamped to the canvas edges
- [x] 8.3 Verify the ball launches on input, bounces off walls, and bounces off the paddle with a center-vs-edge-dependent angle
- [x] 8.4 Verify the ball lost below the paddle emits reset behavior (ball returns to rest on the paddle, relaunches on input)
- [x] 8.5 Capture snapshots evidencing each verified scenario; close the browser session

## 9. Update Technical Documentation (MANDATORY)

- [x] 9.1 Update `docs/frontend-standards.md` (event contract: `ball-lost`) and confirm `docs/game-design.md` stays consistent; update `development_guide.md` only if workflow changed
