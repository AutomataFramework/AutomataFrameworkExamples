import { expect, test } from 'bun:test'
import { cases } from '../../harness/cases/core/rollback-parity.ts'
import { smallExamples } from '../../harness/examples.ts'

test('O2: restore parity covers every core example', async () => {
  const examples = smallExamples().filter(({ id }) => id.startsWith('core/'))
  expect(examples.length).toBeGreaterThanOrEqual(15)
  const parity = cases[0]!
  if (parity.kind !== 'node') throw new Error('Rollback parity must run without a browser')
  await parity.run()
}, 60_000)
