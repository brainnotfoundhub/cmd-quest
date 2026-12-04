import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// GitHub Pages sirve el sitio en https://<usuario>.github.io/cmd-quest/
export default defineConfig({
  base: '/cmd-quest/',
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    // Las reglas de Firestore necesitan el emulador: `npm run test:reglas`.
    exclude: ['tests/reglas/**', 'node_modules/**'],
    environment: 'node',
  },
});
