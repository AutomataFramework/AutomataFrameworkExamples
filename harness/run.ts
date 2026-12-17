// The harness. `node harness/run.ts check` checks every game, `build` builds them, and with no command it plays every
// case (or `--piece <n>`, or `--case <id>`). CI builds on a GitHub runner, then runs the cases on a GPU pod.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { type Case, loadCases } from './cases.ts'
import { smallExamples, writePage } from './examples.ts'
import { piece, pieceProblems } from './pieces.ts'
import { address, launch, openGame, renderer, serve } from './ready.ts'

const repo = join(import.meta.dirname, '..')
const bin = join(repo, 'node_modules/.bin')

/** Runs a command from the repo's own tools, saying it first, and stops the harness if it fails. */
const sh = (cwd: string, command: string, ...args: string[]): void => {
  console.log(`$ ${command} ${args.join(' ')}   (in ${cwd.slice(repo.length + 1) || '.'})`)
  execFileSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, PATH: `${bin}${delimiter}${process.env['PATH'] ?? ''}` },
  })
}

/** Runs an example's own `make-assets.ts`, when it has one: it makes the example's sounds and pictures, not kept in git. */
function makeAssets(example: { source: string }): void {
  if (existsSync(join(example.source, 'make-assets.ts'))) sh(example.source, 'node', 'make-assets.ts')
}

/** Builds each small example (`examples/<group>/<name>/`) into `examples/<group>-<name>/dist`. */
function buildSmallExamples(): void {
  for (const example of smallExamples()) {
    writePage(example)
    makeAssets(example)
    sh(example.source, 'vite', 'build', '--base', './', '--outDir', join(example.built, 'dist'), '--emptyOutDir')
  }
}

async function play(selected: Case[], swiftshader: boolean): Promise<boolean> {
  const browser = selected.some((c) => c.kind === 'page') ? await launch(process.env, swiftshader ? 'swiftshader' : 'default') : null
  let passed = 0
  try {
    for (const c of selected) {
      const started = performance.now()
      const where = c.kind === 'page' ? ` (${c.profile})` : ''
      try {
        if (c.kind === 'node') await c.run()
        else {
          const dist = join(repo, c.game, 'dist')
          if (!existsSync(dist)) throw new Error(`${c.game}/dist is not there. Run pnpm build:games first.`)
          const server = await serve(dist)
          try {
            // oxlint-disable-next-line no-await-in-loop -- one case at a time, so cases never starve each other
            const page = await openGame(browser!, `${address(server)}/`, c.profile)
            console.log(`  drawn by: ${await renderer(page)}`)
            await c.run(page)
            await page.context().close()
          } finally {
            server.close()
          }
        }
        passed++
        console.log(`✓ ${c.id}${where} in ${((performance.now() - started) / 1000).toFixed(1)} s: ${c.check}`)
      } catch (error) {
        console.log(`✗ ${c.id}${where}: ${c.check}\n  ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  } finally {
    await browser?.close()
  }
  console.log(`${passed} of ${selected.length} cases passed.`)
  return passed === selected.length
}

async function main(args: string[]): Promise<number> {
  const [command] = args
  if (command === 'check') {
    for (const example of smallExamples()) {
      makeAssets(example)
      sh(example.source, 'automata', 'check')
    }
    return 0
  }
  if (command === 'build') {
    buildSmallExamples()
    return 0
  }
  const all = await loadCases()
  const problems = pieceProblems(all.map((c) => c.id))
  if (problems.length > 0) {
    console.log(problems.join('\n'))
    return 1
  }
  const flag = (name: string): string | undefined => {
    const i = args.indexOf(name)
    return i === -1 ? undefined : args[i + 1]
  }
  const pieceNumber = flag('--piece')
  const caseId = flag('--case')
  const wanted = caseId ? [caseId] : pieceNumber ? piece(Number(pieceNumber)) : all.map((c) => c.id)
  // An example name (e.g. --case little-helpers) runs its device cases together. A full slice/case id still selects exactly one case.
  const selected = all.filter((c) => wanted.includes(c.id) ||
    (caseId && !caseId.includes('/') && c.kind === 'page' && c.game === `examples/${c.slice}-${caseId}`))
  // An empty run proves nothing, so it fails.
  if (selected.length === 0) {
    console.log(`No case matches ${caseId ?? `piece ${pieceNumber}`}.`)
    return 1
  }
  return (await play(selected, args.includes('--swiftshader'))) ? 0 : 1
}

process.exitCode = await main(process.argv.slice(2))
