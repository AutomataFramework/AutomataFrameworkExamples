import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { contentFiles, folderDifferences } from '../../scripts/check-ruken-built.ts'

const folder = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'built-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

describe('the built folder is current', () => {
  test('equal folders have no differences', () => {
    expect(folderDifferences(folder({ 'a.js': '1', 'b/c.js': '2' }), folder({ 'a.js': '1', 'b/c.js': '2' }))).toEqual([])
  })

  test('a changed, a missing and an extra file are each named', () => {
    const built = folder({ 'a.js': '1', 'b.js': '2', 'c.js': '3' })
    const committed = folder({ 'a.js': 'changed', 'b.js': '2', 'd.js': '4' })
    expect(folderDifferences(built, committed)).toEqual([
      'a.js differs from a fresh build.',
      'c.js is in a fresh build but not committed.',
      'd.js is committed but not in a fresh build.',
    ])
  })

  test("built files the content-licence check would call art are named", () => {
    // Vite's own `assets/` folder holds the built code: outside games/ a folder's name no longer makes a file art.
    expect(contentFiles(['assets/a.js', 'files/a.png', 'files/a.js', 'index.html'])).toEqual(['files/a.png'])
  })
})
