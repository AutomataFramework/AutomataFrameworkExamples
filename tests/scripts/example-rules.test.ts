// Each example rule refuses what it should and lets the right thing through (`scripts/example-rules.ts`).
import { describe, expect, test } from 'bun:test'
import {
  type Framework,
  dimensionProblem,
  exampleOf,
  fileProblems,
  folderFor,
  fullWordProblem,
  pageProblems,
  privateNameProblems,
  sourceUrl,
  words,
} from '../../scripts/example-rules.ts'

const root = '/nowhere'
const before: Framework = { names2D: false, pageBar: false }
const after: Framework = { names2D: true, pageBar: true }

/** A main.ts that keeps every rule, on the framework after the 2D names. */
const good = `import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, position2D, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

const mover = trait('mover', { speed: 4 })
type Painted = { changes: number }

function spawn(state: State<Painted>): void {
  state.world.spawn(mover, position2D({ x: 1, y: 2 }), shape2D({ kind: 'rect', width: 4, height: 4, color: '#fff' }))
}

function paint(state: State<Painted>): void {
  state.store.setKey('changes', state.game.changes + 1)
  state.world.query(mover, position2D).updateEach(([own, at]) => void (at.x += own.speed))
}

const game: Game<Painted> = {
  init: () => ({ changes: 0 }),
  update: (state) => state,
  draw: () => clear2D('#000'),
  systems: { start: [set('spawn', [spawn])], update: [set('paint', [paint])], draw: [drawSet2D] },
}

startGame(game)
`

const main = 'examples/core/sample/main.ts'
const rulesOf = async (text: string, framework = after): Promise<string[]> =>
  (await fileProblems(root, main, text, framework, [])).map((problem) => `${problem.rule} ${problem.where.replace(main, '')} ${problem.message}`)

describe('names', () => {
  test('words split camel case and drop the 2D or 3D end', () => {
    expect(words('drawSprite2D')).toEqual(['draw', 'sprite'])
    expect(words('speedX')).toEqual(['speed', 'x'])
    expect(words('HUDText')).toEqual(['hud', 'text'])
  })

  test('a name with a 2D-or-3D word is refused unless it says which', () => {
    expect(dimensionProblem('shape')).toContain('end the name in 2D or 3D')
    expect(dimensionProblem('playerPosition')).toContain('a position can be 2D or 3D')
    expect(dimensionProblem('shape2D')).toBeNull()
    expect(dimensionProblem('speed')).toBeNull()
  })

  test('a single letter or a short form is refused; the axes and full words are not', () => {
    expect(fullWordProblem('G')).toContain('single letter')
    expect(fullWordProblem('i')).toContain('single letter')
    expect(fullWordProblem('playerPos')).toContain('position2D or place')
    expect(fullWordProblem('btnCount')).toContain('button')
    expect(fullWordProblem('x')).toBeNull()
    expect(fullWordProblem('speedY')).toBeNull()
    expect(fullWordProblem('position')).toBeNull()
  })
})

describe('a code file', () => {
  test('one that keeps every rule passes', async () => {
    expect(await rulesOf(good)).toEqual([])
  })

  test('a bare 2D-or-3D name it makes is refused at once; one it imports only after the framework has 2D names', async () => {
    const own = good.replace("const mover = trait('mover'", "const shape = trait('shape'").replaceAll('(mover', '(shape')
    expect((await rulesOf(own, before)).filter((line) => line.startsWith('dimensionNames'))).toEqual([
      'dimensionNames :5 "shape": a shape can be 2D or 3D. Fix: end the name in 2D or 3D (shape2D).',
      'dimensionNames :5 "shape": a shape can be 2D or 3D. Fix: end the name in 2D or 3D (shape2D).',
    ])
    const imported = good.replace('position2D, set', 'position, set')
    expect((await rulesOf(imported, before)).filter((line) => line.startsWith('dimensionNames'))).toEqual([])
    expect((await rulesOf(imported, after)).filter((line) => line.startsWith('dimensionNames'))).toEqual([
      'dimensionNames :2 "position": a position can be 2D or 3D. Fix: end the name in 2D or 3D (position2D).',
    ])
  })

  test('single letters and short forms are refused with the word to write', async () => {
    const short = good.replace('type Painted', 'type P = number\ntype Painted').replace('([own, at])', '([own, pos])').replace('at.x', 'pos.x')
    expect((await rulesOf(short)).filter((line) => line.startsWith('fullWords'))).toEqual([
      'fullWords :6 "P" is a single letter. Fix: name it for what it holds (Game<GameState>, not Game<G>; index, not i).',
      'fullWords :15 "pos" uses "pos", a short form. Fix: write position2D or place.',
    ])
  })

  test('its own input, its own loop, other state libraries and loose state are refused', async () => {
    const off = `${good}
import { create } from 'zustand'
let score = 0
window.addEventListener('keydown', () => {})
canvas.onpointerdown = () => {}
navigator.getGamepads()
requestAnimationFrame(() => {})
function bump(state: State<Painted>): void { state.game.changes = 2 }
`
    const stack = (await rulesOf(off)).filter((line) => line.startsWith('stack')).map((line) => line.split('.')[0])
    expect(stack).toEqual([
      'stack :26 imports zustand',
      'stack :28 listens for "keydown" itself',
      'stack :30 reads gamepads itself',
      'stack :31 runs its own loop (requestAnimationFrame)',
      'stack :29 sets canvas',
      'stack :32 writes state',
      'stack :27 "score" is state outside the game',
    ])
  })

  test('an example with no startGame or no entities is refused', async () => {
    const bare = "import { clear2D } from '@automataframework/2d'\nclear2D('#000')\n"
    expect((await rulesOf(bare)).filter((line) => line.startsWith('stack'))).toEqual([
      'stack examples/core/sample it never calls startGame. Fix: end main.ts with startGame(game), imported from @automataframework/shell.',
      "stack examples/core/sample its things are not entities. Fix: make each thing a Koota entity: trait('name', {...}) from @automataframework/core, and state.world.spawn(...) in a start system.",
    ])
  })

  test('a file that does not parse fails, never passes', async () => {
    expect(rulesOf('const = ;')).rejects.toThrow('does not parse')
  })

  test('no framework installed: refused with how to install it', async () => {
    const problems = await fileProblems(root, main, good, null, [])
    expect(problems.map((problem) => problem.message)).toEqual([
      'the installed framework cannot be read, so the example rules cannot check this. Fix: run pnpm install --frozen-lockfile.',
    ])
  })

  test('files outside an example are not judged by these rules', async () => {
    expect(exampleOf('harness/run.ts')).toBeNull()
    expect(exampleOf('examples/core-sample/dist/main.ts')).toBeNull()
    expect(await fileProblems(root, 'harness/run.ts', 'let i = 0', after, [])).toEqual([])
  })
})

describe('public files', () => {
  const page = (body: object): string => JSON.stringify({ format: 1, id: 'page', kind: 'page', ...body })
  const json = async (path: string, text: string, framework = after): Promise<string[]> =>
    (await fileProblems(root, `examples/core/sample/public/${path}`, text, framework)).map((problem) => `${problem.rule}: ${problem.message}`)

  test('each kind has its folder', () => {
    expect(['controls', 'page', 'theme', 'screen', 'flow', 'hud', 'level'].map(folderFor)).toEqual(['config', 'config', 'config', 'screens', 'screens', 'screens', 'content'])
  })

  test('a file in the wrong folder is refused, by its own kind and in automata.json', async () => {
    expect(await json('screens/controls.json', JSON.stringify({ kind: 'controls' }))).toEqual([
      'layout: a controls file goes in public/config/. Fix: move it there and change its path in automata.json.',
    ])
    const manifest = { content: [{ id: 'page', kind: 'page', path: 'config/page.json' }, { id: 'level', kind: 'level', path: 'screens/level.json' }] }
    expect(await json('automata.json', JSON.stringify(manifest))).toEqual([
      'layout: core/sample: "level" is a level file, so it goes in public/content/, not public/screens/level.json. Fix: move it and its path in automata.json.',
    ])
    expect(await json('content/level.json', JSON.stringify({ kind: 'level' }))).toEqual([])
  })

  test('the page file needs the top bar with its GitHub link and Click to try, once the shell has them', async () => {
    const right = { topBar: { source: sourceUrl('core/sample') }, pressToStart: true }
    expect(await json('config/page.json', page(right))).toEqual([])
    expect(await json('config/page.json', page({}), before)).toEqual([])
    expect(await json('config/page.json', page({}))).toEqual([
      `page: no top bar. Fix: add "topBar": { "source": "${sourceUrl('core/sample')}" }.`,
      'page: it plays at once. Fix: add "pressToStart": true, so it waits for "Click to try".',
    ])
    expect(pageProblems('core/sample', { topBar: { source: sourceUrl('core/other') }, pressToStart: true })).toEqual([
      `the top bar's GitHub link is not this example's. Fix: "source": "${sourceUrl('core/sample')}".`,
    ])
    expect(await json('automata.json', JSON.stringify({ content: [] }))).toEqual([
      'page: no page file is listed. Fix: add { "id": "page", "kind": "page", "path": "config/page.json" } to content.',
    ])
  })
})

describe('private names', () => {
  test('a name in a file or its path is refused by its number, never by the name', () => {
    const problems = privateNameProblems('notes/x.md', 'Make the Waffle Wagon menu.', ['Waffle Wagon'])
    expect(problems.map((problem) => problem.message)).toEqual([
      'private name number 1 of the list is in this file or its path. Fix: write "2D sample" or "3D sample" instead.',
    ])
    expect(JSON.stringify(problems)).not.toContain('Waffle')
    expect(privateNameProblems('waffle-wagon/x.md', '', ['Waffle Wagon'])).toHaveLength(1)
    expect(privateNameProblems('notes/x.md', 'Nothing here.', ['Waffle Wagon'])).toEqual([])
  })
})
