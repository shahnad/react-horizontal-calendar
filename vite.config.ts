/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ command, mode }) => {
  const isLibBuild = command === 'build' && mode !== 'demo';

  return {
    plugins: [react(), tailwindcss()],
    // The demo is served from GitHub Pages under /<repo>/
    base: mode === 'demo' ? './' : '/',
    publicDir: isLibBuild ? false : 'public',
    build: isLibBuild
      ? {
          outDir: 'dist',
          emptyOutDir: true,
          sourcemap: true,
          lib: {
            entry: fileURLToPath(new URL('./src/lib/index.ts', import.meta.url)),
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
          },
          rolldownOptions: {
            external: ['react', 'react-dom', 'react/jsx-runtime', 'clsx', 'tailwind-merge'],
          },
        }
      : { outDir: 'demo-dist', emptyOutDir: true },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
