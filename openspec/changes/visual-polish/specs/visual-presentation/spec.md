## ADDED Requirements

### Requirement: Centralized visual theme

The system SHALL define all visual values — colors, typography, and effect tunables — as named constants in `src/config.ts`. Scenes and objects MUST NOT inline magic numbers or color literals for presentation. A single `THEME` palette SHALL cover background, surface, accent, text, the five per-row brick colors, and the per-type power-up colors, and the existing `BACKGROUND_COLOR` and `BRICK_ROW_COLORS` SHALL fold into it without changing the rendered per-row colors' role (5 visually distinct rows preserved).

#### Scenario: Visual values sourced from config

- **WHEN** a scene or object renders any themed element (background, entity, HUD text, effect)
- **THEN** every color, font, size, duration, and magnitude it uses for presentation is read from a `config.ts` constant, not a literal inlined at the call site

#### Scenario: Brick rows remain distinct

- **WHEN** the brick grid is rendered with the new `THEME` palette
- **THEN** the five rows are rendered in five visually distinct colors, each mapped from `THEME`

### Requirement: Themed background backdrop

The system SHALL render a subtle, static, non-distracting backdrop (for example a vertical gradient and/or a faint grid) drawn once and sent behind all gameplay and HUD elements. The backdrop MUST preserve readable contrast for brick rows and HUD text.

#### Scenario: Backdrop drawn behind gameplay

- **WHEN** `GameScene` starts
- **THEN** the themed backdrop is rendered once at the lowest depth, behind the paddle, ball, bricks, power-ups, and HUD, and is not redrawn every frame

#### Scenario: Contrast preserved

- **WHEN** bricks and HUD text are displayed over the new backdrop
- **THEN** brick rows and HUD text remain legible against the background (verified in the browser pass)

### Requirement: Decorative entity rendering preserves physics bodies

The system SHALL refine the appearance of the paddle, ball, bricks, and power-ups using decorative geometry only. Any visual change MUST NOT alter the Arcade physics body dimensions used for collision: bricks keep `BRICK_WIDTH × BRICK_HEIGHT`, the paddle keeps `PADDLE_WIDTH`/`WIDE_PADDLE_WIDTH × PADDLE_HEIGHT`, and the ball keeps `BALL_RADIUS`.

#### Scenario: Physics bodies unchanged

- **WHEN** the refined paddle, ball, brick, and power-up are constructed
- **THEN** each Arcade physics body retains the exact dimensions defined by the existing `config.ts` constants, independent of any decorative geometry

#### Scenario: Wide paddle and multiball still collide

- **WHEN** the wide-paddle effect resizes the paddle and a multiball spawns extra balls
- **THEN** the resized paddle and every ball render with the refined appearance and continue to collide correctly with bricks, walls, and the paddle

### Requirement: Styled HUD with glyph lives

The system SHALL render the HUD (score, lives, active power-up indicator) with a consistent type scale and spacing, using HUD font configuration extracted into `config.ts`. Lives SHALL be rendered as text glyph icons (for example ♥) rather than a bare number, and the power-up countdown SHALL be styled consistently with the rest of the HUD. The HUD MUST continue to update on the existing events exactly as before.

#### Scenario: Lives rendered as glyphs

- **WHEN** the lives count is displayed or changes
- **THEN** the HUD shows that many life glyphs (asset-free text glyphs), styled with the shared HUD type configuration

#### Scenario: HUD updates on existing events

- **WHEN** a `score-changed`, `lives-changed`, `powerup-collected`, or `powerup-expired` event fires
- **THEN** the HUD updates exactly as it did before this change, with the new styling applied

### Requirement: Styled game-state screens

The system SHALL render the Game Over and Victory screens as styled overlays — a panel/card behind the text, a distinct accent per state, consistent typography, and a gentle fade-in tween. The Space/click restart prompt and flow MUST remain unchanged, and restarting MUST cleanly reset the HUD and gameplay.

#### Scenario: End screens appear styled at the correct moment

- **WHEN** the game reaches 0 lives (Game Over) or clears the last brick (Victory)
- **THEN** the corresponding styled overlay fades in with its panel, state accent, and restart prompt

#### Scenario: Restart resets cleanly

- **WHEN** the player presses Space or clicks on a Game Over or Victory screen
- **THEN** the overlay is dismissed and the HUD and gameplay reset exactly as before this change

### Requirement: Presentation-only feedback effects

The system SHALL add tactile feedback effects hooked off the existing collision handlers and events: a brick-color particle burst plus scale/fade on brick destroy (`onBrickHit` / `brick-destroyed`), a squash/flash on the paddle on bounce (`onBallPaddle`), a cue on power-up collect (`powerup-collected`), and a brief screen flash and/or bounded shake on ball lost (`ball-lost`). Every effect MUST be time-boxed and self-cleaning (auto-destroy emitters/tweens), MUST NOT gate or delay gameplay, and MUST NOT introduce new gameplay branches. Any new event introduced for presentation MUST be presentation-only and documented in the Scene events table; existing event names and payloads MUST NOT change.

#### Scenario: Effects fire on existing hooks

- **WHEN** a brick is destroyed, the ball bounces off the paddle, a power-up is collected, or the ball is lost
- **THEN** the corresponding effect plays, attached to the existing handler/event, and removes itself after its bounded duration without blocking or delaying gameplay

#### Scenario: Event contract preserved

- **WHEN** the change is complete
- **THEN** all existing event names and payloads are unchanged, and any newly added event is presentation-only and listed in the `docs/frontend-standards.md` Scene events table

### Requirement: Gameplay behavior and determinism preserved

The change SHALL be presentation-only: physics, speeds affecting collision, scoring, power-up behavior, lives, and win/lose flow remain byte-for-byte equivalent. Gameplay RNG MUST be untouched — the power-up drop sequence (`Math.random()` in `decidePowerUpDrop`) for a given input MUST be identical before and after this change. Visual randomness MUST use Phaser's own RNG or otherwise be isolated so it cannot shift drop outcomes.

#### Scenario: Drop determinism unchanged

- **WHEN** the same gameplay RNG sequence is replayed before and after this change
- **THEN** the set of bricks that drop power-ups, and which power-up each drops, is identical

#### Scenario: Visual randomness isolated

- **WHEN** a feedback effect uses randomness (for example particle spread)
- **THEN** it draws from Phaser's RNG or an isolated source and does not consume from the gameplay `Math.random()` sequence

### Requirement: Asset-free implementation

The system SHALL achieve all visuals without adding image, sprite, or web-font asset files. Visuals MUST be produced with `Graphics`, tweens, particle emitters, tints, and text glyphs only.

#### Scenario: No new asset files

- **WHEN** the change is implemented
- **THEN** no image/sprite/web-font assets are added, `BootScene` loads no new assets, and all visuals are generated at runtime
