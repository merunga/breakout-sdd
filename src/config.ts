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
  /**
   * Brick row colors, top to bottom — a bright saturated retro set (eight
   * visually distinct rows): red, orange, yellow, green, cyan, blue, violet,
   * magenta. Tall levels (up to 8 rows) use the full ramp.
   */
  brickRows: [
    0xff3b54, 0xff8a2b, 0xffd23b, 0x3bd96b, 0x3bc4ff, 0x3b6bff, 0x9b5bff,
    0xff3bd9,
  ],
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
export const BRICK_ROWS = 8;

/** Brick cell dimensions (pixels). */
export const BRICK_WIDTH = 72;
export const BRICK_HEIGHT = 24;

/** Gap between adjacent bricks (pixels). */
export const BRICK_GAP = 8;

/** Distance from the top of the canvas to the first brick row (pixels). */
export const BRICK_TOP_OFFSET = 60;

/** Hit points a normal brick starts with. See docs/game-design.md. */
export const BRICK_DEFAULT_HIT_POINTS = 1;

/** Hit points a hard brick starts with (takes two hits). */
export const BRICK_HARD_HIT_POINTS = 2;

/**
 * Row indices (top to bottom) whose bricks are hard (2 HP). Deterministic and
 * fixed for the run; the top row is hard so the highest-value row is toughest.
 * See docs/game-design.md.
 */
export const HARD_BRICK_ROWS: readonly number[] = [0];

/**
 * Brick row colors, top to bottom (derived from {@link THEME}). Point values
 * per row are in BRICK_ROW_POINTS below; both follow docs/game-design.md.
 */
export const BRICK_ROW_COLORS = THEME.brickRows;

/**
 * Point value awarded per destroyed brick, indexed by row (top to bottom):
 * `(BRICK_ROWS - row) * 10`, so the top row is worth the most and each row down
 * is worth 10 less, bottoming out at 10. With `BRICK_ROWS` = 8 this is
 * 80, 70, 60, 50, 40, 30, 20, 10. See docs/game-design.md scoring table.
 */
export const BRICK_ROW_POINTS: readonly number[] = Array.from(
  { length: BRICK_ROWS },
  (_, row) => (BRICK_ROWS - row) * 10,
);

/**
 * Combo multiplier cap. Consecutive brick destructions between paddle bounces
 * build a multiplier (1st brick ×1, 2nd ×2, …) that plateaus at this value.
 * See docs/game-design.md scoring.
 */
export const COMBO_MULTIPLIER_MAX = 5;

/**
 * Bonus added to the score per remaining life on the final-level victory
 * transition (awarded once, only on a win — never on Game Over).
 * See docs/game-design.md scoring.
 */
export const LIVES_BONUS_PER_LIFE = 500;

/** Number of lives the player starts with. See docs/game-design.md. */
export const STARTING_LIVES = 3;

/** Total number of levels in the progression. See docs/game-design.md. */
export const TOTAL_LEVELS = 10;

/**
 * Namespaced `localStorage` key under which the persistent high-score table is
 * stored as JSON. See docs/game-design.md (High Scores).
 */
export const HIGH_SCORES_STORAGE_KEY = 'spec-breaker:highscores';

/** Number of entries kept in the high-score table (top N). */
export const HIGH_SCORES_MAX = 5;

/** Number of characters in a high-score initials entry (uppercase A–Z). */
export const INITIALS_LENGTH = 3;

// ---------------------------------------------------------------------------
// Audio: runtime-synthesized retro sound (asset-free, Web Audio). See
// docs/game-design.md (Audio). Gains are kept low so overlapping effects do not
// clip, and the mute preference persists under a namespaced localStorage key.
// ---------------------------------------------------------------------------

/**
 * Namespaced `localStorage` key under which the audio mute preference is stored
 * (`'true'`/`'false'`). See docs/game-design.md (Audio).
 */
export const AUDIO_MUTE_STORAGE_KEY = 'spec-breaker:audio-muted';

/** Keyboard key that toggles audio mute/unmute. See docs/game-design.md. */
export const AUDIO_MUTE_KEY = 'M';

/** Master output gain (0..1) when unmuted; muting drops this bus to 0. */
export const AUDIO_MASTER_GAIN = 0.5;

/** Sound-effect bus gain (0..1), feeding the master bus. */
export const AUDIO_SFX_GAIN = 0.6;

/** Background-music bus gain (0..1) — quieter so music sits under the effects. */
export const AUDIO_MUSIC_GAIN = 0.18;

/**
 * Per-level increment (pixels per second) added to the ball's starting speed:
 * level 1 starts at `BALL_SPEED`, each later level a little faster, clamped to
 * `BALL_SPEED_MAX`. The in-level per-row ramp is separate. See docs/game-design.md.
 */
export const LEVEL_BALL_SPEED_STEP = 15;

/**
 * Level (1-based) that is guaranteed to hide a multiball power-up, so the player
 * reliably meets multiball during the run. Not level 1. See docs/game-design.md.
 */
export const MULTIBALL_LEVEL = 2;

/**
 * Keyboard keys that toggle pause/resume (`P` or `Esc`). The spacebar is left
 * for launch/fire and never pauses. See docs/game-design.md.
 */
export const PAUSE_KEYS = ['P', 'ESC'] as const;

/** Power-up type identifiers. See docs/game-design.md. */
export type PowerUpType =
  | 'wide-paddle'
  | 'multiball'
  | 'laser'
  | 'slow-ball'
  | 'sticky'
  | 'extra-life';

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

/**
 * Earliest level (1-based) at which the extra-life power-up can appear. Below
 * this level it is excluded from the drop pool entirely. See docs/game-design.md.
 */
export const EXTRA_LIFE_MIN_LEVEL = 3;

/** Maximum extra-life power-ups that may be hidden in a single level. */
export const EXTRA_LIFE_MAX_PER_LEVEL = 1;

/**
 * Per-level cap on the total number of hidden power-ups (across all types).
 * Level 1 allows `MAX_POWERUPS_LEVEL_1`; each later level adds
 * `MAX_POWERUPS_LEVEL_STEP`, rounded to an integer (2, 3, 4, 6, 7, 8, 9, 10,
 * 12, 13 for levels 1–10). It is an upper bound only — drops stay chance-based.
 * See docs/game-design.md.
 */
export const MAX_POWERUPS_LEVEL_1 = 2;
export const MAX_POWERUPS_LEVEL_STEP = 1.2;

/**
 * "Offensive" power-ups: at least one of these SHALL appear in any level that
 * hides power-ups, so the player always gets a progression-helping one.
 */
export const PREFERRED_POWERUP_TYPES: readonly PowerUpType[] = [
  'multiball',
  'laser',
];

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
  { type: 'laser', weight: 1, color: 0xff5470, glyph: 'L' },
  { type: 'slow-ball', weight: 1, color: 0x70ffb0, glyph: 'S' },
  { type: 'sticky', weight: 1, color: 0xc792ff, glyph: 'C' },
  { type: 'extra-life', weight: 1, color: 0xff9ec7, glyph: '+' },
] as const;

/**
 * Power-up indicator icons (asset-free, drawn with `Graphics`). The hidden
 * indicator on a brick sits in the brick's top-left corner; the falling pickup
 * shows the same per-type icon, centered. The icon color comes from
 * {@link POWERUP_TYPES}; the glyph there stays as the internal type id.
 */
/** Size (pixels) of the per-type icon drawn on a falling pickup. */
export const POWERUP_ICON_SIZE = 12;
/** Size (pixels) of the hidden-power-up indicator icon drawn on a brick. */
export const POWERUP_HINT_ICON_SIZE = 10;
/** Padding (pixels) of the brick hint icon from the brick's top-left corner. */
export const POWERUP_HINT_PADDING = 4;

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

/** Duration of the laser effect before it reverts (milliseconds). */
export const LASER_DURATION_MS = 8000;

/** Upward travel speed of a fired laser bolt (pixels per second). */
export const LASER_BOLT_SPEED = 480;

/** Laser bolt dimensions (pixels). */
export const LASER_BOLT_WIDTH = 4;
export const LASER_BOLT_HEIGHT = 14;

/** Minimum time between laser bolt spawns so holding fire does not flood. */
export const LASER_FIRE_COOLDOWN_MS = 300;

/** Damage a single laser bolt deals to a brick on contact. */
export const LASER_BOLT_DAMAGE = 1;

/** Duration of the slow-ball effect before it reverts (milliseconds). */
export const SLOW_BALL_DURATION_MS = 6000;

/** Ball speed while slow-ball is active (pixels per second; below the floor). */
export const SLOW_BALL_SPEED = 180;

/** Duration of the sticky-paddle effect before it reverts (milliseconds). */
export const STICKY_DURATION_MS = 8000;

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

/** Font size of the top-left score readout under the NUP indicator (pixels). */
export const HUD_FONT_SIZE = 18;

/** Font size of the top-left `NUP` lives indicator (pixels). */
export const HUD_NUP_FONT_SIZE = 26;

/** Font size of the small center `SCORE` label (pixels). */
export const HUD_SCORE_LABEL_FONT_SIZE = 14;

/** Font size of the center score value (pixels). */
export const HUD_SCORE_VALUE_FONT_SIZE = 30;

/** Font size of the power-up indicator text (pixels). */
export const HUD_POWERUP_FONT_SIZE = 16;

/**
 * Retro HUD typography accents (asset-free — no bitmap font): bold weight,
 * letter spacing, and a crisp drop shadow evoke a chunky arcade look.
 */
export const HUD_FONT_STYLE = 'bold';
export const HUD_LETTER_SPACING = 2;
export const HUD_SHADOW_COLOR = '#000000';
export const HUD_SHADOW_OFFSET = 2;
export const HUD_SHADOW_BLUR = 0;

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

/**
 * Deep-blue "vault" backdrop: a tiled grid of embossed bevel tiles drawn once
 * at the lowest depth (light top/left edge, dark bottom/right edge over a deep
 * blue base) — contrast-preserving behind the bright retro bricks and HUD.
 */
export const VAULT_BASE_COLOR = 0x0a1556;
export const VAULT_TILE_SIZE = 40;
/** Lighten/darken amounts (0..1) for the tile's lit and shaded bevel edges. */
export const VAULT_BEVEL_LIGHT_AMOUNT = 0.14;
export const VAULT_BEVEL_DARK_AMOUNT = 0.4;
/** Bevel edge thickness (pixels) and its opacity (0..1). */
export const VAULT_BEVEL_WIDTH = 2;
export const VAULT_BEVEL_ALPHA = 0.55;

/**
 * Horizontal stripe motif shared by bricks, paddle, and power-up pickups: the
 * number of bands, how far the outer bands lighten/darken from the base
 * (0..1), and the thin dark border around each striped element.
 */
export const STRIPE_BAND_COUNT = 3;
export const STRIPE_HIGHLIGHT_AMOUNT = 0.35;
export const STRIPE_BORDER_WIDTH = 2;
/** How much to darken the base color for the stripe element's border (0..1). */
export const STRIPE_BORDER_DARKEN_AMOUNT = 0.55;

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

/**
 * Transient combo `×N` popup (presentation only — shown at the destroyed brick
 * when the applied multiplier is ≥ 2; no persistent HUD element). Font size,
 * accent color, rise distance (px) and fade duration (ms) for the rise-and-fade
 * tween. See docs/game-design.md scoring.
 */
export const COMBO_POPUP_FONT_SIZE = 22;
export const COMBO_POPUP_COLOR = toCssColor(THEME.accent);
export const COMBO_POPUP_RISE = 36;
export const COMBO_POPUP_FADE_MS = 600;

/** Power-up-collected HUD cue: toast duration (ms). */
export const POWERUP_CUE_MS = 700;

/** Ball soft-glow outer strength (WebGL postFX only; ignored on Canvas). */
export const BALL_GLOW_STRENGTH = 4;
