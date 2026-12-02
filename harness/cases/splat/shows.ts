// The splat spike shows a room and a walking figure, drawn as gaussian splats, on each screen. Everything is read from
// real screenshots: the room's colour covers much of the screen, the figure's orange sits where the page says the
// figure is, and, held still, the figure's limbs change between two steps a quarter cycle apart (and do not when the
// page keeps them at rest, which proves the check can fail). It also measures and prints the frame time.
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import type { Browser, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { type ProfileName, profiles } from '../../profiles.ts'
import { address, launch, serve } from '../../ready.ts'

const dist = join(import.meta.dirname, '..', '..', '..', 'spikes', 'splat', 'dist')

/** Fixed steps in a quarter of the walk cycle (0.9 s at 60 steps a second). */
const QUARTER = 13

type Box = { x: number; y: number; width: number; height: number }
type Stats = {
  frames: number
  frameMedianMs: number
  frameP95Ms: number
  cpuMedianMs: number
  cpuP95Ms: number
  sectorSplats: number
  characterSplats: number
  shown: number
  renderer: string
}
type Picture = { width: number; height: number; rgb: (x: number, y: number) => [number, number, number] }

/** Reads an 8-bit, non-interlaced RGB or RGBA PNG, as Chromium writes them. */
function decodePng(png: Buffer): Picture {
  let at = 8
  let [width, height, channels] = [0, 0, 0]
  const data: Buffer[] = []
  while (at < png.length) {
    const length = png.readUInt32BE(at)
    const type = png.toString('latin1', at + 4, at + 8)
    const body = png.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') {
      ;[width, height] = [body.readUInt32BE(0), body.readUInt32BE(4)]
      if (body[8] !== 8 || body[12] !== 0) throw new Error('The screenshot is not an 8-bit, non-interlaced PNG.')
      channels = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0
      if (channels === 0) throw new Error(`The screenshot's PNG colour type ${body[9]} is not RGB.`)
    }
    if (type === 'IDAT') data.push(body)
    at += 12 + length
  }
  const raw = inflateSync(Buffer.concat(data))
  const stride = width * channels
  const pixels = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!
    for (let i = 0; i < stride; i++) {
      const value = raw[y * (stride + 1) + 1 + i]!
      const left = i >= channels ? pixels[y * stride + i - channels]! : 0
      const up = y > 0 ? pixels[(y - 1) * stride + i]! : 0
      const upLeft = y > 0 && i >= channels ? pixels[(y - 1) * stride + i - channels]! : 0
      const guess = (): number => {
        const p = left + up - upLeft
        const [pa, pb, pc] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - upLeft)]
        return pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft
      }
      const add = [0, left, up, (left + up) >> 1, guess()][filter]
      if (add === undefined) throw new Error(`The screenshot's PNG has an unknown row filter ${filter}.`)
      pixels[y * stride + i] = (value + add) & 255
    }
  }
  return {
    width,
    height,
    rgb: (x, y) => {
      const o = y * stride + x * channels
      return [pixels[o]!, pixels[o + 1]!, pixels[o + 2]!]
    },
  }
}

/** Hue in degrees, saturation and value from 0 to 1. */
function hsv([r, g, b]: [number, number, number]): [number, number, number] {
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  if (span === 0) return [0, 0, max / 255]
  const hue = max === r ? ((g - b) / span) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4
  return [(hue * 60 + 360) % 360, span / max, max / 255]
}

/** The figure's orange (body, arms, head), after shading and blending. */
const isOrange = (rgb: [number, number, number]): boolean => {
  const [h, s, v] = hsv(rgb)
  return h >= 15 && h <= 40 && s >= 0.5 && v >= 0.35
}

/** The room's grey-blue floor and walls: bluish, dull, and brighter than the dark background. */
const isRoom = (rgb: [number, number, number]): boolean => {
  const [h, s, v] = hsv(rgb)
  return ((h >= 160 && h <= 260) || (h >= 260 && h <= 290 && s <= 0.5)) && s >= 0.12 && v >= 0.2
}

async function shot(page: Page, clip?: Box): Promise<Picture> {
  return decodePng(await page.screenshot({ scale: 'css', ...(clip ? { clip } : {}) }))
}

const splat = (page: Page) => ({
  stats: () => page.evaluate(() => (window as unknown as { __automata: { splat: { stats(): Stats } } }).__automata.splat.stats()),
  box: () => page.evaluate(() => (window as unknown as { __automata: { splat: { characterBox(): Box | null } } }).__automata.splat.characterBox()),
  step: (n: number) => page.evaluate((count) => (window as unknown as { __automata: { splat: { step(n: number): Promise<void> } } }).__automata.splat.step(count), n),
})

/** A page in the profile on `url`, once the spike says it is ready, with every console error and page error kept. */
async function open(browser: Browser, url: string, profile: ProfileName): Promise<{ page: Page; problems: string[] }> {
  const context = await browser.newContext(profiles[profile])
  const page = await context.newPage()
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  await page.goto(url)
  await page.waitForFunction(() => (window as { __automata?: { ready?: boolean } }).__automata?.ready === true, null, {
    timeout: 30_000,
  })
  return { page, problems }
}

/** The box, grown by a margin and kept on the screen. */
function clipTo(box: Box, width: number, height: number, margin = 8): Box {
  const x = Math.max(0, Math.floor(box.x - margin))
  const y = Math.max(0, Math.floor(box.y - margin))
  return {
    x,
    y,
    width: Math.min(width, Math.ceil(box.x + box.width + margin)) - x,
    height: Math.min(height, Math.ceil(box.y + box.height + margin)) - y,
  }
}

/** How many pixels are orange in one picture and not the other. */
function orangeChange(a: Picture, b: Picture): number {
  let changed = 0
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (isOrange(a.rgb(x, y)) !== isOrange(b.rgb(x, y))) changed++
  return changed
}

/** Holds the page, steps it, and returns how many orange pixels in the figure's box change over a quarter cycle. */
async function heldChange(browser: Browser, origin: string, profile: ProfileName, query: string): Promise<{ change: number; problems: string[] }> {
  const { page, problems } = await open(browser, `${origin}/?${query}`, profile)
  try {
    const s = splat(page)
    await s.step(QUARTER)
    const first = await s.box()
    if (first === null) throw new Error(`Held (${query}), the figure is not on the screen.`)
    const { width, height } = profiles[profile].viewport
    const before = await shot(page, clipTo(first, width, height))
    await s.step(QUARTER)
    const after = await shot(page, clipTo(first, width, height))
    return { change: orangeChange(before, after), problems }
  } finally {
    await page.context().close()
  }
}

const shows = (profile: ProfileName): Case => ({
  id: `splat/shows-on-${profile}`,
  slice: 'splat',
  check: `On a ${profile}, a room and a little figure show as splats, the figure's limbs move, and the frame time is measured.`,
  kind: 'node',
  async run() {
    const server = await serve(dist).catch(() => null)
    if (server === null) throw new Error('spikes/splat/dist could not be served. Run pnpm build:splat first.')
    const browser = await launch()
    try {
      const origin = address(server)
      const { page, problems } = await open(browser, `${origin}/`, profile)
      try {
        const s = splat(page)
        await page.waitForFunction(
          () => ((window as unknown as { __automata: { splat: { stats(): Stats } } }).__automata.splat.stats().frames >= 120),
          null,
          { timeout: 60_000, polling: 500 },
        ).catch(async () => {
          throw new Error(`The page drew only ${(await s.stats()).frames} frames in 60 s; it needs 120.`)
        })
        const stats = await s.stats()
        const total = stats.sectorSplats + stats.characterSplats
        console.log(
          `  ${profile}: ${stats.renderer}, ${stats.sectorSplats} room + ${stats.characterSplats} figure splats (${stats.shown} shown), ` +
            `frame ${stats.frameMedianMs.toFixed(1)} ms median, ${stats.frameP95Ms.toFixed(1)} ms 95th; ` +
            `projection, sort and writes ${stats.cpuMedianMs.toFixed(2)} ms median, ${stats.cpuP95Ms.toFixed(2)} ms 95th, over ${stats.frames} frames`,
        )
        if (total < 6000 || total > 9000) throw new Error(`The page has ${total} splats; the target is 6,000 to 9,000.`)
        const canvas = await page.evaluate(() => {
          const box = document.querySelector('canvas')!.getBoundingClientRect()
          return { width: box.width, height: box.height }
        })
        const { width, height } = profiles[profile].viewport
        if (canvas.width !== width || canvas.height !== height)
          throw new Error(`The picture is ${canvas.width} x ${canvas.height}; the screen is ${width} x ${height}.`)
        const box = await s.box()
        const screen = await shot(page)
        let room = 0
        for (let y = 0; y < screen.height; y++) for (let x = 0; x < screen.width; x++) if (isRoom(screen.rgb(x, y))) room++
        const share = room / (screen.width * screen.height)
        if (share < 0.15) throw new Error(`The room covers ${(share * 100).toFixed(1)}% of the screen; it should cover at least 15%.`)
        if (box === null) throw new Error('The figure is not on the screen.')
        const near = await shot(page, clipTo(box, width, height, 24))
        let orange = 0
        for (let y = 0; y < near.height; y++) for (let x = 0; x < near.width; x++) if (isOrange(near.rgb(x, y))) orange++
        if (orange < 20) throw new Error(`Only ${orange} orange pixels are where the figure should be; it should show at least 20.`)
        if (problems.length > 0) throw new Error(`The page reported problems: ${problems.join(' | ')}`)
      } finally {
        await page.context().close()
      }
      const walking = await heldChange(browser, origin, profile, 'hold')
      const still = await heldChange(browser, origin, profile, 'hold&still-limbs')
      console.log(`  ${profile}: held, ${walking.change} orange pixels change over a quarter step; ${still.change} with the limbs at rest`)
      if (walking.change < 50) throw new Error(`Only ${walking.change} of the figure's orange pixels changed over a quarter step; its limbs are not moving.`)
      if (still.change > 5) throw new Error(`With its limbs at rest, ${still.change} of the figure's pixels still changed, so the walk check proves nothing.`)
      const heldProblems = [...walking.problems, ...still.problems]
      if (heldProblems.length > 0) throw new Error(`The held page reported problems: ${heldProblems.join(' | ')}`)
    } finally {
      await browser.close()
      server.close()
    }
  },
})

export const cases: Case[] = [shows('phone'), shows('tablet'), shows('computer')]
