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

### Requirement: Expanded power-up catalog

The `POWERUP_TYPES` table SHALL contain six power-up types: the existing `wide-paddle` and `multiball`, plus `laser`, `slow-ball`, `sticky`, and `extra-life`. Each new type SHALL have a distinct color and a distinct short glyph — `L` (laser), `S` (slow ball), `C` (sticky), `+` (extra life) — and a drop weight, so the existing pure weighted drop-decision logic selects among all six without modification. `GameScene.applyPowerUp` SHALL route each of the six types to its effect.

#### Scenario: Catalog contains six selectable types

- **WHEN** the power-up catalog is read
- **THEN** it contains `wide-paddle`, `multiball`, `laser`, `slow-ball`, `sticky`, and `extra-life`
- **AND** each has a distinct color and a distinct glyph

#### Scenario: Each type is routed to an effect

- **WHEN** a power-up of any of the six types is caught
- **THEN** `applyPowerUp` applies that type's effect

### Requirement: Laser paddle effect

Catching a `laser` power-up SHALL activate the laser effect for `LASER_DURATION_MS`, during which a launch/fire input SHALL fire one or more bolts upward from the paddle. The effect SHALL revert when the duration elapses, emitting a `powerup-expired` event with the `laser` type, after which fire input no longer produces bolts. Catching another `laser` power-up while the effect is active SHALL refresh (restart) the duration rather than stack additional time. While inactive, fire input SHALL NOT produce bolts.

#### Scenario: Laser fires bolts while active

- **WHEN** a `laser` power-up is caught and the player presses fire
- **THEN** at least one bolt is spawned and travels upward from the paddle

#### Scenario: Laser expires and stops firing

- **WHEN** `LASER_DURATION_MS` elapses after the laser was caught
- **THEN** a `powerup-expired` event is emitted with the `laser` type
- **AND** subsequent fire input produces no bolts

#### Scenario: Re-catch refreshes the laser timer

- **WHEN** a `laser` power-up is caught while the laser effect is already active
- **THEN** the remaining duration is reset to `LASER_DURATION_MS`
- **AND** the effect does not stack a second concurrent laser

### Requirement: Laser bolt entity and brick damage

A laser bolt SHALL be a generated (asset-free) entity with an Arcade body that travels straight up at `LASER_BOLT_SPEED`. A bolt that contacts a brick SHALL deal `LASER_BOLT_DAMAGE` (1) damage to that brick — destroying a single-hit brick — and SHALL be removed on contact. A bolt that exits the top edge of the canvas without hitting a brick SHALL be removed from play. Bolt-vs-brick contact SHALL be resolved by a dedicated bolt↔brick collider.

#### Scenario: Bolt damages a brick and is consumed

- **WHEN** a fired bolt contacts a brick
- **THEN** the brick takes 1 damage (a single-hit brick is destroyed)
- **AND** the bolt is removed from play

#### Scenario: Bolt that misses is removed

- **WHEN** a fired bolt exits the top edge of the canvas without hitting a brick
- **THEN** the bolt is removed from play

### Requirement: Slow ball effect

Catching a `slow-ball` power-up SHALL set every live ball's speed to `SLOW_BALL_SPEED` (below the normal speed floor) for `SLOW_BALL_DURATION_MS`, after which every live ball's speed SHALL revert to the normal ball speed and a `powerup-expired` event SHALL be emitted with the `slow-ball` type. Catching another `slow-ball` power-up while the effect is active SHALL refresh (restart) the duration rather than stack additional slowing. Balls spawned while the effect is active (for example via multiball) SHALL also move at the slowed speed.

#### Scenario: Balls slow then revert

- **WHEN** a `slow-ball` power-up is caught
- **THEN** every live ball moves at `SLOW_BALL_SPEED`
- **AND** after `SLOW_BALL_DURATION_MS` every live ball reverts to the normal ball speed
- **AND** a `powerup-expired` event is emitted with the `slow-ball` type

#### Scenario: Re-catch refreshes the slow-ball timer

- **WHEN** a `slow-ball` power-up is caught while the slow-ball effect is already active
- **THEN** the ball speed stays `SLOW_BALL_SPEED` (it does not slow further)
- **AND** the remaining duration is reset to `SLOW_BALL_DURATION_MS`

### Requirement: Sticky paddle effect

Catching a `sticky` power-up SHALL activate the sticky effect for `STICKY_DURATION_MS`. While active, a launched ball that contacts the paddle SHALL be caught and held on the paddle instead of bouncing, and SHALL move with the paddle until released. The next launch/fire input SHALL release all currently held balls, relaunching them upward. When the effect expires, a `powerup-expired` event SHALL be emitted with the `sticky` type and any still-held balls SHALL be released. Catching another `sticky` power-up while the effect is active SHALL refresh (restart) the duration rather than stack additional time. With multiple balls in play (multiball), every ball that touches the paddle while sticky is active SHALL be held, and a single release input SHALL release them all together.

#### Scenario: Ball is caught and released on input

- **WHEN** the sticky effect is active and a launched ball contacts the paddle
- **THEN** the ball is held on the paddle and moves with it
- **AND** the next launch/fire input releases the ball, relaunching it upward

#### Scenario: Sticky releases all held balls together

- **WHEN** the sticky effect is active with multiple balls held on the paddle
- **THEN** a single release input releases all held balls together

#### Scenario: Sticky expires and releases held balls

- **WHEN** `STICKY_DURATION_MS` elapses while balls are held
- **THEN** a `powerup-expired` event is emitted with the `sticky` type
- **AND** any still-held balls are released and resume normal bouncing

#### Scenario: Re-catch refreshes the sticky timer

- **WHEN** a `sticky` power-up is caught while the sticky effect is already active
- **THEN** the remaining duration is reset to `STICKY_DURATION_MS`
- **AND** the effect does not stack a second concurrent sticky

### Requirement: Extra life effect

Catching an `extra-life` power-up SHALL immediately add one life through the existing lives system, emitting a `powerup-collected` event with the `extra-life` type. The effect SHALL be instant: it has no duration, starts no timer, emits no `powerup-expired` event, and produces no HUD countdown entry.

#### Scenario: Extra life increments lives instantly

- **WHEN** an `extra-life` power-up is caught
- **THEN** the lives count increases by one
- **AND** a `powerup-collected` event is emitted with the `extra-life` type

#### Scenario: Extra life has no timed effect

- **WHEN** an `extra-life` power-up is caught
- **THEN** no power-up timer is started and no `powerup-expired` event is emitted
- **AND** no active-effect countdown is shown for it

### Requirement: Active-effect HUD indicator

`UIScene` SHALL display indicators for active time-boxed power-up effects, showing each active effect and its remaining time, updated by listening to `GameScene` power-up events. Multiple time-boxed effects (for example wide paddle, laser, slow ball, and sticky) MAY be active at once, and the HUD SHALL show a separate countdown for each active effect. Instant effects (extra life) SHALL NOT produce a HUD entry. `UIScene` MUST derive the indicators from `powerup-collected` and `powerup-expired` events, not by running game logic itself.

#### Scenario: Indicator appears while an effect is active

- **WHEN** a time-boxed power-up (for example wide paddle) is collected
- **THEN** the HUD shows an active indicator for that effect with remaining time

#### Scenario: Multiple concurrent effects each show a countdown

- **WHEN** two or more time-boxed effects are active at the same time
- **THEN** the HUD shows a separate countdown for each active effect

#### Scenario: Indicator clears on expiry

- **WHEN** a time-boxed effect expires
- **THEN** the HUD removes that effect's indicator

#### Scenario: Instant effect shows no indicator

- **WHEN** an `extra-life` power-up is collected
- **THEN** the HUD shows no active-effect indicator for it

### Requirement: Power-up state resets on restart

When the game is restarted from an end screen, all in-flight power-up entities, all in-flight laser bolts, and any additional balls SHALL be removed; all active power-up effects SHALL be cancelled (paddle width reset to `PADDLE_WIDTH`, ball speed reset to normal, laser/slow-ball/sticky effects ended, and all related timers cancelled); any sticky-held balls SHALL be released; and play SHALL resume with a single ball, so a fresh game carries no leftover power-up effects, entities, bolts, or timers.

#### Scenario: Restart clears power-up effects, bolts, and entities

- **WHEN** the game is restarted while power-ups are falling, bolts are in flight, the wide-paddle and laser effects are active, and multiple balls are in play
- **THEN** no power-up entities and no bolts remain
- **AND** the paddle is at its normal width and the laser/slow-ball/sticky effects are inactive
- **AND** exactly one ball rests on the paddle ready to launch

#### Scenario: Restart releases sticky-held balls

- **WHEN** the game is restarted while the sticky effect is holding one or more balls
- **THEN** no sticky-held balls remain and the sticky effect is inactive
- **AND** exactly one ball rests on the paddle ready to launch

