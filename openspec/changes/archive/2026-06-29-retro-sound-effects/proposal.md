## Why

The game is currently silent, which makes it feel flat and un-arcade-like. Adding retro 8-bit sound effects on the key gameplay moments (and a touch of background music) gives the game life and the tactile feedback players expect from a Breakout-style arcade game. To stay consistent with our asset-free, generated-texture approach, the audio is synthesized at runtime via the Web Audio API rather than shipping bundled audio files.

## What Changes

- Add a runtime Web Audio synthesizer (asset-free) that produces retro / 8-bit style sounds — no audio files are added to the repo.
- Play sound effects on the key gameplay moments: ball bounce (paddle/wall/brick), brick break, power-up spawn and/or collect, losing a ball, clearing a level, and game over / win.
- Add a mute/unmute toggle (keyboard shortcut plus an on-screen indicator) with the preference persisted across sessions, following the existing localStorage pattern.
- Respect browser autoplay policy: initialize/resume the audio context on the first user interaction so sound is not blocked.
- **Stretch (optional):** light, asset-free retro background music in the same spirit, also synthesized at runtime, governed by the same mute toggle.

## Capabilities

### New Capabilities
- `audio`: Runtime-synthesized retro sound effects tied to gameplay moments, a persisted mute toggle, autoplay-policy-safe audio context handling, and optional asset-free background music.

### Modified Capabilities
<!-- None. Audio hooks are additive: they observe existing gameplay events without changing the requirements of bricks, paddle-and-ball, power-ups, score-and-lives, or levels. -->

## Impact

- **New code:** an audio system under `src/systems/` (Web Audio synthesis + a small sound-effect catalog), a mute-preference persistence helper following the high-scores localStorage pattern, and an on-screen mute indicator.
- **Wiring:** existing scenes/systems that already detect gameplay moments (collisions, brick destruction, power-up handling, life loss, level clear, game over/win) gain calls/subscriptions to trigger sounds. No gameplay logic or existing spec requirements change.
- **Input:** a new keyboard shortcut for mute toggle.
- **Dependencies:** none added — Web Audio API is built into the browser.
- **Testing:** pure audio-catalog/preference logic is unit-testable in node env; actual sound playback and Phaser wiring are verified via the Playwright browser pass (Phaser/Web Audio objects are not unit-testable in node).
