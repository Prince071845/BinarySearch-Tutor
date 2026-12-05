import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{js,mjs,ts}'],
    globals: false,
    clearMocks: true,
    restoreMocks: true,
  },
});
