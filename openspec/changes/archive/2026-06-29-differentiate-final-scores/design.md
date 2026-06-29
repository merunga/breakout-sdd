## Context

Scoring lives in the pure reducer `src/systems/scoring.ts` (`GameState`, `GameEvent`, `reduceGameState`, `pointsForRow`), which `GameScene` drives through `applyEvent` and whose derived totals it emits as `score-changed` / `lives-changed` / `game-over` / `game-won`. Today `brick-destroyed` adds a fixed `pointsForRow(row)` and the only combo-breaking event is `ball-lost`; the win transition (`level-cleared` at `TOTAL_LEVELS`) carries the score unchanged. Because layouts are fixed and every brick must be cleared to win, all finishers tie — making the `high-scores` leaderboard pointless.

This change adds two performance-based score components (a combo multiplier and a lives-remaining victory bonus) plus a transient combo indicator, keeping all scoring logic pure and Phaser-free per `docs/frontend-standards.md`, with scenes thin and event-driven.

## Goals / Non-Goals

**Goals:**
- Spread finisher scores by rewarding uninterrupted destruction runs (combo) and surviving with lives intact (victory bonus).
- Keep scoring a deterministic, unit-tested pure function of the event sequence.
- Surface combos with asset-free, self-cleaning juice — no new persistent HUD element.
- Tunable curve/values via `config.ts`; no magic numbers in scenes.

**Non-Goals:**
- No changes to physics bodies, ball/paddle behavior, level layouts, power-up effects, or hard-brick HP rules.
- No change to `UIScene`/HUD layout or to the `high-scores` data shape or public scene-event contracts.
- No per-ball combo bookkeeping under multiball (single game-wide counter only).

## Decisions

**1. Combo as an in-state counter incremented before multiply.**
`GameState` gains `combo: number` (0 at `initialGameState`). On `brick-destroyed` the reducer increments `combo` first, then awards `pointsForRow(row) × comboMultiplier(combo)`. So the first destruction scores ×1, the second ×2, etc. *Alternative considered:* track combo only in `GameScene` and pass a multiplier into the event — rejected because it would move scoring logic out of the pure reducer and break unit-testability/determinism.

**2. `comboMultiplier(combo) = min(combo, COMBO_MULTIPLIER_MAX)` as a separate exported helper.**
Mirrors `pointsForRow` so the curve and cap are unit-testable in isolation. The counter may exceed the cap while the applied multiplier plateaus at `COMBO_MULTIPLIER_MAX` (5). *Alternative considered:* clamp the stored counter at the cap — rejected so the curve helper stays the single source of truth and the raw streak length stays available.

**3. New `paddle-hit` reducer event resets the combo.**
`GameEvent` gains `{ type: 'paddle-hit' }`; the reducer sets `combo = 0` with no score/lives change. `ball-lost` additionally zeroes combo (on top of the existing life loss); `level-cleared` zeroes combo on both the advance and the win branch. *Alternative considered:* reset purely in the scene — rejected; resets are scoring semantics and belong in the reducer where they're testable.

**4. `paddle-hit` emitted only on a real bounce.**
`GameScene.onBallPaddle` already returns early when `ball.isResting` (resting on paddle) and when `stickyActive` (ball caught, not bounced). The `paddle-hit` event is applied at the point `bounceOffPaddle` runs — so a resting or sticky-caught ball does not reset the combo, only an actual bounce does. Under multiball any ball's bounce resets the single shared counter.

**5. Lives bonus folded into the win transition in the reducer.**
When `level-cleared` fires at `TOTAL_LEVELS`, the reducer sets `status: 'won'` **and** `score += lives × LIVES_BONUS_PER_LIFE` in the same tick. The terminal-state guard (events ignored once `over`/`won`) guarantees it's applied exactly once and never on Game Over. The existing `applyEvent` path then emits the bonused total via `score-changed`/`game-won`, so UIScene and the `high-scores` flow receive the final number with no extra wiring.

**6. Combo indicator reads the applied multiplier post-reduce.**
After `applyEvent({ type: 'brick-destroyed', row })`, `GameScene` reads `comboMultiplier(this.state.combo)`; if ≥ 2 it spawns a floating `×N` popup at the brick's `(x, y)` via a new `showComboPopup` helper alongside `burstBrick`/`chipBrick` (asset-free Text that tweens up and fades, then destroys). Presentation only — it never feeds back into score, preserving determinism.

**7. Hard bricks chip without touching the combo.**
`onBrickHit` already returns early when `bricks.hit()` reports `!destroyed` (chip path), before emitting `brick-destroyed`. So a non-destroying chip emits no event and the reducer neither increments nor resets the combo — consistent with "no destruction → no score".

**8. Constants in `config.ts`.**
`COMBO_MULTIPLIER_MAX = 5`, `LIVES_BONUS_PER_LIFE = 500`, plus combo-popup tunables (font size, color from `THEME`, rise distance, fade duration) following existing HUD/juice config conventions.

## Risks / Trade-offs

- **Game-wide combo under multiball feels generous / a stray ball can reset a good run** → Accepted for simplicity and determinism; documented in `docs/game-design.md`. Per-ball combos can be a later change if play-testing demands it.
- **Score inflation could overflow display width in the HUD/high-score table** → Bonus and cap are bounded (max ×5, +500/life ≤ 1500); totals stay within the existing readout range, but verify in the browser pass.
- **Emitting `paddle-hit` in the wrong branch would reset combos on caught/resting balls** → Mitigated by placing the emit only at the real-bounce path, after the `isResting`/`stickyActive` guards, plus a unit test asserting `paddle-hit` only changes combo.
- **MODIFIED spec drift** → The delta copies the full `Per-row scoring` and `Victory on clearing all bricks` requirement blocks so archive merges cleanly.

## Migration Plan

Additive, no data migration. `combo` defaults to 0 in `initialGameState`; existing saved high scores are unaffected (same `score-changed`/final-score shape, only larger values). Rollback is a straight revert of the change — no persisted state depends on the new field.

## Open Questions

None blocking. The four enrichment "decisions to confirm" (multiball scope = game-wide, cap ×5, +1 per brick, 500/life, indicator threshold ×2) are adopted as the recommended defaults and are all tunable in `config.ts`.
