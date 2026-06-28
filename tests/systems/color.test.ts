import { describe, it, expect } from 'vitest';
import { toCssColor, lighten, darken } from '../../src/systems/color';

describe('toCssColor', () => {
  it('renders a 0xRRGGBB number as a zero-padded CSS hex string', () => {
    expect(toCssColor(0xff5470)).toBe('#ff5470');
    expect(toCssColor(0x000000)).toBe('#000000');
    expect(toCssColor(0x70d6ff)).toBe('#70d6ff');
  });

  it('pads short values to six digits', () => {
    expect(toCssColor(0x0000ff)).toBe('#0000ff');
    expect(toCssColor(0x00ff00)).toBe('#00ff00');
  });
});

describe('lighten', () => {
  it('returns the input color at amount 0', () => {
    expect(lighten(0x336699, 0)).toBe(0x336699);
  });

  it('returns white at amount 1', () => {
    expect(lighten(0x000000, 1)).toBe(0xffffff);
  });

  it('moves each channel toward white proportionally', () => {
    // 0x000000 lightened 50% -> round(0 + 255*0.5)=128 (0x80) per channel
    expect(lighten(0x000000, 0.5)).toBe(0x808080);
  });

  it('clamps amounts outside [0, 1]', () => {
    expect(lighten(0x123456, -1)).toBe(0x123456);
    expect(lighten(0x123456, 5)).toBe(0xffffff);
  });
});

describe('darken', () => {
  it('returns the input color at amount 0', () => {
    expect(darken(0x336699, 0)).toBe(0x336699);
  });

  it('returns black at amount 1', () => {
    expect(darken(0xffffff, 1)).toBe(0x000000);
  });

  it('moves each channel toward black proportionally', () => {
    // 0xffffff darkened 50% -> round(255*0.5)=128 (0x80) per channel
    expect(darken(0xffffff, 0.5)).toBe(0x808080);
  });
});
