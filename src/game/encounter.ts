import type { Obstacle, Point } from '../content/schema.ts'
import { playerCombatId, type Combat, type CombatImpact } from './combat.ts'
import type { MonsterBrain, PursuitTarget } from './monster-behavior.ts'
import type { MoveInput, PlayerMotion } from './movement.ts'

export type MonsterDefeat = Readonly<{
  definitionId: string
  instanceId: string
  lifeCycleId: number
  attackerId: string
  position: Readonly<Point>
}>

type Encounter = {
  combat: Combat
  brains: ReadonlyMap<string, MonsterBrain>
  player: PlayerMotion
  playerTarget: PursuitTarget
  obstacles: readonly Obstacle[]
  sightSolids: readonly Obstacle[]
  onMonsterDefeat?: (event: MonsterDefeat) => void
}

export function stepCombatFrame({ combat, brains, player, playerTarget, obstacles, sightSolids, onMonsterDefeat }: Encounter,
  input: Readonly<MoveInput>, dt: number, combatTime: number): CombatImpact[] {
  const impacts: CombatImpact[] = []
  if (combat.player.health) player.update(input, dt)
  const candidates = combat.player.health ? [playerTarget] : []
  const contacts: { id: string; hit: boolean }[] = []
  for (const [id, brain] of brains) {
    if (brain.advanceRespawn(dt, obstacles)) {
      const target = combat.targets.get(id)!
      target.health = target.final.maxHealth
      continue
    }
    const contact = brain.update(obstacles, dt, candidates, sightSolids)
    if (contact?.targetId === playerCombatId) contacts.push({ id, hit: contact.hit })
  }
  // Keep Kael's contact after monster movement and resolve it before hostile contacts.
  const playerStrike = combat.update(player.position, combatTime)
  if (playerStrike) {
    impacts.push(playerStrike)
    const brain = brains.get(playerStrike.targetId)
    if (playerStrike.defeated) {
      if (brain?.defeat() && onMonsterDefeat) {
        const { placement, position } = combat.targets.get(playerStrike.targetId)!
        onMonsterDefeat({
          definitionId: placement.definition.id, instanceId: placement.id, lifeCycleId: brain.lifeCycleId,
          attackerId: playerStrike.attackerId, position: { x: position.x, z: position.z },
        })
      }
    }
    else brain?.receiveHit(playerTarget, playerStrike.damage)
  }
  for (const { id, hit } of contacts) {
    const impact = combat.receiveMonsterStrike(id, hit)
    if (!impact) continue
    impacts.push(impact)
    if (impact.defeated) {
      player.motion = 'idle'
      for (const brain of brains.values()) brain.loseTarget(playerCombatId)
      break
    }
  }
  return impacts
}
