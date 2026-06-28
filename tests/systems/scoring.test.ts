import { describe, it, expect } from 'vitest';
import {
  pointsForRow,
  initialGameState,
  reduceGameState,
  type GameState,
} from '../../src/systems/scoring';
import { BRICK_ROW_POINTS, STARTING_LIVES } from '../../src/config';

describe('pointsForRow', () => {
  it('awards 50/40/30/20/10 from the top row down', () => {
    expect(pointsForRow(0)).toBe(50);
    expect(pointsForRow(1)).toBe(40);
    expect(pointsForRow(2)).toBe(30);
    expect(pointsForRow(3)).toBe(20);
    expect(pointsForRow(4)).toBe(10);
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

describe('initialGameState', () => {
  it('starts at score 0, full lives, and playing', () => {
    expect(initialGameState()).toEqual({
      score: 0,
      lives: STARTING_LIVES,
      status: 'playing',
    });
  });
});

describe('reduceGameState', () => {
  it('accumulates score across brick-destroyed events', () => {
    let state = initialGameState();
    state = reduceGameState(state, { type: 'brick-destroyed', row: 0 });
    state = reduceGameState(state, { type: 'brick-destroyed', row: 2 });
    state = reduceGameState(state, { type: 'brick-destroyed', row: 4 });
    expect(state.score).toBe(90);
    expect(state.status).toBe('playing');
  });

  it('decrements lives on ball-lost while lives remain', () => {
    const state = reduceGameState(initialGameState(), { type: 'ball-lost' });
    expect(state.lives).toBe(STARTING_LIVES - 1);
    expect(state.status).toBe('playing');
  });

  it('transitions to over when the last life is lost', () => {
    let state: GameState = { score: 120, lives: 1, status: 'playing' };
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
    const over = { score: 80, lives: 0, status: 'over' as const };
    expect(reduceGameState(over, { type: 'extra-life' })).toEqual(over);
  });

  it('transitions to won on level-cleared', () => {
    const state = reduceGameState(
      { score: 300, lives: 2, status: 'playing' },
      { type: 'level-cleared' },
    );
    expect(state.status).toBe('won');
    expect(state.score).toBe(300);
  });

  it('ignores further events once the game is over', () => {
    const over = { score: 50, lives: 0, status: 'over' as const };
    expect(reduceGameState(over, { type: 'brick-destroyed', row: 0 })).toEqual(
      over,
    );
    expect(reduceGameState(over, { type: 'ball-lost' })).toEqual(over);
    expect(reduceGameState(over, { type: 'level-cleared' })).toEqual(over);
  });

  it('ignores further events once the game is won', () => {
    const won = { score: 500, lives: 3, status: 'won' as const };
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
    });
  });
});
