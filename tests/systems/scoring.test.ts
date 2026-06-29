import { describe, it, expect } from 'vitest';
import {
  pointsForRow,
  comboMultiplier,
  initialGameState,
  reduceGameState,
  type GameState,
} from '../../src/systems/scoring';
import {
  BRICK_ROW_POINTS,
  STARTING_LIVES,
  TOTAL_LEVELS,
  COMBO_MULTIPLIER_MAX,
  LIVES_BONUS_PER_LIFE,
} from '../../src/config';

describe('pointsForRow', () => {
  it('awards (BRICK_ROWS - row) * 10 from the top row down', () => {
    expect(pointsForRow(0)).toBe(80);
    expect(pointsForRow(1)).toBe(70);
    expect(pointsForRow(2)).toBe(60);
    expect(pointsForRow(3)).toBe(50);
    expect(pointsForRow(4)).toBe(40);
    expect(pointsForRow(5)).toBe(30);
    expect(pointsForRow(6)).toBe(20);
    expect(pointsForRow(7)).toBe(10);
  });

  it('matches the configured per-row points table', () => {
    BRICK_ROW_POINTS.forEach((points, row) => {
      expect(pointsForRow(row)).toBe(points);
    });
  });

  it('awards no points for a row outside the grid', () => {
    expect(pointsForRow(99)).toBe(0);
  });
});

describe('comboMultiplier', () => {
  it('returns the combo count up to the cap', () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(2)).toBe(2);
    expect(comboMultiplier(COMBO_MULTIPLIER_MAX)).toBe(COMBO_MULTIPLIER_MAX);
  });

  it('plateaus at COMBO_MULTIPLIER_MAX for higher combos', () => {
    expect(comboMultiplier(COMBO_MULTIPLIER_MAX + 1)).toBe(
      COMBO_MULTIPLIER_MAX,
    );
    expect(comboMultiplier(COMBO_MULTIPLIER_MAX + 50)).toBe(
      COMBO_MULTIPLIER_MAX,
    );
  });
});

describe('initialGameState', () => {
  it('starts at score 0, full lives, playing, level 1, and combo 0', () => {
    expect(initialGameState()).toEqual({
      score: 0,
      lives: STARTING_LIVES,
      status: 'playing',
      level: 1,
      combo: 0,
    });
  });
});

describe('reduceGameState', () => {
  it('accumulates score with the combo multiplier across brick-destroyed events', () => {
    let state = initialGameState();
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    state = reduceGameState(state, { type: 'brick-destroyed', row: 2 });
    state = reduceGameState(state, { type: 'brick-destroyed', row: 4 });
    // 80×1 + 60×2 + 40×3 = 80 + 120 + 120 = 320
    expect(state.score).toBe(320);
    expect(state.combo).toBe(3);
    expect(state.status).toBe('playing');
  });

  it('caps the applied multiplier at COMBO_MULTIPLIER_MAX', () => {
    let state = initialGameState();
    // Destroy COMBO_MULTIPLIER_MAX + 2 bricks all in row 7 (10 points each).
    const hits = COMBO_MULTIPLIER_MAX + 2;
    for (let i = 0; i < hits; i++) {
      state = reduceGameState(state, { type: 'brick-destroyed', row: 7 });
    }
    // Sum of min(i, MAX) for i = 1..hits, times 10 points.
    let expectedMultiplierSum = 0;
    for (let i = 1; i <= hits; i++) {
      expectedMultiplierSum += Math.min(i, COMBO_MULTIPLIER_MAX);
    }
    expect(state.score).toBe(expectedMultiplierSum * 10);
    expect(state.combo).toBe(hits);
  });

  it('resets the combo on paddle-hit without changing score or lives', () => {
    let state = initialGameState();
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    const scoreBefore = state.score;
    state = reduceGameState(state, { type: 'paddle-hit' });
    expect(state.combo).toBe(0);
    expect(state.score).toBe(scoreBefore);
    expect(state.lives).toBe(STARTING_LIVES);
    // Next destruction scores at ×1 again.
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    expect(state.score).toBe(scoreBefore + 80);
    expect(state.combo).toBe(1);
  });

  it('resets the combo on ball-lost in addition to losing a life', () => {
    let state = initialGameState();
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    state = reduceGameState(state, { type: 'ball-lost' });
    expect(state.combo).toBe(0);
    expect(state.lives).toBe(STARTING_LIVES - 1);
  });

  it('resets the combo on level-cleared when advancing', () => {
    let state: GameState = {
      score: 100,
      lives: 2,
      status: 'playing',
      level: 1,
      combo: 4,
    };
    state = reduceGameState(state, { type: 'level-cleared' });
    expect(state.combo).toBe(0);
    expect(state.level).toBe(2);
  });

  it('adds a lives-remaining bonus exactly once on the final-level win', () => {
    const state = reduceGameState(
      {
        score: 300,
        lives: 2,
        status: 'playing',
        level: TOTAL_LEVELS,
        combo: 3,
      },
      { type: 'level-cleared' },
    );
    expect(state.status).toBe('won');
    expect(state.score).toBe(300 + 2 * LIVES_BONUS_PER_LIFE);
    expect(state.combo).toBe(0);
  });

  it('awards no lives bonus on game over', () => {
    const state = reduceGameState(
      { score: 200, lives: 1, status: 'playing', level: 5, combo: 2 },
      { type: 'ball-lost' },
    );
    expect(state.status).toBe('over');
    expect(state.score).toBe(200); // no bonus on losing
  });

  it('decrements lives on ball-lost while lives remain', () => {
    const state = reduceGameState(initialGameState(), { type: 'ball-lost' });
    expect(state.lives).toBe(STARTING_LIVES - 1);
    expect(state.status).toBe('playing');
  });

  it('transitions to over when the last life is lost', () => {
    let state: GameState = {
      score: 120,
      lives: 1,
      status: 'playing',
      level: 1,
      combo: 0,
    };
    state = reduceGameState(state, { type: 'ball-lost' });
    expect(state.lives).toBe(0);
    expect(state.status).toBe('over');
    expect(state.score).toBe(120);
  });

  it('adds a life on extra-life while playing', () => {
    const state = reduceGameState(initialGameState(), { type: 'extra-life' });
    expect(state.lives).toBe(STARTING_LIVES + 1);
    expect(state.status).toBe('playing');
    expect(state.score).toBe(0);
  });

  it('ignores extra-life once the game is over', () => {
    const over = {
      score: 80,
      lives: 0,
      status: 'over' as const,
      level: 3,
      combo: 0,
    };
    expect(reduceGameState(over, { type: 'extra-life' })).toEqual(over);
  });

  it('advances to the next level on level-cleared below the final level', () => {
    const state = reduceGameState(
      { score: 300, lives: 2, status: 'playing', level: 1, combo: 0 },
      { type: 'level-cleared' },
    );
    expect(state.level).toBe(2);
    expect(state.status).toBe('playing');
    expect(state.score).toBe(300);
    expect(state.lives).toBe(2);
  });

  it('transitions to won on level-cleared at the final level (with lives bonus)', () => {
    const state = reduceGameState(
      {
        score: 300,
        lives: 2,
        status: 'playing',
        level: TOTAL_LEVELS,
        combo: 0,
      },
      { type: 'level-cleared' },
    );
    expect(state.status).toBe('won');
    expect(state.level).toBe(TOTAL_LEVELS);
    expect(state.score).toBe(300 + 2 * LIVES_BONUS_PER_LIFE);
  });

  it('ignores further events once the game is over', () => {
    const over = {
      score: 50,
      lives: 0,
      status: 'over' as const,
      level: 4,
      combo: 0,
    };
    expect(reduceGameState(over, { type: 'brick-destroyed', row: 0 })).toEqual(
      over,
    );
    expect(reduceGameState(over, { type: 'ball-lost' })).toEqual(over);
    expect(reduceGameState(over, { type: 'level-cleared' })).toEqual(over);
  });

  it('ignores further events once the game is won', () => {
    const won = {
      score: 500,
      lives: 3,
      status: 'won' as const,
      level: TOTAL_LEVELS,
      combo: 0,
    };
    expect(reduceGameState(won, { type: 'brick-destroyed', row: 0 })).toEqual(
      won,
    );
    expect(reduceGameState(won, { type: 'ball-lost' })).toEqual(won);
  });

  it('does not mutate the input state', () => {
    const state = initialGameState();
    reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    expect(state).toEqual({
      score: 0,
      lives: STARTING_LIVES,
      status: 'playing',
      level: 1,
      combo: 0,
    });
  });
});
