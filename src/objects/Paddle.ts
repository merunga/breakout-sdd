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
import { drawStripeMotif } from './stripeRender';

/**
 * The player paddle: a horizontally-moving, asset-free rectangle clamped to the
 * canvas, rendered with the shared horizontal stripe motif.
 *
 * It is a {@link Phaser.GameObjects.Container} (like {@link PowerUp}) so the
 * decorative stripe geometry moves and scales as one with the body. Movement is
 * driven by the scene, which calls {@link moveWithKeyboard}
 * (framerate-independent) and {@link moveToPointer}; both keep the paddle fully
 * inside the canvas. The decorative stripe never feeds the Arcade body size.
 */
export class Paddle extends Phaser.GameObjects.Container {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly decor: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    super(scene, CANVAS_WIDTH / 2, PADDLE_Y);

    this.decor = scene.add.graphics();
    drawStripeMotif(this.decor, PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_COLOR);
    this.add(this.decor);
    this.setSize(PADDLE_WIDTH, PADDLE_HEIGHT);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setSize(PADDLE_WIDTH, PADDLE_HEIGHT, true);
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
   * syncing the Arcade body and decorative stripe, and re-clamping the center so
   * the full paddle stays on screen.
   */
  setWide(wide: boolean): void {
    const width = wide ? WIDE_PADDLE_WIDTH : PADDLE_WIDTH;
    drawStripeMotif(this.decor, width, PADDLE_HEIGHT, PADDLE_COLOR);
    this.setSize(width, PADDLE_HEIGHT);
    this.body.setSize(width, PADDLE_HEIGHT, true);
    this.x = this.clampX(this.x);
  }

  /** World Y of the paddle's top edge, where laser bolts spawn. */
  get topY(): number {
    return this.y - this.height / 2;
  }
}
