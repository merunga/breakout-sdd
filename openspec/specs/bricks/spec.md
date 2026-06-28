# bricks Specification

## Purpose
TBD - created by archiving change bricks. Update Purpose after archive.
## Requirements
### Requirement: Brick grid layout

The game SHALL render a grid of `BRICK_COLS` × `BRICK_ROWS` (8 × 5) bricks near the top of the canvas, horizontally centered with symmetric side margins and configurable cell size and gaps. Each row SHALL use a distinct color from `BRICK_ROW_COLORS` (top to bottom), and each brick SHALL have 1 hit point. The grid layout MUST be computed by pure logic with no Phaser dependency so it is unit-testable.

#### Scenario: Grid dimensions and colors

- **WHEN** the game scene starts
- **THEN** an 8×5 grid of bricks is created (40 bricks total)
- **AND** every brick in a given row uses that row's color from `BRICK_ROW_COLORS`

#### Scenario: Centered, non-overlapping placement

- **WHEN** the grid is built
- **THEN** brick positions are horizontally centered with equal left and right margins
- **AND** no two bricks overlap

### Requirement: Ball destroys bricks

When the ball contacts a brick, the brick SHALL be destroyed and removed from play, and the ball SHALL bounce off the brick with its speed magnitude preserved. Exactly one brick MUST be destroyed per contact. Each destruction SHALL emit a `brick-destroyed` event on the scene emitter carrying the destroyed brick's row index.

#### Scenario: Brick destroyed on contact

- **WHEN** the ball collides with a brick
- **THEN** that brick is removed from the grid and the display
- **AND** the ball bounces off it without changing speed

#### Scenario: One brick per contact

- **WHEN** the ball contacts a brick in a single physics step
- **THEN** exactly one brick is destroyed (not multiple)

#### Scenario: Destruction event carries the row

- **WHEN** a brick is destroyed
- **THEN** a `brick-destroyed` event is emitted with the destroyed brick's row index

### Requirement: Ball speed ramp on cleared row

Each time a full brick row is cleared, the ball speed SHALL increase by 5% of its current speed, capped at 450 px/s (`BALL_SPEED_MAX`). The increase MUST rescale the ball's current velocity magnitude without changing its direction. The ramp calculation MUST be pure logic with no Phaser dependency.

#### Scenario: Speed increases when a row is cleared

- **WHEN** the last brick of a row is destroyed
- **THEN** the ball speed increases to 105% of its current value (direction unchanged)

#### Scenario: Speed is capped

- **WHEN** a 5% increase would exceed 450 px/s
- **THEN** the ball speed is set to exactly 450 px/s

### Requirement: Win on clearing all bricks

When the last brick in the grid is destroyed, the game SHALL emit a `level-cleared` event on the scene emitter, stop the ball, and surface a "You Win" state.

#### Scenario: All bricks cleared

- **WHEN** the final brick is destroyed and no bricks remain
- **THEN** a `level-cleared` event is emitted
- **AND** the ball is stopped
- **AND** a win state ("You Win") is shown

