// Fails when the committed built folder of the Ruken test game is not what a fresh build makes, or holds a file the
// content-licence check would call art. Ruken copies the folder as it is and builds nothing, so a stale folder would
// ship old code with no warning.
//
// Usage: node scripts/check-ruken-built.ts (builds into a temporary folder, then compares with ruken/test-game/)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isContent } from './check-content-license.ts'

const SOURCE = 'spikes/ruken-test-game'
const COMMITTED = 'ruken/test-game'

function listFiles(root: string, prefix = ''): string[] {
  return readdirSync(join(root, prefix))
    .sort()
    .flatMap((name) => {
      const path = prefix + name
      return statSync(join(root, path)).isDirectory() ? listFiles(root, `${path}/`) : [path]
    })
}

/** How the committed folder differs from a fresh build, one line a file, in path order. */
export function folderDifferences(built: string, committed: string): string[] {
  const fresh = new Set(listFiles(built))
  const kept = new Set(listFiles(committed))
  return [...new Set([...fresh, ...kept])].sort().flatMap((path) => {
    if (!kept.has(path)) return [`${path} is in a fresh build but not committed.`]
    if (!fresh.has(path)) return [`${path} is committed but not in a fresh build.`]
    return readFileSync(join(built, path)).equals(readFileSync(join(committed, path))) ? [] : [`${path} differs from a fresh build.`]
  })
}

/**
 * The built files (relative to the built folder) the content-licence check would treat as art, sound or story, judged
 * where they are committed. The test game has none.
 */
export function contentFiles(paths: readonly string[]): string[] {
  return paths.filter((path) => isContent(`${COMMITTED}/${path}`))
}

function main(): void {
  const out = mkdtempSync(join(tmpdir(), 'ruken-build-'))
  try {
    execFileSync(join('node_modules', '.bin', 'vite'), ['build', SOURCE, '--outDir', out, '--emptyOutDir', '--logLevel', 'warn'], {
      stdio: 'inherit',
    })
    const problems = [
      ...folderDifferences(out, COMMITTED),
      ...contentFiles(listFiles(COMMITTED)).map(
        (path) => `${path} looks like art, sound or story, which the test game must not carry.`,
      ),
    ]
    if (problems.length === 0) {
      console.log(`${COMMITTED} is what a fresh build makes.`)
      return
    }
    console.error(
      [`${COMMITTED} is not current:`, ...problems.map((p) => `  - ${p}`), '', 'Run pnpm build:ruken and commit the folder.'].join('\n'),
    )
    process.exitCode = 1
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
