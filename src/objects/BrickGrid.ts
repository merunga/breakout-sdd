import Phaser from 'phaser';
import {
  BRICK_COLS,
  BRICK_GAP,
  BRICK_HEIGHT,
  BRICK_ROWS,
  BRICK_ROW_COLORS,
  BRICK_TOP_OFFSET,
  BRICK_WIDTH,
  CANVAS_WIDTH,
} from '../config';
import { buildBrickGrid } from '../systems/brickGrid';

/** A brick is a static rectangle that carries its grid row in data. */
export type Brick = Phaser.GameObjects.Rectangle & {
  body: Phaser.Physics.Arcade.StaticBody;
};

/**
 * The brick grid: a wrapper around a static Arcade group, built from the pure
 * {@link buildBrickGrid} layout. Renders bricks as generated rectangles (no
 * assets) and tracks how many remain, overall and per row.
 */
export class BrickGrid {
  /** The static physics group, passed to the scene collider. */
  readonly group: Phaser.Physics.Arcade.StaticGroup;

  constructor(scene: Phaser.Scene) {
    this.group = scene.physics.add.staticGroup();

    const descriptors = buildBrickGrid({
      cols: BRICK_COLS,
      rows: BRICK_ROWS,
      brickWidth: BRICK_WIDTH,
      brickHeight: BRICK_HEIGHT,
      gap: BRICK_GAP,
      topOffset: BRICK_TOP_OFFSET,
      canvasWidth: CANVAS_WIDTH,
      colors: BRICK_ROW_COLORS,
    });

    for (const d of descriptors) {
      const brick = scene.add.rectangle(
        d.x,
        d.y,
        BRICK_WIDTH,
        BRICK_HEIGHT,
        d.color,
      ) as Brick;
      brick.setData('row', d.row);
      this.group.add(brick);
    }
  }

  /** Number of bricks still in play. */
  remaining(): number {
    return this.group.countActive(true);
  }

  /** Number of bricks still in play in the given row. */
  remainingInRow(row: number): number {
    return this.group
      .getChildren()
      .filter(
        (child) =>
          (child as Brick).active && (child as Brick).getData('row') === row,
      ).length;
  }

  /** Destroy one brick and return its row index. */
  destroy(brick: Brick): number {
    const row = brick.getData('row') as number;
    brick.destroy();
    return row;
  }
}
