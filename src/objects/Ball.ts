import Phaser from 'phaser';
import {
  BALL_COLOR,
  BALL_GLOW_STRENGTH,
  BALL_LAUNCH_ANGLE_DEG,
  BALL_RADIUS,
  BALL_SPEED,
} from '../config';
import { paddleBounceVelocity } from '../systems/bounceAngle';
import { nextBallSpeed } from '../systems/brickGrid';
import type { Paddle } from './Paddle';

/**
 * The ball: a generated circle with an Arcade body.
 *
 * It starts at rest on the paddle (no velocity); the scene calls
 * {@link launch} on player input. It bounces off the world bounds (the bottom
 * is disabled by the scene) and off the paddle via {@link bounceOffPaddle},
 * which uses the pure {@link paddleBounceVelocity} logic.
 */
export class Ball extends Phaser.GameObjects.Arc {
  declare body: Phaser.Physics.Arcade.Body;

  /** Whether the ball is resting on the paddle (not yet launched). */
  private resting = true;

  /** Current (live) speed magnitude; equals the normal target unless slowed. */
  private currentSpeed = BALL_SPEED;

  /**
   * Un-slowed target speed: what the ball returns to when slow-ball ends. The
   * per-row ramp raises this; while slowed, the live speed stays low but this
   * keeps the ramped target so {@link unslow} restores the right speed.
   */
  private normalSpeed = BALL_SPEED;

  /** Whether the slow-ball effect is currently dampening this ball. */
  private slowed = false;

  /**
   * The speed the ball is parked/launched at when reset on the paddle. Defaults
   * to {@link BALL_SPEED}; the scene raises it per level (see levelStartSpeed).
   */
  private startSpeed = BALL_SPEED;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, BALL_RADIUS, 0, 360, false, BALL_COLOR);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.configureBody();
    // Optional decorative soft glow. postFX is WebGL-only; on the Canvas
    // renderer (or if the FX component is absent) this is a harmless no-op and
    // never touches the physics body.
    if (scene.renderer.type === Phaser.WEBGL) {
      this.postFX?.addGlow(BALL_COLOR, BALL_GLOW_STRENGTH);
    }
  }

  /**
   * Apply the ball's Arcade body settings. Must be re-applied after the scene
   * adds the ball to its physics group, because `Group.add()` resets bounce,
   * world-bounds collision, and gravity to the group defaults.
   */
  configureBody(): void {
    this.body.setAllowGravity(false);
    this.body.setCollideWorldBounds(true);
    // Emit a `worldbounds` event on each wall rebound so the scene can play a
    // bounce sound. The bottom edge does not collide (see below), so this only
    // fires for the top/left/right walls.
    this.body.onWorldBounds = true;
    this.body.setBounce(1, 1);
    // The bottom world edge does not bounce the ball (loss is detected by the
    // scene); that is configured on the world via setBoundsCollision, not here.
    // Disabling the body's down face would also stop the ball colliding with
    // the paddle from above, so it must stay enabled.
    this.body.setCircle(BALL_RADIUS);
  }

  get isResting(): boolean {
    return this.resting;
  }

  /**
   * Park the ball at rest centered above the paddle, clearing its velocity and
   * resetting the speed back to the base value.
   */
  resetOn(paddle: Paddle): void {
    this.resting = true;
    this.currentSpeed = this.startSpeed;
    this.normalSpeed = this.startSpeed;
    this.slowed = false;
    this.body.setVelocity(0, 0);
    this.x = paddle.x;
    this.y = paddle.y - paddle.height / 2 - BALL_RADIUS;
  }

  /**
   * Set the speed the ball starts each life at (the per-level start speed). When
   * the ball is resting, its live and target speeds adopt it immediately so the
   * next launch uses it; otherwise it takes effect on the next {@link resetOn}.
   */
  setStartSpeed(speed: number): void {
    this.startSpeed = speed;
    if (this.resting) {
      this.currentSpeed = speed;
      this.normalSpeed = speed;
    }
  }

  /**
   * Park the ball at rest on the paddle for the sticky effect, preserving its
   * speed and slow state (unlike {@link resetOn}) so it relaunches at the same
   * speed when released. The resting flag makes {@link followPaddle} glue it to
   * the paddle until {@link launch} releases it.
   */
  holdOn(paddle: Paddle): void {
    this.resting = true;
    this.body.setVelocity(0, 0);
    this.x = paddle.x;
    this.y = paddle.y - paddle.height / 2 - BALL_RADIUS;
  }

  /** Keep the ball glued above the paddle while resting. */
  followPaddle(paddle: Paddle): void {
    if (!this.resting) {
      return;
    }
    this.x = paddle.x;
    this.y = paddle.y - paddle.height / 2 - BALL_RADIUS;
  }

  /**
   * Launch the ball upward at BALL_SPEED, angled slightly off vertical so it
   * does not loop straight up and down. No-op if already launched.
   */
  launch(): void {
    if (!this.resting) {
      return;
    }
    this.resting = false;
    const angleRad = (BALL_LAUNCH_ANGLE_DEG * Math.PI) / 180;
    this.body.setVelocity(
      Math.sin(angleRad) * this.currentSpeed,
      -Math.cos(angleRad) * this.currentSpeed,
    );
  }

  /** Apply a position-dependent bounce off the paddle, preserving speed. */
  bounceOffPaddle(paddle: Paddle): void {
    const { vx, vy } = paddleBounceVelocity(
      this.x - paddle.x,
      paddle.width / 2,
      this.currentSpeed,
    );
    this.body.setVelocity(vx, vy);
  }

  /** The ball's current (live) speed magnitude. */
  get speed(): number {
    return this.currentSpeed;
  }

  /** The ball's un-slowed target speed (used to spawn multiball extras). */
  get baseSpeed(): number {
    return this.normalSpeed;
  }

  /**
   * Set a new speed magnitude, rescaling the current velocity so the direction
   * is preserved.
   */
  setSpeed(speed: number): void {
    this.currentSpeed = speed;
    const v = this.body.velocity;
    const magnitude = Math.hypot(v.x, v.y);
    if (magnitude > 0) {
      const scale = speed / magnitude;
      this.body.setVelocity(v.x * scale, v.y * scale);
    }
  }

  /**
   * Raise the ball's speed by a fractional increment (capped) when a full brick
   * row clears. The ramp always grows the un-slowed target; it only touches the
   * live speed when the ball is not currently slowed, so slow-ball is not
   * undone by clearing rows mid-effect.
   */
  rampSpeed(increment: number, max: number): void {
    this.normalSpeed = nextBallSpeed(this.normalSpeed, increment, max);
    if (!this.slowed) {
      this.setSpeed(this.normalSpeed);
    }
  }

  /** Dampen the live speed to `slowSpeed`, preserving the normal target. */
  slow(slowSpeed: number): void {
    this.slowed = true;
    this.setSpeed(slowSpeed);
  }

  /** Restore the live speed to the (possibly ramped) normal target. */
  unslow(): void {
    this.slowed = false;
    this.setSpeed(this.normalSpeed);
  }

  /**
   * Launch this ball into motion at `speed`, angled `angleDeg` off vertical
   * (upward). Used by the multiball power-up for extra balls; the ball is no
   * longer resting and otherwise behaves like the original (walls, paddle,
   * bricks, per-row ramp via {@link setSpeed}). Call after the ball is in its
   * physics group so the velocity is not reset by `Group.add()`.
   */
  launchAt(speed: number, angleDeg: number): void {
    this.resting = false;
    this.currentSpeed = speed;
    this.normalSpeed = speed;
    const angleRad = (angleDeg * Math.PI) / 180;
    this.body.setVelocity(
      Math.sin(angleRad) * speed,
      -Math.cos(angleRad) * speed,
    );
  }
}
