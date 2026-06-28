/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  // Surge serves the site at its subdomain root, so the default base ('/') is
  // correct for both `npm run dev` and the production build.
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
});
