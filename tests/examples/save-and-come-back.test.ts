import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'bun:test'

test('Save and come back keeps stars clear of the square and replays their positions across 1,000 seeds', () => {
  // The framework registers traits by name. Little helpers has its own walker and star with different fields.
  execFileSync(process.execPath, [join(import.meta.dirname, 'star-placements.ts')])
})
