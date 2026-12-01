// The test game opens on Ruken's stand-in on each screen: drawn, online, nothing wrong, no service worker, and its
// words and buttons laid out so none covers another.
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { lineReads, noProblems, openOnRuken, withBrowser, withRoom } from '../../ruken/play.ts'

type Box = { name: string; x: number; y: number; width: number; height: number }

const overlap = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

const loads = (profile: ProfileName): Case => ({
  id: `ruken/loads-on-${profile}`,
  slice: 'ruken',
  check: `On a ${profile}, the game opens on Ruken, says it is online, and nothing on its screen covers anything else.`,
  kind: 'node',
  run: () =>
    withRoom((room) =>
      withBrowser(async (browser) => {
        const on = await openOnRuken(browser, profile, { room: room.origin })
        try {
          await lineReads(on.frame, "You're online. 1 player here.")
          const workers = await on.frame.evaluate(async () =>
            navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0,
          )
          if (workers !== 0) throw new Error(`${workers} service workers are registered; Ruken allows none.`)
          const boxes = await on.frame.evaluate(() =>
            ['room-line', 'retry', 'game', 'count', 'add'].flatMap((id) => {
              const element = document.getElementById(id)
              if (element === null || element.hidden) return []
              const box = element.getBoundingClientRect()
              return [{ name: id, x: box.x, y: box.y, width: box.width, height: box.height }]
            }),
          )
          if (boxes.length < 4) throw new Error(`Only ${boxes.map((b) => b.name).join(', ')} are on the screen.`)
          for (const [i, a] of boxes.entries())
            for (const b of boxes.slice(i + 1)) if (overlap(a, b)) throw new Error(`${a.name} covers ${b.name}.`)
          const add = boxes.find((b) => b.name === 'add')
          if (add === undefined || add.height < 48) throw new Error(`The add button is ${add?.height ?? 0} pixels high, under 48.`)
          noProblems(on)
        } finally {
          await on.close()
        }
      }),
    ),
})

export const cases: Case[] = [loads('phone'), loads('tablet'), loads('computer')]
