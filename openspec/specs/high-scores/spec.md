# high-scores Specification

## Purpose
TBD - created by archiving change high-scores. Update Purpose after archive.
## Requirements
### Requirement: Pure high-score table module

The game SHALL provide a pure, Phaser-free high-score module (so it is
unit-testable in the node test environment) that manages a top-`HIGH_SCORES_MAX`
(5) table of `{ initials, score }` entries kept sorted by score descending.
`initials` SHALL be exactly `INITIALS_LENGTH` (3) uppercase A–Z characters and
`score` SHALL be a finite non-negative integer.

The module SHALL expose:
- `qualifies(table, score)` — returns `true` when the table has fewer than
  `HIGH_SCORES_MAX` entries OR `score` is strictly greater than the lowest
  entry's score; otherwise `false`.
- `insert(table, entry)` — returns a NEW table (never mutating the input) with
  `entry` inserted, re-sorted descending, and clamped to `HIGH_SCORES_MAX`
  entries. When scores tie, existing entries SHALL keep the higher rank (the
  newly inserted entry sorts after equal-scored entries).

#### Scenario: Any score qualifies while the table is not full

- **WHEN** `qualifies` is called with a table holding fewer than `HIGH_SCORES_MAX` entries
- **THEN** it returns `true` for any non-negative score, including `0`

#### Scenario: A full table only admits a strictly higher score

- **WHEN** `qualifies` is called with a full (`HIGH_SCORES_MAX`-entry) table
- **THEN** it returns `true` only when the score is strictly greater than the lowest entry's score
- **AND** it returns `false` when the score equals or is below the lowest entry's score

#### Scenario: Insert keeps the table sorted and clamped

- **WHEN** `insert` adds an entry to a full table whose score beats the lowest entry
- **THEN** the returned table is sorted by score descending, contains exactly `HIGH_SCORES_MAX` entries, and no longer contains the displaced lowest entry
- **AND** the input table is not mutated

#### Scenario: Ties preserve existing rank

- **WHEN** `insert` adds an entry whose score equals an existing entry's score
- **THEN** the existing entry is ranked ahead of the newly inserted one

### Requirement: localStorage persistence with safe fallback

High scores SHALL persist in `localStorage` under the single namespaced key
`HIGH_SCORES_STORAGE_KEY` (`spec-breaker:highscores`) serialized as JSON. The
module SHALL expose `loadHighScores` and `saveHighScores` that operate against an
injectable storage object (defaulting to the browser `localStorage` when
available), so persistence is testable and degrades safely when storage is
absent.

Loading SHALL never throw: a missing key, malformed JSON, or data that fails
validation (wrong shape, invalid initials, or invalid scores) SHALL yield an
empty table. Loading SHALL also sort the parsed entries descending and clamp them
to `HIGH_SCORES_MAX` so an out-of-order or oversized stored value is normalized.
Saving SHALL never throw even when the storage write fails (for example in
private-browsing mode).

#### Scenario: Missing data loads an empty table

- **WHEN** `loadHighScores` runs and the storage key is absent
- **THEN** it returns an empty table without throwing

#### Scenario: Corrupt data loads an empty table

- **WHEN** `loadHighScores` runs and the stored value is malformed JSON or fails entry validation
- **THEN** it returns an empty table without throwing

#### Scenario: Valid data round-trips

- **WHEN** a table is saved with `saveHighScores` and then read with `loadHighScores` from the same storage
- **THEN** the loaded table equals the saved table, sorted descending and clamped to `HIGH_SCORES_MAX`

#### Scenario: Saving never throws when storage is unavailable

- **WHEN** `saveHighScores` runs against a storage whose write throws (e.g. private mode)
- **THEN** the call completes without throwing

### Requirement: HUD shows the current high score

`UIScene` SHALL display the current best score as a `HI <score>` readout
immediately beside the live `SCORE`, with the `SCORE`/`HI` pair centered together
as a group across the top of the HUD, reusing `retroStyle`/`THEME` so it matches
the existing HUD. It SHALL load the persisted table on start to show the best (or
`HI 0` when the table is empty), and SHALL update immediately when a new high
score is set during play.

#### Scenario: High score is centered beside the live score

- **WHEN** the HUD is shown
- **THEN** the `HI <score>` readout appears beside the `SCORE` readout on the same line, with the pair centered together (not on a separate line below the score)

#### Scenario: HUD shows the persisted best on start

- **WHEN** the game loads with a persisted table
- **THEN** the HUD shows `HI` followed by the highest persisted score

#### Scenario: HUD shows zero with no scores

- **WHEN** the game loads with an empty table
- **THEN** the HUD shows `HI 0`

#### Scenario: HUD updates when a new high score is set

- **WHEN** the player confirms initials for a run that becomes the new top score
- **THEN** the HUD `HI` readout updates immediately to the new best

### Requirement: Initials-entry overlay gates a qualifying end screen

On Game Over and on Victory, `UIScene` SHALL check whether the final score
`qualifies` against the current table. If it qualifies, an initials-entry overlay
SHALL appear BEFORE the normal end screen: three slots are filled by typing A–Z
(one letter per slot, left to right), Backspace clears the most recently filled
slot, and Enter or Space confirms only once all three slots are filled.
Confirming SHALL `insert` the `{ initials, score }` entry, persist the table via
`saveHighScores`, update the HUD `HI` readout, dismiss the overlay, and then show
the normal end screen with its restart prompt. A run whose score does not qualify
SHALL go straight to the normal end screen with no overlay.

The overlay SHALL reuse the existing overlay-panel styling and SHALL size its
panel to contain all of its text (title, subtitle, slots, and hint) so no line
overflows the panel frame. Confirming with Space SHALL NOT also trigger the end
screen's Space-to-restart in the same input event.

#### Scenario: Qualifying run prompts for initials before the end screen

- **WHEN** the game ends (Game Over or Victory) with a score that qualifies
- **THEN** the initials-entry overlay is shown before the end screen
- **AND** the normal end screen with its restart prompt appears only after initials are confirmed

#### Scenario: Overlay text fits within the panel

- **WHEN** the initials-entry overlay is shown
- **THEN** every line (title, subtitle, slots, and the input hint) fits inside the panel frame

#### Scenario: Non-qualifying run skips the overlay

- **WHEN** the game ends with a score that does not qualify
- **THEN** no initials-entry overlay is shown
- **AND** the normal end screen with its restart prompt appears directly

#### Scenario: Typing, correcting, and confirming initials

- **WHEN** the initials overlay is shown and the player types three A–Z letters
- **THEN** the three slots fill left to right with the typed letters
- **AND** Backspace clears the most recently filled slot
- **AND** Enter or Space confirms only when all three slots are filled, inserting and persisting the entry

#### Scenario: Confirming persists the entry without restarting

- **WHEN** the player confirms their initials with Enter or Space
- **THEN** the entry is inserted and persisted, the HUD `HI` updates, and the end screen is shown
- **AND** the same confirm key press does not immediately restart the game

### Requirement: Welcome screen lists the top scores

The welcome screen SHALL list the top `HIGH_SCORES_MAX` persisted scores as
rank + initials + score rows (for example `1  ABC  9999`), reusing the existing
overlay-panel styling alongside the controls and objective. The rows SHALL be
column-aligned — the rank, initials, and score lining up vertically regardless of
how many digits each score has (the score column right-aligned). An empty table
SHALL render gracefully (for example a single "No high scores yet" line) rather
than an empty or broken section. The overlay panel SHALL size itself to fit the
added rows so they remain inside the panel.

#### Scenario: Welcome screen shows the persisted top scores

- **WHEN** the welcome screen is shown with a non-empty persisted table
- **THEN** it lists each entry as rank, initials, and score using the overlay-panel styling
- **AND** the rank, initials, and score columns line up vertically across rows, with the score column right-aligned, even when scores have different digit counts

#### Scenario: Welcome screen handles an empty table

- **WHEN** the welcome screen is shown with no persisted scores
- **THEN** it renders a graceful "no scores yet" indication instead of an empty list

### Requirement: Persisted table reflected without reload

The persisted table SHALL be reflected across a restart without a page reload:
`UIScene` persists across `GameScene` restarts and holds the table in memory as
the source of truth after loading, so the HUD `HI` readout and any subsequent
high-score checks use the freshly inserted entries. Setting a new high score and
then restarting SHALL show the updated best in the HUD without reloading the page.

#### Scenario: Restart reflects a freshly set high score

- **WHEN** the player sets a new high score, confirms initials, and then restarts from the end screen
- **THEN** the HUD `HI` readout shows the freshly set best without a page reload

