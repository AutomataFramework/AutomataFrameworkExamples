// The number is kept in the browser across a new pass to the same game, and kept apart from another game that shares
// the games host (as every Ruken game does until the games domain exists).
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Case } from '../../cases.ts'
import { startStandIn } from '../../ruken/stand-in.ts'
import { BUILT, GAME, PASSES, addByClicks, countReads, noProblems, openOnRuken, withBrowser, withRoom } from '../../ruken/play.ts'

const OTHER = 'othergame1'

export const cases: Case[] = [
  {
    id: 'ruken/keeps-save-across-pass',
    slice: 'ruken',
    check: 'After adding three, the same game opened with a new pass still shows 3.',
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const first = await openOnRuken(browser, 'computer', { room: room.origin })
          try {
            await addByClicks(first.frame, 3)
            const second = await openOnRuken(browser, 'computer', {
              room: room.origin,
              pass: PASSES[1],
              standIn: first.standIn,
              context: first.context,
            })
            await countReads(second.frame, 3)
            noProblems(second)
            await second.close()
            noProblems(first)
          } finally {
            await first.close()
          }
        }),
      ),
  },
  {
    id: 'ruken/save-kept-apart-by-game',
    slice: 'ruken',
    check: "Another game on the same games host does not see this game's number.",
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const other = mkdtempSync(join(tmpdir(), 'other-game-'))
          cpSync(BUILT, other, { recursive: true })
          const manifest = JSON.parse(readFileSync(join(other, 'automata.json'), 'utf8')) as { id: string }
          writeFileSync(join(other, 'automata.json'), JSON.stringify({ ...manifest, id: 'other-game' }))
          const standIn = await startStandIn({
            folders: { [GAME]: BUILT, [OTHER]: other },
            passes: PASSES,
            connect: ` ${room.origin} ${room.origin.replace(/^http/, 'ws')}`,
          })
          try {
            const first = await openOnRuken(browser, 'computer', { room: room.origin, standIn })
            try {
              await addByClicks(first.frame, 3)
              const second = await openOnRuken(browser, 'computer', { room: room.origin, game: OTHER, standIn, context: first.context })
              await countReads(second.frame, 0)
              noProblems(second)
              noProblems(first)
            } finally {
              await first.close()
            }
          } finally {
            await standIn.close()
          }
        }),
      ),
  },
]
