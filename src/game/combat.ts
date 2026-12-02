import type { CombatAttributes, CombatProfile, CombatTarget, Point } from '../content/schema.ts'
import { MonsterMotion } from './monster-motion.ts'

// Contact frame of the Sword_Attack clip, expressed as a fraction of its duration.
export const impactPhase = 0.42
export type CombatImpact = Readonly<{ targetId: string; damage: number; defeated: boolean }>

export function createCombatant(base: CombatAttributes, health = base.maxHealth) {
  const final = { ...base }
  return { base, final, health }
}

export function physicalDamage(attack: number, defense: number): number {
  return attack === 0 ? 0 : Math.max(1, attack - defense)
}

export type TargetState = ReturnType<typeof createCombatant> & {
  placement: CombatTarget
  position: Readonly<Point>
  movement?: MonsterMotion
}

export class Combat {
  readonly player: ReturnType<typeof createCombatant>
  readonly targets: ReadonlyMap<string, TargetState>
  target?: TargetState
  private swing?: { elapsed: number; interval: number; facing: number; target: TargetState; canceled: boolean }

  constructor(player: CombatProfile, placements: readonly CombatTarget[]) {
    this.player = createCombatant(player.attributes, player.initialHealth)
    this.targets = new Map(placements.map((placement) => {
      const movement = placement.definition.kind === 'monster'
        ? new MonsterMotion({ ...placement, definition: placement.definition }) : undefined
      return [placement.id, {
        placement, movement, position: movement?.position ?? placement,
        ...createCombatant(placement.definition.attributes, placement.definition.initialHealth),
      }]
    }))
  }

  get recovering(): boolean {
    return this.swing !== undefined
  }

  get attackPose() {
    if (this.swing && !this.swing.canceled) {
      return { phase: this.swing.elapsed / this.swing.interval, facing: this.swing.facing }
    }
  }

  inRange(position: Point, target = this.target): boolean {
    return !!target && Math.hypot(target.position.x - position.x, target.position.z - position.z)
      <= this.player.final.attackRange
  }

  select(id: string): void {
    const target = this.targets.get(id)
    if (!target || target === this.target) return
    this.deselect()
    this.target = target
  }

  deselect(): void {
    this.target = undefined
    if (this.swing) this.swing.canceled = true
  }

  attack(position: Point): boolean {
    const target = this.target
    if (!target?.health || this.swing || !this.player.health || !this.inRange(position, target)) return false
    const facing = Math.atan2(target.position.x - position.x, target.position.z - position.z)
    this.swing = { elapsed: 0, interval: this.player.final.attackInterval, facing, target, canceled: false }
    return true
  }

  resetTarget(): void {
    const target = this.target
    if (!target || target.placement.definition.kind !== 'training' || target.health) return
    target.health = target.final.maxHealth
  }

  update(position: Point, seconds: number): CombatImpact | undefined {
    const swing = this.swing
    if (!swing) return
    const contact = swing.interval * impactPhase
    const crossed = swing.elapsed < contact && swing.elapsed + seconds >= contact
    swing.elapsed += seconds
    if (swing.elapsed >= swing.interval) this.swing = undefined
    const { target } = swing
    if (!crossed || swing.canceled || !target.health || !this.inRange(position, target)) return

    const damage = Math.min(target.health, physicalDamage(this.player.final.physicalAttack, target.final.physicalDefense))
    target.health -= damage
    if (!target.health) target.movement?.stop()
    return { targetId: target.placement.id, damage, defeated: target.health === 0 }
  }
}
