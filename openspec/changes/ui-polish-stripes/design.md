## Context

The `visual-polish` change (branch `feature/007-visual-polish`, not yet archived) established the presentation layer this change re-skins: the `THEME` palette and all presentation constants in `config.ts`, `src/objects/Background.ts`, the pure `src/systems/color.ts` helpers (`toCssColor`/`lighten`/`darken`), decorative entity rendering, a styled HUD with heart-glyph lives, styled end-screens, and self-cleaning "juice" effects — all under a `visual-presentation` capability. Issue #17 re-aims that look toward a cohesive **retro arcade** aesthetic unified by a **horizontal stripe motif**, with a concrete, maintainer-approved visual target (locked mockup in the issue).

This change is built on `feature/007-visual-polish` (the worktree was cut from it) and is therefore stacked above it, consistent with the project's stacked-branch model. It is a cross-cutting presentation change touching `config.ts`, every visual object, both gameplay-facing scenes, and a new pure system — with a hard constraint that **no gameplay behavior, physics body, event contract, or power-up drop determinism may change**. That combination warrants locking decisions before coding.

## Goals / Non-Goals

**Goals:**
- A single retro arcade theme: bright saturated brick rows over a deep-blue vault backdrop, unified by a horizontal stripe motif.
- A pure, unit-tested `systems/stripes.ts` as the single source of truth for stripe bands.
- Decorative-only re-skin of bricks/paddle/power-ups (striped) and ball (clean white sphere), a vault backdrop drawn once, and a chunky asset-free retro HUD (`NUP`/`SCORE`).
- Preserve physics bodies, scoring, power-up behavior, lives, win/lose flow, the event contract, and drop determinism exactly.
- Hold 60 fps; keep the repo asset-free.

**Non-Goals:**
- No gameplay rule, speed-affecting-collision, scoring, or power-up behavior/effect/determinism change. `docs/game-design.md` is edited only to correct the power-up *visual representation* note (the type is now shown as an icon, not a letter); no rule, effect, color identity, or determinism changes.
- No image/sprite/web-font/bitmap-font assets.
- No refactor of existing logic beyond what the re-skin requires.
- Not fixing the stale `docs/development_guide.md` reference flagged in enrichment (separate follow-up).

## Decisions

### D1: Re-skin folds into the existing `visual-presentation` capability (modify), not a new capability
Per the locked enrichment (Open Question 1), the retro/stripe direction extends the same `visual-presentation` capability rather than introducing a competing presentation capability. The spec delta MODIFIES the theme/backdrop requirements, REMOVES the heart-glyph HUD requirement, and ADDS the stripe-motif and retro-HUD requirements. **Why:** two parallel presentation capabilities governing the same elements would be incoherent; this is a re-theme of existing infrastructure. The base spec lives in the unarchived `visual-polish` change and becomes canonical when that change archives ahead of this one in the stack. Alternative (new `retro-stripe-theme` capability) rejected — it would fragment the visual contract.

### D2: Stripe bands come from a pure `systems/stripes.ts`, TDD-first
A new Phaser-free helper (e.g. `stripeBands(baseColor, count)` → ordered `0xRRGGBB[]` alternating lighter/darker bands) derives the motif by reusing `lighten`/`darken` from `color.ts`. It is unit-tested first (failing test → implementation), satisfying the layering rule (`systems/` is canvas-free and is where the 90% coverage target applies). **Why:** keeps the visual math testable and the objects' rendering trivial. Alternative (compute bands inline in each object) rejected — duplicates logic across four objects and is untestable without a canvas.

### D3: Per-element decorative treatment, decoupled from physics bodies
Bricks, paddle, and power-up pickups render the stripe motif (lighter top band + base + darker bottom band + thin dark border) over their existing footprint; the paddle's old accent rectangle is removed. The ball renders as a clean white sphere with a soft radial highlight (no stripe). All decorative geometry is drawn into separate `Graphics`/child nodes; the Arcade body keeps the exact `config.ts` dimensions (`BRICK_WIDTH×BRICK_HEIGHT`, `PADDLE_WIDTH`/`WIDE_PADDLE_WIDTH×PADDLE_HEIGHT`, `BALL_RADIUS`). **Why:** the AC requires byte-equivalent collision; decoration must never feed `setSize`/body config. The existing `tests/config.test.ts` body-dimension lock continues to guard this.

### D4: Vault backdrop replaces the gradient+grid, drawn once at lowest depth
`Background.ts` is rewritten to tile a deep-blue (`#0a1556`) embossed-bevel pattern (light top/left edge, dark bottom/right edge) at a fixed tile size, into a single low-depth `Graphics`, never redrawn per frame. The old `BACKGROUND_TOP/BOTTOM/GRID_*` constants are replaced by vault-tile constants. **Why:** static backdrop + 60 fps budget → zero per-frame cost; the embossed tiling reads as an arcade "vault" while preserving contrast for bright bricks/HUD. Alternative (keep gradient, add tiles on top) rejected — muddies contrast and adds draw cost for no benefit.

### D5: Retro HUD — `NUP`/`SCORE`, hearts removed, in `UIScene`
`UIScene` renders a top-left `NUP` lives indicator (`3UP`/`2UP`/`1UP`) with the score below it, a center `SCORE` + value, and a bottom-right power-up indicator (e.g. `WIDE 6s`). The heart-glyph lives path (and the `formatLives`/`LIFE_GLYPH` usage) is replaced by a pure `NUP` formatter; all updates stay driven by the existing `score-changed`/`lives-changed`/`powerup-*` events, with the restart flow untouched. **Why:** matches the locked mockup and keeps the event-driven update path intact. The lives→`NUP` string formatting is a candidate pure helper (testable) following the same pattern as the existing `formatLives`.

### D6: HUD stays asset-free (styled monospace, no bitmap font)
Per the locked enrichment (Open Question 2), the "chunky pixel arcade" look is achieved with a bold, letter-spaced, drop-shadowed monospace style — not a bitmap-font asset. **Why:** honors the asset-free constraint; `BootScene` loads nothing new. Alternative (one documented bitmap-font exception) rejected by the maintainer.

### D8: Power-up shown as an asset-free icon, brick hint in the top-left corner
Each power-up type renders as a `Graphics`-drawn icon (wide-paddle = a short wide horizontal bar; multiball = a small cluster of dots) instead of a text letter, via a shared `objects/powerUpIcon.ts` helper. The hidden-power-up indicator on a brick moves from centered to the brick's **top-left corner** (with a small dark backing chip for contrast on any row color); the falling pickup shows the same icon centered. **Why:** an icon reads faster than a letter and fits the retro arcade look; the corner placement keeps the brick face clean. The per-type `glyph` stays in `POWERUP_TYPES` as the canonical internal id (the icon is derived from the `type`), so power-up effects, color identity, and the drop sequence are untouched. `docs/game-design.md` is updated only to reflect that the hint/pickup render an icon. Alternative (keep the letter) rejected per the maintainer's request.
Power-up drops are decided once at grid construction via `Math.random()` (`assignBrickPowerUps`). The re-skin adds no `Math.random()` calls; any visual randomness (e.g. particle spread already present) uses Phaser's RNG, and the vault tiling and stripe bands are fully deterministic (pure functions of position/color). **Why:** the spec requires identical drop outcomes before/after; the existing `tests/systems/dropDeterminism.test.ts` continues to assert this.

## Risks / Trade-offs

- **Stripe/vault decoration accidentally alters a physics body** → Keep decoration in separate `Graphics`/child nodes; never feed decorative size into `setSize`/body config; the `tests/config.test.ts` body-dimension lock and a browser collision check (wide paddle + multiball) guard it.
- **Bright retro palette over deep-blue vault hurts legibility** → Vault is low-contrast/embossed only; verify brick rows and HUD text remain legible in the required Playwright browser pass.
- **Vault tiling or stripe rendering drops frame rate** → Vault is drawn once into a single `Graphics`; stripe bands are computed at construction, not per frame; no per-frame allocations in `update`.
- **Removing the heart-glyph HUD breaks the lives display contract** → `NUP` indicator is wired to the same `lives-changed` event; smoke + browser pass confirm lives render and decrement correctly.
- **Base spec for the MODIFIED/REMOVED delta isn't canonical yet** → `visual-polish` archives ahead of this change in the stack, making `visual-presentation` canonical before this delta is applied/synced.

## Migration Plan

Not applicable as a runtime migration — additive, presentation-only change behind centralized constants. No data, persistence, or external dependency. Rollback is reverting the branch. Validation is the required Playwright MCP browser pass (vault backdrop, striped bricks/paddle/power-ups, clean ball, retro `NUP`/`SCORE` HUD, end screens + restart, preserved contrast, no console errors) plus green `systems/` tests including the new `stripes.ts` tests and the drop-determinism test.

## Open Questions

- The HUD currently shows two numbers (`NUP`-area score top-left + center `SCORE`). The maintainer chose to keep both for now (could collapse to a single score with `NUP` as lives-only later). Treated as locked for this change.
