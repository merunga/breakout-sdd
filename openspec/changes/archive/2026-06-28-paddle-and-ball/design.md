## Context

The scaffold provides an 800×600 `Scale.FIT` canvas with Arcade physics (no gravity) and a thin Boot/Game/UI scene skeleton. `GameScene` currently renders only placeholder text, and `systems/clamp.ts` already exists (and is tested) for bounds clamping. This change adds the first interactive entities — a paddle and a ball — and must follow the frontend standards: thin scenes, game objects in `objects/`, pure testable logic in `systems/`, constants in `config.ts`, generated textures (no assets), and event-based communication.

## Goals / Non-Goals

**Goals:**
- A keyboard- and pointer-controlled paddle clamped to the canvas.
- A ball that rests on the paddle, launches on input, bounces off walls and the paddle at a position-dependent angle, and resets on bottom-edge loss.
- Bounce-angle math extracted as pure, unit-tested logic.
- A `ball-lost` event so the later score-and-lives change can hook in without coupling.

**Non-Goals:**
- Bricks, collisions with bricks, scoring, lives, game-over (later changes).
- The per-row ball speed increase / 450 cap (belongs to the brick change).
- Power-ups and any asset pipeline work.

## Decisions

- **Bounce angle as pure logic in `systems/bounceAngle.ts`.** Signature `paddleBounceVelocity(hitOffset, paddleHalfWidth, speed) -> { vx, vy }`. Normalize `hitOffset/paddleHalfWidth` to `[-1, 1]`, multiply by `MAX_BOUNCE_ANGLE_DEG` (60°) to get the angle from vertical, then return a velocity of magnitude `speed` pointing upward (`vy < 0`). *Rationale:* keeps the only non-trivial math Phaser-free and unit-testable; the scene just feeds positions in and applies the velocity. *Alternative considered:* relying on Arcade's `bounce`/restitution — rejected because it cannot produce position-dependent angle and is hard to test.
- **Ball state machine: resting vs. launched.** While resting, the ball's X is slaved to the paddle and physics velocity is zero; launch sets the initial velocity; loss returns it to resting. *Rationale:* matches the spec's rest/launch/reset cycle with minimal state. *Alternative:* always-moving ball — rejected, contradicts the reset-on-paddle requirement.
- **Wall bounces via Arcade world bounds with the bottom disabled.** Enable `setCollideWorldBounds(true)` and `setBounce(1)` on the ball, disable the bottom bound (`body.checkCollision.down = false`), and detect the bottom exit manually (`ball.y > CANVAS_HEIGHT`). *Rationale:* Arcade handles the trivial side/top reflections; only the bottom needs custom handling. *Alternative:* fully manual wall reflection — more code, no benefit.
- **Paddle bounce via an Arcade collider + custom callback.** On ball↔paddle overlap, compute `hitOffset = ball.x - paddle.x` and apply `paddleBounceVelocity`, rather than letting Arcade resolve the bounce. *Rationale:* required for position-dependent angle.
- **Constants in `config.ts`.** `PADDLE_WIDTH`, `PADDLE_HEIGHT`, `PADDLE_Y`, `PADDLE_SPEED = 400`, `PADDLE_COLOR`, `BALL_SIZE`/`BALL_RADIUS`, `BALL_SPEED = 300`, `BALL_COLOR`, `MAX_BOUNCE_ANGLE_DEG = 60`. *Rationale:* standards forbid magic numbers in scenes.
- **`ball-lost` emitted on `this.events`.** Decouples loss from the (future) HUD. *Rationale:* events-over-coupling standard.

## Risks / Trade-offs

- **Tunneling at high speed / large delta** (ball passes through a wall in one step) → mitigate by keeping `BALL_SPEED` moderate (300) and relying on Arcade continuous bounds; revisit if observed.
- **Pointer control fighting keyboard control** (both active in one frame) → mitigate by applying pointer tracking only on actual pointer-move events, leaving keyboard to drive otherwise.
- **Angle math sign/orientation bugs** (Phaser Y grows downward) → mitigate with explicit unit tests asserting `vy < 0` (upward) and correct `vx` sign for left/right edges.
- **Scene-test limitation**: paddle/ball behavior is hard to assert in Vitest without a canvas → mitigate by unit-testing `bounceAngle` thoroughly and verifying the integrated behavior via the mandatory Playwright MCP browser pass.
