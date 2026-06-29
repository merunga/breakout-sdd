import Phaser from 'phaser';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  END_PANEL_HEIGHT,
  END_PANEL_RADIUS,
  END_PANEL_WIDTH,
  END_SCREEN_DIM_ALPHA,
  END_SCREEN_FADE_MS,
  END_TEXT_FONT_SIZE,
  END_TITLE_FONT_SIZE,
  HUD_FONT_FAMILY,
  HUD_FONT_SIZE,
  HUD_LINE_GAP,
  HUD_LIVES_FONT_SIZE,
  HUD_MARGIN,
  HUD_POWERUP_FONT_SIZE,
  LIFE_GLYPH,
  POWERUP_CUE_MS,
  STARTING_LIVES,
  THEME,
  WIDE_PADDLE_DURATION_MS,
  type PowerUpType,
} from '../config';
import { toCssColor } from '../systems/color';
import { formatLives } from '../systems/lives';

const SCORE_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: HUD_FONT_FAMILY,
  fontSize: `${HUD_FONT_SIZE}px`,
  color: toCssColor(THEME.text),
};

const LIVES_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: HUD_FONT_FAMILY,
  fontSize: `${HUD_LIVES_FONT_SIZE}px`,
  color: toCssColor(THEME.danger),
};

const POWERUP_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: HUD_FONT_FAMILY,
  fontSize: `${HUD_POWERUP_FONT_SIZE}px`,
  color: toCssColor(THEME.accent),
};

/**
 * HUD and overlays for score, lives, and the end-game screens.
 *
 * Pure presentation: it holds no game logic. It reads `GameScene` state events
 * (`score-changed`, `lives-changed`, `game-over`, `level-cleared`) and the
 * `powerup-collected` / `powerup-expired` events, and renders the styled HUD,
 * power-up cues, and the Game Over / Victory screens. Runs on top of `GameScene`
 * via `scene.launch()` and persists across `GameScene` restarts.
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
      .text(HUD_MARGIN, HUD_MARGIN, this.scoreLabel(0), SCORE_STYLE)
      .setOrigin(0, 0);
    this.livesText = this.add
      .text(
        CANVAS_WIDTH - HUD_MARGIN,
        HUD_MARGIN,
        this.livesLabel(STARTING_LIVES),
        LIVES_STYLE,
      )
      .setOrigin(1, 0);
    this.powerUpText = this.add
      .text(HUD_MARGIN, HUD_MARGIN + HUD_LINE_GAP, '', POWERUP_STYLE)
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
    return formatLives(lives, LIFE_GLYPH);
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
    // Presentation-only cue for any collected power-up.
    this.showPowerUpCue(payload.type);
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

  /** Brief, self-destructing toast announcing a collected power-up. */
  private showPowerUpCue(type: PowerUpType): void {
    const label = type === 'wide-paddle' ? 'Wide Paddle!' : 'Multiball!';
    const cue = this.add
      .text(CANVAS_WIDTH / 2, HUD_MARGIN + HUD_LINE_GAP, label, {
        fontFamily: HUD_FONT_FAMILY,
        fontSize: `${HUD_POWERUP_FONT_SIZE}px`,
        color: toCssColor(THEME.accent),
      })
      .setOrigin(0.5, 0);
    this.tweens.add({
      targets: cue,
      alpha: 0,
      y: cue.y - HUD_LINE_GAP,
      duration: POWERUP_CUE_MS,
      ease: 'Quad.easeOut',
      onComplete: () => cue.destroy(),
    });
  }

  /** Hide the active wide-paddle countdown. */
  private clearWidePaddleIndicator(): void {
    this.widePaddleEndsAt = undefined;
    this.powerUpText.setText('');
  }

  private readonly onGameOver = (payload: { score: number }): void => {
    this.showEndScreen('Game Over', payload.score, THEME.danger);
  };

  private readonly onLevelCleared = (): void => {
    this.showEndScreen('You Win', this.score, THEME.success);
  };

  /**
   * Render a styled end screen: a dimmed layer, an accent-bordered panel, the
   * final score, and a restart prompt, fading in gently. The accent color
   * distinguishes loss from win.
   */
  private showEndScreen(
    title: string,
    finalScore: number,
    accentColor: number,
  ): void {
    if (this.endScreen) {
      return;
    }

    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;

    const dim = this.add
      .rectangle(
        0,
        0,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
        THEME.background,
        END_SCREEN_DIM_ALPHA,
      )
      .setOrigin(0, 0);

    const panel = this.add.graphics();
    const panelX = centerX - END_PANEL_WIDTH / 2;
    const panelY = centerY - END_PANEL_HEIGHT / 2;
    panel.fillStyle(THEME.surface, 1);
    panel.fillRoundedRect(
      panelX,
      panelY,
      END_PANEL_WIDTH,
      END_PANEL_HEIGHT,
      END_PANEL_RADIUS,
    );
    panel.lineStyle(3, accentColor, 1);
    panel.strokeRoundedRect(
      panelX,
      panelY,
      END_PANEL_WIDTH,
      END_PANEL_HEIGHT,
      END_PANEL_RADIUS,
    );

    const titleText = this.add
      .text(centerX, centerY - 56, title, {
        fontFamily: HUD_FONT_FAMILY,
        fontSize: `${END_TITLE_FONT_SIZE}px`,
        color: toCssColor(accentColor),
      })
      .setOrigin(0.5);
    const scoreText = this.add
      .text(centerX, centerY + 4, `Final Score: ${finalScore}`, {
        fontFamily: HUD_FONT_FAMILY,
        fontSize: `${END_TEXT_FONT_SIZE}px`,
        color: toCssColor(THEME.text),
      })
      .setOrigin(0.5);
    const hintText = this.add
      .text(centerX, centerY + 52, 'Press Space or click to restart', {
        fontFamily: HUD_FONT_FAMILY,
        fontSize: `${END_TEXT_FONT_SIZE}px`,
        color: toCssColor(THEME.textMuted),
      })
      .setOrigin(0.5);

    this.endScreen = this.add
      .container(0, 0, [dim, panel, titleText, scoreText, hintText])
      .setAlpha(0);
    this.tweens.add({
      targets: this.endScreen,
      alpha: 1,
      duration: END_SCREEN_FADE_MS,
      ease: 'Quad.easeOut',
    });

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
