import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    target: 'es2022',
    assetsDir: 'files',
    // three.js is one large chunk. It only loads when a level opens.
    chunkSizeWarningLimit: 900,
  },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'] },
});
