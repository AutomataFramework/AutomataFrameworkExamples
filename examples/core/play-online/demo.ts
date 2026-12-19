import type { RoomListener, RoomPort } from '@automataframework/rooms/protocol'

type Rooms = typeof import('@automataframework/rooms/same-browser')
type Delay = 0 | 100 | 250
type Control = { delayMs?: Delay; cut?: boolean; breakMatch?: true }

// Keep earlier packets ahead of later ones even when the delay is turned down.
function queue(delay: () => number) {
  const pending: { due: number; deliver: () => void }[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  function flush() {
    while (pending.length) {
      const wait = pending[0]!.due - performance.now()
      if (wait > 0) {
        timer = setTimeout(flush, Math.ceil(wait))
        return
      }
      pending.shift()!.deliver()
    }
  }
  return {
    push(deliver: () => void) {
      pending.push({ due: performance.now() + delay() / 2, deliver })
      if (pending.length === 1) flush()
    },
    clear() {
      clearTimeout(timer)
      pending.length = 0
    },
  }
}

export function line(connect: Rooms['sameBrowser'], channel: string) {
  let delayMs: Delay = 0
  let cut = false
  let disconnect: (() => void) | undefined
  function sameBrowser(listener: RoomListener): RoomPort {
    if (cut) throw new Error('Line is cut')
    const incoming = queue(() => delayMs)
    const outgoing = queue(() => delayMs)
    const port = connect({
      receive: (message) => incoming.push(() => listener.receive(message)),
      closed: lost,
    }, channel)
    function close() {
      if (disconnect !== lost) return
      disconnect = undefined
      incoming.clear()
      outgoing.clear()
      port.close()
    }
    function lost() {
      close()
      listener.closed()
    }
    disconnect = lost
    return { send: (message) => outgoing.push(() => port.send(message)), close }
  }
  return {
    sameBrowser,
    get delayMs() { return delayMs },
    get cut() { return cut },
    change(next: Control) {
      if (next.delayMs === 0 || next.delayMs === 100 || next.delayMs === 250) delayMs = next.delayMs
      if (typeof next.cut === 'boolean') cut = next.cut
      if (cut) disconnect?.()
    },
  }
}

// Without Web Locks, an existing host answers a new tab. Simultaneous candidates elect the lowest id.
function elect(bus: BroadcastChannel, host: () => void): void {
  const candidate = crypto.randomUUID()
  let chosen = candidate
  let hosting = false
  bus.addEventListener('message', ({ data }) => {
    if (data?.host) chosen = data.host
    if (!data?.candidate) return
    if (hosting) bus.postMessage({ host: candidate })
    else if (data.candidate < chosen) chosen = data.candidate
    else if (candidate < data.candidate) bus.postMessage({ candidate })
  })
  bus.postMessage({ candidate })
  setTimeout(() => {
    if (chosen === candidate) {
      hosting = true
      host()
    }
  }, 150)
}

// Two frames started together share the shell's crash-recovery marker until the press-to-start cover appears.
// Let the next frame load as soon as that marker is clear, without waiting for a player to press.
function startupTurn() {
  const turn = Promise.withResolvers<void>()
  void navigator.locks.request('automata-play-online-start', async () => {
    turn.resolve()
    await new Promise<void>((done) => {
      const cover = new MutationObserver(() => {
        if (document.querySelector('.automata-press-to-start')) release()
      })
      const timeout = setTimeout(release, 15_000)
      function release() {
        cover.disconnect()
        clearTimeout(timeout)
        done()
      }
      cover.observe(document.body, { childList: true, subtree: true })
    })
  }).catch(turn.reject)
  return turn.promise
}

export async function installDemo() {
  const options = new URLSearchParams(location.search)
  const channel = options.get('channel') || 'automata-play-online'
  const bus = new BroadcastChannel(channel + ':control')
  const loaders = (globalThis as typeof globalThis & { __automataRooms: { demo(): Promise<Rooms> } }).__automataRooms
  const rooms = await loaders.demo()
  const link = line(rooms.sameBrowser, channel)
  loaders.demo = async () => ({ ...rooms, sameBrowser: link.sameBrowser })

  const host = () => {
    const stop = rooms.hostSameBrowser(channel)
    window.addEventListener('pagehide', stop, { once: true })
  }
  if (options.get('window') === '1') host()
  else if (options.get('window') !== '2') {
    if (navigator.locks) {
      void navigator.locks.request('automata-play-online-host:' + channel, { ifAvailable: true }, (lock) => {
        if (!lock) return
        host()
        return new Promise<void>((release) => window.addEventListener('pagehide', () => release(), { once: true }))
      })
    } else elect(bus, host)
  }

  const changes = new EventTarget()
  function change(next: Control, broadcast = true): void {
    link.change(next)
    if (broadcast && next.delayMs !== undefined) bus.postMessage({ delayMs: link.delayMs })
    if (next.breakMatch === true)
      (window as Window & { __automata?: { online?: { nudge(): void } } }).__automata?.online?.nudge()
    changes.dispatchEvent(new Event('change'))
  }
  bus.addEventListener('message', ({ data }) => {
    if (data?.ask) bus.postMessage({ delayMs: link.delayMs })
    if (data?.delayMs !== undefined) change({ delayMs: data.delayMs }, false)
  })
  bus.postMessage({ ask: true })
  window.addEventListener('message', (event) => {
    if (event.source === window.parent && event.data?.type === 'automata-online-demo') change(event.data)
  })
  if (navigator.locks) await startupTurn()
  return { link, change, changes, embed: options.get('embed') === '1' }
}
