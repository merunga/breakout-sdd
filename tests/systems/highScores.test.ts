import { describe, it, expect } from 'vitest';
import { HIGH_SCORES_MAX, HIGH_SCORES_STORAGE_KEY } from '../../src/config';
import {
  isValidInitials,
  loadHighScores,
  qualifies,
  saveHighScores,
  insert,
  type HighScoreEntry,
  type HighScoreTable,
  type StorageLike,
} from '../../src/systems/highScores';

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

/** A full table of `HIGH_SCORES_MAX` entries with scores 500,400,300,200,100. */
function fullTable(): HighScoreTable {
  return Array.from({ length: HIGH_SCORES_MAX }, (_, i) => ({
    initials: 'AAA',
    score: (HIGH_SCORES_MAX - i) * 100,
  }));
}

describe('qualifies', () => {
  it('admits any non-negative score while the table is not full', () => {
    const table: HighScoreTable = [{ initials: 'ABC', score: 999 }];
    expect(qualifies(table, 0)).toBe(true);
    expect(qualifies([], 0)).toBe(true);
    expect(qualifies(table, 1)).toBe(true);
  });

  it('on a full table admits only a strictly higher score than the lowest', () => {
    const table = fullTable(); // lowest is 100
    expect(qualifies(table, 101)).toBe(true);
    expect(qualifies(table, 100)).toBe(false);
    expect(qualifies(table, 50)).toBe(false);
  });
});

describe('insert', () => {
  it('returns a new sorted, clamped table and does not mutate the input', () => {
    const table = fullTable(); // 500..100
    const before = [...table];
    const next = insert(table, { initials: 'NEW', score: 250 });
    expect(next).toHaveLength(HIGH_SCORES_MAX);
    expect(next.map((e) => e.score)).toEqual([500, 400, 300, 250, 200]);
    // The displaced lowest (100) is gone.
    expect(next.some((e) => e.score === 100)).toBe(false);
    // Input is untouched.
    expect(table).toEqual(before);
  });

  it('grows a non-full table without dropping entries', () => {
    const next = insert([{ initials: 'ABC', score: 100 }], {
      initials: 'XYZ',
      score: 200,
    });
    expect(next.map((e) => e.score)).toEqual([200, 100]);
  });

  it('keeps existing entries ranked ahead of a tie', () => {
    const table: HighScoreTable = [{ initials: 'OLD', score: 300 }];
    const next = insert(table, { initials: 'NEW', score: 300 });
    expect(next.map((e) => e.initials)).toEqual(['OLD', 'NEW']);
  });
});

describe('loadHighScores', () => {
  it('returns an empty table when the key is absent', () => {
    expect(loadHighScores(fakeStorage())).toEqual([]);
  });

  it('returns an empty table for malformed JSON', () => {
    const storage = fakeStorage({ [HIGH_SCORES_STORAGE_KEY]: 'not json{' });
    expect(loadHighScores(storage)).toEqual([]);
  });

  it('returns an empty table when entries fail validation', () => {
    const bad = JSON.stringify([
      { initials: 'ab', score: 10 }, // lowercase / wrong length
      { initials: 'ABCD', score: 20 }, // too long
      { initials: 'ABC', score: -5 }, // negative
      { initials: 'ABC', score: 1.5 }, // non-integer
      { initials: 'ABC' }, // missing score
    ]);
    const storage = fakeStorage({ [HIGH_SCORES_STORAGE_KEY]: bad });
    expect(loadHighScores(storage)).toEqual([]);
  });

  it('returns an empty table when an array element is not an entry object', () => {
    const storage = fakeStorage({
      [HIGH_SCORES_STORAGE_KEY]: JSON.stringify([1, 'x', null]),
    });
    expect(loadHighScores(storage)).toEqual([]);
  });

  it('treats a throwing localStorage access as no storage', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get(): Storage {
        throw new Error('access blocked');
      },
    });
    try {
      expect(loadHighScores()).toEqual([]);
      expect(() =>
        saveHighScores([{ initials: 'ABC', score: 10 }]),
      ).not.toThrow();
    } finally {
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });

  it('returns an empty table when no storage is available (node default)', () => {
    // In the node test env there is no `localStorage`, so the default-storage
    // path resolves to no storage and load is a total no-op returning [].
    expect(loadHighScores()).toEqual([]);
  });

  it('sorts descending and clamps oversized valid data', () => {
    const many = JSON.stringify([
      { initials: 'AAA', score: 100 },
      { initials: 'BBB', score: 600 },
      { initials: 'CCC', score: 300 },
      { initials: 'DDD', score: 500 },
      { initials: 'EEE', score: 200 },
      { initials: 'FFF', score: 400 },
    ]);
    const storage = fakeStorage({ [HIGH_SCORES_STORAGE_KEY]: many });
    const loaded = loadHighScores(storage);
    expect(loaded).toHaveLength(HIGH_SCORES_MAX);
    expect(loaded.map((e) => e.score)).toEqual([600, 500, 400, 300, 200]);
  });
});

describe('saveHighScores', () => {
  it('round-trips a saved table back through load (sorted, clamped)', () => {
    const storage = fakeStorage();
    const table: HighScoreTable = [
      { initials: 'ABC', score: 300 },
      { initials: 'XYZ', score: 900 },
    ];
    saveHighScores(table, storage);
    expect(loadHighScores(storage).map((e) => e.score)).toEqual([900, 300]);
  });

  it('does not throw when no storage is available (node default)', () => {
    expect(() =>
      saveHighScores([{ initials: 'ABC', score: 10 }]),
    ).not.toThrow();
  });

  it('does not throw when the storage write throws', () => {
    const throwingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    };
    const entry: HighScoreEntry = { initials: 'ABC', score: 10 };
    expect(() => saveHighScores([entry], throwingStorage)).not.toThrow();
  });
});

describe('isValidInitials', () => {
  it('accepts exactly three uppercase A–Z letters', () => {
    expect(isValidInitials('ABC')).toBe(true);
    expect(isValidInitials('ZZZ')).toBe(true);
  });

  it('rejects wrong length, lowercase, digits, and non-letters', () => {
    expect(isValidInitials('AB')).toBe(false);
    expect(isValidInitials('ABCD')).toBe(false);
    expect(isValidInitials('abc')).toBe(false);
    expect(isValidInitials('A1C')).toBe(false);
    expect(isValidInitials('A C')).toBe(false);
    expect(isValidInitials('')).toBe(false);
  });
});
