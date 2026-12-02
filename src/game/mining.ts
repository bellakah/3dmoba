import { mining, type Point } from '../config.ts'
import type { MoveInput, PlayerMotion } from './movement.ts'

export type MiningProgress = { copper: number; xp: number }
export type MiningMode = 'idle' | 'approaching' | 'mining'
export type MiningState = MiningProgress & {
  mode: MiningMode
  fraction: number
  inRange: boolean
  blocked: boolean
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

  constructor(progress: MiningProgress, save: (progress: MiningProgress) => void) {
    this.progress = progress
    this.save = save
  }

  private distance(position: Point): number {
    return Math.hypot(mining.x - position.x, mining.z - position.z)
  }

  start(position: Point): void {
    if (this.mode !== 'idle' || this.distance(position) > mining.selectRange) return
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
      ...this.progress, mode: this.mode, fraction: this.elapsed / mining.seconds,
      inRange: this.distance(position) <= mining.selectRange, blocked: this.blocked,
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
      if (distance > mining.workRange) {
        this.approach.x = (mining.x - player.position.x) / distance
        this.approach.z = (mining.z - player.position.z) / distance
        player.update(this.approach, dt)
        this.blockedTime = player.motion === 'idle' ? this.blockedTime + dt : 0
        if (this.blockedTime >= 0.35) {
          this.stop()
          this.blocked = true
        }
        return
      }

      player.update(idleInput, dt)
      player.facing = Math.atan2(mining.x - player.position.x, mining.z - player.position.z)
      this.mode = 'mining'
      return
    }

    this.elapsed += activeSeconds
    if (this.elapsed < mining.seconds) return

    this.elapsed -= mining.seconds
    this.progress.copper++
    this.progress.xp += mining.xp
    this.save(this.progress)
  }
}
