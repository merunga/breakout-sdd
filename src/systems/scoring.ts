/**
 * Pure score/lives logic (no Phaser dependency) so it is unit-tested in
 * tests/systems/. GameScene holds the authoritative state, feeds gameplay
 * events through {@link reduceGameState}, and renders/emits the result.
 */
import {
  BRICK_ROW_POINTS,
  COMBO_MULTIPLIER_MAX,
  LIVES_BONUS_PER_LIFE,
  STARTING_LIVES,
  TOTAL_LEVELS,
} from '../config';

/** Lifecycle of a single game. Terminal once `over` or `won`. */
export type GameStatus = 'playing' | 'over' | 'won';

/** The score/lives/level snapshot owned by the scene. */
export interface GameState {
  score: number;
  lives: number;
  status: GameStatus;
  /** Current level (1-based); advances on `level-cleared` until `TOTAL_LEVELS`. */
  level: number;
  /**
   * Current combo: the number of bricks destroyed in one uninterrupted run
   * between paddle bounces. Drives the scoring multiplier; resets to 0 on
   * `paddle-hit`, `ball-lost`, and `level-cleared`.
   */
  combo: number;
}

/** Gameplay events that drive score and lives transitions. */
export type GameEvent =
  | { type: 'brick-destroyed'; row: number }
  | { type: 'paddle-hit' }
  | { type: 'ball-lost' }
  | { type: 'extra-life' }
  | { type: 'level-cleared' };

/** Fresh state for a new game: score 0, full lives, playing, level 1, no combo. */
export function initialGameState(): GameState {
  return {
    score: 0,
    lives: STARTING_LIVES,
    status: 'playing',
    level: 1,
    combo: 0,
  };
}

/** Points awarded for destroying a brick in the given row (0-indexed, top). */
export function pointsForRow(row: number): number {
  return BRICK_ROW_POINTS[row] ?? 0;
}

/**
 * Scoring multiplier for a given combo count: `min(combo, COMBO_MULTIPLIER_MAX)`.
 * The combo counter may keep climbing while the applied multiplier plateaus at
 * the cap. Pure so the curve is unit-testable in isolation (mirrors
 * {@link pointsForRow}).
 */
export function comboMultiplier(combo: number): number {
  return Math.min(combo, COMBO_MULTIPLIER_MAX);
}

/**
 * Compute the next game state from the current state and a gameplay event.
 * Pure: returns a new object and never mutates `state`. Once the game is
 * terminal (`over`/`won`), further events are ignored so the first terminal
 * transition wins.
 */
export function reduceGameState(state: GameState, event: GameEvent): GameState {
  if (state.status !== 'playing') {
    return state;
  }

  switch (event.type) {
    case 'brick-destroyed': {
      // Increment the combo first, then award points at the resulting
      // multiplier (1st brick ×1, 2nd ×2, … capped at COMBO_MULTIPLIER_MAX).
      const combo = state.combo + 1;
      return {
        ...state,
        combo,
        score: state.score + pointsForRow(event.row) * comboMultiplier(combo),
      };
    }
    case 'paddle-hit':
      // A real paddle bounce interrupts the run: reset the combo only.
      return { ...state, combo: 0 };
    case 'ball-lost': {
      const lives = state.lives - 1;
      return {
        ...state,
        lives,
        combo: 0,
        status: lives <= 0 ? 'over' : 'playing',
      };
    }
    case 'extra-life':
      return { ...state, lives: state.lives + 1 };
    case 'level-cleared':
      // Advance to the next level (carrying score and lives), resetting the
      // combo. Only the final level transitions to the terminal Victory state,
      // which also awards the lives-remaining bonus (once).
      return state.level < TOTAL_LEVELS
        ? { ...state, level: state.level + 1, combo: 0 }
        : {
            ...state,
            status: 'won',
            combo: 0,
            score: state.score + state.lives * LIVES_BONUS_PER_LIFE,
          };
  }
}
