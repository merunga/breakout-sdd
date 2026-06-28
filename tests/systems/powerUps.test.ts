import { describe, it, expect } from 'vitest';
import {
  decidePowerUpDrop,
  selectPowerUpType,
} from '../../src/systems/powerUps';
import type { PowerUpDescriptor } from '../../src/config';

/** Deterministic RNG that returns the queued values in order, then 0. */
function seqRng(values: number[]): () => number {
  let i = 0;
  return () => values[i++] ?? 0;
}

const TYPES: readonly PowerUpDescriptor[] = [
  { type: 'wide-paddle', weight: 1, color: 0x000001, glyph: 'W' },
  { type: 'multiball', weight: 1, color: 0x000002, glyph: 'M' },
];

const WEIGHTED: readonly PowerUpDescriptor[] = [
  { type: 'wide-paddle', weight: 3, color: 0x000001, glyph: 'W' },
  { type: 'multiball', weight: 1, color: 0x000002, glyph: 'M' },
];

describe('decidePowerUpDrop', () => {
  it('drops a power-up when the random value is below the chance', () => {
    // First rng() (0.1) < chance (0.25) -> drop; second rng() selects the type.
    const result = decidePowerUpDrop(seqRng([0.1, 0.0]), 0.25, TYPES);
    expect(result).toBe('wide-paddle');
  });

  it('drops nothing when the random value is at or above the chance', () => {
    expect(decidePowerUpDrop(seqRng([0.25]), 0.25, TYPES)).toBeNull();
    expect(decidePowerUpDrop(seqRng([0.9]), 0.25, TYPES)).toBeNull();
  });
});

describe('selectPowerUpType', () => {
  it('selects the first type for values in its weight bucket', () => {
    expect(selectPowerUpType(seqRng([0.0]), TYPES)).toBe('wide-paddle');
    expect(selectPowerUpType(seqRng([0.49]), TYPES)).toBe('wide-paddle');
  });

  it('selects the second type once past the first bucket boundary', () => {
    // r = 0.5 * 2 = 1.0; first cumulative weight is 1 (1 < 1 is false) -> second.
    expect(selectPowerUpType(seqRng([0.5]), TYPES)).toBe('multiball');
    expect(selectPowerUpType(seqRng([0.99]), TYPES)).toBe('multiball');
  });

  it('respects unequal weights (3:1 favors the first type)', () => {
    // total weight 4; r < 3 -> first, r >= 3 -> second.
    expect(selectPowerUpType(seqRng([0.74]), WEIGHTED)).toBe('wide-paddle'); // r=2.96
    expect(selectPowerUpType(seqRng([0.76]), WEIGHTED)).toBe('multiball'); // r=3.04
  });

  it('falls back to the last type at the very top of the range', () => {
    // rng() === 1 -> target === totalWeight, so no bucket strictly contains it.
    expect(selectPowerUpType(seqRng([1]), TYPES)).toBe('multiball');
  });
});
