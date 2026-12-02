import type { MoveInput } from '../game/movement.ts'

const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'])

export class Controls {
  private readonly keys = new Set<string>()
  private readonly abort = new AbortController()
  private pointer: number | null = null
  private touchX = 0
  private touchZ = 0
  private readonly reading: MoveInput = { x: 0, z: 0, walk: false }

  constructor(private readonly pad: HTMLElement, private readonly thumb: HTMLElement) {
    const options = { signal: this.abort.signal }
    window.addEventListener('keydown', (event) => {
      if (!movementKeys.has(event.code) || event.target instanceof HTMLButtonElement || event.target instanceof HTMLSelectElement) return
      event.preventDefault()
      this.keys.add(event.code)
    }, options)
    window.addEventListener('keyup', (event) => this.keys.delete(event.code), options)
    window.addEventListener('blur', () => this.reset(), options)
    document.addEventListener('visibilitychange', () => this.reset(), options)
    pad.addEventListener('pointerdown', (event) => {
      if (this.pointer !== null || event.button !== 0) return
      this.pointer = event.pointerId
      pad.setPointerCapture(event.pointerId)
      this.movePointer(event)
    }, options)
    pad.addEventListener('pointermove', (event) => this.movePointer(event), options)
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      pad.addEventListener(name, (event) => {
        if (event.pointerId === this.pointer) this.resetPointer()
      }, options)
    }
  }

  private movePointer(event: PointerEvent): void {
    if (this.pointer !== event.pointerId) return
    const bounds = this.pad.getBoundingClientRect()
    const radius = bounds.width * 0.34
    const x = (event.clientX - bounds.left - bounds.width / 2) / radius
    const z = (event.clientY - bounds.top - bounds.height / 2) / radius
    const magnitude = Math.max(1, Math.hypot(x, z))
    this.touchX = x / magnitude
    this.touchZ = z / magnitude
    this.thumb.style.translate = `${this.touchX * radius}px ${this.touchZ * radius}px`
  }

  private resetPointer(): void {
    const pointer = this.pointer
    this.pointer = null
    if (pointer !== null && this.pad.hasPointerCapture(pointer)) this.pad.releasePointerCapture(pointer)
    this.touchX = this.touchZ = 0
    this.thumb.style.translate = ''
  }

  reset(): void {
    this.keys.clear()
    this.resetPointer()
  }

  read(): Readonly<MoveInput> {
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight')
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft')
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown')
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp')
    this.reading.x = Number(right) - Number(left)
    this.reading.z = Number(down) - Number(up)
    this.reading.walk = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
    if (!this.reading.x && !this.reading.z) {
      this.reading.x = this.touchX
      this.reading.z = this.touchZ
    }
    return this.reading
  }

  dispose(): void {
    this.reset()
    this.abort.abort()
  }
}
