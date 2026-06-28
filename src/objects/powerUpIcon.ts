import Phaser from 'phaser';
import type { PowerUpType } from '../config';

/**
 * Draw an asset-free, per-type power-up icon into `graphics`, centered on the
 * graphics origin (0, 0) within a `size × size` box, filled with `color`:
 *
 * - `wide-paddle` → a short wide horizontal bar (evokes the widened paddle).
 * - `multiball`   → a small cluster of dots (evokes the extra balls).
 * - `laser`       → a thin vertical bolt (evokes the fired bolt).
 * - `slow-ball`   → a ring outline (evokes a single dampened ball).
 * - `sticky`      → an upward "cup" half-disc (evokes catching the ball).
 * - `extra-life`  → a plus/cross (evokes +1 life).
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
  switch (type) {
    case 'wide-paddle': {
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
    case 'laser': {
      // A thin vertical bolt with rounded ends.
      const barWidth = size / 4;
      graphics.fillRoundedRect(
        -barWidth / 2,
        -half,
        barWidth,
        size,
        barWidth / 2,
      );
      return;
    }
    case 'slow-ball': {
      // A ring outline (a single ball, drawn hollow to read as "slow").
      const lineWidth = Math.max(1, size / 6);
      graphics.lineStyle(lineWidth, color, 1);
      graphics.strokeCircle(0, 0, half - lineWidth / 2);
      return;
    }
    case 'sticky': {
      // An upward-opening cup (bottom half-disc) — the paddle catching a ball.
      graphics.slice(0, 0, half, 0, Math.PI, false);
      graphics.fillPath();
      return;
    }
    case 'extra-life': {
      // A plus/cross: a horizontal bar crossed by a vertical bar.
      const arm = size / 3;
      graphics.fillRect(-half, -arm / 2, size, arm);
      graphics.fillRect(-arm / 2, -half, arm, size);
      return;
    }
    case 'multiball':
    default: {
      // Three dots — two on top, one centered below.
      const r = size / 5;
      graphics.fillCircle(-half + r, -half + r, r);
      graphics.fillCircle(half - r, -half + r, r);
      graphics.fillCircle(0, half - r, r);
      return;
    }
  }
}
