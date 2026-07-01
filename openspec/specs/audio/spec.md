# audio Specification

## Purpose

Give the game retro / 8-bit arcade audio — sound effects on the key gameplay
moments plus optional background music — synthesized at runtime via the Web
Audio API so the repository stays asset-free, with a persisted mute toggle and
autoplay-policy-safe context handling.

## Requirements

### Requirement: Gameplay sound effects

The system SHALL play a distinct, synthesized sound effect on each key gameplay moment so that play feels responsive and arcade-like. Each moment SHALL be audibly distinguishable from the others.

#### Scenario: Ball bounces off the paddle

- **WHEN** the ball collides with the paddle
- **THEN** the system plays the paddle-bounce sound effect

#### Scenario: Ball bounces off a wall

- **WHEN** the ball rebounds off a top or side boundary
- **THEN** the system plays the wall-bounce sound effect

#### Scenario: A brick is destroyed

- **WHEN** a brick is destroyed by the ball
- **THEN** the system plays the brick-break sound effect

#### Scenario: A power-up is collected

- **WHEN** the paddle catches a falling power-up
- **THEN** the system plays the power-up sound effect

#### Scenario: A ball is lost

- **WHEN** the last active ball exits the bottom of the play field
- **THEN** the system plays the ball-lost sound effect

#### Scenario: A level is cleared

- **WHEN** the final brick of a level is destroyed and the level is cleared
- **THEN** the system plays the level-cleared sound effect

#### Scenario: The game is over

- **WHEN** the player loses the last life and the game ends
- **THEN** the system plays the game-over sound effect

#### Scenario: The game is won

- **WHEN** the player clears the final level and wins
- **THEN** the system plays the game-won sound effect

### Requirement: Asset-free retro synthesis

The system SHALL synthesize all audio at runtime using the Web Audio API and SHALL NOT add any bundled audio asset files to the repository. The sounds SHALL have a retro / 8-bit arcade character (simple synthesized waveforms), consistent with the project's generated-texture approach.

#### Scenario: No audio files ship with the build

- **WHEN** the project is built
- **THEN** no audio asset files (e.g. `.mp3`, `.wav`, `.ogg`) are included, and every sound is generated at runtime via the Web Audio API

#### Scenario: Retro waveform character

- **WHEN** any gameplay sound effect plays
- **THEN** it is produced from simple synthesized oscillator tones characteristic of 8-bit arcade audio

### Requirement: Mute toggle with persistence

The system SHALL let the player mute and unmute all audio via a keyboard shortcut and SHALL display an on-screen indicator of the current audio state. The mute preference SHALL persist across sessions and SHALL default to unmuted on first run.

#### Scenario: Muting silences all audio

- **WHEN** the player activates the mute toggle while audio is on
- **THEN** all sound effects (and any background music) are silenced and the on-screen indicator shows the muted state

#### Scenario: Unmuting restores audio

- **WHEN** the player activates the toggle again while muted
- **THEN** audio resumes and the on-screen indicator shows the unmuted state

#### Scenario: Preference persists across sessions

- **WHEN** the player mutes audio and later reloads the game
- **THEN** the game starts muted, reflecting the saved preference

#### Scenario: Default state on first run

- **WHEN** the game runs for the first time with no saved preference
- **THEN** audio is unmuted by default

### Requirement: Autoplay-policy-safe audio

The system SHALL initialize or resume the audio context on the first user interaction so that audio playback is not blocked by the browser's autoplay policy.

#### Scenario: Audio unlocks on first interaction

- **WHEN** the player makes the first interaction that starts play (the welcome-screen key press or click)
- **THEN** the audio context is created or resumed, and subsequent gameplay sounds play

#### Scenario: No audio expected before the first interaction

- **WHEN** the game has loaded but the player has not yet interacted
- **THEN** the game does not rely on sound playing, and no autoplay error blocks later audio

### Requirement: Audio respects pause

The system SHALL suspend ongoing audio while the game is paused and SHALL resume it when play resumes. No sound effect SHALL play while the game is paused.

#### Scenario: Pausing suspends audio

- **WHEN** the player pauses the game
- **THEN** any ongoing audio (including background music) is suspended and no new sound effects play

#### Scenario: Resuming restores audio

- **WHEN** the player resumes the game from pause
- **THEN** audio resumes, subject to the current mute state

### Requirement: Optional retro background music

The system SHALL be able to play asset-free, runtime-synthesized retro background music that loops during play. When present, the music SHALL be governed by the same mute toggle and pause behavior as the sound effects.

#### Scenario: Music loops during play

- **WHEN** background music is enabled and the game is in active play
- **THEN** a runtime-synthesized retro music loop plays continuously

#### Scenario: Mute and pause govern music

- **WHEN** the player mutes the game or pauses it while music is playing
- **THEN** the music is silenced (mute) or suspended (pause) accordingly, and resumes when unmuted/unpaused

#### Scenario: Music is asset-free

- **WHEN** background music plays
- **THEN** it is synthesized at runtime via the Web Audio API with no bundled audio files
