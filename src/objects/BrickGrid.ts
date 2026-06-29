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
  HARD_BRICK_ROWS,
  POWERUP_DROP_CHANCE,
  POWERUP_HINT_ICON_SIZE,
  POWERUP_HINT_PADDING,
  POWERUP_TYPES,
  THEME,
  type PowerUpType,
} from '../config';
import { buildBrickGrid } from '../systems/brickGrid';
import { assignBrickPowerUps } from '../systems/powerUps';
import { drawPowerUpIcon } from './powerUpIcon';
import {
  drawBrickArmor,
  drawBrickDamage,
  drawStripeMotif,
} from './stripeRender';

/** A brick is a static rectangle that carries its grid row in data. */
export type Brick = Phaser.GameObjects.Rectangle & {
  body: Phaser.Physics.Arcade.StaticBody;
};

/** What {@link BrickGrid.hit} reports about the brick it damaged or removed. */
export interface BrickHitResult {
  /** Whether this hit destroyed the brick (its hit points reached 0). */
  destroyed: boolean;
  /** The brick's grid row index (top to bottom). */
  row: number;
  /**
   * The power-up the brick was hiding (only when destroyed), or `null`. A
   * brick that merely survives the hit reports `null` so nothing drops early.
   */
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
      hardRows: HARD_BRICK_ROWS,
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
      // Decorative stripe motif only, drawn into an overlay Graphics above the
      // brick's base fill (which still carries the row color for the destroy
      // burst). The Arcade static body stays BRICK_WIDTH x BRICK_HEIGHT.
      const decor = scene.add.graphics({ x: d.x, y: d.y });
      drawStripeMotif(decor, BRICK_WIDTH, BRICK_HEIGHT, d.color);
      brick.setData('decor', decor);
      brick.setData('row', d.row);
      brick.setData('hitPoints', d.hitPoints);

      // Hard bricks (2+ HP) carry an extra overlay that starts armored and
      // switches to a damaged look once they survive a hit. Stored so hit()
      // can redraw or destroy it.
      if (d.hitPoints > 1) {
        const armor = scene.add.graphics({ x: d.x, y: d.y });
        drawBrickArmor(armor, BRICK_WIDTH, BRICK_HEIGHT, d.color);
        brick.setData('armor', armor);
      }

      const powerUp = assignments[i] ?? null;
      brick.setData('powerUp', powerUp);
      if (powerUp) {
        brick.setData('hintText', this.addHint(scene, d.x, d.y, powerUp));
      }

      this.group.add(brick);
    });
  }

  /**
   * Draw the hidden-power-up indicator as an icon in the brick's top-left
   * corner: the power-up type's icon in its color (from {@link POWERUP_TYPES}),
   * on a small dark backing chip for contrast on any row color, so the brick's
   * hint matches the pickup it will drop. Rendered above the brick.
   *
   * `x`/`y` are the brick center.
   */
  private addHint(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: PowerUpType,
  ): Phaser.GameObjects.Graphics {
    const descriptor = POWERUP_TYPES.find((d) => d.type === type);
    const color = descriptor?.color ?? 0xffffff;
    const chip = POWERUP_HINT_ICON_SIZE + 4;
    // Top-left corner, offset by the padding (chip is centered on this point).
    const cornerX = x - BRICK_WIDTH / 2 + POWERUP_HINT_PADDING + chip / 2;
    const cornerY = y - BRICK_HEIGHT / 2 + POWERUP_HINT_PADDING + chip / 2;
    const hint = scene.add.graphics({ x: cornerX, y: cornerY }).setDepth(1);
    hint.fillStyle(THEME.background, 0.65);
    hint.fillRoundedRect(-chip / 2, -chip / 2, chip, chip, 3);
    drawPowerUpIcon(hint, type, color, POWERUP_HINT_ICON_SIZE);
    return hint;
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
   * Apply one point of damage to a brick. Decrements its hit points; if any
   * remain, the brick survives with a damaged look and reports
   * `{ destroyed: false, powerUp: null }` (so nothing drops early). When the
   * hit empties its hit points, the brick (and its overlays) is destroyed and
   * its row and hidden power-up are reported so the scene can drop the pickup.
   */
  hit(brick: Brick): BrickHitResult {
    const row = brick.getData('row') as number;
    const remaining = (brick.getData('hitPoints') as number) - 1;
    brick.setData('hitPoints', remaining);

    if (remaining > 0) {
      // Survived: switch the overlay to the damaged treatment.
      const armor = brick.getData('armor') as
        | Phaser.GameObjects.Graphics
        | undefined;
      if (armor) {
        drawBrickDamage(armor, BRICK_WIDTH, BRICK_HEIGHT, brick.fillColor);
      }
      return { destroyed: false, row, powerUp: null };
    }

    const powerUp = (brick.getData('powerUp') as PowerUpType | null) ?? null;
    const hintText = brick.getData('hintText') as
      | Phaser.GameObjects.Graphics
      | undefined;
    const decor = brick.getData('decor') as
      | Phaser.GameObjects.Graphics
      | undefined;
    const armor = brick.getData('armor') as
      | Phaser.GameObjects.Graphics
      | undefined;
    hintText?.destroy();
    decor?.destroy();
    armor?.destroy();
    brick.destroy();
    return { destroyed: true, row, powerUp };
  }
}
