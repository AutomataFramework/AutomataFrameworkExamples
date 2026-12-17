import {
  type Game, type RuleMemory, type RulesFile, type State, clearFiredRules, content, createRuleManager,
  createRuleMemory, hint, isDown, playSound, popup, position2D, set, setQuality, stick, trait, wasPressed,
} from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { drawRoom, pictureY } from './picture.ts'

const walker = trait('walker')
const places = [
  { thing: 'key', name: 'keys', label: 'take', x: 120, y: 202 },
  { thing: 'bell', name: 'bell', label: 'ring', x: 300, y: 172 },
  { thing: 'gate', name: 'gate', label: 'openGate', x: 510, y: 160 },
] as const
type Room = { rules: RuleMemory; lastRule: string }

function registerRules() {
  const rules = createRuleManager<typeof places[number]['thing']>()
  rules.registerTrigger('use')
  rules.registerCondition('at', (event, params) => event.subject === params['thing'])
  rules.registerAction('say', (_, params) => popup(String(params['words'])))
  rules.registerAction('ring', () => playSound('chime'))
  rules.registerAction('burst', ({ memory, tick }) => setQuality(memory, 'burstTick', tick))
  rules.addRules(content<RulesFile>('rules'))
  return rules
}
let rules: ReturnType<typeof registerRules>

function play(state: State<Room>): void {
  state.world.query(position2D, walker).updateEach(([at]) => {
    const step = isDown('pointer') ? (stick('pointer')[0] - at.x - 17) / 4 : stick('move')[0]
    at.x = Math.max(0, Math.min(606, at.x + 4 * Math.max(-1, Math.min(1, step))))
    const near = places.find((place) => Math.abs(place.x - at.x - 17) <= 80)
    if (!near || (near.thing === 'key' && state.game.rules.items['key'])) return
    hint({ thing: near.name, label: near.label, at: { x: near.x, y: pictureY(near.y) } })
    if (!wasPressed('use')) return
    const memory = structuredClone(state.game.rules)
    const [winner] = rules.fire(memory, 'use', { tick: state.tick, subject: near.thing })
    if (!winner) return
    state.store.setKey('rules', memory)
    state.store.setKey('lastRule', winner)
  })
}

const game: Game<Room> = {
  init: (_, world) => {
    rules ??= registerRules()
    clearFiredRules()
    world.spawn(walker, position2D({ x: 418, y: 242 }))
    const memory = createRuleMemory()
    setQuality(memory, 'chimes', 0)
    return { rules: memory, lastRule: '' }
  },
  systems: { update: [set('play', [play])] },
  update: (state) => state,
  draw: (state) => state.world.query(position2D, walker).readEach(([at]) => drawRoom(state.game.rules, state.tick, at)),
}

startGame(game)
