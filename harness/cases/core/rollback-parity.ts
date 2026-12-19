import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import type { Case } from '../../cases.ts'
import { smallExamples } from '../../examples.ts'

export const cases: Case[] = [{
  id: 'core/rollback-parity', kind: 'node', slice: 'core',
  check: 'Every core example restores and replays 50 seeded snapshots with the same hashes as uninterrupted play.',
  async run() {
    const worker = join(import.meta.dirname, '../../../tests/examples/rollback-parity-worker.ts')
    const node = process.versions.bun ? 'node' : process.execPath
    for (const example of smallExamples().filter(({ id }) => id.startsWith('core/')))
      execFileSync(node, [worker, example.source])
  },
}]
