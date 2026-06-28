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
}

/** A single brick's placement and color. `x`/`y` are center coordinates. */
export interface BrickDescriptor {
  col: number;
  row: number;
  x: number;
  y: number;
  color: number;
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
  } = layout;

  const gridWidth = cols * brickWidth + (cols - 1) * gap;
  const leftMargin = (canvasWidth - gridWidth) / 2;

  const bricks: BrickDescriptor[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      bricks.push({
        col,
        row,
        x: leftMargin + col * (brickWidth + gap) + brickWidth / 2,
        y: topOffset + row * (brickHeight + gap) + brickHeight / 2,
        color: colors[row],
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
