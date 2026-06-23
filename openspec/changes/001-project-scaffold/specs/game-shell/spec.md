# Spec: game-shell

## ADDED Requirements

### Requirement: Game boots to a rendered canvas
The application SHALL start a Phaser 3 game with an 800x600 canvas using Scale.FIT and arcade physics with no gravity.

#### Scenario: Dev server boot
- **WHEN** the user runs `npm run dev` and opens the page
- **THEN** a 800x600 canvas renders with a centered "READY" text

### Requirement: Scene skeleton
The game SHALL register `BootScene`, `GameScene` and `UIScene`, with `BootScene` launching the other two.

#### Scenario: Scene transition
- **WHEN** `BootScene` completes
- **THEN** `GameScene` and `UIScene` are both active

### Requirement: Centralized configuration
All canvas dimensions, speeds and colors SHALL live in `src/config.ts` and be imported, never inlined.

#### Scenario: Config is the single source
- **WHEN** any scene needs a dimension or color
- **THEN** it imports it from `src/config.ts`
