import Phaser from 'phaser';
import {
  POWERUP_FALL_SPEED,
  POWERUP_HEIGHT,
  POWERUP_ICON_SIZE,
  POWERUP_WIDTH,
  THEME,
  type PowerUpDescriptor,
  type PowerUpType,
} from '../config';
import { drawPowerUpIcon } from './powerUpIcon';
import { drawStripeMotif } from './stripeRender';

/**
 * A falling power-up pickup: a generated (asset-free) striped capsule with a
 * per-type icon, rendered as a {@link Phaser.GameObjects.Container} with an
 * Arcade body. It spawns at a destroyed brick and falls straight down at
 * {@link POWERUP_FALL_SPEED}; the scene catches it with a paddle collider and
 * removes it (or removes it when it exits the bottom edge).
 */
export class PowerUp extends Phaser.GameObjects.Container {
  declare body: Phaser.Physics.Arcade.Body;

  /** The power-up effect this pickup grants when caught. */
  readonly powerUpType: PowerUpType;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    descriptor: PowerUpDescriptor,
  ) {
    super(scene, x, y);
    this.powerUpType = descriptor.type;

    // Striped capsule in the power-up's accent color (visual only — the body is
    // sized in startFalling()), consistent with the shared stripe motif, with
    // the per-type icon drawn dark on top for contrast.
    const capsule = scene.add.graphics();
    drawStripeMotif(capsule, POWERUP_WIDTH, POWERUP_HEIGHT, descriptor.color);
    const icon = scene.add.graphics();
    drawPowerUpIcon(icon, descriptor.type, THEME.background, POWERUP_ICON_SIZE);
    this.add([capsule, icon]);

    scene.add.existing(this);
    scene.physics.add.existing(this);
  }

  /**
   * Configure the Arcade body and start falling. Must be called after the
   * scene adds this power-up to its physics group, because `Group.add()` resets
   * the body's velocity.
   */
  startFalling(): void {
    this.body.setAllowGravity(false);
    this.body.setSize(POWERUP_WIDTH, POWERUP_HEIGHT, true);
    this.body.setVelocity(0, POWERUP_FALL_SPEED);
  }
}
