import { automata } from '@automataframework/shell/vite'
import { defineConfig } from 'vite'

// `automata()` brings in the game's own words from `messages/`, in the languages `public/automata.json` lists. The
// shell brings its own words (Settings, Back, Paused and the rest) in English and Spanish.
export default defineConfig({ plugins: [automata()] })
