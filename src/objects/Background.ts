import Phaser from 'phaser';
import {
  BACKGROUND_BOTTOM_COLOR,
  BACKGROUND_GRID_ALPHA,
  BACKGROUND_GRID_COLOR,
  BACKGROUND_GRID_SPACING,
  BACKGROUND_TOP_COLOR,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
} from '../config';

/** Lowest depth so the backdrop sits behind all gameplay objects and hints. */
const BACKGROUND_DEPTH = -10;

/**
 * A static, asset-free backdrop: a subtle vertical gradient with a faint grid,
 * drawn once into a {@link Phaser.GameObjects.Graphics} at the lowest depth and
 * never redrawn per frame. Purely decorative — it carries no physics body and
 * does not affect gameplay.
 */
export class Background extends Phaser.GameObjects.Graphics {
  constructor(scene: Phaser.Scene) {
    super(scene);
    scene.add.existing(this);
    this.setDepth(BACKGROUND_DEPTH);
    this.draw();
  }

  private draw(): void {
    // Vertical gradient (top -> bottom). On the Canvas renderer this falls back
    // to a flat fill, which is still an acceptable backdrop.
    this.fillGradientStyle(
      BACKGROUND_TOP_COLOR,
      BACKGROUND_TOP_COLOR,
      BACKGROUND_BOTTOM_COLOR,
      BACKGROUND_BOTTOM_COLOR,
      1,
    );
    this.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Faint grid overlay for subtle texture.
    this.lineStyle(1, BACKGROUND_GRID_COLOR, BACKGROUND_GRID_ALPHA);
    for (
      let x = BACKGROUND_GRID_SPACING;
      x < CANVAS_WIDTH;
      x += BACKGROUND_GRID_SPACING
    ) {
      this.lineBetween(x, 0, x, CANVAS_HEIGHT);
    }
    for (
      let y = BACKGROUND_GRID_SPACING;
      y < CANVAS_HEIGHT;
      y += BACKGROUND_GRID_SPACING
    ) {
      this.lineBetween(0, y, CANVAS_WIDTH, y);
    }
  }
}
