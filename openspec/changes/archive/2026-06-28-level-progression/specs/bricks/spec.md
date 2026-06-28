## MODIFIED Requirements

### Requirement: Brick grid layout

The game SHALL render the bricks for the current level from that level's layout —
a per-cell grid that marks each cell present or empty and carries each present
brick's `hitPoints` (default `1`; hard bricks `2`). The grid SHALL be built by
the pure `buildBrickGrid`, which consumes a `cells` grid (presence + per-cell hit
points) rather than a fixed row count and `hardRows`, and SHALL be rebuilt for
each level. Bricks SHALL be placed near the top of the canvas, horizontally
centered with symmetric side margins within a `BRICK_COLS`-wide bounding box and
configurable cell size and gaps, so empty cells simply leave gaps without
shifting the remaining bricks. Each row SHALL use a distinct color from
`BRICK_ROW_COLORS` (top to bottom). The grid layout — including each brick's
`hitPoints` — MUST be computed by pure logic with no Phaser dependency so it is
unit-testable.

#### Scenario: Bricks built from the current level's layout

- **WHEN** a level is loaded
- **THEN** a brick is created for each present cell in that level's layout with the cell's hit points
- **AND** empty cells have no brick

#### Scenario: Centered, non-overlapping placement

- **WHEN** the grid is built
- **THEN** brick positions are horizontally centered with equal left and right margins within the `BRICK_COLS`-wide bounding box
- **AND** no two bricks overlap

#### Scenario: Each brick carries hit points

- **WHEN** the grid is built
- **THEN** every present brick carries a `hitPoints` value of at least `1`

### Requirement: Win on clearing all bricks

When the last brick in the current level's grid is destroyed, the game SHALL
emit a `level-cleared` event on the scene emitter and stop the ball. This event
signals that the level's bricks are gone; the progression capability decides
whether to advance to the next level or, after the final level, surface the
terminal "You Win" (Victory) state. A brick that is merely damaged (hit points
above `0`) SHALL still count as remaining, so `level-cleared` MUST NOT be emitted
while any brick — including a damaged hard brick — is still in play.

#### Scenario: All bricks cleared

- **WHEN** the final brick of the current level is destroyed and no bricks remain
- **THEN** a `level-cleared` event is emitted
- **AND** the ball is stopped

#### Scenario: Damaged hard brick keeps the level open

- **WHEN** every brick has been destroyed except one hard brick that has been damaged to `1` hit point
- **THEN** no `level-cleared` event is emitted
