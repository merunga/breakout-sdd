## Why

The game is a single screen: clearing the grid immediately wins. With hard
bricks (#20) and a wider power-up pool (#19) now in place, the difficulty levers
exist but there is nowhere to apply them. A sequence of 10 levels with an
escalating curve turns the one-shot win into real progression, giving the player
a reason to keep going and a place to spend the new difficulty knobs.

## What Changes

- Add a pure **`levels`** data module defining 10 layouts. Each layout describes,
  per grid cell, whether a brick is present and its hit points (authored as
  compact ASCII templates: `.` empty, digit = HP), plus an optional per-level
  starting ball speed. Pure data — unit-testable for validity (dimensions in
  bounds, HP ≥ 1, at least one brick).
- Clearing all bricks **advances to the next level** instead of winning. The
  Victory ("You Win") screen fires only after level 10 is cleared. Score and
  lives **carry across** levels; the ball, paddle, falling power-ups, bolts,
  extra balls, and active effects **reset** between levels.
- **Difficulty curve**: later levels add more hard bricks, denser / patterned
  layouts, and a higher starting ball speed.
- **Per-level ball-speed acceleration**: each level starts a little faster than
  the previous one — the starting ball speed steps up by a fixed increment per
  level (capped at `BALL_SPEED_MAX`). The in-level per-row ramp is unchanged.
- **Guaranteed multiball in the curve**: the multiball power-up is guaranteed to
  appear at a designated level in the progression (not necessarily level 1), so
  the player reliably encounters it.
- **Pause / resume**: the `P` and `Esc` keys toggle pause (spacebar is *not*
  used — it keeps its launch/fire role). Pausing freezes gameplay (physics,
  ball/paddle motion, and power-up timers) and shows a "PAUSED" overlay; pressing
  either key again resumes. Pause is ignored while an end screen (Game Over /
  Victory) is shown.
- **Welcome screen**: on starting the game, a welcome screen shows the controls
  and instructions — move (←/→ or mouse), launch/fire (Space), pause (`P`/`Esc`)
  — and the objective (clear 10 levels). Pressing Space or clicking dismisses it
  and begins play. It reuses the existing end-screen panel styling.
- A brief **"LEVEL n"** transition banner is shown on each advance, reusing the
  existing end-screen / toast styling.
- The HUD (`UIScene`) shows the **current level**. Restart from an end screen
  returns to **level 1**.
- **BREAKING** (internal API): `BrickGrid` is built from an HP-aware level
  layout (per-cell present/empty + HP) instead of the fixed 8×5 `hardRows` grid;
  `buildBrickGrid` takes a `cells` grid in place of `rows`/`hardRows`. The grid
  is rebuilt per level rather than once per game.
- **BREAKING** (internal API): the game state gains a `level` field; the
  `level-cleared` event now advances the level (or wins on the final level) via
  the pure reducer, and a new `game-won` event drives the Victory screen while a
  `level-changed` event drives the HUD level readout and the transition banner.
- `docs/game-design.md` gains a **Levels** section and the **Core loop** is
  updated to describe progression through 10 levels.

## Capabilities

### New Capabilities

- `levels`: a pure data module of 10 level layouts (per-cell present/empty +
  per-brick HP, optional guaranteed power-ups) with validity rules, a per-level
  accelerating starting ball speed, and the progression behavior — clearing a
  level advances to the next, score and lives carry across, entities reset, a
  "LEVEL n" banner shows, the multiball power-up is guaranteed at a designated
  level, and the game is won only after the final level.
- `pause`: the `P`/`Esc` keys toggle a pause/resume state that freezes gameplay
  and shows a "PAUSED" overlay, except while an end screen is shown.
- `welcome-screen`: a start screen shown before play that lists the controls and
  instructions and begins the game on Space/click.

### Modified Capabilities

- `bricks`: the grid is built from a per-level HP-aware layout (per-cell
  present/empty + hit points) instead of the fixed 8×5 grid with `hardRows`;
  clearing all bricks emits `level-cleared` to advance rather than to win
  outright.
- `score-and-lives`: the game state tracks the current `level` (starting at 1);
  `level-cleared` advances to the next level — carrying score and lives — and
  only triggers Victory after the final level; the HUD shows the current level;
  restart returns to level 1.

## Impact

- `src/systems/levels.ts` (new): the 10 level layouts, ASCII-template parsing,
  validity helpers, the per-level accelerating start-speed helper, and the
  designated guaranteed-multiball level — pure, Phaser-free, unit-tested.
- `src/systems/brickGrid.ts`: `buildBrickGrid` consumes a `cells` grid (presence
  + per-cell HP) instead of `rows`/`hardRows`; geometry and centering unchanged.
- `src/systems/scoring.ts`: `GameState` gains `level`; `reduceGameState` advances
  on `level-cleared` (or wins on the final level), using a `TOTAL_LEVELS`
  constant; pure and unit-tested.
- `src/objects/BrickGrid.ts`: constructed from a `LevelLayout`; rebuilt per level.
- `src/scenes/GameScene.ts`: on `level-cleared`, advance via the reducer — rebuild
  the grid for the new level, reset ball/paddle/power-up entities, apply the
  level's start speed, show the banner; emit `game-won` only on the final level.
- `src/scenes/GameScene.ts`: also handles the pause key — pausing/resuming the
  gameplay scene so physics, motion, and power-up timers freeze together.
- `src/scenes/UIScene.ts`: HUD level readout, "LEVEL n" banner, "PAUSED" overlay,
  the welcome screen, and Victory wired to `level-changed` / `game-won` instead
  of treating `level-cleared` as the win.
- `src/config.ts`: `TOTAL_LEVELS`, the per-level start-speed step, the pause
  keys (`P`/`Esc`), and the designated guaranteed-multiball level.
- `docs/game-design.md`: Core loop + new Levels section + pause control +
  welcome/controls screen.
- Tests: `tests/systems/levels.test.ts` (layout validity, accelerating start
  speed, guaranteed multiball), `tests/systems/brickGrid.test.ts` (cells-based
  build), `tests/systems/scoring.test.ts` (level advance/win).
