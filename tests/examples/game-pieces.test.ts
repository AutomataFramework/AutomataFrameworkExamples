import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'bun:test'

test('the five game pieces run, replay and load under Node', () => {
  execFileSync('node', ['--test', join(import.meta.dirname, 'game-pieces.node.ts')], { stdio: 'inherit' })
}, 60_000)
