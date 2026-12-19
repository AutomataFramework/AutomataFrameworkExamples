import { automata } from '@automataframework/shell/vite'
import { defineConfig } from 'vite'

// `automata()` brings in the game's own words from `messages/`, in the languages `public/automata.json` lists.
export default defineConfig({ plugins: [automata()] })
