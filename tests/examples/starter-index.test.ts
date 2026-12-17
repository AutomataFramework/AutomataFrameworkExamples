import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, test } from 'bun:test'

const root = join(import.meta.dirname, '..', '..')

test("the starter's example index and the examples agree", () => {
  const skill = join(root, 'node_modules/@automataframework/tools/skills/find-an-example/SKILL.md')
  // Read the Example column only. The introduction also names an example.
  const indexed = readFileSync(skill, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((row) => row.split('|').at(-2)?.trim().replace(/^`(.*)`$/, '$1'))

  const readmes = new Bun.Glob('*/*/README.md').scanSync({ cwd: join(root, 'examples') })
  const examples = Array.from(readmes, (path) => dirname(path).replaceAll('\\', '/'))

  expect(examples.length).toBeGreaterThan(0)
  expect(indexed.sort()).toEqual(examples.sort())
})
