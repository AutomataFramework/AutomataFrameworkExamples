import {
  type BrainFile, type BrainState, type Game, type GoalsFile, type RuleMemory, completeGoal, content,
  createBrainRunner, createRuleManager, createRuleMemory, finalDone, flagOf, hint, hourOf, openGoals,
  popup, setFlag, setQuality, wasPressed, withinSteps,
} from '@automataframework/core'
import { walk } from '../shared/walk.ts'

export type Town = {
  x: number
  bakerX: number
  memory: RuleMemory
  brain: BrainState
  activity: 'sleep' | 'work' | 'chat'
  day: number
  clock: string
  confirmUntil: number
  goal: 'bread' | 'help' | 'festival' | 'finished'
}
export const goalReach = 46
export const places = { miller: 90, bread: 356, baker: 356, cat: 462, festival: 555 }
const baker = createBrainRunner(createRuleManager<Town>())
baker.registerAction('activity', (town, { id }) => {
  if (id !== 'work' && id !== 'sleep' && id !== 'chat') return 'failed'
  town.activity = id
  return 'done'
})

export const game: Game<Town> = {
  init: () => ({
    confirmUntil: 0, x: 192, bakerX: places.baker, activity: 'work', memory: createRuleMemory(), goal: 'bread',
    brain: { stack: [], path: [], waitUntil: 0 }, day: 1, clock: '08:00',
  }),
  update(state) {
    const town = { ...state.game, x: walk(state.game.x) }
    const { memory, x } = town
    const plan = content<BrainFile>('baker')
    const goals = content<GoalsFile>('goals')
    const time = { tick: state.tick + plan.dayTicks / 3 }
    town.day = Math.floor(time.tick / plan.dayTicks) + 1
    town.clock = String(hourOf(time, plan.dayTicks)).padStart(2, '0') + ':00'
    const near = withinSteps({ x, y: 0 }, { x: places.baker, y: 0 }, plan.near.steps, plan.near.stepSize)
    baker.update(time, town.brain, plan, memory, town, near)
    const available = openGoals(goals, memory)
    const target = available.find(goal => Math.abs(places[goal.id as keyof typeof places] - x) <= goalReach)
    const canTalk = near && town.goal !== 'bread' && town.goal !== 'help'
    if (target || canTalk) {
      const place = target ? places[target.id as keyof typeof places] : places.baker
      const bakery = place === places.baker
      const landmark = bakery ? { thing: 'bakery', x: 218 }
        : target?.id === 'miller' ? { thing: 'mill', x: 177 }
        : target?.id === 'cat' ? { thing: 'pet', x: 420 } : { thing: 'fair', x: 625 }
      hint({ thing: landmark.thing, label: target?.words ?? 'talk', at: { x: landmark.x, y: 178 } })
    }
    if (near && wasPressed('take') && !flagOf(memory, 'unpaid')) {
      setFlag(memory, 'unpaid', true)
      setQuality(memory, 'takenOn', town.day)
      popup('stolen')
    }
    if (wasPressed('use')) {
      if (target && completeGoal(goals, memory, target.id)) {
        if (target.optional) popup('fed')
        else if (finalDone(goals, memory)) {
          town.goal = 'finished'
          town.confirmUntil = state.tick + 180
        } else if (target.id === 'bread') {
          town.goal = 'help'
          town.confirmUntil = state.tick + 180
        } else town.goal = 'festival'
      } else if (canTalk) popup(flagOf(memory, 'unpaid') ? 'memory' : town.activity)
    }
    state.game = town
    return state
  },
}
