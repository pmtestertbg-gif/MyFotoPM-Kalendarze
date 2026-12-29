import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
// Całość trafia do jednego pliku HTML – działa także po dwukliku, bez serwera i bez internetu.
export default defineConfig({
  base: './',
  plugins: [react(), { name: 'ascii-fffd', generateBundle(_o, b) { for (const f of Object.values(b)) if (f.type === 'chunk') f.code = f.code.replaceAll('\uFFFD', '\\uFFFD') } }, viteSingleFile()],
  publicDir: false,
  // docs/ to gotowy program (GitHub Pages); folder docs/przyklady zostaje nietknięty
  build: { outDir: 'docs', emptyOutDir: false, target: 'es2022', chunkSizeWarningLimit: 8000 },
  test: { testTimeout: 120000 },
})
