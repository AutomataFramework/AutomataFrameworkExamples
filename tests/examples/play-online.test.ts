import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'bun:test'
import { createContext, loadGame } from '@automataframework/core'
import type { RoomListener } from '@automataframework/rooms/protocol'
import { shellKinds } from '@automataframework/shell/kinds'
import { line } from '../../examples/core/play-online/demo.ts'
import { missingLetters, wordsOf } from './letters.ts'

const example = join(import.meta.dirname, '../../examples/core/play-online')
const read = async (path: string) => readFileSync(join(example, 'public', path), 'utf8')

test('Play online starts in the menu and uses only the same-browser relay', async () => {
  expect(await loadGame(read, createContext(), { kinds: shellKinds })).toMatchObject({ ok: true })
  const manifest = JSON.parse(await read('automata.json'))
  expect(manifest).toMatchObject({ id: 'play-online', name: 'Play online', start: 'menu', size: [640, 360], languages: ['en', 'es'] })
  expect(manifest.content).toContainEqual({ id: 'online', kind: 'online', path: 'config/online.json' })
  expect(JSON.parse(await read('config/online.json'))).toEqual({
    format: 1, id: 'online', kind: 'online', sameBrowser: true, channel: 'automata-play-online',
  })
  expect(JSON.parse(await read('screens/flow.json'))).toMatchObject({
    players: { least: 2, most: 4 }, screens: { join: { on: { start: 'play', back: 'menu' } } },
  })
})

test('both languages have the same words and use the shell’s Latin letters', () => {
  const latin = new Set(Array.from({ length: 256 }, (_, index) => String.fromCharCode(index)))
  const names = ['boost', 'breakMatch', 'cutLine', 'gameName', 'gotStar', 'howTo', 'move', 'none', 'slowLine', 'stars']
  for (const language of ['en', 'es']) {
    const words = wordsOf(example, language)
    expect(Object.keys(words).filter((key) => key !== '$schema').sort()).toEqual(names)
    expect(missingLetters(words, latin)).toEqual([])
    for (const key of names) expect(words[key]?.trim()).toBeTruthy()
  }
})

function setup() {
  const seen: string[] = []
  let peer: RoomListener
  const link = line((listener, channel) => {
    expect(channel).toBe('example')
    peer = listener
    return { send: (message) => seen.push(message.type), close: () => seen.push('close') }
  }, 'example')
  const open = () => link.sameBrowser({ receive: (message) => seen.push(message.type), closed: () => seen.push('closed') })
  const port = open()
  const receive = (ended = false) => peer.receive(ended
    ? { type: 'ended', why: 'onlineTooFew' }
    : { type: 'refused', why: 'onlineNoRoom' })
  return { seen, link, port, receive, open }
}

test('reducing the delay never overtakes a queued packet in either direction', async () => {
  const { link, port, receive, seen } = setup()
  link.change({ delayMs: 100 })
  port.send({ type: 'ready' })
  receive()
  link.change({ delayMs: 0 })
  port.send({ type: 'leave' })
  receive(true)
  expect(seen).toEqual([])
  await Bun.sleep(80)
  expect(seen.filter((name) => ['ready', 'leave'].includes(name))).toEqual(['ready', 'leave'])
  expect(seen.filter((name) => ['refused', 'ended'].includes(name))).toEqual(['refused', 'ended'])
  port.close()
})

test('a cut closes immediately, cancels pending packets and blocks retries until restored', async () => {
  const { link, port, receive, seen, open } = setup()
  link.change({ delayMs: 250 })
  receive()
  port.send({ type: 'ready' })
  link.change({ cut: true })
  expect(seen).toEqual(['close', 'closed'])
  expect(open).toThrow('Line is cut')
  link.change({ cut: false, delayMs: 0 })
  const replacement = open()
  replacement.send({ type: 'join', code: 'ABCD', token: 'return' })
  await Bun.sleep(150)
  expect(seen).toEqual(['close', 'closed', 'join'])
  replacement.close()
})
