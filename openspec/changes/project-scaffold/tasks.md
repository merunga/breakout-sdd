## 0. Setup: Create Feature Branch (MANDATORY — FIRST STEP)

- [ ] 0.1 Create feature branch `feature/001-project-scaffold` from `main`
- [ ] 0.2 Verify branch creation and current branch status

## 1. Toolchain and dependencies

- [ ] 1.1 Create `package.json` with `phaser` dependency and `typescript`, `vite`, `vitest` (+ coverage) dev dependencies, plus an `engines` field for Node ≥ 20.19.0
- [ ] 1.2 Add npm scripts: `dev` (vite), `build` (type-check + vite build), `preview` (vite preview), `test` (vitest run)
- [ ] 1.3 Create `tsconfig.json` in strict mode (no `any`, no non-null assertions)
- [ ] 1.4 Create `vite.config.ts` and `index.html` mounting the Phaser game
- [ ] 1.5 Run `npm install` and confirm a clean install

## 2. Source structure and config

- [ ] 2.1 Create the `src/` layout: `src/scenes/`, `src/objects/`, `src/systems/`, and `tests/` mirroring `src/`
- [ ] 2.2 Create `src/config.ts` with canvas constants (800x600) and shared colors
- [ ] 2.3 Create `src/main.ts` with the `Phaser.Game` config: 800x600, `Scale.FIT`, Arcade physics with gravity 0, and scene registration

## 3. Scene skeleton

- [ ] 3.1 Create `src/scenes/BootScene.ts` (asset-loading flow placeholder) that starts `GameScene`
- [ ] 3.2 Create `src/scenes/GameScene.ts` (gameplay placeholder)
- [ ] 3.3 Create `src/scenes/UIScene.ts` (HUD/overlay placeholder)
- [ ] 3.4 Register `BootScene`, `GameScene`, `UIScene` in `main.ts`

## 4. Systems sample test (TDD — proves the Vitest harness)

- [ ] 4.1 Write a failing Vitest test under `tests/systems/` for a pure helper (e.g. a `clamp` used for paddle bounds later)
- [ ] 4.2 Implement the helper in `src/systems/` until the test passes

## 5. Review and Update Existing Unit Tests (MANDATORY)

- [ ] 5.1 Confirm the `tests/` layout mirrors `src/` and the sample systems test is in place

## 6. Run Unit Tests (MANDATORY — AGENT MUST EXECUTE)

- [ ] 6.1 Run targeted test for the sample systems helper (`npm test -- <path>`)
- [ ] 6.2 Run full suite `npm test` and confirm green; capture passed/failed/skipped summary
- [ ] 6.3 Confirm the coverage target in frontend-standards.md holds for touched `src/systems/` logic

## 7. Type-check and Build Gate (MANDATORY — AGENT MUST EXECUTE)

- [ ] 7.1 Run `npm run build`; confirm zero TypeScript errors and no `any` / non-null assertions introduced
- [ ] 7.2 Run `npm run preview` and confirm the production bundle serves

## 8. Browser Verification with Playwright MCP (MANDATORY — AGENT MUST EXECUTE)

- [ ] 8.1 Start the dev server (`npm run dev`) and `browser_navigate` to the local URL
- [ ] 8.2 Take a `browser_snapshot` confirming an 800x600 canvas renders and is scaled to fit
- [ ] 8.3 Confirm via console/snapshot that `BootScene` runs first and transitions to `GameScene` with no errors
- [ ] 8.4 Capture snapshots evidencing the rendered canvas; close the browser session

## 9. Update Technical Documentation (MANDATORY)

- [ ] 9.1 Update `docs/development_guide.md` if setup/run/build/test instructions changed during implementation
- [ ] 9.2 Update `docs/frontend-standards.md` if the realized project structure or scene contract differs from the documented layout
