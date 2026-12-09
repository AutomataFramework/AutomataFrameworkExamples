// Every example is built from the same framework: the root's `@automataframework/*` packages, all at one version, which
// the lockfile resolves. Step 6 left an example on an older preview; this fails if any package or the lockfile names a
// second version. The Ruken spike is apart on purpose: it keeps preview 16 so its committed built game stays the same
// byte for byte (`pnpm check:ruken`), and step 14 rebuilds it.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'bun:test'

const root = join(import.meta.dirname, '..', '..')
type Manifest = { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
const framework = (manifest: Manifest): string[] =>
  Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })
    .filter(([name]) => name.startsWith('@automataframework/'))
    .map(([, version]) => version)

test('the root names one framework version for every package', () => {
  const versions = framework(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Manifest)
  expect(versions.length).toBeGreaterThanOrEqual(4)
  expect(new Set(versions).size).toBe(1)
})

test('outside the Ruken spike, the lockfile resolves no other framework version', () => {
  const [version] = framework(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Manifest)
  const lock = readFileSync(join(root, 'pnpm-lock.yaml'), 'utf8')
  const spike = '0.0.1-preview.16.'
  const others = [...lock.matchAll(/@automataframework\/[\w-]+@(0\.0\.1-preview\.[\w.-]+)/g)]
    .map((match) => match[1] ?? '')
    .filter((found) => found !== version && !found.startsWith(spike))
  expect([...new Set(others)]).toEqual([])
})
