import Phaser from 'phaser';
import {
  LASER_BOLT_HEIGHT,
  LASER_BOLT_SPEED,
  LASER_BOLT_WIDTH,
  THEME,
} from '../config';

/**
 * A laser bolt fired by the laser power-up: a generated (asset-free) thin
 * vertical rectangle with an Arcade body that travels straight up at
 * {@link LASER_BOLT_SPEED}. The scene's bolt↔brick collider damages a brick on
 * contact and removes the bolt; the scene also removes bolts that exit the top
 * edge. Mirrors {@link PowerUp}'s asset-free construction.
 */
export class Bolt extends Phaser.GameObjects.Rectangle {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, LASER_BOLT_WIDTH, LASER_BOLT_HEIGHT, THEME.danger);
    scene.add.existing(this);
    scene.physics.add.existing(this);
  }

  /**
   * Configure the Arcade body and start travelling up. Must be called after the
   * scene adds this bolt to its physics group, because `Group.add()` resets the
   * body's velocity and gravity.
   */
  startFlying(): void {
    this.body.setAllowGravity(false);
    this.body.setSize(LASER_BOLT_WIDTH, LASER_BOLT_HEIGHT);
    this.body.setVelocity(0, -LASER_BOLT_SPEED);
  }
}
