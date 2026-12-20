import {
  type Game, type Levels, type Life, type PlacesFile, type RuleMemory, type RulesFile, content,
  createLevels, createLife, createRuleManager, createRuleMemory, hint, isDead, keepDeaths, levelBusy,
  lose, popup, reachCheckpoint, registerLifeActions, requestLevel, updateLevels, updateLife, useDoor, wasPressed, win,
} from '@automataframework/core'
import { walk } from '../shared/walk.ts'

export type Rooms = { deaths: number; x: number; life: Life; levels: Levels; rules: RuleMemory }
const rules = createRuleManager<Life>()
rules.registerTrigger('trap')
registerLifeActions(rules, event => event.subject!)
let registered = false
export const trap = 380

export const game: Game<Rooms> = {
  init() {
    if (!registered) rules.addRules(content<RulesFile>('rules'))
    registered = true
    return {
      deaths: 0, x: 235, levels: createLevels('hall'), rules: createRuleMemory(),
      life: createLife(1, { level: 'hall', position2D: { x: 235, y: 0 } }),
    }
  },
  retry(saved, lost) {
    keepDeaths(saved.game.life, lost.game.life)
    saved.store.setKey('deaths', saved.game.life.deaths)
  },
  update(state) {
    const room = { ...state.game }
    const { levels, life } = room
    if (isDead(life)) {
      if (updateLife(state, life) === 'respawn') {
        if (life.deaths % 3 === 0) lose(state)
        else requestLevel(levels, {
          to: life.respawn.level, position2D: life.respawn.position2D, reason: 'respawn', urgent: true,
        })
      }
    } else if (!levelBusy(levels)) {
      room.x = walk(room.x)
      const places = content<PlacesFile>(levels.now)
      const door = places.doors[0]!
      const lamp = places.checkpoints[0]
      const near = (x: number) => Math.abs(room.x - x) < 70
      const use = wasPressed('use')
      if (lamp && near(lamp.position2D.x)) {
        hint({ thing: 'lamp', label: 'use', at: { x: lamp.position2D.x, y: 110 } })
        if (use) {
          room.x = lamp.position2D.x
          reachCheckpoint(life, levels, lamp.position2D)
          popup('savedLamp')
        }
      } else if (levels.now === 'hall' && near(trap)) {
        hint({ thing: 'trap', label: 'use', at: { x: trap, y: 166 } })
        if (use) rules.fire(room.rules, 'trap', { tick: state.tick, subject: life })
      } else if (near(door.position2D.x)) {
        hint({ thing: 'door', label: 'use', at: { x: door.position2D.x, y: 110 } })
        if (use) useDoor(state, levels, door)
      }
      if (levels.now === 'exit' && room.x >= 575) win(state)
    }
    const arrival = updateLevels(state, levels)
    if (arrival) {
      const next = content<PlacesFile>(arrival.to)
      room.x = arrival.position2D?.x ?? next.doors.find(door => door.id === arrival.arrive)!.position2D.x
    }
    state.game = room
    return state
  },
}
