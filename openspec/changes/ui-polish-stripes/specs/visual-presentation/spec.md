## ADDED Requirements

### Requirement: Horizontal stripe motif

The system SHALL apply a single, consistent **horizontal stripe motif** across the decorative rendering of the bricks, paddle, and power-up pickups: each striped element renders a base band with a lighter band above and a darker band below, plus a thin dark border. The stripe bands SHALL be derived from a pure, Phaser-free helper in `src/systems/stripes.ts` (for example `stripeBands(baseColor, count)` returning ordered `0xRRGGBB` bands), which reuses `lighten`/`darken` from `src/systems/color.ts` and is unit-tested. Stripe rendering is decorative geometry only and MUST NOT alter any Arcade physics body. The ball is intentionally exempt from the stripe motif: it SHALL render as a clean white sphere with a soft radial highlight (no stripe, no two-tone).

#### Scenario: Striped elements share the motif

- **WHEN** the bricks, paddle, and power-up pickups are rendered
- **THEN** each shows the horizontal stripe motif (lighter top band, base band, darker bottom band, thin dark border) with colors derived from `systems/stripes.ts`

#### Scenario: Stripe bands come from a pure helper

- **WHEN** an element needs its stripe bands
- **THEN** the bands are produced by the pure `systems/stripes.ts` helper (no Phaser import), which is covered by Vitest unit tests

#### Scenario: Ball is exempt from the stripe motif

- **WHEN** the ball is rendered
- **THEN** it appears as a clean white sphere with a soft radial highlight, with no stripe or two-tone treatment

#### Scenario: Stripe rendering preserves physics bodies

- **WHEN** the striped bricks, paddle, and power-up pickups are constructed
- **THEN** each Arcade physics body retains the exact dimensions defined by the existing `config.ts` constants, independent of the stripe geometry

#### Scenario: Stripe motif is asset-free

- **WHEN** the stripe motif is rendered
- **THEN** it uses only `Graphics`, tints, and runtime-derived band colors — no image, sprite, or web-font assets are added

### Requirement: Styled retro HUD

The system SHALL render the HUD as chunky styled monospace text (asset-free — bold weight, letter-spacing, and/or a drop-shadow to evoke an arcade look; no bitmap-font asset), driven entirely by the existing game-state events. The HUD SHALL show: a top-left `NUP` lives indicator (`3UP`, `2UP`, `1UP` as lives drop) with the current score displayed below it; a center `SCORE` label with its value; and a bottom-right active power-up indicator (for example `WIDE 6s`). Heart glyphs are no longer used — lives are carried by the `NUP` indicator. All HUD font configuration SHALL live in `config.ts`, and the HUD MUST continue to update on the existing events exactly as before.

#### Scenario: Lives rendered as NUP indicator

- **WHEN** the lives count is displayed or changes
- **THEN** the HUD shows a `NUP`-style indicator reflecting the current lives (e.g. `3UP` → `2UP` → `1UP`), styled with the shared retro HUD configuration, and no heart glyphs are shown

#### Scenario: Score and power-up indicators styled

- **WHEN** the score changes or a power-up is active
- **THEN** the center `SCORE` value updates and the bottom-right power-up indicator reflects the active effect (e.g. `WIDE 6s`), both in the chunky retro monospace style

#### Scenario: HUD updates on existing events

- **WHEN** a `score-changed`, `lives-changed`, `powerup-collected`, or `powerup-expired` event fires
- **THEN** the HUD updates exactly as it did before this change, with the retro styling applied

#### Scenario: HUD is asset-free

- **WHEN** the retro HUD is rendered
- **THEN** it uses only styled text (font family, weight, letter-spacing, shadow) with no bitmap-font or image asset added, and `BootScene` loads no new assets

### Requirement: Power-up indicator iconography and placement

The system SHALL represent each power-up type with an asset-free icon drawn with `Graphics` (not a text letter): a short wide horizontal bar for `wide-paddle` and a small cluster of dots for `multiball`. The hidden-power-up indicator on a brick SHALL be placed in the brick's top-left corner (not centered). The falling power-up pickup SHALL display the same per-type icon, centered on the capsule. Icons MUST stay legible against the striped brick and pickup, and MUST NOT change power-up behavior, effects, the per-type color identity, or the drop determinism.

#### Scenario: Brick hint shows a corner icon

- **WHEN** a brick that hides a power-up is rendered
- **THEN** its indicator is a drawn icon for the power-up type, positioned in the brick's top-left corner, not a text letter

#### Scenario: Falling pickup shows the matching icon

- **WHEN** a power-up pickup is dropped and falls
- **THEN** the pickup shows the same drawn icon for its type (centered), consistent with the brick hint, not a text letter

#### Scenario: Icon is asset-free and behavior-preserving

- **WHEN** the power-up icons are rendered
- **THEN** they are drawn with `Graphics` (no image/sprite/font asset), and the power-up effect, color identity, and drop determinism are unchanged

## MODIFIED Requirements

### Requirement: Centralized visual theme

The system SHALL define all visual values — colors, typography, stripe parameters, backdrop parameters, and effect tunables — as named constants in `src/config.ts`. Scenes and objects MUST NOT inline magic numbers or color literals for presentation. A single `THEME` palette SHALL cover background, surface, accent, text, the five per-row brick colors, and the per-type power-up colors; the brick rows SHALL use a bright saturated retro set (top→bottom: red `#ff3b54`, orange `#ff8a2b`, yellow `#ffd23b`, green `#3bd96b`, cyan `#3bc4ff`), kept as five visually distinct rows. The stripe-motif parameters (band count/thickness) and the vault-backdrop parameters (deep-blue base, tile size, bevel) SHALL also be centralized constants, and `BACKGROUND_COLOR` and `BRICK_ROW_COLORS` SHALL continue to derive from `THEME`.

#### Scenario: Visual values sourced from config

- **WHEN** a scene or object renders any themed element (background, entity, stripe, HUD text, effect)
- **THEN** every color, font, size, duration, magnitude, stripe band, and vault-tile dimension it uses for presentation is read from a `config.ts` constant, not a literal inlined at the call site

#### Scenario: Brick rows remain distinct

- **WHEN** the brick grid is rendered with the retro `THEME` palette
- **THEN** the five rows are rendered in five visually distinct retro colors, each mapped from `THEME`

### Requirement: Themed background backdrop

The system SHALL render a static, non-distracting deep-blue **"vault"** backdrop: a tiled pattern of embossed bevel tiles (a light top/left edge and a dark bottom/right edge over a deep-blue base, for example `#0a1556`) drawn once and sent behind all gameplay and HUD elements. The backdrop MUST be drawn a single time (not redrawn per frame) and MUST preserve readable contrast for the bright retro brick rows and the HUD text.

#### Scenario: Vault backdrop drawn behind gameplay

- **WHEN** `GameScene` starts
- **THEN** the deep-blue vault tile pattern is rendered once at the lowest depth, behind the paddle, ball, bricks, power-ups, and HUD, and is not redrawn every frame

#### Scenario: Contrast preserved

- **WHEN** bricks and HUD text are displayed over the vault backdrop
- **THEN** the bright retro brick rows and the HUD text remain legible against the deep-blue background (verified in the browser pass)

## REMOVED Requirements

### Requirement: Styled HUD with glyph lives

**Reason**: The retro re-skin replaces heart-glyph lives with a `NUP` arcade-style lives indicator (`3UP`/`2UP`/`1UP`) and a renamed `SCORE` readout. Lives are no longer rendered as repeated heart glyphs.

**Migration**: Superseded by the new **Styled retro HUD** requirement, which preserves the same event-driven update behavior while changing only the presentation.
