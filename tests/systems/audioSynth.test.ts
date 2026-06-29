import { describe, it, expect } from 'vitest';
import {
  SOUND_CATALOG,
  SOUND_IDS,
  AUDIO_MIN_FREQ,
  AUDIO_MAX_FREQ,
  AUDIO_MAX_STEP_DURATION_S,
  WAVEFORMS,
  type SoundId,
} from '../../src/systems/audioSynth';

/** Every gameplay moment that must have a distinct sound. */
const REQUIRED_IDS: readonly SoundId[] = [
  'ball-paddle',
  'ball-wall',
  'brick-break',
  'powerup',
  'ball-lost',
  'level-cleared',
  'game-over',
  'game-won',
];

describe('sound catalog coverage', () => {
  it('exposes an id for every required gameplay moment', () => {
    for (const id of REQUIRED_IDS) {
      expect(SOUND_IDS).toContain(id);
    }
  });

  it('has a catalog entry for every declared sound id', () => {
    for (const id of SOUND_IDS) {
      expect(SOUND_CATALOG[id]).toBeDefined();
      expect(SOUND_CATALOG[id].steps.length).toBeGreaterThan(0);
    }
  });

  it('gives each gameplay moment an audibly distinct recipe', () => {
    const fingerprints = REQUIRED_IDS.map((id) =>
      JSON.stringify(SOUND_CATALOG[id]),
    );
    expect(new Set(fingerprints).size).toBe(REQUIRED_IDS.length);
  });
});

describe('sound recipe validity', () => {
  it('uses only retro oscillator waveforms', () => {
    for (const id of SOUND_IDS) {
      for (const step of SOUND_CATALOG[id].steps) {
        expect(WAVEFORMS).toContain(step.wave);
      }
    }
  });

  it('keeps every tone within a sane retro frequency range', () => {
    for (const id of SOUND_IDS) {
      for (const step of SOUND_CATALOG[id].steps) {
        for (const freq of [step.startFreq, step.endFreq]) {
          expect(freq).toBeGreaterThanOrEqual(AUDIO_MIN_FREQ);
          expect(freq).toBeLessThanOrEqual(AUDIO_MAX_FREQ);
        }
      }
    }
  });

  it('keeps durations positive and short, gains in (0..1], delays non-negative', () => {
    for (const id of SOUND_IDS) {
      for (const step of SOUND_CATALOG[id].steps) {
        expect(step.duration).toBeGreaterThan(0);
        expect(step.duration).toBeLessThanOrEqual(AUDIO_MAX_STEP_DURATION_S);
        expect(step.gain).toBeGreaterThan(0);
        expect(step.gain).toBeLessThanOrEqual(1);
        expect(step.delay).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
