import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// GitHub Pages sirve el sitio en https://<usuario>.github.io/cmd-quest/
export default defineConfig({
  base: '/cmd-quest/',
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
  },
});
