import Phaser from 'phaser';
import {
  BRICK_COLS,
  BRICK_GAP,
  BRICK_HEIGHT,
  BRICK_ROW_COLORS,
  BRICK_TOP_OFFSET,
  BRICK_WIDTH,
  CANVAS_WIDTH,
  EXTRA_LIFE_MAX_PER_LEVEL,
  EXTRA_LIFE_MIN_LEVEL,
  MAX_POWERUPS_LEVEL_1,
  MAX_POWERUPS_LEVEL_STEP,
  POWERUP_DROP_CHANCE,
  POWERUP_HINT_ICON_SIZE,
  POWERUP_HINT_PADDING,
  POWERUP_TYPES,
  PREFERRED_POWERUP_TYPES,
  THEME,
  type PowerUpType,
} from '../config';
import { buildBrickGrid } from '../systems/brickGrid';
import type { LevelLayout } from '../systems/levels';
import {
  assignBrickPowerUps,
  capPowerUpType,
  capTotalPowerUps,
  eligiblePowerUpTypes,
  ensurePreferredPowerUp,
  maxPowerUpsForLevel,
} from '../systems/powerUps';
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

  constructor(scene: Phaser.Scene, layout: LevelLayout, level: number) {
    this.group = scene.physics.add.staticGroup();

    const descriptors = buildBrickGrid({
      cols: BRICK_COLS,
      brickWidth: BRICK_WIDTH,
      brickHeight: BRICK_HEIGHT,
      gap: BRICK_GAP,
      topOffset: BRICK_TOP_OFFSET,
      canvasWidth: CANVAS_WIDTH,
      colors: BRICK_ROW_COLORS,
      cells: layout.cells,
    });

    // Decide, once, which bricks hide a power-up (and which type). Aligned to
    // the descriptor order so each entry maps to the brick built below.
    // Extra-life is gated by level: excluded from early levels and capped at one
    // per level (it stays chance-based, so it is not in every later level).
    const eligibleTypes = eligiblePowerUpTypes(
      POWERUP_TYPES,
      level,
      EXTRA_LIFE_MIN_LEVEL,
    );
    let assignments = capPowerUpType(
      assignBrickPowerUps(
        descriptors.length,
        Math.random,
        POWERUP_DROP_CHANCE,
        eligibleTypes,
      ),
      'extra-life',
      EXTRA_LIFE_MAX_PER_LEVEL,
    );

    // Cap the total power-ups for this level, reserving room for any guaranteed
    // ones so they always fit within the budget. Excess random drops are
    // trimmed at random (not biased toward the top rows).
    const guaranteed = layout.guaranteedPowerUps ?? [];
    const budget = maxPowerUpsForLevel(
      level,
      MAX_POWERUPS_LEVEL_1,
      MAX_POWERUPS_LEVEL_STEP,
    );
    assignments = capTotalPowerUps(
      assignments,
      Math.max(0, budget - guaranteed.length),
      Math.random,
    );

    // Force the level's guaranteed power-ups onto present bricks (spread out
    // across the grid), overriding their random assignment, so a designated
    // level always offers them while the remaining bricks keep the
    // deterministic drop logic above.
    if (descriptors.length > 0) {
      guaranteed.forEach((type, i) => {
        const index = Math.floor(
          (descriptors.length * (i + 1)) / (guaranteed.length + 1),
        );
        assignments[index] = type;
      });
    }

    // Guarantee at least one offensive power-up (multiball/laser) whenever the
    // level hides any power-ups, so power-ups always help progression.
    assignments = ensurePreferredPowerUp(
      assignments,
      PREFERRED_POWERUP_TYPES,
      Math.random,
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
    this.destroyOverlays(brick);
    brick.destroy();
    return { destroyed: true, row, powerUp };
  }

  /**
   * Tear down the whole grid: destroy every remaining brick's overlays and the
   * static group. The decorative overlays are loose scene Graphics (not group
   * members), so destroying the group alone would leak them onto the next level;
   * this clears them first so a level rebuild leaves nothing behind — even when
   * the level was left with bricks still in play (e.g. the developer skip).
   */
  destroy(): void {
    this.group.getChildren().forEach((child) => {
      this.destroyOverlays(child as Brick);
    });
    this.group.destroy(true);
  }

  /** Destroy a brick's decorative overlays (stripe, armor, power-up hint). */
  private destroyOverlays(brick: Brick): void {
    (
      brick.getData('hintText') as Phaser.GameObjects.Graphics | undefined
    )?.destroy();
    (
      brick.getData('decor') as Phaser.GameObjects.Graphics | undefined
    )?.destroy();
    (
      brick.getData('armor') as Phaser.GameObjects.Graphics | undefined
    )?.destroy();
  }
}
