import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { collect, commentBody, marker, ourComment, previewLink, title } from '../../scripts/preview.ts'

const uploaded = `
Uploaded automata-examples-preview (4.20 sec)
Version Preview URL: https://0c1d2e3f-automata-examples-preview.ruken-beta.workers.dev
Version Preview Alias URL: https://pr-50-automata-examples-preview.ruken-beta.workers.dev
`

describe('previewLink', () => {
  test('takes the pull request link, which stays the same on every push', () => {
    expect(previewLink(uploaded)).toBe('https://pr-50-automata-examples-preview.ruken-beta.workers.dev')
  })

  test('gives nothing when wrangler printed no link, so the job fails instead of posting a dead one', () => {
    expect(previewLink('✘ [ERROR] Authentication error [code: 10000]')).toBeNull()
  })
})

describe('title', () => {
  test('turns a folder name into plain words', () => {
    expect(title('input-move-by-touch')).toBe('Move by touch')
    expect(title('starter')).toBe('Starter')
  })
})

describe('collect', () => {
  test('copies every built game into its own folder and lists each one as a big link on the front page', () => {
    const root = mkdtempSync(join(tmpdir(), 'preview-'))
    const game = (path: string) => {
      mkdirSync(join(root, path), { recursive: true })
      writeFileSync(join(root, path, 'index.html'), `<p>${path}</p>`)
    }
    game('examples/starter/dist')
    game('examples/input-move-by-touch/dist')
    game('spikes/splat/dist')
    const out = join(root, 'out')
    const listed = collect(root, out)
    expect(listed.map((g) => g.folder)).toEqual(['starter', 'move-by-touch', 'splat'])
    expect(readFileSync(join(out, 'move-by-touch', 'index.html'), 'utf8')).toBe(
      '<p>examples/input-move-by-touch/dist</p>',
    )
    const page = readFileSync(join(out, 'index.html'), 'utf8')
    expect(page).toContain('<a href="./move-by-touch/">Move by touch</a>')
    expect(page).toContain('<a href="./splat/">Splat</a>')
  })

  test('keeps two examples with the same short name apart, and the front page asks for an example', () => {
    const root = mkdtempSync(join(tmpdir(), 'preview-'))
    for (const path of ['examples/input-move/dist', 'examples/physics-move/dist']) {
      mkdirSync(join(root, path), { recursive: true })
      writeFileSync(join(root, path, 'index.html'), `<p>${path}</p>`)
    }
    const out = join(root, 'out')
    expect(collect(root, out).map((g) => g.folder)).toEqual(['input-move', 'physics-move'])
    expect(readFileSync(join(out, 'physics-move', 'index.html'), 'utf8')).toBe('<p>examples/physics-move/dist</p>')
    const page = readFileSync(join(out, 'index.html'), 'utf8')
    expect(page).toContain('<h1>Pick an example</h1>')
    expect(page).not.toContain('Pick a game')
  })

  test('fails when no game was built, so the job never uploads an empty page', () => {
    expect(() => collect(mkdtempSync(join(tmpdir(), 'preview-')), join(tmpdir(), 'none'))).toThrow()
  })
})

describe('the comment', () => {
  test('gives the link first, in plain words, and only the bot comment is updated', () => {
    const body = commentBody('https://pr-50-x.ruken-beta.workers.dev', '1a2b3c4d5e')
    expect(body.startsWith(marker)).toBe(true)
    expect(body).toContain('**[Play the examples for this pull request](https://pr-50-x.ruken-beta.workers.dev)**')
    expect(ourComment([{ id: 1, body, user: { login: 'mcthaydt' } }])).toBeNull()
    expect(ourComment([{ id: 2, body, user: { login: 'github-actions[bot]' } }])).toBe(2)
  })
})
