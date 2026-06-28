import Phaser from 'phaser';
import {
  POWERUP_FALL_SPEED,
  POWERUP_HEIGHT,
  POWERUP_WIDTH,
  type PowerUpDescriptor,
  type PowerUpType,
} from '../config';

/**
 * A falling power-up pickup: a generated (asset-free) colored capsule with a
 * single-glyph label, rendered as a {@link Phaser.GameObjects.Container} with
 * an Arcade body. It spawns at a destroyed brick and falls straight down at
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

    const capsule = new Phaser.GameObjects.Rectangle(
      scene,
      0,
      0,
      POWERUP_WIDTH,
      POWERUP_HEIGHT,
      descriptor.color,
    );
    const label = new Phaser.GameObjects.Text(scene, 0, 0, descriptor.glyph, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#1d1d28',
    }).setOrigin(0.5);
    this.add([capsule, label]);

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
