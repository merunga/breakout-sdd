## 0. Feature branch (MUST BE FIRST)

- [x] 0.1 Create and switch to `feature/012-high-scores`, branched from `feature/011-level-progression` (the top of the stacked chain that this change extends — not `main`). Verify `src/` is populated after switching.

## 1. Config constants

- [x] 1.1 Add a failing assertion in `tests/config.test.ts` for the new constants: `HIGH_SCORES_STORAGE_KEY === 'spec-breaker:highscores'`, `HIGH_SCORES_MAX === 5`, `INITIALS_LENGTH === 3`.
- [x] 1.2 Add `HIGH_SCORES_STORAGE_KEY`, `HIGH_SCORES_MAX`, and `INITIALS_LENGTH` to `src/config.ts` (no inline literals elsewhere); make 1.1 pass.

## 2. Pure high-score module (TDD)

- [x] 2.1 Write failing tests in `tests/systems/highScores.test.ts` for `qualifies(table, score)`: any non-negative score (incl. `0`) qualifies while the table holds fewer than `HIGH_SCORES_MAX` entries; on a full table it returns `true` only when `score` is strictly greater than the lowest entry, and `false` when equal or below.
- [x] 2.2 Write failing tests for `insert(table, entry)`: returns a new table sorted descending and clamped to `HIGH_SCORES_MAX`, does not mutate the input, drops the displaced lowest entry, and on a score tie keeps existing entries ranked ahead of the newly inserted one.
- [x] 2.3 Write failing tests for `loadHighScores(storage)` with an injected in-memory `StorageLike`: missing key → empty table; malformed JSON → empty table; entries with bad shape/initials/score → empty table; valid-but-unsorted/oversized data → sorted descending and clamped; none throw.
- [x] 2.4 Write failing tests for `saveHighScores(table, storage)`: a save then `loadHighScores` round-trips equal (sorted, clamped); a storage whose `setItem` throws does not propagate (no throw).
- [x] 2.5 Write failing tests for `isValidInitials`: exactly 3 uppercase A–Z passes; wrong length, lowercase, digits, or non-letters fail.
- [x] 2.6 Implement `src/systems/highScores.ts` (pure, Phaser-free): types `HighScoreEntry`/`HighScoreTable`/`StorageLike`, the functions above, a `defaultStorage()` accessor that returns `globalThis.localStorage` when present (no-op otherwise), and total/validating load + try/catch save. Make all of section 2 green.

## 3. HUD `HI` readout (UIScene)

- [x] 3.1 In `UIScene.create()`, load the table (`loadHighScores()`) and store it in memory as the source of truth; render a `HI <score>` readout below the center `SCORE` line using `retroStyle`/`NUP_STYLE`, showing the persisted best or `HI 0` when empty.
- [x] 3.2 Reset the `HI` readout from the in-memory table in `resetHudAndRestart` so a restart reflects newly inserted entries without reload.
- [x] 3.3 Render `SCORE` and `HI` together on a single centered HUD line (e.g. one centered `SCORE <n>   HI <m>` text), so the high score sits beside the live score and the pair stays centered as a group — not on a second line beneath the score. Rebuild the combined text on both `score-changed` and on a confirmed high score, and on reset. — verified: HUD shows `SCORE 0   HI 0`, updates to `SCORE 400   HI 400` after a confirmed high score.

## 4. Initials-entry overlay (UIScene)

- [x] 4.1 In `onGameOver`/`onGameWon`, branch on `qualifies(table, score)`: when it does not qualify, show the normal end screen directly (existing behavior); when it qualifies, show the initials-entry overlay first.
- [x] 4.2 Build the initials overlay on the shared `buildOverlayPanel` styling with three slots; wire `keydown` input — A–Z fills the next empty slot, Backspace clears the last filled slot, letters past the third are ignored, and Enter or Space confirm only when all three slots are filled.
- [x] 4.3 On confirm: `insert` the `{ initials, score }` entry, `saveHighScores`, update the in-memory table and the HUD `HI` readout, remove the overlay's key handlers, dismiss the overlay, then show the normal end screen. Defer the end screen's Space/click restart binding (e.g. `time.delayedCall(0, …)`) so the confirming key press does not cascade into a restart.
- [x] 4.4 Size the initials overlay panel to fit its widest line (grow width to `max(END_PANEL_WIDTH, widest + 2·paddingX)`, mirroring `buildOverlayPanel`), so the input hint never overflows the panel frame. — verified: hint fits inside the widened panel.
- [x] 4.5 Dispose the running `Phaser.Game` on Vite HMR (`import.meta.hot.dispose`) in `main.ts`, so editing during development cannot stack multiple live game instances — without it, one confirm keypress was handled by every stale `UIScene`, saving the score many times. — verified: on a fresh load, confirming with Enter inserts exactly one entry (repeated Enter does not duplicate).

## 5. Welcome-screen top-5 list (UIScene)

- [x] 5.1 Extend `buildOverlayPanel` to grow the panel height to fit its content (title + body lines), mirroring the existing width-growth logic, so added rows stay inside the panel.
- [x] 5.2 In `showWelcomeScreen`, append a high-scores section listing the top `HIGH_SCORES_MAX` entries as `rank  initials  score` rows from the in-memory table; render a graceful "No high scores yet" line when the table is empty.
- [x] 5.3 Column-align the rows: right-align the score column (`padStart` to the widest score's digit count) so every row is the same character width and, under the monospace HUD font, the rank/initials/score columns line up vertically across rows.

## 6. Review and update existing unit tests (MANDATORY)

- [x] 6.1 Review `tests/config.test.ts` and the systems suite for any assertion affected by the new constants/module; update as needed so the suite reflects the change (no stale expectations).

## 7. Run unit tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Run `npm test -- tests/systems/highScores.test.ts tests/config.test.ts`, then the full `npm test`; capture the pass/fail summary and resolve any regression. Confirm the 90% coverage target holds for the new `src/systems/highScores.ts` logic. — 125 tests pass; highScores.ts at 100% stmts / 96.66% branch / 100% lines.

## 8. Type-check, lint, and build gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 8.1 Run `npm run lint` and `npm run format:check`; fix any violation.
- [x] 8.2 Run `npm run build`; confirm zero TypeScript errors and that no `any` or non-null assertion was introduced.

## 9. Browser verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 9.1 Start `npm run dev`, `browser_navigate` to the local URL, and `browser_snapshot` to confirm the canvas renders at 800×600 and the welcome screen lists high scores (or "No high scores yet" on a fresh table). — verified: empty table shows "No high scores yet"; canvas renders (Scale.FIT).
- [x] 9.2 Verify the HUD shows `HI <score>` near the live score, and that it updates immediately after a new high score is confirmed. — verified: `HI` sits under `SCORE`; updated `HI 0`→`HI 400` on confirm.
- [x] 9.3 Drive a qualifying end-game (use the `Shift`+`L` dev skip to reach Victory quickly): confirm the initials overlay appears before the end screen, that typing A–Z fills slots, Backspace corrects, and Enter/Space confirms — and that confirming with Space lands on the end screen rather than instantly restarting. — verified via real keyboard: typed ABC→D ignored→Backspace→ABE; Space confirmed and landed on the YOU WIN end screen (status stayed `won`, not restarted).
- [x] 9.4 Verify a non-qualifying run (once the table is full with higher scores) goes straight to the end screen with no overlay, and that after restart the welcome screen / HUD reflect the persisted table without a page reload. Capture snapshots evidencing each scenario; close the browser session. — verified: full table → score 10 Game Over went straight to end screen (no overlay, table unmutated); restart kept `HI 400` without reload; reload showed welcome top-5 (`1 ABE 900`…`5 EVE 500`).

## 10. Update technical documentation (MANDATORY)

- [x] 10.1 Add a High Scores section to `docs/game-design.md` (top-5 table, initials, `localStorage` key, qualify/insert rules, HUD `HI`, welcome-screen list) and update the Scenes row (UIScene now also owns the high-score HUD/overlay/welcome list) and the Controls notes (initials-entry input: A–Z, Backspace, Enter/Space).
- [x] 10.2 Update `docs/frontend-standards.md` only if the scene event contract or project structure notes need it (the new `src/systems/highScores.ts` module; no new GameScene events were added). — added the module to the pure-helpers layering note + the injectable-storage convention; the Scene events contract is unchanged (no new events).
