import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/snake-classic/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
