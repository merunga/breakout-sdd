/**
 * Pure stripe-motif helper (no Phaser dependency) so it is unit-tested in
 * tests/systems/. Derives the horizontal stripe bands that unify the retro
 * look across bricks, paddle, and power-up pickups. Colors are 0xRRGGBB
 * numbers, matching Phaser's fill/tint convention.
 */
import { darken, lighten } from './color';

/**
 * Build `count` horizontal stripe bands for a base color, ordered top to
 * bottom: the top band is lightened toward white, the bottom band is darkened
 * toward black, and the middle stays at (or near) the base. `amount` in [0, 1]
 * is the maximum lighten/darken applied to the outermost bands.
 *
 * - `count <= 1` returns a single band equal to the base color.
 * - For larger counts the lighten/darken factor ramps linearly from `+amount`
 *   (top) through `0` (center) to `-amount` (bottom).
 */
export function stripeBands(
  baseColor: number,
  count: number,
  amount: number,
): number[] {
  if (count <= 1) {
    return [baseColor];
  }
  const bands: number[] = [];
  for (let i = 0; i < count; i++) {
    // t: +amount at the top band (i=0), -amount at the bottom (i=count-1).
    const t = amount * (1 - (2 * i) / (count - 1));
    if (t > 0) {
      bands.push(lighten(baseColor, t));
    } else if (t < 0) {
      bands.push(darken(baseColor, -t));
    } else {
      bands.push(baseColor);
    }
  }
  return bands;
}
