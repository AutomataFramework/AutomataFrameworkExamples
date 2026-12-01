import { describe, expect, test } from 'bun:test'
import { type FlyMachine, allStopped, machineProblems } from '../../scripts/check-fly-room.ts'

const machine = (change: (m: FlyMachine) => void = () => {}, state = 'stopped'): FlyMachine => {
  const m: FlyMachine = {
    id: 'm1',
    state,
    region: 'ord',
    config: {
      guest: { cpu_kind: 'shared', cpus: 1, memory_mb: 256 },
      services: [{ autostop: 'stop', autostart: true, min_machines_running: 0 }],
    },
  }
  change(m)
  return m
}

describe('the room server on Fly', () => {
  test('one smallest machine that stops when idle passes', () => {
    expect(machineProblems([machine()])).toEqual([])
    expect(machineProblems([machine((m) => (m.config.services![0]!.autostop = true))])).toEqual([])
    expect(machineProblems([machine((m) => delete m.config.services![0]!.min_machines_running)])).toEqual([])
  })

  test('each way it can cost more fails with its own words', () => {
    expect(machineProblems([machine(), machine((m) => (m.id = 'm2'))])).toEqual([
      'The app has 2 machines. It should have 1.',
    ])
    expect(machineProblems([])).toEqual(['The app has 0 machines. It should have 1.'])
    expect(machineProblems([machine((m) => (m.config.guest!.memory_mb = 512))])).toEqual([
      'm1 has 512 MB of memory, not 256.',
    ])
    expect(machineProblems([machine((m) => (m.config.guest!.cpu_kind = 'performance'))])).toEqual([
      'm1 has a performance CPU, not a shared one.',
    ])
    expect(machineProblems([machine((m) => (m.config.guest!.cpus = 2))])).toEqual(['m1 has 2 CPUs, not 1.'])
    expect(machineProblems([machine((m) => (m.config.services![0]!.autostop = 'off'))])).toEqual([
      'm1 does not stop when nobody is connected.',
    ])
    expect(machineProblems([machine((m) => (m.config.services![0]!.autostop = false))])).toEqual([
      'm1 does not stop when nobody is connected.',
    ])
    expect(machineProblems([machine((m) => (m.config.services![0]!.autostart = false))])).toEqual([
      'm1 does not start when someone connects.',
    ])
    expect(machineProblems([machine((m) => (m.config.services![0]!.min_machines_running = 1))])).toEqual([
      'm1 keeps 1 machine running even when idle.',
    ])
  })

  test('all stopped only when every machine is stopped', () => {
    expect(allStopped([machine(), machine()])).toBe(true)
    expect(allStopped([machine(), machine(undefined, 'started')])).toBe(false)
    expect(allStopped([machine(undefined, 'suspended')])).toBe(false)
  })
})
