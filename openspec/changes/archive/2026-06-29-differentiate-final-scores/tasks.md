## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create feature branch `feature/013-differentiate-final-scores`, stacked on the current `feature/012-high-scores` branch (per project branching rules)
- [x] 0.2 Verify branch creation and current branch status

## 1. Config constants

- [x] 1.1 Add `COMBO_MULTIPLIER_MAX` (5) and `LIVES_BONUS_PER_LIFE` (500) to `src/config.ts` with doc comments referencing `docs/game-design.md`
- [x] 1.2 Add combo-popup presentation tunables to `src/config.ts` (font size, color from `THEME`, rise distance in px, fade duration in ms) — no magic numbers in the scene

## 2. Systems: Combo multiplier + lives bonus (TDD, pure logic)

- [x] 2.1 Write failing Vitest specs in `tests/systems/scoring.test.ts` for: `comboMultiplier` curve and cap at `COMBO_MULTIPLIER_MAX`; combo increment with multiplied points on consecutive `brick-destroyed`; reset on `paddle-hit`, `ball-lost`, and `level-cleared`; lives bonus applied exactly once on the final-level win and **not** on Game Over; `combo` starts at 0 in `initialGameState`; immutability and terminal-state guards preserved
- [x] 2.2 Update existing specs in `tests/systems/scoring.test.ts` ("accumulates score", `initialGameState`) for the new `combo` field and multiplied scoring
- [x] 2.3 Add `combo: number` to `GameState` (init 0) and `{ type: 'paddle-hit' }` to `GameEvent` in `src/systems/scoring.ts`
- [x] 2.4 Add exported `comboMultiplier(combo)` helper (`min(combo, COMBO_MULTIPLIER_MAX)`), mirroring `pointsForRow`
- [x] 2.5 Update `reduceGameState`: `brick-destroyed` increments combo then awards `pointsForRow(row) × comboMultiplier(combo)`; `paddle-hit` resets combo (no score/lives change); `ball-lost` also resets combo; `level-cleared` resets combo on both advance and win branches and adds `lives × LIVES_BONUS_PER_LIFE` to score on the win transition
- [x] 2.6 Run the scoring specs until green

## 3. Scene wiring (thin, event-driven)

- [x] 3.1 In `GameScene.onBallPaddle`, apply `paddle-hit` via `applyEvent` only on a real bounce (after the `isResting` and `stickyActive` early-returns, at `bounceOffPaddle`) — caught/resting balls must not reset the combo
- [x] 3.2 In `GameScene.onBrickHit`, after `applyEvent({ type: 'brick-destroyed', row })`, read `comboMultiplier(this.state.combo)`; if ≥ 2 spawn the popup
- [x] 3.3 Add a private `showComboPopup(x, y, multiplier)` helper alongside `burstBrick`/`chipBrick`: asset-free `×N` Text that tweens up and fades, then self-destroys (presentation only; no score feedback). Confirm `UIScene`/HUD is untouched

## 4. Review and Update Existing Unit Tests (MANDATORY)

- [x] 4.1 Review all tests touching `GameState`/`reduceGameState`; update for the `combo` field and multiplied scoring; add any missing `systems/` coverage for the new behavior

## 5. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 5.1 Run targeted tests: `npm test -- tests/systems/scoring.test.ts`
- [x] 5.2 Run the full suite `npm test` and confirm green
- [x] 5.3 Confirm the coverage target in `docs/frontend-standards.md` holds for the touched `src/systems/scoring.ts` logic

## 6. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 6.1 Run `npm run build`; confirm zero TS errors and no `any` / non-null assertion introduced
- [x] 6.2 Run `npm run lint` and `npm run format:check`; confirm clean

## 7. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` to confirm the canvas renders at 800x600
- [x] 7.2 Verify a destruction streak shows the floating `×N` popup (≥ ×2) and the score jumps super-linearly during the run
- [x] 7.3 Verify the combo resets after a paddle bounce and after a lost ball (next destruction scores at ×1, no popup)
- [x] 7.4 Verify the win screen shows the lives-remaining bonus added to the final score, and that Game Over shows no bonus
- [x] 7.5 Capture snapshots evidencing each verified scenario; close the browser session

## 8. Update Technical Documentation (MANDATORY)

- [x] 8.1 Update `docs/game-design.md` Scoring/Lives sections: combo multiplier (definition, reset triggers, cap), and the lives-remaining victory bonus
- [x] 8.2 Update `docs/frontend-standards.md` state/events notes: `GameState.combo`, the `paddle-hit` reducer event, and that score now includes the combo multiplier and end-of-game lives bonus
