## Why

The scaffold renders a static canvas but has no gameplay. The paddle and bouncing ball are the core Breakout mechanic that every later feature (bricks, scoring, lives, power-ups) depends on, so this is the first interactive change to build.

## What Changes

- Introduce a **Paddle** game object: horizontal-only movement clamped to the canvas, controllable via arrow keys (`PADDLE_SPEED` 400 px/s) and mouse/pointer.
- Introduce a **Ball** game object: rests on the paddle, launches on player input (Space or pointer), travels at a constant `BALL_SPEED` (300 px/s), and bounces off the left/right/top walls.
- Add **position-dependent paddle bounce**: the bounce angle depends on where the ball hits the paddle (center → vertical, edges → ±60°), with speed magnitude preserved.
- Add **ball-loss handling**: when the ball exits the bottom edge it is lost — a `ball-lost` event is emitted, the ball resets on the paddle, and relaunches on input.
- Wire the above into `GameScene` (replacing the placeholder text), add the required constants to `config.ts`, and extract the bounce-angle math into a pure, unit-tested `systems/` module.

Out of scope (later changes): bricks and collisions (#3), score/lives HUD and game-over (#4 — this change only emits `ball-lost`), the per-row ball speed increase, and power-ups (#5).

## Capabilities

### New Capabilities
- `paddle-and-ball`: The core interactive mechanic — a keyboard/pointer-controlled paddle clamped to the canvas, a ball that rests on the paddle and launches on input, wall and paddle bounces with position-dependent angle at constant speed, and bottom-edge loss that emits an event and resets the ball.

### Modified Capabilities
<!-- None — project-scaffold requirements are unchanged; this adds a new capability on top. -->

## Impact

- **New code**: `src/objects/Paddle.ts`, `src/objects/Ball.ts`, `src/systems/bounceAngle.ts`, `tests/systems/bounceAngle.test.ts`.
- **Modified code**: `src/config.ts` (paddle/ball constants), `src/scenes/GameScene.ts` (instantiate objects, input, collider, world bounds; remove placeholder).
- **Dependencies**: none new — Phaser 3 Arcade physics and Vitest already in place.
- **Events**: introduces the `ball-lost` event on the `GameScene` emitter, consumed by the future score-and-lives change.
- **Assets**: none — generated textures only.
