## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Confirm work is on `feature/004-score-and-lives` (created during `/opsx:ff`); never commit on `main`
- [x] 0.2 Verify current branch and clean status before code changes

## 1. Systems: Scoring & game-state logic (TDD)

- [x] 1.1 Write failing Vitest tests in `tests/systems/scoring.test.ts` covering: `pointsForRow` returns 50/40/30/20/10 for rows 0–4; `reduceGameState` accumulates score across `brick-destroyed`, decrements lives on `ball-lost`, transitions to `over` at 0 lives, transitions to `won` on `level-cleared`, and ignores further events once terminal
- [x] 1.2 Add `BRICK_ROW_POINTS` (`[50, 40, 30, 20, 10]`) and `STARTING_LIVES` (`3`) to `src/config.ts` (no inlined literals)
- [x] 1.3 Implement `src/systems/scoring.ts` (`pointsForRow`, `reduceGameState`, `GameStatus`/state types) as pure logic with no Phaser dependency until the tests pass

## 2. Scene wiring: GameScene state & events

- [x] 2.1 In `GameScene`, hold `score`/`lives`/`status`, subscribe to its own `brick-destroyed`/`ball-lost`/`level-cleared`, and feed them through `reduceGameState`
- [x] 2.2 Emit `score-changed { score }` and `lives-changed { lives }` on each change, `game-over { score }` when status becomes `over`, and reuse `level-cleared` for the win screen
- [x] 2.3 Gate ball reset/relaunch on remaining lives: stop the ball (no relaunch) at 0 lives and on win; ignore state events once terminal
- [x] 2.4 Broadcast initial `score-changed { 0 }` / `lives-changed { 3 }` after launching `UIScene`; implement restart that re-initializes the game via `scene.restart()`

## 3. Scene wiring: UIScene HUD & end screens

- [x] 3.1 In `UIScene`, render the score and lives HUD text overlay and subscribe to `GameScene` state events (`this.scene.get('GameScene').events`)
- [x] 3.2 Render the Game Over and Victory ("You Win") overlays, each showing the final score
- [x] 3.3 While an end screen is active, handle Space / pointer once to restart `GameScene` and clear the HUD/overlay

## 4. Review and Update Existing Unit Tests (MANDATORY)

- [x] 4.1 Add/adjust tests for new `systems/scoring.ts` behavior; confirm no existing `systems/` tests regress

## 5. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 5.1 Run targeted tests: `npm test -- tests/systems/scoring.test.ts`
- [x] 5.2 Run the full suite `npm test` and confirm it is green
- [x] 5.3 Confirm the `src/systems/` coverage target (≥90%) holds for touched logic

## 6. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 6.1 Run `npm run lint` and `npm run format:check`; confirm clean
- [x] 6.2 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertions introduced

## 7. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` confirming the canvas renders at 800×600 with the HUD showing score 0 and 3 lives
- [x] 7.2 Destroy bricks across different rows and verify the score increments by the correct per-row value (top 50 … bottom 10)
- [x] 7.3 Lose the ball and verify lives decrement by one and the ball resets on the paddle and relaunches while lives remain
- [x] 7.4 Lose the final life and verify the ball stops (no relaunch) and a Game Over screen with the final score is shown
- [x] 7.5 Clear all bricks and verify the Victory ("You Win") screen with the final score is shown
- [x] 7.6 From an end screen, press Space (or click) and verify the game restarts: score 0, 3 lives, full grid, ball on paddle, overlay dismissed
- [x] 7.7 Capture snapshots evidencing each verified scenario; close the browser session

## 8. Update Technical Documentation (MANDATORY)

- [x] 8.1 Add `score-changed`, `lives-changed`, and `game-over` to the `docs/frontend-standards.md` scene-event contract; confirm `docs/game-design.md` scoring (50–10) and lives (3) stay consistent
