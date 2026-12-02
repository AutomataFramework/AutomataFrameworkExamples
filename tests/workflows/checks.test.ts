import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'

const ci = readFileSync(join(import.meta.dirname, '..', '..', '.github', 'workflows', 'ci.yml'), 'utf8')

/** The lines of one job, from its name to the next job. */
const job = (name: string): string => {
  const start = ci.indexOf(`\n  ${name}:\n`)
  if (start === -1) throw new Error(`There is no job ${name}.`)
  const rest = ci.slice(start + 1)
  const next = rest.slice(1).search(/\n {2}[a-z-]+:\n/)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

const pinned = (text: string) =>
  [...text.matchAll(/uses:\s*(\S+)/g)].map(([, ref]) => ref!).filter((ref) => !/@[0-9a-f]{40}$/.test(ref))

describe('lint and the typecheck in CI', () => {
  test('the static job runs lint and the typecheck after a locked install, unless the run is docs only', () => {
    const run = job('static')
    expect(run).toContain("if: needs.plan.outputs.docs != 'true'")
    expect(run).toMatch(/needs: plan\n/)
    expect(pinned(run)).toEqual([])
    const install = run.indexOf('pnpm install --frozen-lockfile')
    expect(install).toBeGreaterThan(-1)
    expect(run.indexOf('pnpm lint')).toBeGreaterThan(install)
    expect(run.indexOf('pnpm typecheck')).toBeGreaterThan(install)
  })

  test('the gate needs the static job: success on a code run, skipped on a docs-only run', () => {
    const gate = job('gate')
    expect(gate).toMatch(/needs: \[[^\]]*\bstatic\b[^\]]*\]/)
    expect(gate).toContain('STATIC: ${{ needs.static.result }}')
    expect(gate).toMatch(/echo "[^"]*static: \$STATIC/)
    expect(gate).toContain(
      'if [ "$DOCS" = true ]; then [ "$STATIC" = skipped ] || exit 1; else [ "$STATIC" = success ] || exit 1; fi',
    )
  })
})

describe('package installs in CI', () => {
  // An install takes 2 to 5 seconds. On 2026-12-02 one stalled on a download for 14 minutes until the ruken job's
  // limit cancelled it (docs/superpowers/flaky/2026-12-02-ruken-install-stall.md): a stall must fail fast and say so.
  test('every install stops after at most 3 minutes and is named for what a stall means', () => {
    const installs = [...ci.matchAll(/\n( +)- (?:name: [^\n]+\n\1  )?run: pnpm install --frozen-lockfile\n((?:\1  [^\n]*\n)*)/g)]
    expect(installs.length).toBe(4)
    for (const [step, , rest] of installs) {
      expect(step).toContain('name: Install packages')
      const limit = /timeout-minutes: (\d+)/.exec(rest!)
      expect(limit).not.toBeNull()
      expect(Number(limit![1])).toBeLessThanOrEqual(3)
    }
  })
})
