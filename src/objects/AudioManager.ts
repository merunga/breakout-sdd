/**
 * Wires gameplay events to synthesized sound. It subscribes once to the
 * `GameScene` event emitter, maps each key moment to a catalog sound, and plays
 * it through the {@link AudioEngine}. It also owns the mute state and the
 * background-music lifecycle.
 *
 * Created and owned by `UIScene` (which persists across `GameScene` restarts),
 * so a single manager and audio context live for the whole session. Phaser-
 * coupled only through the event emitter; all synthesis is delegated to the
 * engine and the pure recipe catalog.
 */
import type Phaser from 'phaser';
import { AudioEngine } from '../audio/AudioEngine';
import { SOUND_CATALOG, type SoundId } from '../systems/audioSynth';

/** `GameScene` event name → catalog sound id. */
const EVENT_SOUNDS: Readonly<Record<string, SoundId>> = {
  'paddle-bounce': 'ball-paddle',
  'wall-bounce': 'ball-wall',
  'brick-destroyed': 'brick-break',
  'powerup-collected': 'powerup',
  'ball-lost': 'ball-lost',
  'level-cleared': 'level-cleared',
  'game-over': 'game-over',
  'game-won': 'game-won',
};

export class AudioManager {
  private readonly engine = new AudioEngine();
  private readonly events: Phaser.Events.EventEmitter;
  private readonly handlers = new Map<string, () => void>();
  private muted = false;

  constructor(events: Phaser.Events.EventEmitter, muted: boolean) {
    this.events = events;
    this.muted = muted;
    this.engine.setMuted(muted);

    for (const [event, id] of Object.entries(EVENT_SOUNDS)) {
      const handler = (): void => this.engine.play(SOUND_CATALOG[id]);
      this.handlers.set(event, handler);
      events.on(event, handler);
    }
  }

  /** Current mute state (true = silenced). */
  get isMuted(): boolean {
    return this.muted;
  }

  /**
   * Unlock audio on the first user gesture (autoplay policy) and start the
   * background-music loop. Safe to call once at game start.
   */
  unlock(): void {
    this.engine.unlock();
    this.engine.startMusic();
  }

  /** Toggle mute and return the new state. Persistence is the caller's job. */
  toggleMute(): boolean {
    this.muted = !this.muted;
    this.engine.setMuted(this.muted);
    return this.muted;
  }

  /** Suspend audio (e.g. on pause). */
  suspend(): void {
    this.engine.suspend();
  }

  /** Resume audio (e.g. on unpause). */
  resume(): void {
    this.engine.resume();
  }

  /** Unsubscribe from all events and tear down the audio context. */
  destroy(): void {
    for (const [event, handler] of this.handlers) {
      this.events.off(event, handler);
    }
    this.handlers.clear();
    this.engine.close();
  }
}
