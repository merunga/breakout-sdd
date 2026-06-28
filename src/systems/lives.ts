/**
 * Pure HUD formatting helper (no Phaser dependency) so it is unit-tested in
 * tests/systems/. Turns a lives count into a row of glyph icons for the HUD.
 */

/**
 * Format a lives count as repeated glyph icons (e.g. 3, '♥' -> '♥♥♥').
 * Negative counts yield an empty string; fractional counts are floored.
 */
export function formatLives(lives: number, glyph: string): string {
  const count = Math.max(0, Math.floor(lives));
  return glyph.repeat(count);
}

/**
 * Format a lives count as an arcade-style `NUP` indicator (e.g. 3 -> '3UP').
 * Negative counts clamp to 0; fractional counts are floored.
 */
export function formatLivesIndicator(lives: number): string {
  const count = Math.max(0, Math.floor(lives));
  return `${count}UP`;
}
