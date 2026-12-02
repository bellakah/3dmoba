import type { MiningRules, MiningTarget, Point } from '../content/schema.ts'
import type { MoveInput, PlayerMotion } from './movement.ts'

export type MiningProgress = { copper: number; xp: number }
export type MiningMode = 'idle' | 'approaching' | 'mining'
export type MiningState = MiningProgress & {
  mode: MiningMode
  fraction: number
  inRange: boolean
  blocked: boolean
  level: number
}

const idleInput: MoveInput = { x: 0, z: 0, walk: false }

export class Mining {
  private mode: MiningMode = 'idle'
  private elapsed = 0
  private blockedTime = 0
  private blocked = false
  private readonly approach = { ...idleInput }
  private readonly progress: MiningProgress
  private readonly save: (progress: MiningProgress) => void
  private readonly target: MiningTarget
  private readonly rules: MiningRules

  constructor(target: MiningTarget, progress: MiningProgress, save: (progress: MiningProgress) => void) {
    this.target = target
    this.rules = target.definition.rules
    this.progress = progress
    this.save = save
  }

  private distance(position: Point): number {
    return Math.hypot(this.target.x - position.x, this.target.z - position.z)
  }

  start(position: Point): void {
    if (this.mode !== 'idle' || this.distance(position) > this.rules.selectRange) return
    this.blocked = false
    this.mode = 'approaching'
  }

  stop(): void {
    this.mode = 'idle'
    this.elapsed = this.blockedTime = 0
    this.blocked = false
  }

  state(position: Point): MiningState {
    return {
      ...this.progress, mode: this.mode, fraction: this.elapsed / this.rules.seconds,
      inRange: this.distance(position) <= this.rules.selectRange, blocked: this.blocked,
      level: 1 + Math.floor(this.progress.xp / this.rules.xpPerLevel),
    }
  }

  update(player: PlayerMotion, input: Readonly<MoveInput>, dt: number, activeSeconds: number): void {
    if (Math.hypot(input.x, input.z) >= 0.1 && this.mode !== 'idle') this.stop()
    if (this.mode === 'idle') {
      player.update(input, dt)
      return
    }

    if (this.mode === 'approaching') {
      const distance = this.distance(player.position)
      if (distance > this.rules.workRange) {
        this.approach.x = (this.target.x - player.position.x) / distance
        this.approach.z = (this.target.z - player.position.z) / distance
        player.update(this.approach, dt)
        this.blockedTime = player.motion === 'idle' ? this.blockedTime + dt : 0
        if (this.blockedTime >= 0.35) {
          this.stop()
          this.blocked = true
        }
        return
      }

      player.update(idleInput, dt)
      player.facing = Math.atan2(this.target.x - player.position.x, this.target.z - player.position.z)
      this.mode = 'mining'
      return
    }

    this.elapsed += activeSeconds
    const cycles = Math.floor(this.elapsed / this.rules.seconds)
    if (!cycles) return

    this.elapsed -= cycles * this.rules.seconds
    this.progress.copper += cycles * this.rules.copper
    this.progress.xp += cycles * this.rules.xp
    this.save(this.progress)
  }
}
