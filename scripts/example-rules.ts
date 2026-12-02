// The owner's rules for every example (2026-12-02), as checks a program can judge. The Claude Code hook
// (`.claude/hooks/example-rules.mjs`) runs them on each file a session writes, before it is written; the test
// `tests/examples/rules.test.ts` runs them on every example in CI, so a person is held to them too.
//
// 1. Folder layout: `public/config/` (controls, page, theme), `public/screens/` (screen, flow, hud), `public/content/`
//    (everything else). Owner 13:31 UTC.
// 2. 2D and 3D names: a name for something that has a 2D and a 3D form ends in 2D or 3D (`shape2D`). Owner 13:06 UTC.
//    The words are the Framework's list (`tests/dimension-names.test.ts` there).
// 3. Full words in names: no single letters (x, y and z are axes) and no short forms. Owner 04:55 UTC.
// 4. Built on our stack: things are Koota entities (`trait`, `spawn`), other state is in the store (`state.game`,
//    `state.store.setKey`), `startGame` runs it, and input comes from the framework's own reader. Owner 04:09-05:2x UTC.
// 5. The page file turns on the top bar, with the example's GitHub link, and "Click to try". Owner 13:05 UTC.
// 6. No private name in this public repo (`scripts/check-private-names.ts`; names from PRIVATE_NAMES, never written).
//
// Rules 2 (for names a game imports) and 5 need a framework that has them: they apply once the installed
// `@automataframework/core` gives `position2D` and the installed shell's page file knows `pressToStart`. So the
// pull request that moves the examples to that framework is the one that must bring them in line.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { namesIn, parseNames } from './check-private-names.ts'

export type Rule = 'layout' | 'dimensionNames' | 'fullWords' | 'stack' | 'page' | 'privateNames'

/** One broken rule: which, the file (repo-relative, with a line when there is one), what is wrong and the fix. */
export type Problem = { rule: Rule; where: string; message: string }

const TITLES: Record<Rule, string> = {
  layout: 'Folder layout',
  dimensionNames: '2D and 3D names',
  fullWords: 'Full words in names',
  stack: 'Built on our stack',
  page: 'The page file',
  privateNames: 'Private names',
}

/** The line a person reads: the rule, where, what is wrong and the fix. */
export const describe = (problem: Problem): string =>
  `${TITLES[problem.rule]} (owner rule): ${problem.where}: ${problem.message}`

// ---- 1. Folder layout ----

const CONFIG_KINDS = new Set(['controls', 'page', 'theme'])
const SCREEN_KINDS = new Set(['screen', 'flow', 'hud'])

/** The folder under `public/` that a file of this kind belongs in. */
export function folderFor(kind: string): 'config' | 'screens' | 'content' {
  if (CONFIG_KINDS.has(kind)) return 'config'
  if (SCREEN_KINDS.has(kind)) return 'screens'
  return 'content'
}

export type Listed = { id: string; kind: string; path: string }

/** One plain sentence for each listed file that is not in its kind's folder. */
export function layoutProblems(example: string, listed: readonly Listed[]): string[] {
  return listed.flatMap(({ id, kind, path }) => {
    const folder = folderFor(kind)
    if (path.startsWith(`${folder}/`)) return []
    return [`${example}: "${id}" is a ${kind} file, so it goes in public/${folder}/, not public/${path}.`]
  })
}

// ---- 2 and 3. Names ----

/** Words for things with a 2D and a 3D form (the Framework's `tests/dimension-names.test.ts`). */
export const BOTH_FORMS = new Set([
  'body',
  'camera',
  'circle',
  'collider',
  'label',
  'light',
  'line',
  'mesh',
  'position',
  'rect',
  'rotation',
  'shape',
  'sprite',
  'stage',
  'text',
  'velocity',
])

/** Short forms, each with the full word to write. */
export const SHORT_FORMS: Record<string, string> = {
  acc: 'acceleration',
  arr: 'a name for what it holds',
  btn: 'button',
  cb: 'a name for what it does',
  cfg: 'config',
  cnt: 'count',
  col: 'column or colour',
  conf: 'config',
  ctx: 'context',
  cur: 'current',
  curr: 'current',
  dest: 'destination',
  dir: 'direction',
  dst: 'destination',
  dt: 'delta or step',
  dx: 'deltaX or stepX',
  dy: 'deltaY or stepY',
  el: 'element',
  elem: 'element',
  err: 'error',
  ev: 'event',
  evt: 'event',
  fn: 'a name for what it does',
  idx: 'index',
  img: 'image',
  len: 'length',
  mgr: 'manager',
  msg: 'message',
  num: 'number or count',
  obj: 'a name for what it is',
  opts: 'options',
  pos: 'position2D or place',
  prev: 'previous',
  pt: 'point',
  ref: 'a name for what it points to',
  res: 'result',
  spd: 'speed',
  spr: 'sprite2D',
  src: 'source',
  str: 'a name for what it says',
  tmp: 'a name for what it holds',
  val: 'value',
  vec: 'vector',
  vel: 'velocity2D',
}

/** Single letters that are full words here: the axes. */
const AXES = new Set(['x', 'y', 'z'])

/** A name's words: `drawSprite2D` is draw, sprite; `speed_x` is speed, x. */
export const words = (name: string): string[] =>
  name
    .replace(/[23]D$/, '')
    .split(/(?=[A-Z][a-z])|(?<=[a-z0-9])(?=[A-Z])|_/)
    .map((word) => word.toLowerCase())
    .filter(Boolean)

/** What rule 2 says about one name, or null. */
export function dimensionProblem(name: string): string | null {
  if (/[23]D$/.test(name)) return null
  const both = words(name).find((word) => BOTH_FORMS.has(word))
  return both === undefined
    ? null
    : `"${name}": a ${both} can be 2D or 3D. Fix: end the name in 2D or 3D (${name}2D).`
}

/** What rule 3 says about one name, or null. */
export function fullWordProblem(name: string): string | null {
  if (name.length === 1 && !AXES.has(name.toLowerCase()))
    return `"${name}" is a single letter. Fix: name it for what it holds (Game<GameState>, not Game<G>; index, not i).`
  const short = words(name).find((word) => Object.hasOwn(SHORT_FORMS, word))
  return short === undefined ? null : `"${name}" uses "${short}", a short form. Fix: write ${SHORT_FORMS[short]}.`
}

// ---- Reading a TypeScript file ----

type Node = { type: string; start: number; end: number; [key: string]: unknown }
const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string'

/** A name the file makes: its own, or one it imports (`imported` is the framework's spelling then). */
export type Name = { name: string; line: number; imported?: { from: string; name: string } }

/** What one file says, for the checks: the names it makes, its imports, its calls and its writes. */
export type Facts = {
  names: Name[]
  imports: { from: string; name: string; line: number }[]
  calls: { callee: string; member: boolean; firstString: string | null; line: number }[]
  assigned: { path: string; line: number }[]
  topLevelLets: { name: string; line: number }[]
}

let parser: ((code: string) => Node) | null = null

/** The parser, Vite's (oxc), loaded only when a TypeScript file is read. */
async function parse(code: string): Promise<Node> {
  if (parser === null) {
    const vite = await import('vite')
    parser = (source) => vite.parseAst(source, { lang: 'ts' }) as unknown as Node
  }
  return parser(code)
}

/** Every name a binding pattern makes. */
function patternNames(pattern: unknown, into: Node[]): void {
  if (!isNode(pattern)) return
  if (pattern.type === 'Identifier') into.push(pattern)
  else if (pattern.type === 'ArrayPattern') for (const element of pattern.elements as unknown[]) patternNames(element, into)
  else if (pattern.type === 'ObjectPattern')
    for (const property of pattern.properties as Node[])
      patternNames(property.type === 'RestElement' ? property.argument : property.value, into)
  else if (pattern.type === 'AssignmentPattern') patternNames(pattern.left, into)
  else if (pattern.type === 'RestElement') patternNames(pattern.argument, into)
  else if (pattern.type === 'TSParameterProperty') patternNames(pattern.parameter, into)
}

/** `a.b.c` for a member chain of plain names, else null. */
function memberPath(node: unknown): string | null {
  if (!isNode(node)) return null
  if (node.type === 'Identifier') return node.name as string
  if (node.type === 'MemberExpression' && !node.computed && isNode(node.property)) {
    const object = memberPath(node.object)
    return object === null ? null : `${object}.${node.property.name as string}`
  }
  return null
}

export async function factsOf(source: string): Promise<Facts> {
  let program: Node
  try {
    program = await parse(source)
  } catch (error) {
    throw new Error(`the file does not parse as TypeScript (${error instanceof Error ? error.message.split('\n')[0] : 'unknown'})`)
  }
  const errors = (program as { errors?: unknown[] }).errors
  if (Array.isArray(errors) && errors.length > 0) throw new Error('the file does not parse as TypeScript')
  const lineStarts = [0]
  for (let at = source.indexOf('\n'); at !== -1; at = source.indexOf('\n', at + 1)) lineStarts.push(at + 1)
  const lineOf = (offset: number): number => {
    let low = 0
    let high = lineStarts.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if ((lineStarts[middle] ?? 0) <= offset) low = middle
      else high = middle - 1
    }
    return low + 1
  }
  const facts: Facts = { names: [], imports: [], calls: [], assigned: [], topLevelLets: [] }
  const own = (nodes: Node[]): void => {
    for (const node of nodes) facts.names.push({ name: node.name as string, line: lineOf(node.start) })
  }
  const visit = (node: Node): void => {
    switch (node.type) {
      case 'ImportDeclaration': {
        const from = (node.source as Node).value as string
        for (const specifier of node.specifiers as Node[]) {
          const local = (specifier.local as Node).name as string
          const imported = isNode(specifier.imported) ? ((specifier.imported.name ?? specifier.imported.value) as string) : local
          facts.imports.push({ from, name: imported, line: lineOf(specifier.start) })
          facts.names.push({ name: local, line: lineOf(specifier.start), imported: { from, name: imported } })
        }
        return
      }
      case 'VariableDeclarator': {
        const found: Node[] = []
        patternNames(node.id, found)
        own(found)
        break
      }
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        const found: Node[] = []
        if (isNode(node.id)) found.push(node.id)
        for (const parameter of node.params as unknown[]) patternNames(parameter, found)
        own(found)
        break
      }
      case 'CatchClause': {
        const found: Node[] = []
        patternNames(node.param, found)
        own(found)
        break
      }
      case 'ClassDeclaration':
      case 'TSTypeAliasDeclaration':
      case 'TSInterfaceDeclaration':
      case 'TSEnumDeclaration':
        if (isNode(node.id)) own([node.id])
        break
      case 'TSTypeParameter':
        if (isNode(node.name)) own([node.name])
        break
      case 'CallExpression': {
        const callee = node.callee as Node
        const first = (node.arguments as Node[])[0]
        const firstString = isNode(first) && first.type === 'Literal' && typeof first.value === 'string' ? first.value : null
        const member = callee.type === 'MemberExpression'
        const name = member ? memberPath(callee) ?? (isNode(callee.property) ? `?.${callee.property.name as string}` : '?') : memberPath(callee)
        if (name !== null) facts.calls.push({ callee: name, member, firstString, line: lineOf(node.start) })
        if (!member && name === 'trait' && firstString !== null)
          facts.names.push({ name: firstString, line: lineOf(node.start) })
        break
      }
      case 'AssignmentExpression':
      case 'UpdateExpression': {
        const target = memberPath(node.type === 'AssignmentExpression' ? node.left : node.argument)
        if (target !== null) facts.assigned.push({ path: target, line: lineOf(node.start) })
        break
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) for (const item of value.filter(isNode)) visit(item)
      else if (isNode(value)) visit(value)
    }
  }
  for (const statement of program.body as Node[]) {
    const declaration = statement.type === 'ExportNamedDeclaration' && isNode(statement.declaration) ? statement.declaration : statement
    if (declaration.type === 'VariableDeclaration' && declaration.kind !== 'const')
      for (const declarator of declaration.declarations as Node[]) {
        const found: Node[] = []
        patternNames(declarator.id, found)
        for (const name of found) facts.topLevelLets.push({ name: name.name as string, line: lineOf(name.start) })
      }
    visit(statement)
  }
  return facts
}

// ---- 4. Built on our stack ----

const OTHER_STATE = /^(zustand|redux|@reduxjs\/|mobx|valtio|jotai|xstate|bitecs|miniplex|becsy|ecsy|ape-ecs)(\/|$)/
const OTHER_INPUT = /^(mousetrap|keymaster|hotkeys-js|hammerjs|@use-gesture\/|contro|gamecontroller\.js|keyboardjs)(\/|$)/
const INPUT_EVENTS = /^(key|pointer|mouse|touch|gamepad|wheel|click|dblclick|contextmenu)/
const INPUT_HANDLERS = /\.on(key|pointer|mouse|touch|click|wheel|gamepad)\w*$/

/** What a file does that the stack does for it: other state or input libraries, its own listeners and loop. */
export function stackFileProblems(facts: Facts): { line: number; message: string }[] {
  const problems: { line: number; message: string }[] = []
  for (const item of facts.imports) {
    if (OTHER_STATE.test(item.from))
      problems.push({ line: item.line, message: `imports ${item.from}. Fix: things are Koota entities (trait, state.world.spawn) and other state is the store (state.game, state.store.setKey), both from @automataframework/core.` })
    if (OTHER_INPUT.test(item.from))
      problems.push({ line: item.line, message: `imports ${item.from}. Fix: read input through the framework (isDown, wasPressed, stick from @automataframework/core), with actions named in public/config/controls.json.` })
  }
  for (const call of facts.calls) {
    const method = call.callee.split('.').at(-1) ?? ''
    if (call.member && method === 'addEventListener' && call.firstString !== null && INPUT_EVENTS.test(call.firstString))
      problems.push({ line: call.line, message: `listens for "${call.firstString}" itself. Fix: read input through the framework (isDown, wasPressed, stick from @automataframework/core).` })
    if (call.member && method === 'on' && call.firstString !== null && INPUT_EVENTS.test(call.firstString))
      problems.push({ line: call.line, message: `listens for "${call.firstString}" itself. Fix: read input through the framework (isDown, wasPressed, stick from @automataframework/core).` })
    if (method === 'getGamepads')
      problems.push({ line: call.line, message: 'reads gamepads itself. Fix: read input through the framework (isDown, wasPressed, stick from @automataframework/core).' })
    if (['requestAnimationFrame', 'setInterval'].includes(method))
      problems.push({ line: call.line, message: `runs its own loop (${method}). Fix: put the work in a system; startGame runs the loop.` })
  }
  for (const write of facts.assigned) {
    if (INPUT_HANDLERS.test(write.path))
      problems.push({ line: write.line, message: `sets ${write.path} itself. Fix: read input through the framework (isDown, wasPressed, stick from @automataframework/core).` })
    if (/(^|\.)game\.\w+/.test(write.path) && /(^|\.)state\.game\./.test(write.path))
      problems.push({ line: write.line, message: `writes ${write.path} directly. Fix: write through the store, state.store.setKey('${write.path.split('.').at(-1) ?? ''}', value).` })
  }
  for (const item of facts.topLevelLets)
    problems.push({ line: item.line, message: `"${item.name}" is state outside the game. Fix: a thing is an entity (a trait); any other number goes in the store (state.game, state.store.setKey).` })
  return problems
}

/** What an example as a whole must do: start with startGame, and make its things entities. */
export function stackExampleProblems(all: Facts[]): string[] {
  const imports = all.flatMap((facts) => facts.imports)
  const calls = all.flatMap((facts) => facts.calls)
  const problems: string[] = []
  const imported = (name: string, from: string): boolean => imports.some((item) => item.name === name && item.from === from)
  if (!imported('startGame', '@automataframework/shell') || !calls.some((call) => !call.member && call.callee === 'startGame'))
    problems.push('it never calls startGame. Fix: end main.ts with startGame(game), imported from @automataframework/shell.')
  if (!imported('trait', '@automataframework/core') || !calls.some((call) => call.member && call.callee.endsWith('.spawn')))
    problems.push("its things are not entities. Fix: make each thing a Koota entity: trait('name', {...}) from @automataframework/core, and state.world.spawn(...) in a start system.")
  return problems
}

// ---- 5. The page file ----

/** The GitHub address of an example's code, `examples/<group>/<name>` on main. */
export const sourceUrl = (exampleId: string): string =>
  `https://github.com/AutomataFramework/AutomataFrameworkExamples/tree/main/examples/${exampleId}`

/** What rule 5 says about an example's page file. */
export function pageProblems(exampleId: string, page: Record<string, unknown>): string[] {
  const problems: string[] = []
  const bar = page.topBar
  const source = typeof bar === 'object' && bar !== null ? (bar as { source?: unknown }).source : undefined
  if (typeof bar !== 'object' || bar === null)
    problems.push(`no top bar. Fix: add "topBar": { "source": "${sourceUrl(exampleId)}" }.`)
  else if (typeof source !== 'string' || source.toLowerCase() !== sourceUrl(exampleId).toLowerCase())
    problems.push(`the top bar's GitHub link is not this example's. Fix: "source": "${sourceUrl(exampleId)}".`)
  if (page.pressToStart !== true) problems.push('it plays at once. Fix: add "pressToStart": true, so it waits for "Click to try".')
  return problems
}

// ---- What the installed framework has ----

export type Framework = { names2D: boolean; pageBar: boolean }

/** Whether the installed framework gives the 2D names (rule 2's imports) and the page's top bar (rule 5). */
export function frameworkAt(root: string): Framework | null {
  const core = join(root, 'node_modules/@automataframework/core/dist/index.d.ts')
  const formats = join(root, 'node_modules/@automataframework/shell/dist/features/formats/formats.d.ts')
  if (!existsSync(core) || !existsSync(formats)) return null
  return { names2D: /\bposition2D\b/.test(readFileSync(core, 'utf8')), pageBar: /\bpressToStart\b/.test(readFileSync(formats, 'utf8')) }
}

// ---- One file, one example, every example ----

const EXAMPLE_PATH = /^examples\/([^/]+)\/([^/]+)\/(.+)$/

/** The example a repo-relative path is in, and the path inside it; null outside `examples/<group>/<name>/`. */
export function exampleOf(path: string): { id: string; inside: string } | null {
  const match = EXAMPLE_PATH.exec(path.replaceAll('\\', '/'))
  if (match === null || match[1]?.includes('-')) return null
  return { id: `${match[1]}/${match[2]}`, inside: match[3] ?? '' }
}

const isCode = (inside: string): boolean => /\.(ts|tsx|mts)$/.test(inside) && !/(^|\/)vite\.config\.ts$/.test(inside) && !inside.startsWith('node_modules/') && !inside.startsWith('dist/')

/** Rules 2 and 3 on one file's names, and rule 4's per-file part. */
function codeProblems(where: string, facts: Facts, framework: Framework): Problem[] {
  const problems: Problem[] = []
  for (const name of facts.names) {
    const at = `${where}:${name.line}`
    const own = name.imported === undefined || name.imported.name !== name.name
    if (own || (framework.names2D && name.imported?.from.startsWith('@automataframework/'))) {
      const dimension = dimensionProblem(name.name)
      if (dimension !== null) problems.push({ rule: 'dimensionNames', where: at, message: dimension })
    }
    if (own) {
      const short = fullWordProblem(name.name)
      if (short !== null) problems.push({ rule: 'fullWords', where: at, message: short })
    }
  }
  for (const problem of stackFileProblems(facts)) problems.push({ rule: 'stack', where: `${where}:${problem.line}`, message: problem.message })
  return problems
}

/** Rules 1 and 5 on one JSON file of an example's `public/` folder. */
function publicProblems(where: string, exampleId: string, inside: string, text: string, framework: Framework): Problem[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return []
  }
  if (typeof data !== 'object' || data === null) return []
  const record = data as Record<string, unknown>
  const problems: Problem[] = []
  const inPublic = inside.slice('public/'.length)
  if (inPublic === 'automata.json') {
    const listed = Array.isArray(record.content) ? (record.content as Listed[]) : []
    for (const message of layoutProblems(exampleId, listed)) problems.push({ rule: 'layout', where, message: `${message} Fix: move it and its path in automata.json.` })
    if (framework.pageBar && !listed.some((item) => item.kind === 'page'))
      problems.push({ rule: 'page', where, message: 'no page file is listed. Fix: add { "id": "page", "kind": "page", "path": "config/page.json" } to content.' })
    return problems
  }
  if (typeof record.kind === 'string') {
    const folder = folderFor(record.kind)
    if (!inPublic.startsWith(`${folder}/`))
      problems.push({ rule: 'layout', where, message: `a ${record.kind} file goes in public/${folder}/. Fix: move it there and change its path in automata.json.` })
    if (record.kind === 'page' && framework.pageBar)
      for (const message of pageProblems(exampleId, record)) problems.push({ rule: 'page', where, message })
  }
  return problems
}

/**
 * Every rule on one file of the repo, as it will be once written (`text`). `others` gives the rest of the example's
 * code files, for what an example as a whole must do. Outside `examples/` only private names apply.
 */
export async function fileProblems(root: string, path: string, text: string, framework: Framework | null, others?: Facts[]): Promise<Problem[]> {
  const example = exampleOf(path)
  if (example === null) return []
  if (framework === null)
    return [{ rule: 'stack', where: path, message: 'the installed framework cannot be read, so the example rules cannot check this. Fix: run pnpm install --frozen-lockfile.' }]
  if (isCode(example.inside)) {
    const facts = await factsOf(text)
    const problems = codeProblems(path, facts, framework)
    const rest = others ?? (await exampleFacts(root, example.id, example.inside))
    for (const message of stackExampleProblems([facts, ...rest])) problems.push({ rule: 'stack', where: `examples/${example.id}`, message })
    return problems
  }
  if (example.inside.startsWith('public/') && example.inside.endsWith('.json'))
    return publicProblems(path, example.id, example.inside, text, framework)
  return []
}

/** Every code file of an example but one, read and parsed. */
async function exampleFacts(root: string, exampleId: string, except: string): Promise<Facts[]> {
  const folder = join(root, 'examples', exampleId)
  const all: Facts[] = []
  for (const file of filesUnder(folder)) {
    const inside = relative(folder, file).replaceAll('\\', '/')
    if (inside !== except && isCode(inside)) all.push(await factsOf(readFileSync(file, 'utf8')))
  }
  return all
}

/** Every file under a folder, `node_modules` and `dist` left out. */
function filesUnder(folder: string): string[] {
  if (!existsSync(folder)) return []
  return readdirSync(folder).flatMap((entry) => {
    if (entry === 'node_modules' || entry === 'dist') return []
    const path = join(folder, entry)
    return statSync(path).isDirectory() ? filesUnder(path) : [path]
  })
}

/** Every rule on every example under `examples/`: what CI and the Stop hook run. */
export async function sweep(root: string): Promise<Problem[]> {
  const examples = join(root, 'examples')
  if (!existsSync(examples)) return []
  const framework = frameworkAt(root)
  if (framework === null)
    return [{ rule: 'stack', where: 'node_modules', message: 'the installed framework cannot be read, so the example rules cannot check anything. Fix: run pnpm install --frozen-lockfile.' }]
  const problems: Problem[] = []
  for (const group of readdirSync(examples).toSorted()) {
    if (group.includes('-') || !statSync(join(examples, group)).isDirectory()) continue
    for (const name of readdirSync(join(examples, group)).toSorted()) {
      const folder = join(examples, group, name)
      if (!existsSync(join(folder, 'main.ts'))) continue
      const exampleId = `${group}/${name}`
      const all: Facts[] = []
      for (const file of filesUnder(folder)) {
        const path = relative(root, file).replaceAll('\\', '/')
        const inside = relative(folder, file).replaceAll('\\', '/')
        const text = readFileSync(file, 'utf8')
        if (isCode(inside)) {
          const facts = await factsOf(text)
          all.push(facts)
          problems.push(...codeProblems(path, facts, framework))
        } else if (inside.startsWith('public/') && inside.endsWith('.json')) {
          problems.push(...publicProblems(path, exampleId, inside, text, framework))
        }
      }
      for (const message of stackExampleProblems(all)) problems.push({ rule: 'stack', where: `examples/${exampleId}`, message })
    }
  }
  return problems
}

// ---- 6. Private names ----

/** The private names a session can check against: PRIVATE_NAMES, else the git folder's `private-names` file. */
export function privateNames(gitDir: string | null): string[] {
  const fromEnv = parseNames(process.env.PRIVATE_NAMES)
  if (fromEnv.length > 0) return fromEnv
  const file = gitDir === null ? null : join(gitDir, 'private-names')
  return file !== null && existsSync(file) ? parseNames(readFileSync(file, 'utf8')) : []
}

/** Rule 6 on one file's path and words. The name itself is never written: only its number on the list. */
export function privateNameProblems(path: string, text: string, names: readonly string[]): Problem[] {
  const found = new Set([...namesIn(path, names), ...namesIn(text, names)])
  return [...found].map((number) => ({
    rule: 'privateNames' as const,
    where: path,
    message: `private name number ${number} of the list is in this file or its path. Fix: write "2D sample" or "3D sample" instead.`,
  }))
}

/** `node scripts/example-rules.ts`: every rule on every example; fails on any problem. */
async function main(): Promise<void> {
  const root = join(fileURLToPath(new URL('.', import.meta.url)), '..')
  const problems = await sweep(root)
  if (problems.length === 0) {
    console.log('Every example keeps the example rules.')
    return
  }
  console.error(`The example rules found ${problems.length} problem(s):\n${problems.map((problem) => `- ${describe(problem)}`).join('\n')}`)
  process.exitCode = 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
