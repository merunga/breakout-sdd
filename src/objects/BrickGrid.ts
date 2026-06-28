import Phaser from 'phaser';
import {
  BRICK_BORDER_WIDTH,
  BRICK_COLS,
  BRICK_GAP,
  BRICK_HEIGHT,
  BRICK_HIGHLIGHT_AMOUNT,
  BRICK_ROWS,
  BRICK_ROW_COLORS,
  BRICK_TOP_OFFSET,
  BRICK_WIDTH,
  CANVAS_WIDTH,
  POWERUP_DROP_CHANCE,
  POWERUP_HINT_FONT_SIZE,
  POWERUP_TYPES,
  type PowerUpType,
} from '../config';
import { buildBrickGrid } from '../systems/brickGrid';
import { lighten, toCssColor } from '../systems/color';
import { assignBrickPowerUps } from '../systems/powerUps';

/** A brick is a static rectangle that carries its grid row in data. */
export type Brick = Phaser.GameObjects.Rectangle & {
  body: Phaser.Physics.Arcade.StaticBody;
};

/** What {@link BrickGrid.destroy} reports about the brick it removed. */
export interface DestroyedBrick {
  /** The destroyed brick's grid row index (top to bottom). */
  row: number;
  /** The power-up the brick was hiding, or `null` if it hid none. */
  powerUp: PowerUpType | null;
}

/**
 * The brick grid: a wrapper around a static Arcade group, built from the pure
 * {@link buildBrickGrid} layout. Renders bricks as generated rectangles (no
 * assets) and tracks how many remain, overall and per row.
 *
 * Power-ups are assigned to bricks once, here at construction (pure
 * {@link assignBrickPowerUps}), so a brick that hides one can show a hint glyph
 * before it is destroyed. A destroyed brick reports its pre-assigned power-up so
 * the scene can drop it.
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

    // Decide, once, which bricks hide a power-up (and which type). Aligned to
    // the descriptor order so each entry maps to the brick built below.
    const assignments = assignBrickPowerUps(
      descriptors.length,
      Math.random,
      POWERUP_DROP_CHANCE,
      POWERUP_TYPES,
    );

    descriptors.forEach((d, i) => {
      const brick = scene.add.rectangle(
        d.x,
        d.y,
        BRICK_WIDTH,
        BRICK_HEIGHT,
        d.color,
      ) as Brick;
      // Decorative bevel only: a lightened border gives each brick a subtle
      // raised look. The Arcade static body stays BRICK_WIDTH x BRICK_HEIGHT.
      brick.setStrokeStyle(
        BRICK_BORDER_WIDTH,
        lighten(d.color, BRICK_HIGHLIGHT_AMOUNT),
      );
      brick.setData('row', d.row);

      const powerUp = assignments[i] ?? null;
      brick.setData('powerUp', powerUp);
      if (powerUp) {
        brick.setData('hintText', this.addHint(scene, d.x, d.y, powerUp));
      }

      this.group.add(brick);
    });
  }

  /**
   * Draw the hidden-power-up hint glyph centered on a brick: the power-up type's
   * glyph in its color (both from {@link POWERUP_TYPES}), so the brick's hint
   * matches the pickup it will drop. Rendered above the brick.
   */
  private addHint(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: PowerUpType,
  ): Phaser.GameObjects.Text {
    const descriptor = POWERUP_TYPES.find((d) => d.type === type);
    const glyph = descriptor?.glyph ?? '';
    const color = descriptor ? toCssColor(descriptor.color) : '#ffffff';
    return scene.add
      .text(x, y, glyph, {
        fontFamily: 'monospace',
        fontSize: `${POWERUP_HINT_FONT_SIZE}px`,
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5)
      .setDepth(1);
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

  /**
   * Destroy one brick (and its hint glyph, if any) and report its row and the
   * power-up it was hiding so the scene can drop the pre-assigned pickup.
   */
  destroy(brick: Brick): DestroyedBrick {
    const row = brick.getData('row') as number;
    const powerUp = (brick.getData('powerUp') as PowerUpType | null) ?? null;
    const hintText = brick.getData('hintText') as
      | Phaser.GameObjects.Text
      | undefined;
    hintText?.destroy();
    brick.destroy();
    return { row, powerUp };
  }
}
