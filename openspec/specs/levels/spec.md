# levels Specification

## Purpose

Define the 10-level progression: pure level data, validity and an escalating difficulty curve, advancing between levels (with banner, HUD, and per-level start speed), per-level power-up rules (guaranteed multiball, extra-life gating, total budget, offensive guarantee), and a hidden developer level-skip shortcut.

## Requirements

### Requirement: Level data module

The game SHALL define exactly `TOTAL_LEVELS` (10) level layouts in a pure data
module with no Phaser dependency, so the layouts are unit-testable. Each layout
SHALL describe, per grid cell, whether a brick is present and — for present
bricks — its hit points, and MAY define an optional starting ball speed for the
level. Layouts SHALL be authored as compact per-row templates (one string per
row; `.` or space for an empty cell, a digit `1`–`9` for a present brick with
that many hit points) and parsed into a `cells` grid by pure logic. A `getLevel`
helper SHALL return the layout for a 1-based level number.

#### Scenario: Ten levels are defined

- **WHEN** the level data module is loaded
- **THEN** exactly 10 level layouts are available
- **AND** `getLevel(1)` through `getLevel(10)` each return a layout

#### Scenario: A template parses to a cells grid

- **WHEN** a level template row contains `.` and digit characters
- **THEN** each `.` (or space) becomes an empty cell
- **AND** each digit becomes a present cell whose hit points equal that digit

### Requirement: Level layout validity

Every level layout MUST satisfy the invariants the renderer and reducer rely on:
all rows within a level SHALL have the same width; the layout SHALL fit within
`BRICK_COLS` columns and `BRICK_ROWS` rows; every present brick SHALL have
`hitPoints` of at least `1`; and each level SHALL contain at least one present
brick. A pure `isValidLevel` helper SHALL express these rules and a unit test
SHALL assert them across all 10 levels.

#### Scenario: Every level is in bounds and non-empty

- **WHEN** each of the 10 levels is validated
- **THEN** its rows are equal width, within `BRICK_COLS` × `BRICK_ROWS`
- **AND** it contains at least one present brick, each with `hitPoints` ≥ `1`

#### Scenario: An out-of-bounds or empty layout is invalid

- **WHEN** a layout exceeds `BRICK_COLS`/`BRICK_ROWS` or has no present bricks
- **THEN** `isValidLevel` reports it as invalid

### Requirement: Escalating difficulty curve

The 10 levels SHALL form an escalating difficulty curve: later levels SHALL add
more hard bricks and denser or more patterned layouts than earlier levels, SHALL
grow taller in later tiers (rows: levels 1–4 up to 5, levels 5–6 six, levels 7–8
seven, levels 9–10 eight — never exceeding `BRICK_ROWS`), and later levels MAY
specify a higher starting ball speed. The curve SHALL be asserted by a unit test
so it cannot silently regress (for example, the number of hard bricks SHALL NOT
decrease across the sequence, and level 10 SHALL have more hard bricks than
level 1).

#### Scenario: Difficulty does not regress

- **WHEN** the levels are compared in order from 1 to 10
- **THEN** the count of hard (2+ HP) bricks is non-decreasing across the sequence
- **AND** level 10 has more hard bricks than level 1

### Requirement: Clearing a level advances to the next

When all bricks in the current level are cleared, the game SHALL advance to the
next level instead of ending: the brick grid SHALL be rebuilt from the next
level's layout, and the ball, paddle, falling power-ups, laser bolts, extra
balls, and all active power-up effects SHALL be reset to a fresh-board state.
The score and remaining lives SHALL carry across the transition unchanged. The
game SHALL surface a Victory state only after the final level (`TOTAL_LEVELS`)
is cleared.

Rebuilding the grid SHALL fully tear down the previous level's rendering. Because
each brick owns decorative overlays that are not part of its physics body — the
stripe motif, the hard-brick armor/damage plate, and the power-up hint icon —
the teardown SHALL destroy those overlays for every brick still present at the
transition, not only the brick bodies in the physics group. This guarantees no
visual remnant of the previous level persists onto the next level even when the
level was left with bricks still in play (for example via the developer
level-skip shortcut).

#### Scenario: Clearing a non-final level loads the next

- **WHEN** the last brick of a level before the final level is destroyed
- **THEN** the game advances to the next level and rebuilds its brick grid
- **AND** the score and lives are unchanged
- **AND** the ball and paddle reset to their starting positions and active effects, falling power-ups, bolts, and extra balls are cleared

#### Scenario: No leftover brick visuals after a transition

- **WHEN** a level is left with bricks still present (for example via the developer level-skip shortcut) and the next level's grid is built
- **THEN** no brick rendering from the previous level remains on screen — including the stripe motif, hard-brick armor/damage plates, and power-up hint icons
- **AND** only the new level's bricks and overlays are visible

#### Scenario: Clearing the final level wins

- **WHEN** the last brick of level `TOTAL_LEVELS` is destroyed
- **THEN** the game transitions to the terminal Victory state
- **AND** no further level is loaded

### Requirement: Level transition banner

On advancing to a new level, the game SHALL show a brief "LEVEL n" transition
banner (where `n` is the new level number) that reuses the existing end-screen /
toast styling and dismisses itself shortly after. The banner SHALL NOT block
play once dismissed and SHALL NOT appear when the game is won.

#### Scenario: Banner announces the new level

- **WHEN** the game advances to level `n`
- **THEN** a brief "LEVEL n" banner is shown using the existing toast/end-screen styling
- **AND** it dismisses itself shortly after without blocking play

### Requirement: HUD shows the current level

`UIScene` SHALL display the current level in the HUD and SHALL update it whenever
the level changes, deriving the value from a `GameScene` state event rather than
computing game logic itself. A fresh game SHALL show level 1.

#### Scenario: HUD reflects the current level

- **WHEN** the game advances to a new level
- **THEN** the HUD level readout updates to the new level number

#### Scenario: HUD shows level 1 on a fresh game

- **WHEN** a new game starts
- **THEN** the HUD shows level 1

### Requirement: Per-level accelerating start speed

Each level SHALL start the ball a little faster than the previous level. A pure
`levelStartSpeed(level)` helper SHALL return `BALL_SPEED` for level 1 and add a
fixed `LEVEL_BALL_SPEED_STEP` per subsequent level, clamped to `BALL_SPEED_MAX`,
so the starting speed increases monotonically and never exceeds the cap. A level
layout MAY override the computed value with an explicit `ballSpeed`. On entering
a level, the ball's starting (base) speed SHALL be set from this value; the
in-level per-row speed ramp is unchanged.

#### Scenario: Starting speed increases each level

- **WHEN** `levelStartSpeed` is evaluated for levels 1 through `TOTAL_LEVELS`
- **THEN** level 1 returns `BALL_SPEED`
- **AND** each later level returns a value at least as large as the previous level's

#### Scenario: Starting speed is capped

- **WHEN** the computed start speed for a level would exceed `BALL_SPEED_MAX`
- **THEN** `levelStartSpeed` returns exactly `BALL_SPEED_MAX`

### Requirement: Guaranteed multiball at a designated level

The multiball power-up SHALL be guaranteed to appear at a designated level in the
progression (a configured level that is not level 1), so the player reliably
encounters it. A level layout MAY declare guaranteed power-ups; the designated
level SHALL guarantee a `multiball`. When a grid is built for a level with
guaranteed power-ups, each guaranteed power-up SHALL be assigned to a present
brick (so its on-brick hint shows and it drops when that brick is destroyed),
without disturbing the deterministic assignment of the remaining bricks.

#### Scenario: Designated level always hides a multiball

- **WHEN** the grid for the designated multiball level is built
- **THEN** at least one present brick hides a `multiball` power-up

#### Scenario: Other levels are unaffected

- **WHEN** a level with no guaranteed power-ups is built
- **THEN** its power-up assignment follows the normal deterministic drop logic only

### Requirement: Extra-life availability gated by level

The extra-life power-up SHALL be gated by level so it is a controlled, later-game reward rather than freely available. For levels below `EXTRA_LIFE_MIN_LEVEL` (3), extra-life SHALL be excluded from the power-up selection pool entirely (no brick may hide it). From `EXTRA_LIFE_MIN_LEVEL` onward, extra-life MAY be assigned but SHALL be capped at `EXTRA_LIFE_MAX_PER_LEVEL` (1) per level, and SHALL remain subject to the normal drop chance and weighted selection, so it does not appear in every eligible level. The gating and the per-level cap SHALL be pure logic with no Phaser dependency, unit-tested with an injected random source.

#### Scenario: Extra-life excluded from early levels

- **WHEN** the grid for a level below `EXTRA_LIFE_MIN_LEVEL` is built
- **THEN** no brick hides an extra-life power-up

#### Scenario: At most one extra-life per eligible level

- **WHEN** the grid for a level at or above `EXTRA_LIFE_MIN_LEVEL` is built
- **THEN** at most one brick hides an extra-life power-up
- **AND** any further extra-life assignments are dropped (the brick hides nothing instead)

#### Scenario: Extra-life stays chance-based in eligible levels

- **WHEN** an eligible level is built and the drop rolls assign no extra-life
- **THEN** that level hides no extra-life
- **AND** extra-life is therefore not guaranteed in every eligible level

### Requirement: Per-level power-up budget

Each level SHALL cap the total number of hidden power-ups (across all types) at a per-level maximum. The maximum SHALL be `MAX_POWERUPS_LEVEL_1` (2) for level 1 and grow by `MAX_POWERUPS_LEVEL_STEP` (1.2) per level, rounded to an integer, so the budget rises gently with the difficulty curve (2, 3, 4, 6, 7, 8, 9, 10, 12, 13 for levels 1–10). The cap is an upper bound only: assignment stays chance-based, so a level MAY hide fewer than its maximum and need not reach it. When the chance-based assignment exceeds the budget, the excess SHALL be trimmed at random (not biased toward any region of the grid). Any guaranteed power-ups for the level SHALL count toward the budget and SHALL always be present (the random portion is trimmed to leave room for them). The maximum and the trimming SHALL be pure logic, unit-tested with an injected random source.

#### Scenario: Power-up count never exceeds the level budget

- **WHEN** a level's grid is built
- **THEN** the number of bricks hiding a power-up is at most `maxPowerUpsForLevel(level)`
- **AND** level 1 hides at most 2 power-ups

#### Scenario: Budget grows with the level

- **WHEN** `maxPowerUpsForLevel` is evaluated for levels 1 through `TOTAL_LEVELS`
- **THEN** it returns 2 for level 1 and increases by 1.2 per level, rounded (2, 3, 4, 6, 7, 8, 9, 10, 12, 13)

#### Scenario: Budget is an upper bound, not a target

- **WHEN** the chance-based rolls assign fewer power-ups than the level's budget
- **THEN** the level keeps that smaller number (it is not topped up to the maximum)

#### Scenario: Guaranteed power-ups fit within the budget

- **WHEN** a level with a guaranteed power-up is built
- **THEN** the guaranteed power-up is present
- **AND** the total number of power-ups still does not exceed `maxPowerUpsForLevel(level)`

### Requirement: At least one offensive power-up when any are present

Whenever a level hides at least one power-up, at least one of them SHALL be an "offensive" type — `multiball` or `laser` — so the player always gets a progression-helping power-up when power-ups appear. If the chance-based assignment (after the per-level budget and extra-life caps and any guaranteed power-ups) leaves power-ups present but none of them offensive, one of the present power-ups SHALL be converted to an offensive type, chosen from `PREFERRED_POWERUP_TYPES`. This SHALL NOT increase the total power-up count (it replaces the type of an existing assignment) and SHALL be a no-op when the level hides no power-ups. The rule SHALL be pure logic, unit-tested with an injected random source.

#### Scenario: A level with power-ups always offers multiball or laser

- **WHEN** a level is built that hides at least one power-up
- **THEN** at least one of its power-ups is `multiball` or `laser`

#### Scenario: Non-offensive assignments are upgraded

- **WHEN** the assignment leaves power-ups present but none is `multiball` or `laser`
- **THEN** one existing power-up is converted to `multiball` or `laser`
- **AND** the total number of power-ups is unchanged

#### Scenario: No power-ups means no forced offensive

- **WHEN** a level's rolls assign no power-ups at all
- **THEN** no offensive power-up is forced (the level simply has none)

### Requirement: Hidden developer level-skip shortcut

For development and QA, the game SHALL provide a hidden keyboard shortcut that completes the current level on demand, so the full progression (advance, "LEVEL n" banner, and the final Victory) can be walked without clearing every brick by hand. The shortcut SHALL be a deliberately obscure chord (`Shift` + `L`) that is not part of the documented player controls, SHALL only act while the game is in the `playing` state, and SHALL trigger the exact same completion path as clearing every brick (so it advances to the next level, carrying score and lives, or wins after the final level). It SHALL have no effect when the game is paused, on the welcome screen, or on an end screen.

#### Scenario: Shortcut completes the current level

- **WHEN** the game is playing and the player presses `Shift`+`L`
- **THEN** the current level completes exactly as if all its bricks were cleared
- **AND** the game advances to the next level (carrying score and lives), or wins after the final level

#### Scenario: Shortcut is inert outside play

- **WHEN** the game is paused, on the welcome screen, or on an end screen and `Shift`+`L` is pressed
- **THEN** nothing happens
