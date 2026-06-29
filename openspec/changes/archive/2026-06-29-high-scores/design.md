## Context

The game already shows a `FINAL SCORE` on the Game Over and Victory screens
(`UIScene.showEndScreen`), but nothing is persisted. `UIScene` is the right home
for this feature: it already owns the HUD (`score`/`lives`/`level` readouts), the
welcome overlay, the pause overlays, and the end screens, it persists across
`GameScene` restarts (launched once via `scene.launch('UIScene')`), and it
already receives `game-over` and `game-won` events carrying the final `score`.

Constraints from the codebase and standards:
- Pure game logic lives in `src/systems/*` with no Phaser dependency and is
  unit-tested in `tests/systems/*` (see `scoring.ts`, `lives.ts`, `levels.ts`).
- The test environment is **node** (there is no `vitest.config` and no jsdom), so
  `localStorage` is undefined in tests. Any persistence must be testable without a
  real browser storage.
- HUD/overlay rendering uses `retroStyle(size, color)` + `THEME` and the shared
  `buildOverlayPanel(title, accentColor, lines)` helper.

## Goals / Non-Goals

**Goals:**
- A pure, Phaser-free `high-scores` module (top-5 table, `qualifies`, `insert`,
  load/save) that is fully unit-tested.
- Durable persistence in `localStorage` under one namespaced key, with safe
  fallback on missing/corrupt data and on write failure.
- A `HI <score>` HUD readout and an initials-entry overlay that gates qualifying
  end screens, plus a top-5 list on the welcome screen.
- No changes to `GameScene` or the `scoring` reducer.

**Non-Goals:**
- Server-side or cross-device high scores (local only).
- Configurable table size, name length, or per-level/leaderboard categories.
- Seeding the table with fake default scores (an empty table is the initial state).
- Editing or deleting existing high-score entries.

## Decisions

### Module shape: pure functions over an injected table and storage

`src/systems/highScores.ts` exposes pure functions that take the table (and, for
persistence, a storage object) as explicit arguments, rather than holding module
state:

- `qualifies(table: HighScoreTable, score: number): boolean`
- `insert(table: HighScoreTable, entry: HighScoreEntry): HighScoreTable` (returns a
  new sorted, clamped table; never mutates)
- `loadHighScores(storage?: StorageLike): HighScoreTable`
- `saveHighScores(table: HighScoreTable, storage?: StorageLike): void`
- helpers: `isValidInitials(s: string): boolean`, and an internal entry validator.

Types: `HighScoreEntry = { initials: string; score: number }`,
`HighScoreTable = readonly HighScoreEntry[]`.

The issue describes `qualifies(score)`/`insert(entry)` conceptually; passing the
table explicitly keeps the functions pure and trivially testable. `UIScene` holds
the one live table instance and threads it in.

*Why over a stateful class:* matches the existing `scoring.ts`/`levels.ts` pure
pattern and avoids a hidden singleton that would be hard to reset between tests.

### Storage injection via a minimal `StorageLike`

`StorageLike = Pick<Storage, 'getItem' | 'setItem'>`. `loadHighScores`/
`saveHighScores` default to a `defaultStorage()` accessor that returns
`globalThis.localStorage` when present and a no-op otherwise, so the module never
references `localStorage` directly at import time. Tests pass an in-memory fake
(`{ store: {}, getItem, setItem }`).

*Why:* the node test env has no `localStorage`; injection keeps the module pure
and lets tests cover missing/corrupt/round-trip/throwing-write cases. Alternative
(switching the whole suite to jsdom) is heavier and unnecessary for one module.

### Load is total and self-normalizing

`loadHighScores` wraps `getItem` + `JSON.parse` in try/catch, then filters to
valid entries (initials matching `^[A-Z]{3}$`, finite non-negative integer score),
sorts descending, and clamps to `HIGH_SCORES_MAX`. Any failure or fully-invalid
payload yields `[]`. `saveHighScores` wraps `setItem` in try/catch so a private-mode
write failure is swallowed.

*Why:* the spec requires loading to never throw and to normalize out-of-order or
oversized stored values; centralizing validation in `load` keeps callers simple.

### All UI/state lives in `UIScene`; `GameScene` is untouched

`UIScene` loads the table in `create()`, renders the `HI` readout, and on
`game-over`/`game-won` decides between the initials overlay and the plain end
screen. On confirm it `insert`s, `saveHighScores`, updates `HI`, then calls the
existing `showEndScreen`. The in-memory table is the source of truth after load,
so a restart (HUD reset) reflects newly inserted entries without reload.

*Why:* high scores are presentation/persistence concerns already adjacent to
`UIScene`'s responsibilities; routing them through `GameScene` and the reducer
would add cross-scene events for no benefit and violate the "UIScene reads state,
doesn't compute game logic" boundary.

### HI readout placement

Render `SCORE` and `HI` together on a single centered line — one centered text
showing `SCORE <n>   HI <m>` (origin `0.5, 0` at `CANVAS_WIDTH / 2`, `HUD_MARGIN`),
reusing `NUP_STYLE`/`retroStyle`. The combined string is rebuilt whenever either
the score (on `score-changed`) or the best (on a confirmed high score) changes,
and is reset alongside lives/level in `resetHudAndRestart`.

*Why:* keeps the high score immediately beside the live score, centered as a
group between the left lives and right level readouts, rather than on a second
line beneath the score. A single combined text guarantees the pair stays centered
as the score grows.

### Initials overlay built on the end-screen panel styling, with its own input handlers

The overlay mirrors the end-screen panel (dimmed layer, accent-bordered rounded
panel, `retroStyle`) with an explicit title / "NEW HIGH SCORE!" subtitle / three
slots / hint layout, rather than `buildOverlayPanel`'s centered-body layout (the
prominent slots row would otherwise collide with the body lines). The panel grows
its width to fit its widest line (the hint), mirroring `buildOverlayPanel`'s
width-growth, so the hint never overflows the frame. Input is via `keydown`
handlers attached while the overlay is open: A–Z fill the next empty slot;
Backspace clears the last filled slot; Enter or Space confirm when all three are
filled. Letters past the third are ignored. On confirm/teardown the handlers are
removed.

To satisfy "the same Space press does not also restart", the end screen's
Space/click listeners are attached only after the overlay is fully dismissed and
deferred to the next tick (`this.time.delayedCall(0, ...)`) so the in-flight
keydown that confirmed initials cannot cascade into the end-screen `once` restart
listener.

### Welcome panel grows to fit the score rows

`buildOverlayPanel` currently grows its width to the widest line but uses a fixed
`END_PANEL_HEIGHT`. Extend it to also grow its height to fit the total number of
lines (title + body), so the welcome screen can append a "HIGH SCORES" heading and
up to five `rank  initials  score` rows without overflowing the panel. Empty table
renders a single "No high scores yet" line.

Rows are column-aligned by padding each row to a fixed character width — rank and
initials are already fixed-width, and the score is right-aligned with `padStart`
to the widest score's digit count. Because the HUD font is `monospace` and each
row renders to the same character width, per-line centering keeps the columns
lined up.

*Why:* keeps one shared panel builder rather than a bespoke welcome layout; the
height growth mirrors the existing width-growth logic.

### Config additions

Add to `config.ts`: `HIGH_SCORES_STORAGE_KEY = 'spec-breaker:highscores'`,
`HIGH_SCORES_MAX = 5`, `INITIALS_LENGTH = 3`. Reuse existing HUD/overlay font and
spacing constants for the readout and overlay rather than inventing new ones where
possible.

## Risks / Trade-offs

- **[Space confirm cascading into end-screen restart]** → Defer the end screen's
  input binding to the next tick after the overlay is dismissed (see Decisions);
  verify in the browser pass that confirming with Space lands on the end screen
  rather than instantly restarting.
- **[Welcome panel overflow with title + controls + 5 score rows]** → Grow the
  panel height to fit content; verify the populated welcome screen renders fully
  inside the panel at 800×600.
- **[`localStorage` unavailable or throwing (private mode / disabled)]** → Load
  falls back to an empty table and save is wrapped in try/catch; the game stays
  fully playable, only persistence is lost for the session.
- **[Corrupt or hand-edited stored JSON]** → `loadHighScores` validates every
  entry and resets to empty on any failure, so a bad payload cannot crash startup.
- **[UI-only logic is not unit-testable]** → Per the project's node-env limitation,
  the overlay/HUD/welcome behavior is verified via the Playwright browser pass; the
  pure module carries the unit-test coverage (qualifies/insert/load/save/validation).

## Open Questions

None. Tie-breaking (existing entries keep the higher rank), empty-default (no
seeding), and `HI` placement (below the center score) are decided above.
