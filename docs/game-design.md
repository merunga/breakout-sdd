# Game Design — Breakout

Single source of truth for game rules and entities. Specs and implementations must stay consistent with this document.

## Core loop

Player moves a paddle to bounce a ball that destroys bricks. Clear all bricks -> win. Lose the ball below the paddle -> lose a life. 0 lives -> game over.

## Entities

### Paddle
- Horizontal movement only, clamped to canvas bounds
- Input: arrow keys and mouse/pointer
- Speed: 400 px/s (keyboard)

### Ball
- Constant speed: 300 px/s, increases 5% per brick row cleared (cap 450)
- Bounces off walls, paddle and bricks
- Bounce angle off paddle depends on hit position (center = vertical, edges = +/-60deg)
- Lost when it exits the bottom edge

### Brick
- Grid: 8 columns x 5 rows
- 1 hit point (variants with 2+ HP are a later change)
- Each row has a distinct color and point value

## Scoring

| Row (top->bottom) | Points |
|---|---|
| 1 | 50 |
| 2 | 40 |
| 3 | 30 |
| 4 | 20 |
| 5 | 10 |

## Lives

- Start with 3
- Ball lost: -1 life, ball resets on paddle, launch on input
- 0 lives: Game Over screen, restart with Space/click

## Power-ups

- When the brick grid is built, each brick has a **25%** chance (`POWERUP_DROP_CHANCE`) of being assigned a hidden power-up, chosen by weighted selection. A brick that hides a power-up shows its glyph in the power-up's color **before** it is destroyed (a hint of what's inside); a destroyed brick then drops its pre-assigned power-up (or nothing). Assignment is decided once at grid construction, not rolled per hit — so which bricks drop, and what, is visible and fixed for the run.
- The dropped power-up falls straight down at 160 px/s and is caught with the paddle. Uncaught power-ups that leave the bottom edge are discarded.
- Each type has a distinct color and a single-letter glyph id (`W`/`M`). Visually, both the on-brick hint (shown in the brick's top-left corner) and the falling pickup display an asset-free **icon** for the type — a presentation detail only; the color, effects, and drop determinism are unchanged.

| Power-up | Glyph | Effect |
|---|---|---|
| Wide paddle | `W` | Widens the paddle (100 → 168 px) for 8 s, then reverts. Re-catching refreshes the timer (no stacking). |
| Multiball | `M` | Spawns 2 extra balls from an active ball, diverging; each behaves like the original ball. |

- **Multiball lives rule**: with more than one ball in play, a ball lost off the bottom is removed silently. A life is lost only when the **last** ball is lost, after which the normal reset/relaunch (or Game Over at 0 lives) applies.
- The HUD shows a countdown for active time-boxed effects (wide paddle). Restarting clears all power-up entities, extra balls, and active effects.

## Scenes

| Scene | Responsibility |
|---|---|
| \`BootScene\` | Asset loading |
| \`GameScene\` | Gameplay, physics, collisions |
| \`UIScene\` | HUD (score, lives, active power-up), overlays (game over, win) |

## Canvas

- 800x600, scaled to fit (Phaser \`Scale.FIT\`)
- Arcade physics, no gravity
