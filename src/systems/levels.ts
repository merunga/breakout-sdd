/**
 * Pure level data and helpers (no Phaser dependency) so they are unit-tested in
 * tests/systems/. Levels are authored as compact per-row templates and parsed
 * into an HP-aware `cells` grid that {@link buildBrickGrid} renders. GameScene
 * loads a level via {@link getLevel} and sets the ball's start speed from
 * {@link levelStartSpeed}.
 */
import {
  BALL_SPEED,
  BALL_SPEED_MAX,
  BRICK_COLS,
  BRICK_ROWS,
  LEVEL_BALL_SPEED_STEP,
  MULTIBALL_LEVEL,
  type PowerUpType,
} from '../config';

/** A single present brick in a level layout. */
export interface CellSpec {
  /** Hit points the brick starts with (1 normal, 2 hard). */
  hitPoints: number;
}

/** A level: a row-major grid of cells plus optional tuning. */
export interface LevelLayout {
  /** Row-major grid; `null` is an empty cell, a {@link CellSpec} a present brick. */
  cells: readonly (CellSpec | null)[][];
  /** Optional explicit starting ball speed; otherwise {@link levelStartSpeed}. */
  ballSpeed?: number;
  /** Power-ups guaranteed to be hidden somewhere in this level. */
  guaranteedPowerUps?: readonly PowerUpType[];
}

/**
 * Parse per-row templates into a `cells` grid: `.` or space is an empty cell,
 * a digit `1`-`9` is a present brick whose hit points equal the digit.
 */
export function parseLevel(rows: readonly string[]): (CellSpec | null)[][] {
  return rows.map((row) =>
    [...row].map((ch) => {
      if (ch === '.' || ch === ' ') {
        return null;
      }
      const hitPoints = Number.parseInt(ch, 10);
      return { hitPoints };
    }),
  );
}

/** Count the present bricks with 2 or more hit points (the "hard" bricks). */
export function hardBrickCount(layout: LevelLayout): number {
  let count = 0;
  for (const row of layout.cells) {
    for (const cell of row) {
      if (cell && cell.hitPoints >= 2) {
        count++;
      }
    }
  }
  return count;
}

/**
 * A layout is valid when all rows share one width within `BRICK_COLS`, the
 * height is within `BRICK_ROWS`, every present cell has at least one hit point,
 * and at least one brick is present.
 */
export function isValidLevel(layout: LevelLayout): boolean {
  const { cells } = layout;
  if (cells.length === 0 || cells.length > BRICK_ROWS) {
    return false;
  }
  const width = cells[0].length;
  if (width === 0 || width > BRICK_COLS) {
    return false;
  }
  let present = 0;
  for (const row of cells) {
    if (row.length !== width) {
      return false;
    }
    for (const cell of row) {
      if (cell) {
        if (cell.hitPoints < 1) {
          return false;
        }
        present++;
      }
    }
  }
  return present > 0;
}

/**
 * The ball's starting speed for a level: `BALL_SPEED` at level 1, stepping up by
 * `LEVEL_BALL_SPEED_STEP` per level, clamped to `BALL_SPEED_MAX`.
 */
export function levelStartSpeed(level: number): number {
  return Math.min(
    BALL_SPEED + (level - 1) * LEVEL_BALL_SPEED_STEP,
    BALL_SPEED_MAX,
  );
}

/** Per-row templates for the 10 levels (escalating density and hard bricks). */
const LEVEL_TEMPLATES: readonly string[][] = [
  // 1 — gentle: three full rows, no hard bricks.
  ['11111111', '11111111', '11111111'],
  // 2 — four full rows, still soft (guaranteed multiball lives here).
  ['11111111', '11111111', '11111111', '11111111'],
  // 3 — five rows, a hard top row appears.
  ['22222222', '11111111', '11111111', '11111111', '11111111'],
  // 4 — hard top row, perforated body (still five rows).
  ['22222222', '1.1111.1', '11111111', '1.1111.1', '11111111'],
  // 5 — six rows: hard top + alternating hard band.
  ['22222222', '2.2.2.2.', '11111111', '11111111', '11111111', '11111111'],
  // 6 — six rows: two hard rows.
  ['22222222', '22222222', '11111111', '11111111', '11111111', '11111111'],
  // 7 — seven rows: two hard rows, perforated body.
  [
    '22222222',
    '22222222',
    '1.1111.1',
    '11111111',
    '1.1111.1',
    '11111111',
    '11111111',
  ],
  // 8 — seven rows: three hard rows.
  [
    '22222222',
    '22222222',
    '22222222',
    '11111111',
    '11111111',
    '11111111',
    '11111111',
  ],
  // 9 — eight rows: three hard rows plus an alternating hard band.
  [
    '22222222',
    '22222222',
    '22222222',
    '2.2.2.2.',
    '11111111',
    '11111111',
    '11111111',
    '11111111',
  ],
  // 10 — eight rows: four hard rows, a wall.
  [
    '22222222',
    '22222222',
    '22222222',
    '22222222',
    '11111111',
    '11111111',
    '11111111',
    '11111111',
  ],
];

/** The 10 level layouts, in play order. */
export const LEVELS: readonly LevelLayout[] = LEVEL_TEMPLATES.map(
  (template, index) => {
    const level = index + 1;
    const layout: LevelLayout = { cells: parseLevel(template) };
    if (level === MULTIBALL_LEVEL) {
      return { ...layout, guaranteedPowerUps: ['multiball'] };
    }
    return layout;
  },
);

/** Return the layout for a 1-based level number. */
export function getLevel(level: number): LevelLayout {
  return LEVELS[level - 1];
}
