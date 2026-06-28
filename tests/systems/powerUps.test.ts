import { describe, it, expect } from 'vitest';
import {
  assignBrickPowerUps,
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

describe('assignBrickPowerUps', () => {
  it('returns exactly one assignment per brick', () => {
    const result = assignBrickPowerUps(
      5,
      seqRng([0.9, 0.9, 0.9, 0.9, 0.9]),
      0.25,
      TYPES,
    );
    expect(result).toHaveLength(5);
  });

  it('assigns a type only where the chance-gate value is below the chance', () => {
    // Per brick decidePowerUpDrop consumes: one rng() for the gate, then (on a
    // drop) one rng() for the type. Brick 0 drops (gate 0.1 -> type 0.0=W);
    // brick 1 drops nothing (gate 0.9); brick 2 drops (gate 0.0 -> type 0.5=M).
    const result = assignBrickPowerUps(
      3,
      seqRng([0.1, 0.0, 0.9, 0.0, 0.5]),
      0.25,
      TYPES,
    );
    expect(result).toEqual(['wide-paddle', null, 'multiball']);
  });

  it('assigns nothing to every brick when no gate value clears the chance', () => {
    const result = assignBrickPowerUps(
      4,
      seqRng([0.5, 0.6, 0.7, 0.8]),
      0.25,
      TYPES,
    );
    expect(result).toEqual([null, null, null, null]);
  });

  it('respects weighted type selection on a drop', () => {
    // total weight 4; gate 0.0 drops, type value 0.76 -> r=3.04 -> multiball.
    const result = assignBrickPowerUps(1, seqRng([0.0, 0.76]), 0.25, WEIGHTED);
    expect(result).toEqual(['multiball']);
  });

  it('returns an empty array for an empty grid', () => {
    expect(assignBrickPowerUps(0, seqRng([]), 0.25, TYPES)).toEqual([]);
  });
});
