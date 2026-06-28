/**
 * Shared constants for the game. Never inline these values in scenes or objects.
 * Game rules live in docs/game-design.md.
 */

/** Canvas dimensions (logical size before Scale.FIT scaling). */
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

/** Id of the DOM element the Phaser canvas mounts into (see index.html). */
export const GAME_PARENT_ID = 'game-container';

/** Background color of the play field. */
export const BACKGROUND_COLOR = '#1d1d28';

/** Paddle dimensions (pixels). */
export const PADDLE_WIDTH = 100;
export const PADDLE_HEIGHT = 16;

/** Vertical gap between the paddle and the bottom edge of the canvas (pixels). */
export const PADDLE_Y_OFFSET = 40;

/** Paddle Y position (center), derived from the canvas height and the offset. */
export const PADDLE_Y = CANVAS_HEIGHT - PADDLE_Y_OFFSET;

/** Keyboard paddle speed (pixels per second). See docs/game-design.md. */
export const PADDLE_SPEED = 400;

/** Paddle fill color. */
export const PADDLE_COLOR = 0xf0f0f5;

/** Ball radius (pixels). */
export const BALL_RADIUS = 8;

/** Constant ball speed (pixels per second). See docs/game-design.md. */
export const BALL_SPEED = 300;

/** Ball fill color. */
export const BALL_COLOR = 0xffffff;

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
 * Brick row colors, top to bottom. Point values per row are in
 * BRICK_ROW_POINTS below; both follow docs/game-design.md.
 */
export const BRICK_ROW_COLORS = [
  0xff5470, // row 1
  0xff9770, // row 2
  0xffd670, // row 3
  0x70d6ff, // row 4
  0xa0ffa0, // row 5
] as const;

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
