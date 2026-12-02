// The framework pieces the spike's tests use, from the version this spike is pinned to (its package.json). The tests
// live under `tests/`, where a bare import would reach the newer framework the examples use, which runs a game
// differently. The game itself never imports this file, so its build is unchanged.
export { createSaves, newState, step } from '@automataframework/core'
export type { Inputs, KeyValue } from '@automataframework/core'
