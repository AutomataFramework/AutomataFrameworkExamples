import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bodyMarker, bodyWithLink, collect, commentBody, marker, ourComment, previewLink, title } from '../../scripts/preview.ts'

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

describe('bodyWithLink', () => {
  const link = 'https://pr-67-automata-examples-preview.ruken-beta.workers.dev'
  const line = `**[Play the examples for this pull request](${link})** ${bodyMarker}`
  const attribution = '<!-- claude-projects-attribution: {} -->\n_Requested by **Someone** · [thread](https://x)_'

  test('puts the link on the first line, so it is the first thing anyone sees', () => {
    expect(bodyWithLink('## Lane\n\n2\n\nRequested by **McThayDT**', link)).toBe(
      `${line}\n\n## Lane\n\n2\n\nRequested by **McThayDT**`,
    )
  })

  test('keeps the two attribution lines first and the last line last', () => {
    const next = bodyWithLink(`${attribution}\n\n## Lane\n\nRequested by **McThayDT**`, link)
    expect(next).toBe(`${attribution}\n\n${line}\n\n## Lane\n\nRequested by **McThayDT**`)
    expect(next?.split('\n').at(-1)).toBe('Requested by **McThayDT**')
  })

  test('replaces its own line on a later push instead of adding another', () => {
    const old = `**[Play](https://old.example)** ${bodyMarker}\n\ntext`
    expect(bodyWithLink(old, link)).toBe(`${line}\n\ntext`)
    expect(bodyWithLink(`${line}\n\ntext`, link)).toBeNull()
  })

  test('leaves alone a line that only mentions the marker', () => {
    const mention = `- the line ends with \`${bodyMarker}\` and the next push replaces it`
    expect(bodyWithLink(`${mention}\n\ntext`, link)).toBe(`${line}\n\n${mention}\n\ntext`)
  })

  test('leaves alone a body where a person already put the link', () => {
    expect(bodyWithLink(`Play it: ${link}\n\ntext`, link)).toBeNull()
  })

  test('works on an empty body and keeps Windows line endings', () => {
    expect(bodyWithLink(null, link)).toBe(line)
    expect(bodyWithLink('a\r\nb', link)).toBe(`${line}\r\n\r\na\r\nb`)
  })
})

describe('the preview workflow', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/preview.yml', import.meta.url), 'utf8')

  test('builds same-repository pull request heads and main without rebuilding on review changes', () => {
    const { on } = Bun.YAML.parse(workflow) as { on: unknown }
    expect(on).toEqual({
      pull_request: { types: ['opened', 'synchronize', 'reopened'] },
      push: { branches: ['main'] },
    })
    expect(workflow).toContain(
      "if: github.event_name == 'push' || github.event.pull_request.head.repo.full_name == github.repository",
    )
    expect(workflow).toContain('ref: ${{ github.event.pull_request.head.sha || github.sha }}')
  })

  test('shows the link on the check and the pull request as a deployment', () => {
    expect(workflow).toMatch(/environment:\n\s+name: .*\n\s+url: \$\{\{ steps\.upload\.outputs\.link/)
    expect(workflow).toMatch(/- name: Upload this pull request's \w+\n\s+id: upload/)
    expect(workflow).toContain('echo "link=$link" >> "$GITHUB_OUTPUT"')
  })

  test('gives each pull request its own environment, so one push never hides the button on another one', () => {
    expect(workflow).toContain(
      "name: ${{ github.event_name == 'pull_request' && format('preview-pr-{0}', github.event.pull_request.number) || 'preview' }}",
    )
  })

  test('writes the link in the run summary and at the top of the pull request', () => {
    expect(workflow).toContain('>> "$GITHUB_STEP_SUMMARY"')
    expect(workflow).toContain('run: node scripts/preview.ts body')
  })
})
