import Phaser from 'phaser';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  BALL_SPEED_MAX,
  BALL_SPEED_ROW_INCREMENT,
  POWERUP_HEIGHT,
  POWERUP_TYPES,
  WIDE_PADDLE_DURATION_MS,
  MULTIBALL_EXTRA_COUNT,
  MULTIBALL_ANGLES_DEG,
  THEME,
  BRICK_PARTICLE_COUNT,
  BRICK_PARTICLE_SPEED_MIN,
  BRICK_PARTICLE_SPEED_MAX,
  BRICK_PARTICLE_LIFESPAN_MS,
  BRICK_PARTICLE_SCALE_START,
  PADDLE_SQUASH_SCALE_Y,
  PADDLE_SQUASH_MS,
  BALL_LOST_FLASH_MS,
  SCREEN_SHAKE_MS,
  SCREEN_SHAKE_INTENSITY,
  type PowerUpType,
} from '../config';
import { Background } from '../objects/Background';
import { Paddle } from '../objects/Paddle';
import { Ball } from '../objects/Ball';
import { BrickGrid, type Brick } from '../objects/BrickGrid';
import { PowerUp } from '../objects/PowerUp';

/** Runtime-generated (asset-free) texture used for feedback particle bursts. */
const PARTICLE_TEXTURE_KEY = 'spark';
const PARTICLE_TEXTURE_RADIUS = 4;
/** Depth for transient feedback effects: above gameplay, below the HUD scene. */
const EFFECT_DEPTH = 5;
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
 * Owns the paddle, a collection of balls, the brick grid, and falling
 * power-ups, wires keyboard/pointer input, and is the single source of truth
 * for game state (score, lives, status). It feeds its own gameplay events
 * through the pure {@link reduceGameState} reducer and emits derived state
 * events (`score-changed`, `lives-changed`, `game-over`) plus power-up events
 * (`powerup-dropped`, `powerup-collected`, `powerup-expired`) for the UI scene,
 * which it launches as an overlay HUD.
 */
export class GameScene extends Phaser.Scene {
  private paddle!: Paddle;
  private balls!: Phaser.Physics.Arcade.Group;
  private powerUps!: Phaser.Physics.Arcade.Group;
  private bricks!: BrickGrid;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private launchKey!: Phaser.Input.Keyboard.Key;
  private state!: GameState;
  private widePaddleTimer: Phaser.Time.TimerEvent | undefined;

  constructor() {
    super('GameScene');
  }

  create(): void {
    this.state = initialGameState();
    this.widePaddleTimer = undefined;

    // Static backdrop behind all gameplay (lowest depth), drawn once.
    new Background(this);
    this.ensureParticleTexture();

    // Run the UI scene in parallel (overlay), not as a replacement. On a
    // restart the UI scene is still alive, so do not relaunch it.
    if (!this.scene.isActive('UIScene')) {
      this.scene.launch('UIScene');
    }

    // Drive score/lives off the scene's own gameplay events; clean the
    // listeners (and the power-up timer) up on shutdown so a restart does not
    // stack duplicates or fire a stale timer against fresh objects.
    this.events.on('brick-destroyed', this.onBrickDestroyed, this);
    this.events.on('ball-lost', this.onBallLost, this);
    this.events.on('level-cleared', this.onLevelCleared, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('brick-destroyed', this.onBrickDestroyed, this);
      this.events.off('ball-lost', this.onBallLost, this);
      this.events.off('level-cleared', this.onLevelCleared, this);
      this.widePaddleTimer?.remove(false);
      this.widePaddleTimer = undefined;
    });

    // World bounds with the bottom open so the ball can exit and be lost.
    this.physics.world.setBounds(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.paddle = new Paddle(this);
    this.balls = this.physics.add.group();
    this.powerUps = this.physics.add.group();
    this.bricks = new BrickGrid(this);

    // Start a single ball at rest on the paddle. Re-apply the body config after
    // the group add, which resets bounce/world-bounds/gravity to defaults.
    const ball = new Ball(this, this.paddle.x, this.paddle.y);
    this.balls.add(ball);
    ball.configureBody();
    ball.resetOn(this.paddle);

    // Group colliders cover every ball, including ones added later by
    // multiball. Each falling power-up overlaps the paddle to be caught.
    this.physics.add.collider(this.balls, this.paddle, this.onBallPaddle);
    this.physics.add.collider(this.balls, this.bricks.group, this.onBallBrick);
    this.physics.add.overlap(this.powerUps, this.paddle, this.onPowerUpCaught);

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
        this.launchRestingBalls();
      }
    });

    // Broadcast the starting HUD values. On a restart the UI scene is already
    // listening and resets; on first boot it self-initializes from config.
    this.events.emit('score-changed', { score: this.state.score });
    this.events.emit('lives-changed', { lives: this.state.lives });
  }

  /** All balls currently in the group, as a stable snapshot array. */
  private liveBalls(): Ball[] {
    return this.balls.getChildren() as Ball[];
  }

  /** Launch any balls still resting on the paddle (normally just the first). */
  private launchRestingBalls(): void {
    for (const ball of this.liveBalls()) {
      ball.launch();
    }
  }

  // Arrow properties: stable bound references so the same handler can be
  // removed on shutdown (and to satisfy @typescript-eslint/unbound-method).

  // Phaser normalizes group-vs-sprite colliders so the sprite is passed first
  // and the group member second; identify objects by type rather than position.

  private readonly onBallPaddle: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const ball = (objA instanceof Ball ? objA : objB) as Ball;
      // Ignore contact while the ball is resting on the paddle; only a moving
      // (launched) ball should bounce.
      if (!ball.isResting) {
        ball.bounceOffPaddle(this.paddle);
        // Presentation-only feedback: a quick squash on the paddle.
        this.squashPaddle();
      }
    };

  private readonly onBallBrick: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const brick = (objA instanceof Ball ? objB : objA) as Brick;
      this.onBrickHit(brick);
    };

  private readonly onPowerUpCaught: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const powerUp = (objA instanceof PowerUp ? objA : objB) as PowerUp;
      this.catchPowerUp(powerUp);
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
    // Presentation-only feedback: a brief danger-tinted flash and bounded shake.
    const { r, g, b } = Phaser.Display.Color.IntegerToRGB(THEME.danger);
    this.cameras.main.flash(BALL_LOST_FLASH_MS, r, g, b);
    this.cameras.main.shake(SCREEN_SHAKE_MS, SCREEN_SHAKE_INTENSITY);
    this.applyEvent({ type: 'ball-lost' });
  };

  private readonly onLevelCleared = (): void => {
    this.applyEvent({ type: 'level-cleared' });
  };

  /** Handle one ball↔brick contact: destroy the brick, drop, ramp, win. */
  private onBrickHit(brick: Brick): void {
    // Guard against a single overlap destroying an already-removed brick.
    if (!brick.active) {
      return;
    }
    // Capture the position and color before destruction so a dropped power-up
    // spawns where the brick was and the burst matches the brick's color.
    const { x, y } = brick;
    const color = brick.fillColor;
    const { row, powerUp } = this.bricks.destroy(brick);
    this.events.emit('brick-destroyed', { row });
    // Presentation-only feedback: a short color-matched particle burst.
    this.burstBrick(x, y, color);
    if (powerUp) {
      this.dropPowerUp(powerUp, x, y);
    }

    // Clearing a full row speeds every ball up (capped).
    if (this.bricks.remainingInRow(row) === 0) {
      for (const ball of this.liveBalls()) {
        ball.setSpeed(
          nextBallSpeed(ball.speed, BALL_SPEED_ROW_INCREMENT, BALL_SPEED_MAX),
        );
      }
    }

    if (this.bricks.remaining() === 0) {
      this.win();
    }
  }

  /**
   * Spawn the brick's pre-assigned falling power-up at the given position. The
   * drop decision was made at grid construction (see {@link BrickGrid}); this
   * only realizes it, so no randomness is rolled here.
   */
  private dropPowerUp(type: PowerUpType, x: number, y: number): void {
    const descriptor = POWERUP_TYPES.find((d) => d.type === type);
    if (!descriptor) {
      return;
    }
    const powerUp = new PowerUp(this, x, y, descriptor);
    this.powerUps.add(powerUp);
    powerUp.startFalling();
    this.events.emit('powerup-dropped', { type });
  }

  /** Catch a power-up: remove it, announce it, and apply its effect. */
  private catchPowerUp(powerUp: PowerUp): void {
    const type = powerUp.powerUpType;
    powerUp.destroy();
    this.events.emit('powerup-collected', { type });
    this.applyPowerUp(type);
  }

  private applyPowerUp(type: PowerUpType): void {
    if (type === 'wide-paddle') {
      this.applyWidePaddle();
    } else {
      this.applyMultiball();
    }
  }

  /** Widen the paddle for a fixed duration; re-catching refreshes the timer. */
  private applyWidePaddle(): void {
    this.paddle.setWide(true);
    // Refresh (do not stack): drop any pending revert and start a fresh one.
    this.widePaddleTimer?.remove(false);
    this.widePaddleTimer = this.time.delayedCall(
      WIDE_PADDLE_DURATION_MS,
      () => {
        this.paddle.setWide(false);
        this.widePaddleTimer = undefined;
        this.events.emit('powerup-expired', { type: 'wide-paddle' });
      },
    );
  }

  /** Spawn extra balls diverging from an active ball's position. */
  private applyMultiball(): void {
    const balls = this.liveBalls();
    const source = balls.find((b) => !b.isResting) ?? balls[0];
    if (!source) {
      return;
    }
    for (let i = 0; i < MULTIBALL_EXTRA_COUNT; i++) {
      const angle = MULTIBALL_ANGLES_DEG[i % MULTIBALL_ANGLES_DEG.length];
      const extra = new Ball(this, source.x, source.y);
      // Add first, then (re)configure the body and launch, because Group.add()
      // resets the body's velocity and bounce/world-bounds settings.
      this.balls.add(extra);
      extra.configureBody();
      extra.launchAt(source.speed, angle);
    }
  }

  /**
   * Generate the asset-free particle texture once (a small white dot, tinted
   * per burst). Guarded so a restart does not regenerate it.
   */
  private ensureParticleTexture(): void {
    if (this.textures.exists(PARTICLE_TEXTURE_KEY)) {
      return;
    }
    const size = PARTICLE_TEXTURE_RADIUS * 2;
    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(
      PARTICLE_TEXTURE_RADIUS,
      PARTICLE_TEXTURE_RADIUS,
      PARTICLE_TEXTURE_RADIUS,
    );
    graphics.generateTexture(PARTICLE_TEXTURE_KEY, size, size);
    graphics.destroy();
  }

  /**
   * Presentation-only: emit a short, self-destructing particle burst in the
   * destroyed brick's color. Particle randomness is Phaser-internal and runs
   * after grid construction, so it cannot shift the power-up drop sequence
   * (which is decided once in {@link BrickGrid}); this code calls no
   * `Math.random()` of its own.
   */
  private burstBrick(x: number, y: number, color: number): void {
    const emitter = this.add.particles(x, y, PARTICLE_TEXTURE_KEY, {
      speed: { min: BRICK_PARTICLE_SPEED_MIN, max: BRICK_PARTICLE_SPEED_MAX },
      lifespan: BRICK_PARTICLE_LIFESPAN_MS,
      scale: { start: BRICK_PARTICLE_SCALE_START, end: 0 },
      tint: color,
      emitting: false,
    });
    emitter.setDepth(EFFECT_DEPTH);
    emitter.explode(BRICK_PARTICLE_COUNT);
    this.time.delayedCall(BRICK_PARTICLE_LIFESPAN_MS + 100, () =>
      emitter.destroy(),
    );
  }

  /**
   * Presentation-only: a quick squash-and-recover on the paddle. Scaling is
   * decorative and does not change the Arcade body dimensions.
   */
  private squashPaddle(): void {
    this.tweens.killTweensOf(this.paddle);
    this.paddle.setScale(1, 1);
    this.tweens.add({
      targets: this.paddle,
      scaleY: PADDLE_SQUASH_SCALE_Y,
      duration: PADDLE_SQUASH_MS,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  /**
   * Win state: stop every ball and emit `level-cleared`. The UI scene renders
   * the Victory screen in response.
   */
  private win(): void {
    if (this.state.status !== 'playing') {
      return;
    }
    for (const ball of this.liveBalls()) {
      ball.body.setVelocity(0, 0);
    }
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
      this.launchRestingBalls();
    }

    // Keep any resting ball glued to the paddle.
    for (const ball of this.liveBalls()) {
      ball.followPaddle(this.paddle);
    }

    this.handleFallenBalls();
    this.handleFallenPowerUps();
  }

  /**
   * Remove balls that exit the bottom edge. While other balls remain, a fallen
   * ball is removed silently. Losing the last ball emits `ball-lost` (which the
   * reducer turns into a life loss) and resets it on the paddle while lives
   * remain, or stops it once the game is over.
   */
  private handleFallenBalls(): void {
    for (const ball of [...this.liveBalls()]) {
      if (ball.isResting || ball.y - ball.radius <= CANVAS_HEIGHT) {
        continue;
      }
      if (this.balls.countActive(true) > 1) {
        ball.destroy();
        continue;
      }
      this.events.emit('ball-lost');
      if (this.state.status === 'playing') {
        ball.resetOn(this.paddle);
      } else {
        ball.body.setVelocity(0, 0);
      }
    }
  }

  /** Remove uncaught power-ups once they fall past the bottom edge. */
  private handleFallenPowerUps(): void {
    for (const powerUp of [...(this.powerUps.getChildren() as PowerUp[])]) {
      if (powerUp.y - POWERUP_HEIGHT / 2 > CANVAS_HEIGHT) {
        powerUp.destroy();
      }
    }
  }
}
