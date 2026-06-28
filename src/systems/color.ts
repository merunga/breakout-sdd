/**
 * Pure color helpers (no Phaser dependency) for theming and decorative
 * rendering, so they are unit-tested in tests/systems/. Colors are 0xRRGGBB
 * numbers, matching Phaser's fill/tint convention.
 */

/** Render a 0xRRGGBB color number as a zero-padded CSS hex string. */
export function toCssColor(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
}

function clamp01(amount: number): number {
  return Math.min(1, Math.max(0, amount));
}

/**
 * Lighten a 0xRRGGBB color toward white by `amount` in [0, 1] (clamped):
 * 0 returns the input, 1 returns white. Used for bevels and highlights.
 */
export function lighten(color: number, amount: number): number {
  const t = clamp01(amount);
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const lr = Math.round(r + (255 - r) * t);
  const lg = Math.round(g + (255 - g) * t);
  const lb = Math.round(b + (255 - b) * t);
  return (lr << 16) | (lg << 8) | lb;
}

/**
 * Darken a 0xRRGGBB color toward black by `amount` in [0, 1] (clamped):
 * 0 returns the input, 1 returns black. Used for inner shadows and borders.
 */
export function darken(color: number, amount: number): number {
  const t = clamp01(amount);
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const dr = Math.round(r * (1 - t));
  const dg = Math.round(g * (1 - t));
  const db = Math.round(b * (1 - t));
  return (dr << 16) | (dg << 8) | db;
}
