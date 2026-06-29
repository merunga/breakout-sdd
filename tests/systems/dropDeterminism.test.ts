import { describe, it, expect } from 'vitest';
import { assignBrickPowerUps } from '../../src/systems/powerUps';
import { POWERUP_DROP_CHANCE, POWERUP_TYPES } from '../../src/config';

/** Deterministic seeded PRNG so two runs replay the identical sequence. */
function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    // xorshift32
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0xffffffff;
  };
}

/**
 * The visual-polish change must not alter power-up drop determinism: the set of
 * bricks that drop, and what they drop, is decided purely by the gameplay RNG
 * sequence at grid construction. Replaying the same sequence yields the same
 * assignment, independent of any visual randomness elsewhere.
 */
describe('power-up drop determinism', () => {
  it('produces identical assignments for the same RNG sequence', () => {
    const brickCount = 40; // 8 cols x 5 rows
    const a = assignBrickPowerUps(
      brickCount,
      seededRng(12345),
      POWERUP_DROP_CHANCE,
      POWERUP_TYPES,
    );
    const b = assignBrickPowerUps(
      brickCount,
      seededRng(12345),
      POWERUP_DROP_CHANCE,
      POWERUP_TYPES,
    );
    expect(a).toEqual(b);
    expect(a).toHaveLength(brickCount);
  });

  it('diverges for different seeds (the sequence actually drives the result)', () => {
    const brickCount = 40;
    const a = assignBrickPowerUps(
      brickCount,
      seededRng(1),
      POWERUP_DROP_CHANCE,
      POWERUP_TYPES,
    );
    const b = assignBrickPowerUps(
      brickCount,
      seededRng(999999),
      POWERUP_DROP_CHANCE,
      POWERUP_TYPES,
    );
    expect(a).not.toEqual(b);
  });
});
