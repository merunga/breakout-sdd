import Phaser from 'phaser';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  VAULT_BASE_COLOR,
  VAULT_BEVEL_ALPHA,
  VAULT_BEVEL_DARK_AMOUNT,
  VAULT_BEVEL_LIGHT_AMOUNT,
  VAULT_BEVEL_WIDTH,
  VAULT_TILE_SIZE,
} from '../config';
import { darken, lighten } from '../systems/color';

/** Lowest depth so the backdrop sits behind all gameplay objects and hints. */
const BACKGROUND_DEPTH = -10;

/**
 * A static, asset-free deep-blue "vault" backdrop: a tiled grid of embossed
 * bevel tiles (a lit top/left edge and a shaded bottom/right edge over a deep
 * blue base), drawn once into a {@link Phaser.GameObjects.Graphics} at the
 * lowest depth and never redrawn per frame. Purely decorative — it carries no
 * physics body and does not affect gameplay, and stays low-contrast so the
 * bright retro bricks and HUD remain legible.
 */
export class Background extends Phaser.GameObjects.Graphics {
  constructor(scene: Phaser.Scene) {
    super(scene);
    scene.add.existing(this);
    this.setDepth(BACKGROUND_DEPTH);
    this.draw();
  }

  private draw(): void {
    // Deep blue base fill.
    this.fillStyle(VAULT_BASE_COLOR, 1);
    this.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const lightEdge = lighten(VAULT_BASE_COLOR, VAULT_BEVEL_LIGHT_AMOUNT);
    const darkEdge = darken(VAULT_BASE_COLOR, VAULT_BEVEL_DARK_AMOUNT);

    // Embossed bevel tiles: a lit top/left edge and a shaded bottom/right edge
    // give the deep-blue field a tiled "vault" texture.
    for (let y = 0; y < CANVAS_HEIGHT; y += VAULT_TILE_SIZE) {
      for (let x = 0; x < CANVAS_WIDTH; x += VAULT_TILE_SIZE) {
        const right = Math.min(x + VAULT_TILE_SIZE, CANVAS_WIDTH);
        const bottom = Math.min(y + VAULT_TILE_SIZE, CANVAS_HEIGHT);

        // Lit edges: top and left.
        this.fillStyle(lightEdge, VAULT_BEVEL_ALPHA);
        this.fillRect(x, y, right - x, VAULT_BEVEL_WIDTH);
        this.fillRect(x, y, VAULT_BEVEL_WIDTH, bottom - y);

        // Shaded edges: bottom and right.
        this.fillStyle(darkEdge, VAULT_BEVEL_ALPHA);
        this.fillRect(
          x,
          bottom - VAULT_BEVEL_WIDTH,
          right - x,
          VAULT_BEVEL_WIDTH,
        );
        this.fillRect(
          right - VAULT_BEVEL_WIDTH,
          y,
          VAULT_BEVEL_WIDTH,
          bottom - y,
        );
      }
    }
  }
}
