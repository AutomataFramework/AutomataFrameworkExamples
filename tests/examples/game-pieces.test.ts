import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'bun:test'
import { layout } from '../../examples/core/find-the-way/layout.ts'

test('the five game pieces run, replay and load under Node', () => {
  execFileSync('node', ['--test', join(import.meta.dirname, 'game-pieces.node.ts')], { stdio: 'inherit' })
}, 60_000)

test('the maze and graph labels clear touch controls without moving the gate', () => {
  for (const [width, height] of [[360, 492], [810, 964], [1080, 694], [640, 212], [667, 227]] as const) {
    const pixels = Math.min(width / 640, height / 360)
    const left = 320 - width / pixels / 2
    const bottom = 180 + height / pixels / 2
    const view = { left, right: 640 - left, bottom }
    const grid = layout('grid', view, width, true)
    const graph = layout('graph', view, width, true)
    assert.equal(grid.across(285), 305)
    assert.equal(grid.down(105), 195)
    assert.equal(graph.across(145), 165)
    assert.equal(graph.down(62), 152)
    if (height < 260) {
      assert((grid.across(600) - left) * pixels <= width - 223)
    } else {
      assert((bottom - grid.down(240)) * pixels >= 128 + 8)
      assert((bottom - graph.down(202) - 46) * pixels >= 128 + 8)
    }
  }
})
