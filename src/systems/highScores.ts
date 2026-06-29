/**
 * Pure high-score logic (no Phaser dependency) so it is unit-tested in
 * tests/systems/. Manages a top-`HIGH_SCORES_MAX` table of `{ initials, score }`
 * entries kept sorted by score descending, and persists it to `localStorage`
 * through an injectable storage so the module stays testable in the node test
 * environment and degrades safely when storage is unavailable.
 */
import {
  HIGH_SCORES_MAX,
  HIGH_SCORES_STORAGE_KEY,
  INITIALS_LENGTH,
} from '../config';

/** A single high-score entry: 3 uppercase A–Z initials and a non-negative score. */
export interface HighScoreEntry {
  initials: string;
  score: number;
}

/** A high-score table: sorted descending, at most `HIGH_SCORES_MAX` entries. */
export type HighScoreTable = readonly HighScoreEntry[];

/** Minimal storage surface used for persistence (a subset of `Storage`). */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Matches exactly `INITIALS_LENGTH` uppercase A–Z characters. */
const INITIALS_PATTERN = new RegExp(`^[A-Z]{${INITIALS_LENGTH}}$`);

/** True when `value` is exactly `INITIALS_LENGTH` uppercase A–Z characters. */
export function isValidInitials(value: string): boolean {
  return INITIALS_PATTERN.test(value);
}

/** True when `value` is a finite, non-negative integer. */
function isValidScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Narrow an unknown parsed value to a valid `HighScoreEntry`. */
function isValidEntry(value: unknown): value is HighScoreEntry {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.initials === 'string' &&
    isValidInitials(entry.initials) &&
    isValidScore(entry.score)
  );
}

/**
 * Sort entries by score descending and clamp to `HIGH_SCORES_MAX`. Uses a stable
 * sort key so entries with equal scores keep their relative order (existing
 * entries stay ahead of a later-inserted tie).
 */
function sortAndClamp(entries: readonly HighScoreEntry[]): HighScoreTable {
  return [...entries]
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.score - a.entry.score || a.index - b.index)
    .slice(0, HIGH_SCORES_MAX)
    .map(({ entry }) => entry);
}

/**
 * Whether `score` would earn a place in `table`: always when the table is not
 * full, otherwise only when it strictly beats the lowest entry.
 */
export function qualifies(table: HighScoreTable, score: number): boolean {
  if (table.length < HIGH_SCORES_MAX) {
    return true;
  }
  const lowest = table[table.length - 1];
  return score > (lowest?.score ?? 0);
}

/**
 * Return a new table with `entry` inserted, re-sorted descending, and clamped to
 * `HIGH_SCORES_MAX`. Never mutates the input. On a score tie, the existing
 * entries keep the higher rank (the new entry is appended before sorting).
 */
export function insert(
  table: HighScoreTable,
  entry: HighScoreEntry,
): HighScoreTable {
  return sortAndClamp([...table, entry]);
}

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
 * Load the high-score table from storage. Total by design: a missing key,
 * malformed JSON, a non-array payload, or any invalid entry yields an empty
 * table rather than throwing. Valid data is normalized (sorted descending,
 * clamped to `HIGH_SCORES_MAX`).
 */
export function loadHighScores(
  storage: StorageLike | undefined = defaultStorage(),
): HighScoreTable {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(HIGH_SCORES_STORAGE_KEY);
    if (raw === null) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidEntry)) {
      return [];
    }
    return sortAndClamp(parsed);
  } catch {
    return [];
  }
}

/**
 * Persist the table as JSON under `HIGH_SCORES_STORAGE_KEY`. Never throws: a
 * write failure (e.g. private-browsing mode or quota) is swallowed so the game
 * stays playable without persistence.
 */
export function saveHighScores(
  table: HighScoreTable,
  storage: StorageLike | undefined = defaultStorage(),
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(HIGH_SCORES_STORAGE_KEY, JSON.stringify(table));
  } catch {
    // Persistence is best-effort; ignore write failures.
  }
}
