import { describe, it, expect } from 'vitest';
import { AUDIO_MUTE_STORAGE_KEY } from '../../src/config';
import {
  loadAudioMuted,
  saveAudioMuted,
  type StorageLike,
} from '../../src/systems/audioSettings';

/** In-memory StorageLike fake for deterministic, browser-free persistence tests. */
function fakeStorage(initial?: Record<string, string>): StorageLike & {
  readonly map: Map<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    map,
    getItem: (key: string): string | null => map.get(key) ?? null,
    setItem: (key: string, value: string): void => {
      map.set(key, value);
    },
  };
}

describe('loadAudioMuted', () => {
  it('defaults to unmuted when the key is absent', () => {
    expect(loadAudioMuted(fakeStorage())).toBe(false);
  });

  it('defaults to unmuted when no storage is available (node default)', () => {
    // No `localStorage` in the node test env, so the default-storage path
    // resolves to no storage and load returns the unmuted default.
    expect(loadAudioMuted()).toBe(false);
  });

  it('reads a persisted muted=true preference', () => {
    const storage = fakeStorage({ [AUDIO_MUTE_STORAGE_KEY]: 'true' });
    expect(loadAudioMuted(storage)).toBe(true);
  });

  it('reads a persisted muted=false preference', () => {
    const storage = fakeStorage({ [AUDIO_MUTE_STORAGE_KEY]: 'false' });
    expect(loadAudioMuted(storage)).toBe(false);
  });

  it('falls back to unmuted for a corrupt/unrecognized value without throwing', () => {
    const storage = fakeStorage({ [AUDIO_MUTE_STORAGE_KEY]: 'not-a-bool' });
    expect(loadAudioMuted(storage)).toBe(false);
  });

  it('treats a throwing localStorage access as no storage', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get(): Storage {
        throw new Error('access blocked');
      },
    });
    try {
      expect(loadAudioMuted()).toBe(false);
      expect(() => saveAudioMuted(true)).not.toThrow();
    } finally {
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
});

describe('saveAudioMuted', () => {
  it('round-trips the muted preference back through load', () => {
    const storage = fakeStorage();
    saveAudioMuted(true, storage);
    expect(loadAudioMuted(storage)).toBe(true);
    saveAudioMuted(false, storage);
    expect(loadAudioMuted(storage)).toBe(false);
  });

  it('persists under the namespaced key', () => {
    const storage = fakeStorage();
    saveAudioMuted(true, storage);
    expect(storage.map.get(AUDIO_MUTE_STORAGE_KEY)).toBe('true');
  });

  it('does not throw when no storage is available (node default)', () => {
    expect(() => saveAudioMuted(true)).not.toThrow();
  });

  it('does not throw when the storage write throws', () => {
    const throwingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    };
    expect(() => saveAudioMuted(true, throwingStorage)).not.toThrow();
  });
});
