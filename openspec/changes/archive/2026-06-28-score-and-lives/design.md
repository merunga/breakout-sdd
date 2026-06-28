## Context

`paddle-and-ball` and `bricks` established the full mechanic on an 800×600 Arcade canvas and emit three events on the `GameScene` emitter: `ball-lost` (bottom-edge loss), `brick-destroyed { row }` (one per hit, `row` 0-indexed top→bottom), and `level-cleared` (grid emptied, ball already stopped, minimal "You Win" placeholder). Nothing consumes these yet. `UIScene` exists as an empty overlay launched on top of `GameScene` via `scene.launch`. `config.ts` defines `BRICK_ROWS` (5) and `BRICK_ROW_COLORS`; `docs/game-design.md` fixes the scoring table (top row 50 → bottom row 10, step 10), starting lives (3), and the end-game/restart rules. This change consumes the existing events to drive score, lives, a HUD, and Game Over / Victory screens with restart, following the standards: thin scenes, pure testable logic in `systems/`, constants in `config.ts`, event-based scene communication, generated/text rendering (no assets).

## Goals / Non-Goals

**Goals:**
- Per-row scoring (50/40/30/20/10 by row index) awarded on `brick-destroyed`.
- A 3-life counter decremented on `ball-lost`; reset/relaunch only while lives remain.
- A HUD in `UIScene` showing live score and lives.
- Game Over screen (0 lives) and Victory screen (`level-cleared`), each showing final score and restartable with Space or pointer.
- Restart resets score, lives, the brick grid, and the ball to a fresh game.
- Score/lives state transitions extracted as pure, unit-tested logic with no Phaser dependency.

**Non-Goals:**
- Power-ups (#5), multi-HP bricks, persistent high scores, sound.
- Changing paddle/ball/brick mechanics or the existing event payloads.
- Animated transitions or styled UI beyond plain text overlays.

## Decisions

- **`GameScene` is the single source of truth for game state; `UIScene` is pure presentation.** `GameScene` holds `score`, `lives`, and a `status` (`'playing' | 'over' | 'won'`), updates them in response to its own gameplay events, and emits derived state events for the HUD. *Rationale:* keeps one authority for lifecycle and avoids two scenes diverging. *Alternative:* `UIScene` listens to raw `brick-destroyed`/`ball-lost` and computes score/lives itself — rejected: duplicates game logic in the view and splits authority.

- **Pure score/lives logic in `systems/scoring.ts`.** Export `pointsForRow(row)` → `(BRICK_ROWS - row) * 10` (row 0 = 50 … row 4 = 10), and a pure reducer `reduceGameState(state, event)` that maps `{ score, lives, status }` + an event (`brick-destroyed` / `ball-lost` / `level-cleared`) to the next state. *Rationale:* all non-trivial rules (point mapping, life decrement, win/lose transitions, the 0-life gate) become unit-testable without Phaser; `GameScene` just feeds events in and renders/emits the result. *Alternative:* inline the arithmetic in `GameScene` — rejected, untestable in Vitest and against the standards.

- **Lives-gating on ball loss lives in the reducer, applied by `GameScene`.** On `ball-lost`: decrement lives; if lives remain → `status` stays `'playing'` (scene resets and relaunches the ball as today); if lives reach 0 → `status` becomes `'over'` and `GameScene` stops the ball instead of relaunching. *Rationale:* expresses the new behavior as orchestration owned by this capability without modifying the `paddle-and-ball` reset/relaunch requirement. *Alternative:* a `paddle-and-ball` delta spec — rejected: that capability is not archived into `openspec/specs/` yet, so there is no base requirement to delta against (the `bricks` change handled its coupling the same way).

- **Derived HUD events: `score-changed { score }`, `lives-changed { lives }`, `game-over { score }`.** `GameScene` emits `score-changed`/`lives-changed` whenever those values change and `game-over` when `status` becomes `'over'`; it reuses the existing `level-cleared` for the win screen. `UIScene` subscribes via `this.scene.get('GameScene').events.on(...)`. *Rationale:* the view never reaches into game state; a small, explicit event contract. *Alternative:* shared Phaser registry values — viable but less explicit than named events already used across the project.

- **End screens and their restart input live in `UIScene`; restart re-initializes via scene restart.** `UIScene` renders the Game Over / Victory overlay (with the final score it already tracks from `score-changed`) and, while an end screen is shown, listens for Space / pointer. On restart it calls `this.scene.get('GameScene').scene.restart()` and resets its own HUD/overlay. `GameScene.create()` re-initializes `score`/`lives`/`status` and broadcasts the initial `score-changed`/`lives-changed` so a fresh game starts from a known HUD. *Rationale:* the topmost scene owns the screen the player interacts with; re-running `create()` is the simplest correct reset of grid+ball+paddle. *Alternative:* mutate-in-place reset of every object — rejected, more code and easy to miss state.

- **Initial HUD broadcast at end of `GameScene.create()`.** After `UIScene` is launched and listening, `GameScene` emits the starting `score-changed { 0 }` and `lives-changed { 3 }`. *Rationale:* guarantees the HUD shows correct values on first load and after restart without `UIScene` reaching into `GameScene` state.

## Risks / Trade-offs

- **Cross-scene listener lifecycle / duplicate handlers** (re-subscribing on restart could double-count) → register `GameScene` event listeners in `UIScene.create()` and rely on scene restart recreating listeners cleanly; avoid stacking by not subscribing outside `create()`.
- **Init ordering between scenes** (HUD emitted before `UIScene` subscribes shows stale values) → emit the initial `score-changed`/`lives-changed` at the end of `GameScene.create()` after `scene.launch('UIScene')`, and have `UIScene` subscribe in its own `create()`; if ordering proves racy, `UIScene` reads initial constants (`STARTING_LIVES`, score 0) directly.
- **Double restart trigger** (Space and pointer both fire, or input leaks to `GameScene`) → gate restart input on `UIScene` only while an end screen is active and consume it once (one-shot), tearing down the overlay before restarting.
- **Win vs. last-life race** (final brick destroyed on the same step the ball is lost) → the reducer resolves `level-cleared` to `'won'` and `ball-lost`-to-zero to `'over'`; `GameScene` ignores further state events once `status` is terminal, so the first terminal transition wins.
- **Scene/HUD behavior is hard to assert in Vitest** → unit-test `pointsForRow` and `reduceGameState` exhaustively (per-row points, decrement, 0-life gate, win/lose transitions, terminal-state idempotence) and verify the integrated HUD/screens/restart via the mandatory Playwright MCP browser pass.
