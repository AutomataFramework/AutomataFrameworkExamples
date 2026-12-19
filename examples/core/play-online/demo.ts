import type { RoomListener, RoomPort } from '@automataframework/rooms/protocol'

type Rooms = typeof import('@automataframework/rooms/same-browser')
type Delay = 0 | 100 | 250
type Control = { delayMs?: Delay; cut?: boolean; breakMatch?: true }

function isDelay(value: unknown): value is Delay {
  return value === 0 || value === 100 || value === 250
}

// Keep earlier packets ahead of later ones even when the delay is turned down.
function queue(delay: () => number) {
  const pending: { due: number; deliver: () => void }[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  function flush() {
    timer = undefined
    while (pending.length) {
      const wait = pending[0]!.due - performance.now()
      if (wait > 0) {
        clearTimeout(timer)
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
  const disconnects = new Set<() => void>()
  function sameBrowser(listener: RoomListener): RoomPort {
    if (cut) throw new Error('Line is cut')
    const incoming = queue(() => delayMs)
    const outgoing = queue(() => delayMs)
    let closed = false
    let port: RoomPort | undefined
    function close() {
      if (closed) return
      closed = true
      disconnects.delete(lost)
      incoming.clear()
      outgoing.clear()
      port?.close()
    }
    function lost() {
      if (closed) return
      close()
      listener.closed()
    }
    port = connect({
      receive(message) {
        if (closed) return
        incoming.push(() => {
          if (closed) return
          listener.receive(message)
        })
      },
      closed: lost,
    }, channel)
    // The transport can report loss before connect returns its port.
    if (closed) port.close()
    else disconnects.add(lost)
    return {
      send(message) {
        if (closed) return
        outgoing.push(() => {
          if (closed) return
          port.send(message)
        })
      },
      close,
    }
  }
  return {
    sameBrowser,
    get delayMs() { return delayMs },
    get cut() { return cut },
    change(next: Control) {
      if (isDelay(next.delayMs)) delayMs = next.delayMs
      if (typeof next.cut === 'boolean') cut = next.cut
      if (cut) {
        const active = [...disconnects]
        for (const disconnect of active) disconnect()
      }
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
  const windowId = options.get('window') ?? ''
  const channel = options.get('channel') || 'automata-play-online'
  const bus = new BroadcastChannel(channel + ':control')
  window.addEventListener('pagehide', () => bus.close(), { once: true })
  const loaders = (globalThis as typeof globalThis & { __automataRooms: { demo(): Promise<Rooms> } }).__automataRooms
  const rooms = await loaders.demo()
  const link = line(rooms.sameBrowser, channel)
  loaders.demo = async () => ({ ...rooms, sameBrowser: link.sameBrowser })

  const host = () => {
    const stop = rooms.hostSameBrowser(channel)
    window.addEventListener('pagehide', stop, { once: true })
  }
  if (windowId === '1') host()
  else if (windowId !== '2') {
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
    if (broadcast && next.cut !== undefined && windowId === '2') bus.postMessage({ target: '2', cut: link.cut })
    if (next.breakMatch === true)
      (window as Window & { __automata?: { online?: { nudge(): void } } }).__automata?.online?.nudge()
    changes.dispatchEvent(new Event('change'))
  }
  bus.addEventListener('message', ({ data }) => {
    if (data?.ask === true)
      bus.postMessage({ delayMs: link.delayMs, ...(windowId === '2' ? { target: '2', cut: link.cut } : {}) })
    if (isDelay(data?.delayMs)) change({ delayMs: data.delayMs }, false)
    if (data?.target !== undefined && data.target !== windowId) return
    if (typeof data?.cut === 'boolean') change({ cut: data.cut }, false)
    if (data?.breakMatch === true) change({ breakMatch: true }, false)
  })
  bus.postMessage({ ask: true })
  window.addEventListener('message', (event) => {
    if (event.source === window.parent && event.data?.type === 'automata-online-demo') change(event.data)
  })
  if (navigator.locks) await startupTurn()
  return { link, change, changes, embed: options.get('embed') === '1' }
}

export function openControls(channel: string) {
  const bus = new BroadcastChannel(channel + ':control')
  const changes = new EventTarget()
  const link: { delayMs: Delay; cut: boolean } = { delayMs: 0, cut: false }
  function refresh() {
    changes.dispatchEvent(new Event('change'))
  }
  bus.addEventListener('message', ({ data }) => {
    const hasDelay = isDelay(data?.delayMs)
    const hasCut = typeof data?.cut === 'boolean' && (data.target === undefined || data.target === '2')
    if (!hasDelay && !hasCut) return
    if (hasDelay) link.delayMs = data.delayMs
    if (hasCut) link.cut = data.cut
    refresh()
  })
  bus.postMessage({ ask: true })
  function close() {
    window.removeEventListener('pagehide', close)
    bus.close()
  }
  window.addEventListener('pagehide', close, { once: true })
  return {
    link, changes, close,
    setDelay(delayMs: Delay) {
      link.delayMs = delayMs
      refresh()
      bus.postMessage({ delayMs })
    },
    toggleCut() {
      link.cut = !link.cut
      refresh()
      bus.postMessage({ target: '2', cut: link.cut })
    },
    breakMatch() {
      bus.postMessage({ target: '2', breakMatch: true })
    },
  }
}
