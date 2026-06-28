## Why

The game already has a centralized, asset-free presentation layer (the `visual-polish` change: `THEME`, `Background`, `color.ts`, decorative rendering, styled HUD/end-screens, self-cleaning juice), but the look is a generic dark theme with no strong identity. Issue #17 re-aims that in-flight work toward a cohesive **retro arcade** aesthetic — Arkanoid-style bright saturated rows over a deep-blue "vault", unified by a single **horizontal stripe motif** — so the game reads as a polished classic brick-breaker. This is a presentation-only re-skin: no gameplay rule, physics body, speed, scoring, lives, power-up behavior, or event contract changes.

## What Changes

- Re-tune the `THEME` palette in `config.ts` to a bright saturated retro brick set (red `#ff3b54`, orange `#ff8a2b`, yellow `#ffd23b`, green `#3bd96b`, cyan `#3bc4ff`), keeping five visually distinct rows.
- Introduce a **horizontal stripe motif** (lighter top band + darker bottom band + thin dark border) applied across bricks, paddle, and power-up pickups, derived from a new pure helper `src/systems/stripes.ts` (no Phaser import; reuses `lighten`/`darken` from `color.ts`).
- Replace the gradient + faint-grid backdrop with a deep-blue `#0a1556` tiled **"vault"** pattern: 40px embossed bevel tiles (light top/left edge, dark bottom/right edge), drawn once at lowest depth, contrast-preserving.
- Restyle entities decoratively only: **bricks** as striped retro tiles (row color as base), **paddle** with the stripe treatment (the old accent rectangle is removed), **ball** as a clean white sphere with a soft radial highlight (no stripe), **power-up pickups** striped in their accent color with an asset-free per-type icon.
- Represent each power-up type with an asset-free drawn **icon** (wide bar for wide-paddle, dot cluster for multiball) instead of a letter, and move the hidden-power-up indicator on a brick to the brick's **top-left corner**; the falling pickup shows the same icon. Power-up effect, color identity, and drop determinism are unchanged.
- Restyle the HUD as chunky styled monospace (asset-free — bold, letter-spacing, drop-shadow; no bitmap font): top-left `NUP` lives indicator (`3UP`/`2UP`/`1UP`) with the score below it (hearts removed), a center `SCORE` + value, and a bottom-right active power-up indicator (e.g. `WIDE 6s`).
- Restyle the Game Over / Victory screens to match the retro theme; the Space/click restart prompt and flow are unchanged.
- Update `docs/frontend-standards.md` to document the retro theme + stripe motif decisions, and `docs/game-design.md` only to note that the power-up hint/pickup render an icon (no rule, effect, color identity, or determinism change).
- Preserve determinism, 60 fps, asset-freedom, and TypeScript-strict cleanliness throughout.

## Capabilities

### New Capabilities
<!-- None. Per the enriched decision (Open Question 1, locked), this retro/stripe direction folds into the existing visual-presentation capability rather than creating a competing presentation capability. -->

### Modified Capabilities
- `visual-presentation`: Re-skin to a retro arcade theme — retro palette retune, a new horizontal stripe motif across bricks/paddle/power-ups, a deep-blue vault backdrop replacing the gradient/grid, and a chunky retro HUD (`NUP`/`SCORE`, hearts removed) — while keeping physics bodies, scoring, power-up determinism, the event contract, and asset-freedom unchanged.

## Impact

- **Code**: `src/config.ts` (retro `THEME` palette, stripe band/thickness + vault-tile constants replacing the `BACKGROUND_*` gradient/grid constants, retro HUD font config); new `src/systems/stripes.ts` + `tests/systems/stripes.test.ts` (TDD); `src/objects/Background.ts` (vault tiles), `src/objects/{BrickGrid,Paddle,Ball,PowerUp}.ts` (stripe / retro rendering); `src/scenes/{GameScene,UIScene}.ts` (backdrop wiring + retro HUD / end-screen styling, thin).
- **Docs**: `docs/frontend-standards.md` (retro theme + stripe motif decisions); `docs/game-design.md` power-up note updated to icon representation only (no rule/effect/identity/determinism change).
- **Determinism**: gameplay RNG (`Math.random()` in `assignBrickPowerUps`) untouched; any visual randomness uses Phaser's RNG / an isolated source so drop outcomes are identical before/after.
- **Non-functional**: hold 60 fps (vault drawn once, no per-frame allocations in `update`, particles pooled/capped); TypeScript strict (no `any`/non-null); lint + format clean; bright retro colors over the deep-blue vault keep brick rows and HUD text legible (verified in the Playwright browser pass).
- **No change** to physics bodies, speeds affecting collision, scoring, power-up behavior, lives, win/lose flow, or the Scene events table.
- **Out of scope (follow-up)**: the stale `docs/development_guide.md` reference flagged during enrichment (unrelated LTI backend) is not fixed here.
