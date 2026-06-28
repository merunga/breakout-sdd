## ADDED Requirements

### Requirement: Hard bricks have extra durability

Selected bricks SHALL be **hard**, starting with `2` hit points instead of the
default `1`. Hard-brick selection MUST be deterministic and layout-driven (by row
via `HARD_BRICK_ROWS`), computed by the pure grid layout with no Phaser
dependency, so it is fixed for the run and unit-testable. A hard brick MUST
render with a distinct **armored** look while undamaged so its extra durability
reads clearly before any hit.

#### Scenario: Hard bricks start with two hit points

- **WHEN** the grid is built
- **THEN** bricks in a hard row carry `hitPoints` of `2`
- **AND** all other bricks carry `hitPoints` of `1`

#### Scenario: Hard bricks are visually distinct

- **WHEN** an undamaged hard brick is rendered
- **THEN** it shows a distinct armored look compared with a normal brick

#### Scenario: Hard-brick selection is deterministic

- **WHEN** the grid is built twice with the same layout
- **THEN** the same bricks are hard both times (no per-run randomness)

## MODIFIED Requirements

### Requirement: Brick grid layout

The game SHALL render a grid of `BRICK_COLS` × `BRICK_ROWS` (8 × 5) bricks near the top of the canvas, horizontally centered with symmetric side margins and configurable cell size and gaps. Each row SHALL use a distinct color from `BRICK_ROW_COLORS` (top to bottom), and each brick SHALL carry a `hitPoints` value (default `1`; hard bricks `2`). The grid layout — including each brick's `hitPoints` — MUST be computed by pure logic with no Phaser dependency so it is unit-testable.

#### Scenario: Grid dimensions and colors

- **WHEN** the game scene starts
- **THEN** an 8×5 grid of bricks is created (40 bricks total)
- **AND** every brick in a given row uses that row's color from `BRICK_ROW_COLORS`

#### Scenario: Centered, non-overlapping placement

- **WHEN** the grid is built
- **THEN** brick positions are horizontally centered with equal left and right margins
- **AND** no two bricks overlap

#### Scenario: Each brick carries hit points

- **WHEN** the grid is built
- **THEN** every brick descriptor carries a `hitPoints` value of at least `1`

### Requirement: Ball destroys bricks

When the ball (or a laser bolt) contacts a brick, the brick SHALL take `1` point of damage via `BrickGrid.hit(brick)`, which returns `{ destroyed, row, powerUp }`. If the brick's remaining hit points are still above `0`, the brick SHALL survive — it MUST NOT be destroyed, MUST NOT drop a power-up, MUST NOT count toward a cleared row or the win, and SHALL show a distinct **damaged** look. When the hit reduces the brick's hit points to `0`, the brick SHALL be destroyed and removed from play, the contacting ball SHALL bounce off it with its speed magnitude preserved, and a `brick-destroyed` event SHALL be emitted on the scene emitter carrying the destroyed brick's row index. Exactly one brick MUST be affected per contact.

#### Scenario: Single-hit brick destroyed on contact

- **WHEN** the ball collides with a brick that has `1` hit point
- **THEN** that brick is removed from the grid and the display
- **AND** the ball bounces off it without changing speed

#### Scenario: Hard brick survives its first hit

- **WHEN** the ball collides with a hard brick that has `2` hit points
- **THEN** the brick survives with `1` hit point remaining and shows a damaged look
- **AND** no brick is removed, no power-up is dropped, and no row-clear or win is triggered

#### Scenario: Hard brick destroyed on its final hit

- **WHEN** a hard brick at `1` remaining hit point is hit again
- **THEN** the brick is destroyed and a `brick-destroyed` event is emitted with its row index
- **AND** it drops its assigned power-up (if any) and counts toward row-clear and the win

#### Scenario: Laser bolt deals one damage

- **WHEN** a laser bolt contacts a hard brick that has `2` hit points
- **THEN** the brick takes `1` damage and survives with `1` hit point, consistent with a ball hit

#### Scenario: One brick per contact

- **WHEN** the ball contacts a brick in a single physics step
- **THEN** exactly one brick is affected (not multiple)

### Requirement: Win on clearing all bricks

When the last brick in the grid is destroyed, the game SHALL emit a `level-cleared` event on the scene emitter, stop the ball, and surface a "You Win" state. A brick that is merely damaged (hit points above `0`) SHALL still count as remaining, so the win MUST NOT trigger while any brick — including a damaged hard brick — is still in play.

#### Scenario: All bricks cleared

- **WHEN** the final brick is destroyed and no bricks remain
- **THEN** a `level-cleared` event is emitted
- **AND** the ball is stopped
- **AND** a win state ("You Win") is shown

#### Scenario: Damaged hard brick keeps the level open

- **WHEN** every brick has been destroyed except one hard brick that has been damaged to `1` hit point
- **THEN** the level is not cleared and no `level-cleared` event is emitted
