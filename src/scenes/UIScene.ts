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
  HUD_FONT_STYLE,
  HUD_LETTER_SPACING,
  HUD_LINE_GAP,
  HUD_MARGIN,
  HUD_NUP_FONT_SIZE,
  HUD_POWERUP_FONT_SIZE,
  HUD_SCORE_LABEL_FONT_SIZE,
  HUD_SCORE_VALUE_FONT_SIZE,
  HUD_SHADOW_BLUR,
  HUD_SHADOW_COLOR,
  HUD_SHADOW_OFFSET,
  POWERUP_CUE_MS,
  STARTING_LIVES,
  THEME,
  WIDE_PADDLE_DURATION_MS,
  LASER_DURATION_MS,
  SLOW_BALL_DURATION_MS,
  STICKY_DURATION_MS,
  type PowerUpType,
} from '../config';
import { toCssColor } from '../systems/color';
import { formatLivesIndicator } from '../systems/lives';

/** Build a chunky retro HUD text style (asset-free: bold, spaced, shadowed). */
function retroStyle(
  sizePx: number,
  color: number,
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: HUD_FONT_FAMILY,
    fontSize: `${sizePx}px`,
    fontStyle: HUD_FONT_STYLE,
    color: toCssColor(color),
    letterSpacing: HUD_LETTER_SPACING,
    shadow: {
      offsetX: HUD_SHADOW_OFFSET,
      offsetY: HUD_SHADOW_OFFSET,
      color: HUD_SHADOW_COLOR,
      blur: HUD_SHADOW_BLUR,
      fill: true,
    },
  };
}

const NUP_STYLE = retroStyle(HUD_NUP_FONT_SIZE, THEME.success);
const SCORE_STYLE = retroStyle(HUD_FONT_SIZE, THEME.text);
const SCORE_LABEL_STYLE = retroStyle(
  HUD_SCORE_LABEL_FONT_SIZE,
  THEME.textMuted,
);
const SCORE_VALUE_STYLE = retroStyle(HUD_SCORE_VALUE_FONT_SIZE, THEME.accent);
const POWERUP_STYLE = retroStyle(HUD_POWERUP_FONT_SIZE, THEME.accent);

/**
 * Duration (ms) of each time-boxed effect, keyed by power-up type. Only types
 * present here get a HUD countdown; instant effects (multiball, extra-life) are
 * absent and so never show an indicator.
 */
const EFFECT_DURATIONS: Partial<Record<PowerUpType, number>> = {
  'wide-paddle': WIDE_PADDLE_DURATION_MS,
  laser: LASER_DURATION_MS,
  'slow-ball': SLOW_BALL_DURATION_MS,
  sticky: STICKY_DURATION_MS,
};

/** Short HUD countdown label per time-boxed effect. */
const EFFECT_LABELS: Partial<Record<PowerUpType, string>> = {
  'wide-paddle': 'WIDE',
  laser: 'LASER',
  'slow-ball': 'SLOW',
  sticky: 'STICKY',
};

/** Toast label shown briefly when any power-up is collected. */
const CUE_LABELS: Record<PowerUpType, string> = {
  'wide-paddle': 'WIDE PADDLE!',
  multiball: 'MULTIBALL!',
  laser: 'LASER!',
  'slow-ball': 'SLOW BALL!',
  sticky: 'STICKY PADDLE!',
  'extra-life': 'EXTRA LIFE!',
};

/**
 * HUD and overlays for score, lives, and the end-game screens — a chunky retro
 * arcade look (asset-free styled monospace).
 *
 * Pure presentation: it holds no game logic. It reads `GameScene` state events
 * (`score-changed`, `lives-changed`, `game-over`, `level-cleared`) and the
 * `powerup-collected` / `powerup-expired` events, and renders the styled HUD,
 * power-up cues, and the Game Over / Victory screens. Runs on top of `GameScene`
 * via `scene.launch()` and persists across `GameScene` restarts.
 */
export class UIScene extends Phaser.Scene {
  /** Top-left arcade `NUP` lives indicator. */
  private nupText!: Phaser.GameObjects.Text;
  /** Top-left score readout under the `NUP` indicator. */
  private scoreText!: Phaser.GameObjects.Text;
  /** Center score value (under the `SCORE` label). */
  private centerScoreText!: Phaser.GameObjects.Text;
  /** Bottom-right active power-up indicator (one countdown line per effect). */
  private powerUpText!: Phaser.GameObjects.Text;
  private endScreen: Phaser.GameObjects.Container | undefined;
  private score = 0;
  /**
   * Active time-boxed effects → scene-clock timestamp (ms) when each ends.
   * Multiple effects can be active at once; each renders its own countdown.
   */
  private readonly activeEffects = new Map<PowerUpType, number>();

  constructor() {
    super('UIScene');
  }

  create(): void {
    this.score = 0;
    this.activeEffects.clear();

    // Top-left: NUP lives indicator with the score below it.
    this.nupText = this.add
      .text(
        HUD_MARGIN,
        HUD_MARGIN,
        formatLivesIndicator(STARTING_LIVES),
        NUP_STYLE,
      )
      .setOrigin(0, 0);
    this.scoreText = this.add
      .text(
        HUD_MARGIN,
        HUD_MARGIN + HUD_NUP_FONT_SIZE + 6,
        this.scoreLabel(0),
        SCORE_STYLE,
      )
      .setOrigin(0, 0);

    // Center: SCORE label + value.
    this.add
      .text(CANVAS_WIDTH / 2, HUD_MARGIN, 'SCORE', SCORE_LABEL_STYLE)
      .setOrigin(0.5, 0);
    this.centerScoreText = this.add
      .text(
        CANVAS_WIDTH / 2,
        HUD_MARGIN + HUD_SCORE_LABEL_FONT_SIZE + 4,
        '0',
        SCORE_VALUE_STYLE,
      )
      .setOrigin(0.5, 0);

    // Bottom-right: active power-up indicator.
    this.powerUpText = this.add
      .text(
        CANVAS_WIDTH - HUD_MARGIN,
        CANVAS_HEIGHT - HUD_MARGIN,
        '',
        POWERUP_STYLE,
      )
      .setOrigin(1, 1);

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
    if (this.activeEffects.size === 0) {
      this.powerUpText.setText('');
      return;
    }
    // One countdown line per active effect, stacked bottom-right.
    const lines: string[] = [];
    for (const [type, endsAt] of this.activeEffects) {
      const remainingMs = Math.max(0, endsAt - this.time.now);
      lines.push(
        `${EFFECT_LABELS[type] ?? ''} ${Math.ceil(remainingMs / 1000)}s`,
      );
    }
    this.powerUpText.setText(lines.join('\n'));
  }

  private scoreLabel(score: number): string {
    return `${score}`;
  }

  // Arrow properties: stable bound references so the same handler can be
  // removed on shutdown (and to satisfy @typescript-eslint/unbound-method).
  private readonly onScoreChanged = (payload: { score: number }): void => {
    this.score = payload.score;
    this.scoreText.setText(this.scoreLabel(payload.score));
    this.centerScoreText.setText(this.scoreLabel(payload.score));
  };

  private readonly onLivesChanged = (payload: { lives: number }): void => {
    this.nupText.setText(formatLivesIndicator(payload.lives));
  };

  private readonly onPowerUpCollected = (payload: {
    type: PowerUpType;
  }): void => {
    // Presentation-only cue for any collected power-up.
    this.showPowerUpCue(payload.type);
    // Time-boxed effects (re)start their HUD countdown; instant effects
    // (multiball, extra-life) have no duration here and so show no indicator.
    const duration = EFFECT_DURATIONS[payload.type];
    if (duration !== undefined) {
      this.activeEffects.set(payload.type, this.time.now + duration);
    }
  };

  private readonly onPowerUpExpired = (payload: {
    type: PowerUpType;
  }): void => {
    this.activeEffects.delete(payload.type);
  };

  /** Brief, self-destructing toast announcing a collected power-up. */
  private showPowerUpCue(type: PowerUpType): void {
    const label = CUE_LABELS[type];
    const cue = this.add
      .text(
        CANVAS_WIDTH - HUD_MARGIN,
        CANVAS_HEIGHT - HUD_MARGIN - HUD_LINE_GAP,
        label,
        retroStyle(HUD_POWERUP_FONT_SIZE, THEME.success),
      )
      .setOrigin(1, 1);
    this.tweens.add({
      targets: cue,
      alpha: 0,
      y: cue.y - HUD_LINE_GAP,
      duration: POWERUP_CUE_MS,
      ease: 'Quad.easeOut',
      onComplete: () => cue.destroy(),
    });
  }

  /** Clear all active-effect countdowns (e.g. on a mid-effect restart). */
  private clearActiveEffects(): void {
    this.activeEffects.clear();
    this.powerUpText.setText('');
  }

  private readonly onGameOver = (payload: { score: number }): void => {
    this.showEndScreen('GAME OVER', payload.score, THEME.danger);
  };

  private readonly onLevelCleared = (): void => {
    this.showEndScreen('YOU WIN', this.score, THEME.success);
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
      .text(
        centerX,
        centerY - 56,
        title,
        retroStyle(END_TITLE_FONT_SIZE, accentColor),
      )
      .setOrigin(0.5);
    const scoreText = this.add
      .text(
        centerX,
        centerY + 4,
        `FINAL SCORE: ${finalScore}`,
        retroStyle(END_TEXT_FONT_SIZE, THEME.text),
      )
      .setOrigin(0.5);
    const hintText = this.add
      .text(
        centerX,
        centerY + 52,
        'Press Space or click to restart',
        retroStyle(END_TEXT_FONT_SIZE, THEME.textMuted),
      )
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
    this.centerScoreText.setText(this.scoreLabel(0));
    this.nupText.setText(formatLivesIndicator(STARTING_LIVES));
    // A restart mid-effect won't emit `powerup-expired`, so clear them here.
    this.clearActiveEffects();

    this.scene.get('GameScene').scene.restart();
  };
}
