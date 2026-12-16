// The example's own words, from `messages/`, which the framework's Vite plugin brings in. The pane and the episode's
// name on the HUD read them in the language the player picked (the shell sets the page's `lang`).
type Message = (inputs?: Record<string, unknown>, options?: { locale?: string }) => string

/** One of the game's own words, in the language now chosen; its name when the words are not in yet. */
export function word(name: string): string {
  const words = (globalThis as { __automataWords?: Record<string, Message> }).__automataWords
  return words?.[name]?.({}, { locale: globalThis.document?.documentElement.lang || 'en' }) ?? name
}
