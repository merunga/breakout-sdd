/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

// GitHub Pages serves this project under /<repo>/. The base path is only
// applied to the production build; `npm run dev` stays root-served. If the
// repo is renamed, update this single value.
const GITHUB_PAGES_BASE = '/spec-breaker-backup/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? GITHUB_PAGES_BASE : '/',
  // Phaser is large; keep dependency pre-bundling explicit for faster dev startup.
  optimizeDeps: {
    include: ['phaser'],
  },
  test: {
    globals: true,
    // Pure logic in src/systems/ needs no DOM; default node environment is fine.
    environment: 'node',
    include: ['tests/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/systems/**/*.ts'],
    },
  },
}));
