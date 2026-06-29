# score-and-lives Specification

## Purpose
TBD - created by archiving change score-and-lives. Update Purpose after archive.
## Requirements
### Requirement: Per-row scoring

Each `brick-destroyed` event SHALL increase the score by the destroyed brick's per-row point value **multiplied by the current combo multiplier**. The per-row value is determined by the brick's row index, per `docs/game-design.md`: `(BRICK_ROWS - row) * 10`, so the top row (row 0) is worth the most and each row down is worth 10 less, bottoming out at 10 for the lowest row. With `BRICK_ROWS` = 8 this is row 0 = 80, row 1 = 70, … row 7 = 10. The combo multiplier is `comboMultiplier(combo)` derived from the in-state combo counter (see "Combo multiplier and reset"). The score SHALL start at 0. The point-per-row mapping, combo multiplier, and score accumulation MUST be pure logic with no Phaser dependency so they are unit-testable.

#### Scenario: Points awarded by row at the base multiplier

- **WHEN** a `brick-destroyed` event is received with row index 0 as the first destruction of a combo (multiplier ×1)
- **THEN** the score increases by 80
- **AND** destroying a brick in the bottom row (row `BRICK_ROWS - 1`) as the first destruction of a combo increases the score by 10

#### Scenario: Score accumulates with the combo multiplier

- **WHEN** bricks in rows 0, 2, and 4 are destroyed in one uninterrupted run (multipliers ×1, ×2, ×3)
- **THEN** the score equals (80 × 1) + (60 × 2) + (40 × 3) = 320

#### Scenario: Score starts at zero

- **WHEN** a new game begins
- **THEN** the score is 0

### Requirement: Lives counter

The game SHALL start with `STARTING_LIVES` (3) lives. Each `ball-lost` event SHALL subtract one life. Each `extra-life` event SHALL add one life. While at least one life remains after a loss, the ball SHALL reset on the paddle and relaunch on input (existing `paddle-and-ball` behavior). The lives transitions MUST be pure logic with no Phaser dependency.

#### Scenario: Lives start at three

- **WHEN** a new game begins
- **THEN** the lives count is 3

#### Scenario: Losing the ball subtracts a life

- **WHEN** a `ball-lost` event is received while lives are greater than 1
- **THEN** the lives count decreases by one
- **AND** the ball resets on the paddle and relaunches on input

#### Scenario: Extra life adds a life

- **WHEN** an `extra-life` event is received while the game is playing
- **THEN** the lives count increases by one
- **AND** no other game state changes

### Requirement: HUD displays score and lives

`UIScene` SHALL render a HUD overlay above the play field showing the current score and remaining lives, and SHALL update it whenever the score or lives change. `UIScene` MUST read these values from `GameScene` state events, not by computing game logic itself.

#### Scenario: HUD reflects the current score

- **WHEN** the score changes
- **THEN** the HUD score readout updates to the new value

#### Scenario: HUD reflects the current lives

- **WHEN** a life is lost
- **THEN** the HUD lives readout updates to the new count

#### Scenario: HUD shows initial state on a fresh game

- **WHEN** a new game starts
- **THEN** the HUD shows a score of 0 and 3 lives

### Requirement: Game Over on zero lives

When a `ball-lost` event reduces lives to 0, the game SHALL stop the ball (no relaunch), transition to a terminal "Game Over" state, and surface a Game Over screen showing the final score. The transition to the terminal state MUST be derivable by pure logic.

#### Scenario: Last life lost ends the game

- **WHEN** a `ball-lost` event is received while exactly one life remains
- **THEN** the lives count becomes 0
- **AND** the ball is stopped and does not relaunch
- **AND** a Game Over screen showing the final score is displayed

### Requirement: Victory on clearing all bricks

The game state SHALL track the current `level` (a 1-based number starting at `1`)
alongside score, lives, combo, and status. When a `level-cleared` event is received, the
pure reducer SHALL, if the current level is below `TOTAL_LEVELS`, advance to the
next level — incrementing `level` while leaving status as `playing` and carrying
score and lives unchanged — and otherwise transition to a terminal "Victory"
state. On the transition to the terminal Victory state (final level cleared), the
reducer SHALL add a lives-remaining bonus of `livesRemaining × LIVES_BONUS_PER_LIFE`
to the score, exactly once; this bonus SHALL NOT be awarded on Game Over or on any
non-final `level-cleared`. The Victory screen ("You Win", showing the bonused final
score) SHALL be surfaced only after the final level (`TOTAL_LEVELS`) is cleared, via
a `game-won` event; advancing to a non-final level SHALL emit a `level-changed` event
instead. This Victory screen replaces the minimal placeholder win state from the
`bricks` change. The level-advance, lives-bonus, and win transitions MUST be derivable
by pure logic.

#### Scenario: Clearing a non-final level advances

- **WHEN** a `level-cleared` event is received while the current level is below `TOTAL_LEVELS`
- **THEN** the level increases by one and the status remains `playing`
- **AND** the score and lives are unchanged
- **AND** no Victory screen is shown
- **AND** no lives bonus is awarded

#### Scenario: Clearing the final level wins and awards the lives bonus

- **WHEN** a `level-cleared` event is received while the current level is `TOTAL_LEVELS` and 2 lives remain
- **THEN** the status transitions to the terminal Victory state
- **AND** the score increases by `2 × LIVES_BONUS_PER_LIFE`
- **AND** a Victory ("You Win") screen showing the final score is displayed

#### Scenario: Game Over awards no lives bonus

- **WHEN** the game reaches Game Over (lives fall to 0) with the player not having won
- **THEN** no lives-remaining bonus is added to the score

#### Scenario: Only the first terminal transition applies

- **WHEN** the game has already reached Game Over or Victory
- **THEN** further score, lives, level, or combo events do not change the displayed outcome

### Requirement: Restart from an end screen

While a Game Over or Victory screen is shown, pressing Space or the pointer SHALL restart the game from level 1: the score resets to 0, lives reset to 3, the current level returns to 1, the brick grid is rebuilt from level 1's layout, the ball and paddle return to their starting positions, and the end screen is dismissed.

#### Scenario: Restart resets the game

- **WHEN** the player presses Space (or clicks) on a Game Over or Victory screen
- **THEN** the score returns to 0, lives return to 3, and the level returns to 1
- **AND** level 1's brick grid is present
- **AND** the ball rests on the paddle ready to launch
- **AND** the end screen is no longer shown

### Requirement: Combo multiplier and reset

The game state SHALL track a `combo` counter that starts at 0 on a new game (`initialGameState`). Each `brick-destroyed` event (a destroying hit) SHALL increment `combo` by one before the destroyed brick's points are multiplied, so the first destruction of a run scores at ×1, the second at ×2, and so on. The applied multiplier SHALL be `comboMultiplier(combo) = min(combo, COMBO_MULTIPLIER_MAX)`, capping the multiplier at `COMBO_MULTIPLIER_MAX` (5) while the combo counter itself may keep climbing. The `combo` counter SHALL reset to 0 on a `paddle-hit` event, on a `ball-lost` event, and on a `level-cleared` event. A non-destroying hit on a hard brick produces no `brick-destroyed` event, so it neither increments nor resets the combo. Under multiball the combo is a single game-wide counter: any ball destroying any brick advances it and any ball touching the paddle (emitting `paddle-hit`) resets it. The combo counter, multiplier curve, and all resets MUST be pure logic with no Phaser dependency, and `comboMultiplier` MUST be independently unit-testable.

#### Scenario: Combo increments and multiplies consecutive destructions

- **WHEN** three bricks are destroyed in one uninterrupted run
- **THEN** the multiplier applied is ×1, then ×2, then ×3 in order

#### Scenario: Multiplier is capped

- **WHEN** the combo counter exceeds `COMBO_MULTIPLIER_MAX`
- **THEN** the applied multiplier stays at `COMBO_MULTIPLIER_MAX`

#### Scenario: Paddle hit resets the combo

- **WHEN** a `paddle-hit` event is received mid-combo
- **THEN** the combo counter returns to 0
- **AND** the next `brick-destroyed` scores at ×1
- **AND** the score and lives are otherwise unchanged by the `paddle-hit`

#### Scenario: Losing the ball resets the combo

- **WHEN** a `ball-lost` event is received mid-combo
- **THEN** the combo counter returns to 0 (in addition to the existing life loss)

#### Scenario: Clearing a level resets the combo

- **WHEN** a `level-cleared` event is received mid-combo
- **THEN** the combo counter returns to 0

#### Scenario: Combo starts at zero

- **WHEN** a new game begins
- **THEN** the combo counter is 0

### Requirement: Transient combo indicator

On a destroying hit whose applied multiplier is ≥ 2, `GameScene` SHALL display a transient floating `×N` text at the destroyed brick's position that rises and fades out, then destroys itself. The indicator SHALL be asset-free, time-boxed, and self-cleaning, following the existing juice pattern (e.g. `burstBrick`). No persistent HUD element SHALL be added: `UIScene` and the score/lives HUD remain unchanged. The indicator is presentation only and SHALL NOT influence the deterministic score.

#### Scenario: Popup appears on a multiplied destruction

- **WHEN** a brick is destroyed with an applied multiplier of ×2 or higher
- **THEN** a floating `×N` popup appears at the brick's position and fades out

#### Scenario: No popup at the base multiplier

- **WHEN** a brick is destroyed with an applied multiplier of ×1
- **THEN** no combo popup is shown

#### Scenario: Indicator does not change the HUD

- **WHEN** combo popups appear during play
- **THEN** the persistent HUD shows only score and lives, with no combo field

