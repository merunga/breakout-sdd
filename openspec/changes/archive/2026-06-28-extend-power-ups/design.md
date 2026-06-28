## Context

The `power-ups` capability already provides the full drop pipeline: a pure drop-decision system, a falling `PowerUp` entity, a paddle↔power-up collider, and `GameScene.applyPowerUp(type)` dispatch, plus the `powerup-dropped`/`powerup-collected`/`powerup-expired` event contract consumed by `UIScene`. Two effects exist today — `wide-paddle` (time-boxed, refresh-on-recatch) and `multiball` (built on a ball collection with last-ball loss gating).

Issue #009 grows the catalog to six. The four new effects introduce two patterns the current code does not have:

- **Instant** — `extra-life` applies once with no timer and no HUD entry.
- **Input-coupled** — `laser` fires bolts on the launch/fire input; `sticky` catches balls on paddle contact and releases them on the launch/fire input.

Relevant existing APIs the design builds on:
- `Ball`: `isResting`, `speed` (getter), `setSpeed(speed)` (rescales velocity, preserves direction), `launch()`, `launchAt(speed, angleDeg)`, `configureBody()`.
- `Paddle`: `Container` with `setWide(bool)`, `clampX(x)`, `x`, `width`.
- `PowerUp`: asset-free `Container` entity — `Bolt` mirrors its construction.
- `reduceGameState(state, event)`: pure reducer in `systems/scoring.ts`.

## Goals / Non-Goals

**Goals:**
- Add `laser`, `slow-ball`, `sticky`, `extra-life` to `POWERUP_TYPES` and route them in `applyPowerUp`.
- Time-box laser/slow-ball/sticky with the same refresh-on-recatch (no-stack) discipline as wide paddle, each with a HUD countdown.
- Generalize the HUD active-effect indicator from one effect to N concurrent time-boxed effects.
- Introduce a `Bolt` entity + bolt↔brick collider dealing 1 damage.
- Couple laser fire and sticky release to the existing launch/fire input.
- Add an `extra-life` reducer event so lives can increase, keeping the reducer pure.
- Extend restart cleanup to clear bolts, cancel new effects, and release sticky-held balls.

**Non-Goals:**
- No new drop-decision logic — weighted selection already generalizes over `POWERUP_TYPES`.
- No new scene events — the existing three-event contract carries the new types.
- No new assets — bolts and glyphs are generated textures/text.
- No balancing pass beyond reasonable default durations/weights; tuning is later level/brick work.

## Decisions

### 1. Effect taxonomy: time-boxed, instant, input-coupled

`applyPowerUp` dispatches by type into three shapes. Time-boxed effects (`wide-paddle`, `laser`, `slow-ball`, `sticky`) each own a `Phaser.Time.TimerEvent` field that is cancelled-and-restarted on recatch (the established wide-paddle pattern), emitting `powerup-expired` on completion. `extra-life` is instant: it applies and emits only `powerup-collected`. Input-coupled effects additionally read a boolean "active" flag inside the existing input handlers.

*Alternative considered:* a generic effect registry/table. Rejected for now — four effects with distinct side effects on paddle/ball/bricks don't yet justify the abstraction; explicit methods stay readable and match the existing `applyWidePaddle`/`applyMultiball` style. Revisit if a 7th+ effect lands.

### 2. Laser: bolt entity + cooldown + dedicated collider

Add `objects/Bolt.ts` mirroring `PowerUp` (asset-free generated `Container`/`Arc` with an Arcade body), travelling up at `LASER_BOLT_SPEED`. Bolts live in a `this.bolts` physics group; a `physics.add.collider(bolts, bricks, onBoltBrick)` deals `LASER_BOLT_DAMAGE` (1) via the same `onBrickHit` damage path used by the ball, then destroys the bolt. Bolts that pass the top edge are removed (world-bounds check in `update`, same idea as the power-up bottom-edge cull). Fire is gated by `LASER_FIRE_COOLDOWN_MS` so holding the key doesn't spawn a bolt every frame.

*Alternative considered:* reuse the ball↔brick collider by tagging bolts. Rejected — separate collider keeps bolt bounce/consume semantics (consumed on hit, no reflection) cleanly distinct from ball physics.

### 3. Sticky: hold list, reuse the ball↔paddle collider

The existing `onBallPaddle` collider already ignores resting balls and bounces moving ones. Sticky inserts ahead of the bounce: when the effect is active and a moving ball contacts the paddle, snap it to rest on the paddle (mirror the existing rest-on-paddle state used at launch) and record it in a `heldBalls` set so it tracks the paddle's X in `update`. The existing launch/fire input path (`launchRestingBalls`) already relaunches resting balls, so a single fire input releases every held ball together — multiball "release all" falls out for free. On expiry or restart, force-release any still-held balls.

*Alternative considered:* a second sticky-specific collider. Rejected — the ball↔paddle contact point already exists; branching there avoids duplicate collision wiring and keeps "resting on paddle" as the single held-state representation.

### 4. Slow ball: setSpeed across live balls, guard the speed ramp

On catch, call `ball.setSpeed(SLOW_BALL_SPEED)` for every live ball (and apply it to balls spawned while active, e.g. multiball). The per-row speed ramp currently raises `ball.speed` as rows clear; while slow-ball is active that ramp MUST be suppressed (or retargeted) so it doesn't immediately undo the slow. Track an `isSlowed` flag: while set, the ramp updates the *stored* normal-speed target instead of the live speed, and expiry restores each ball to that target. `setSpeed` already preserves direction by rescaling velocity, so no angle math is needed.

*Alternative considered:* a velocity multiplier applied at read time. Rejected — the codebase models speed as an explicit magnitude with `setSpeed`; a hidden multiplier would fork that model and complicate the ramp.

### 5. Extra life: a new pure reducer event

Add `{ type: 'extra-life' }` to `GameEvent` and a case in `reduceGameState` that returns `{ ...state, lives: state.lives + 1 }` while `status === 'playing'`. `applyPowerUp` calls `applyEvent({ type: 'extra-life' })`, which already emits `lives-changed` when lives change — so the HUD updates through the existing path with no new event. This keeps the lives transition pure and unit-testable, consistent with `ball-lost`.

*Alternative considered:* mutate `this.state.lives` directly in the scene. Rejected — bypasses the pure reducer that the `score-and-lives` capability mandates as the single source of lives logic.

### 6. HUD: many concurrent countdowns

Generalize `UIScene` from a single active-effect indicator to a keyed map of active effects (`type → { startedAt/duration, label }`), populated on `powerup-collected` for time-boxed types and removed on `powerup-expired`. Each entry renders its own countdown row. `extra-life` is excluded (instant). `UIScene` stays logic-free: it only reflects the events and ticks remaining time from the durations it knows.

*Alternative considered:* `GameScene` pushes remaining-time updates each frame. Rejected — keeps the existing event-only contract; the HUD already owns presentation timing.

### 7. Restart cleanup extension

The existing restart teardown that clears power-up entities/extra balls/wide-paddle is extended to also: destroy all bolts, cancel laser/slow-ball/sticky timers and clear their active flags, restore normal ball speed, and force-release `heldBalls`. This is centralized in the existing cleanup path so a fresh game carries no residue.

## Risks / Trade-offs

- **Slow-ball vs the per-row speed ramp double-driving ball speed** → Gate the ramp behind `isSlowed` (update the stored target, not the live speed) and restore-to-target on expiry; covered by the slow-ball scenarios.
- **Laser bolt spam from holding the fire key** → `LASER_FIRE_COOLDOWN_MS` throttles spawns; tune the default to feel responsive without flooding.
- **Sticky + multiball edge cases (ball held when effect expires, or held at restart)** → Force-release on both expiry and restart so no ball is stranded in held state; explicit scenarios cover both.
- **Input overload on one key (launch + laser fire + sticky release)** → All three are launch/fire-input driven by design (issue calls this out); ordering in the handler is: release held balls first, then launch resting balls, then (if laser active and off cooldown) fire — documented in `GameScene`.
- **New glyphs (`L`/`S`/`C`/`+`) must render in both the falling entity and the brick hint** → `drawPowerUpIcon`/icon rendering is glyph-driven; verify the four new glyphs render at the existing icon sizes during implementation.

## Migration Plan

Additive, no data/state migration. New config constants and `POWERUP_TYPES` entries; new `Bolt` entity; new reducer event; HUD generalization is backward compatible (a single active effect is just N=1). Rollback is reverting the change set; no persisted state is affected.

## Open Questions

- Exact default values for the new durations/speeds/cooldown and the new drop weights are left to implementation defaults in `config.ts`, tunable later; none block the spec.
