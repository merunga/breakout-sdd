import Phaser from 'phaser';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../config';
import { Paddle } from '../objects/Paddle';
import { Ball } from '../objects/Ball';

/**
 * Gameplay scene: physics, collisions, and game objects.
 *
 * Owns the paddle and the ball, wires keyboard/pointer input, and bounces the
 * ball off the paddle (position-dependent angle) and the world bounds. The
 * bottom edge is open: a ball that exits it is lost (`ball-lost`) and reset on
 * the paddle. Bricks and scoring are added by later changes. Launches the UI
 * scene as an overlay HUD.
 */
export class GameScene extends Phaser.Scene {
  private paddle!: Paddle;
  private ball!: Ball;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private launchKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('GameScene');
  }

  create(): void {
    // Run the UI scene in parallel (overlay), not as a replacement.
    this.scene.launch('UIScene');

    // World bounds with the bottom open so the ball can exit and be lost.
    this.physics.world.setBounds(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.paddle = new Paddle(this);
    this.ball = new Ball(this, this.paddle.x, this.paddle.y);
    this.ball.resetOn(this.paddle);

    this.physics.add.collider(this.ball, this.paddle, this.onBallPaddle);

    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.cursors = keyboard.createCursorKeys();
      this.launchKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.paddle.moveToPointer(pointer.worldX);
    });
    this.input.on('pointerdown', () => {
      this.ball.launch();
    });
  }

  // Arrow property: a stable bound reference for the collider callback (and to
  // satisfy @typescript-eslint/unbound-method).
  private readonly onBallPaddle: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const ball = (objA instanceof Ball ? objA : objB) as Ball;
      // Ignore contact while the ball is resting on the paddle; only a moving
      // (launched) ball should bounce.
      if (!ball.isResting) {
        ball.bounceOffPaddle(this.paddle);
      }
    };

  override update(_time: number, delta: number): void {
    let direction: -1 | 0 | 1 = 0;
    if (this.cursors?.left.isDown) {
      direction = -1;
    } else if (this.cursors?.right.isDown) {
      direction = 1;
    }
    this.paddle.moveWithKeyboard(direction, delta);

    if (this.launchKey && Phaser.Input.Keyboard.JustDown(this.launchKey)) {
      this.ball.launch();
    }

    // Keep a resting ball glued to the paddle.
    this.ball.followPaddle(this.paddle);

    // Detect a ball that has fully exited the bottom edge: lose it and reset.
    if (
      !this.ball.isResting &&
      this.ball.y - this.ball.radius > CANVAS_HEIGHT
    ) {
      this.events.emit('ball-lost');
      this.ball.resetOn(this.paddle);
    }
  }
}
