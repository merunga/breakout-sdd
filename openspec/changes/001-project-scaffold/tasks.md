# Tasks: 001-project-scaffold

## 1. Tooling
- [ ] 1.1 Init Vite project (`vanilla-ts` template), strict tsconfig
- [ ] 1.2 Add Phaser 3 dependency
- [ ] 1.3 Add Vitest + sample passing test for `src/config.ts`

## 2. Game shell
- [ ] 2.1 Create `src/config.ts` (width 800, height 600, colors)
- [ ] 2.2 Create `BootScene` -> starts `GameScene` + `UIScene`
- [ ] 2.3 Create `GameScene` rendering a centered "READY" text from config
- [ ] 2.4 Create `UIScene` (empty placeholder)
- [ ] 2.5 Wire `src/main.ts`: Phaser.Game with Scale.FIT, arcade physics, scenes registered

## 3. Verify
- [ ] 3.1 `npm run dev` shows 800x600 canvas with READY text
- [ ] 3.2 `npm test` passes
- [ ] 3.3 `npm run build` succeeds with no TS errors
