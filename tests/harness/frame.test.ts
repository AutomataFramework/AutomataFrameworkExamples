// Every example is shown on the site the same way: a bar above it (its name, Full screen, Mute and "See the code",
// which opens its own folder here) and its first frame dimmed under "Click to try". Both are turned on in the
// example's page file, so a new example that forgets them fails here.
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, test } from 'bun:test'
import { smallExamples } from '../../harness/examples.ts'

const examples = join(import.meta.dir, '../../examples')
const source = 'https://github.com/AutomataFramework/AutomataFrameworkExamples/tree/main/examples'

type Content = { kind: string; path: string }

test('there are examples to check', () => {
  expect(smallExamples().length).toBeGreaterThan(0)
})

for (const example of smallExamples()) {
  test(`${example.id}: its page file turns on the bar, with its own code link, and Click to try`, () => {
    const listed = JSON.parse(readFileSync(join(example.source, 'public/automata.json'), 'utf8')) as {
      content: Content[]
    }
    const entry = listed.content.find((one) => one.kind === 'page')
    expect(entry, `${example.id} lists no page file in public/automata.json`).toBeDefined()
    const page = JSON.parse(readFileSync(join(example.source, 'public', entry?.path ?? ''), 'utf8')) as {
      topBar?: { source?: string }
      pressToStart?: boolean
    }
    expect(page.topBar?.source).toBe(`${source}/${relative(examples, example.source)}`)
    expect(page.pressToStart).toBe(true)
  })
}
