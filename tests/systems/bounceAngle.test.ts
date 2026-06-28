import { describe, it, expect } from 'vitest';
import { paddleBounceVelocity } from '../../src/systems/bounceAngle';

const SPEED = 300;
const HALF = 50; // paddle half-width

/** Magnitude of a velocity vector. */
function magnitude(v: { vx: number; vy: number }): number {
  return Math.hypot(v.vx, v.vy);
}

describe('paddleBounceVelocity', () => {
  it('bounces straight up on a center hit', () => {
    const v = paddleBounceVelocity(0, HALF, SPEED);
    expect(v.vx).toBeCloseTo(0, 5);
    expect(v.vy).toBeCloseTo(-SPEED, 5);
    expect(v.vy).toBeLessThan(0);
  });

  it('bounces toward the right at the maximum angle on a far-right edge hit', () => {
    const v = paddleBounceVelocity(HALF, HALF, SPEED);
    // 60deg from vertical: vx = sin(60)*speed, vy = -cos(60)*speed
    expect(v.vx).toBeCloseTo(Math.sin((60 * Math.PI) / 180) * SPEED, 5);
    expect(v.vy).toBeCloseTo(-Math.cos((60 * Math.PI) / 180) * SPEED, 5);
    expect(v.vx).toBeGreaterThan(0);
    expect(v.vy).toBeLessThan(0);
  });

  it('bounces toward the left at the maximum angle on a far-left edge hit', () => {
    const v = paddleBounceVelocity(-HALF, HALF, SPEED);
    expect(v.vx).toBeCloseTo(-Math.sin((60 * Math.PI) / 180) * SPEED, 5);
    expect(v.vy).toBeCloseTo(-Math.cos((60 * Math.PI) / 180) * SPEED, 5);
    expect(v.vx).toBeLessThan(0);
    expect(v.vy).toBeLessThan(0);
  });

  it('clamps offsets beyond the right edge to the maximum angle', () => {
    const edge = paddleBounceVelocity(HALF, HALF, SPEED);
    const beyond = paddleBounceVelocity(HALF * 3, HALF, SPEED);
    expect(beyond.vx).toBeCloseTo(edge.vx, 5);
    expect(beyond.vy).toBeCloseTo(edge.vy, 5);
  });

  it('clamps offsets beyond the left edge to the maximum angle', () => {
    const edge = paddleBounceVelocity(-HALF, HALF, SPEED);
    const beyond = paddleBounceVelocity(-HALF * 3, HALF, SPEED);
    expect(beyond.vx).toBeCloseTo(edge.vx, 5);
    expect(beyond.vy).toBeCloseTo(edge.vy, 5);
  });

  it('preserves the speed magnitude at any hit position', () => {
    for (const offset of [-HALF, -HALF / 2, 0, HALF / 3, HALF]) {
      expect(magnitude(paddleBounceVelocity(offset, HALF, SPEED))).toBeCloseTo(
        SPEED,
        5,
      );
    }
  });
});
