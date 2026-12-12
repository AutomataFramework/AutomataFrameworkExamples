export const language = navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'
export const translate = (en: string, es: string) => language === 'es' ? es : en

interface Cue {
  id: string
  start: number
  end: number
  en: string
  es: string
}

/** Local audio is optional. A denied autoplay request never stalls the visual clock. */
export class Sound {
  private readonly button: HTMLButtonElement
  private readonly bed = new Audio('./audio/block.mp3')
  private readonly clips = new Map<string, HTMLAudioElement>()
  private current: HTMLAudioElement | undefined
  private context: AudioContext | undefined
  private frame: { cue?: Cue; tick: number; elapsed: number } = { tick: 0, elapsed: 0 }
  private enabled = false

  constructor(button: HTMLButtonElement, cues: readonly Cue[]) {
    this.button = button
    this.bed.loop = true
    this.bed.volume = .22
    for (const cue of cues) this.clips.set(cue.id, new Audio('./audio/' + cue.id + '.mp3'))
    button.setAttribute('aria-label', translate('Sound', 'Sonido'))
    button.onclick = () => this.switch(!this.enabled)
    try {
      if (localStorage.getItem('street-sound') === 'yes') this.switch(true)
    } catch { /* Storage may be disabled in a private tab. */ }
  }

  private switch(on: boolean) {
    this.enabled = on
    this.button.setAttribute('aria-pressed', String(on))
    try { localStorage.setItem('street-sound', on ? 'yes' : 'no') } catch { /* Session only. */ }
    if (!on) return this.suspend()
    this.context ??= new AudioContext()
    void this.context.resume()
    this.resume()
  }

  suspend() {
    this.bed.pause()
    this.current?.pause()
    void this.context?.suspend()
  }

  resume() {
    if (!this.enabled) return
    void this.context?.resume()
    this.bed.currentTime = (this.frame.elapsed / 60) % 16
    void this.bed.play().catch(() => this.switch(false))
    this.sync(this.frame.tick, this.frame.elapsed, this.frame.cue)
  }

  sync(tick: number, elapsed: number, cue?: Cue) {
    this.frame = { tick, elapsed, ...(cue && { cue }) }
    if (!this.enabled) return
    const clip = cue && this.clips.get(cue.id)
    if (clip !== this.current) {
      this.current?.pause()
      this.current = clip
    }
    if (!clip || !cue) return
    const offset = (tick - cue.start) / 60
    if (offset >= clip.duration) return
    if (clip.paused || Math.abs(clip.currentTime - offset) > .12) clip.currentTime = offset
    if (clip.paused) void clip.play().catch(() => this.switch(false))
  }

  accent(x: number, heavy: boolean) {
    const context = this.context
    if (!this.enabled || context?.state !== 'running') return
    const voice = context.createOscillator()
    const gain = context.createGain()
    const pan = context.createStereoPanner()
    pan.pan.value = Math.max(-1, Math.min(1, -(x + 5.4) / 5))
    const now = context.currentTime
    voice.type = 'triangle'
    voice.frequency.setValueAtTime(heavy ? 205 : 116, now)
    voice.frequency.exponentialRampToValueAtTime(52, now + .084)
    gain.gain.setValueAtTime(heavy ? .16 : .038, now)
    gain.gain.exponentialRampToValueAtTime(.001, now + .12)
    voice.connect(gain).connect(pan).connect(context.destination)
    voice.start()
    voice.stop(now + .14)
  }

  dispose() {
    this.suspend()
    this.button.onclick = null
    void this.context?.close()
  }
}
