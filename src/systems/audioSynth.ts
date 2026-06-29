/**
 * Pure, asset-free sound recipes (no Web Audio, no Phaser) so they are unit-
 * tested in tests/systems/. Each gameplay moment maps to a {@link SoundSpec}: a
 * sequence of simple oscillator tone steps with an 8-bit arcade character. The
 * impure `AudioEngine` turns these recipes into scheduled Web Audio nodes.
 */

/** Retro oscillator waveforms (the simple shapes characteristic of 8-bit audio). */
export const WAVEFORMS = ['square', 'triangle', 'sawtooth', 'sine'] as const;
export type Waveform = (typeof WAVEFORMS)[number];

/** Lowest/highest tone frequency (Hz) any recipe may use — a sane retro range. */
export const AUDIO_MIN_FREQ = 80;
export const AUDIO_MAX_FREQ = 2400;

/** Longest a single tone step may last (seconds) — effects stay short and snappy. */
export const AUDIO_MAX_STEP_DURATION_S = 1.2;

/** One oscillator tone within a sound: an optional pitch slide and an envelope. */
export interface ToneStep {
  wave: Waveform;
  /** Starting frequency (Hz). */
  startFreq: number;
  /** Ending frequency (Hz); equals `startFreq` for a steady tone. */
  endFreq: number;
  /** Length of the tone (seconds). */
  duration: number;
  /** Peak gain of the tone's envelope (0..1). */
  gain: number;
  /** Offset from the sound's start at which this step begins (seconds). */
  delay: number;
}

/** A synthesized sound: one or more tone steps played on the Web Audio clock. */
export interface SoundSpec {
  steps: readonly ToneStep[];
}

/** Every sound the game can play, one per key gameplay moment. */
export const SOUND_IDS = [
  'ball-paddle',
  'ball-wall',
  'brick-break',
  'powerup',
  'ball-lost',
  'level-cleared',
  'game-over',
  'game-won',
] as const;
export type SoundId = (typeof SOUND_IDS)[number];

/** Concise helper for a single steady-or-sliding tone step. */
function tone(
  wave: Waveform,
  startFreq: number,
  endFreq: number,
  duration: number,
  gain: number,
  delay = 0,
): ToneStep {
  return { wave, startFreq, endFreq, duration, gain, delay };
}

/**
 * The sound catalog. Short blips for frequent events (bounces), a brighter
 * blip for destruction, a rising sweep for power-ups and level clears, a
 * descending tone for a lost ball, a sad fall for game over, and a triumphant
 * arpeggio for a win — each audibly distinct.
 */
export const SOUND_CATALOG: Record<SoundId, SoundSpec> = {
  // Soft mid blip — a paddle tap.
  'ball-paddle': { steps: [tone('square', 220, 220, 0.06, 0.5)] },
  // Higher, even shorter tick — a wall rebound.
  'ball-wall': { steps: [tone('square', 330, 330, 0.05, 0.45)] },
  // Bright quick down-blip — a brick shatters.
  'brick-break': { steps: [tone('square', 660, 440, 0.08, 0.55)] },
  // Two-step rising sweep — picking up a power-up.
  powerup: {
    steps: [
      tone('triangle', 520, 780, 0.08, 0.5),
      tone('triangle', 780, 1040, 0.1, 0.5, 0.08),
    ],
  },
  // Descending tone — losing a ball.
  'ball-lost': { steps: [tone('sawtooth', 400, 120, 0.35, 0.5)] },
  // Three-note rising arpeggio — a level cleared.
  'level-cleared': {
    steps: [
      tone('square', 523, 523, 0.1, 0.5),
      tone('square', 659, 659, 0.1, 0.5, 0.1),
      tone('square', 784, 784, 0.16, 0.5, 0.2),
    ],
  },
  // Slow descending fall — game over.
  'game-over': {
    steps: [
      tone('sawtooth', 392, 392, 0.18, 0.5),
      tone('sawtooth', 294, 294, 0.18, 0.5, 0.18),
      tone('sawtooth', 196, 165, 0.5, 0.5, 0.36),
    ],
  },
  // Triumphant four-note arpeggio — winning the game.
  'game-won': {
    steps: [
      tone('square', 523, 523, 0.12, 0.5),
      tone('square', 659, 659, 0.12, 0.5, 0.12),
      tone('square', 784, 784, 0.12, 0.5, 0.24),
      tone('square', 1047, 1047, 0.3, 0.5, 0.36),
    ],
  },
};

/**
 * Background-music loop (asset-free, runtime-synthesized): a short looping
 * arpeggio. One frequency (Hz) per eighth-note step; the engine schedules these
 * on a low-gain music bus and repeats the bar. Kept here as pure data so the
 * loop is consistent with the catalog and free of Web Audio concerns.
 */
export const MUSIC_WAVE: Waveform = 'triangle';
export const MUSIC_STEP_SECONDS = 0.18;
export const MUSIC_NOTE_GAIN = 0.5;
export const MUSIC_LOOP: readonly number[] = [
  392, 523, 659, 523, 440, 587, 698, 587,
];
