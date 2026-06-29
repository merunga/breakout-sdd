## Why

Today the score is purely additive and deterministic: every `brick-destroyed` adds a fixed per-row value, and winning requires clearing every brick across all 10 fixed-layout levels — so every finisher ends with the identical total. Skill, survival, and consistency don't show up in the score, which makes the new high-score leaderboard (#25 / `high-scores`) meaningless because every winner ties. This change rewards skilful, low-death play so finishers are ranked by **how** they played.

## What Changes

- Add a **combo multiplier**: consecutive brick destructions between paddle bounces build a multiplier (1st brick ×1, 2nd ×2, … capped at `COMBO_MULTIPLIER_MAX`). A destroyed brick's points are awarded as `pointsForRow(row) × multiplier`.
- Introduce a new **`paddle-hit`** reducer event that resets the combo to zero on a real paddle bounce. The combo also resets on `ball-lost` and on `level-cleared`.
- Hard bricks: only the **destroying** hit counts toward (and is multiplied by) the combo; a non-destroying chip neither increments nor resets it.
- Add a **lives-remaining victory bonus**: on the final-level win transition, add `livesRemaining × LIVES_BONUS_PER_LIFE` to the score, once, only on victory (never on game-over).
- Add a **transient combo indicator**: a self-cleaning floating `×N` popup at the brick position on a destroying hit when the multiplier ≥ 2. **No persistent HUD element** — `UIScene`/HUD is untouched.
- Add tunable constants `COMBO_MULTIPLIER_MAX` (5) and `LIVES_BONUS_PER_LIFE` (500), plus combo-popup presentation tunables, to `config.ts`.
- Combo is a single game-wide counter under multiball: any ball destroying any brick advances it; any ball touching the paddle resets it.

No public scene-event contract changes: `score-changed`, `lives-changed`, and `game-won` already carry the derived totals. Scoring stays a pure, Phaser-free, unit-tested reducer; the popup is presentation-only and does not affect the deterministic score.

## Capabilities

### New Capabilities
<!-- None: this re-uses the existing scoring capability. -->

### Modified Capabilities
- `score-and-lives`: per-row scoring now multiplies by an in-state combo counter; a new `paddle-hit` event and the `ball-lost`/`level-cleared` transitions reset the combo; the final-level Victory transition adds a lives-remaining bonus to the final score.

## Impact

- `src/systems/scoring.ts`: `GameState` gains a `combo` field; `GameEvent` gains `paddle-hit`; `reduceGameState` updated for combo multiply/reset and the win-time lives bonus; new `comboMultiplier(combo)` helper.
- `src/config.ts`: new `COMBO_MULTIPLIER_MAX`, `LIVES_BONUS_PER_LIFE`, and combo-popup tunables.
- `src/scenes/GameScene.ts`: emit `paddle-hit` from the ball↔paddle collider (only on a real bounce); spawn the asset-free `×N` popup on multiplied destroying hits.
- `tests/systems/scoring.test.ts`: new failing-first specs; existing accumulation / `initialGameState` specs updated for the `combo` field.
- `docs/game-design.md` (Scoring/Lives) and `docs/frontend-standards.md` (state/events notes) document the combo multiplier, reset triggers, cap, lives bonus, and the new `paddle-hit` reducer event.
- No change to `UIScene`/HUD, physics bodies, level layouts, power-ups, or the `high-scores` data shape.
