import { describe, it, expect } from 'vitest';
import {
  assignBrickPowerUps,
  capPowerUpType,
  capTotalPowerUps,
  decidePowerUpDrop,
  eligiblePowerUpTypes,
  ensurePreferredPowerUp,
  maxPowerUpsForLevel,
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

const WITH_EXTRA_LIFE: readonly PowerUpDescriptor[] = [
  { type: 'wide-paddle', weight: 1, color: 0x000001, glyph: 'W' },
  { type: 'multiball', weight: 1, color: 0x000002, glyph: 'M' },
  { type: 'extra-life', weight: 1, color: 0x000003, glyph: '+' },
];

describe('eligiblePowerUpTypes', () => {
  it('excludes extra-life below the minimum level', () => {
    const result = eligiblePowerUpTypes(WITH_EXTRA_LIFE, 2, 3);
    expect(result.map((t) => t.type)).toEqual(['wide-paddle', 'multiball']);
  });

  it('includes extra-life at or above the minimum level', () => {
    const result = eligiblePowerUpTypes(WITH_EXTRA_LIFE, 3, 3);
    expect(result.map((t) => t.type)).toEqual([
      'wide-paddle',
      'multiball',
      'extra-life',
    ]);
  });

  it('leaves a pool without extra-life unchanged', () => {
    expect(eligiblePowerUpTypes(TYPES, 1, 3).map((t) => t.type)).toEqual([
      'wide-paddle',
      'multiball',
    ]);
  });
});

describe('capPowerUpType', () => {
  it('keeps at most `max` of a type and nulls the rest', () => {
    const assignments = [
      'extra-life',
      'multiball',
      'extra-life',
      'extra-life',
    ] as const;
    expect(capPowerUpType([...assignments], 'extra-life', 1)).toEqual([
      'extra-life',
      'multiball',
      null,
      null,
    ]);
  });

  it('does not touch other types', () => {
    const assignments = ['wide-paddle', null, 'multiball'] as const;
    expect(capPowerUpType([...assignments], 'extra-life', 1)).toEqual([
      'wide-paddle',
      null,
      'multiball',
    ]);
  });

  it('allows up to `max` occurrences', () => {
    const assignments = ['extra-life', 'extra-life', 'extra-life'] as const;
    expect(capPowerUpType([...assignments], 'extra-life', 2)).toEqual([
      'extra-life',
      'extra-life',
      null,
    ]);
  });
});

describe('maxPowerUpsForLevel', () => {
  it('starts at the base for level 1', () => {
    expect(maxPowerUpsForLevel(1, 2, 1.2)).toBe(2);
  });

  it('grows by the step per level, rounded to an integer', () => {
    expect(maxPowerUpsForLevel(2, 2, 1.2)).toBe(3); // round(3.2)
    expect(maxPowerUpsForLevel(3, 2, 1.2)).toBe(4); // round(4.4)
    expect(maxPowerUpsForLevel(4, 2, 1.2)).toBe(6); // round(5.6)
    expect(maxPowerUpsForLevel(5, 2, 1.2)).toBe(7); // round(6.8)
    expect(maxPowerUpsForLevel(10, 2, 1.2)).toBe(13); // round(12.8)
  });
});

describe('capTotalPowerUps', () => {
  it('leaves the list unchanged when within budget', () => {
    const assignments = ['multiball', null, 'wide-paddle'] as const;
    expect(capTotalPowerUps([...assignments], 3, seqRng([]))).toEqual([
      'multiball',
      null,
      'wide-paddle',
    ]);
  });

  it('trims to `max` non-null entries (random selection), nulling the rest', () => {
    const assignments = [
      'multiball',
      'wide-paddle',
      'laser',
      'sticky',
    ] as const;
    // rng 0,0 keeps the first two present indices (0 and 1).
    const result = capTotalPowerUps([...assignments], 2, seqRng([0, 0]));
    expect(result).toEqual(['multiball', 'wide-paddle', null, null]);
    expect(result.filter((a) => a !== null)).toHaveLength(2);
  });

  it('keeps a subset of the original power-ups only', () => {
    const assignments = ['multiball', 'laser', 'sticky'] as const;
    const result = capTotalPowerUps([...assignments], 1, seqRng([0.99]));
    const kept = result.filter((a) => a !== null);
    expect(kept).toHaveLength(1);
    expect(assignments).toContain(kept[0]);
  });
});

describe('ensurePreferredPowerUp', () => {
  const PREFERRED = ['multiball', 'laser'] as const;

  it('is a no-op when a preferred type is already present', () => {
    const assignments = ['wide-paddle', 'multiball', null] as const;
    expect(
      ensurePreferredPowerUp([...assignments], PREFERRED, seqRng([])),
    ).toEqual(['wide-paddle', 'multiball', null]);
  });

  it('is a no-op when no power-ups are present', () => {
    const assignments = [null, null] as const;
    expect(
      ensurePreferredPowerUp([...assignments], PREFERRED, seqRng([])),
    ).toEqual([null, null]);
  });

  it('converts one present power-up to a preferred type, keeping the count', () => {
    const assignments = ['wide-paddle', null, 'sticky'] as const;
    // rng 0,0 -> first present slot (index 0), first preferred type (multiball).
    const result = ensurePreferredPowerUp(
      [...assignments],
      PREFERRED,
      seqRng([0, 0]),
    );
    expect(result).toEqual(['multiball', null, 'sticky']);
    expect(result.filter((a) => a !== null)).toHaveLength(2);
    expect(result.some((a) => a === 'multiball' || a === 'laser')).toBe(true);
  });
});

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
