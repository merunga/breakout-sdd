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

/**
 * The power-up types eligible to drop at a given level. The extra-life power-up
 * is gated to later levels: for `level < extraLifeMinLevel` it is removed from
 * the pool entirely, so it can never be assigned in early levels. All other
 * types (and extra-life from `extraLifeMinLevel` onward) pass through unchanged.
 */
export function eligiblePowerUpTypes(
  types: readonly PowerUpDescriptor[],
  level: number,
  extraLifeMinLevel: number,
): PowerUpDescriptor[] {
  if (level >= extraLifeMinLevel) {
    return [...types];
  }
  return types.filter((t) => t.type !== 'extra-life');
}

/**
 * Cap how many times a power-up `type` may appear in an assignment list: the
 * first `max` occurrences are kept and any further ones become `null` (the
 * brick hides nothing). Other entries are untouched. Used to limit extra-life
 * to at most one per level while keeping the rest of the drop logic intact.
 */
export function capPowerUpType(
  assignments: (PowerUpType | null)[],
  type: PowerUpType,
  max: number,
): (PowerUpType | null)[] {
  let seen = 0;
  return assignments.map((assignment) => {
    if (assignment !== type) {
      return assignment;
    }
    seen += 1;
    return seen <= max ? assignment : null;
  });
}

/**
 * The maximum number of power-ups a level may hide (across all types): `base`
 * for level 1, growing by `step` per subsequent level, rounded to an integer.
 * It is an upper bound only — the caller still rolls drops by chance.
 */
export function maxPowerUpsForLevel(
  level: number,
  base: number,
  step: number,
): number {
  return Math.round(base + (level - 1) * step);
}

/**
 * Cap the total number of assigned power-ups at `max`, keeping a random subset
 * (so the survivors are not biased toward any region of the grid) and turning
 * the rest into `null`. A no-op when the count is already within budget.
 * `rng` returns a value in [0, 1); only consumed when trimming is needed.
 */
export function capTotalPowerUps(
  assignments: (PowerUpType | null)[],
  max: number,
  rng: () => number,
): (PowerUpType | null)[] {
  const present: number[] = [];
  assignments.forEach((assignment, i) => {
    if (assignment !== null) {
      present.push(i);
    }
  });
  if (present.length <= max) {
    return [...assignments];
  }
  // Partial Fisher–Yates: shuffle the first `max` of the present indices and
  // keep exactly those, so the kept set is an unbiased random subset.
  const keep = new Set<number>();
  for (let k = 0; k < max; k++) {
    const j = k + Math.floor(rng() * (present.length - k));
    [present[k], present[j]] = [present[j], present[k]];
    keep.add(present[k]);
  }
  return assignments.map((assignment, i) => (keep.has(i) ? assignment : null));
}

/**
 * Guarantee that a level which hides any power-ups offers at least one of the
 * `preferred` ("offensive") types. If power-ups are present but none is
 * preferred, convert one present assignment (chosen via `rng`) to a preferred
 * type (also chosen via `rng`) — keeping the total count unchanged. A no-op when
 * no power-ups are present or a preferred type is already there.
 */
export function ensurePreferredPowerUp(
  assignments: (PowerUpType | null)[],
  preferred: readonly PowerUpType[],
  rng: () => number,
): (PowerUpType | null)[] {
  const present: number[] = [];
  let hasPreferred = false;
  assignments.forEach((assignment, i) => {
    if (assignment !== null) {
      present.push(i);
      if (preferred.includes(assignment)) {
        hasPreferred = true;
      }
    }
  });
  if (present.length === 0 || hasPreferred) {
    return [...assignments];
  }
  const slot = present[Math.floor(rng() * present.length)];
  const type = preferred[Math.floor(rng() * preferred.length)];
  const result = [...assignments];
  result[slot] = type;
  return result;
}
