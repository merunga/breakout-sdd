# welcome-screen Specification

## Purpose

Show a welcome/controls screen at initial game start, listing the controls and the clear-all-levels objective, and begin play when the player dismisses it.

## Requirements

### Requirement: Welcome screen with controls and instructions

When the game first starts, a welcome screen SHALL be shown before play begins,
listing the controls and the objective: move the paddle (left/right arrows or
mouse), launch/fire (Space), pause (`P` or `Esc`), and the goal of clearing all
`TOTAL_LEVELS` levels. While the welcome screen is shown, gameplay SHALL be held
(no ball moves) and the pause toggle SHALL be inactive. The screen MUST reuse the
existing end-screen panel styling.

#### Scenario: Welcome screen shown on game start

- **WHEN** the game first loads
- **THEN** a welcome screen is displayed listing the move, launch/fire, and pause controls and the clear-all-levels objective
- **AND** no ball is moving while it is shown

#### Scenario: Pause key inactive on the welcome screen

- **WHEN** the welcome screen is shown and the player presses `P` or `Esc`
- **THEN** nothing happens

### Requirement: Dismiss the welcome screen to start

Pressing Space or activating the pointer while the welcome screen is shown SHALL
dismiss it and begin play, with the ball resting on the paddle ready to launch.
The welcome screen SHALL appear only at the initial game start, not on level
transitions.

#### Scenario: Starting from the welcome screen

- **WHEN** the player presses Space (or clicks) on the welcome screen
- **THEN** the welcome screen is dismissed and play begins
- **AND** the ball rests on the paddle ready to launch

#### Scenario: No welcome screen between levels

- **WHEN** the player clears a level and advances to the next
- **THEN** no welcome screen is shown for the new level
