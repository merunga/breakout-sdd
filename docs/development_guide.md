# Development Guide

Setup, run, and test instructions for **spec-breaker** — a Breakout-style web game built with
TypeScript + Phaser 3 + Vite, driven by spec-driven development (see [README](../README.md)).

This is a frontend-only project: no backend, database, or API. Game rules live in
[game-design.md](./game-design.md); conventions in [frontend-standards.md](./frontend-standards.md).

## Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **Git**
- An AI coding agent (OpenCode, Claude Code, Cursor, Copilot or Gemini) — optional, for the SDD workflow
- **OpenSpec** for the spec workflow: `npm install -g @fission-ai/openspec@latest`

## 1. Clone and install

```bash
git clone <repo-url>
cd spec-breaker
npm install
```

> Note: the `src/` and build tooling are produced by the `001-project-scaffold` change.
> On a fresh clone before that change is applied, `npm install` only resolves the
> dependencies declared so far. Run the scaffold change first (see the SDD workflow below).

## 2. Run the game

```bash
# Start the Vite dev server (hot reload)
npm run dev
```

The game is served at `http://localhost:5173` (Vite default) and renders an 800x600 canvas
scaled to fit (Phaser `Scale.FIT`).

## 3. Build

```bash
# Type-check and produce a production build in dist/
npm run build

# Preview the production build locally
npm run preview
```

The build MUST succeed with no TypeScript errors (strict mode, no `any`).

## 4. Testing

Unit tests use **Vitest** and target the pure logic in `src/systems/` (scoring, bounce-angle
math, grid generation) — anything testable without a canvas. See the testing section in
[frontend-standards.md](./frontend-standards.md) for the coverage target and what to test.

```bash
# Run all unit tests once
npm test

# Watch mode
npm run test -- --watch

# With coverage
npm run test -- --coverage
```

End-to-end browser testing is driven via the Playwright MCP server (configured in `.mcp.json`),
not a checked-in suite. It is **mandatory for user-facing changes** and optional only for changes
confined to pure `src/systems/` logic — see
[openspec-tasks-mandatory-steps.md](./openspec-tasks-mandatory-steps.md).

## 5. Project layout

```
src/
├── main.ts      # Phaser.Game config + scene registration
├── scenes/      # One file per scene (BootScene, GameScene, UIScene)
├── objects/     # Game objects (Paddle, Ball, BrickGrid)
├── systems/     # Pure logic, no Phaser deps — unit-tested here
└── config.ts    # Constants (sizes, speeds, colors)
tests/           # Vitest, mirrors src/
```

## 6. Spec-driven workflow

Each feature starts from a GitHub Issue and flows through OpenSpec one change at a time:

```bash
/enrich-us <issue>     # refine the GitHub issue into an implementation-ready story
/ff <change>           # create spec artifacts (proposal, spec, tasks)
/apply <change>        # implement tasks (TDD)
/verify <change>       # validate against the spec
/adversarial-review    # red-team review (optional)
/archive <change>      # done
/commit
```

See [README](../README.md) for the full demo arc and [base-standards.md](./base-standards.md)
for the core development rules.
