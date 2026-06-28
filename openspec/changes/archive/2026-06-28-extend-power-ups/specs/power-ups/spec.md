## ADDED Requirements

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

## MODIFIED Requirements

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
