import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap, type Obstacle } from '../src/content/schema.ts'
import { Combat, playerCombatId } from '../src/game/combat.ts'
import { stepCombatFrame, type MonsterDefeat } from '../src/game/encounter.ts'
import { MonsterBrain } from '../src/game/monster-behavior.ts'
import { PlayerMotion } from '../src/game/movement.ts'

const world = loadMap(map, catalog)
const [west, center, east] = world.monsters
const idle = { x: 0, z: 0, walk: false }

function setup(placement = west) {
  const combat = new Combat(world.fighter!, [placement, center])
  const target = combat.targets.get(placement.id)!
  const motion = target.movement!
  const brain = new MonsterBrain(motion, placement.behavior, world, () => 0, undefined, placement.definition.lifecycle)
  const other = combat.targets.get(center.id)!
  const playerObstacles: Obstacle[] = [motion.position, other.movement!.position]
  const player = new PlayerMotion({ ...world, spawn: { x: placement.x - 1.2, z: placement.z }, obstacles: playerObstacles })
  const playerTarget = { id: playerCombatId, position: player.position, radius: 0.42 }
  const collider = { get x() { return player.position.x }, get z() { return player.position.z }, radius: playerTarget.radius }
  const obstacles = [...playerObstacles, collider]
  const defeats: MonsterDefeat[] = []
  const brains = new Map([[placement.id, brain]])
  const state = { combat, player, playerTarget, brains, obstacles, sightSolids: [], onMonsterDefeat: (event: MonsterDefeat) => defeats.push(event) }
  const frames = (count: number, dt = 0.05) => {
    for (let i = 0; i < count; i++) stepCombatFrame(state, idle, dt, dt)
  }
  const kill = () => {
    brain.setManual(true)
    combat.select(placement.id)
    for (let i = 0; i < 3; i++) {
      assert.ok(combat.attack(player.position))
      frames(i === 2 ? 14 : 32)
    }
    assert.equal(target.health, 0)
  }
  return { combat, target, motion, brain, other, player, obstacles, defeats, frames, kill }
}

test('five consecutive defeats and respawns reuse identity, motion and collider with one event per cycle', () => {
  const sim = setup()
  const collider = sim.motion.position
  for (let cycle = 1; cycle <= 5; cycle++) {
    sim.motion.position.x = west.x - 0.1
    sim.motion.facing = 2
    const at = { x: sim.motion.position.x, z: sim.motion.position.z }
    sim.kill()
    assert.equal(sim.brain.status, 'dying')
    assert.equal(sim.brain.deathPhase, 0)
    assert.equal(sim.motion.position.radius, 0)
    assert.equal(sim.combat.target, undefined)
    sim.combat.select(west.id)
    assert.equal(sim.combat.target, undefined)
    assert.equal(sim.combat.attack(sim.player.position), false)
    assert.equal(sim.brain.defeat(), false)
    assert.deepEqual(sim.defeats.at(-1), {
      definitionId: west.definition.id, instanceId: west.id, lifeCycleId: cycle, attackerId: playerCombatId, position: at,
    })
    sim.frames(10, 0)
    assert.equal(sim.brain.deathPhase, 0)
    sim.frames(24)
    assert.equal(sim.brain.deathPhase, 1)
    assert.equal(sim.brain.corpseVisible, true)
    sim.frames(37)
    assert.equal(sim.brain.corpseVisible, false)
    assert.equal(sim.brain.status, 'waiting-respawn')
    sim.frames(238)
    assert.equal(sim.target.health, 0)
    sim.frames(1)
    assert.equal(sim.brain.status, 'respawning')
    assert.equal(sim.target.health, sim.target.final.maxHealth)
    assert.equal(sim.motion.facing, west.yaw)
    assert.equal(sim.motion.destination, undefined)
    assert.equal(sim.motion.position, collider)
    assert.deepEqual(collider, { x: west.x, z: west.z, radius: west.definition.radius * west.scale })
    assert.equal(sim.combat.targets.get(west.id), sim.target)
    assert.equal(sim.combat.targets.size, 2)
    assert.equal(sim.obstacles.length, 3)
    assert.equal(sim.other.health, 36)
    assert.equal(sim.defeats.length, cycle)
    sim.frames(1)
    assert.equal(sim.brain.status, 'idle')
  }
})

test('a dead patrol has no collision, occupied spawn retries are spaced, and patrol restarts at its first waypoint', () => {
  const sim = setup(east)
  const { x, z } = east
  sim.kill()
  for (let i = 0; i < 8; i++) sim.player.update({ x: 1, z: 0, walk: false }, 0.05)
  assert.ok(sim.player.position.x > x)
  sim.player.position.x = x
  sim.frames(300)
  assert.equal(sim.target.health, 0)
  assert.equal(sim.brain.status, 'waiting-respawn')
  assert.equal(sim.player.position.x, x)
  sim.player.position.x = x + 5
  sim.obstacles.push({ x, z, radius: 0.7 })
  sim.frames(10)
  assert.equal(sim.target.health, 0)
  sim.obstacles.pop()
  sim.frames(9)
  assert.equal(sim.target.health, 0)
  sim.frames(1)
  assert.equal(sim.target.health, 36)
  sim.frames(12)
  assert.equal(sim.brain.status, 'patrolling')
  assert.equal(east.behavior.type, 'patrol')
  assert.deepEqual(sim.motion.destination, east.behavior.points[0])
})

test('lifecycle is optional, disabled respawn leaves no body after its deadline, and invalid windows are rejected', () => {
  const revise = (lifecycle: unknown) => ({ ...catalog, definitions: catalog.definitions.map((entry) =>
    entry.kind === 'monster' ? { ...entry, lifecycle } : entry) })
  const rules = west.definition.lifecycle!
  for (const patch of [{ corpseSeconds: 1 }, { respawnSeconds: 2 }, { retrySeconds: 0 }, { deathSeconds: Infinity }]) {
    assert.throws(() => loadMap(map, revise({ ...rules, ...patch })), /lifecycle/)
  }
  const legacy = loadMap(map, revise(undefined)).monsters[0]
  const disabled = loadMap(map, revise({ ...rules, respawnSeconds: null })).monsters[0]
  for (const placement of [legacy, disabled]) {
    const sim = setup(placement)
    sim.kill()
    sim.frames(500)
    assert.equal(sim.target.health, 0)
    assert.equal(sim.brain.lifeCycleId, 1)
    assert.equal(sim.brain.corpseVisible, placement === legacy)
    assert.equal(sim.defeats.length, 1)
  }
})
