## Why

The repository has documentation and the spec-driven workflow in place, but no runnable application yet: there is no `src/`, no build tooling, and no test runner. Every subsequent gameplay change (paddle, ball, bricks, score) depends on a working foundation. This change establishes that foundation so feature work can begin.

## What Changes

- Introduce the TypeScript + Phaser 3 + Vite toolchain with `package.json`, `tsconfig.json` (strict mode), and a Vite config.
- Add the `src/` layout defined in the frontend standards (`main.ts`, `scenes/`, `objects/`, `systems/`, `config.ts`).
- Render an 800x600 canvas scaled to fit (`Scale.FIT`) with Arcade physics and no gravity.
- Add the scene skeleton: `BootScene` (asset loading), `GameScene` (gameplay placeholder), `UIScene` (HUD/overlay placeholder), registered in `main.ts`.
- Configure Vitest for unit testing the pure logic in `src/systems/`, with a `tests/` directory mirroring `src/`.
- Provide working `npm run dev`, `npm test`, and `npm run build` (and `npm run preview`) scripts; the build must pass with no TypeScript errors.

## Capabilities

### New Capabilities
- `project-scaffold`: The buildable, testable project foundation — toolchain (TypeScript, Phaser 3, Vite, Vitest), the `src/` directory structure, the 800x600 canvas with the Boot/Game/UI scene skeleton, and the working dev/test/build scripts.

### Modified Capabilities
<!-- None — this is the first change; no existing specs to modify. -->

## Impact

- **New tooling/config**: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vitest` configuration, `index.html`.
- **New source**: `src/main.ts`, `src/config.ts`, `src/scenes/{BootScene,GameScene,UIScene}.ts`, empty `src/objects/` and `src/systems/` (populated by later changes), `tests/` skeleton.
- **Dependencies added**: `phaser`; dev: `typescript`, `vite`, `vitest` (and coverage tooling).
- **No backend, API, or data model** — frontend-only project.
- Unblocks Issues #2–#5 (paddle/ball, bricks, score/lives, power-ups), which build on this scaffold.
