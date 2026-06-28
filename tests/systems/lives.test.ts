import { describe, it, expect } from 'vitest';
import { formatLives } from '../../src/systems/lives';

describe('formatLives', () => {
  it('repeats the glyph once per life', () => {
    expect(formatLives(3, '♥')).toBe('♥♥♥');
    expect(formatLives(1, '♥')).toBe('♥');
  });

  it('returns an empty string at zero lives', () => {
    expect(formatLives(0, '♥')).toBe('');
  });

  it('never returns glyphs for negative counts', () => {
    expect(formatLives(-2, '♥')).toBe('');
  });

  it('floors fractional counts', () => {
    expect(formatLives(2.9, '♥')).toBe('♥♥');
  });
});
