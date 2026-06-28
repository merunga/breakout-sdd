# pause Specification

## Purpose

Let the player pause and resume gameplay with `P`/`Esc`, show a "PAUSED" overlay, and offer a confirmation-gated restart from that overlay.

## Requirements

### Requirement: Pause and resume on P or Esc

The game SHALL toggle a pause state when the player presses `P` or `Esc` while
playing. Pausing MUST freeze all gameplay — ball and paddle motion, physics,
falling power-ups and bolts, and the countdowns of active time-boxed power-up
effects — so that no game time elapses while paused. Pressing `P` or `Esc` again
SHALL resume play exactly where it left off, with power-up effects retaining
their remaining time. The spacebar SHALL NOT pause the game; it keeps its
launch/fire role.

#### Scenario: Pressing P pauses the game

- **WHEN** the player presses `P` (or `Esc`) while the game is playing
- **THEN** the game pauses and all ball/paddle motion, physics, and power-up timers freeze

#### Scenario: Pressing P again resumes

- **WHEN** the player presses `P` (or `Esc`) while the game is paused
- **THEN** play resumes from the frozen state
- **AND** any active time-boxed power-up effects continue with their remaining time

#### Scenario: Spacebar does not pause

- **WHEN** the player presses the spacebar during play
- **THEN** the game is not paused and the launch/fire behavior applies as before

### Requirement: Paused overlay

While the game is paused, a "PAUSED" overlay SHALL be shown over the play field,
and it SHALL be removed when the game resumes. The overlay is presentation-only
and MUST reuse the existing end-screen / overlay styling.

#### Scenario: Overlay shown while paused

- **WHEN** the game is paused
- **THEN** a "PAUSED" overlay is displayed over the play field

#### Scenario: Overlay cleared on resume

- **WHEN** the game resumes from pause
- **THEN** the "PAUSED" overlay is removed

### Requirement: Pause ignored on end screens

The pause toggle SHALL have no effect while the game is not in the `playing`
state — that is, while a Game Over or Victory end screen is shown — so `P`/`Esc`
cannot strand the game in a paused terminal state.

#### Scenario: Pause does nothing on an end screen

- **WHEN** a Game Over or Victory screen is shown and the player presses `P` or `Esc`
- **THEN** nothing happens and no paused overlay appears

### Requirement: Restart from the paused overlay requires confirmation

The paused overlay SHALL include a RESTART control. Activating it SHALL NOT
restart immediately; instead it SHALL show a confirmation dialog warning that
the current run will be lost, offering a confirm action and a cancel action. The
game SHALL remain paused while the confirmation is shown. Only on confirm SHALL
the game restart from level 1 — resetting score to 0, lives to `STARTING_LIVES`,
and the level to 1, rebuilding level 1's grid — and resume gameplay (overlays
dismissed, no longer paused). On cancel, the confirmation SHALL be dismissed and
the paused overlay restored, with the game still paused and the run intact.

#### Scenario: RESTART asks for confirmation first

- **WHEN** the game is paused and the player activates the RESTART control
- **THEN** a confirmation dialog is shown warning the current run will be lost
- **AND** the game stays paused and is not yet restarted

#### Scenario: Confirming the restart

- **WHEN** the confirmation dialog is shown and the player confirms
- **THEN** the game restarts at level 1 with score 0 and full lives
- **AND** the confirmation and paused overlay are dismissed and gameplay is no longer paused

#### Scenario: Cancelling the restart

- **WHEN** the confirmation dialog is shown and the player cancels
- **THEN** no restart happens and the run is unchanged
- **AND** the confirmation is dismissed and the game is still paused with the paused overlay shown
