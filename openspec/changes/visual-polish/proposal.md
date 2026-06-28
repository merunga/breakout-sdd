## Why

Core gameplay (paddle/ball, bricks, score & lives, power-ups) is complete, but the visuals are functional placeholders. A cohesive visual theme, readable HUD, styled end screens, and tactile feedback make the game feel polished and finished — without changing any gameplay rule, physics body, or scoring.

## What Changes

- Centralize a cohesive `THEME` palette (background, surface, accent, text, per-row brick colors, power-up colors) in `config.ts`; fold existing `BACKGROUND_COLOR` and `BRICK_ROW_COLORS` into it.
- Replace the flat background with a subtle, static backdrop (gradient and/or faint grid), drawn once behind everything.
- Refine entity rendering (brick bevel/border, paddle rounded look/highlight, optional ball glow/trail) as **decorative geometry only** — Arcade physics bodies stay byte-for-byte equivalent.
- Restyle the HUD: consistent type scale/spacing, lives rendered as glyph icons (e.g. ♥), power-up countdown styled consistently; HUD font config extracted to `config.ts`.
- Style the Game Over / Victory screens: panel/card behind text, per-state accent, gentle fade-in tween; restart flow unchanged.
- Add presentation-only "juice" hooked off **existing** events/collisions: brick-destroy particle burst + scale/fade, paddle-bounce squash/flash, power-up-collected cue, ball-lost screen flash/shake. All effects are time-boxed and self-cleaning.
- Document the visual theme decisions (and any new presentation-only event) in `docs/frontend-standards.md`. `docs/game-design.md` stays unchanged (visuals are not rules).
- Stay asset-free: visuals achieved with `Graphics`, tweens, particle emitters, and tints — no image/sprite/web-font assets.

## Capabilities

### New Capabilities
- `visual-presentation`: Cohesive visual theme (palette, typography, backdrop), decorative entity rendering, styled HUD and end-state screens, and presentation-only feedback effects — all centralized in `config.ts`, with gameplay behavior, physics bodies, scoring, and power-up drop determinism preserved unchanged.

### Modified Capabilities
<!-- None. Existing behavioral specs (paddle-and-ball, bricks, score-and-lives, power-ups) keep their requirements unchanged; this change is presentation-only and is captured as a new capability so no behavioral requirement is altered. -->

## Impact

- **Code**: `src/config.ts` (THEME palette, HUD font/type config, effect tunables); `src/objects/{Paddle,Ball,BrickGrid,PowerUp}.ts` (decorative rendering only); new optional `src/objects/Background.ts`; `src/scenes/GameScene.ts` (backdrop + effects wired to existing handlers); `src/scenes/UIScene.ts` (HUD + end-screen styling/tweens); new `src/systems/*` only if a pure helper (e.g. lives→glyph formatter, derived-color util) is extracted, with mirrored Vitest.
- **Docs**: `docs/frontend-standards.md` (theme + any new presentation event in the Scene events table).
- **Determinism**: gameplay RNG (`Math.random()` in `decidePowerUpDrop`) must be untouched; visual randomness must use Phaser's RNG or otherwise be isolated so drop outcomes are identical before/after.
- **Non-functional**: hold 60 fps (pooled/capped particles, no per-frame allocations in `update`); TypeScript strict (no `any`/non-null); lint + format clean; readable contrast and bounded screen shake.
- **No change** to physics bodies, speeds affecting collision, scoring, power-up behavior, lives, or win/lose flow.
