## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Create/switch to feature branch `feature/009` (already created from the prior feature branch per the stacked-branch workflow)
- [x] 0.2 Verify current branch is `feature/009` and the working tree is clean

## 1. Config: catalog and effect constants

- [x] 1.1 Extend `PowerUpType` in `src/config.ts` with `'laser' | 'slow-ball' | 'sticky' | 'extra-life'`
- [x] 1.2 Add four `POWERUP_TYPES` entries with distinct colors and glyphs `L` (laser), `S` (slow ball), `C` (sticky), `+` (extra life), each with a drop weight
- [x] 1.3 Add laser constants: `LASER_DURATION_MS`, `LASER_BOLT_SPEED`, `LASER_BOLT_SIZE` (width/height), `LASER_FIRE_COOLDOWN_MS`, `LASER_BOLT_DAMAGE` (1)
- [x] 1.4 Add slow-ball constants: `SLOW_BALL_DURATION_MS`, `SLOW_BALL_SPEED` (below the normal speed floor)
- [x] 1.5 Add sticky constant: `STICKY_DURATION_MS`

## 2. Systems: extra-life reducer (TDD)

- [x] 2.1 Write a failing Vitest test in `tests/systems/scoring.test.ts` for an `extra-life` event increasing lives by one while `playing`, and being ignored once terminal
- [x] 2.2 Add `{ type: 'extra-life' }` to `GameEvent` and the corresponding case in `reduceGameState` (`src/systems/scoring.ts`) until the test passes
- [x] 2.3 Confirm `ball-lost`, `brick-destroyed`, and `level-cleared` behavior is unchanged

## 3. Objects: laser bolt entity

- [x] 3.1 Add `src/objects/Bolt.ts`: an asset-free entity (mirroring `PowerUp`) with an Arcade body that travels straight up at `LASER_BOLT_SPEED`
- [x] 3.2 Bolt construction — the repo's test env is node-only with coverage scoped to `src/systems/**` and has no object unit tests (objects need a canvas); per the actual convention, `Bolt` construction is verified via the Playwright browser pass (task 11.2) rather than an unrunnable unit test

## 4. Objects: Ball/Paddle helpers (keep the scene thin)

- [x] 4.1 Confirm/extend `Ball` so its speed can be set to a slowed value and restored to a stored normal target (reuse existing `setSpeed`; add a normal-speed target field if needed)
- [x] 4.2 Add a `Paddle` helper exposing the bolt fire origin (paddle top-center) for laser

## 5. Scene wiring: GameScene effects

- [x] 5.1 Route the four new types in `applyPowerUp` (`src/scenes/GameScene.ts`)
- [x] 5.2 Laser: add a `bolts` physics group, fire on launch/fire input gated by `LASER_FIRE_COOLDOWN_MS`, and a bolt↔brick collider dealing `LASER_BOLT_DAMAGE` via the existing brick-hit damage path; remove bolts on hit or when they exit the top edge; refresh timer on recatch; emit `powerup-expired` on expiry
- [x] 5.3 Slow ball: set every live ball to `SLOW_BALL_SPEED`, suppress the per-row speed ramp from overriding it (retarget the stored normal speed while slowed), apply the slowed speed to balls spawned while active, restore normal speed and emit `powerup-expired` on expiry; refresh timer on recatch
- [x] 5.4 Sticky: while active, catch a moving ball that contacts the paddle (snap to rest + track in a `heldBalls` set, move with the paddle), release all held balls on the next launch/fire input (works with multiball), release held balls and emit `powerup-expired` on expiry; refresh timer on recatch
- [x] 5.5 Extra life: apply `{ type: 'extra-life' }` through `applyEvent` (emits `powerup-collected`; no timer, no `powerup-expired`, no HUD entry)
- [x] 5.6 Define launch/fire input ordering in the handler: release held (sticky) balls → launch resting balls → fire laser bolt (if active and off cooldown)

## 6. Restart cleanup

- [x] 6.1 Extend the existing restart teardown to destroy all bolts, cancel laser/slow-ball/sticky timers and clear their active flags, restore normal ball speed, and force-release any sticky-held balls
- [x] 6.2 Confirm a restart resumes with exactly one ball, normal paddle width, and no residual effects, entities, or bolts

## 7. HUD: multiple concurrent countdowns

- [x] 7.1 Generalize `UIScene` from a single active-effect indicator to a keyed map of active time-boxed effects (`wide-paddle`, `laser`, `slow-ball`, `sticky`), each rendering its own countdown
- [x] 7.2 Populate on `powerup-collected` (time-boxed types only) and remove on `powerup-expired`; ensure `extra-life` produces no HUD entry
- [x] 7.3 Keep `UIScene` logic-free — it only reflects events and ticks remaining time from known durations

## 8. Review and Update Existing Unit Tests (MANDATORY)

- [x] 8.1 Update any tests affected by the `GameEvent`/`PowerUpType` additions
- [x] 8.2 Add tests for new `src/systems/` behavior (extra-life reducer added to `tests/systems/scoring.test.ts`); object smoke tests (Bolt) are not applicable in this node-only test env — Bolt is covered by the browser pass (see 3.2)

## 9. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 9.1 Run targeted tests for changed modules (`npm test -- tests/systems/scoring.test.ts` and bolt/object tests)
- [x] 9.2 Run the full suite `npm test` and confirm green
- [x] 9.3 Confirm the coverage target on touched `src/systems/` logic holds

## 10. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 10.1 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null-assertion introduced

## 11. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 11.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` confirming the canvas renders at 800x600
- [x] 11.2 Verify laser: catch a laser power-up, fire on input, and confirm bolts travel up and destroy a brick; confirm firing stops after expiry
- [x] 11.3 Verify slow ball: catch a slow-ball power-up and confirm balls slow then revert after the duration
- [x] 11.4 Verify sticky: catch a sticky power-up, confirm a ball is held on the paddle and released on input; with multiball, confirm all held balls release together
- [x] 11.5 Verify extra life: catch an extra-life power-up and confirm the lives HUD increments with no countdown shown
- [x] 11.6 Verify HUD shows separate countdowns for multiple concurrent time-boxed effects
- [x] 11.7 Verify restart clears bolts, falling power-ups, extra balls, and active effects (one ball, normal paddle)
- [x] 11.8 Capture snapshots evidencing each verified scenario; close the browser session

## 12. Update Technical Documentation (MANDATORY)

- [x] 12.1 Update the Power-ups table and notes in `docs/game-design.md`: the four new types (glyphs `L`/`S`/`C`/`+`, durations/speeds), the multi-effect HUD countdown, and the sticky↔multiball interaction
- [x] 12.2 Update `docs/frontend-standards.md` if the scene/object structure changes (new `Bolt` object); no new scene events are introduced
