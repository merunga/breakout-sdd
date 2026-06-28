import Phaser from 'phaser';
import {
  STRIPE_BAND_COUNT,
  STRIPE_BORDER_DARKEN_AMOUNT,
  STRIPE_BORDER_WIDTH,
  STRIPE_HIGHLIGHT_AMOUNT,
} from '../config';
import { darken } from '../systems/color';
import { stripeBands } from '../systems/stripes';

/**
 * Draw the shared horizontal stripe motif for a `width × height` element into
 * `graphics`, centered on the graphics origin (0, 0): lighter top band through
 * darker bottom band (bands from the pure {@link stripeBands}) plus a thin dark
 * border. Purely decorative — callers position the graphics over the element's
 * physics body, which is unaffected.
 */
export function drawStripeMotif(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  baseColor: number,
): void {
  graphics.clear();
  const bands = stripeBands(
    baseColor,
    STRIPE_BAND_COUNT,
    STRIPE_HIGHLIGHT_AMOUNT,
  );
  const left = -width / 2;
  const top = -height / 2;
  const bandHeight = height / bands.length;
  bands.forEach((color, i) => {
    graphics.fillStyle(color, 1);
    // Extend the final band to the exact bottom edge to avoid sub-pixel gaps.
    const h = i === bands.length - 1 ? height - bandHeight * i : bandHeight;
    graphics.fillRect(left, top + bandHeight * i, width, h);
  });
  graphics.lineStyle(
    STRIPE_BORDER_WIDTH,
    darken(baseColor, STRIPE_BORDER_DARKEN_AMOUNT),
    1,
  );
  graphics.strokeRect(left, top, width, height);
}
