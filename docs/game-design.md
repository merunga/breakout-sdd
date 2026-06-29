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

Base points per destroyed brick are `(BRICK_ROWS − row) × 10` — the top row is worth the most, each row down 10 less, bottoming out at 10. With 8 rows:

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

**Combo multiplier**: a combo is one uninterrupted run of brick destructions between paddle bounces. Each destroyed brick awards its base points × the current multiplier; the multiplier is the combo count capped at `COMBO_MULTIPLIER_MAX` (5) — the 1st brick of a run scores ×1, the 2nd ×2, … up to ×5, then it plateaus. The combo **resets to 0** on a paddle bounce, on a lost ball, and on clearing a level. Only a *destroying* hit counts: chipping a 2-HP hard brick (no destruction) neither advances nor resets the combo. Under multiball the combo is a single game-wide counter (any ball destroying any brick advances it; any ball touching the paddle resets it). A transient `×N` popup appears at the brick for multipliers ≥ ×2 (presentation only — no persistent HUD element, no effect on the deterministic score).

**Lives-remaining bonus**: on the final-level Victory transition, the score gains `livesRemaining × LIVES_BONUS_PER_LIFE` (500 per life), awarded exactly once — only on a win, never on Game Over. Together the multiplier and bonus spread finisher scores by skill and survival so the high-score table is meaningful.

## High Scores

- A persistent top-`HIGH_SCORES_MAX` (5) table of `{ initials, score }` entries (sorted descending) is managed by the pure, Phaser-free `src/systems/highScores.ts` module (unit-tested). Initials are exactly `INITIALS_LENGTH` (3) uppercase A–Z characters.
- **Qualifying**: a score qualifies when the table is not yet full or when it strictly beats the lowest entry. **Insert** adds the entry, re-sorts descending, and clamps to 5; on a score tie, existing entries keep the higher rank.
- **Persistence**: the table is stored in `localStorage` under `HIGH_SCORES_STORAGE_KEY` (`spec-breaker:highscores`) as JSON, so scores survive restarts and sessions. Loading is total — a missing key, corrupt JSON, or invalid entries fall back to an empty table without throwing; saving is best-effort (a write failure, e.g. private mode, is swallowed). Persistence runs through an injectable storage so the module is testable in the node test environment.
- **HUD**: `UIScene` shows the current best as a `HI <score>` readout directly beneath the live `SCORE`, reusing `retroStyle`/`THEME`. It updates immediately when a new high score is set.
- **Initials entry**: on Game Over and on Victory, if the final score qualifies, an initials-entry overlay appears **before** the restart prompt — three slots filled by typing A–Z, Backspace to correct, Enter or Space to confirm once all three are filled. Confirming inserts and persists the entry and updates the HUD; a non-qualifying run goes straight to the end screen. The end screen's restart input is bound on the next tick so the confirming key press does not also restart the game.
- **Welcome screen**: lists the top 5 as `rank  initials  score` rows (e.g. `1  ABE  900`), reusing the overlay-panel styling; an empty table renders a graceful "No high scores yet" line. The shared overlay panel grows in height to fit the list.
- All high-score state lives in `UIScene` (which persists across `GameScene` restarts), so the HUD and a freshly set best are reflected on restart without a page reload. `GameScene` and the scoring reducer are unchanged.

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
- **Welcome screen**: on initial start, a welcome screen (end-screen panel styling) lists the controls, the clear-all-levels objective, and the top-5 high scores; Space or click dismisses it and begins play. It is shown only at initial start, not between levels or on restart.
- **Initials entry**: when a finished run qualifies for the high-score table, an initials-entry overlay precedes the end screen — type three A–Z letters, Backspace corrects, Enter or Space confirms (see High Scores).
- **Mute**: `M` toggles all audio on/off at any time. The preference persists across sessions and a bottom-left `SOUND ON`/`SOUND OFF` indicator shows the current state (see Audio).
- **Developer shortcut (not a player control)**: pressing `Shift`+`L` during play completes the current level via the normal completion path (advance to the next level, or Victory after level 10), for walking the whole progression during QA. It is intentionally undocumented in the in-game controls and does nothing while paused or on the welcome/end screens.

## Lives

- Start with 3
- Ball lost: -1 life, ball resets on paddle, launch on input; also resets the combo (see Scoring)
- 0 lives: Game Over screen, restart with Space/click
- Surviving with lives intact pays off: each life still held on Victory adds `LIVES_BONUS_PER_LIFE` (500) to the final score (see Scoring)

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

## Audio

The game has retro / 8-bit sound, **synthesized at runtime via the Web Audio API** — no audio files ship, consistent with the generated-texture approach.

- **Sound effects** play on the key gameplay moments: ball→paddle bounce, ball→wall bounce, brick break, power-up collected, ball lost, level cleared, Game Over, and Victory. Each is an audibly distinct short tone (or arpeggio).
- **Mute toggle**: `M` mutes/unmutes all audio. The preference persists in `localStorage` under `AUDIO_MUTE_STORAGE_KEY` (`spec-breaker:audio-muted`) and defaults to **unmuted** on first run; a bottom-left `SOUND ON`/`SOUND OFF` indicator reflects the state.
- **Autoplay-safe**: the audio context is created/resumed on the first user interaction (the welcome-screen Space/click that starts play), so playback is not blocked by the browser's autoplay policy.
- **Pause-aware**: audio is suspended while the game is paused and resumes on unpause.
- **Background music**: a light, asset-free retro loop plays during play, governed by the same mute toggle and pause behavior.

Audio is presentation only — it observes existing gameplay events and changes no rules, scoring, lives, or determinism. See `docs/frontend-standards.md` (Audio) for the module layering.

## Scenes

| Scene | Responsibility |
|---|---|
| \`BootScene\` | Asset loading |
| \`GameScene\` | Gameplay, physics, collisions |
| \`UIScene\` | HUD (score, lives, level, high score, active power-up, audio mute indicator), overlays (welcome with high-score list, pause, initials entry, game over, win); owns the session `AudioManager` |

## Canvas

- 800x600, scaled to fit (Phaser \`Scale.FIT\`)
- Arcade physics, no gravity
