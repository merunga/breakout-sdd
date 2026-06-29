import { describe, it, expect } from 'vitest';
import { buildBrickGrid, nextBallSpeed } from '../../src/systems/brickGrid';

const COLORS = [0x111111, 0x222222, 0x333333, 0x444444, 0x555555];

const layout = {
  cols: 8,
  rows: 5,
  brickWidth: 72,
  brickHeight: 24,
  gap: 8,
  topOffset: 60,
  canvasWidth: 800,
  colors: COLORS,
};

describe('buildBrickGrid', () => {
  it('creates cols x rows bricks', () => {
    const bricks = buildBrickGrid(layout);
    expect(bricks).toHaveLength(layout.cols * layout.rows);
  });

  it('assigns each brick its row color', () => {
    const bricks = buildBrickGrid(layout);
    for (const brick of bricks) {
      expect(brick.color).toBe(COLORS[brick.row]);
    }
  });

  it('covers every (col, row) cell exactly once', () => {
    const bricks = buildBrickGrid(layout);
    const cells = new Set(bricks.map((b) => `${b.col},${b.row}`));
    expect(cells.size).toBe(layout.cols * layout.rows);
  });

  it('centers the grid horizontally with equal side margins', () => {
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

  it('places later rows below earlier rows', () => {
    const bricks = buildBrickGrid(layout);
    const col0 = bricks
      .filter((b) => b.col === 0)
      .sort((a, b) => a.row - b.row);
    for (let i = 1; i < col0.length; i++) {
      expect(col0[i].y).toBeGreaterThan(col0[i - 1].y);
    }
  });

  it('gives every brick at least one hit point', () => {
    const bricks = buildBrickGrid(layout);
    for (const brick of bricks) {
      expect(brick.hitPoints).toBeGreaterThanOrEqual(1);
    }
  });

  it('gives hard-row bricks 2 hit points and others 1', () => {
    const bricks = buildBrickGrid({ ...layout, hardRows: [0] });
    for (const brick of bricks) {
      expect(brick.hitPoints).toBe(brick.row === 0 ? 2 : 1);
    }
  });

  it('defaults all bricks to 1 hit point when no hard rows are given', () => {
    const bricks = buildBrickGrid(layout);
    for (const brick of bricks) {
      expect(brick.hitPoints).toBe(1);
    }
  });

  it('assigns hit points deterministically for the same layout', () => {
    const a = buildBrickGrid({ ...layout, hardRows: [0] });
    const b = buildBrickGrid({ ...layout, hardRows: [0] });
    expect(a.map((brick) => brick.hitPoints)).toEqual(
      b.map((brick) => brick.hitPoints),
    );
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
