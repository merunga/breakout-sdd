## Context

Today the game is one screen. The grid is built once: `GameScene.create()`
constructs a single `BrickGrid` from `buildBrickGrid`, which produces a full
rectangular 8×5 grid with hard bricks selected by `HARD_BRICK_ROWS`. Clearing
the last brick emits `level-cleared`, which the pure `reduceGameState` reducer
turns into the terminal `won` status, and `UIScene` (listening to
`level-cleared`) shows the "YOU WIN" end screen. `GameState` is `{ score, lives,
status }`; the scene owns it, feeds gameplay events through the reducer, and
emits derived HUD events. Bricks are asset-free rectangles with decorative /
armor `Graphics` overlays; power-ups are assigned once at construction.

Hard bricks (#20) added per-brick `hitPoints` to the pure layer and a shared
`BrickGrid.hit() → { destroyed, row, powerUp }` path. This change builds on that:
instead of one grid and an immediate win, the game runs a sequence of 10 levels,
each with its own layout and difficulty, and only wins after the last.

The constraints that shape the design: pure logic stays Phaser-free and
unit-tested (levels data, layout build, reducer); presentation (banner, HUD,
rebuild) stays in the scenes; determinism of power-up drops is preserved.

## Goals / Non-Goals

**Goals:**
- A pure `levels` data module: 10 layouts, each a per-cell present/empty grid
  with per-brick hit points and an optional starting ball speed, plus validity
  helpers — fully unit-testable.
- `BrickGrid` (and the pure `buildBrickGrid`) built from an HP-aware layout
  rather than the fixed 8×5 `hardRows` grid, and rebuilt per level.
- Clearing a level advances to the next via the pure reducer; score and lives
  carry across; only clearing level 10 wins. Ball/paddle/power-up entities reset
  between levels.
- A "LEVEL n" transition banner and a HUD level readout, both presentation-only.
- A clear difficulty curve across the 10 levels, including a per-level
  accelerating starting ball speed and a guaranteed multiball at a designated
  level.
- A pause/resume control on `P`/`Esc` that freezes gameplay and power-up timers.
- A welcome screen listing controls and instructions before play begins.

**Non-Goals:**
- Per-cell color or pattern overrides (colors stay row-derived as today; the
  template only encodes presence + HP). The level shape can support it later.
- HP tiers beyond what hard bricks already provide (1 or 2 today; the cell HP
  digit allows more if a level uses it, but no new brick behavior is added).
- New power-up types or effect changes, new scoring values, or per-level scoring.
- Level select, save/resume, or persistence of progress between page loads.
- A countdown/auto-advance timer on the banner beyond a short fixed display.

## Decisions

### Level data: ASCII templates parsed to a `cells` grid

Each level is authored as an array of equal-length strings — one per row — where
`.` (or space) is an empty cell and a digit `1`–`9` is a present brick with that
many hit points. A pure `parseLevel(template)` turns it into
`cells: (CellSpec | null)[][]`, where `CellSpec = { hitPoints }`. `LEVELS` is a
`readonly LevelLayout[]` of length 10; `LevelLayout = { cells, ballSpeed? }`.
`getLevel(n)` returns the layout for a 1-based level number.

- *Why:* templates make the layout and difficulty curve visible at a glance and
  make "denser / patterned" levels trivial to author and review. Parsing is pure
  and unit-testable; the digit doubles as the HP, so presence and durability are
  one authoring step.
- *Alternatives:* (a) hand-built `cells` arrays of objects — verbose and hard to
  read as a shape; (b) procedural generation per level — nondeterministic and
  harder to tune to a deliberate curve. Rejected in favor of explicit templates.

### Validity rules, enforced by tests

A pure `isValidLevel(layout)` (and a test over all `LEVELS`) checks: exactly 10
levels; every row within a level is the same width; width ≤ `BRICK_COLS` and
height ≤ `BRICK_ROWS`; every present cell has `hitPoints ≥ 1`; each level has at
least one present brick. The difficulty curve is asserted loosely (e.g. the
count of hard bricks is non-decreasing, or level 10 has more hard bricks than
level 1) so the curve can't silently regress.

- *Why:* the issue calls for "unit-testable for validity"; these are the
  invariants the renderer and reducer rely on (in-bounds, non-empty, valid HP).

### `buildBrickGrid` consumes `cells`, geometry unchanged

`buildBrickGrid` takes the `cells` grid plus the existing geometry
(`brickWidth/Height`, `gap`, `topOffset`, `canvasWidth`, `colors`) and `cols`
fixed at `BRICK_COLS` for centering. It iterates rows × cols, skips `null`
cells, and for present cells emits a `BrickDescriptor` with `x`/`y` from the same
centered math as today, `color = colors[row]`, and `hitPoints` from the cell.
`rows`/`hardRows` are removed from the input.

- *Why:* keeps the centered placement math and symmetric margins identical (the
  grid bounding box is still `BRICK_COLS` wide), so empty cells simply leave
  gaps; only presence and HP move into the level data. Per-brick HP already
  flows through to `BrickGrid.hit()` unchanged.
- *Alternative:* variable per-row column counts with per-row centering — rejected;
  it would change placement math and break the "symmetric side margins" the
  spec guarantees.

### `level` lives in `GameState`; the reducer advances or wins

`GameState` gains `level: number` (starts at 1). `reduceGameState` on
`level-cleared`: if `state.level < TOTAL_LEVELS`, return `{ ...state, level:
level + 1 }` (status stays `playing`); otherwise return `{ ...state, status:
'won' }`. `TOTAL_LEVELS` (10) is imported from config, mirroring how scoring
already imports `BRICK_ROW_POINTS` / `STARTING_LIVES`.

- *Why:* the advance-vs-win decision is pure and centralized in the reducer, so
  it is unit-testable and the scene stays a thin coordinator. Score and lives
  carry across because the reducer only changes `level`/`status`.
- *Alternative:* have the scene decide advance vs win and emit distinct events —
  rejected; it pushes branching logic and the level counter into the impure
  scene, duplicating state and making it untestable.

### Scene reacts to derived state changes; two new derived events

`GameScene.applyEvent` already emits derived events on score/lives/over changes.
It gains: when `level` increases, emit `level-changed { level }` and run the
transition (stop balls, show banner, rebuild grid, reset entities, apply the new
level's start speed); when `status` becomes `won`, emit `game-won { score }`.
`UIScene` listens to `level-changed` (update the HUD readout + show the "LEVEL n"
banner) and `game-won` (Victory screen), and no longer treats `level-cleared` as
the win.

- *Why:* keeps the established "scene owns state, emits derived events; UIScene is
  pure presentation" split. The banner reuses the existing toast/end-screen
  styling helpers in `UIScene`.

### Per-level reset reuses the restart teardown

Advancing a level performs the same entity teardown a restart does (clear
falling power-ups, bolts, extra balls, active effects/timers, sticky-held balls;
reset the paddle width and a single ball on the paddle) but **keeps** score,
lives, and advances `level`. The grid is rebuilt by destroying the old
`BrickGrid` and constructing a new one from `getLevel(level)`.

- *Why:* a level transition is "a fresh board, same run" — identical to restart
  except the carried-over state and the grid contents. Reusing the teardown path
  avoids leftover effects/entities bleeding across levels.
- *Risk note:* the colliders reference `this.bricks.group`; rebuilding the grid
  must re-register the ball↔brick and bolt↔brick colliders against the new group
  (or reuse the group). The transition path must rewire these like `create()`.

### Per-level accelerating starting ball speed

Each level starts a little faster than the previous one. A pure
`levelStartSpeed(level)` returns `min(BALL_SPEED + (level - 1) *
LEVEL_BALL_SPEED_STEP, BALL_SPEED_MAX)` (level 1 = `BALL_SPEED`). A level layout
MAY still override with an explicit `ballSpeed`; otherwise the formula applies.
On entering a level the (single, resting) ball's base speed is set from this
value. The in-level per-row ramp and the `BALL_SPEED_MAX` cap are unchanged.

- *Why:* "accelerating a little bit after each level" is a deterministic,
  unit-testable lever that compounds the difficulty curve without touching the
  ramp logic; the cap keeps it bounded.
- *Alternative:* per-level hand-tuned speeds only — rejected as redundant with a
  simple monotonic step, though the optional override remains for special cases.

### Guaranteed multiball at a designated level

A `LevelLayout` MAY declare guaranteed power-ups (`guaranteedPowerUps?:
PowerUpType[]`). The curve assigns a guaranteed `multiball` at a designated
level (a `MULTIBALL_LEVEL` config constant, not level 1) so the player reliably
encounters it. `BrickGrid` honors guaranteed power-ups by force-assigning each to
one present brick (overriding that brick's random assignment) before the normal
`assignBrickPowerUps` fills the rest, so the on-brick hint still shows and the
drop stays deterministic for the built grid.

- *Why:* the user wants multiball reliably introduced in the progression (not
  necessarily level 1). Layering a small guaranteed-assignment step over the
  existing deterministic assignment keeps drops visible and testable.
- *Alternative:* bump multiball's global drop weight — rejected; it is still
  probabilistic and could miss, and it perturbs every level's mix.

### Pause/resume on `P`/`Esc` — single owner in `UIScene`

`UIScene` owns the pause toggle: it registers one persistent `keydown-P` /
`keydown-ESC` listener and, per press, pauses if playing or resumes if paused.
Pausing calls `this.scene.pause('GameScene')`, which freezes that scene's
`update`, physics, and clock — so ball/paddle motion and the power-up
`delayedCall` timers all freeze together — and shows the "PAUSED" overlay;
resuming calls `this.scene.resume('GameScene')` and tears the overlay down. The
toggle is ignored while an end screen or the welcome screen is shown.

- *Why one owner:* `UIScene` is never paused, so it always receives keys. A
  single toggle listener per key is critical: an earlier split (GameScene
  pauses, UIScene registers a resume listener inside the pause handler) made the
  *same* keypress pause and then immediately resume within one frame, because
  both scenes process the same queued key event. One persistent listener that
  flips state fixes this.
- *Why scene pause:* it is the idiomatic Phaser freeze and automatically
  captures timers and tweens, avoiding a hand-rolled "frozen" flag threaded
  through every system. Spacebar is left untouched so launch/fire is unaffected.
- *Alternative:* a `paused` flag gating `update()` plus manual `physics.pause()`
  and timer bookkeeping — rejected as error-prone (easy to miss a timer).

The "PAUSED" overlay also carries a clickable **RESTART** button that resumes
and restarts the game at level 1 (reusing the end-screen restart path).

### Welcome screen owned by `UIScene`

On a fresh game, `UIScene` shows a welcome overlay (reusing the end-screen panel
style) listing controls (move ←/→ or mouse, launch/fire Space, pause `P`/`Esc`)
and the objective (clear 10 levels). While it is shown, `GameScene` is paused so
no ball moves; Space or a click dismisses it, resumes `GameScene`, and play
begins with the ball resting on the paddle. The welcome screen is shown at
initial launch only, not on level transitions; a restart from an end screen
returns directly to level 1 play (the controls are already known).

- *Why:* keeps all overlays in `UIScene` (consistent with Game Over / Victory /
  banner) and reuses the pause mechanism so nothing moves behind the screen.
- *Alternative:* a dedicated `WelcomeScene` before `GameScene` — rejected as
  heavier than an overlay and inconsistent with the existing overlay pattern;
  `BootScene` still starts `GameScene` unchanged.

## Risks / Trade-offs

- [Colliders pointing at a stale brick group after a rebuild] → the transition
  rewires the ball↔brick and bolt↔brick colliders against the new
  `BrickGrid.group` (mirroring `create()`), or reuses a persistent group; covered
  in the browser pass by confirming the ball destroys bricks on every level.
- [Power-up entities, bolts, or active effects leaking across a transition] →
  the advance path reuses the restart teardown (clear entities/effects/timers,
  release sticky balls, reset paddle width and a single ball), verified in the
  browser pass.
- [Banner blocking input or overlapping the end screen] → the banner is a brief,
  self-dismissing toast shown only on advance (status stays `playing`); the
  Victory screen only appears on `game-won` after level 10, so the two never
  co-occur.
- [Off-by-one between 1-based level numbers (HUD, `getLevel`) and 0-based array
  indices] → `getLevel(n)` and the reducer use 1-based `level`; the data module
  owns the index conversion and it is unit-tested.
- [Difficulty curve regressing silently when levels are edited] → a validity test
  asserts the curve (hard-brick count trend) so an edit that flattens it fails.
- [Restart from Victory must return to level 1, not the last level] → restart
  resets `GameState` via `initialGameState()` (level 1) and rebuilds level 1's
  grid; covered by a scoring unit test and the browser pass.
- [Per-level start speed exceeding the cap on later levels] → `levelStartSpeed`
  clamps to `BALL_SPEED_MAX`; unit-tested at the boundary.
- [Pausing while the `UIScene` overlay must keep responding to the resume key] →
  `UIScene` is a separate active scene, so pausing `GameScene` leaves the HUD
  scene running to render "PAUSED" and capture `P`/`Esc`; verified in the browser
  pass that resume restores motion and that timers (power-up countdowns) froze.
- [Pause firing on an end screen or welcome screen and stranding the game] →
  the pause toggle is gated on `status === 'playing'` and ignored while the
  welcome screen is up; the welcome screen itself uses the same pause to hold
  play and resumes on dismissal.
- [Guaranteed multiball brick double-counts against the random drop budget] →
  guaranteed power-ups are force-assigned first and the remaining bricks run the
  normal assignment, so totals stay deterministic; covered by a levels/grid unit
  test asserting the designated level hides a multiball.
