## MODIFIED Requirements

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
