/**
 * Pure audio-preference persistence (no Phaser dependency) so it is unit-tested
 * in tests/systems/. Stores the single mute flag in `localStorage` through an
 * injectable storage, mirroring `highScores.ts`: the module stays testable in
 * the node environment and degrades safely when storage is unavailable.
 */
import { AUDIO_MUTE_STORAGE_KEY } from '../config';

/** Minimal storage surface used for persistence (a subset of `Storage`). */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Resolve the default browser storage when present, else `undefined`. */
function defaultStorage(): StorageLike | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    // Accessing localStorage can throw (e.g. disabled cookies); treat as absent.
    return undefined;
  }
}

/**
 * Load the mute preference. Total by design: a missing key, an unrecognized
 * value, or unavailable storage all yield the unmuted default (`false`) rather
 * than throwing.
 */
export function loadAudioMuted(
  storage: StorageLike | undefined = defaultStorage(),
): boolean {
  if (!storage) {
    return false;
  }
  try {
    return storage.getItem(AUDIO_MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persist the mute preference as `'true'`/`'false'`. Never throws: a write
 * failure (e.g. private-browsing mode or quota) is swallowed so the game stays
 * playable without persistence.
 */
export function saveAudioMuted(
  muted: boolean,
  storage: StorageLike | undefined = defaultStorage(),
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(AUDIO_MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Persistence is best-effort; ignore write failures.
  }
}
