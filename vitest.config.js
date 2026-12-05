import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    alias: {
      '@datashadow/shared': path.resolve(__dirname, 'shared/src/index.js'),
    },
  },
  test: {
    include: ['shared/src/**/*.test.js', 'server/src/**/*.test.js', 'client/src/**/*.test.{js,jsx}'],
    environment: 'node',
  },
});
