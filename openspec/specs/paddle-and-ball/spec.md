# paddle-and-ball Specification

## Purpose
TBD - created by archiving change paddle-and-ball. Update Purpose after archive.
## Requirements
### Requirement: Paddle movement

The game SHALL provide a paddle that moves horizontally only, at a fixed vertical position near the bottom of the canvas, controllable by both keyboard and pointer. The paddle MUST always remain fully within the canvas horizontal bounds. Keyboard movement MUST be framerate-independent (scaled by frame delta) at `PADDLE_SPEED`.

#### Scenario: Move with arrow keys

- **WHEN** the player holds the left or right arrow key
- **THEN** the paddle moves in that direction at `PADDLE_SPEED` (400 px/s), scaled by frame delta

#### Scenario: Follow the pointer

- **WHEN** the player moves the mouse/pointer horizontally over the canvas
- **THEN** the paddle center tracks the pointer X position

#### Scenario: Clamped to canvas bounds

- **WHEN** input would move the paddle past the left or right edge
- **THEN** the paddle stops with its full width inside the canvas (between `halfWidth` and `CANVAS_WIDTH - halfWidth`)

### Requirement: Ball rest and launch

The game SHALL start the ball at rest, centered above the paddle and following the paddle's horizontal motion, until the player launches it. On launch the ball MUST travel at a constant `BALL_SPEED` directed upward at an angle.

#### Scenario: Ball rests on the paddle

- **WHEN** the ball is not yet launched
- **THEN** the ball stays centered above the paddle and moves horizontally with it

#### Scenario: Launch on input

- **WHEN** the player presses Space or performs a pointer-down while the ball is resting
- **THEN** the ball launches upward at `BALL_SPEED` (300 px/s)

### Requirement: Ball wall bounce

The ball SHALL bounce off the left, right, and top walls of the canvas while preserving its speed magnitude. The bottom edge MUST NOT bounce the ball.

#### Scenario: Bounce off a side or top wall

- **WHEN** the ball reaches the left, right, or top wall
- **THEN** the ball reflects off that wall and continues at `BALL_SPEED`

### Requirement: Paddle bounce angle

When the ball collides with the paddle, the resulting bounce angle SHALL depend on the horizontal hit position relative to the paddle center: a center hit reflects vertically (straight up) and the far edges reflect at the maximum angle `MAX_BOUNCE_ANGLE_DEG` (60°) from vertical. The speed magnitude MUST be preserved (`BALL_SPEED`). The bounce-angle computation MUST be pure logic with no Phaser dependency so it is unit-testable.

#### Scenario: Center hit bounces straight up

- **WHEN** the ball hits the paddle at its center
- **THEN** the ball travels straight up (no horizontal velocity component)

#### Scenario: Edge hit bounces at maximum angle

- **WHEN** the ball hits the paddle at its far left or far right edge
- **THEN** the ball bounces upward at ±`MAX_BOUNCE_ANGLE_DEG` (60°) from vertical, toward that side

#### Scenario: Speed preserved after paddle bounce

- **WHEN** the ball bounces off the paddle at any hit position
- **THEN** the ball's speed magnitude remains `BALL_SPEED`

### Requirement: Ball loss and reset

When the ball exits the bottom edge of the canvas it SHALL be considered lost: the game MUST emit a `ball-lost` event, reset the ball to rest on the paddle, and wait for player input to relaunch. No life counting or game-over occurs in this capability.

#### Scenario: Ball exits the bottom

- **WHEN** the ball crosses the bottom edge of the canvas
- **THEN** a `ball-lost` event is emitted on the scene event emitter
- **AND** the ball resets to rest centered above the paddle, awaiting relaunch input

