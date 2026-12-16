import { set } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { game as rules } from './game.ts'
import { openPage } from './page.ts'
import { drawPicture } from './picture.ts'

// Little helpers: a square walks to a chest, holds Use to open it, catches the star that pops out, dashes, and loses a
// heart at the spike, with a clock counting down. The rules are `game.ts`, which runs in plain Node; the picture is
// `picture.ts`; the line under the game, what the square is doing now, is `page.ts`. Each of the framework's game
// helpers is used once, where a game would write it by hand (README).
const { game: root, doingNow } = openPage()
const game = { ...rules, systems: { ...rules.systems, draw: [set('picture', [drawPicture]), doingNow] } }
startGame(game, { root })
