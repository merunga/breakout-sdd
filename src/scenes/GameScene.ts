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
  LASER_DURATION_MS,
  LASER_FIRE_COOLDOWN_MS,
  SLOW_BALL_DURATION_MS,
  SLOW_BALL_SPEED,
  STICKY_DURATION_MS,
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
  HUD_FONT_FAMILY,
  HUD_FONT_STYLE,
  COMBO_POPUP_FONT_SIZE,
  COMBO_POPUP_COLOR,
  COMBO_POPUP_RISE,
  COMBO_POPUP_FADE_MS,
  type PowerUpType,
} from '../config';
import { Background } from '../objects/Background';
import { Paddle } from '../objects/Paddle';
import { Ball } from '../objects/Ball';
import { Bolt } from '../objects/Bolt';
import { BrickGrid, type Brick } from '../objects/BrickGrid';
import { PowerUp } from '../objects/PowerUp';
import { getLevel, levelStartSpeed } from '../systems/levels';

/** Runtime-generated (asset-free) texture used for feedback particle bursts. */
const PARTICLE_TEXTURE_KEY = 'spark';
const PARTICLE_TEXTURE_RADIUS = 4;
/** Depth for transient feedback effects: above gameplay, below the HUD scene. */
const EFFECT_DEPTH = 5;
import {
  initialGameState,
  reduceGameState,
  comboMultiplier,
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
  private bolts!: Phaser.Physics.Arcade.Group;
  private bricks!: BrickGrid;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private launchKey!: Phaser.Input.Keyboard.Key;
  /** Hidden developer/QA chord (Shift+L) that completes the current level. */
  private skipLevelKey!: Phaser.Input.Keyboard.Key;
  private shiftKey!: Phaser.Input.Keyboard.Key;
  /** Ball↔brick and bolt↔brick colliders, re-created when a level rebuilds. */
  private ballBrickCollider!: Phaser.Physics.Arcade.Collider;
  private boltBrickCollider!: Phaser.Physics.Arcade.Collider;
  private state!: GameState;
  private widePaddleTimer: Phaser.Time.TimerEvent | undefined;
  private laserTimer: Phaser.Time.TimerEvent | undefined;
  private slowBallTimer: Phaser.Time.TimerEvent | undefined;
  private stickyTimer: Phaser.Time.TimerEvent | undefined;
  /** Whether each input-coupled / time-boxed effect is currently active. */
  private laserActive = false;
  private slowBallActive = false;
  private stickyActive = false;
  /** Scene-clock timestamp (ms) of the last fired bolt, for the fire cooldown. */
  private lastBoltAt = 0;
  /** Balls currently caught and held on the paddle by the sticky effect. */
  private readonly heldBalls = new Set<Ball>();

  constructor() {
    super('GameScene');
  }

  create(): void {
    this.state = initialGameState();
    this.widePaddleTimer = undefined;
    this.laserTimer = undefined;
    this.slowBallTimer = undefined;
    this.stickyTimer = undefined;
    this.laserActive = false;
    this.slowBallActive = false;
    this.stickyActive = false;
    this.lastBoltAt = 0;
    this.heldBalls.clear();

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
    // Re-broadcast each ball↔wall rebound as a `wall-bounce` event so the audio
    // layer can play a bounce sound (physics behavior is unchanged).
    this.physics.world.on('worldbounds', this.onWorldBounds, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('brick-destroyed', this.onBrickDestroyed, this);
      this.events.off('ball-lost', this.onBallLost, this);
      this.events.off('level-cleared', this.onLevelCleared, this);
      this.physics.world.off('worldbounds', this.onWorldBounds, this);
      // Cancel every power-up timer so a restart never fires a stale callback
      // against fresh objects. Entities (bolts, extra balls, falling power-ups)
      // and the held-ball set are torn down by the scene restart and re-created
      // clean; the flags reset at the top of create().
      this.widePaddleTimer?.remove(false);
      this.widePaddleTimer = undefined;
      this.laserTimer?.remove(false);
      this.laserTimer = undefined;
      this.slowBallTimer?.remove(false);
      this.slowBallTimer = undefined;
      this.stickyTimer?.remove(false);
      this.stickyTimer = undefined;
      this.heldBalls.clear();
    });

    // World bounds with the bottom open so the ball can exit and be lost.
    this.physics.world.setBounds(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.paddle = new Paddle(this);
    this.balls = this.physics.add.group();
    this.powerUps = this.physics.add.group();
    this.bolts = this.physics.add.group();
    this.bricks = new BrickGrid(
      this,
      getLevel(this.state.level),
      this.state.level,
    );

    // Start a single ball at rest on the paddle. Re-apply the body config after
    // the group add, which resets bounce/world-bounds/gravity to defaults.
    const ball = new Ball(this, this.paddle.x, this.paddle.y);
    this.balls.add(ball);
    ball.configureBody();
    ball.setStartSpeed(levelStartSpeed(this.state.level));
    ball.resetOn(this.paddle);

    // Group colliders cover every ball, including ones added later by
    // multiball. Each falling power-up overlaps the paddle to be caught. The
    // brick colliders are stored so a level rebuild can re-target the new grid.
    this.physics.add.collider(this.balls, this.paddle, this.onBallPaddle);
    this.ballBrickCollider = this.physics.add.collider(
      this.balls,
      this.bricks.group,
      this.onBallBrick,
    );
    this.physics.add.overlap(this.powerUps, this.paddle, this.onPowerUpCaught);
    // Laser bolts damage bricks on contact (consumed, no reflection).
    this.boltBrickCollider = this.physics.add.overlap(
      this.bolts,
      this.bricks.group,
      this.onBoltBrick,
    );

    const keyboard = this.input.keyboard;
    if (keyboard) {
      this.cursors = keyboard.createCursorKeys();
      this.launchKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      // Hidden dev/QA level-skip chord (Shift+L). Not a documented control.
      this.skipLevelKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
      this.shiftKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.paddle.moveToPointer(pointer.worldX);
    });
    this.input.on('pointerdown', () => {
      if (this.state.status === 'playing') {
        this.onFireInput();
      }
    });

    // Broadcast the starting HUD values. On a restart the UI scene is already
    // listening and resets; on first boot it self-initializes from config.
    this.events.emit('score-changed', { score: this.state.score });
    this.events.emit('lives-changed', { lives: this.state.lives });
    this.events.emit('level-changed', { level: this.state.level });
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
      // (launched) ball reacts.
      if (ball.isResting) {
        return;
      }
      if (this.stickyActive) {
        // Sticky: catch and hold the ball on the paddle (released on fire input
        // or when the effect expires) instead of bouncing.
        ball.holdOn(this.paddle);
        this.heldBalls.add(ball);
        return;
      }
      ball.bounceOffPaddle(this.paddle);
      // A real bounce interrupts the combo run (resting/caught balls returned
      // early above and do not reset it).
      this.applyEvent({ type: 'paddle-hit' });
      // Cross-scene event for the audio layer (the reducer's `paddle-hit` above
      // is internal-only and never reaches the emitter).
      this.events.emit('paddle-bounce');
      // Presentation-only feedback: a quick squash on the paddle.
      this.squashPaddle();
    };

  private readonly onBoltBrick: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback =
    (objA, objB) => {
      const bolt = (objA instanceof Bolt ? objA : objB) as Bolt;
      const brick = (objA instanceof Bolt ? objB : objA) as Brick;
      // A bolt deals LASER_BOLT_DAMAGE (1) and is consumed; one hit destroys a
      // single-hit brick via the shared brick-hit path (score, drop, ramp, win).
      bolt.destroy();
      this.onBrickHit(brick);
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
    // Final level cleared: surface Victory. The reducer keeps `level` at
    // TOTAL_LEVELS, so this is the only branch that fires (no advance).
    if (this.state.status === 'won' && previous.status !== 'won') {
      this.events.emit('game-won', { score: this.state.score });
    }
    // A non-final level was cleared: rebuild the board for the new level.
    if (this.state.level !== previous.level) {
      this.advanceToLevel(this.state.level);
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

  /**
   * A ball hit a world boundary (top/left/right — the bottom does not collide).
   * Surface it as a `wall-bounce` event for the audio layer; physics already
   * handled the rebound via the body's bounce settings.
   */
  private readonly onWorldBounds = (): void => {
    this.events.emit('wall-bounce');
  };

  /**
   * Handle one ball/bolt↔brick contact. A hard brick that survives the hit is
   * only chipped (no drop, score, ramp, or win); the brick is destroyed — with
   * the drop, score, row-clear ramp, and win check — only when the hit empties
   * its hit points.
   */
  private onBrickHit(brick: Brick): void {
    // Guard against a single overlap destroying an already-removed brick.
    if (!brick.active) {
      return;
    }
    // Capture the position and color before destruction so a dropped power-up
    // spawns where the brick was and the burst matches the brick's color.
    const { x, y } = brick;
    const color = brick.fillColor;
    const result = this.bricks.hit(brick);
    if (!result.destroyed) {
      // Survived: light chip feedback only, nothing else changes.
      this.chipBrick(x, y, color);
      return;
    }
    const { row, powerUp } = result;
    this.events.emit('brick-destroyed', { row });
    // Presentation-only feedback: a short color-matched particle burst.
    this.burstBrick(x, y, color);
    // The reducer (driven synchronously by the emit above) has updated the
    // combo; surface a transient ×N popup once the multiplier reaches ×2.
    const multiplier = comboMultiplier(this.state.combo);
    if (multiplier >= 2) {
      this.showComboPopup(x, y, multiplier);
    }
    if (powerUp) {
      this.dropPowerUp(powerUp, x, y);
    }

    // Clearing a full row speeds every ball up (capped). While slow-ball is
    // active the ramp only raises each ball's stored normal target, not its
    // live speed, so the slow effect is preserved until it expires.
    if (this.bricks.remainingInRow(row) === 0) {
      for (const ball of this.liveBalls()) {
        ball.rampSpeed(BALL_SPEED_ROW_INCREMENT, BALL_SPEED_MAX);
      }
    }

    if (this.bricks.remaining() === 0) {
      this.clearLevel();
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
    switch (type) {
      case 'wide-paddle':
        this.applyWidePaddle();
        return;
      case 'multiball':
        this.applyMultiball();
        return;
      case 'laser':
        this.applyLaser();
        return;
      case 'slow-ball':
        this.applySlowBall();
        return;
      case 'sticky':
        this.applySticky();
        return;
      case 'extra-life':
        this.applyExtraLife();
        return;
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
      // Spawn at the source's un-slowed target speed; if slow-ball is active,
      // dampen the extra too so balls spawned mid-effect also move slowly.
      extra.launchAt(source.baseSpeed, angle);
      if (this.slowBallActive) {
        extra.slow(SLOW_BALL_SPEED);
      }
    }
  }

  /** Activate the laser for a fixed duration; re-catching refreshes the timer. */
  private applyLaser(): void {
    this.laserActive = true;
    this.laserTimer?.remove(false);
    this.laserTimer = this.time.delayedCall(LASER_DURATION_MS, () => {
      this.laserActive = false;
      this.laserTimer = undefined;
      this.events.emit('powerup-expired', { type: 'laser' });
    });
  }

  /** Slow every ball for a fixed duration; re-catching refreshes the timer. */
  private applySlowBall(): void {
    this.slowBallActive = true;
    for (const ball of this.liveBalls()) {
      ball.slow(SLOW_BALL_SPEED);
    }
    this.slowBallTimer?.remove(false);
    this.slowBallTimer = this.time.delayedCall(SLOW_BALL_DURATION_MS, () => {
      this.slowBallActive = false;
      this.slowBallTimer = undefined;
      for (const ball of this.liveBalls()) {
        ball.unslow();
      }
      this.events.emit('powerup-expired', { type: 'slow-ball' });
    });
  }

  /**
   * Activate sticky for a fixed duration; re-catching refreshes the timer. On
   * expiry, release any still-held balls so none are stranded on the paddle.
   */
  private applySticky(): void {
    this.stickyActive = true;
    this.stickyTimer?.remove(false);
    this.stickyTimer = this.time.delayedCall(STICKY_DURATION_MS, () => {
      this.stickyActive = false;
      this.stickyTimer = undefined;
      this.releaseHeldBalls();
      this.events.emit('powerup-expired', { type: 'sticky' });
    });
  }

  /** Relaunch every sticky-held ball and clear the held set. */
  private releaseHeldBalls(): void {
    for (const ball of this.heldBalls) {
      ball.launch();
    }
    this.heldBalls.clear();
  }

  /** Instant effect: add one life through the pure reducer (no timer, no HUD). */
  private applyExtraLife(): void {
    this.applyEvent({ type: 'extra-life' });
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
   * Presentation-only: a small, short particle chip for a hard brick that
   * survived a hit (fewer, slower particles than {@link burstBrick}). Same
   * randomness note applies — no `Math.random()` of its own.
   */
  private chipBrick(x: number, y: number, color: number): void {
    const emitter = this.add.particles(x, y, PARTICLE_TEXTURE_KEY, {
      speed: {
        min: BRICK_PARTICLE_SPEED_MIN / 2,
        max: BRICK_PARTICLE_SPEED_MAX / 2,
      },
      lifespan: BRICK_PARTICLE_LIFESPAN_MS / 2,
      scale: { start: BRICK_PARTICLE_SCALE_START / 2, end: 0 },
      tint: color,
      emitting: false,
    });
    emitter.setDepth(EFFECT_DEPTH);
    emitter.explode(Math.ceil(BRICK_PARTICLE_COUNT / 3));
    this.time.delayedCall(BRICK_PARTICLE_LIFESPAN_MS, () => emitter.destroy());
  }

  /**
   * Presentation-only: a transient `×N` combo popup at the destroyed brick that
   * rises and fades, then destroys itself. Asset-free (a styled Text), time-
   * boxed, and self-cleaning — no persistent HUD element and no influence on the
   * deterministic score.
   */
  private showComboPopup(x: number, y: number, multiplier: number): void {
    const popup = this.add
      .text(x, y, `×${multiplier}`, {
        fontFamily: HUD_FONT_FAMILY,
        fontSize: `${COMBO_POPUP_FONT_SIZE}px`,
        fontStyle: HUD_FONT_STYLE,
        color: COMBO_POPUP_COLOR,
      })
      .setOrigin(0.5)
      .setDepth(EFFECT_DEPTH);
    this.tweens.add({
      targets: popup,
      y: y - COMBO_POPUP_RISE,
      alpha: 0,
      duration: COMBO_POPUP_FADE_MS,
      ease: 'Quad.easeOut',
      onComplete: () => popup.destroy(),
    });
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
   * All bricks cleared: stop every ball and emit `level-cleared`. The reducer
   * turns this into a level advance (rebuilding the board) or, on the final
   * level, the terminal Victory state.
   */
  private clearLevel(): void {
    if (this.state.status !== 'playing') {
      return;
    }
    for (const ball of this.liveBalls()) {
      ball.body.setVelocity(0, 0);
    }
    this.events.emit('level-cleared');
  }

  /**
   * Advance to `level`: tear down all transient entities and effects (as a
   * restart does, but keeping score, lives, and status), rebuild the brick grid
   * for the new level, re-target the brick colliders at the new group, reset a
   * single ball on the paddle at the level's start speed, and announce the
   * change so the HUD updates and shows the "LEVEL n" banner.
   */
  private advanceToLevel(level: number): void {
    this.resetTransientEntities();

    // Rebuild the grid: tear the old one down via BrickGrid.destroy() so any
    // remaining bricks' overlays go with it (the developer skip can leave bricks
    // in play), then re-target the stored brick colliders at the fresh group.
    this.ballBrickCollider.destroy();
    this.boltBrickCollider.destroy();
    this.bricks.destroy();
    this.bricks = new BrickGrid(this, getLevel(level), level);
    this.ballBrickCollider = this.physics.add.collider(
      this.balls,
      this.bricks.group,
      this.onBallBrick,
    );
    this.boltBrickCollider = this.physics.add.overlap(
      this.bolts,
      this.bricks.group,
      this.onBoltBrick,
    );

    // A fresh single ball at the new level's starting speed.
    const ball = new Ball(this, this.paddle.x, this.paddle.y);
    this.balls.add(ball);
    ball.configureBody();
    ball.setStartSpeed(levelStartSpeed(level));
    ball.resetOn(this.paddle);

    this.events.emit('level-changed', { level });
  }

  /**
   * Tear down every transient entity and active power-up effect so a level
   * begins fresh: cancel effect timers and reset their flags, release and clear
   * sticky-held balls, reset the paddle width, and remove all balls, falling
   * power-ups, and bolts. Score, lives, and status are untouched.
   */
  private resetTransientEntities(): void {
    this.widePaddleTimer?.remove(false);
    this.widePaddleTimer = undefined;
    this.laserTimer?.remove(false);
    this.laserTimer = undefined;
    this.slowBallTimer?.remove(false);
    this.slowBallTimer = undefined;
    this.stickyTimer?.remove(false);
    this.stickyTimer = undefined;
    this.laserActive = false;
    this.slowBallActive = false;
    this.stickyActive = false;
    this.lastBoltAt = 0;
    this.heldBalls.clear();

    this.paddle.setWide(false);
    this.balls.clear(true, true);
    this.powerUps.clear(true, true);
    this.bolts.clear(true, true);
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
      this.onFireInput();
    }

    // Hidden dev/QA shortcut: Shift+L completes the current level via the real
    // completion path (advance + banner, or Victory after the final level).
    if (
      this.shiftKey?.isDown &&
      this.skipLevelKey &&
      Phaser.Input.Keyboard.JustDown(this.skipLevelKey)
    ) {
      this.clearLevel();
    }

    // Keep any resting ball glued to the paddle.
    for (const ball of this.liveBalls()) {
      ball.followPaddle(this.paddle);
    }

    this.handleFallenBalls();
    this.handleFallenPowerUps();
    this.handleSpentBolts();
  }

  /**
   * Launch/fire input handler. Order (see design.md): release any sticky-held
   * balls and launch resting balls (both done by {@link launchRestingBalls},
   * since held balls are parked at rest), then fire a laser bolt if the laser is
   * active and off cooldown.
   */
  private onFireInput(): void {
    this.launchRestingBalls();
    this.heldBalls.clear();
    this.fireLaser();
  }

  /** Spawn one laser bolt from the paddle if active and off cooldown. */
  private fireLaser(): void {
    if (!this.laserActive) {
      return;
    }
    if (this.time.now - this.lastBoltAt < LASER_FIRE_COOLDOWN_MS) {
      return;
    }
    this.lastBoltAt = this.time.now;
    const bolt = new Bolt(this, this.paddle.x, this.paddle.topY);
    this.bolts.add(bolt);
    bolt.startFlying();
  }

  /** Remove bolts that have travelled past the top edge without hitting a brick. */
  private handleSpentBolts(): void {
    for (const bolt of [...(this.bolts.getChildren() as Bolt[])]) {
      if (bolt.y + bolt.height / 2 < 0) {
        bolt.destroy();
      }
    }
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
