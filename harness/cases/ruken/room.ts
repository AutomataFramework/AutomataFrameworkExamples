// The online room through Ruken's frame: two players see each other, and a game that cannot reach the room plays
// alone until "Try again" finds it.
import type { Case } from '../../cases.ts'
import {
  freePort,
  holdUntilMoved,
  lineReads,
  noProblems,
  openOnRuken,
  startRoom,
  withBrowser,
  withRoom,
} from '../../ruken/play.ts'

const ALONE = "Can't reach other players. Playing alone."

export const cases: Case[] = [
  {
    id: 'ruken/two-players-see-each-other',
    slice: 'ruken',
    check: 'Two players in the room both read "2 players here", and one sees the other move.',
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const one = await openOnRuken(browser, 'computer', { room: room.origin })
          try {
            const two = await openOnRuken(browser, 'phone', { room: room.origin })
            try {
              await lineReads(one.frame, "You're online. 2 players here.")
              await lineReads(two.frame, "You're online. 2 players here.")
              const field = await (await one.frame.waitForSelector('#game')).boundingBox()
              await one.page.mouse.click(field!.x + field!.width / 2, field!.y + field!.height / 2)
              const { to } = await holdUntilMoved(one.page, one.frame, 'ArrowRight', 'x', 1)
              await two.frame
                .waitForFunction(
                  (x) => (window as unknown as { __room(): { others: { x: number }[] } }).__room().others[0]?.x === x,
                  to.x,
                  { timeout: 2000 },
                )
                .catch(() => {
                  throw new Error(`The second player did not see the first move to x ${to.x} within 2 seconds.`)
                })
              noProblems(one)
              noProblems(two)
            } finally {
              await two.close()
            }
          } finally {
            await one.close()
          }
        }),
      ),
  },
  {
    id: 'ruken/alone-then-try-again',
    slice: 'ruken',
    check: 'With no room the game says it is playing alone and still plays; "Try again" finds the room once it is back.',
    kind: 'node',
    run: () =>
      withBrowser(async (browser) => {
        const port = await freePort()
        const origin = `http://127.0.0.1:${port}`
        const on = await openOnRuken(browser, 'computer', { room: origin })
        let room: Awaited<ReturnType<typeof startRoom>> | undefined
        try {
          const { page, frame } = on
          await lineReads(frame, ALONE)
          const field = await (await frame.waitForSelector('#game')).boundingBox()
          await page.mouse.click(field!.x + field!.width / 2, field!.y + field!.height / 2)
          await holdUntilMoved(page, frame, 'ArrowRight', 'x', 1)
          room = await startRoom(port)
          await frame.click('#retry')
          await lineReads(frame, "You're online. 1 player here.")
          await room.close()
          room = undefined
          await lineReads(frame, ALONE)
          // A refused connection is a console error by design here, so only page errors and refusals count.
          const wrong = on.problems.filter((p) => !p.startsWith('Console error') && !/answered \d+\.$/.test(p))
          if (wrong.length > 0) throw new Error(`Something went wrong on the page:\n  ${wrong.join('\n  ')}`)
        } finally {
          await room?.close()
          await on.close()
        }
      }),
  },
]
