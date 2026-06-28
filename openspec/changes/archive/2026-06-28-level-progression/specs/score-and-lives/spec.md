## MODIFIED Requirements

### Requirement: Per-row scoring

Each `brick-destroyed` event SHALL increase the score by a point value determined by the destroyed brick's row index, per `docs/game-design.md`: `(BRICK_ROWS - row) * 10`, so the top row (row 0) is worth the most and each row down is worth 10 less, bottoming out at 10 for the lowest row. With `BRICK_ROWS` = 8 this is row 0 = 80, row 1 = 70, … row 7 = 10. The score SHALL start at 0. The point-per-row mapping and score accumulation MUST be pure logic with no Phaser dependency so it is unit-testable.

#### Scenario: Points awarded by row

- **WHEN** a `brick-destroyed` event is received with row index 0
- **THEN** the score increases by 80
- **AND** destroying a brick in the bottom row (row `BRICK_ROWS - 1`) increases the score by 10

#### Scenario: Score accumulates across destructions

- **WHEN** bricks in rows 0, 2, and 4 are destroyed in sequence
- **THEN** the score equals 80 + 60 + 40 = 180

#### Scenario: Score starts at zero

- **WHEN** a new game begins
- **THEN** the score is 0

### Requirement: Victory on clearing all bricks

The game state SHALL track the current `level` (a 1-based number starting at `1`)
alongside score, lives, and status. When a `level-cleared` event is received, the
pure reducer SHALL, if the current level is below `TOTAL_LEVELS`, advance to the
next level — incrementing `level` while leaving status as `playing` and carrying
score and lives unchanged — and otherwise transition to a terminal "Victory"
state. The Victory screen ("You Win", showing the final score) SHALL be surfaced
only after the final level (`TOTAL_LEVELS`) is cleared, via a `game-won` event;
advancing to a non-final level SHALL emit a `level-changed` event instead. This
Victory screen replaces the minimal placeholder win state from the `bricks`
change. The level-advance and win transitions MUST be derivable by pure logic.

#### Scenario: Clearing a non-final level advances

- **WHEN** a `level-cleared` event is received while the current level is below `TOTAL_LEVELS`
- **THEN** the level increases by one and the status remains `playing`
- **AND** the score and lives are unchanged
- **AND** no Victory screen is shown

#### Scenario: Clearing the final level wins

- **WHEN** a `level-cleared` event is received while the current level is `TOTAL_LEVELS`
- **THEN** the status transitions to the terminal Victory state
- **AND** a Victory ("You Win") screen showing the final score is displayed

#### Scenario: Only the first terminal transition applies

- **WHEN** the game has already reached Game Over or Victory
- **THEN** further score, lives, or level events do not change the displayed outcome

### Requirement: Restart from an end screen

While a Game Over or Victory screen is shown, pressing Space or the pointer SHALL restart the game from level 1: the score resets to 0, lives reset to 3, the current level returns to 1, the brick grid is rebuilt from level 1's layout, the ball and paddle return to their starting positions, and the end screen is dismissed.

#### Scenario: Restart resets the game

- **WHEN** the player presses Space (or clicks) on a Game Over or Victory screen
- **THEN** the score returns to 0, lives return to 3, and the level returns to 1
- **AND** level 1's brick grid is present
- **AND** the ball rests on the paddle ready to launch
- **AND** the end screen is no longer shown
