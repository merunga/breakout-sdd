## Context

`spec-breaker` is a frontend-only Breakout game to be built with TypeScript + Phaser 3 + Vite, driven by spec-driven development. The repo currently has documentation, the SDD workflow, and the Playwright MCP config, but no application code, build tooling, or test runner. This change creates the runnable foundation that Issues #2–#5 build on. Game rules are fixed in `docs/game-design.md` (800x600 canvas, `Scale.FIT`, Arcade physics, no gravity, Boot/Game/UI scenes); conventions in `docs/frontend-standards.md`.

## Goals / Non-Goals

**Goals:**
- A buildable, type-safe project: `npm run dev`, `npm test`, and `npm run build` all work.
- The `src/` structure from the frontend standards, with the Boot/Game/UI scene skeleton.
- An 800x600 `Scale.FIT` canvas with Arcade physics (no gravity).
- Vitest wired for pure `src/systems/` logic, proven by a green sample test.

**Non-Goals:**
- No gameplay: paddle, ball, bricks, scoring, lives, and power-ups are out of scope (later changes).
- No game assets — prototype with generated textures (`Graphics`); `BootScene` only sets up the loading flow.
- No CI configuration, deployment, or backend (frontend-only project).

## Decisions

- **Vite over Webpack/Parcel.** Vite is the lightest fast-HMR option and is already assumed by `docs/development_guide.md` (dev server on `:5173`). Alternative (Webpack) rejected: heavier config, no benefit for a single-page game.
- **Vitest over Jest.** Vitest shares Vite's config/transform pipeline, so TS + ESM work with no extra setup; native coverage. Jest rejected: separate transform config and ESM friction.
- **Phaser via npm dependency, ESM import.** Import the `phaser` package in `main.ts` rather than a CDN script tag, so the build is self-contained and type-checked.
- **`Scale.FIT` + Arcade physics, gravity 0**, set in the `Phaser.Game` config object in `main.ts`, per `docs/game-design.md`.
- **Scene responsibilities kept thin.** `BootScene` loads (nothing to load yet beyond setup) and starts `GameScene`; `GameScene` and `UIScene` are placeholders this change. Logic stays out of scenes per the standards.
- **Constants in `src/config.ts`.** Canvas width/height/colors live here from day one to avoid magic numbers later.
- **Sample test in `systems/`.** A trivial pure function (e.g. an identity/clamp helper or a `version` constant) with a Vitest test proves the harness without pre-empting later gameplay logic.

## Risks / Trade-offs

- **Empty `objects/`/`systems/` dirs may be dropped by git** → keep a minimal real file (the sample `systems/` helper + its test) so the structure is committed and the harness is proven.
- **Node version mismatch** (`docs/development_guide.md` requires Node ≥ 20.19.0) → declare an `engines` field in `package.json` so contributors get a clear warning.
- **Strict TypeScript may surface Phaser typing friction** → keep scene code minimal this change; resolve typing issues as gameplay is added, never by relaxing `strict` or adding `any`.
- **Naming mismatch with docs**: `docs/development_guide.md` refers to `001-project-scaffold`, but OpenSpec change names must start with a letter, so the change is named `project-scaffold`. The feature branch may still use the `001-` prefix per the git-workflow convention.
