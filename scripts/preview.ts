// The playable preview for every pull request (`.github/workflows/preview.yml`). After `pnpm build:games` and
// `pnpm build:splat`, the workflow gathers every built game into one folder with a front page of big links, uploads it
// to the `automata-examples-preview` Worker (`preview/wrangler.jsonc`) under the alias `pr-<number>`, and keeps one
// comment on the pull request with the link. A merge to `main` deploys the Worker, so its own link plays `main`.
//
//   node scripts/preview.ts collect <folder>   gathers the built games into <folder>
//   node scripts/preview.ts link <log>         prints the link from wrangler's upload output, or fails
//   node scripts/preview.ts comment            writes or updates the comment (GH_TOKEN, GITHUB_REPOSITORY, PR, SHA, LINK)
//   node scripts/preview.ts body               puts the link atop the pull request's text (GH_TOKEN, GITHUB_REPOSITORY, PR, LINK)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** The first line of the comment this job keeps, so the next push finds it. */
export const marker = '<!-- automata-preview -->'

const bot = 'github-actions[bot]'

/** The link from `wrangler versions upload` output: the pull request's alias link, else the one-version link. */
export function previewLink(log: string): string | null {
  const find = (label: string) => new RegExp(`^${label}:\\s*(https://\\S+)\\s*$`, 'm').exec(log)?.[1] ?? null
  return find('Version Preview Alias URL') ?? find('Version Preview URL')
}

/** A folder name in plain words: `input-move-by-touch` is "Move by touch" (the group goes). */
export function title(folder: string): string {
  const words = folder.includes('-') ? folder.slice(folder.indexOf('-') + 1) : folder
  const plain = words.replaceAll('-', ' ')
  return plain.charAt(0).toUpperCase() + plain.slice(1)
}

const page = (games: { folder: string; name: string }[]) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Pick an example</title>
    <style>
      body { margin: 0; padding: 24px 16px; background: #101820; color: #fff; font-family: system-ui, sans-serif; }
      h1 { font-size: 32px; text-align: center; }
      a { display: block; max-width: 480px; margin: 16px auto; padding: 20px; border-radius: 14px; background: #ffd23f;
        color: #101820; font-size: 24px; font-weight: 700; text-align: center; text-decoration: none; }
    </style>
  </head>
  <body>
    <h1>Pick an example</h1>
${games.map((g) => `    <a href="./${g.folder}/">${g.name}</a>`).join('\n')}
  </body>
</html>
`

/** Copies each built game (`examples/<name>/dist`, `spikes/<name>/dist`) into `<to>/<folder>/` and writes the front page. */
export function collect(repo: string, to: string): { folder: string; name: string }[] {
  const found: { from: string; folder: string; name: string; entry: string }[] = []
  for (const parent of ['examples', 'spikes']) {
    const dir = join(repo, parent)
    if (!existsSync(dir)) continue
    for (const entry of readdirSync(dir).sort((a, b) =>
      a === 'starter' ? -1 : b === 'starter' ? 1 : a.localeCompare(b),
    )) {
      const from = join(dir, entry, 'dist')
      if (!existsSync(join(from, 'index.html'))) continue
      const name = parent === 'examples' ? title(entry) : title(`x-${entry}`)
      found.push({
        from,
        folder: name.toLowerCase().replaceAll(' ', '-'),
        name,
        entry,
      })
    }
  }
  // Two examples with the same short name (`input-move`, `physics-move`) keep their group, so neither overwrites the other.
  const clashes = new Set(found.filter((g, i) => found.findIndex((o) => o.folder === g.folder) !== i).map((g) => g.folder))
  for (const g of found) {
    if (clashes.has(g.folder)) {
      g.folder = g.entry
      g.name = title(`x-${g.entry}`)
    }
  }
  if (found.length === 0) throw new Error('No built game found. Run pnpm build:games and pnpm build:splat first.')
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to, { recursive: true })
  for (const g of found) cpSync(g.from, join(to, g.folder), { recursive: true })
  const games = found.map(({ folder, name }) => ({ folder, name }))
  writeFileSync(join(to, 'index.html'), page(games))
  return games
}

/** The big link, the same words in the comment and at the top of the pull request. */
export function headline(link: string): string {
  return `**[Play the examples for this pull request](${link})**`
}

/** Ends the line this job keeps at the top of the pull request's text. At the end, so the link still shows. */
export const bodyMarker = '<!-- automata-preview-link -->'

/**
 * The pull request's text with the link on its first line, below the two attribution lines a session puts first.
 * Gives null when nothing needs to change: the line is already there, or a person already put the link in the text.
 */
export function bodyWithLink(body: string | null | undefined, link: string): string | null {
  const text = body ?? ''
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text === '' ? [] : text.split(/\r?\n/)
  const ours = `${headline(link)} ${bodyMarker}`
  // Only a line that ends with the marker is ours: text that only mentions the marker is a person's.
  const at = lines.findIndex((line) => line.trimEnd().endsWith(bodyMarker))
  if (at >= 0) {
    if (lines[at] === ours) return null
    lines[at] = ours
    return lines.join(eol)
  }
  if (text.includes(link)) return null
  let top = 0
  if (lines[0]?.startsWith('<!-- claude-projects-attribution')) top = lines[1]?.startsWith('_Requested by') ? 2 : 1
  const head = lines.slice(0, top)
  const rest = lines.slice(top)
  while (rest[0]?.trim() === '') rest.shift()
  return [...head, ...(head.length ? [''] : []), ours, ...(rest.length ? ['', ...rest] : [])].join(eol)
}

export function commentBody(link: string, sha: string): string {
  return [
    marker,
    headline(link),
    '',
    `Built from \`${sha.slice(0, 7)}\`. The link stays the same and plays the newest push.`,
  ].join('\n')
}

interface Comment {
  id: number
  body?: string | null
  user?: { login: string } | null
}

/** The comment this job wrote before, if any: only the bot's, so a person quoting the marker is left alone. */
export function ourComment(comments: Comment[]): number | null {
  return comments.find((c) => c.user?.login === bot && c.body?.startsWith(marker))?.id ?? null
}

async function github(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`https://api.github.com/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${process.env.GH_TOKEN}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
  })
  if (!response.ok) throw new Error(`GitHub ${init.method ?? 'GET'} ${path}: ${response.status}`)
  return response.json()
}

async function comment(): Promise<void> {
  const { GITHUB_REPOSITORY: repo, PR: pr, SHA: sha, LINK: link } = process.env
  if (!repo || !pr || !sha || !link) throw new Error('comment needs GITHUB_REPOSITORY, PR, SHA and LINK')
  const body = JSON.stringify({ body: commentBody(link, sha) })
  const comments: Comment[] = []
  for (let page = 1; ; page += 1) {
    // oxlint-disable-next-line no-await-in-loop -- pages come one after another
    const batch = (await github(`repos/${repo}/issues/${pr}/comments?per_page=100&page=${page}`)) as Comment[]
    comments.push(...batch)
    if (batch.length < 100) break
  }
  const id = ourComment(comments)
  if (id === null)
    await github(`repos/${repo}/issues/${pr}/comments`, {
      method: 'POST',
      body,
    })
  else
    await github(`repos/${repo}/issues/comments/${id}`, {
      method: 'PATCH',
      body,
    })
  console.log(`${id === null ? 'Added' : 'Updated'} the preview comment: ${link}`)
}

async function putLinkInBody(): Promise<void> {
  const { GITHUB_REPOSITORY: repo, PR: pr, LINK: link } = process.env
  if (!repo || !pr || !link) throw new Error('body needs GITHUB_REPOSITORY, PR and LINK')
  const pull = (await github(`repos/${repo}/pulls/${pr}`)) as { body?: string | null }
  const next = bodyWithLink(pull.body, link)
  if (next === null) {
    console.log(`The pull request's text already has the link: ${link}`)
    return
  }
  await github(`repos/${repo}/pulls/${pr}`, { method: 'PATCH', body: JSON.stringify({ body: next }) })
  console.log(`Put the link at the top of the pull request: ${link}`)
}

if (import.meta.main) {
  const [command, arg] = process.argv.slice(2)
  if (command === 'collect' && arg) {
    for (const g of collect(process.cwd(), arg)) console.log(`${g.name}: ${arg}/${g.folder}/`)
  } else if (command === 'link' && arg) {
    const link = previewLink(readFileSync(arg, 'utf8'))
    if (!link) throw new Error('wrangler printed no preview link')
    console.log(link)
  } else if (command === 'comment') await comment()
  else if (command === 'body') await putLinkInBody()
  else throw new Error('use: collect <folder> | link <log> | comment | body')
}
