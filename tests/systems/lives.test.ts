import { describe, it, expect } from 'vitest';
import { formatLives, formatLivesIndicator } from '../../src/systems/lives';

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

describe('formatLivesIndicator', () => {
  it('renders the lives count as an arcade NUP indicator', () => {
    expect(formatLivesIndicator(3)).toBe('3UP');
    expect(formatLivesIndicator(1)).toBe('1UP');
  });

  it('shows 0UP at zero or negative lives', () => {
    expect(formatLivesIndicator(0)).toBe('0UP');
    expect(formatLivesIndicator(-2)).toBe('0UP');
  });

  it('floors fractional counts', () => {
    expect(formatLivesIndicator(2.9)).toBe('2UP');
  });
});
