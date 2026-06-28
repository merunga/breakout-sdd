## Why

The bricks change gives the game an objective but no feedback: destroying bricks and losing the ball produce events that nothing consumes, so the player cannot see how they are doing or reach a conclusion. Scoring, lives, and end-game screens turn the existing mechanics into a complete, winnable/losable game (issue #4).

## What Changes

- Introduce **scoring**: each `brick-destroyed` event awards points by row per `docs/game-design.md` (top row 50 → bottom row 10, in steps of 10). Running score is tracked authoritatively in `GameScene`.
- Introduce **lives**: the game starts with `STARTING_LIVES` (3). Each `ball-lost` event subtracts one life. While lives remain, the ball resets on the paddle and relaunches on input (existing behavior); when the last life is lost, the game ends instead of relaunching.
- Add a **HUD** in `UIScene`: live score and lives readouts that update by listening to `GameScene` state events, rendered as an overlay above the play field.
- Add a **Game Over state**: when lives reach 0, stop the ball and surface a "Game Over" screen showing the final score, restartable with Space or pointer.
- Add a **Victory state**: on `level-cleared`, surface a "You Win" screen showing the final score, restartable with Space or pointer. This replaces the minimal placeholder "You Win" state from the bricks change with the real HUD-driven screen.
- Add **restart**: from either end screen, restarting resets score, lives, the brick grid, and the ball to a fresh game.
- Extract the score/lives state transitions into pure, unit-tested `systems/` logic (point-per-row mapping and a game-state reducer over the `brick-destroyed` / `ball-lost` / `level-cleared` events) with no Phaser dependency.

Out of scope (later changes): power-ups (#5), multi-hit bricks, persistent high scores, and sound.

## Capabilities

### New Capabilities
- `score-and-lives`: Score and lives tracking with end-game flow — per-row point scoring driven by `brick-destroyed`, a 3-life counter decremented by `ball-lost`, a HUD in `UIScene` showing score and lives, Game Over (0 lives) and Victory (`level-cleared`) screens showing the final score, and restart that resets the game to its initial state.

### Modified Capabilities
<!-- None at the spec level. The `paddle-and-ball` and `bricks` capabilities are not yet archived into openspec/specs/, and their existing requirements are unchanged: the ball still emits `ball-lost` and resets/relaunches on loss. The new lives-gating (at 0 lives the game ends instead of relaunching) is GameScene orchestration owned by the `score-and-lives` capability, so it is captured there as an ADDED requirement rather than a delta. -->


## Impact

- **New code**: `src/systems/scoring.ts` + `tests/systems/scoring.test.ts` (pure point-per-row mapping and game-state reducer).
- **Modified code**: `src/config.ts` (`BRICK_ROW_POINTS`, `STARTING_LIVES`), `src/scenes/GameScene.ts` (track score/lives, gate ball reset on lives, emit state/end-game events, orchestrate restart), `src/scenes/UIScene.ts` (HUD text and end-game overlays listening to `GameScene` events).
- **Events**: introduces `score-changed` (`{ score }`), `lives-changed` (`{ lives }`), and `game-over` (`{ score }`) on the `GameScene` emitter, consumed by `UIScene`; consumes the existing `ball-lost`, `brick-destroyed`, and `level-cleared` events.
- **Dependencies**: none new — Phaser 3 Arcade physics and Vitest already in place.
- **Docs**: update the `docs/frontend-standards.md` scene-event contract with the new events; `docs/game-design.md` scoring/lives values already documented and stay consistent.
- **Assets**: none — text and generated textures only.
