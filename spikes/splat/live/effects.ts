import { mix, type Run } from './street.ts'

interface View {
  shot: string
  eye: number[]
  target: number[]
  distance: number
}

/** Continue the player's return to our street marks, finishing half a second before the cue. */
export function camera(view: View, tick: number) {
  const progress = Math.max(0, Math.min(1, (tick - 550) / 80))
  const amount = view.shot === 'wide' ? 1 : view.shot === 'return' ? progress ** 2 * (3 - 2 * progress) : 0
  function blend(from: number[], to: number[]) {
    return to.map((value, index) => amount === 1 ? value : value * amount + from[index]! * (1 - amount))
  }
  const eye = blend(view.eye, [-2.94, 3.59, -6.58])
  const target = blend(view.target, [-5.23, 1.15, .89])
  return { eye, target, distance: amount === 1 ? 16.2 : view.distance }
}

class Splats {
  positions: number[] = []
  colors: number[] = []
  radii: number[] = []
  dot(x: number, y: number, z: number, radius: number, color: number, alpha = 255) {
    this.positions.push(x, y, z)
    this.colors.push(color >> 16, (color >> 8) & 255, color & 255, alpha)
    this.radii.push(radius)
  }
  finish() {
    return {
      positions: Float32Array.from(this.positions), radii: Float32Array.from(this.radii),
      colors: Uint8Array.from(this.colors), normals: new Float32Array(this.positions.length), unlit: true,
    }
  }
}

export function display(run: Run) {
  const points = new Splats()
  const event = run.changes.find((change) => change.part === 'display')
  const age = event ? Math.min(1, (run.tick - event.tick) / 72) : 0
  const angle = Math.min(1, age * age * 14) * Math.PI / 2
  for (let index = 0; index < 24; index++) {
    const width = (index % 12 - 5.5) * .044
    const face = index < 12 ? 1 : -1
    for (let slat = 0; slat < 5; slat++) {
      const x = width + .25, y = .043 + slat * .073
      const right = x * Math.cos(angle) + y * Math.sin(angle)
      const up = y * Math.cos(angle) - x * Math.sin(angle)
      const color = slat % 2 ? 0x9e4539 : slat === 4 ? 0xfbb954 : 0xcd683d
      points.dot(-5.65 + right, .01 + up + .492 * Math.sin(angle), .24 + .18 * face, .044, color)
    }
  }
  for (let index = 0; index < 16; index++) {
    const phase = index * 2.4
    const speed = .55 + mix(index + run.styleSeed) / 4294967296
    const distance = .09 + (age * (2 - age)) * speed
    const lift = .34 * (1 - age) ** 2 * Math.abs(Math.cos(age * 14))
    const x = -5.4 + distance * Math.cos(phase)
    const z = .24 + distance * Math.sin(phase)
    points.dot(x, .064 + lift, z, .062, index % 3 ? 0xf79617 : 0xa2a947)
    points.dot(x, .11 + lift, z - .035, .019, 0xfbff86)
  }
  return points.finish()
}

export function impacts(run: Run, reduced: boolean) {
  const points = new Splats()
  if (reduced) return points.finish()
  for (const burst of run.bursts.slice(-4)) {
    const age = run.tick - burst.tick
    if (age > 37) continue
    const { x, z, yaw } = burst
    if (age < 14) {
      const progress = age / 14
      for (let ray = 0; ray < 7; ray++) {
        const angle = ray * Math.PI * 2 / 7 + .24
        for (let step = 0; step < 6; step++) {
          const distance = .09 + progress * .29 + step * .028
          points.dot(x + Math.sin(angle) * distance, 1.21 + Math.cos(angle) * distance,
            z - .14, .033 - step * .004, ray % 2 ? 0xf9c22b : 0xfbff86, Math.round(229 * (1 - progress)))
        }
      }
    }
    const time = age / 37
    for (let index = 0; index < (burst.heavy ? 28 : 12); index++) {
      const angle = yaw + index * 2.4
      const distance = .26 + .46 * time
      points.dot(x + Math.sin(angle) * distance, .06 + .24 * time, z + Math.cos(angle) * distance,
        .03 + time * .074, 0xc7dcd0, Math.round(124 * (1 - time)))
    }
  }
  return points.finish()
}

/** A single broad train shadow crosses the street. Remap to a cooler palette index. */
export function shade(data: Uint8ClampedArray, width: number, tick: number, palette: number[], reduced: boolean) {
  if (reduced || tick > 75) return
  const height = data.length / (4 * width)
  const center = (tick / 75 * 1.85 - .36) * width
  const shades = new Map<number, number>()
  for (let row = 0; row < height; row++) {
    const x = center - row * .36
    const left = Math.max(0, Math.round(x - .21 * width))
    const right = Math.min(width, Math.round(x + .21 * width))
    for (let column = left; column < right; column++) {
      const index = 4 * (column + row * width)
      const red = data[index]!, green = data[index + 1]!, blue = data[index + 2]!
      const id = (red << 16) | (green << 8) | blue
      let color = shades.get(id)
      if (color === undefined) {
        let best = Infinity
        for (const value of palette) {
          const delta = (red * .73 - (value >> 16)) ** 2 +
            (green * .72 - ((value >> 8) & 255)) ** 2 + (blue * .89 - (value & 255)) ** 2
          if (delta < best) {
            color = value
            best = delta
          }
        }
        shades.set(id, color ?? id)
      }
      if (color !== undefined) {
        data[index] = color >> 16
        data[index + 1] = (color >> 8) & 255
        data[index + 2] = color & 255
      }
    }
  }
}

/** Require a run of background pixels so a tiny gap between splats can't draw a dark ring. */
export function silhouette(data: Uint8ClampedArray, owners: Int32Array, width: number, firstLead: number, ink: number) {
  const neighbors = [-1, 1, -width, width]
  for (let index = width; index < owners.length - width; index++) {
    const owner = owners[index]!
    if (owner !== firstLead && owner !== firstLead + 1) continue
    for (const offset of neighbors) {
      const adjacent = index + offset
      const side = Math.abs(offset) === 1 ? width : 1
      if (owners[adjacent] === owner || owners[adjacent + side] === owner || owners[adjacent - side] === owner) continue
      data[index * 4] = ink >> 16
      data[index * 4 + 1] = (ink >> 8) & 255
      data[index * 4 + 2] = ink & 255
      break
    }
  }
}

/** Simplify distant storefront lettering behind faces and hands without moving the depth plane.
 * Run once per camera mark. A separable tent keeps the silhouette of the awning. */
export function focusPlate(pixels: Uint8ClampedArray, width: number, palette: number[]) {
  const height = pixels.length / (4 * width)
  const horizontal = new Uint16Array(pixels.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const out = 4 * (x + width * y)
      for (let dx = -3; dx <= 3; dx++) {
        const sample = 4 * (Math.min(width-1,Math.max(0,x+dx)) + width * y)
        for (let k = 0; k < 3; k++) horizontal[out+k] = horizontal[out+k]! + (4 - Math.abs(dx)) * pixels[sample+k]!
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0
      for (let dy = -3; dy <= 3; dy++) {
        const sample = 4 * (x + width * Math.min(height-1,Math.max(0,y+dy)))
        const weight = (4 - Math.abs(dy)) / 256
        r += horizontal[sample]! * weight
        g += horizontal[sample+1]! * weight
        b += horizontal[sample+2]! * weight
      }
      // Compress the surroundings into a cooler value range. Keep the foreground's full range.
      r = 22 + r * .56
      g = 22 + g * .56
      b = 42 + b * .58
      let best = Infinity, color = 0
      for (const entry of palette) {
        const d = (r-(entry>>16))**2 + 2*(g-((entry>>8)&255))**2 + (b-(entry&255))**2
        if (d < best) { best = d; color = entry }
      }
      const out = 4 * (x + width * y)
      pixels[out] = color >> 16
      pixels[out+1] = color >> 8 & 255
      pixels[out+2] = color & 255
    }
  }
}

interface Screen {
  data: Uint8ClampedArray
  depth: Float32Array
  owner: Int32Array
}

export function pixelLines(distance: number) {
  return distance < 8 ? 108 : 216
}

export function paintPlate(plate: Screen, width: number, palette: number[], close: boolean) {
  if (close) focusPlate(plate.data, width, palette)
}

export function inkScene(result: Screen, width: number, indices: number[], shot: string, keyIndex: number) {
  if (keyIndex < 0 && shot !== 'insert') silhouette(result.data, result.owner, width, indices[0]!, 0x2e222f)
}
