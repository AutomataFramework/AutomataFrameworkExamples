import {
  type Blockers, type BrainFile, type BrainState, type Game, type PathMap, type PathsFile, type RuleMemory,
  type Vector2D, type Walk, content, createBlockers, createBrainRunner, createPathMap, createRuleManager,
  createRuleMemory, createWalk, hint, registerWalkAction, setBlocker, wasPressed,
} from '@automataframework/core'

type MapName = 'grid' | 'graph'
export type Delivery = {
  map: MapName
  x: number
  blockers: Blockers
  walk: Walk
  position2D: Vector2D
  brain: BrainState
  memory: RuleMemory
  searches: number
  steps: number
}

const maps = new WeakMap<PathsFile, PathMap>()
export function mapFor(name: MapName) {
  const file = content<PathsFile>(name)
  const map = maps.get(file) ?? createPathMap(file)
  maps.set(file, map)
  return map
}

const courier = createBrainRunner(createRuleManager<Delivery>())
registerWalkAction(courier, delivery => {
  const map = mapFor(delivery.map)
  return {
    ...delivery, speed: 2,
    // Count actual searches, including a replan on arrival at a place.
    map: {
      ...map,
      route(blockers, from, goal) {
        delivery.searches++
        return map.route(blockers, from, goal)
      },
    },
  }
})

export const gateY = { grid: 195, graph: 152 }
export const gateX = { grid: 305, graph: 165 }
// Stay within reach, leaving the graph's home node to the courier.
export const keeperStart = { grid: gateX.grid - 60, graph: gateX.graph - 24 }
function start(map: MapName): Delivery {
  const paths = mapFor(map)
  return {
    map, x: keeperStart[map],
    position2D: { ...paths.positions2D[paths.places.get('home')!]! },
    blockers: createBlockers(content<PathsFile>(map)), walk: createWalk(), memory: createRuleMemory(),
    brain: { stack: [], path: [], waitUntil: 0 }, searches: 0, steps: 0,
  }
}

export const game: Game<Delivery> = {
  init: () => start('grid'),
  update(state) {
    let delivery = { ...state.game }
    if (wasPressed('map')) {
      const next = start(delivery.map === 'grid' ? 'graph' : 'grid')
      next.blockers = delivery.blockers
      next.searches = delivery.searches
      delivery = next
    }
    delivery.x = state.game.x
    const gate = gateX[delivery.map]
    if (Math.abs(delivery.x - gate) <= 85) {
      const y = delivery.map === 'grid' ? gateY.grid - 50 : gateY.graph + 50
      hint({ thing: 'gate', label: 'use', at: { x: gate, y } })
      if (wasPressed('use')) setBlocker(delivery.blockers, 'gate', !delivery.blockers.closed['gate'])
    }
    courier.update(state, delivery.brain, content<BrainFile>('courier'), delivery.memory, delivery, true)
    delivery.steps = Math.max(0, delivery.walk.places.length - delivery.walk.index - 1)
    state.game = delivery
    return state
  },
}
