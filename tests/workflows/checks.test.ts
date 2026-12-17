import { spawnSync } from 'node:child_process'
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
})

describe('the merge gate', () => {
  const { jobs } = Bun.YAML.parse(ci) as {
    jobs: { gate: { needs: string[]; steps: [{ run: string }] } }
  }
  const gate = jobs.gate
  const passes = (env: Record<string, string>) => spawnSync('bash', ['-e', '-c', gate.steps[0].run], { env }).status === 0
  const code = {
    PLAN: 'success', EVENT: 'pull_request', AUTHORS: 'success', DOCS: 'false',
    CHECKS: 'success', STATIC: 'success', HAS_GAMES: 'true', GAMES: 'success', HAS_RUKEN: 'true', RUKEN: 'success',
  }

  test('every job feeds the gate and an applicable job must succeed', () => {
    expect(gate.needs.toSorted()).toEqual(Object.keys(jobs).filter((name) => name !== 'gate').sort())
    expect(passes(code)).toBe(true)
    for (const key of ['PLAN', 'CHECKS', 'STATIC', 'GAMES', 'RUKEN', 'AUTHORS']) {
      expect(passes({ ...code, [key]: 'skipped' })).toBe(false)
    }
  })

  test('only planned skips pass', () => {
    const docs = { ...code, DOCS: 'true', CHECKS: 'skipped', STATIC: 'skipped', GAMES: 'skipped', RUKEN: 'skipped' }
    expect(passes(docs)).toBe(true)
    expect(passes({ ...docs, AUTHORS: 'failure' })).toBe(false)
    expect(passes({ ...docs, STATIC: 'success' })).toBe(false)
    expect(passes({ ...code, EVENT: 'push', AUTHORS: 'skipped' })).toBe(true)
    expect(passes({ ...code, HAS_GAMES: 'false', GAMES: 'skipped' })).toBe(true)
    expect(passes({ ...code, HAS_RUKEN: 'false', RUKEN: 'skipped' })).toBe(true)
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
