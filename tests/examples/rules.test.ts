// Every example keeps the owner's example rules (`scripts/example-rules.ts`): the same checks the Claude Code hook runs
// on each write, here on every file of every example, so a change made by hand is held to them too.
import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { describe as say, sweep } from '../../scripts/example-rules.ts'

test('every example keeps the example rules', async () => {
  const problems = await sweep(join(import.meta.dirname, '..', '..'))
  expect(problems.map(say)).toEqual([])
})
