// The feature map (`docs/superpowers/features.md`) is the reviewer's and the walker's list of journeys. Each row
// names the harness case that proves its journey; this fails when a row names a case or file that is not there, or
// when a case has no row.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'bun:test'
import { loadCases } from '../harness/cases.ts'

type Row = { journey: string; file: string; id: string }

/** The journey rows of a feature map: every table row past the header and its rule. */
function rowsOf(text: string): Row[] {
  return text
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^\|\s*(Journey|-)/.test(line))
    .map((line) => {
      const [journey = '', file = '', id = ''] = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim().replace(/^`|`$/g, ''))
      return { journey, file, id }
    })
}

/** What is wrong with the map, as plain sentences: a row whose case or file is not there, or a case with no row. */
function mapProblems(rows: Row[], ids: string[], exists: (path: string) => boolean): string[] {
  const named = new Set(rows.map((r) => r.id))
  const wrongRows = rows.flatMap(({ journey, file, id }) => {
    if (!journey) return [`A row has no journey: ${file} ${id}`]
    if (!file || !id) return [`"${journey}" has no case.`]
    if (!exists(file)) return [`"${journey}" names ${file}, which is not there.`]
    if (!file.startsWith(`harness/cases/${id.split('/')[0]}/`))
      return [`"${journey}" names ${id}, which ${file} cannot hold.`]
    return ids.includes(id) ? [] : [`"${journey}" names the case ${id}, which the harness does not have.`]
  })
  const missing = ids.filter((id) => !named.has(id)).map((id) => `The case ${id} has no row on the feature map.`)
  return [...wrongRows, ...missing]
}

const root = join(import.meta.dirname, '..')

test('a row with no case, a missing file or case, and a case with no row are each named', () => {
  const rows = rowsOf(
    [
      '| Journey | Case file | Case |',
      '| --- | --- | --- |',
      '| plays | `harness/cases/1a/a.ts` | `1a/plays` |',
      '| no case | | |',
      '| gone | `harness/cases/1a/b.ts` | `1a/plays` |',
      '| wrong folder | `harness/cases/1a/a.ts` | `ruken/plays` |',
      '| renamed | `harness/cases/1a/a.ts` | `1a/old-name` |',
    ].join('\n'),
  )
  const exists = (path: string) => path === 'harness/cases/1a/a.ts'
  expect(mapProblems(rows, ['1a/plays', '1a/unlisted'], exists)).toEqual([
    '"no case" has no case.',
    '"gone" names harness/cases/1a/b.ts, which is not there.',
    '"wrong folder" names ruken/plays, which harness/cases/1a/a.ts cannot hold.',
    '"renamed" names the case 1a/old-name, which the harness does not have.',
    'The case 1a/unlisted has no row on the feature map.',
  ])
})

test('every journey on the feature map has a case that is there, and every case has a row', async () => {
  const path = join(root, 'docs', 'superpowers', 'features.md')
  expect(existsSync(path)).toBe(true)
  const rows = rowsOf(existsSync(path) ? readFileSync(path, 'utf8') : '')
  expect(rows.length).toBeGreaterThan(0)
  const ids = (await loadCases()).map((c) => c.id)
  expect(mapProblems(rows, ids, (file) => existsSync(join(root, file)))).toEqual([])
})
