## Why

The game currently shows a final score on the end screens but forgets it the moment the player restarts or closes the tab — there is nothing to beat across sessions and no record of a good run. A persistent top-5 high-score table with player initials gives the player a reason to keep playing and a target to chase.

## What Changes

- Add a pure, Phaser-free `high-scores` system module that manages a top-5 table of `{ initials, score }` entries (sorted descending), with `qualifies`, `insert`, and `localStorage` load/save. Initials are exactly 3 uppercase A–Z characters. Corrupt or missing storage falls back to an empty table without throwing.
- Persist the table in `localStorage` under a single namespaced key (`spec-breaker:highscores`) as JSON, so scores survive restarts and sessions.
- Show the current best as a `HI <score>` readout in the HUD near the live score (`UIScene`, reusing `retroStyle`/`THEME`), updating immediately when a new high score is set.
- On Game Over and on Victory, if the final score qualifies, present an initials-entry overlay **before** the restart prompt: three slots filled by typing A–Z, Backspace to correct, Enter or Space to confirm. Confirming inserts and persists the entry. Non-qualifying runs go straight to the existing end screen.
- List the top 5 (rank + initials + score, e.g. `1  ABC  9999`) on the welcome screen, reusing the overlay-panel styling; an empty table renders gracefully.
- Restart and the welcome screen reflect the freshly persisted table without a page reload.
- Update `docs/game-design.md` with a High Scores section and adjust the Scenes/Controls notes for the initials-entry input.

This change is purely additive: `GameScene` and its reducer are untouched. All high-score state, the HUD readout, the initials overlay, and the welcome-screen list live in `UIScene` (which already owns the HUD, welcome, and end screens and receives `game-over`/`game-won` with the final score) plus the new pure module.

## Capabilities

### New Capabilities
- `high-scores`: A persistent top-5 high-score table with initials — the pure persistence/qualification/insertion module, `localStorage` storage with safe fallback, the HUD `HI` readout, the initials-entry overlay that gates a qualifying end screen, and the welcome-screen top-5 list.

### Modified Capabilities
<!-- None. The welcome-screen and score-and-lives capabilities keep all existing
     requirements (controls + objective on the welcome screen; score/lives HUD and
     end-screen restart). The high-scores capability adds new requirements that
     surface on the same shared scene without making any existing requirement
     false: the welcome screen still lists controls/objective and additionally
     lists top scores; the end screen still restarts on Space/click and is merely
     preceded by the initials overlay for qualifying runs. -->

## Impact

- **New code**: `src/systems/highScores.ts` (pure module), `tests/systems/highScores.test.ts`.
- **Modified code**: `src/scenes/UIScene.ts` (HI HUD readout, initials-entry overlay, welcome-screen top-5 list, persistence wiring on confirm/restart), `src/config.ts` (storage key, table size, initials length, and any HI/overlay layout constants).
- **Docs**: `docs/game-design.md` (new High Scores section; Scenes and Controls updates).
- **Storage/runtime**: introduces `localStorage` usage gated behind an injectable storage accessor so the pure module stays unit-testable in the node test environment and degrades safely when storage is unavailable (e.g. private mode).
- **Unchanged**: `GameScene.ts`, `src/systems/scoring.ts`, and the gameplay event flow.
