// Draws the sorted splats with PixiJS 8: one `Particle` per splat, made once (Object Pool), all sharing one soft round
// texture (Flyweight). Each frame slot k takes the k-th splat far to near; slots past the shown count are hidden.
import { type Container, Particle, ParticleContainer, Rectangle, Texture } from 'pixi.js'
import type { Scene } from './scene.ts'

/** The texture's width in px; its edge is 3 sigmas out, so a particle's scale is 6σ over this. */
const TEXTURE_SIZE = 64

/** A white disc fading as a gaussian to nothing at 3σ, drawn in code. */
function gaussianTexture(): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEXTURE_SIZE
  const context = canvas.getContext('2d')!
  const image = context.createImageData(TEXTURE_SIZE, TEXTURE_SIZE)
  const sigma = TEXTURE_SIZE / 6
  for (let y = 0; y < TEXTURE_SIZE; y++)
    for (let x = 0; x < TEXTURE_SIZE; x++) {
      const [dx, dy] = [x + 0.5 - TEXTURE_SIZE / 2, y + 0.5 - TEXTURE_SIZE / 2]
      const r2 = (dx * dx + dy * dy) / (sigma * sigma)
      const o = (y * TEXTURE_SIZE + x) * 4
      image.data[o] = image.data[o + 1] = image.data[o + 2] = 255
      image.data[o + 3] = r2 >= 9 ? 0 : Math.round(255 * Math.exp(-0.5 * r2))
    }
  context.putImageData(image, 0, 0)
  return Texture.from(canvas)
}

/** PixiJS's packed particle colour: blue, green, red, then alpha in the top byte. */
const packed = (rgb: number, alpha: number): number =>
  (((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)) + (((alpha * 255) | 0) << 24)

export class SplatLayer {
  private readonly container: ParticleContainer
  private readonly colors: Float64Array
  private readonly scene: Scene

  constructor(stage: Container, scene: Scene) {
    this.scene = scene
    const texture = gaussianTexture()
    const { cloud } = scene.projector
    this.colors = new Float64Array(cloud.count)
    for (let i = 0; i < cloud.count; i++) this.colors[i] = packed(cloud.color[i]!, cloud.alpha[i]!)
    this.container = new ParticleContainer({
      texture,
      dynamicProperties: { position: true, vertex: true, rotation: true, color: true, uvs: false },
    })
    for (let i = 0; i < cloud.count; i++)
      this.container.addParticle(new Particle({ texture, anchorX: 0.5, anchorY: 0.5, alpha: 0 }))
    stage.addChild(this.container)
  }

  /** Writes the scene's sorted splats into the pool's slots. */
  write(width: number, height: number): void {
    const { x, y, major, minor, angle } = this.scene.projector.out
    const { order, shown } = this.scene
    const slots = this.container.particleChildren as Particle[]
    const scale = 6 / TEXTURE_SIZE
    for (let k = 0; k < slots.length; k++) {
      const p = slots[k]!
      if (k >= shown) {
        p.scaleX = p.scaleY = 0
        p.color = 0
        continue
      }
      const i = order[k]!
      p.x = x[i]!
      p.y = y[i]!
      p.scaleX = major[i]! * scale
      p.scaleY = minor[i]! * scale
      p.rotation = angle[i]!
      p.color = this.colors[i]!
    }
    // The pool can't measure itself; its bounds are the screen.
    if (this.container.boundsArea?.width !== width || this.container.boundsArea.height !== height)
      this.container.boundsArea = new Rectangle(0, 0, width, height)
  }
}
