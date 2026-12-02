import { bindings, combatKey } from './bindings.ts'
import type { MoveInput } from '../game/movement.ts'

const movementKeys = new Set(Object.values(bindings.movement).flat())

export class Controls {
  private readonly keys = new Set<string>()
  private readonly abort = new AbortController()
  private pointer: number | null = null
  private touchX = 0
  private touchZ = 0
  private readonly reading: MoveInput = { x: 0, z: 0, walk: false }

  constructor(private readonly pad: HTMLElement, private readonly thumb: HTMLElement, onCombatKey: (command: 'attack' | 'cancel') => void) {
    const options = { signal: this.abort.signal }
    window.addEventListener('keydown', (event) => {
      const editing = event.target instanceof HTMLElement
        && (event.target.isContentEditable || Boolean(event.target.closest('button, select, input, textarea, a, summary')))
      if (event.code === bindings.cancel || (!editing && event.code === bindings.attack)) {
        event.preventDefault()
        const command = combatKey(event)
        if (command) onCombatKey(command)
        return
      }
      if (editing || !movementKeys.has(event.code)) return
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
    const right = bindings.movement.right.some((key) => this.keys.has(key))
    const left = bindings.movement.left.some((key) => this.keys.has(key))
    const down = bindings.movement.down.some((key) => this.keys.has(key))
    const up = bindings.movement.up.some((key) => this.keys.has(key))
    this.reading.x = Number(right) - Number(left)
    this.reading.z = Number(down) - Number(up)
    this.reading.walk = bindings.movement.walk.some((key) => this.keys.has(key))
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
