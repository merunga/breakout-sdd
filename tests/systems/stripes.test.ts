import { describe, it, expect } from 'vitest';
import { stripeBands } from '../../src/systems/stripes';
import { lighten, darken } from '../../src/systems/color';

describe('stripeBands', () => {
  it('returns exactly `count` bands', () => {
    expect(stripeBands(0x336699, 3, 0.35)).toHaveLength(3);
    expect(stripeBands(0x336699, 5, 0.35)).toHaveLength(5);
  });

  it('returns the base color unchanged for a single band', () => {
    expect(stripeBands(0x336699, 1, 0.5)).toEqual([0x336699]);
  });

  it('orders bands from lighter (top) to darker (bottom) around the base', () => {
    // base 0x808080, amount 0.5 -> top lightened 50%, middle base, bottom darkened 50%
    expect(stripeBands(0x808080, 3, 0.5)).toEqual([
      0xc0c0c0, 0x808080, 0x404040,
    ]);
  });

  it('keeps the middle band equal to the base for odd counts', () => {
    const bands = stripeBands(0x3bd96b, 5, 0.4);
    expect(bands[2]).toBe(0x3bd96b);
  });

  it('lightens the top band and darkens the bottom band relative to the base', () => {
    const base = 0xff3b54;
    const amount = 0.3;
    const bands = stripeBands(base, 2, amount);
    expect(bands[0]).toBe(lighten(base, amount));
    expect(bands[1]).toBe(darken(base, amount));
  });
});
