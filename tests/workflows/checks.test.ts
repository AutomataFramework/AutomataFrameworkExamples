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
  // The preview link must never stall either, so preview.yml's install is held to the same limit.
  const preview = readFileSync(join(import.meta.dirname, '..', '..', '.github', 'workflows', 'preview.yml'), 'utf8')
  const installs = (text: string) => [
    ...text.matchAll(/\n( +)- (?:name: [^\n]+\n\1  )?run: pnpm install --frozen-lockfile\n((?:\1  [^\n]*\n)*)/g),
  ]

  test.each([
    ['ci.yml', ci, 4],
    ['preview.yml', preview, 1],
  ] as const)(
    'every install in %s stops after at most 3 minutes, inside its job limit, and is named for what a stall means',
    (_name, text, count) => {
      const found = installs(text)
      expect(found.length).toBe(count)
      // Every `pnpm install` of any form is one of the steps checked here, and none may carry on after failing.
      expect(text.match(/pnpm install/g)?.length).toBe(count)
      expect(text).not.toContain('continue-on-error')
      for (const match of found) {
        const [step, , rest] = match
        expect(step).toContain('name: Install packages')
        const limit = /timeout-minutes: (\d+)/.exec(rest!)
        expect(limit).not.toBeNull()
        expect(Number(limit![1])).toBeLessThanOrEqual(3)
        // The job's own limit is the last 4-space `timeout-minutes` before the step.
        const jobLimits = [...text.slice(0, match.index).matchAll(/\n {4}timeout-minutes: (\d+)\n/g)]
        expect(jobLimits.length).toBeGreaterThan(0)
        expect(Number(limit![1])).toBeLessThan(Number(jobLimits.at(-1)![1]))
      }
    },
  )
})
