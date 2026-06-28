import { MAX_BOUNCE_ANGLE_DEG } from '../config';
import { clamp } from './clamp';

/** A 2D velocity vector. Positive `vy` points down (Phaser screen space). */
export interface Velocity {
  vx: number;
  vy: number;
}

/**
 * Compute the ball velocity after a paddle bounce.
 *
 * Pure logic (no Phaser dependency) so it is unit-tested in tests/systems/.
 * The bounce angle depends on where the ball hits the paddle: a center hit
 * (`hitOffset` 0) bounces straight up, and the far edges bounce at
 * +/-`MAX_BOUNCE_ANGLE_DEG` from vertical. The returned velocity always has
 * magnitude `speed` and points upward (`vy < 0`).
 *
 * @param hitOffset Horizontal distance from the paddle center (ballX - paddleX).
 * @param paddleHalfWidth Half the paddle width; offsets beyond it are clamped.
 * @param speed Desired speed magnitude of the resulting velocity.
 */
export function paddleBounceVelocity(
  hitOffset: number,
  paddleHalfWidth: number,
  speed: number,
): Velocity {
  const normalized = clamp(hitOffset / paddleHalfWidth, -1, 1);
  const angleRad = normalized * ((MAX_BOUNCE_ANGLE_DEG * Math.PI) / 180);
  return {
    vx: Math.sin(angleRad) * speed,
    vy: -Math.cos(angleRad) * speed,
  };
}
