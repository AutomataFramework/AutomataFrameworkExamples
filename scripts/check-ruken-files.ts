// Fails when a built game folder breaks a rule Ruken holds a game's files to, so a push never reaches Ruken only to
// be turned away there. The rules come from Ruken's own copy step (RukenApp, read 2026-12-01): an index.html at the
// top, real files only (no links, nothing left in Git LFS), at most 1,500 files, 50 MB a file and 400 MB in all,
// names its gate can serve, and every address relative, since a game lives under `/<pass>/` and not at the top.
//
// Usage: node scripts/check-ruken-files.ts <folder>
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizePath } from '../harness/ruken/stand-in.ts'

export type GameFile = { path: string; size: number; kind: 'file' | 'link' | 'lfs' }

const MOST_FILES = 1_500
const MOST_FILE_BYTES = 50_000_000
const MOST_BYTES = 400_000_000
const LFS_POINTER = 'version https://git-lfs.github.com/spec/v1'
const TEXT_ENDINGS = /\.(html|css|js|mjs)$/

/** A quoted or `url(...)` address that starts at the top of the site and names a file (it has an ending). */
const FROM_THE_TOP = /["'`(]\s*\/(?!\/)([\w\-./]+\.[A-Za-z0-9]+)(?=[\s"'`)?#])/g

/** In HTML, a src, href, action or poster that starts at the top of the site, quoted or not, with or without an ending. */
const HTML_FROM_THE_TOP = /\b(?:src|href|action|poster)\s*=\s*["']?\/(?!\/)([^"'\s>]*)/gi

const count = (n: number) => n.toLocaleString('en-US')

/** Everything wrong with one folder, from its file list and the text of its HTML, CSS and JS. Pure. */
export function rukenFileProblems(files: readonly GameFile[], texts: Readonly<Record<string, string>>): string[] {
  const problems: string[] = []
  if (!files.some((f) => f.path === 'index.html' && f.kind === 'file')) {
    problems.push('There is no index.html at the top of the folder.')
  }
  for (const f of files) {
    if (f.kind === 'link') problems.push(`${f.path} is a link to another file. Ruken copies real files only.`)
    if (f.kind === 'lfs') problems.push(`${f.path} is stored with Git LFS, which Ruken cannot copy.`)
    if (normalizePath(f.path) === null) problems.push(`${f.path} has a name Ruken can't serve.`)
    if (f.size > MOST_FILE_BYTES) {
      problems.push(`${f.path} is ${count(f.size)} bytes. The biggest single file Ruken takes is ${count(MOST_FILE_BYTES)}.`)
    }
  }
  if (files.length > MOST_FILES) {
    problems.push(`The folder has ${count(files.length)} files. The most Ruken takes is ${count(MOST_FILES)}.`)
  }
  const total = files.reduce((sum, f) => sum + f.size, 0)
  if (total > MOST_BYTES) {
    problems.push(`The files add up to ${count(total)} bytes. The most Ruken takes is ${count(MOST_BYTES)}.`)
  }
  for (const [path, text] of Object.entries(texts)) {
    const seen = new Set<string>()
    const found = [...text.matchAll(FROM_THE_TOP), ...(path.endsWith('.html') ? text.matchAll(HTML_FROM_THE_TOP) : [])]
    for (const [, address] of found) {
      if (address === undefined || seen.has(address)) continue
      seen.add(address)
      problems.push(`${path} asks for /${address} from the top of the site. Ruken needs ./${address}.`)
    }
  }
  return problems
}

/** Reads a folder as Ruken's copy step sees it: links are not followed, and an LFS pointer is caught by its first line. */
export function readGameFolder(root: string): { files: GameFile[]; texts: Record<string, string> } {
  const files: GameFile[] = []
  const texts: Record<string, string> = {}
  const walk = (folder: string, prefix: string) => {
    for (const name of readdirSync(folder).sort()) {
      const full = join(folder, name)
      const path = prefix + name
      const stat = lstatSync(full)
      if (stat.isSymbolicLink()) files.push({ path, size: 0, kind: 'link' })
      else if (stat.isDirectory()) walk(full, `${path}/`)
      else {
        const head = readFileSync(full).subarray(0, LFS_POINTER.length).toString('utf8')
        files.push({ path, size: stat.size, kind: head === LFS_POINTER ? 'lfs' : 'file' })
        if (TEXT_ENDINGS.test(name)) texts[path] = readFileSync(full, 'utf8')
      }
    }
  }
  walk(root, '')
  return { files, texts }
}

function main(): void {
  const root = process.argv[2]
  if (root === undefined) throw new Error('Name the built folder, for example: node scripts/check-ruken-files.ts ruken/test-game')
  const { files, texts } = readGameFolder(root)
  const problems = rukenFileProblems(files, texts)
  if (problems.length === 0) {
    console.log(`${root} keeps Ruken's file rules: ${count(files.length)} files.`)
    return
  }
  console.error([`${root} breaks Ruken's file rules:`, ...problems.map((p) => `  - ${p}`)].join('\n'))
  process.exitCode = 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
