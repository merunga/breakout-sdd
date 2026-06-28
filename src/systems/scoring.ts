/**
 * Pure score/lives logic (no Phaser dependency) so it is unit-tested in
 * tests/systems/. GameScene holds the authoritative state, feeds gameplay
 * events through {@link reduceGameState}, and renders/emits the result.
 */
import { BRICK_ROW_POINTS, STARTING_LIVES, TOTAL_LEVELS } from '../config';

/** Lifecycle of a single game. Terminal once `over` or `won`. */
export type GameStatus = 'playing' | 'over' | 'won';

/** The score/lives/level snapshot owned by the scene. */
export interface GameState {
  score: number;
  lives: number;
  status: GameStatus;
  /** Current level (1-based); advances on `level-cleared` until `TOTAL_LEVELS`. */
  level: number;
}

/** Gameplay events that drive score and lives transitions. */
export type GameEvent =
  | { type: 'brick-destroyed'; row: number }
  | { type: 'ball-lost' }
  | { type: 'extra-life' }
  | { type: 'level-cleared' };

/** Fresh state for a new game: score 0, full lives, playing, level 1. */
export function initialGameState(): GameState {
  return { score: 0, lives: STARTING_LIVES, status: 'playing', level: 1 };
}

/** Points awarded for destroying a brick in the given row (0-indexed, top). */
export function pointsForRow(row: number): number {
  return BRICK_ROW_POINTS[row] ?? 0;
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
    case 'brick-destroyed':
      return { ...state, score: state.score + pointsForRow(event.row) };
    case 'ball-lost': {
      const lives = state.lives - 1;
      return { ...state, lives, status: lives <= 0 ? 'over' : 'playing' };
    }
    case 'extra-life':
      return { ...state, lives: state.lives + 1 };
    case 'level-cleared':
      // Advance to the next level (carrying score and lives); only the final
      // level transitions to the terminal Victory state.
      return state.level < TOTAL_LEVELS
        ? { ...state, level: state.level + 1 }
        : { ...state, status: 'won' };
  }
}
