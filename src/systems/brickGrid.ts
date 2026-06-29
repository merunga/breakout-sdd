/**
 * Pure brick-grid layout and ball-speed logic (no Phaser dependency) so it is
 * unit-tested in tests/systems/. The BrickGrid object renders the descriptors;
 * GameScene applies the speed ramp.
 */

/** Layout inputs for building a centered brick grid. */
export interface BrickGridLayout {
  cols: number;
  rows: number;
  brickWidth: number;
  brickHeight: number;
  gap: number;
  topOffset: number;
  canvasWidth: number;
  /** Row colors, top to bottom; indexed by row. */
  colors: readonly number[];
  /**
   * Row indices whose bricks are hard (2 HP). Bricks in any other row default
   * to 1 HP. Omit (or leave empty) for an all-single-hit grid.
   */
  hardRows?: readonly number[];
}

/** A single brick's placement, color, and durability. `x`/`y` are centers. */
export interface BrickDescriptor {
  col: number;
  row: number;
  x: number;
  y: number;
  color: number;
  /** Hit points the brick starts with (1 for normal, 2 for hard rows). */
  hitPoints: number;
}

/**
 * Build the brick descriptors for a grid centered horizontally in the canvas.
 * Each row is colored from `colors[row]`; bricks are spaced by `brickWidth + gap`.
 */
export function buildBrickGrid(layout: BrickGridLayout): BrickDescriptor[] {
  const {
    cols,
    rows,
    brickWidth,
    brickHeight,
    gap,
    topOffset,
    canvasWidth,
    colors,
    hardRows = [],
  } = layout;

  const gridWidth = cols * brickWidth + (cols - 1) * gap;
  const leftMargin = (canvasWidth - gridWidth) / 2;
  const hard = new Set(hardRows);

  const bricks: BrickDescriptor[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      bricks.push({
        col,
        row,
        x: leftMargin + col * (brickWidth + gap) + brickWidth / 2,
        y: topOffset + row * (brickHeight + gap) + brickHeight / 2,
        color: colors[row],
        hitPoints: hard.has(row) ? 2 : 1,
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
