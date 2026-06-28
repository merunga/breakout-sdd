import Phaser from 'phaser';
import {
  CANVAS_WIDTH,
  PADDLE_COLOR,
  PADDLE_HEIGHT,
  PADDLE_SPEED,
  PADDLE_WIDTH,
  PADDLE_Y,
  WIDE_PADDLE_WIDTH,
} from '../config';
import { clamp } from '../systems/clamp';

/**
 * The player paddle: a horizontally-moving rectangle clamped to the canvas.
 *
 * Rendering uses a generated rectangle (no image asset). Movement is driven by
 * the scene, which calls {@link moveWithKeyboard} (framerate-independent) and
 * {@link moveToPointer}; both keep the paddle fully inside the canvas.
 */
export class Paddle extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: Phaser.Scene) {
    super(
      scene,
      CANVAS_WIDTH / 2,
      PADDLE_Y,
      PADDLE_WIDTH,
      PADDLE_HEIGHT,
      PADDLE_COLOR,
    );
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setImmovable(true);
    this.body.setAllowGravity(false);
  }

  /** Minimum/maximum X for the paddle center so its full width stays on screen. */
  private clampX(x: number): number {
    const half = this.width / 2;
    return clamp(x, half, CANVAS_WIDTH - half);
  }

  /** Move via keyboard at PADDLE_SPEED, scaled by the frame delta (ms). */
  moveWithKeyboard(direction: -1 | 0 | 1, deltaMs: number): void {
    if (direction === 0) {
      return;
    }
    const next = this.x + direction * PADDLE_SPEED * (deltaMs / 1000);
    this.x = this.clampX(next);
  }

  /** Move the paddle center toward a pointer X position, clamped to bounds. */
  moveToPointer(pointerX: number): void {
    this.x = this.clampX(pointerX);
  }

  /**
   * Resize the paddle to its wide or normal width (the wide-paddle power-up),
   * syncing the Arcade body and re-clamping the center so the full paddle stays
   * on screen.
   */
  setWide(wide: boolean): void {
    const width = wide ? WIDE_PADDLE_WIDTH : PADDLE_WIDTH;
    this.setSize(width, PADDLE_HEIGHT);
    this.body.setSize(width, PADDLE_HEIGHT, true);
    this.x = this.clampX(this.x);
  }
}
