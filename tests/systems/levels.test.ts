import { describe, it, expect } from 'vitest';
import {
  LEVELS,
  getLevel,
  parseLevel,
  isValidLevel,
  levelStartSpeed,
  hardBrickCount,
} from '../../src/systems/levels';
import {
  BALL_SPEED,
  BALL_SPEED_MAX,
  BRICK_COLS,
  BRICK_ROWS,
  MULTIBALL_LEVEL,
  TOTAL_LEVELS,
} from '../../src/config';

describe('parseLevel', () => {
  it('turns "." and spaces into empty cells', () => {
    const cells = parseLevel(['.. ..']);
    expect(cells).toHaveLength(1);
    expect(cells[0]).toEqual([null, null, null, null, null]);
  });

  it('turns a digit into a present cell whose hitPoints equal the digit', () => {
    const cells = parseLevel(['1.2']);
    expect(cells[0][0]).toEqual({ hitPoints: 1 });
    expect(cells[0][1]).toBeNull();
    expect(cells[0][2]).toEqual({ hitPoints: 2 });
  });

  it('parses multiple rows preserving width', () => {
    const cells = parseLevel(['11', '2.']);
    expect(cells).toHaveLength(2);
    expect(cells[0]).toEqual([{ hitPoints: 1 }, { hitPoints: 1 }]);
    expect(cells[1]).toEqual([{ hitPoints: 2 }, null]);
  });
});

describe('LEVELS data', () => {
  it('defines exactly TOTAL_LEVELS levels', () => {
    expect(LEVELS).toHaveLength(TOTAL_LEVELS);
  });

  it('getLevel returns the 1-based level', () => {
    expect(getLevel(1)).toBe(LEVELS[0]);
    expect(getLevel(TOTAL_LEVELS)).toBe(LEVELS[TOTAL_LEVELS - 1]);
  });

  it('every shipped level is valid', () => {
    for (const level of LEVELS) {
      expect(isValidLevel(level)).toBe(true);
    }
  });
});

describe('isValidLevel', () => {
  it('rejects a layout with no present bricks', () => {
    expect(isValidLevel({ cells: parseLevel(['...', '...']) })).toBe(false);
  });

  it('rejects rows of differing width', () => {
    expect(isValidLevel({ cells: [[{ hitPoints: 1 }], []] })).toBe(false);
  });

  it('rejects a layout wider than BRICK_COLS', () => {
    const tooWide = parseLevel(['1'.repeat(BRICK_COLS + 1)]);
    expect(isValidLevel({ cells: tooWide })).toBe(false);
  });

  it('rejects a layout taller than BRICK_ROWS', () => {
    const tooTall = parseLevel(Array(BRICK_ROWS + 1).fill('1'));
    expect(isValidLevel({ cells: tooTall })).toBe(false);
  });

  it('rejects a present cell with hitPoints below 1', () => {
    expect(isValidLevel({ cells: [[{ hitPoints: 0 }]] })).toBe(false);
  });
});

describe('difficulty curve', () => {
  it('does not decrease hard-brick count across the sequence', () => {
    const counts = LEVELS.map(hardBrickCount);
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1]);
    }
  });

  it('makes the final level harder than the first', () => {
    expect(hardBrickCount(LEVELS[TOTAL_LEVELS - 1])).toBeGreaterThan(
      hardBrickCount(LEVELS[0]),
    );
  });
});

describe('levelStartSpeed', () => {
  it('returns the base ball speed for level 1', () => {
    expect(levelStartSpeed(1)).toBe(BALL_SPEED);
  });

  it('increases (never decreases) each level', () => {
    for (let level = 2; level <= TOTAL_LEVELS; level++) {
      expect(levelStartSpeed(level)).toBeGreaterThanOrEqual(
        levelStartSpeed(level - 1),
      );
    }
  });

  it('clamps to BALL_SPEED_MAX', () => {
    expect(levelStartSpeed(1000)).toBe(BALL_SPEED_MAX);
  });
});

describe('guaranteed multiball', () => {
  it('guarantees a multiball at the designated level', () => {
    expect(getLevel(MULTIBALL_LEVEL).guaranteedPowerUps).toContain('multiball');
  });

  it('does not make level 1 depend on a guaranteed power-up', () => {
    expect(getLevel(1).guaranteedPowerUps ?? []).toHaveLength(0);
  });
});
