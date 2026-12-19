import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'bun:test'
import { keeperStart } from '../../examples/core/find-the-way/game.ts'
import { layout } from '../../examples/core/find-the-way/layout.ts'

test('the five game pieces run, replay and load under Node', () => {
  execFileSync('node', ['--test', join(import.meta.dirname, 'game-pieces.node.ts')], { stdio: 'inherit' })
}, 60_000)

test('the maze and graph labels clear touch controls without moving the gate', () => {
  const screens = [
    [360, 492], [810, 964], [1080, 694], [640, 212], [667, 227],
    [1080, 810, 20], [1080, 810, 34], [1080, 810, 20, 20],
  ] as const
  for (const [width, height, safeBottom = 0, otherSides = 0] of screens) {
    const pixels = Math.min((width - 2 * otherSides) / 640, (height - otherSides - safeBottom) / 360)
    const left = 320 - width / pixels / 2
    const bottom = 180 + (height + safeBottom - otherSides) / pixels / 2
    const view = { left, right: 640 - left, bottom }
    const grid = layout('grid', view, width, true, safeBottom)
    const graph = layout('graph', view, width, true, safeBottom)
    assert.equal(grid.across(285), 305)
    assert.equal(grid.down(105), 195)
    assert.equal(graph.across(145), 165)
    assert.equal(graph.down(62), 152)
    // A radius-16 Home marker and the 28-unit keeper must fit side by side.
    assert(keeperStart.graph - graph.across(75) >= 16 + 28 * 0.3)
    if (height < 260) {
      assert((grid.down(0) + bottom - 360) * pixels >= 49 + 8)
      assert((grid.across(600) - left) * pixels <= width - 223)
    } else {
      assert((bottom - grid.down(240)) * pixels >= safeBottom + 128 + 8)
      assert((bottom - graph.down(202) - 46) * pixels >= safeBottom + 128 + 8)
    }
  }
})
