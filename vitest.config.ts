import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['export-nextjs/**', 'node_modules/**', 'dist/**'],
  },
});
