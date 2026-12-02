// The example rules hook (`.claude/hooks/example-rules.mjs`), run as Claude Code runs it, on a throwaway repo that
// borrows this repo's rules and installed framework. It lives here, not in `.claude/hooks/`, because it needs the
// installed framework and Vite's parser, and CI's `rules` job runs `.claude/hooks/` tests without an install.
import { afterAll, describe, expect, test } from 'bun:test'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const here = join(import.meta.dirname, '..', '..')
const hook = join(here, '.claude', 'hooks', 'example-rules.mjs')
const made: string[] = []

/** A throwaway git repo with the rules, the installed framework and one good example, the hook in `mode`. */
function repo(mode: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'example-rules-'))
  made.push(dir)
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir })
  mkdirSync(join(dir, 'scripts'))
  mkdirSync(join(dir, '.claude', 'hooks'), { recursive: true })
  for (const file of ['example-rules.ts', 'check-private-names.ts']) copyFileSync(join(here, 'scripts', file), join(dir, 'scripts', file))
  symlinkSync(join(here, 'node_modules'), join(dir, 'node_modules'))
  writeFileSync(join(dir, '.claude', 'hooks', 'rules.json'), JSON.stringify({ exampleRules: { mode } }))
  mkdirSync(join(dir, 'examples', 'core', 'sample', 'public', 'config'), { recursive: true })
  writeFileSync(join(dir, 'examples', 'core', 'sample', 'main.ts'), good)
  return dir
}

const good = `import { type Game, type State, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

const mover = trait('mover', { speed: 4 })
type Painted = { changes: number }

function spawn(state: State<Painted>): void {
  state.world.spawn(mover)
}

const game: Game<Painted> = { init: () => ({ changes: 0 }), update: (state) => state, draw: () => {}, systems: { start: [set('spawn', [spawn])] } }

startGame(game)
`

type Run = { status: number | null; stdout: string; stderr: string }
function run(dir: string, input: object, env: Record<string, string> = {}): Run {
  const result = spawnSync('node', [hook], {
    input: JSON.stringify({ cwd: dir, ...input }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PRIVATE_NAMES: '', ...env },
  })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr }
}
const write = (dir: string, path: string, content: string): object => ({
  hook_event_name: 'PreToolUse',
  tool_name: 'Write',
  tool_input: { file_path: join(dir, path), content },
})

afterAll(() => {
  for (const dir of made) rmSync(dir, { recursive: true, force: true })
})

describe('the example rules hook', () => {
  const dir = repo('enforce')

  test('a good write goes through', () => {
    expect(run(dir, write(dir, 'examples/core/sample/main.ts', good)).status).toBe(0)
  })

  test('a write that breaks a rule is refused before it lands, naming the rule and the fix', () => {
    const result = run(dir, write(dir, 'examples/core/sample/main.ts', good.replace('const mover', 'let i = 0\nconst mover')))
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('Full words in names (owner rule): examples/core/sample/main.ts:4: "i" is a single letter. Fix:')
    expect(result.stderr).toContain('Built on our stack (owner rule): examples/core/sample/main.ts:4: "i" is state outside the game. Fix:')
  })

  test('an edit is judged on the file it leaves', () => {
    const edit = { hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: join(dir, 'examples/core/sample/main.ts'), old_string: 'startGame(game)\n', new_string: '' } }
    const result = run(dir, edit)
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('it never calls startGame')
    const many = { hook_event_name: 'PreToolUse', tool_name: 'MultiEdit', tool_input: { file_path: join(dir, 'examples/core/sample/main.ts'), edits: [{ old_string: 'mover', new_string: 'sprite', replace_all: true }] } }
    expect(run(dir, many).stderr).toContain('"sprite": a sprite can be 2D or 3D')
  })

  test('a content file in the wrong folder is refused', () => {
    const result = run(dir, write(dir, 'examples/core/sample/public/screens/controls.json', '{"kind":"controls"}'))
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('Folder layout (owner rule): examples/core/sample/public/screens/controls.json: a controls file goes in public/config/.')
  })

  test('a private name is refused in any file, by its number only', () => {
    const result = run(dir, write(dir, 'docs/notes.md', 'The Waffle Wagon menu.'), { PRIVATE_NAMES: 'Waffle Wagon' })
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('private name number 1 of the list')
    expect(result.stderr).not.toContain('Waffle')
  })

  test('files outside the repo, and other tools, are not judged', () => {
    expect(run(dir, write(dir, '../elsewhere/main.ts', 'let i = 0')).status).toBe(0)
    expect(run(dir, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } }).status).toBe(0)
  })

  test('Stop judges every example, which catches what a shell command changed', () => {
    writeFileSync(join(dir, 'examples/core/sample/main.ts'), good.replace('startGame(game)', ''))
    const stop = run(dir, { hook_event_name: 'Stop', stop_hook_active: false })
    expect(stop.status).toBe(2)
    expect(stop.stderr).toContain('it never calls startGame')
    expect(run(dir, { hook_event_name: 'Stop', stop_hook_active: true }).status).toBe(0)
    writeFileSync(join(dir, 'examples/core/sample/main.ts'), good)
    expect(run(dir, { hook_event_name: 'Stop', stop_hook_active: false }).status).toBe(0)
  })

  test('it fails closed: unreadable input or a file that does not parse is refused', () => {
    const bad = spawnSync('node', [hook], { input: 'not json', encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir } })
    expect(bad.status).toBe(2)
    const result = run(dir, write(dir, 'examples/core/sample/main.ts', 'const = ;'))
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('hookError: the example rules hook could not judge this (the file does not parse as TypeScript')
  })
})

describe('in observe', () => {
  const dir = repo('observe')

  test('it lets the write through and leaves the rule hooks a note to show', () => {
    expect(run(dir, write(dir, 'examples/core/sample/main.ts', good.replace('const mover', 'let i = 0\nconst mover'))).status).toBe(0)
    const notes = readFileSync(join(dir, '.git', 'rules-observe.jsonl'), 'utf8')
    expect(notes).toContain('exampleRules: Full words in names (owner rule): examples/core/sample/main.ts:4: \\"i\\" is a single letter.')
  })

  test('a hook that cannot judge still refuses', () => {
    expect(run(dir, write(dir, 'examples/core/sample/main.ts', 'const = ;')).status).toBe(2)
  })
})

test('this repo turns the hook on for writes and for Stop', () => {
  const settings = JSON.parse(readFileSync(join(here, '.claude', 'settings.json'), 'utf8')) as {
    hooks: Record<string, { matcher?: string; hooks: { command: string }[] }[]>
  }
  const runs = (event: string): string[] =>
    (settings.hooks[event] ?? []).filter((entry) => entry.hooks.some((item) => item.command.includes('example-rules.mjs'))).map((entry) => entry.matcher ?? '')
  expect(runs('PreToolUse')).toEqual(['Write|Edit|MultiEdit'])
  expect(runs('Stop')).toEqual([''])
})
