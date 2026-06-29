/**
 * Shared constants for the game. Never inline these values in scenes or objects.
 * Game rules live in docs/game-design.md.
 */
import { toCssColor } from './systems/color';

/** Canvas dimensions (logical size before Scale.FIT scaling). */
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

/** Id of the DOM element the Phaser canvas mounts into (see index.html). */
export const GAME_PARENT_ID = 'game-container';

/**
 * The single visual theme palette (0xRRGGBB). All presentation colors derive
 * from here so the look is cohesive and tunable in one place. Gameplay rules
 * never read these — they are purely visual.
 */
export const THEME = {
  /** Deepest play-field background tone. */
  background: 0x1d1d28,
  /** Slightly lighter surface for panels/cards and HUD backing. */
  surface: 0x2a2a3a,
  /** Primary accent (UI highlights, victory). */
  accent: 0x70d6ff,
  /** Loss/warning accent (game over). */
  danger: 0xff5470,
  /** Success accent. */
  success: 0xa0ffa0,
  /** Primary text. */
  text: 0xf0f0f5,
  /** Muted/secondary text. */
  textMuted: 0x9a9ab0,
  /** Brick row colors, top to bottom (five visually distinct rows). */
  brickRows: [0xff5470, 0xff9770, 0xffd670, 0x70d6ff, 0xa0ffa0],
  /** Paddle fill. */
  paddle: 0xf0f0f5,
  /** Ball fill. */
  ball: 0xffffff,
} as const;

/** Background color of the play field (derived from {@link THEME}). */
export const BACKGROUND_COLOR = toCssColor(THEME.background);

/** Paddle dimensions (pixels). */
export const PADDLE_WIDTH = 100;
export const PADDLE_HEIGHT = 16;

/** Vertical gap between the paddle and the bottom edge of the canvas (pixels). */
export const PADDLE_Y_OFFSET = 40;

/** Paddle Y position (center), derived from the canvas height and the offset. */
export const PADDLE_Y = CANVAS_HEIGHT - PADDLE_Y_OFFSET;

/** Keyboard paddle speed (pixels per second). See docs/game-design.md. */
export const PADDLE_SPEED = 400;

/** Paddle fill color (derived from {@link THEME}). */
export const PADDLE_COLOR = THEME.paddle;

/** Ball radius (pixels). */
export const BALL_RADIUS = 8;

/** Constant ball speed (pixels per second). See docs/game-design.md. */
export const BALL_SPEED = 300;

/** Ball fill color (derived from {@link THEME}). */
export const BALL_COLOR = THEME.ball;

/**
 * Maximum bounce angle off the paddle, in degrees from vertical. A center hit
 * bounces straight up (0deg); the far edges bounce at +/-this value.
 */
export const MAX_BOUNCE_ANGLE_DEG = 60;

/**
 * Angle (degrees from vertical) the ball launches at, so it does not travel in
 * a degenerate straight-up/straight-down loop before the player reacts.
 */
export const BALL_LAUNCH_ANGLE_DEG = 20;

/**
 * Maximum ball speed (pixels per second). The ball speeds up as rows are
 * cleared, capped at this value. See docs/game-design.md.
 */
export const BALL_SPEED_MAX = 450;

/** Fractional ball speed increase applied each time a full brick row clears. */
export const BALL_SPEED_ROW_INCREMENT = 0.05;

/** Brick grid dimensions (columns x rows). See docs/game-design.md. */
export const BRICK_COLS = 8;
export const BRICK_ROWS = 5;

/** Brick cell dimensions (pixels). */
export const BRICK_WIDTH = 72;
export const BRICK_HEIGHT = 24;

/** Gap between adjacent bricks (pixels). */
export const BRICK_GAP = 8;

/** Distance from the top of the canvas to the first brick row (pixels). */
export const BRICK_TOP_OFFSET = 60;

/**
 * Brick row colors, top to bottom (derived from {@link THEME}). Point values
 * per row are in BRICK_ROW_POINTS below; both follow docs/game-design.md.
 */
export const BRICK_ROW_COLORS = THEME.brickRows;

/**
 * Point value awarded per destroyed brick, indexed by row (top to bottom).
 * See docs/game-design.md scoring table.
 */
export const BRICK_ROW_POINTS = [
  50, // row 1 (top)
  40, // row 2
  30, // row 3
  20, // row 4
  10, // row 5 (bottom)
] as const;

/** Number of lives the player starts with. See docs/game-design.md. */
export const STARTING_LIVES = 3;

/** Power-up type identifiers. See docs/game-design.md. */
export type PowerUpType = 'wide-paddle' | 'multiball';

/** A power-up's selection weight and how it renders. */
export interface PowerUpDescriptor {
  type: PowerUpType;
  /** Relative weight used by the weighted random selection. */
  weight: number;
  color: number;
  /** Single-character label rendered on the falling power-up. */
  glyph: string;
}

/** Probability that a destroyed brick drops a power-up (0..1). */
export const POWERUP_DROP_CHANCE = 0.25;

/** Falling speed of a dropped power-up (pixels per second). */
export const POWERUP_FALL_SPEED = 160;

/** Power-up pickup dimensions (pixels). */
export const POWERUP_WIDTH = 28;
export const POWERUP_HEIGHT = 16;

/**
 * Power-up catalog: the single source for both weighted selection and
 * rendering (color + glyph). Add a type here to make it droppable.
 */
export const POWERUP_TYPES: readonly PowerUpDescriptor[] = [
  { type: 'wide-paddle', weight: 1, color: 0x70d6ff, glyph: 'W' },
  { type: 'multiball', weight: 1, color: 0xffd670, glyph: 'M' },
] as const;

/**
 * Font size (pixels) of the hidden-power-up hint glyph drawn on a brick that
 * conceals a power-up. The glyph and its color come from {@link POWERUP_TYPES}.
 */
export const POWERUP_HINT_FONT_SIZE = 14;

/** Paddle width while the wide-paddle power-up is active (pixels). */
export const WIDE_PADDLE_WIDTH = 168;

/** Duration of the wide-paddle effect before it reverts (milliseconds). */
export const WIDE_PADDLE_DURATION_MS = 8000;

/** Number of extra balls spawned when a multiball power-up is caught. */
export const MULTIBALL_EXTRA_COUNT = 2;

/**
 * Launch angles (degrees from vertical, upward) for multiball's extra balls,
 * cycled when more balls than angles are spawned, so they diverge.
 */
export const MULTIBALL_ANGLES_DEG = [-35, 35, -20, 20] as const;

// ---------------------------------------------------------------------------
// Presentation: HUD typography, backdrop, and feedback effects.
// All values below are decorative only — none affect physics, collision,
// scoring, lives, or power-up behavior.
// ---------------------------------------------------------------------------

/** Shared HUD font family. */
export const HUD_FONT_FAMILY = 'monospace';

/** HUD outer margin from the canvas edges (pixels). */
export const HUD_MARGIN = 16;

/** Vertical gap between stacked HUD lines (pixels). */
export const HUD_LINE_GAP = 28;

/** Font size of the score / lives HUD text (pixels). */
export const HUD_FONT_SIZE = 20;

/** Font size of the lives glyph row (pixels). */
export const HUD_LIVES_FONT_SIZE = 22;

/** Font size of the power-up indicator text (pixels). */
export const HUD_POWERUP_FONT_SIZE = 16;

/** Glyph used to render a single life in the HUD. */
export const LIFE_GLYPH = '♥';

/** End-screen (Game Over / Victory) title font size (pixels). */
export const END_TITLE_FONT_SIZE = 48;

/** End-screen secondary text font size (pixels). */
export const END_TEXT_FONT_SIZE = 20;

/** End-screen panel/card dimensions and styling. */
export const END_PANEL_WIDTH = 460;
export const END_PANEL_HEIGHT = 240;
export const END_PANEL_RADIUS = 16;
/** Opacity of the dimming layer behind the end-screen panel (0..1). */
export const END_SCREEN_DIM_ALPHA = 0.6;
/** End-screen fade-in tween duration (milliseconds). */
export const END_SCREEN_FADE_MS = 280;

/** Backdrop gradient tones (top -> bottom) and faint grid styling. */
export const BACKGROUND_TOP_COLOR = 0x22222f;
export const BACKGROUND_BOTTOM_COLOR = 0x101018;
export const BACKGROUND_GRID_COLOR = 0x2e2e3d;
export const BACKGROUND_GRID_SPACING = 40;
export const BACKGROUND_GRID_ALPHA = 0.25;

/** Brick decorative border thickness and how much to lighten the fill (0..1). */
export const BRICK_BORDER_WIDTH = 2;
export const BRICK_HIGHLIGHT_AMOUNT = 0.35;

/** Paddle decorative top-highlight thickness and lighten amount (0..1). */
export const PADDLE_BORDER_WIDTH = 2;
export const PADDLE_HIGHLIGHT_AMOUNT = 0.4;

/** Power-up pickup decorative border lighten amount (0..1). */
export const POWERUP_HIGHLIGHT_AMOUNT = 0.4;

/** Brick-destroy particle burst: count, speed range, lifespan (ms). */
export const BRICK_PARTICLE_COUNT = 12;
export const BRICK_PARTICLE_SPEED_MIN = 60;
export const BRICK_PARTICLE_SPEED_MAX = 180;
export const BRICK_PARTICLE_LIFESPAN_MS = 360;
/** Starting scale of a burst particle (shrinks to 0 over its lifespan). */
export const BRICK_PARTICLE_SCALE_START = 0.9;

/** Paddle bounce squash tween: target scaleY and half-duration (ms). */
export const PADDLE_SQUASH_SCALE_Y = 0.7;
export const PADDLE_SQUASH_MS = 90;

/** Ball-lost camera feedback: flash duration (ms), shake duration + intensity. */
export const BALL_LOST_FLASH_MS = 180;
export const SCREEN_SHAKE_MS = 200;
export const SCREEN_SHAKE_INTENSITY = 0.008;

/** Power-up-collected HUD cue: toast duration (ms). */
export const POWERUP_CUE_MS = 700;

/** Ball soft-glow outer strength (WebGL postFX only; ignored on Canvas). */
export const BALL_GLOW_STRENGTH = 4;
