# power-ups Specification

## Purpose
TBD - created by archiving change power-ups. Update Purpose after archive.
## Requirements
### Requirement: Power-up drop decision

When the brick grid is constructed, the game SHALL decide via pure logic, once per brick, whether that brick hides a power-up, with probability `POWERUP_DROP_CHANCE`, and for each brick that hides one SHALL select a power-up type by weighted random selection over the `POWERUP_TYPES` table. The decision and selection MUST be pure logic with no Phaser dependency and MUST take a random source as an injected parameter (no `Math.random()` inside the system) so it is deterministic and unit-testable. When a brick is destroyed, it SHALL drop its pre-assigned power-up (or nothing if it was assigned none); destruction MUST NOT roll randomness.

#### Scenario: A brick is assigned a power-up below the chance threshold

- **WHEN** the grid is built and a brick's injected random value falls within `POWERUP_DROP_CHANCE`
- **THEN** the logic assigns that brick a power-up type

#### Scenario: No assignment above the chance threshold

- **WHEN** the grid is built and a brick's injected random value falls outside `POWERUP_DROP_CHANCE`
- **THEN** the logic assigns that brick no power-up (the brick will drop nothing)

#### Scenario: Type chosen by weight

- **WHEN** a brick is assigned a power-up
- **THEN** the assigned type is one of the `POWERUP_TYPES` entries chosen according to its weight, determined by the injected random value

#### Scenario: One assignment per brick

- **WHEN** the grid of N bricks is built
- **THEN** the logic produces exactly N assignments, one aligned to each brick, each being a power-up type or none

#### Scenario: Destroyed brick drops its pre-assigned power-up

- **WHEN** a brick that was assigned a power-up is destroyed
- **THEN** that pre-assigned power-up is dropped at the brick's position
- **AND** a destroyed brick assigned no power-up drops nothing

### Requirement: Hidden power-up indicator on bricks

A brick that hides a power-up SHALL display, before it is destroyed, an indicator of that power-up: the power-up type's glyph rendered in that type's color, using the same `glyph` and `color` from the `POWERUP_TYPES` entry that the dropped power-up uses. A brick that hides no power-up SHALL display no indicator. When a brick is destroyed, its indicator SHALL be removed at the same time, leaving no orphaned indicator on screen.

#### Scenario: Brick with a power-up shows its glyph

- **WHEN** the grid is rendered and a brick has been assigned a power-up
- **THEN** that brick displays the assigned power-up type's glyph in that type's color
- **AND** the glyph and color match those of the power-up the brick will drop

#### Scenario: Brick without a power-up shows no indicator

- **WHEN** the grid is rendered and a brick has been assigned no power-up
- **THEN** that brick displays no power-up indicator

#### Scenario: Indicator is removed with its brick

- **WHEN** a brick that displays a power-up indicator is destroyed
- **THEN** the indicator is removed together with the brick
- **AND** no indicator remains where the brick was

### Requirement: Falling power-up entity

A dropped power-up SHALL appear at the destroyed brick's position as a generated (asset-free) entity with an Arcade body and SHALL fall straight down at `POWERUP_FALL_SPEED`. Each power-up type SHALL be visually distinguishable by both a distinct color and a short glyph (not color alone). A power-up that exits the bottom edge of the canvas without being caught SHALL be removed from play. Each spawn SHALL emit a `powerup-dropped` event on the scene emitter carrying the power-up type.

#### Scenario: Power-up spawns and falls

- **WHEN** a destroyed brick drops a power-up
- **THEN** a power-up entity appears at that brick's position and moves downward at `POWERUP_FALL_SPEED`
- **AND** a `powerup-dropped` event is emitted with the power-up type

#### Scenario: Uncaught power-up is removed

- **WHEN** a falling power-up exits the bottom edge of the canvas
- **THEN** it is removed from play and has no effect

#### Scenario: Types are visually distinct

- **WHEN** power-ups of different types are on screen
- **THEN** each is rendered with its type's distinct color and glyph

### Requirement: Catching a power-up

When the paddle contacts a falling power-up, the power-up SHALL be removed from play, the game SHALL emit a `powerup-collected` event carrying the power-up type, and the corresponding effect SHALL be applied.

#### Scenario: Paddle catches a power-up

- **WHEN** the paddle contacts a falling power-up
- **THEN** the power-up is removed from the display
- **AND** a `powerup-collected` event is emitted with its type
- **AND** the power-up's effect is applied

### Requirement: Wide paddle effect

Catching a wide-paddle power-up SHALL widen the paddle to `WIDE_PADDLE_WIDTH` for `WIDE_PADDLE_DURATION_MS`, after which the paddle SHALL revert to its normal width (`PADDLE_WIDTH`) and a `powerup-expired` event SHALL be emitted with the type. Catching another wide-paddle power-up while the effect is active SHALL refresh (restart) the duration rather than stack additional width or time. The paddle SHALL remain fully within the canvas bounds on both widening and reverting.

#### Scenario: Paddle widens then reverts

- **WHEN** a wide-paddle power-up is caught
- **THEN** the paddle width becomes `WIDE_PADDLE_WIDTH`
- **AND** after `WIDE_PADDLE_DURATION_MS` the paddle width returns to `PADDLE_WIDTH`
- **AND** a `powerup-expired` event is emitted with the wide-paddle type

#### Scenario: Re-catch refreshes the timer

- **WHEN** a wide-paddle power-up is caught while the wide-paddle effect is already active
- **THEN** the paddle width stays `WIDE_PADDLE_WIDTH` (it does not grow further)
- **AND** the remaining duration is reset to `WIDE_PADDLE_DURATION_MS`

#### Scenario: Widened paddle stays on screen

- **WHEN** the paddle is widened near a canvas edge
- **THEN** the full widened paddle remains within the canvas bounds

### Requirement: Multiball effect

Catching a multiball power-up SHALL add `MULTIBALL_EXTRA_COUNT` additional balls to play, spawned from an active ball's position with diverging velocities. Each additional ball SHALL behave like the original ball: it bounces off walls, the paddle, and bricks, and destroys bricks on contact.

#### Scenario: Extra balls are added

- **WHEN** a multiball power-up is caught
- **THEN** `MULTIBALL_EXTRA_COUNT` additional balls enter play moving in different directions
- **AND** each additional ball bounces and destroys bricks like the original ball

### Requirement: Life lost only when the last ball is lost

While more than one ball is in play, a ball exiting the bottom edge SHALL be removed silently without losing a life or resetting play. A life (`ball-lost`) SHALL be lost only when the last remaining ball exits the bottom edge, after which the existing reset-on-paddle and lives flow applies unchanged.

#### Scenario: Losing one of several balls costs no life

- **WHEN** a ball exits the bottom edge while other balls remain in play
- **THEN** that ball is removed and play continues
- **AND** no life is lost and no reset occurs

#### Scenario: Losing the last ball costs a life

- **WHEN** the last remaining ball exits the bottom edge
- **THEN** a `ball-lost` event is emitted
- **AND** the existing lives/reset behavior applies (ball resets on the paddle while lives remain)

### Requirement: Active-effect HUD indicator

`UIScene` SHALL display an indicator for active time-boxed power-up effects, showing the effect and its remaining time, updated by listening to `GameScene` power-up events. `UIScene` MUST derive the indicator from `powerup-collected` and `powerup-expired` events, not by running game logic itself.

#### Scenario: Indicator appears while an effect is active

- **WHEN** a wide-paddle power-up is collected
- **THEN** the HUD shows an active wide-paddle indicator with remaining time

#### Scenario: Indicator clears on expiry

- **WHEN** the wide-paddle effect expires
- **THEN** the HUD removes the wide-paddle indicator

### Requirement: Power-up state resets on restart

When the game is restarted from an end screen, all in-flight power-up entities and any additional balls SHALL be removed, active power-up effects SHALL be cancelled (paddle width reset to `PADDLE_WIDTH`, any wide-paddle timer cancelled), and play SHALL resume with a single ball, so a fresh game carries no leftover power-up effects, entities, or timers.

#### Scenario: Restart clears power-up effects and entities

- **WHEN** the game is restarted while power-ups are falling and the wide-paddle effect is active with multiple balls in play
- **THEN** no power-up entities remain
- **AND** the paddle is at its normal width
- **AND** exactly one ball rests on the paddle ready to launch

