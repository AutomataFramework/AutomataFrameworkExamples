import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'

const workflow = (name: string) => readFileSync(join(import.meta.dirname, '..', '..', '.github', 'workflows', name), 'utf8')
const ci = workflow('ci.yml')
const deploy = workflow('deploy.yml')

/** The lines of one job, from its name to the next job. */
const job = (text: string, name: string): string => {
  const start = text.indexOf(`\n  ${name}:\n`)
  if (start === -1) throw new Error(`There is no job ${name}.`)
  const rest = text.slice(start + 1)
  const next = rest.slice(1).search(/\n {2}[a-z-]+:\n/)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

const pinned = (text: string) =>
  [...text.matchAll(/uses:\s*(\S+)/g)].map(([, ref]) => ref!).filter((ref) => !/@[0-9a-f]{40}$/.test(ref))

describe('the Ruken workflows', () => {
  test("gate needs the ruken job, which runs the Ruken checks in a pinned image", () => {
    expect(job(ci, 'gate')).toMatch(/needs: \[[^\]]*\bruken\b[^\]]*\]/)
    const ruken = job(ci, 'ruken')
    expect(ruken).toMatch(/image: mcr\.microsoft\.com\/playwright:v[\d.]+-noble@sha256:[0-9a-f]{64}/)
    expect(pinned(ruken)).toEqual([])
    expect(ruken).toContain('pnpm check:ruken')
    expect(ruken).toContain('pnpm test:ruken')
  })

  test('the deploy runs only by hand, from main, with read-only rights, one machine, and no token printed', () => {
    const on = deploy.slice(deploy.indexOf('\non:'), deploy.indexOf('\npermissions:'))
    expect(on).toContain('workflow_dispatch')
    expect(on).not.toMatch(/\b(push|pull_request|schedule|workflow_run|repository_dispatch):/)
    expect(deploy.match(/^\s*permissions:/gm)).toHaveLength(1)
    expect(deploy).toMatch(/permissions:\n\s+contents: read\n/)
    expect(deploy).toContain('refs/heads/main')
    expect(deploy).toContain('--ha=false')
    expect(pinned(deploy)).toEqual([])
    expect(deploy).not.toMatch(/(echo|printf)[^\n]*FLY_API_TOKEN/)
  })
})
