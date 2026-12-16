// The files the pane's drop-down offers: three versions of the game's one level file, each read as text from under
// `public/`, and one made here with a mistake on purpose. Each is a whole `content/level.json`, so its `id` is "level":
// a change goes to the file the game lists, and core refuses text whose id is another file's.

/** A ready-made level: its name in the game's own words, and where its text is read. */
export type ReadyMade = { name: string; path: string }

export const readyMade: ReadyMade[] = [
  { name: 'calmNight', path: 'content/level.json' },
  { name: 'busyDay', path: 'ready-made/busy-day.json' },
  { name: 'giantSquare', path: 'ready-made/giant-square.json' },
]

/** Calm night with its speed written as a word, the kind of slip a person makes: core names it on line 7. */
export const withMistake = (calmNight: string): string => calmNight.replace(/"speed": \d+/, '"speed": "fast"')
