## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create/switch to feature branch `feature/007-visual-polish` from `feature/006-power-up-brick-hints` (this builds on the power-up code, which is not yet merged to `main`)
- [x] 0.2 Verify current branch is `feature/007-visual-polish`

## 1. Config: centralize theme, HUD type, and effect tunables

- [x] 1.1 Add a `THEME` palette to `src/config.ts` (background, surface, accent, text, the five per-row brick colors, per-type power-up colors); fold `BACKGROUND_COLOR` and `BRICK_ROW_COLORS` into it without changing each row's color role (keep 5 distinct rows)
- [x] 1.2 Add HUD font/type config constants (font family/size/spacing for score, lives, power-up indicator, end-screen text)
- [x] 1.3 Add effect tunables (particle counts/duration, brick destroy scale/fade duration, paddle squash duration, ball-lost flash/shake magnitude+duration, corner radius, glow) — decorative only, no value affecting collision
- [x] 1.4 Confirm no physics/speed/scoring/power-up constant is changed (presentation-only diff to `config.ts`)

## 2. Systems: pure presentation helpers (TDD, only if extracted)

- [x] 2.1 If a lives→glyph-string formatter is used, write a failing Vitest test in `tests/systems/` first, then implement it Phaser-free in `src/systems/`
- [x] 2.2 If a derived-color/palette helper is used, write a failing Vitest test first, then implement it Phaser-free in `src/systems/`
- [x] 2.3 Keep these helpers free of Phaser imports; skip this section if no genuinely pure helper is needed

## 3. Objects: decorative rendering (physics bodies unchanged)

- [x] 3.1 Add `src/objects/Background.ts` (optional): a subtle static backdrop (gradient and/or faint grid) drawn once, sourced from `THEME`
- [x] 3.2 Refine `src/objects/BrickGrid.ts` rendering (bevel/border/inner highlight per brick from `THEME`); assert the Arcade static body stays `BRICK_WIDTH × BRICK_HEIGHT`
- [x] 3.3 Refine `src/objects/Paddle.ts` rendering (rounded look/top highlight); body stays `PADDLE_WIDTH`/`WIDE_PADDLE_WIDTH × PADDLE_HEIGHT`
- [x] 3.4 Refine `src/objects/Ball.ts` rendering (optional soft glow/short trail); body stays `BALL_RADIUS`; ensure trail/glow are decorative nodes, not part of the body
- [x] 3.5 Refine `src/objects/PowerUp.ts` rendering using `THEME` power-up colors + existing glyph; falling/catch behavior unchanged

## 4. GameScene: backdrop + presentation-only juice on existing hooks

- [x] 4.1 In `src/scenes/GameScene.ts` add the backdrop at the lowest depth in `create` (once, not per-frame), behind all gameplay
- [x] 4.2 Brick destroy: hook the existing `onBrickHit` / `brick-destroyed` to play a brick-color particle burst + brief scale/fade; emitter auto-destroys
- [x] 4.3 Paddle bounce: hook the existing `onBallPaddle` to play a small squash/flash on the paddle (tween auto-completes)
- [x] 4.4 Ball lost: hook the existing `ball-lost` to play a brief, bounded screen flash and/or shake (time-boxed)
- [x] 4.5 Use Phaser RNG (or an isolated source) for all visual randomness — never the gameplay `Math.random()` sequence used by `decidePowerUpDrop`
- [x] 4.6 Ensure all effects are pooled/capped, time-boxed, self-cleaning, and torn down on restart (no leaks, no per-frame allocations in `update`); add no new gameplay branches

## 5. UIScene: styled HUD and end-state screens

- [x] 5.1 Restyle the HUD (score, lives, power-up indicator) with the shared HUD type config and consistent spacing
- [x] 5.2 Render lives as text glyph icons (e.g. ♥) via the formatter; update path still driven by `lives-changed`
- [x] 5.3 Style the power-up countdown consistently; keep updates driven by `powerup-collected` / `powerup-expired`
- [x] 5.4 Add power-up-collected cue (flash/toast) hooked off the existing `powerup-collected` event
- [x] 5.5 Style Game Over / Victory overlays (panel/card, per-state accent, gentle fade-in tween); keep Space/click restart prompt and flow unchanged; confirm restart cleanly resets HUD + gameplay

## 6. Review and Update Existing Unit Tests (MANDATORY)

- [x] 6.1 Add/adjust smoke tests for changed/added objects and scenes (construction); add a check that physics body dimensions equal the config constants after decorative changes
- [x] 6.2 Ensure a determinism test asserts the power-up drop sequence is identical before/after (RNG isolation); keep scoring/power-up `systems/` tests green

## 7. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 7.1 Run targeted tests for any new/changed `systems/` helper
- [x] 7.2 Run the full suite `npm test` and confirm green
- [x] 7.3 Confirm the coverage target holds for touched `src/systems/` logic

## 8. Lint, Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 8.1 Run `npm run lint` and `npm run format:check`; confirm clean (no `any`, no non-null assertions)
- [x] 8.2 Run `npm run build`; confirm zero TypeScript errors

## 9. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 9.1 Start the dev server and `browser_navigate` to the local URL; snapshot the 800x600 canvas; capture "before" if feasible
- [x] 9.2 Verify Area 1 (theme/background): backdrop renders behind gameplay; brick rows and HUD remain legible (contrast)
- [x] 9.3 Verify Area 2 (entities): refined paddle/ball/bricks render; trigger wide-paddle and multiball and confirm correct rendering + collision
- [x] 9.4 Verify Area 3 (HUD): score/lives/power-up indicator styled; lives show glyphs and update on events
- [x] 9.5 Verify Area 4 (end screens): Game Over and Victory overlays fade in correctly; Space/click restart resets cleanly
- [x] 9.6 Verify Area 5 (juice): brick-destroy burst, paddle-bounce flash, power-up-collected cue, ball-lost flash/shake all fire and self-clean; no console errors
- [x] 9.7 Capture before/after snapshots into the change's `evidence/`; close the browser session

## 10. Update Technical Documentation (MANDATORY)

- [x] 10.1 Update `docs/frontend-standards.md`: document the visual theme decisions; add any new presentation-only event to the Scene events table (existing event names/payloads unchanged)
- [x] 10.2 Confirm `docs/game-design.md` is unchanged (visuals are not rules)
