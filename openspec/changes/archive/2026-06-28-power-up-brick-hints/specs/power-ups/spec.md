## MODIFIED Requirements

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

## ADDED Requirements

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
