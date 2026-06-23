# Change: 001-project-scaffold

## Why

We need a running TypeScript + Phaser 3 + Vite shell before any gameplay can be specced. This change establishes the build, the scene skeleton and the testing setup that every later change builds on.

## What Changes

- Vite project with TypeScript strict mode
- Phaser 3 installed and configured (800x600, Scale.FIT, arcade physics)
- Scene skeleton: `BootScene`, `GameScene`, `UIScene` registered and transitioning
- `src/config.ts` with canvas constants
- Vitest configured with a passing sample test
- `npm run dev` serves a blank game canvas with a visible "ready" indicator

## Out of Scope

- Paddle, ball, bricks, input (002+)
- Any assets

## Impact

- New capability: `game-shell`
- New files: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/**`, `tests/**`
