## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create and switch to feature branch `feature/008-ui-polish-stripes` from the visual-polish base (`feature/007-visual-polish`), not `main`, so the presentation infrastructure this change re-skins is present
- [x] 0.2 Verify branch is current and `src/` is populated (`Background.ts`, `color.ts`, decorative rendering, styled HUD all present)

## 1. Systems: Stripe bands helper (TDD)

- [x] 1.1 Write a failing Vitest test `tests/systems/stripes.test.ts` for a pure `stripeBands(baseColor, count)` (no Phaser import): returns `count` ordered `0xRRGGBB` bands forming the motif (lighter top band, base, darker bottom band), reusing `lighten`/`darken`; covers band count, ordering, and edge inputs
- [x] 1.2 Implement `src/systems/stripes.ts` until the test passes; keep it Phaser-free and reuse `systems/color.ts`
- [x] 1.3 (If a pure lives→`NUP` formatter is extracted) write a failing test for it under `tests/systems/` and implement it alongside, mirroring the existing `formatLives` pattern

## 2. Config: Retro theme, stripe and vault constants

- [x] 2.1 Re-tune `THEME.brickRows` in `src/config.ts` to the locked retro palette (top→bottom: red `0xff3b54`, orange `0xff8a2b`, yellow `0xffd23b`, green `0x3bd96b`, cyan `0x3bc4ff`), keeping five visually distinct rows; keep `BACKGROUND_COLOR`/`BRICK_ROW_COLORS` derived from `THEME`
- [x] 2.2 Add stripe-motif constants (band count, band thickness/ratios, border width) and ball-highlight constants; no magic numbers left in objects
- [x] 2.3 Replace the `BACKGROUND_TOP/BOTTOM_COLOR` + `BACKGROUND_GRID_*` constants with vault constants (deep-blue base `0x0a1556`, tile size `40`, bevel light/dark edge tones/alpha)
- [x] 2.4 Add/adjust retro HUD font config (chunky monospace: font family, sizes, bold weight, letter-spacing, drop-shadow tunables); retain the existing physics/scoring/power-up constants unchanged
- [x] 2.5 Add power-up icon constants (pickup icon size, brick-hint icon size, corner padding) and replace `POWERUP_HINT_FONT_SIZE`; keep `POWERUP_TYPES.glyph` as the internal id

## 3. Objects: Stripe motif and vault backdrop (decorative only)

- [x] 3.1 Rewrite `src/objects/Background.ts` to draw the deep-blue vault tile pattern (embossed bevel tiles: light top/left edge, dark bottom/right edge) once into a single low-depth `Graphics`; no per-frame redraw
- [x] 3.2 Update `src/objects/BrickGrid.ts` to render each brick as a striped retro tile (row color as base, bands from `systems/stripes.ts`); keep the Arcade static body at `BRICK_WIDTH×BRICK_HEIGHT` and keep the hidden-power-up hint glyph behavior
- [x] 3.3 Update `src/objects/Paddle.ts` to use the stripe treatment and remove the old accent rectangle/highlight border; keep `PADDLE_WIDTH`/`WIDE_PADDLE_WIDTH×PADDLE_HEIGHT` body unchanged (incl. `setWide`)
- [x] 3.4 Update `src/objects/Ball.ts` to render a clean white sphere with a soft radial highlight (no stripe / no two-tone); keep `BALL_RADIUS` body and existing glow no-op behavior
- [x] 3.5 Update `src/objects/PowerUp.ts` to render the striped accent capsule with its single-letter glyph; keep the body at `POWERUP_WIDTH×POWERUP_HEIGHT`
- [x] 3.6 Add `src/objects/powerUpIcon.ts`: asset-free `Graphics` per-type icons (wide-paddle = short wide bar; multiball = small dot cluster), drawn centered at a given size, used by both the brick hint and the pickup
- [x] 3.7 Update `src/objects/BrickGrid.ts` so the hidden-power-up indicator is a drawn icon placed in the brick's top-left corner (with a small dark backing chip for contrast), not a centered letter; destroy it with the brick as before
- [x] 3.8 Update `src/objects/PowerUp.ts` to show the per-type icon centered on the capsule instead of the letter glyph

## 4. Scenes: Backdrop wiring and retro HUD

- [x] 4.1 Confirm `GameScene` instantiates the new vault `Background` at lowest depth; keep all existing handlers, colliders, events, and juice effects unchanged (no new gameplay branches/events)
- [x] 4.2 Restyle `UIScene` HUD: top-left `NUP` lives indicator (`3UP`/`2UP`/`1UP`) with the score below it (remove heart-glyph lives), center `SCORE` + value, bottom-right power-up indicator (e.g. `WIDE 6s`); drive all updates from the existing `score-changed`/`lives-changed`/`powerup-*` events
- [x] 4.3 Restyle the Game Over / Victory end screens to the retro theme (colors from `THEME`); keep the Space/click restart prompt and flow unchanged

## 5. Review and Update Existing Unit Tests (MANDATORY)

- [x] 5.1 Update `tests/config.test.ts` for the retuned palette / new constants while keeping the physics-body dimension locks intact
- [x] 5.2 Update any tests affected by removing the heart-glyph lives path; ensure `tests/systems/dropDeterminism.test.ts` still asserts identical drop outcomes
- [x] 5.3 Add/confirm smoke tests construct the re-skinned objects/scenes without error

## 6. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 6.1 Run targeted tests for changed modules (`npm test -- stripes`, `config`, `dropDeterminism`)
- [x] 6.2 Run the full suite `npm test` and confirm green (re-run after the power-up icon change)
- [x] 6.3 Confirm the 90% coverage target holds for `src/systems/` logic touched (esp. `stripes.ts`)

## 7. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertion introduced (re-run after the power-up icon change)
- [x] 7.2 Run `npm run lint` and `npm run format:check`; confirm clean (re-run after the power-up icon change)

## 8. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 8.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` to confirm the canvas renders at 800×600
- [x] 8.2 Verify the deep-blue vault backdrop renders once behind everything and the five brick rows show the retro palette with the horizontal stripe motif
- [x] 8.3 Verify the paddle (striped, no accent rectangle), the clean white ball, and a striped power-up pickup render per the motif
- [x] 8.7 Verify the power-up indicator is an icon (not a letter): the brick hint icon sits in the brick's top-left corner, and the falling pickup shows the same per-type icon
- [x] 8.4 Verify the retro HUD: top-left `NUP` lives indicator (no hearts) with score below, center `SCORE`, bottom-right power-up indicator; drive play to confirm score increments, a life is lost, and the `NUP` value decrements
- [x] 8.5 Verify collisions still work after the re-skin: trigger the wide-paddle power-up and a multiball, confirm bricks/walls/paddle collisions behave; reach an end screen and confirm Space/click restart resets cleanly
- [x] 8.6 Confirm brick/HUD contrast is legible over the vault and there are no console errors; capture snapshots under the change `evidence/` folder; close the browser session (re-capture after the power-up icon change)

## 9. Update Technical Documentation (MANDATORY)

- [x] 9.1 Update `docs/frontend-standards.md` Visual theme section to document the retro palette, the horizontal stripe motif (`systems/stripes.ts`), the vault backdrop, the retro `NUP`/`SCORE` HUD (hearts removed), and the asset-free power-up icons (`objects/powerUpIcon.ts`); confirm the Scene events table is unchanged
- [x] 9.3 Update `docs/game-design.md` power-up section to note the hint/pickup render an asset-free icon (no rule, effect, color identity, or determinism change); keep the `glyph` as the internal id
