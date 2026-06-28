import { describe, it, expect } from 'vitest';
import { buildBrickGrid, nextBallSpeed } from '../../src/systems/brickGrid';
import type { CellSpec } from '../../src/systems/levels';

const COLORS = [0x111111, 0x222222, 0x333333, 0x444444, 0x555555];

/** A full rows x cols grid of present bricks, each with `hitPoints`. */
function fullCells(
  rows: number,
  cols: number,
  hitPoints = 1,
): (CellSpec | null)[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ hitPoints })),
  );
}

const layout = {
  cols: 8,
  brickWidth: 72,
  brickHeight: 24,
  gap: 8,
  topOffset: 60,
  canvasWidth: 800,
  colors: COLORS,
  cells: fullCells(5, 8),
};

describe('buildBrickGrid', () => {
  it('creates one brick per present cell', () => {
    const bricks = buildBrickGrid(layout);
    expect(bricks).toHaveLength(40);
  });

  it('skips empty cells', () => {
    const cells = fullCells(2, 8);
    cells[0][0] = null;
    cells[1][7] = null;
    const bricks = buildBrickGrid({ ...layout, cells });
    expect(bricks).toHaveLength(16 - 2);
    expect(bricks.some((b) => b.col === 0 && b.row === 0)).toBe(false);
    expect(bricks.some((b) => b.col === 7 && b.row === 1)).toBe(false);
  });

  it('assigns each brick its row color', () => {
    const bricks = buildBrickGrid(layout);
    for (const brick of bricks) {
      expect(brick.color).toBe(COLORS[brick.row]);
    }
  });

  it('carries each cell’s hit points onto its brick', () => {
    const cells = fullCells(5, 8);
    cells[0] = cells[0].map(() => ({ hitPoints: 2 }));
    const bricks = buildBrickGrid({ ...layout, cells });
    for (const brick of bricks) {
      expect(brick.hitPoints).toBe(brick.row === 0 ? 2 : 1);
    }
  });

  it('gives every brick at least one hit point', () => {
    const bricks = buildBrickGrid(layout);
    for (const brick of bricks) {
      expect(brick.hitPoints).toBeGreaterThanOrEqual(1);
    }
  });

  it('centers the grid horizontally within the cols-wide bounding box', () => {
    const bricks = buildBrickGrid(layout);
    const xs = bricks.map((b) => b.x);
    const minLeft = Math.min(...xs) - layout.brickWidth / 2;
    const maxRight = Math.max(...xs) + layout.brickWidth / 2;
    expect(minLeft).toBeCloseTo(layout.canvasWidth - maxRight, 5);
  });

  it('does not overlap bricks (spacing equals width + gap)', () => {
    const bricks = buildBrickGrid(layout);
    const row0 = bricks
      .filter((b) => b.row === 0)
      .sort((a, b) => a.col - b.col);
    for (let i = 1; i < row0.length; i++) {
      expect(row0[i].x - row0[i - 1].x).toBeCloseTo(
        layout.brickWidth + layout.gap,
        5,
      );
    }
  });

  it('keeps centering fixed regardless of which cells are present', () => {
    // A perforated grid still centers as if `cols` wide: a brick in column 0
    // sits at the same x whether or not its neighbors exist.
    const full = buildBrickGrid(layout);
    const perforated = fullCells(5, 8);
    perforated[0][1] = null;
    perforated[0][2] = null;
    const sparse = buildBrickGrid({ ...layout, cells: perforated });
    const fullCol0 = full.find((b) => b.col === 0 && b.row === 0);
    const sparseCol0 = sparse.find((b) => b.col === 0 && b.row === 0);
    expect(sparseCol0?.x).toBeCloseTo(fullCol0?.x ?? -1, 5);
  });

  it('places later rows below earlier rows', () => {
    const bricks = buildBrickGrid(layout);
    const col0 = bricks
      .filter((b) => b.col === 0)
      .sort((a, b) => a.row - b.row);
    for (let i = 1; i < col0.length; i++) {
      expect(col0[i].y).toBeGreaterThan(col0[i - 1].y);
    }
  });
});

describe('nextBallSpeed', () => {
  it('increases the speed by the increment fraction', () => {
    expect(nextBallSpeed(300, 0.05, 450)).toBeCloseTo(315, 5);
  });

  it('caps the speed at the maximum', () => {
    expect(nextBallSpeed(440, 0.05, 450)).toBe(450);
  });

  it('never exceeds the cap even when already at it', () => {
    expect(nextBallSpeed(450, 0.05, 450)).toBe(450);
  });
});
