import type { CombatAttributes, TrainingContent } from '../content/schema.ts'
import type { MoveInput, PlayerMotion } from './movement.ts'

// Contact frame of the Sword_Attack clip, expressed as a fraction of its duration.
export const impactPhase = 0.42

export type CombatMode = 'idle' | 'approaching' | 'attacking' | 'blocked' | 'defeated'
export type CombatImpact = Readonly<{ damage: number; defeated: boolean }>

export function createCombatant(base: CombatAttributes, health = base.maxHealth) {
  const final = { ...base }
  return { base, final, health }
}

export function physicalDamage(attack: number, defense: number): number {
  return attack === 0 ? 0 : Math.max(1, attack - defense)
}

const idleInput: MoveInput = { x: 0, z: 0, walk: false }

export class Combat {
  private readonly training: TrainingContent
  readonly player: ReturnType<typeof createCombatant>
  readonly target: ReturnType<typeof createCombatant>
  selected = false
  mode: CombatMode = 'idle'
  private elapsed = 0
  private blockedTime = 0
  private readonly approach = { ...idleInput }

  constructor(training: TrainingContent) {
    this.training = training
    this.player = createCombatant(training.player.attributes, training.player.initialHealth)
    const { attributes, initialHealth } = training.target.definition
    this.target = createCombatant(attributes, initialHealth)
    if (!initialHealth) this.mode = 'defeated'
  }

  get active(): boolean {
    return this.mode === 'approaching' || this.mode === 'attacking'
  }

  get targetDefinition() {
    return this.training.target.definition
  }

  get attackPhase(): number | undefined {
    if (this.mode === 'attacking') return this.elapsed / this.player.final.attackInterval
  }

  select(): void {
    this.selected = true
  }

  deselect(): void {
    this.stop()
    this.selected = false
  }

  start(): void {
    if (!this.selected || this.active || !this.target.health || !this.player.health) return
    this.mode = 'approaching'
  }

  stop(): void {
    this.mode = this.target.health ? 'idle' : 'defeated'
    this.elapsed = this.blockedTime = 0
  }

  resetTarget(): void {
    if (!this.selected) return
    this.target.health = this.target.final.maxHealth
    this.stop()
  }

  update(player: PlayerMotion, input: Readonly<MoveInput>, dt: number, seconds: number): CombatImpact | undefined {
    if (!this.active) return
    if (Math.hypot(input.x, input.z) >= 0.1) {
      this.stop()
      player.update(input, dt)
      return
    }

    const dx = this.training.target.x - player.position.x
    const dz = this.training.target.z - player.position.z
    const distance = Math.hypot(dx, dz)
    if (distance > this.player.final.attackRange) {
      this.mode = 'approaching'
      this.elapsed = 0
      this.approach.x = dx / distance
      this.approach.z = dz / distance
      player.update(this.approach, dt)
      this.blockedTime = player.motion === 'idle' ? this.blockedTime + dt : 0
      if (this.blockedTime >= 0.35) {
        this.stop()
        this.mode = 'blocked'
      }
      return
    }

    player.update(idleInput, dt)
    player.facing = Math.atan2(dx, dz)
    if (this.mode === 'approaching') {
      this.mode = 'attacking'
      this.blockedTime = 0
      return
    }

    const interval = this.player.final.attackInterval
    const contact = interval * impactPhase
    const previous = this.elapsed
    const advanced = previous + seconds
    this.elapsed = advanced % interval
    // The simulation step is at most 250 ms, below or equal to any configured attack interval.
    const hit = previous < contact ? advanced >= contact : advanced >= interval + contact
    if (!hit) return

    const damage = Math.min(this.target.health, physicalDamage(this.player.final.physicalAttack, this.target.final.physicalDefense))
    this.target.health -= damage
    const defeated = this.target.health === 0
    if (defeated) this.stop()
    return { damage, defeated }
  }
}
