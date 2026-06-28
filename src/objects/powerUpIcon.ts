import Phaser from 'phaser';
import type { PowerUpType } from '../config';

/**
 * Draw an asset-free, per-type power-up icon into `graphics`, centered on the
 * graphics origin (0, 0) within a `size × size` box, filled with `color`:
 *
 * - `wide-paddle` → a short wide horizontal bar (evokes the widened paddle).
 * - `multiball`   → a small cluster of dots (evokes the extra balls).
 *
 * Purely decorative — used by both the on-brick hint and the falling pickup so
 * they share one visual. Carries no physics and changes no power-up behavior.
 */
export function drawPowerUpIcon(
  graphics: Phaser.GameObjects.Graphics,
  type: PowerUpType,
  color: number,
  size: number,
): void {
  graphics.fillStyle(color, 1);
  const half = size / 2;
  if (type === 'wide-paddle') {
    // A short wide horizontal bar with rounded ends.
    const barHeight = size / 3;
    graphics.fillRoundedRect(
      -half,
      -barHeight / 2,
      size,
      barHeight,
      barHeight / 2,
    );
    return;
  }
  // multiball: three dots — two on top, one centered below.
  const r = size / 5;
  graphics.fillCircle(-half + r, -half + r, r);
  graphics.fillCircle(half - r, -half + r, r);
  graphics.fillCircle(0, half - r, r);
}
