import Phaser from 'phaser';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BALL_SPEED_MAX,
  BALL_SPEED_ROW_INCREMENT,
} from '../config';
import { Paddle } from '../objects/Paddle';
import { Ball } from '../objects/Ball';
import { BrickGrid, type Brick } from '../objects/BrickGrid';
import { nextBallSpeed } from '../systems/brickGrid';
import {
  initialGameState,
  reduceGameState,
  type GameEvent,
  type GameState,
} from '../systems/scoring';

/**
 * Gameplay scene: physics, collisions, and game objects.
 *
 * Owns the paddle, the ball, and the brick grid, wires keyboard/pointer input,
 * and is the single source of truth for game state (score, lives, status). It
 * feeds its own gameplay events (`brick-destroyed`, `ball-lost`,
 * `level-cleared`) through the pure {@link reduceGameState} reducer and emits
 * derived state events (`score-changed`, `lives-changed`, `game-over`) for the
 * UI scene, which it launches as an overlay HUD.
 */
export class GameScene extends Phaser.Scene {
  private paddle!: Paddle;
  private ball!: Ball;
  private bricks!: BrickGrid;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private launchKey!: Phaser.Input.Keyboard.Key;
  private state!: GameState;

  constructor() {
    super('GameScene');
  }

  create(): void {
    this.state = initialGameState();

    // Run the UI scene in parallel (overlay), not as a replacement. On a
    // restart the UI scene is still alive, so do not relaunch it.
    if (!this.scene.isActive('UIScene')) {
      this.scene.launch('UIScene');
    }

    // Drive score/lives off the scene's own gameplay events; clean the
    // listeners up on shutdown so a restart does not stack duplicates.
    this.events.on('brick-destroyed', this.onBrickDestroyed, this);
    this.events.on('ball-lost', this.onBallLost, this);
    this.events.on('level-cleared', this.onLevelCleared, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('brick-destroyed', this.onBrickDestroyed, this);
      this.events.off('ball-lost', this.onBallLost, this);
      this.events.off('level-cleared', this.onLevelCleared, this);
    });

    // World bounds with the bottom open so the ball can exit and be lost.
    this.physics.world.setBounds(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.paddle = new Paddle(this);
    this.ball = new Ball(this, this.paddle.x, this.paddle.y);
    this.ball.resetOn(this.paddle);
    this.bricks = new BrickGrid(this);

    this.physics.add.collider(this.ball, this.paddle, this.onBallPaddle);
    this.physics.add.collider(this.ball, this.bricks.group, this.onBallBrick);

    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.cursors = keyboard.createCursorKeys();
      this.launchKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.paddle.moveToPointer(pointer.worldX);
    });
    this.input.on('pointerdown', () => {
      if (this.state.status === 'playing') {
        this.ball.launch();
      }
    });

    // Broadcast the starting HUD values.
    this.events.emit('score-changed', { score: this.state.score });
    this.events.emit('lives-changed', { lives: this.state.lives });
  }

  // Arrow properties: stable bound references for the collider callbacks (and
  // to satisfy @typescript-eslint/unbound-method).
  private readonly onBallPaddle: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const ball = (objA instanceof Ball ? objA : objB) as Ball;
      // Ignore contact while the ball is resting on the paddle; only a moving
      // (launched) ball should bounce.
      if (!ball.isResting) {
        ball.bounceOffPaddle(this.paddle);
      }
    };

  private readonly onBallBrick: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const brick = (objA instanceof Ball ? objB : objA) as Brick;
      this.onBrickHit(brick);
    };

  /** Update game state from a gameplay event and emit derived HUD events. */
  private applyEvent(event: GameEvent): void {
    const previous = this.state;
    this.state = reduceGameState(previous, event);

    if (this.state.score !== previous.score) {
      this.events.emit('score-changed', { score: this.state.score });
    }
    if (this.state.lives !== previous.lives) {
      this.events.emit('lives-changed', { lives: this.state.lives });
    }
    if (this.state.status === 'over' && previous.status !== 'over') {
      this.events.emit('game-over', { score: this.state.score });
    }
  }

  private readonly onBrickDestroyed = (payload: { row: number }): void => {
    this.applyEvent({ type: 'brick-destroyed', row: payload.row });
  };

  private readonly onBallLost = (): void => {
    this.applyEvent({ type: 'ball-lost' });
  };

  private readonly onLevelCleared = (): void => {
    this.applyEvent({ type: 'level-cleared' });
  };

  /** Handle one ball↔brick contact: destroy the brick, ramp speed, win. */
  private onBrickHit(brick: Brick): void {
    // Guard against a single overlap destroying an already-removed brick.
    if (!brick.active) {
      return;
    }
    const row = this.bricks.destroy(brick);
    this.events.emit('brick-destroyed', { row });

    // Clearing a full row speeds the ball up (capped).
    if (this.bricks.remainingInRow(row) === 0) {
      this.ball.setSpeed(
        nextBallSpeed(
          this.ball.speed,
          BALL_SPEED_ROW_INCREMENT,
          BALL_SPEED_MAX,
        ),
      );
    }

    if (this.bricks.remaining() === 0) {
      this.win();
    }
  }

  /** Win state: stop the ball and emit `level-cleared`. */
  private win(): void {
    if (this.state.status !== 'playing') {
      return;
    }
    this.ball.body.setVelocity(0, 0);
    this.events.emit('level-cleared');
  }

  override update(_time: number, delta: number): void {
    // No gameplay once the game has ended (Game Over / Victory).
    if (this.state.status !== 'playing') {
      return;
    }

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

    this.handleFallenBall();
  }

  /**
   * Lose the ball once it exits the bottom edge: emit `ball-lost` (which the
   * reducer turns into a life loss) and reset it on the paddle while lives
   * remain, or stop it once the game is over.
   */
  private handleFallenBall(): void {
    if (
      this.ball.isResting ||
      this.ball.y - this.ball.radius <= CANVAS_HEIGHT
    ) {
      return;
    }
    this.events.emit('ball-lost');
    if (this.state.status === 'playing') {
      this.ball.resetOn(this.paddle);
    } else {
      this.ball.body.setVelocity(0, 0);
    }
  }
}
