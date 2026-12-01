// Builds the test game into the folder Ruken copies. Relative addresses only, because on Ruken the game sits under a
// pass in its path. Built scripts go in `files/`, not Vite's `assets/`, which the content-licence check reads as art.
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  build: {
    outDir: fileURLToPath(new URL('../../ruken/test-game', import.meta.url)),
    assetsDir: 'files',
    emptyOutDir: true,
    sourcemap: false,
  },
})
