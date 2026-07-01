/**
 * Web Audio playback engine (browser-coupled, Phaser-free). Turns the pure
 * {@link SoundSpec} recipes from `systems/audioSynth` into scheduled oscillator
 * + envelope nodes on a single shared `AudioContext`, and synthesizes the
 * asset-free background-music loop. All synthesis happens at runtime — no audio
 * files are loaded.
 *
 * The context is created lazily and resumed on the first user gesture (see
 * {@link unlock}) to satisfy browser autoplay policy. Muting drops the master
 * bus to 0 (the context keeps running so unmuting is instant); pausing the game
 * suspends the whole context.
 */
import { AUDIO_MASTER_GAIN, AUDIO_MUSIC_GAIN, AUDIO_SFX_GAIN } from '../config';
import {
  MUSIC_LOOP,
  MUSIC_NOTE_GAIN,
  MUSIC_STEP_SECONDS,
  MUSIC_WAVE,
  type SoundSpec,
  type ToneStep,
} from '../systems/audioSynth';

/** Constructor for an `AudioContext`, including the legacy webkit-prefixed name. */
type AudioContextCtor = new () => AudioContext;

/** Resolve a usable `AudioContext` constructor, or `undefined` when unsupported. */
function resolveAudioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  const w = window as typeof window & {
    webkitAudioContext?: AudioContextCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext;
}

/** Re-arm the next music bar this many seconds before the current one ends. */
const MUSIC_REARM_LEAD_S = 0.05;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private muted = false;
  /** Intent flag: whether music should be playing (independent of suspend). */
  private musicOn = false;
  /** Pending re-arm timer for the next music bar. */
  private musicHandle: ReturnType<typeof setTimeout> | undefined;
  /** Web Audio clock time (seconds) at which the next bar starts. */
  private nextBarTime = 0;

  /** Lazily create the context and the master/sfx/music bus graph. */
  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      return this.ctx;
    }
    const Ctor = resolveAudioContextCtor();
    if (!Ctor) {
      return null;
    }
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : AUDIO_MASTER_GAIN;
    master.connect(ctx.destination);
    const sfx = ctx.createGain();
    sfx.gain.value = AUDIO_SFX_GAIN;
    sfx.connect(master);
    const music = ctx.createGain();
    music.gain.value = AUDIO_MUSIC_GAIN;
    music.connect(master);

    this.ctx = ctx;
    this.masterGain = master;
    this.sfxGain = sfx;
    this.musicGain = music;
    return ctx;
  }

  /** Create/resume the context on a user gesture so playback is not blocked. */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  /** Play a sound recipe now. No-op when muted or when audio is unavailable. */
  play(spec: SoundSpec): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) {
      return;
    }
    const start = ctx.currentTime;
    for (const step of spec.steps) {
      this.scheduleTone(ctx, this.sfxGain, step, start + step.delay);
    }
  }

  /**
   * Schedule a single oscillator tone with a short attack and an exponential
   * decay envelope. Nodes auto-disconnect when the tone ends so they do not
   * accumulate under rapid play (e.g. multiball brick breaks).
   */
  private scheduleTone(
    ctx: AudioContext,
    dest: AudioNode,
    step: ToneStep,
    at: number,
  ): void {
    const osc = ctx.createOscillator();
    osc.type = step.wave;
    osc.frequency.setValueAtTime(step.startFreq, at);
    if (step.endFreq !== step.startFreq) {
      osc.frequency.linearRampToValueAtTime(step.endFreq, at + step.duration);
    }

    const env = ctx.createGain();
    const attack = Math.min(0.01, step.duration * 0.2);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(step.gain, at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + step.duration);

    osc.connect(env);
    env.connect(dest);
    osc.start(at);
    osc.stop(at + step.duration);
    osc.onended = (): void => {
      osc.disconnect();
      env.disconnect();
    };
  }

  /** Set mute on/off by snapping the master bus gain (context keeps running). */
  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        muted ? 0 : AUDIO_MASTER_GAIN,
        this.ctx.currentTime,
      );
    }
  }

  /** Suspend the whole context (e.g. on pause). Music re-arm is paused too. */
  suspend(): void {
    if (this.musicHandle !== undefined) {
      clearTimeout(this.musicHandle);
      this.musicHandle = undefined;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  /** Resume the context (e.g. on unpause) and re-arm music if it was playing. */
  resume(): void {
    const ctx = this.ctx;
    if (!ctx) {
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (this.musicOn && this.musicHandle === undefined) {
      this.nextBarTime = ctx.currentTime;
      this.scheduleNextMusicBar();
    }
  }

  /** Start the looping background music (idempotent). No-op when unavailable. */
  startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || this.musicOn) {
      return;
    }
    this.musicOn = true;
    this.nextBarTime = ctx.currentTime;
    this.scheduleNextMusicBar();
  }

  /** Stop the background music and cancel any pending bar. */
  stopMusic(): void {
    this.musicOn = false;
    if (this.musicHandle !== undefined) {
      clearTimeout(this.musicHandle);
      this.musicHandle = undefined;
    }
  }

  /** Schedule one bar of the music loop and re-arm just before it ends. */
  private readonly scheduleNextMusicBar = (): void => {
    const ctx = this.ctx;
    if (!this.musicOn || !ctx || !this.musicGain) {
      return;
    }
    const barStart = this.nextBarTime;
    MUSIC_LOOP.forEach((freq, i) => {
      if (freq <= 0) {
        return;
      }
      this.scheduleTone(
        ctx,
        this.musicGain as GainNode,
        {
          wave: MUSIC_WAVE,
          startFreq: freq,
          endFreq: freq,
          duration: MUSIC_STEP_SECONDS * 0.9,
          gain: MUSIC_NOTE_GAIN,
          delay: 0,
        },
        barStart + i * MUSIC_STEP_SECONDS,
      );
    });
    const barLength = MUSIC_LOOP.length * MUSIC_STEP_SECONDS;
    this.nextBarTime = barStart + barLength;
    this.musicHandle = setTimeout(
      this.scheduleNextMusicBar,
      Math.max(0, (barLength - MUSIC_REARM_LEAD_S) * 1000),
    );
  };

  /** Tear down the context and all buses (e.g. on scene shutdown / HMR). */
  close(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
    }
  }
}
