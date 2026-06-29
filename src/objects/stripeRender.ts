import Phaser from 'phaser';
import {
  STRIPE_BAND_COUNT,
  STRIPE_BORDER_DARKEN_AMOUNT,
  STRIPE_BORDER_WIDTH,
  STRIPE_HIGHLIGHT_AMOUNT,
} from '../config';
import { darken, lighten } from '../systems/color';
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

/**
 * Draw the armored treatment for an undamaged hard brick into `graphics`,
 * centered on its origin (0, 0): a heavy double border plus four corner rivets,
 * so a 2-HP brick reads as tougher than a normal one before any hit. Purely
 * decorative — drawn over the brick's base fill; the physics body is unchanged.
 */
export function drawBrickArmor(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  baseColor: number,
): void {
  graphics.clear();
  const left = -width / 2;
  const top = -height / 2;
  const inset = 3;
  // Heavy outer border plus an inset inner border for a plated look.
  graphics.lineStyle(2, darken(baseColor, 0.55), 1);
  graphics.strokeRect(left, top, width, height);
  graphics.lineStyle(1, lighten(baseColor, 0.35), 0.9);
  graphics.strokeRect(
    left + inset,
    top + inset,
    width - inset * 2,
    height - inset * 2,
  );
  // Corner rivets.
  const rivet = 1.6;
  const rivetColor = lighten(baseColor, 0.5);
  const offset = inset + 1.5;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      graphics.fillStyle(rivetColor, 1);
      graphics.fillCircle(
        sx * (width / 2 - offset),
        sy * (height / 2 - offset),
        rivet,
      );
    }
  }
}

/**
 * Draw the damaged treatment for a hard brick that survived a hit into
 * `graphics`, centered on its origin (0, 0): a darkening wash plus a couple of
 * crack lines, so a chipped brick reads clearly on any row color. Purely
 * decorative; the physics body is unchanged.
 */
export function drawBrickDamage(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  baseColor: number,
): void {
  graphics.clear();
  const left = -width / 2;
  const top = -height / 2;
  // Darkening wash so the brick looks weakened regardless of row color.
  graphics.fillStyle(0x000000, 0.35);
  graphics.fillRect(left, top, width, height);
  // Crack lines: a dark fracture with a thin light highlight beside it.
  graphics.lineStyle(1.5, darken(baseColor, 0.7), 0.9);
  graphics.beginPath();
  graphics.moveTo(left + width * 0.2, top);
  graphics.lineTo(left + width * 0.45, top + height * 0.55);
  graphics.lineTo(left + width * 0.35, top + height);
  graphics.strokePath();
  graphics.lineStyle(1.5, darken(baseColor, 0.7), 0.9);
  graphics.beginPath();
  graphics.moveTo(left + width * 0.7, top + height);
  graphics.lineTo(left + width * 0.6, top + height * 0.45);
  graphics.strokePath();
}
