## 0. Setup: Feature Branch (MANDATORY — FIRST STEP)

- [x] 0.1 Confirm work is on `feature/014-retro-sound-effects` (created during fast-forward, stacked on `feature/013-differentiate-final-scores`)
- [x] 0.2 Verify current branch with `git status` before any code changes

## 1. Config constants

- [x] 1.1 Add audio constants to `src/config.ts`: `AUDIO_MUTE_STORAGE_KEY` (`'spec-breaker:audio-muted'`), master/SFX/music gain levels, and the mute key (`'M'`) — no inlined magic numbers downstream
- [x] 1.2 Add a lock test in `tests/config.test.ts` for the new audio constants (storage key + gain values)

## 2. Systems: Mute persistence (TDD, pure)

- [x] 2.1 Write failing Vitest tests in `tests/systems/audioSettings.test.ts` for `loadAudioMuted` / `saveAudioMuted` using an injectable `StorageLike` (default unmuted, persists true/false, tolerates missing key and corrupt/invalid values without throwing, swallows write failures) — mirror `highScores.ts`
- [x] 2.2 Implement `src/systems/audioSettings.ts` until the tests pass (pure, no Phaser, injectable storage defaulting to `window.localStorage`)

## 3. Systems: Sound recipe catalog (TDD, pure)

- [x] 3.1 Write failing Vitest tests in `tests/systems/audioSynth.test.ts` asserting a `SoundSpec` catalog has a distinct entry for every gameplay moment (`ball-paddle`, `ball-wall`, `brick-break`, `powerup`, `ball-lost`, `level-cleared`, `game-over`, `game-won`), each with valid tone steps (waveform, frequencies, positive duration/gain) in a sane retro range
- [x] 3.2 Implement `src/systems/audioSynth.ts` (pure data + types: `SoundSpec`, `ToneStep`, sound-id union, catalog) until tests pass — no Web Audio, no Phaser

## 4. Audio engine (Web Audio, browser-coupled)

- [x] 4.1 Implement `src/audio/AudioEngine.ts`: lazily create one `AudioContext` + master `GainNode`; `unlock()` (resume on gesture), `play(spec)` (schedule oscillator + gain envelope per `ToneStep` on the Web Audio clock, auto-disconnecting nodes on stop), `setMuted(bool)` (master gain 0 vs full), `suspend()`/`resume()`, `close()`
- [x] 4.2 Keep gains low and envelopes short so overlapping sounds (rapid brick breaks, multiball) do not clip

## 5. Scene wiring: gameplay events → audio

- [x] 5.1 In `GameScene`, enable `ball.body.onWorldBounds = true` and emit a new additive `wall-bounce` event from `this.physics.world.on('worldbounds', …)` — no change to existing bounce behavior
- [x] 5.2 Implement `src/objects/AudioManager.ts`: hold the `AudioEngine`, subscribe once to `GameScene.events` (`paddle-hit`→ball-paddle, `wall-bounce`→ball-wall, `brick-destroyed`→brick-break, `powerup-collected`→powerup, `ball-lost`, `level-cleared`, `game-over`, `game-won`), map each to `engine.play(catalog[id])`, hold/apply mute, expose `toggleMute()`, `unlock()`, `suspend()`/`resume()`
- [x] 5.3 In `UIScene.create()`, instantiate the `AudioManager`, load the persisted mute state into it, and tear it down (`engine.close()`) on `SHUTDOWN` (mirrors the existing event subscribe/unsubscribe pattern; survives `GameScene` restarts)
- [x] 5.4 Call `audioManager.unlock()` from `UIScene.startGame()` (the first welcome-screen SPACE/pointer gesture) so the context resumes within the autoplay policy

## 6. Mute toggle + on-screen indicator

- [x] 6.1 Bind `keydown-M` in `UIScene` to `audioManager.toggleMute()`, persisting the new state via `saveAudioMuted` (unbind on `SHUTDOWN`)
- [x] 6.2 Add an on-screen mute indicator to the HUD (reusing `retroStyle`/`THEME`) that reflects muted/unmuted and updates on toggle
- [x] 6.3 Suspend/resume audio on pause/resume by calling `audioManager.suspend()`/`resume()` from the existing `UIScene` pause handling

## 7. Background music (STRETCH — only if SFX, mute, and pause are complete)

- [x] 7.1 Add a low-gain music bus and a short looping retro sequence scheduled on the Web Audio clock in `AudioEngine`, started from `startGame()` and governed by the same mute and pause
- [x] 7.2 Verify the music loop is asset-free and respects mute + pause; skip/defer cleanly if effort runs out (SFX + mute remain the committed deliverable)

## 8. Review and Update Existing Unit Tests (MANDATORY)

- [x] 8.1 Update any affected tests; ensure new `systems/audioSettings` and `systems/audioSynth` behavior is covered

## 9. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [x] 9.1 Run targeted tests for changed modules (`npm test -- tests/systems/audioSettings.test.ts tests/systems/audioSynth.test.ts tests/config.test.ts`)
- [x] 9.2 Run the full suite `npm test` and confirm green
- [x] 9.3 Confirm the coverage target on touched `src/systems/` logic holds

## 10. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [x] 10.1 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertion introduced
- [x] 10.2 Run `npm run lint` and `npm run format:check` and resolve any violations

## 11. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [x] 11.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL; `browser_snapshot` confirming the 800x600 canvas renders
- [x] 11.2 Start play from the welcome screen (SPACE/click) and confirm the audio context unlocks (no autoplay error in console)
- [x] 11.3 Drive play and verify each moment triggers its effect: paddle bounce, wall bounce, brick break, power-up collect, ball lost, level clear (use Shift+L dev skip), game over, and game won
- [x] 11.4 Toggle mute with `M`: confirm all audio silences, the on-screen indicator updates, and reload preserves the muted preference
- [x] 11.5 Pause with `P`/`Esc` and confirm audio suspends and resumes; capture snapshots evidencing the verified scenarios, then close the browser session

## 12. Update Technical Documentation (MANDATORY)

- [x] 12.1 Add an "Audio" section to `docs/game-design.md` (retro asset-free SFX on key moments, mute toggle + persistence, autoplay-safe context, pause behavior, optional music) and add the `M` mute control to the Controls section
- [x] 12.2 Update `docs/frontend-standards.md` for the new `wall-bounce` event, the `systems/audioSettings`, `systems/audioSynth`, `audio/AudioEngine`, and `objects/AudioManager` modules, and the `UIScene`-owned audio lifecycle
