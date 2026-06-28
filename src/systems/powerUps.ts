/**
 * Pure power-up drop logic (no Phaser dependency) so it is unit-tested in
 * tests/systems/. GameScene supplies the random source (Math.random) and turns
 * a returned type into a falling PowerUp entity.
 */
import type { PowerUpDescriptor, PowerUpType } from '../config';

/**
 * Pick a power-up type by weighted random selection. `rng` returns a value in
 * [0, 1); it is scaled by the total weight and mapped to the cumulative
 * buckets. The last type is returned as a safe fallback for rng() values at
 * the very top of the range.
 */
export function selectPowerUpType(
  rng: () => number,
  types: readonly PowerUpDescriptor[],
): PowerUpType {
  const totalWeight = types.reduce((sum, t) => sum + t.weight, 0);
  const target = rng() * totalWeight;

  let cumulative = 0;
  for (const descriptor of types) {
    cumulative += descriptor.weight;
    if (target < cumulative) {
      return descriptor.type;
    }
  }
  return types[types.length - 1].type;
}

/**
 * Decide whether a destroyed brick drops a power-up and, if so, which type.
 * Consumes one `rng()` call for the drop chance and (when a drop occurs) one
 * more for the weighted type selection. Returns `null` when nothing drops.
 */
export function decidePowerUpDrop(
  rng: () => number,
  chance: number,
  types: readonly PowerUpDescriptor[],
): PowerUpType | null {
  if (rng() >= chance) {
    return null;
  }
  return selectPowerUpType(rng, types);
}

/**
 * Assign power-ups across a grid of `brickCount` bricks at construction time by
 * running {@link decidePowerUpDrop} once per brick. Returns an array aligned to
 * the brick order: each entry is the power-up type that brick hides, or `null`
 * if it hides none. Same probability and weighted selection as a destruction-
 * time drop — only the timing differs — so it stays pure and unit-testable with
 * an injected `rng`.
 */
export function assignBrickPowerUps(
  brickCount: number,
  rng: () => number,
  chance: number,
  types: readonly PowerUpDescriptor[],
): (PowerUpType | null)[] {
  const assignments: (PowerUpType | null)[] = [];
  for (let i = 0; i < brickCount; i++) {
    assignments.push(decidePowerUpDrop(rng, chance, types));
  }
  return assignments;
}
