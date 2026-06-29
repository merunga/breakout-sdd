import { describe, it, expect } from 'vitest';
import {
  AUDIO_MASTER_GAIN,
  AUDIO_MUSIC_GAIN,
  AUDIO_MUTE_KEY,
  AUDIO_MUTE_STORAGE_KEY,
  AUDIO_SFX_GAIN,
  BACKGROUND_COLOR,
  BALL_COLOR,
  BALL_RADIUS,
  BRICK_HEIGHT,
  BRICK_ROW_COLORS,
  BRICK_WIDTH,
  HIGH_SCORES_MAX,
  HIGH_SCORES_STORAGE_KEY,
  INITIALS_LENGTH,
  PADDLE_COLOR,
  PADDLE_HEIGHT,
  PADDLE_WIDTH,
  THEME,
  WIDE_PADDLE_WIDTH,
} from '../src/config';
import { toCssColor } from '../src/systems/color';

/**
 * Regression lock for the visual-polish change: presentation work must not move
 * any constant that defines an Arcade physics body or collision geometry.
 */
describe('physics-affecting constants are unchanged by visual polish', () => {
  it('keeps brick body dimensions', () => {
    expect(BRICK_WIDTH).toBe(72);
    expect(BRICK_HEIGHT).toBe(24);
  });

  it('keeps paddle body dimensions (normal and wide)', () => {
    expect(PADDLE_WIDTH).toBe(100);
    expect(WIDE_PADDLE_WIDTH).toBe(168);
    expect(PADDLE_HEIGHT).toBe(16);
  });

  it('keeps the ball radius', () => {
    expect(BALL_RADIUS).toBe(8);
  });
});

describe('theme derivation', () => {
  it('derives entity and background colors from THEME', () => {
    expect(BACKGROUND_COLOR).toBe(toCssColor(THEME.background));
    expect(PADDLE_COLOR).toBe(THEME.paddle);
    expect(BALL_COLOR).toBe(THEME.ball);
    expect(BRICK_ROW_COLORS).toBe(THEME.brickRows);
  });

  it('keeps eight visually distinct brick rows', () => {
    expect(BRICK_ROW_COLORS).toHaveLength(8);
    expect(new Set(BRICK_ROW_COLORS).size).toBe(8);
  });
});

describe('high-score constants', () => {
  it('defines the namespaced storage key, table size, and initials length', () => {
    expect(HIGH_SCORES_STORAGE_KEY).toBe('spec-breaker:highscores');
    expect(HIGH_SCORES_MAX).toBe(5);
    expect(INITIALS_LENGTH).toBe(3);
  });
});

describe('audio constants', () => {
  it('defines the namespaced mute storage key and toggle key', () => {
    expect(AUDIO_MUTE_STORAGE_KEY).toBe('spec-breaker:audio-muted');
    expect(AUDIO_MUTE_KEY).toBe('M');
  });

  it('keeps every audio bus gain within a non-clipping (0..1] range', () => {
    for (const gain of [AUDIO_MASTER_GAIN, AUDIO_SFX_GAIN, AUDIO_MUSIC_GAIN]) {
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThanOrEqual(1);
    }
    // Music sits under the effects.
    expect(AUDIO_MUSIC_GAIN).toBeLessThan(AUDIO_SFX_GAIN);
  });
});
