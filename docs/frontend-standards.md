# Frontend Standards — Phaser / TypeScript

Extends `docs/base-standards.md`. This is a frontend-only project: there are no backend standards, API spec or data model. Game rules live in `docs/game-design.md`.

## Project structure

```
src/
├── main.ts              # Phaser.Game config + scene registration
├── scenes/              # One file per scene
├── objects/             # Game objects (Paddle, Ball, BrickGrid)
├── systems/             # Pure logic, no Phaser deps (scoring, level data)
└── config.ts            # Constants (sizes, speeds, colors)
tests/                   # Vitest, mirrors src/
```

## Rules

- **TypeScript strict mode.** No `any`, no non-null assertions.
- **Constants in `config.ts`**, never magic numbers in scenes.
- **Pure logic in `systems/`**: anything testable without a canvas (score calculation, bounce angle math, grid generation) must not import Phaser. This is what gets unit-tested.
- **Scenes are thin**: wire input/physics/rendering, delegate logic to objects and systems.
- **One scene per file**, named `XxxScene`.
- **Events over coupling**: scenes communicate via the Phaser event emitter (`this.events` / registry), never direct references.
- **Lint and format are enforced.** Prettier (`.prettierrc.json`) owns formatting; ESLint (flat config, `eslint.config.js`) lints `src/` and `tests/` and enforces the no-`any` / no-non-null rules above. Run `npm run lint` and `npm run format:check` before committing — CI fails on violations. See [development_guide.md](./development_guide.md).

## Scene events

Scenes emit named events on their event emitter (`this.events`) so other systems can react without direct references. Current contract:

| Event | Emitter | When | Payload |
|---|---|---|---|
| `ball-lost` | `GameScene` | The last ball in play exits the bottom edge of the canvas | none |
| `brick-destroyed` | `GameScene` | A brick is destroyed by the ball | `{ row: number }` |
| `level-cleared` | `GameScene` | The last brick is destroyed | none |
| `score-changed` | `GameScene` | The score changes | `{ score: number }` |
| `lives-changed` | `GameScene` | The lives count changes | `{ lives: number }` |
| `game-over` | `GameScene` | Lives reach 0 | `{ score: number }` |
| `powerup-dropped` | `GameScene` | A destroyed brick drops a power-up | `{ type: PowerUpType }` |
| `powerup-collected` | `GameScene` | The paddle catches a power-up | `{ type: PowerUpType }` |
| `powerup-expired` | `GameScene` | A time-boxed power-up effect ends | `{ type: PowerUpType }` |

`GameScene` is the single source of truth for game state (score, lives, status). It consumes its own `ball-lost` (decrement lives), `brick-destroyed` (award points by row), and `level-cleared` (win state) through the pure `systems/scoring.ts` reducer, then emits the derived `score-changed` / `lives-changed` / `game-over` events. `UIScene` is pure presentation: it subscribes to those derived events (plus `level-cleared`) to render the HUD and the Game Over / Victory screens, and persists across `GameScene` restarts. While lives remain, the ball resets on the paddle and relaunches on input; at 0 lives the ball stops and the game ends. Destroyed bricks may drop power-ups: `GameScene` spawns and resolves them (catch effects, multiball ball collection, last-ball loss gating) and emits the `powerup-*` events; `UIScene` consumes them to show an active-effect indicator. See [game-design.md](./game-design.md) for power-up rules.

## Testing

- Vitest for `systems/` and pure helpers — this is where the 90% coverage target applies
- Scenes/objects: smoke-test construction only; user-facing changes also require a Playwright MCP browser pass (optional only for pure `systems/` logic) — see [openspec-tasks-mandatory-steps.md](./openspec-tasks-mandatory-steps.md)
- TDD: failing test first for any logic in `systems/`

## Git workflow

- Feature branches per OpenSpec change (e.g. `feature/002-paddle-and-ball`)
- Conventional commits, small and focused
- One change archived before starting the next

## Assets

- Prefer generated textures (`Graphics`) over image files while prototyping — keeps the repo asset-free and diffs reviewable
- If images are added: `public/assets/`, kebab-case names
