/**
 * Pure brick-grid layout and ball-speed logic (no Phaser dependency) so it is
 * unit-tested in tests/systems/. The BrickGrid object renders the descriptors;
 * GameScene applies the speed ramp. Per-level presence and hit points come from
 * the level data (see ./levels); this layer only places and colors the bricks.
 */
import type { CellSpec } from './levels';

/** Layout inputs for building a centered brick grid from a level's cells. */
export interface BrickGridLayout {
  /**
   * Bounding-box column count used for horizontal centering (typically
   * `BRICK_COLS`). The grid is centered as if this many columns wide, so empty
   * cells leave gaps without shifting the remaining bricks.
   */
  cols: number;
  brickWidth: number;
  brickHeight: number;
  gap: number;
  topOffset: number;
  canvasWidth: number;
  /** Row colors, top to bottom; indexed by row. */
  colors: readonly number[];
  /**
   * Row-major grid: `null` is an empty cell, a {@link CellSpec} a present brick
   * carrying its hit points.
   */
  cells: readonly (CellSpec | null)[][];
}

/** A single brick's placement, color, and durability. `x`/`y` are centers. */
export interface BrickDescriptor {
  col: number;
  row: number;
  x: number;
  y: number;
  color: number;
  /** Hit points the brick starts with (1 for normal, 2 for hard). */
  hitPoints: number;
}

/**
 * Build the brick descriptors for a grid centered horizontally in the canvas.
 * Iterates the `cells` grid, emitting one descriptor per present cell with its
 * hit points; each row is colored from `colors[row]`. Bricks are spaced by
 * `brickWidth + gap` and centered as if `cols` wide, so empty cells leave gaps.
 */
export function buildBrickGrid(layout: BrickGridLayout): BrickDescriptor[] {
  const {
    cols,
    brickWidth,
    brickHeight,
    gap,
    topOffset,
    canvasWidth,
    colors,
    cells,
  } = layout;

  const gridWidth = cols * brickWidth + (cols - 1) * gap;
  const leftMargin = (canvasWidth - gridWidth) / 2;

  const bricks: BrickDescriptor[] = [];
  for (let row = 0; row < cells.length; row++) {
    const rowCells = cells[row];
    for (let col = 0; col < rowCells.length; col++) {
      const cell = rowCells[col];
      if (!cell) {
        continue;
      }
      bricks.push({
        col,
        row,
        x: leftMargin + col * (brickWidth + gap) + brickWidth / 2,
        y: topOffset + row * (brickHeight + gap) + brickHeight / 2,
        color: colors[row],
        hitPoints: cell.hitPoints,
      });
    }
  }
  return bricks;
}

/**
 * Increase a ball speed by a fractional increment, capped at `max`.
 * Used when a full brick row is cleared.
 */
export function nextBallSpeed(
  current: number,
  increment: number,
  max: number,
): number {
  return Math.min(current * (1 + increment), max);
}
