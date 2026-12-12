import { checkBindings } from './bindings.ts'
import { loadScene, RegionStream, validateManifest } from '@automataframework/splat'
import { render3d } from '@automataframework/splat/browser'
import { CUES, LivePair, World, keyCloud, nativeLines, skinCloud, solvePose } from '@portable-scene/player'
import { Crowd, footShadow } from './crowd.mjs'
import { camera, display, focusPlate, impacts, shade, silhouette } from './effects.ts'
import { Sound, language, translate } from './sound.ts'
import { advance, createRun, step } from './street.ts'

/** @import { Draw3d } from '@automataframework/splat/browser' */
/** @import { BakedActor, Cloud, Rig } from '@portable-scene/player' */
const canvas = /** @type {HTMLCanvasElement} */ (document.querySelector('canvas'))
const caption = /** @type {HTMLElement} */ (document.querySelector('#caption'))
const reduced = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce)')
const controller = new AbortController()
document.documentElement.lang = language
document.title = translate('The key', 'La llave')
canvas.setAttribute('aria-label', document.title)

/** @param {string} file @param {AbortSignal} [signal] */
async function bytes(file, signal = controller.signal) {
  const response = await fetch(file, { signal })
  if (!response.ok) throw Error(file + ' returned ' + response.status)
  return new Uint8Array(await response.arrayBuffer())
}

/** @param {string} file */
async function descriptor(file) {
  return JSON.parse(new TextDecoder().decode(await bytes(file)))
}

/** @param {string} root @param {number} count */
async function company(root, count) {
  const [behavior, manifest] = await Promise.all([
    descriptor(root + '/behavior.json'), bytes(root + '/manifest.json'),
  ])
  if (behavior.version !== '1.0' || behavior.hz !== 60 || behavior.player !== '1.0.0' ||
    behavior.actors?.length !== count || behavior.palette?.length !== 64) throw Error('Incompatible actor data')
  const resources = await loadScene(manifest, (file) => bytes(root + '/' + file))
  checkBindings(behavior.actors, resources.manifest.resources)
  /** @type {BakedActor[]} */
  const models = behavior.actors.map(/** @param {{resource:string, rig:Rig}} actor */ (actor) => {
    const cloud = resources.clouds.get(actor.resource)
    if (!cloud) throw Error('Missing actor ' + actor.resource)
    return { rig: actor.rig, cloud }
  })
  return { models, behavior }
}

async function play() {
  const [{ behavior, models }, block, worldManifest] = await Promise.all([
    company('./pair', 2), descriptor('./block/world.json'), bytes('./block/manifest.json'),
  ])
  const manifest = validateManifest(worldManifest)
  const world = new World(block)
  const stream = new RegionStream(manifest, {
    read: (file, signal) => bytes('./block/' + file, signal),
    revision: () => world.revision,
    budget: { cpu: 16 << 20, gpu: 12 << 20, inFlight: 4 << 20 },
  })
  controller.signal.addEventListener('abort', () => stream.dispose())
  const street = manifest.regions.filter((region) =>
    !['courtyard', 'rear', 'backshops', 'landing'].includes(region.id)).map((region) => region.id)
  const [extras, regions] = await Promise.all([
    behavior.extras ? company('./extras', 10) : undefined,
    Promise.all(street.map((id) => stream.request(id, { pin: true, signal: controller.signal }))),
  ])
  const clouds = new Map(regions.flatMap((region) => [...region.clouds]))
  const pair = new LivePair(models[0], models[1], {
    auto: true, speech: behavior.speech, playerPosition: [-5.36, 0, .64], giverPosition: [-2.68, 0, 3.15], exitTarget: [-2.02, 3.1, 6.53],
  })
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]
  const run = createRun(seed)
  const crowd = new Crowd(models, behavior.palette, extras?.models, run.castSeed)
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw Error('Cannot draw on canvas')
  const sound = new Sound(/** @type {HTMLButtonElement} */ (document.querySelector('button')), CUES)
  const pieces = manifest.instances.filter((row) => clouds.has(row.resource))
  const movable = new Set(['panel', 'support', 'canopy'])
  const scenery = pieces.filter((piece) => !movable.has(piece.id))
    .map((piece) => {
      const cloud = /** @type {Cloud} */ (clouds.get(piece.resource))
      const colors = cloud.colors.slice()
      for (let index = 0; index < cloud.radii.length; index++) {
        const x = cloud.positions[index * 3], y = cloud.positions[index * 3 + 1], z = cloud.positions[index * 3 + 2]
        const shade = (z < -.74 + .23 * (x + 4) || (x < -4 && x > -8.2 && z > 2.39 && z < 4.1)) && y < 2.65
        if (!shade) continue
        colors[index * 4] *= .66
        colors[index * 4 + 1] *= .62
        colors[index * 4 + 2] *= .83
      }
      return { ...cloud, colors, transform: piece.transform }
    })
  /** @type {string[]} */
  const events = []
  /** @type {ReturnType<typeof render3d> | undefined} */
  let backdrop
  let backgroundKey = ''
  let frame = pair.encounter.frame()
  let worldTick = 0
  let changeIndex = 0
  let start = performance.now()
  let suspended = document.hidden
  let handle = 0
  /** @type {Cloud[]} */
  let wideLeads = []

  function update() {
    worldTick++
    if (run.actors.length) {
      step(run)
      crowd.tick(run)
      for (; changeIndex < run.changes.length; changeIndex++) {
        const change = run.changes[changeIndex]
        if (change.part !== 'display') world.apply(change)
        events.push(change.id)
      }
    } else {
      frame = pair.advance()
      for (const event of frame.events) events.push(event.id)
      advance(run, { mode: frame.mode, events: frame.events, shot: frame.camera.shot })
    }
    world.advance(1)
  }

  function draw() {
    const position = camera(frame.camera, frame.tick)
    const height = nativeLines(position.distance)
    const width = Math.round(height * 16 / 9)
    const view = { ...position, width, height, background: 0x8fd3ff, palette: behavior.palette,
      haze: .009, ambient: .85, light: [.46, .63, -.62], fov: .78 }
    const close = ['pair', 'listener', 'insert', 'reaction'].includes(frame.camera.shot)
    const key = JSON.stringify([position, close])
    /** @type {Draw3d[]} */
    const groups = []
    for (const id of movable) {
      const cloud = clouds.get(id)
      const transform = world.transform(id)
      if (cloud && transform) groups.push({ ...cloud, transform })
    }
    groups.push(display(run))
    if (!backdrop || key !== backgroundKey) {
      backgroundKey = key
      // The breakable set is still at rest during dialogue. Keep it in the same focus plane
      // as the storefront until the camera pulls back, then restore its moving transforms.
      backdrop = render3d(view, close ? [...scenery, ...groups] : scenery)
      if (close) focusPlate(backdrop.data, width, behavior.palette)
    }
    if (close) groups.length = 0
    groups.push(impacts(run, reduced.matches))
    if (frame.key.visible) groups.push(keyCloud(frame.key.position, frame.key.yaw))
    if (position.distance >= 8) {
      if (!wideLeads.length || !run.actors.length || worldTick % 4 === 0) {
        wideLeads = crowd.actors.map(({ cloud, rig }, index) => {
          const actor = index ? frame.giver : frame.player
          const pose = run.tick ? solvePose(rig, { ...actor, time: worldTick / 60,
            breath: Math.sin(worldTick / 33 + index), lookAt: [-5, 1.45, .6] }) : pair.poses[index]
          return skinCloud(cloud, pose, wideLeads[index])
        })
      }
    } else wideLeads = []
    const leadClouds = wideLeads.length ? wideLeads : pair.draw()
    groups.push(footShadow(frame.player.position), footShadow(frame.giver.position))
    const indices = [groups.length, groups.length + 1]
    groups.push(...leadClouds)
    indices.push(...crowd.draw(run, groups))
    const outline = frame.camera.shot === 'pair' || frame.camera.shot === 'listener' || frame.camera.shot === 'reaction'
    const result = render3d(view, groups, backdrop)
    if (outline) silhouette(result.data, result.owner, width, indices[0], behavior.palette[0])
    shade(result.data, width, worldTick, behavior.palette, reduced.matches)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    context?.putImageData(new ImageData(result.data, width, height), 0, 0)
    const contribution = indices.map((index) => result.visible[index] ?? 0)
    const line = frame.cue?.[language] ?? (worldTick < 76 ? translate('[Train passing]', '[Pasa el tren]') : '')
    if (caption.textContent !== line) caption.textContent = line
    sound.sync(frame.tick, worldTick, frame.cue)
    Object.assign(window, { __street: {
      tick: frame.tick, worldTick, battleTick: run.tick, seed, count: run.actors.length,
      actors: run.actors.map(({ id, x, z, active, action }) => ({ id, x, z, active, action })),
      active: run.actors.filter((actor) => actor.active).length,
      visible: contribution.filter(Boolean).length, contribution, camera: position,
      events: events.slice(), status: run.settled ? 'settled' : run.actors.length ? 'battle' : frame.mode,
      stream: stream.stats, shot: frame.camera.shot, owner: frame.key.owner, cue: frame.cue?.id,
      settled: run.settled, impacts: run.impacts,
    } })
  }

  /** @param {number} now */
  function present(now) {
    if (suspended || controller.signal.aborted || run.settled) return
    const target = Math.floor((now - start) * .06)
    if (target > worldTick) {
      const previous = run.impacts
      const oldTick = worldTick
      while (worldTick < target && !run.settled) update()
      if (run.impacts !== previous) sound.accent(run.bursts.at(-1)?.x ?? -5.4, true)
      else if (Math.floor(oldTick / 24) !== Math.floor(worldTick / 24) &&
        (frame.mode === 'free' || run.actors.length)) sound.accent(-3.3, false)
      draw()
    }
    if (!run.settled) handle = requestAnimationFrame(present)
  }

  function visibility() {
    suspended = document.hidden
    cancelAnimationFrame(handle)
    if (suspended) sound.suspend()
    else {
      start = performance.now() - worldTick / .06
      sound.resume()
      handle = requestAnimationFrame(present)
    }
  }
  document.addEventListener('visibilitychange', visibility, { signal: controller.signal })
  controller.signal.addEventListener('abort', () => {
    cancelAnimationFrame(handle)
    sound.dispose()
  })
  draw()
  start = performance.now()
  handle = requestAnimationFrame(present)
}

window.addEventListener('pagehide', (event) => { if (!event.persisted) controller.abort() })
play().catch((error) => {
  if (controller.signal.aborted) return
  controller.abort()
  console.error(error)
  caption.textContent = translate('The street could not load. Reload to try again.',
    'No se pudo cargar la calle. Vuelve a cargar la página.')
})
