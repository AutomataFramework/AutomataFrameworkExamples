// The splat spike's page: the room and the walking figure, drawn by PixiJS 8 directly (WebGPU first, WebGL if not).
// `?hold` keeps the camera still and the figure on the spot, and moves the clock only through `__automata.splat.step`;
// `?hold&still-limbs` also keeps the limbs at rest, so a test can prove its own walk check fails without the walk.
import { Application } from 'pixi.js'
import { SplatLayer } from './src/draw.ts'
import { type Box2, STEP, Scene } from './src/scene.ts'

/** At most this many fixed steps after one late frame, so a stall never turns into a burst. */
const MAX_STEPS = 6

/** How many recent frames the stats keep. */
const KEPT = 600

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

declare global {
  interface Window {
    __automata?: {
      ready: boolean
      splat?: { stats(): Stats; characterBox(): Box2 | null; step(count: number): Promise<void> }
    }
  }
}

const search = new URLSearchParams(location.search)
const held = search.has('hold')
const scene = new Scene({ held, stillLimbs: held && search.has('still-limbs') })

const app = new Application()
await app.init({
  preference: 'webgpu',
  resizeTo: window,
  background: 0x101422,
  antialias: false,
  resolution: devicePixelRatio,
  autoDensity: true,
  autoStart: !held,
  sharedTicker: false,
})
document.getElementById('field')!.append(app.canvas)
const layer = new SplatLayer(app.stage, scene)

const frameTimes: number[] = []
const cpuTimes: number[] = []
let frames = 0
const keep = (list: number[], value: number): void => {
  list.push(value)
  if (list.length > KEPT) list.shift()
}
const at = (list: number[], share: number): number => {
  const sorted = list.toSorted((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0
}

/** Projects, sorts and writes the particles, timing the CPU's part. */
function prepare(): void {
  const started = performance.now()
  scene.frame(app.screen.width, app.screen.height)
  layer.write(app.screen.width, app.screen.height)
  keep(cpuTimes, performance.now() - started)
  frames++
}

const nextFrame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()))

if (held) {
  app.ticker.stop()
  prepare()
  app.render()
} else {
  let owed = 0
  app.ticker.add((ticker) => {
    // elapsedMS is the real gap; deltaMS is capped at 100 ms, which would hide slow frames.
    keep(frameTimes, ticker.elapsedMS)
    owed += ticker.deltaMS / 1000
    const steps = Math.min(MAX_STEPS, Math.floor(owed / STEP))
    owed = steps === MAX_STEPS ? 0 : owed - steps * STEP
    scene.update(steps)
    prepare()
  }, undefined, 1)
}

await nextFrame()
window.__automata = {
  ready: true,
  splat: {
    stats: () => ({
      frames,
      frameMedianMs: at(frameTimes, 0.5),
      frameP95Ms: at(frameTimes, 0.95),
      cpuMedianMs: at(cpuTimes, 0.5),
      cpuP95Ms: at(cpuTimes, 0.95),
      sectorSplats: scene.sectorCount,
      characterSplats: scene.characterCount,
      shown: scene.shown,
      renderer: app.renderer.name,
    }),
    characterBox: () => scene.characterBox(),
    async step(count) {
      scene.update(count)
      prepare()
      app.render()
      await nextFrame()
      await nextFrame()
    },
  },
}
