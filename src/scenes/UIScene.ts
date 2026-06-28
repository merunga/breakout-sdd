import Phaser from 'phaser';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  STARTING_LIVES,
  WIDE_PADDLE_DURATION_MS,
  type PowerUpType,
} from '../config';

const HUD_MARGIN = 16;

const HUD_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'monospace',
  fontSize: '20px',
  color: '#ffffff',
};

/**
 * HUD and overlays for score, lives, and the end-game screens.
 *
 * Pure presentation: it holds no game logic. It reads `GameScene` state events
 * (`score-changed`, `lives-changed`, `game-over`, `level-cleared`) and renders
 * the HUD and Game Over / Victory screens. Runs on top of `GameScene` via
 * `scene.launch()` and persists across `GameScene` restarts.
 */
export class UIScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private powerUpText!: Phaser.GameObjects.Text;
  private endScreen: Phaser.GameObjects.Container | undefined;
  private score = 0;
  /** Scene-clock timestamp (ms) when the wide-paddle effect ends, if active. */
  private widePaddleEndsAt: number | undefined;

  constructor() {
    super('UIScene');
  }

  create(): void {
    this.score = 0;
    this.widePaddleEndsAt = undefined;

    this.scoreText = this.add
      .text(HUD_MARGIN, HUD_MARGIN, this.scoreLabel(0), HUD_STYLE)
      .setOrigin(0, 0);
    this.livesText = this.add
      .text(
        CANVAS_WIDTH - HUD_MARGIN,
        HUD_MARGIN,
        this.livesLabel(STARTING_LIVES),
        HUD_STYLE,
      )
      .setOrigin(1, 0);
    this.powerUpText = this.add
      .text(HUD_MARGIN, HUD_MARGIN + 28, '', HUD_STYLE)
      .setOrigin(0, 0);

    const game = this.scene.get('GameScene');
    game.events.on('score-changed', this.onScoreChanged, this);
    game.events.on('lives-changed', this.onLivesChanged, this);
    game.events.on('game-over', this.onGameOver, this);
    game.events.on('level-cleared', this.onLevelCleared, this);
    game.events.on('powerup-collected', this.onPowerUpCollected, this);
    game.events.on('powerup-expired', this.onPowerUpExpired, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      game.events.off('score-changed', this.onScoreChanged, this);
      game.events.off('lives-changed', this.onLivesChanged, this);
      game.events.off('game-over', this.onGameOver, this);
      game.events.off('level-cleared', this.onLevelCleared, this);
      game.events.off('powerup-collected', this.onPowerUpCollected, this);
      game.events.off('powerup-expired', this.onPowerUpExpired, this);
    });
  }

  override update(): void {
    if (this.widePaddleEndsAt === undefined) {
      return;
    }
    const remainingMs = Math.max(0, this.widePaddleEndsAt - this.time.now);
    this.powerUpText.setText(`Wide: ${Math.ceil(remainingMs / 1000)}s`);
  }

  private scoreLabel(score: number): string {
    return `Score: ${score}`;
  }

  private livesLabel(lives: number): string {
    return `Lives: ${lives}`;
  }

  // Arrow properties: stable bound references so the same handler can be
  // removed on shutdown (and to satisfy @typescript-eslint/unbound-method).
  private readonly onScoreChanged = (payload: { score: number }): void => {
    this.score = payload.score;
    this.scoreText.setText(this.scoreLabel(payload.score));
  };

  private readonly onLivesChanged = (payload: { lives: number }): void => {
    this.livesText.setText(this.livesLabel(payload.lives));
  };

  private readonly onPowerUpCollected = (payload: {
    type: PowerUpType;
  }): void => {
    // Wide paddle is time-boxed: (re)start the HUD countdown. Multiball is
    // instantaneous, so it shows no indicator.
    if (payload.type === 'wide-paddle') {
      this.widePaddleEndsAt = this.time.now + WIDE_PADDLE_DURATION_MS;
    }
  };

  private readonly onPowerUpExpired = (payload: {
    type: PowerUpType;
  }): void => {
    if (payload.type === 'wide-paddle') {
      this.clearWidePaddleIndicator();
    }
  };

  /** Hide the active wide-paddle countdown. */
  private clearWidePaddleIndicator(): void {
    this.widePaddleEndsAt = undefined;
    this.powerUpText.setText('');
  }

  private readonly onGameOver = (payload: { score: number }): void => {
    this.showEndScreen('Game Over', payload.score);
  };

  private readonly onLevelCleared = (): void => {
    this.showEndScreen('You Win', this.score);
  };

  /** Render a dimmed end screen with the final score and restart prompt. */
  private showEndScreen(title: string, finalScore: number): void {
    if (this.endScreen) {
      return;
    }

    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;
    const backdrop = this.add
      .rectangle(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, 0x000000, 0.6)
      .setOrigin(0, 0);
    const titleText = this.add
      .text(centerX, centerY - 48, title, {
        fontFamily: 'monospace',
        fontSize: '48px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const scoreText = this.add
      .text(centerX, centerY + 8, `Final Score: ${finalScore}`, HUD_STYLE)
      .setOrigin(0.5);
    const hintText = this.add
      .text(centerX, centerY + 48, 'Press Space or click to restart', HUD_STYLE)
      .setOrigin(0.5);

    this.endScreen = this.add.container(0, 0, [
      backdrop,
      titleText,
      scoreText,
      hintText,
    ]);

    this.input.keyboard?.once('keydown-SPACE', this.restart, this);
    this.input.once('pointerdown', this.restart, this);
  }

  /** Dismiss the end screen, reset the HUD, and restart the gameplay scene. */
  private readonly restart = (): void => {
    if (!this.endScreen) {
      return;
    }

    this.input.keyboard?.off('keydown-SPACE', this.restart, this);
    this.input.off('pointerdown', this.restart, this);

    this.endScreen.destroy();
    this.endScreen = undefined;

    this.score = 0;
    this.scoreText.setText(this.scoreLabel(0));
    this.livesText.setText(this.livesLabel(STARTING_LIVES));
    // A restart mid-effect won't emit `powerup-expired`, so clear it here.
    this.clearWidePaddleIndicator();

    this.scene.get('GameScene').scene.restart();
  };
}
