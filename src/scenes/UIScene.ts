import Phaser from 'phaser';
import {
  AUDIO_MUTE_KEY,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  END_PANEL_HEIGHT,
  END_PANEL_RADIUS,
  END_PANEL_WIDTH,
  END_SCREEN_DIM_ALPHA,
  END_SCREEN_FADE_MS,
  END_TEXT_FONT_SIZE,
  END_TITLE_FONT_SIZE,
  HIGH_SCORES_MAX,
  HUD_FONT_FAMILY,
  HUD_FONT_STYLE,
  HUD_LETTER_SPACING,
  HUD_LINE_GAP,
  HUD_MARGIN,
  HUD_NUP_FONT_SIZE,
  HUD_POWERUP_FONT_SIZE,
  HUD_SHADOW_BLUR,
  HUD_SHADOW_COLOR,
  HUD_SHADOW_OFFSET,
  INITIALS_LENGTH,
  POWERUP_CUE_MS,
  STARTING_LIVES,
  THEME,
  TOTAL_LEVELS,
  WIDE_PADDLE_DURATION_MS,
  LASER_DURATION_MS,
  SLOW_BALL_DURATION_MS,
  STICKY_DURATION_MS,
  type PowerUpType,
} from '../config';
import { toCssColor } from '../systems/color';
import { formatLivesIndicator } from '../systems/lives';
import {
  insert,
  loadHighScores,
  qualifies,
  saveHighScores,
  type HighScoreTable,
} from '../systems/highScores';
import { loadAudioMuted, saveAudioMuted } from '../systems/audioSettings';
import { AudioManager } from '../objects/AudioManager';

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

// Lives, score, and level share one green single-line HUD style.
const NUP_STYLE = retroStyle(HUD_NUP_FONT_SIZE, THEME.success);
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
 * (`score-changed`, `lives-changed`, `level-changed`, `game-over`, `game-won`,
 * `paused`, `resumed`) and the `powerup-collected` / `powerup-expired` events,
 * and renders the styled HUD, the level readout and "LEVEL n" banner, power-up
 * cues, the welcome and pause overlays, and the Game Over / Victory screens.
 * Runs on top of `GameScene` via `scene.launch()` and persists across
 * `GameScene` restarts (so the welcome screen shows only at initial start).
 */
export class UIScene extends Phaser.Scene {
  /** Top-left arcade `NUP` lives indicator. */
  private nupText!: Phaser.GameObjects.Text;
  /**
   * Top-center readout showing the live score and the high score together on one
   * centered line (`SCORE <n>   HI <m>`), matching the lives/level HUD style.
   */
  private centerScoreText!: Phaser.GameObjects.Text;
  /** Current live score, retained so the combined `SCORE`/`HI` line can be rebuilt. */
  private currentScore = 0;
  /** Bottom-right active power-up indicator (one countdown line per effect). */
  private powerUpText!: Phaser.GameObjects.Text;
  /** Top-right current-level readout. */
  private levelText!: Phaser.GameObjects.Text;
  /** Bottom-left audio on/off indicator, toggled by the mute key. */
  private muteText!: Phaser.GameObjects.Text;
  /** Drives all sound: subscribes to GameScene events and owns mute + music. */
  private audioManager!: AudioManager;
  /**
   * In-memory high-score table — the source of truth after load. Loaded once in
   * `create()` (UIScene persists across GameScene restarts) and updated when a
   * qualifying run's initials are confirmed, so the HUD and welcome screen
   * reflect freshly persisted scores without a page reload.
   */
  private highScores: HighScoreTable = [];
  /** Initials-entry overlay, present only while awaiting initials for a qualifying run. */
  private initialsOverlay: Phaser.GameObjects.Container | undefined;
  /** The three-slot display inside the initials overlay (e.g. `A B _`). */
  private initialsSlotsText: Phaser.GameObjects.Text | undefined;
  /** Letters entered so far for the current initials prompt (0..`INITIALS_LENGTH`). */
  private initialsInput = '';
  /** The end screen to show once the initials prompt is confirmed/dismissed. */
  private pendingEnd:
    | { title: string; score: number; accentColor: number }
    | undefined;
  private endScreen: Phaser.GameObjects.Container | undefined;
  /** Pause overlay container, present only while the game is paused. */
  private pausedOverlay: Phaser.GameObjects.Container | undefined;
  /** Restart confirmation dialog, present only while awaiting confirm/cancel. */
  private restartConfirm: Phaser.GameObjects.Container | undefined;
  /** Welcome/controls overlay, shown once at initial start. */
  private welcomeScreen: Phaser.GameObjects.Container | undefined;
  /**
   * Active time-boxed effects → scene-clock timestamp (ms) when each ends.
   * Multiple effects can be active at once; each renders its own countdown.
   */
  private readonly activeEffects = new Map<PowerUpType, number>();

  constructor() {
    super('UIScene');
  }

  create(): void {
    this.activeEffects.clear();

    // Load the persisted high-score table once; it is the source of truth for
    // the HUD `HI` readout, the qualify check, and the welcome-screen list.
    this.highScores = loadHighScores();

    // One green single-line row across the top: lives (left), score (center),
    // level (right).
    this.nupText = this.add
      .text(
        HUD_MARGIN,
        HUD_MARGIN,
        formatLivesIndicator(STARTING_LIVES),
        NUP_STYLE,
      )
      .setOrigin(0, 0);
    // Score and high score share one centered line: `SCORE <n>   HI <m>`.
    this.currentScore = 0;
    this.centerScoreText = this.add
      .text(CANVAS_WIDTH / 2, HUD_MARGIN, this.scoreHudLabel(0), NUP_STYLE)
      .setOrigin(0.5, 0);
    this.levelText = this.add
      .text(
        CANVAS_WIDTH - HUD_MARGIN,
        HUD_MARGIN,
        this.levelLabel(1),
        NUP_STYLE,
      )
      .setOrigin(1, 0);

    // Bottom-right: active power-up indicator.
    this.powerUpText = this.add
      .text(
        CANVAS_WIDTH - HUD_MARGIN,
        CANVAS_HEIGHT - HUD_MARGIN,
        '',
        POWERUP_STYLE,
      )
      .setOrigin(1, 1);

    // Bottom-left: audio on/off indicator (toggled with the mute key).
    this.muteText = this.add
      .text(HUD_MARGIN, CANVAS_HEIGHT - HUD_MARGIN, '', POWERUP_STYLE)
      .setOrigin(0, 1);

    const game = this.scene.get('GameScene');

    // One audio manager for the whole session (UIScene persists across
    // GameScene restarts): it subscribes to GameScene's gameplay events and
    // owns mute + music. Seed it with the persisted mute preference.
    this.audioManager = new AudioManager(game.events, loadAudioMuted());
    this.updateMuteIndicator();

    game.events.on('score-changed', this.onScoreChanged, this);
    game.events.on('lives-changed', this.onLivesChanged, this);
    game.events.on('level-changed', this.onLevelChanged, this);
    game.events.on('game-over', this.onGameOver, this);
    game.events.on('game-won', this.onGameWon, this);
    game.events.on('powerup-collected', this.onPowerUpCollected, this);
    game.events.on('powerup-expired', this.onPowerUpExpired, this);

    // Pause/resume is owned here (UIScene is never paused, so it always
    // receives keys). A single toggle listener per key avoids the pause and
    // resume both firing on one press.
    this.input.keyboard?.on('keydown-P', this.onPauseKey, this);
    this.input.keyboard?.on('keydown-ESC', this.onPauseKey, this);
    this.input.keyboard?.on(`keydown-${AUDIO_MUTE_KEY}`, this.onMuteKey, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      game.events.off('score-changed', this.onScoreChanged, this);
      game.events.off('lives-changed', this.onLivesChanged, this);
      game.events.off('level-changed', this.onLevelChanged, this);
      game.events.off('game-over', this.onGameOver, this);
      game.events.off('game-won', this.onGameWon, this);
      game.events.off('powerup-collected', this.onPowerUpCollected, this);
      game.events.off('powerup-expired', this.onPowerUpExpired, this);
      this.input.keyboard?.off('keydown-P', this.onPauseKey, this);
      this.input.keyboard?.off('keydown-ESC', this.onPauseKey, this);
      this.input.keyboard?.off(
        `keydown-${AUDIO_MUTE_KEY}`,
        this.onMuteKey,
        this,
      );
      this.input.keyboard?.off('keydown', this.onInitialsKey, this);
      this.audioManager.destroy();
    });

    // Initial start only (UIScene persists across GameScene restarts, so this
    // create() runs once): show the welcome/controls screen and hold gameplay.
    this.showWelcomeScreen();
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

  /** Combined centered HUD line: the live score next to the high score. */
  private scoreHudLabel(score: number): string {
    return `SCORE ${score}   HI ${this.bestScore()}`;
  }

  private levelLabel(level: number): string {
    return `LEVEL ${level}`;
  }

  /** Highest persisted score, or 0 when the table is empty. */
  private bestScore(): number {
    return this.highScores[0]?.score ?? 0;
  }

  /**
   * Welcome-screen high-score block: a "HIGH SCORES" heading followed by up to
   * `HIGH_SCORES_MAX` `rank  initials  score` rows, or a single graceful line
   * when the table is empty.
   */
  private highScoreLines(): string[] {
    if (this.highScores.length === 0) {
      return ['HIGH SCORES', 'No high scores yet'];
    }
    const entries = this.highScores.slice(0, HIGH_SCORES_MAX);
    // Right-align the score column so every row is the same width; with the
    // monospace HUD font, centering each line then keeps the columns aligned.
    const scoreWidth = Math.max(
      ...entries.map((entry) => String(entry.score).length),
    );
    const rows = entries.map(
      (entry, i) =>
        `${i + 1}  ${entry.initials}  ${String(entry.score).padStart(scoreWidth)}`,
    );
    return ['HIGH SCORES', ...rows];
  }

  // Arrow properties: stable bound references so the same handler can be
  // removed on shutdown (and to satisfy @typescript-eslint/unbound-method).
  private readonly onScoreChanged = (payload: { score: number }): void => {
    this.currentScore = payload.score;
    this.centerScoreText.setText(this.scoreHudLabel(payload.score));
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
    this.handleGameEnd('GAME OVER', payload.score, THEME.danger);
  };

  private readonly onGameWon = (payload: { score: number }): void => {
    this.handleGameEnd('YOU WIN', payload.score, THEME.success);
  };

  /**
   * End-of-run flow: a qualifying score prompts for initials first (the end
   * screen follows on confirm); a non-qualifying score goes straight to the end
   * screen.
   */
  private handleGameEnd(
    title: string,
    score: number,
    accentColor: number,
  ): void {
    if (qualifies(this.highScores, score)) {
      this.showInitialsEntry(title, score, accentColor);
    } else {
      this.showEndScreen(title, score, accentColor);
    }
  }

  /**
   * Update the HUD level readout and, on an advance (level > 1), show the
   * "LEVEL n" banner. A level change starts a fresh board, so clear any active
   * effect countdowns (they were reset by the scene's level transition).
   */
  private readonly onLevelChanged = (payload: { level: number }): void => {
    this.levelText.setText(this.levelLabel(payload.level));
    this.clearActiveEffects();
    if (payload.level > 1) {
      this.showLevelBanner(payload.level);
    }
  };

  /** Brief, self-dismissing centered banner announcing a new level. */
  private showLevelBanner(level: number): void {
    const banner = this.add
      .text(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2,
        `LEVEL ${level}`,
        retroStyle(END_TITLE_FONT_SIZE, THEME.accent),
      )
      .setOrigin(0.5);
    this.tweens.add({
      targets: banner,
      alpha: 0,
      y: banner.y - HUD_LINE_GAP,
      duration: END_SCREEN_FADE_MS * 4,
      ease: 'Quad.easeOut',
      onComplete: () => banner.destroy(),
    });
  }

  /** Toggle audio mute, persist the new preference, and refresh the indicator. */
  private readonly onMuteKey = (): void => {
    const muted = this.audioManager.toggleMute();
    saveAudioMuted(muted);
    this.updateMuteIndicator();
  };

  /** Reflect the current mute state in the bottom-left indicator. */
  private updateMuteIndicator(): void {
    const muted = this.audioManager.isMuted;
    this.muteText.setText(muted ? 'SOUND OFF' : 'SOUND ON');
    this.muteText.setColor(toCssColor(muted ? THEME.textMuted : THEME.accent));
  }

  /**
   * P/Esc toggle: pause if playing, resume if paused. Ignored while the welcome
   * or an end screen is shown. One persistent listener per key handles both
   * directions, so a single press never pauses and resumes at once.
   */
  private readonly onPauseKey = (): void => {
    if (this.welcomeScreen || this.endScreen || this.initialsOverlay) {
      return;
    }
    // While the restart confirmation is up, P/Esc must not toggle pause (that
    // would strand or dismiss the dialog inconsistently) — ignore them.
    if (this.restartConfirm) {
      return;
    }
    if (this.pausedOverlay) {
      this.resumeFromPause();
    } else {
      this.pauseGame();
    }
  };

  /** Pause gameplay and show the "PAUSED" overlay (with a RESTART button). */
  private pauseGame(): void {
    this.scene.pause('GameScene');
    this.audioManager.suspend();
    this.pausedOverlay = this.buildOverlayPanel('PAUSED', THEME.accent, [
      'Press P or Esc to resume',
    ]);

    // Clickable RESTART button. Activating it asks for confirmation first (a
    // mid-game restart discards the run) rather than restarting immediately.
    const restartButton = this.makeOverlayButton(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 52,
      '[ RESTART ]',
      THEME.danger,
      this.askRestartConfirm,
    );
    this.pausedOverlay.add(restartButton);
  }

  /**
   * Build a clickable overlay text button that hover-highlights and runs
   * `onClick`. Shared by the paused overlay and the restart confirmation.
   */
  private makeOverlayButton(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const button = this.add
      .text(x, y, label, retroStyle(END_TEXT_FONT_SIZE, color))
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    button.on('pointerover', () => button.setColor(toCssColor(THEME.text)));
    button.on('pointerout', () => button.setColor(toCssColor(color)));
    button.on('pointerdown', onClick, this);
    return button;
  }

  /**
   * Show the restart confirmation over the paused overlay (which is hidden while
   * it is up). The game stays paused; only CONFIRM restarts, CANCEL returns to
   * the paused overlay with the run intact.
   */
  private readonly askRestartConfirm = (): void => {
    if (!this.pausedOverlay || this.restartConfirm) {
      return;
    }
    this.pausedOverlay.setVisible(false);
    this.restartConfirm = this.buildOverlayPanel('RESTART?', THEME.danger, [
      'Your current run will be lost.',
    ]);
    const confirm = this.makeOverlayButton(
      CANVAS_WIDTH / 2 - 90,
      CANVAS_HEIGHT / 2 + 52,
      '[ CONFIRM ]',
      THEME.danger,
      this.confirmRestart,
    );
    const cancel = this.makeOverlayButton(
      CANVAS_WIDTH / 2 + 90,
      CANVAS_HEIGHT / 2 + 52,
      '[ CANCEL ]',
      THEME.accent,
      this.cancelRestart,
    );
    this.restartConfirm.add([confirm, cancel]);
  };

  /** Dismiss the confirmation and restore the paused overlay (no restart). */
  private readonly cancelRestart = (): void => {
    if (!this.restartConfirm) {
      return;
    }
    this.restartConfirm.destroy();
    this.restartConfirm = undefined;
    this.pausedOverlay?.setVisible(true);
  };

  /** Tear down the "PAUSED" overlay and resume gameplay. */
  private resumeFromPause(): void {
    if (!this.pausedOverlay) {
      return;
    }
    this.pausedOverlay.destroy();
    this.pausedOverlay = undefined;
    this.scene.resume('GameScene');
    this.audioManager.resume();
  }

  /**
   * Show the welcome/controls screen at initial start and hold gameplay by
   * pausing `GameScene`. Space or a click dismisses it and begins play.
   */
  private showWelcomeScreen(): void {
    if (this.welcomeScreen) {
      return;
    }
    this.welcomeScreen = this.buildOverlayPanel('BREAKOUT', THEME.accent, [
      `Clear all ${TOTAL_LEVELS} levels`,
      'Move paddle: Left/Right keys or mouse',
      'Launch / fire: Space',
      'Pause: P or Esc',
      'Press Space or click to start',
      '',
      ...this.highScoreLines(),
    ]);
    this.scene.pause('GameScene');
    this.input.keyboard?.once('keydown-SPACE', this.startGame, this);
    this.input.once('pointerdown', this.startGame, this);
  }

  /** Dismiss the welcome screen and start play (resume `GameScene`). */
  private readonly startGame = (): void => {
    if (!this.welcomeScreen) {
      return;
    }
    this.input.keyboard?.off('keydown-SPACE', this.startGame, this);
    this.input.off('pointerdown', this.startGame, this);
    this.welcomeScreen.destroy();
    this.welcomeScreen = undefined;
    // First user gesture: unlock the audio context (autoplay policy) and start
    // the background-music loop.
    this.audioManager.unlock();
    this.scene.resume('GameScene');
  };

  /**
   * Build a dimmed, accent-bordered panel with a title and body lines, fading
   * in — the shared look for the welcome and pause overlays (same styling as
   * the end screens).
   */
  private buildOverlayPanel(
    title: string,
    accentColor: number,
    lines: readonly string[],
  ): Phaser.GameObjects.Container {
    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;

    // Create the texts first so the panel can size itself to the widest line.
    const titleText = this.add
      .text(centerX, 0, title, retroStyle(END_TITLE_FONT_SIZE, accentColor))
      .setOrigin(0.5);
    const bodyTexts = lines.map((line) =>
      this.add
        .text(centerX, 0, line, retroStyle(END_TEXT_FONT_SIZE, THEME.text))
        .setOrigin(0.5),
    );

    // Panel grows to fit its content (never below the default), so long
    // instruction lines stay inside the box.
    const paddingX = 48;
    const widest = Math.max(titleText.width, ...bodyTexts.map((t) => t.width));
    const panelWidth = Math.max(END_PANEL_WIDTH, widest + paddingX * 2);
    const panelX = centerX - panelWidth / 2;

    // Grow the panel height too, so a tall body (e.g. the welcome screen's
    // high-score list) stays inside the box. `titleAllowance` reserves room for
    // the title above the centered body block; the default height is the floor,
    // so overlays whose body already fits are visually unchanged.
    const bodyHeight = (lines.length - 1) * HUD_LINE_GAP;
    const titleAllowance = 128;
    const panelHeight = Math.max(END_PANEL_HEIGHT, bodyHeight + titleAllowance);
    const panelY = centerY - panelHeight / 2;

    titleText.setY(panelY + 44);
    // Center the body block vertically on the canvas (nudged slightly below
    // center), independent of the panel height.
    const bodyStartY = centerY - bodyHeight / 2 + 28;
    bodyTexts.forEach((t, i) => t.setY(bodyStartY + i * HUD_LINE_GAP));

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
    panel.fillStyle(THEME.surface, 1);
    panel.fillRoundedRect(
      panelX,
      panelY,
      panelWidth,
      panelHeight,
      END_PANEL_RADIUS,
    );
    panel.lineStyle(3, accentColor, 1);
    panel.strokeRoundedRect(
      panelX,
      panelY,
      panelWidth,
      panelHeight,
      END_PANEL_RADIUS,
    );

    const container = this.add
      .container(0, 0, [dim, panel, titleText, ...bodyTexts])
      .setAlpha(0);
    this.tweens.add({
      targets: container,
      alpha: 1,
      duration: END_SCREEN_FADE_MS,
      ease: 'Quad.easeOut',
    });
    return container;
  }

  /**
   * Show the initials-entry overlay for a qualifying run, before the end screen.
   * Three slots are filled by typing A–Z; Backspace corrects; Enter or Space
   * confirms once all three are filled. The end screen (`pendingEnd`) follows on
   * confirm. Reuses the shared overlay-panel styling.
   */
  private showInitialsEntry(
    title: string,
    score: number,
    accentColor: number,
  ): void {
    if (this.initialsOverlay) {
      return;
    }
    this.initialsInput = '';
    this.pendingEnd = { title, score, accentColor };

    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;

    // Same dimmed, accent-bordered panel styling as the end screen.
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

    // Create the texts first so the panel can size itself to the widest line.
    const titleText = this.add
      .text(
        centerX,
        centerY - 72,
        title,
        retroStyle(END_TITLE_FONT_SIZE, accentColor),
      )
      .setOrigin(0.5);
    const subtitleText = this.add
      .text(
        centerX,
        centerY - 28,
        'NEW HIGH SCORE!',
        retroStyle(END_TEXT_FONT_SIZE, THEME.text),
      )
      .setOrigin(0.5);
    // Prominent three-slot display (e.g. `A _ _`).
    this.initialsSlotsText = this.add
      .text(
        centerX,
        centerY + 16,
        this.slotsLabel(),
        retroStyle(END_TITLE_FONT_SIZE, THEME.text),
      )
      .setOrigin(0.5);
    const hintText = this.add
      .text(
        centerX,
        centerY + 64,
        'Type 3 letters · Backspace · Enter',
        retroStyle(END_TEXT_FONT_SIZE, THEME.textMuted),
      )
      .setOrigin(0.5);

    // Grow the panel width to fit the widest line (the hint), mirroring
    // buildOverlayPanel, so no text overflows the frame.
    const paddingX = 48;
    const widest = Math.max(
      titleText.width,
      subtitleText.width,
      this.initialsSlotsText.width,
      hintText.width,
    );
    const panelWidth = Math.max(END_PANEL_WIDTH, widest + paddingX * 2);
    const panel = this.add.graphics();
    const panelX = centerX - panelWidth / 2;
    const panelY = centerY - END_PANEL_HEIGHT / 2;
    panel.fillStyle(THEME.surface, 1);
    panel.fillRoundedRect(
      panelX,
      panelY,
      panelWidth,
      END_PANEL_HEIGHT,
      END_PANEL_RADIUS,
    );
    panel.lineStyle(3, accentColor, 1);
    panel.strokeRoundedRect(
      panelX,
      panelY,
      panelWidth,
      END_PANEL_HEIGHT,
      END_PANEL_RADIUS,
    );

    this.initialsOverlay = this.add
      .container(0, 0, [
        dim,
        panel,
        titleText,
        subtitleText,
        this.initialsSlotsText,
        hintText,
      ])
      .setAlpha(0);
    this.tweens.add({
      targets: this.initialsOverlay,
      alpha: 1,
      duration: END_SCREEN_FADE_MS,
      ease: 'Quad.easeOut',
    });

    this.input.keyboard?.on('keydown', this.onInitialsKey, this);
  }

  /** The three slots rendered with `_` placeholders for unfilled positions. */
  private slotsLabel(): string {
    const slots: string[] = [];
    for (let i = 0; i < INITIALS_LENGTH; i++) {
      slots.push(this.initialsInput[i] ?? '_');
    }
    return slots.join(' ');
  }

  /**
   * Initials-entry keyboard handler: A–Z fills the next slot, Backspace clears
   * the last filled slot, Enter or Space confirm once all slots are filled.
   * Letters past the third are ignored.
   */
  private readonly onInitialsKey = (event: KeyboardEvent): void => {
    if (!this.initialsOverlay) {
      return;
    }
    if (event.key === 'Backspace') {
      this.initialsInput = this.initialsInput.slice(0, -1);
      this.initialsSlotsText?.setText(this.slotsLabel());
      return;
    }
    if (
      (event.key === 'Enter' || event.key === ' ') &&
      this.initialsInput.length === INITIALS_LENGTH
    ) {
      this.confirmInitials();
      return;
    }
    if (this.initialsInput.length < INITIALS_LENGTH) {
      const letter = event.key.toUpperCase();
      if (/^[A-Z]$/.test(letter)) {
        this.initialsInput += letter;
        this.initialsSlotsText?.setText(this.slotsLabel());
      }
    }
  };

  /**
   * Confirm the entered initials: insert and persist the entry, refresh the HUD
   * `HI` readout, tear down the overlay, and show the pending end screen. The
   * end screen's input is bound on the next tick so the confirming key press
   * (Enter/Space) cannot cascade into its Space-to-restart listener.
   */
  private confirmInitials(): void {
    const pending = this.pendingEnd;
    if (!pending) {
      return;
    }
    this.highScores = insert(this.highScores, {
      initials: this.initialsInput,
      score: pending.score,
    });
    saveHighScores(this.highScores);
    // Refresh the combined HUD line so the new best shows immediately.
    this.centerScoreText.setText(this.scoreHudLabel(this.currentScore));

    this.input.keyboard?.off('keydown', this.onInitialsKey, this);
    this.initialsOverlay?.destroy();
    this.initialsOverlay = undefined;
    this.initialsSlotsText = undefined;
    this.pendingEnd = undefined;

    this.time.delayedCall(0, () =>
      this.showEndScreen(pending.title, pending.score, pending.accentColor),
    );
  }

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

    this.resetHudAndRestart();
  };

  /** Confirm the restart: tear down both overlays, resume, and restart at level 1. */
  private readonly confirmRestart = (): void => {
    if (this.restartConfirm) {
      this.restartConfirm.destroy();
      this.restartConfirm = undefined;
    }
    if (this.pausedOverlay) {
      this.pausedOverlay.destroy();
      this.pausedOverlay = undefined;
    }
    // Unpause first so the scene restart runs from a running state, then reset.
    this.scene.resume('GameScene');
    this.audioManager.resume();
    this.resetHudAndRestart();
  };

  /** Reset the HUD to a fresh game (level 1) and restart the gameplay scene. */
  private resetHudAndRestart(): void {
    this.currentScore = 0;
    // The combined line reflects both the reset score and any high score set
    // during the finished run (in-memory table is current after a confirm),
    // without a page reload.
    this.centerScoreText.setText(this.scoreHudLabel(0));
    this.nupText.setText(formatLivesIndicator(STARTING_LIVES));
    this.levelText.setText(this.levelLabel(1));
    // A restart mid-effect won't emit `powerup-expired`, so clear them here.
    this.clearActiveEffects();

    this.scene.get('GameScene').scene.restart();
  }
}
