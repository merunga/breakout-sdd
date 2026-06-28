## Context

The game is feature-complete (paddle/ball, bricks, score & lives, power-ups) but visually placeholder: a flat background, flat-filled rectangles/circles, a bare-number HUD, and unstyled end screens. The codebase follows a strict layering (`config.ts` constants → pure `systems/` → thin scenes → objects own rendering → events over coupling) and is asset-free (`Graphics`-generated visuals per `docs/frontend-standards.md`).

This is a cross-cutting presentation change touching every object, both gameplay-facing scenes, and `config.ts`, with a hard constraint that **no gameplay behavior, physics body, or drop determinism may change**. That combination (broad surface + strict no-behavior-change + determinism risk from RNG) warrants a design doc to lock decisions before coding.

## Goals / Non-Goals

**Goals:**
- A single cohesive theme (`THEME` palette + HUD type config + effect tunables) centralized in `config.ts`.
- Decorative-only entity rendering, styled HUD with glyph lives, styled end screens, and presentation-only juice — all hooked off existing events/colliders.
- Preserve physics bodies, scoring, power-up behavior, lives, win/lose flow, and power-up drop determinism exactly.
- Hold 60 fps; keep the repo asset-free.

**Non-Goals:**
- No gameplay rule, speed-affecting-collision, scoring, or power-up behavior change.
- No image/sprite/web-font assets (possible follow-up).
- No refactor of existing logic beyond what the visual work requires.
- No change to `docs/game-design.md` (visuals are not rules).

## Decisions

### D1: Capability modeled as a new `visual-presentation` spec, not edits to behavioral specs
Presentation requirements live in a new capability rather than as MODIFIED requirements on `paddle-and-ball`, `bricks`, `score-and-lives`, or `power-ups`. **Why:** those specs describe behavior that must stay unchanged; folding presentation into them would blur the no-behavior-change guarantee. Alternative (modify each behavioral spec) rejected — it risks implying behavioral deltas and scatters the visual contract.

### D2: All visual values centralized in `config.ts` (`THEME`, HUD type config, effect tunables)
A `THEME` object groups background/surface/accent/text/brick-row/power-up colors; existing `BACKGROUND_COLOR` and `BRICK_ROW_COLORS` fold into it (keeping 5 distinct rows). HUD font/size/spacing and effect tunables (particle counts, durations, shake magnitude, corner radius, glow) are named constants. **Why:** enforces the "no magic numbers in scenes" rule and makes the whole look tunable in one place. Alternative (per-object constants) rejected — fragments the palette and invites drift.

### D3: Decorative geometry is separate from physics bodies
Objects gain decorative rendering (brick bevel/border, paddle rounded look/highlight, optional ball glow/trail, backdrop) while the Arcade body keeps the exact existing dimensions (`BRICK_WIDTH×BRICK_HEIGHT`, `PADDLE_WIDTH`/`WIDE_PADDLE_WIDTH×PADDLE_HEIGHT`, `BALL_RADIUS`). **Why:** the AC requires byte-equivalent collision; decoupling decoration from the body is the only safe way. Decorative `Graphics`/containers must not be passed to physics body sizing.

### D4: Backdrop drawn once at lowest depth, optionally as a new `src/objects/Background.ts`
The backdrop (gradient and/or faint grid) is rendered once into a low-depth `Graphics`/texture and never redrawn per frame. **Why:** static backdrop + 60 fps budget → no per-frame cost. A dedicated `Background` object keeps `GameScene` thin (objects own rendering). Alternative (draw in `GameScene.create` inline) acceptable but less aligned with the object-owns-rendering rule.

### D5: Juice lives in scenes/objects, hooked to existing handlers; pure helpers go to `systems/`
Phaser-coupled effects (particle emitters, tweens, screen shake) attach to the **existing** `onBrickHit` / `onBallPaddle` / `ball-lost` handlers and `powerup-collected` event in `GameScene`/`UIScene` — no new gameplay branches. Only genuinely pure, Phaser-free helpers (e.g. a lives→glyph-string formatter, or a derived-color util) go to `systems/` with mirrored Vitest (TDD). **Why:** preserves the layering rule; `systems/` stays canvas-free and unit-tested, effects stay where Phaser lives.

### D6: Visual randomness isolated from gameplay RNG (determinism guard)
Gameplay drop decisions use `Math.random()` via `decidePowerUpDrop`. Any visual randomness (particle spread, etc.) MUST use Phaser's RNG (`this.scene.rnd` / a dedicated `Phaser.Math.RandomDataGenerator`) or a separate source, never `Math.random()` in a way that shifts the drop sequence. **Why:** the spec requires identical drop outcomes before/after; sharing the global sequence would reorder draws and change which bricks drop.

### D7: Effects are time-boxed, self-cleaning, pooled/capped
Every emitter/tween auto-destroys on completion; particle counts are capped and pooled; no per-frame allocations in `update`. Screen shake is bounded and subtle (consider honoring reduced-motion if cheap). **Why:** 60 fps budget and no leaks across restarts (restart must clear all effects).

### D8: HUD lives as text glyphs; end screens as styled overlays with fade-in tween
Lives render as repeated glyphs (e.g. ♥) via a pure formatter; Game Over/Victory get a panel/card, per-state accent, and a gentle fade-in tween, with the Space/click restart flow untouched. **Why:** asset-free polish that doesn't alter the event-driven update path.

## Risks / Trade-offs

- **Decorative change accidentally alters a physics body** → Keep decoration in separate `Graphics`/container nodes; never feed decorative size into `setSize`/body config; smoke-test asserts body dimensions equal the config constants.
- **Visual RNG shifts power-up drop determinism** → Isolate visual randomness to Phaser RNG (D6); keep/extend a determinism test that replays the gameplay sequence and asserts identical drop outcomes.
- **Particle/tween effects drop frame rate or leak across restarts** → Cap + pool particles, auto-destroy on complete, and ensure restart tears down all emitters/tweens/extra-ball visuals (D7).
- **Background or theme reduces contrast/legibility** → Choose subtle low-contrast backdrop; verify brick/HUD legibility in the required Playwright browser pass.
- **New presentation event creep changes the contract** → Prefer reacting to existing events in place; if a new event is unavoidable it is presentation-only and documented in the Scene events table; existing names/payloads frozen.

## Migration Plan

Not applicable — additive, presentation-only change behind centralized constants. No data, no persistence, no external dependency. Rollback is reverting the branch. Validation is the required Playwright MCP browser pass (all five areas render, feedback fires, end screens + restart work, no console errors) plus green `systems/` tests including drop determinism.

## Open Questions

- Honor `prefers-reduced-motion` for screen shake/particles now, or note as a follow-up? (Lean: implement only if cheap, per the enriched non-functional note.)
