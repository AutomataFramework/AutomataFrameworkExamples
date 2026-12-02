// What should change while the game runs is seen changing, and what should hold is seen holding: two looks 3 seconds
// apart, in real time (owner rule, 2026-12-02: previews are shot a few seconds apart; one look half a second in once
// missed a timer that never counted down).
import type { Case } from '../../cases.ts'
import { lineReads, noProblems, openOnRuken, play, withBrowser, withRoom } from '../../ruken/play.ts'
import { looksApart } from '../../screen.ts'

export const cases: Case[] = [
  {
    id: 'ruken/seen-apart',
    slice: 'ruken',
    check: 'Looked at twice, 3 seconds apart: the square a person moved has moved, and the number nobody added to holds.',
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const on = await openOnRuken(browser, 'computer', { room: room.origin })
          try {
            const { page, frame } = on
            await lineReads(frame, "You're online. 1 player here.")
            const box = await frame.locator('#game').boundingBox()
            if (box === null) throw new Error('The game is not on the screen.')
            // A person clicks the game, so its frame holds the keys, then looks, holds the left arrow a moment, looks.
            await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
            const [one, two] = await looksApart(page, () => play(frame), {
              between: async () => {
                await page.keyboard.down('ArrowLeft')
                await page.waitForTimeout(400)
                await page.keyboard.up('ArrowLeft')
              },
            })
            if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
            if (two.seen.x >= one.seen.x)
              throw new Error(`The square was at ${one.seen.x} and then ${two.seen.x}: it did not move left.`)
            if (two.seen.count !== one.seen.count)
              throw new Error(`The number went from ${one.seen.count} to ${two.seen.count} with nobody adding.`)
            if (one.shot.equals(two.shot)) throw new Error('The two pictures are the same, 3 seconds apart.')
            noProblems(on)
          } finally {
            await on.close()
          }
        }),
      ),
  },
]
