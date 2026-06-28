# Game Design — Breakout

Single source of truth for game rules and entities. Specs and implementations must stay consistent with this document.

## Core loop

Player moves a paddle to bounce a ball that destroys bricks. Clear all bricks in a level -> advance to the next level. Clear all `TOTAL_LEVELS` (10) levels -> win. Lose the ball below the paddle -> lose a life. 0 lives -> game over. Score and lives carry across levels; `P`/`Esc` pause and resume.

## Entities

### Paddle
- Horizontal movement only, clamped to canvas bounds
- Input: arrow keys and mouse/pointer
- Speed: 400 px/s (keyboard)

### Ball
- Starting speed per level: 300 px/s at level 1, stepping up by `LEVEL_BALL_SPEED_STEP` (15) each level, capped at 450 (`levelStartSpeed`)
- Within a level, speed increases 5% per brick row cleared (cap 450)
- Bounces off walls, paddle and bricks
- Bounce angle off paddle depends on hit position (center = vertical, edges = +/-60deg)
- Lost when it exits the bottom edge

### Brick
- Grid: up to 8 columns x 8 rows, defined per level (see Levels). The grid is centered within an 8-wide bounding box, so empty cells leave gaps.
- Hit points: normal bricks have 1; **hard** bricks have 2. Each level's layout sets which cells are present and each brick's hit points (deterministic, fixed for the run).
- A hit (ball or laser bolt) deals 1 damage. A hard brick's first hit only damages it — no destruction, no power-up drop, no row-clear/score/ramp — and shows a damaged (cracked/darkened) look; its second hit destroys it normally. An undamaged hard brick shows a distinct armored look so its durability reads before any hit.
- Each row has a distinct color and point value

## Scoring

Points per destroyed brick are `(BRICK_ROWS − row) × 10` — the top row is worth the most, each row down 10 less, bottoming out at 10. With 8 rows:

| Row (top->bottom) | Points |
|---|---|
| 1 | 80 |
| 2 | 70 |
| 3 | 60 |
| 4 | 50 |
| 5 | 40 |
| 6 | 30 |
| 7 | 20 |
| 8 | 10 |

## Levels

- The game runs `TOTAL_LEVELS` (10) levels in sequence, defined as pure data in `src/systems/levels.ts`.
- Each level is authored as compact per-row templates: `.` (or space) is an empty cell, a digit `1`-`9` is a present brick with that many hit points. Templates parse into an HP-aware `cells` grid that the brick grid renders. Layouts are validated (equal row widths, within 8×8, ≥1 brick, hit points ≥ 1).
- **Difficulty curve**: later levels add more hard bricks, denser/patterned layouts, and more rows (levels 1–4 up to 5 rows, levels 5–6 six, levels 7–8 seven, levels 9–10 eight), and the starting ball speed steps up each level (see Ball). The hard-brick count never decreases across the sequence and level 10 is harder than level 1.
- **Guaranteed multiball**: the level at `MULTIBALL_LEVEL` (2) always hides a multiball power-up, so the player reliably meets it; level 1 never depends on a guaranteed power-up.
- Clearing all bricks advances to the next level: the brick grid rebuilds, and the ball, paddle, falling power-ups, bolts, extra balls, and active effects all reset to a fresh board. **Score and lives carry across.** A brief "LEVEL n" banner (end-screen/toast styling) announces each advance.
- The HUD shows the current level. Clearing level 10 wins (Victory screen). Restart from any end screen returns to level 1.

## Controls and pause

- Move: left/right arrows or mouse. Launch/fire: Space.
- **Pause/resume**: `P` or `Esc` toggles pause. Pausing freezes gameplay — physics, ball/paddle motion, and power-up effect countdowns — and shows a "PAUSED" overlay; the same keys resume with effects retaining their remaining time. The overlay also has a RESTART button; activating it asks for confirmation (the current run will be lost) before restarting from level 1 — CONFIRM restarts, CANCEL returns to the paused overlay with the run intact. Space never pauses. Pause is ignored on end screens and on the welcome screen.
- **Welcome screen**: on initial start, a welcome screen (end-screen panel styling) lists the controls and the clear-all-levels objective; Space or click dismisses it and begins play. It is shown only at initial start, not between levels or on restart.
- **Developer shortcut (not a player control)**: pressing `Shift`+`L` during play completes the current level via the normal completion path (advance to the next level, or Victory after level 10), for walking the whole progression during QA. It is intentionally undocumented in the in-game controls and does nothing while paused or on the welcome/end screens.

## Lives

- Start with 3
- Ball lost: -1 life, ball resets on paddle, launch on input
- 0 lives: Game Over screen, restart with Space/click

## Power-ups

- When the brick grid is built, each brick has a **25%** chance (`POWERUP_DROP_CHANCE`) of being assigned a hidden power-up, chosen by weighted selection. A brick that hides a power-up shows its glyph in the power-up's color **before** it is destroyed (a hint of what's inside); a destroyed brick then drops its pre-assigned power-up (or nothing). Assignment is decided once at grid construction, not rolled per hit — so which bricks drop, and what, is visible and fixed for the run.
- The dropped power-up falls straight down at 160 px/s and is caught with the paddle. Uncaught power-ups that leave the bottom edge are discarded.
- Each type has a distinct color and a single-letter glyph id (`W`/`M`/`L`/`S`/`C`/`+`). Visually, both the on-brick hint (shown in the brick's top-left corner) and the falling pickup display an asset-free **icon** for the type — a presentation detail only; the color, effects, and drop determinism are unchanged.

| Power-up | Glyph | Effect |
|---|---|---|
| Wide paddle | `W` | Widens the paddle (100 → 168 px) for 8 s, then reverts. Re-catching refreshes the timer (no stacking). |
| Multiball | `M` | Spawns 2 extra balls from an active ball, diverging; each behaves like the original ball. |
| Laser paddle | `L` | For ~8 s, the launch/fire input also fires upward bolts (480 px/s) that deal 1 damage to bricks; bolts are consumed on hit or when they leave the top. Re-catching refreshes the timer (no stacking). |
| Slow ball | `S` | For ~6 s, every ball slows to 180 px/s (below the normal floor), then reverts to its normal (possibly ramped) speed. Balls spawned while active (multiball) are also slowed. Re-catching refreshes the timer (no stacking). |
| Sticky paddle | `C` | For ~8 s, a ball touching the paddle is caught and held; the next launch/fire input releases all held balls. Re-catching refreshes the timer (no stacking). |
| Extra life | `+` | Instant +1 life via the lives system. No duration, no HUD countdown. |

- **Per-level power-up budget**: each level caps the total number of hidden power-ups. The cap is `MAX_POWERUPS_LEVEL_1` (2) at level 1 and grows by `MAX_POWERUPS_LEVEL_STEP` (1.2) per level, rounded (2, 3, 4, 6, 7, 8, 9, 10, 12, 13 for levels 1–10). It is an upper bound only — drops stay chance-based, so a level may hide fewer and need not reach it; excess rolls are trimmed at random (no top-row bias).
- **Offensive guarantee**: whenever a level hides any power-ups, at least one is `multiball` or `laser` (`PREFERRED_POWERUP_TYPES`). If the rolls leave power-ups but none offensive, one existing power-up is converted to multiball or laser (the total count is unchanged). A level that rolls no power-ups stays empty.
- **Extra-life availability**: extra life is a gated, later-game reward. It never appears before level `EXTRA_LIFE_MIN_LEVEL` (3); from that level on it may appear but is capped at `EXTRA_LIFE_MAX_PER_LEVEL` (1) per level and stays subject to the normal drop chance, so it is not guaranteed in every later level.
- **Effect patterns**: most effects are *time-boxed* (wide paddle, laser, slow ball, sticky) and refresh-on-recatch without stacking. Extra life is *instant* (no timer). Laser fire and sticky release are *input-coupled*: the launch/fire input releases held balls, launches resting balls, then fires a laser bolt (if active and off cooldown), in that order.
- **Sticky ↔ multiball**: while sticky is active, every ball that touches the paddle is held — with multiball, several balls can be held at once, and a single launch/fire input releases them all together. When sticky expires, any still-held balls are released automatically.
- **Multiball lives rule**: with more than one ball in play, a ball lost off the bottom is removed silently. A life is lost only when the **last** ball is lost, after which the normal reset/relaunch (or Game Over at 0 lives) applies.
- The HUD shows a separate countdown for each active time-boxed effect (multiple can run at once); instant effects show no countdown. Restarting clears all power-up entities, laser bolts, extra balls, and active effects (paddle width, ball speed, laser/sticky/slow state, and any sticky-held balls).

## Scenes

| Scene | Responsibility |
|---|---|
| \`BootScene\` | Asset loading |
| \`GameScene\` | Gameplay, physics, collisions |
| \`UIScene\` | HUD (score, lives, active power-up), overlays (game over, win) |

## Canvas

- 800x600, scaled to fit (Phaser \`Scale.FIT\`)
- Arcade physics, no gravity
