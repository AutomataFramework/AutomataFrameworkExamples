import {
  type Game, type Life, type RuleMemory, type RulesFile, content, createLife, createRuleManager,
  createRuleMemory, registerLifeActions, updateLife, wasPressed,
} from '@automataframework/core'

const rules = createRuleManager<Life>()
rules.registerTrigger('small')
rules.registerTrigger('big')
registerLifeActions(rules, event => event.subject!)
let registered = false

export type Yard = { life: Life; rules: RuleMemory; points: number }
export const game: Game<Yard> = {
  init() {
    if (!registered) rules.addRules(content<RulesFile>('rules'))
    registered = true
    return { points: 4, life: createLife(4, { level: 'yard', position2D: { x: 230, y: 232 } }), rules: createRuleMemory() }
  },
  update(state) {
    const yard = state.game
    updateLife(state, yard.life)
    for (const action of ['small', 'big']) {
      if (wasPressed(action)) rules.fire(yard.rules, action, { tick: state.tick, subject: yard.life })
    }
    state.game = { ...yard }
    return state
  },
}
