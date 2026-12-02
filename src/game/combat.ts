import type { CombatAttributes, Point, TrainingContent } from '../content/schema.ts'

// Contact frame of the Sword_Attack clip, expressed as a fraction of its duration.
export const impactPhase = 0.42
export type CombatImpact = Readonly<{ damage: number; defeated: boolean }>

export function createCombatant(base: CombatAttributes, health = base.maxHealth) {
  const final = { ...base }
  return { base, final, health }
}

export function physicalDamage(attack: number, defense: number): number {
  return attack === 0 ? 0 : Math.max(1, attack - defense)
}

export class Combat {
  private readonly training: TrainingContent
  readonly player: ReturnType<typeof createCombatant>
  readonly target: ReturnType<typeof createCombatant>
  selected = false
  private swing?: { elapsed: number; interval: number; facing: number; canceled: boolean }

  constructor(training: TrainingContent) {
    this.training = training
    this.player = createCombatant(training.player.attributes, training.player.initialHealth)
    const { attributes, initialHealth } = training.target.definition
    this.target = createCombatant(attributes, initialHealth)
  }

  get recovering(): boolean {
    return this.swing !== undefined
  }

  get attackPose() {
    if (this.swing && !this.swing.canceled) {
      return { phase: this.swing.elapsed / this.swing.interval, facing: this.swing.facing }
    }
  }

  get targetDefinition() {
    return this.training.target.definition
  }

  inRange(position: Point): boolean {
    return Math.hypot(this.training.target.x - position.x, this.training.target.z - position.z)
      <= this.player.final.attackRange
  }

  select(): void {
    this.selected = true
  }

  deselect(): void {
    this.selected = false
    if (this.swing) this.swing.canceled = true
  }

  attack(position: Point): boolean {
    if (!this.selected || this.swing || !this.target.health || !this.player.health || !this.inRange(position)) return false
    const facing = Math.atan2(this.training.target.x - position.x, this.training.target.z - position.z)
    this.swing = { elapsed: 0, interval: this.player.final.attackInterval, facing, canceled: false }
    return true
  }

  resetTarget(): void {
    if (!this.selected || this.target.health) return
    this.target.health = this.target.final.maxHealth
  }

  update(position: Point, seconds: number): CombatImpact | undefined {
    const swing = this.swing
    if (!swing) return
    const contact = swing.interval * impactPhase
    const crossed = swing.elapsed < contact && swing.elapsed + seconds >= contact
    swing.elapsed += seconds
    if (swing.elapsed >= swing.interval) this.swing = undefined
    if (!crossed || swing.canceled || !this.target.health || !this.inRange(position)) return

    const damage = Math.min(this.target.health, physicalDamage(this.player.final.physicalAttack, this.target.final.physicalDefense))
    this.target.health -= damage
    return { damage, defeated: this.target.health === 0 }
  }
}
