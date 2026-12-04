import { defineConfig } from 'vitest/config';

// Solo las reglas de Firestore, con el emulador en marcha (npm run test:reglas).
export default defineConfig({
  test: {
    include: ['tests/reglas/**/*.test.ts'],
    environment: 'node',
    testTimeout: 15000,
    fileParallelism: false,
  },
});
