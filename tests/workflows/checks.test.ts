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

type Step = { run?: string; if?: string; env?: Record<string, string> }
type Job = { if: string; steps: Step[]; 'timeout-minutes': number }
const { on, jobs } = Bun.YAML.parse(ci) as {
  on: Record<string, unknown>
  jobs: { checks: Job; games: Job; 'commit-authors': Job; gate: Job & { needs: string[] } }
}
const commands = (job: Job) => job.steps.filter((step) => step.run).map((step) => {
  expect(step.if).toBeUndefined()
  return step.run
})

test('every PR head and text edit runs the same fast checks with trusted metadata checks', () => {
  expect(on).toEqual({
    pull_request: { types: ['opened', 'synchronize', 'reopened', 'edited'] },
    push: { branches: ['main'] },
  })
  expect(ci).not.toMatch(/gh api|matrix:|pull_request_target|secrets\./)
  expect(pinned(ci)).toEqual([])
  expect(jobs.checks.if).toBe("github.event_name == 'pull_request'")
  expect(jobs['commit-authors'].if).toBe(jobs.checks.if)
  expect(job('commit-authors')).toContain('ref: ${{ github.event.pull_request.base.sha }}')
  expect(job('commit-authors')).toContain('sparse-checkout: scripts')
  expect(commands(jobs['commit-authors'])).toEqual(['node scripts/check-commit-authors.ts'])
  expect(commands(jobs.checks)).toEqual([
    'pnpm install --frozen-lockfile', 'pnpm lint', 'pnpm typecheck', 'pnpm test',
    'node scripts/check-content-license.ts', 'pnpm build:games', 'pnpm build:splat', 'pnpm check:ruken',
  ])
})

test('each push to main checks and builds all games before one unfiltered serial run', () => {
  expect(jobs.games.if).toBe("github.event_name == 'push'")
  expect(jobs.games['timeout-minutes']).toBeGreaterThanOrEqual(90)
  expect(commands(jobs.games)).toEqual([
    'pnpm install --frozen-lockfile', 'node scripts/check-content-license.ts', 'pnpm check:games',
    'pnpm build:games', 'pnpm build:splat', 'pnpm check:ruken', 'pnpm harness',
  ])
})

describe('the merge gate', () => {
  const gate = jobs.gate
  const step = gate.steps[0]!
  const passes = (env: Record<string, string>) => spawnSync('bash', ['-e', '-c', step.run!], { env }).status === 0

  test('every job feeds its result to the gate even after a failure', () => {
    expect(gate.if).toBe('always()')
    expect(gate.needs.toSorted()).toEqual(Object.keys(jobs).filter((name) => name !== 'gate').sort())
    expect(step.if).toBeUndefined()
    expect(step.env).toEqual({
      EVENT: '${{ github.event_name }}', CHECKS: '${{ needs.checks.result }}',
      GAMES: '${{ needs.games.result }}', AUTHORS: '${{ needs.commit-authors.result }}',
    })
  })

  for (const expected of [
    { EVENT: 'pull_request', CHECKS: 'success', GAMES: 'skipped', AUTHORS: 'success' },
    { EVENT: 'push', CHECKS: 'skipped', GAMES: 'success', AUTHORS: 'skipped' },
  ]) {
    test(`only the intended jobs may skip on ${expected.EVENT}`, () => {
      expect(passes(expected)).toBe(true)
      expect(passes({ ...expected, EVENT: 'unknown' })).toBe(false)
      for (const key of ['CHECKS', 'GAMES', 'AUTHORS'] as const) {
        for (const result of ['failure', 'cancelled', 'skipped', 'success', '']) {
          if (result !== expected[key]) expect(passes({ ...expected, [key]: result })).toBe(false)
        }
      }
    })
  }
})

describe('package installs in CI', () => {
  // An install takes 2 to 5 seconds. On 2026-12-02 one stalled on a download for 14 minutes until the former Ruken job's
  // limit cancelled it (docs/superpowers/flaky/2026-12-02-ruken-install-stall.md): a stall must fail fast and say so.
  // The preview link must never stall either, so preview.yml's install is held to the same limit.
  const preview = readFileSync(join(import.meta.dirname, '..', '..', '.github', 'workflows', 'preview.yml'), 'utf8')
  const installs = (text: string) => [
    ...text.matchAll(/\n( +)- (?:name: [^\n]+\n\1  )?run: pnpm install --frozen-lockfile\n((?:\1  [^\n]*\n)*)/g),
  ]

  test.each([
    ['ci.yml', ci, 2],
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

test('fork pull requests return to draft when marked ready and fail without checking out code', () => {
  const guard = readFileSync(new URL('../../.github/workflows/fork-guard.yml', import.meta.url), 'utf8')
  expect((Bun.YAML.parse(guard) as { on: unknown }).on).toEqual({
    pull_request_target: { types: ['opened', 'reopened', 'synchronize', 'ready_for_review'] },
  })
  expect(guard).not.toMatch(/uses:|secrets\./)
  expect(guard).toContain('FORK: ${{ github.event.pull_request.head.repo.full_name != github.repository }}')
  expect(guard).toContain('gh pr ready --undo')
  expect(guard.trimEnd()).toEndWith('exit 1')
})

test('private names scan the head as data with the base scanner and skip forks', () => {
  const scanner = readFileSync(new URL('../../.github/workflows/private-names.yml', import.meta.url), 'utf8')
  type ScannerStep = Step & { with?: { ref: string; path: string } }
  const workflow = Bun.YAML.parse(scanner) as {
    on: unknown
    jobs: { 'private-names': { env: { FORK: string }; steps: ScannerStep[] } }
  }
  expect(workflow.on).toEqual({
    pull_request_target: { types: ['opened', 'synchronize', 'reopened', 'ready_for_review', 'edited'] },
    push: { branches: ['main'] },
  })
  const { env, steps } = workflow.jobs['private-names']
  expect(env.FORK).toBe(
    "${{ github.event_name == 'pull_request_target' && github.event.pull_request.head.repo.full_name != github.repository }}",
  )
  expect(steps[0]?.if).toBe("env.FORK == 'true'")
  expect(steps[0]?.env).toBeUndefined()
  for (const step of steps.slice(1)) expect(step.if).toBe("env.FORK != 'true'")
  expect(steps[1]?.with).toMatchObject({ path: 'trusted', ref: '${{ github.event.pull_request.base.sha || github.sha }}' })
  expect(steps[2]?.with).toMatchObject({ path: 'pr', ref: '${{ github.event.pull_request.head.sha || github.sha }}' })
  expect(steps.slice(1).flatMap((step) => step.run ?? [])).toEqual([
    'node trusted/scripts/check-private-names.ts --self-test',
    'node trusted/scripts/check-private-names.ts pr "$RANGE"',
  ])
  expect(scanner).not.toContain('merge_group')
})
