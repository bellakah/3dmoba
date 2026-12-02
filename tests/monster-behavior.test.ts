import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap, type Obstacle } from '../src/content/schema.ts'
import { Combat } from '../src/game/combat.ts'
import { MonsterBrain } from '../src/game/monster-behavior.ts'
import { MonsterMotion } from '../src/game/monster-motion.ts'

const world = loadMap(map, catalog)
const [west, center, east] = world.monsters

test('Aurora monsters maintain three independent behaviors with real world colliders', () => {
  const motions = world.monsters.map((target) => new MonsterMotion(target))
  const targets = world.monsters.map((target, i) => new MonsterBrain(motions[i], target.behavior, world, () => 0.5))
  const obstacles = [...world.obstacles.filter(({ monsterId }) => !monsterId), ...motions.map(({ position }) => position)]
  const patrol = east.behavior
  assert.equal(patrol.type, 'patrol')
  assert.equal(center.behavior.type, 'wander')
  const visited: number[] = []
  const [staticMotion, wanderMotion, patrolMotion] = motions
  let wandered = false
  for (let frame = 0; frame < 360; frame++) {
    for (const brain of targets) brain.update(obstacles, 0.05)
    const { x, z } = wanderMotion.position
    const distance = Math.hypot(x - center.x, z - center.z)
    assert.ok(distance <= center.behavior.radius)
    wandered ||= distance > 0.5 && wanderMotion.motion === 'walk'
    const i = patrol.points.findIndex((point) => point.x === patrolMotion.position.x && point.z === patrolMotion.position.z)
    if (i >= 0 && (visited.length || i === 0) && visited.at(-1) !== i) visited.push(i)
  }
  assert.deepEqual(visited.slice(0, 5), [0, 1, 2, 3, 0])
  assert.ok(wandered)
  assert.deepEqual(staticMotion.position, { ...staticMotion.spawn, radius: staticMotion.position.radius })
  assert.equal(targets[0].status, 'idle')
})

test('a blocked patrol waits in simulation time, then follows the configured recovery policy', () => {
  const patrol = east.behavior
  assert.equal(patrol.type, 'patrol')
  for (const blocked of ['retry', 'skip'] as const) {
    const motion = new MonsterMotion(east)
    const settings = { ...patrol, blocked, waitMin: 0, waitMax: 0, decisionInterval: 0.5 }
    const brain = new MonsterBrain(motion, settings, world, () => 0)
    const wall: Obstacle = { x: east.x + 0.61, z: east.z, radius: 0.2 }
    brain.update([wall], 0.5)
    assert.deepEqual(motion.destination, patrol.points[0])
    brain.update([wall], 0.05)
    assert.equal(brain.status, 'waiting')
    assert.equal(motion.destination, undefined)
    assert.equal(motion.position.x, east.x)
    for (let i = 0; i < 100; i++) brain.update([wall], 0)
    brain.update([wall], 0.49)
    assert.equal(motion.destination, undefined)
    brain.update([wall], 0.02)
    assert.deepEqual(motion.destination, patrol.points[blocked === 'retry' ? 0 : 1])
  }
})

test('wandering respects the disk and map margin when sampling next to a boundary', () => {
  assert.equal(center.behavior.type, 'wander')
  const motion = new MonsterMotion({ ...center, x: world.halfWidth - 0.5 })
  const settings = { ...center.behavior, radius: 4 }
  const samples = [0, 0, 0.9]
  const brain = new MonsterBrain(motion, settings, world, () => samples.shift() ?? 0)
  brain.update([], 0.75)
  assert.deepEqual(motion.destination, { x: world.halfWidth - motion.position.radius, z: center.z })
  brain.update([], 0.05)
  assert.equal(motion.position.x, world.halfWidth - motion.position.radius)
  assert.equal(brain.status, 'waiting')
})

test('a manual order suspends autonomous decisions until resumed for that instance', () => {
  const motion = new MonsterMotion(east)
  const brain = new MonsterBrain(motion, east.behavior, world, () => 0)
  brain.setManual(true)
  assert.ok(motion.moveTo({ x: east.x + 1, z: east.z }, 'run', world))
  brain.update([], 0.05)
  assert.equal(motion.motion, 'run')
  brain.setManual(false)
  assert.equal(motion.destination, undefined)
  assert.equal(brain.status, 'waiting')
  brain.update([], 0.5)
  assert.equal(brain.status, 'patrolling')
})

test('lethal manual combat prevents a creature from deciding or moving again', () => {
  const combat = new Combat(world.fighter!, [center, west])
  const target = combat.targets.get(center.id)!
  const motion = target.movement!
  const brain = new MonsterBrain(motion, center.behavior, world, () => 0.5)
  brain.update([], 1.5)
  brain.update([], 0.05)
  const player = { x: target.position.x - 1, z: target.position.z }
  target.health = 12
  combat.select(center.id)
  assert.ok(combat.attack(player))
  assert.equal(combat.update(player, 0.8)?.defeated, true)
  assert.equal(motion.destination, undefined)
  brain.defeat()
  const defeatedAt = { ...motion.position }
  brain.setManual(true)
  brain.update([], 20)
  assert.deepEqual(motion.position, defeatedAt)
  assert.equal(brain.status, 'defeated')
  assert.equal(combat.targets.get(west.id)?.health, 36)
})

test('validates behavior profiles and routes while accepting legacy static monsters', () => {
  const legacyMap = { ...map, instances: map.instances.map((entry) => ({ ...entry, behavior: undefined, patrolPoints: undefined })) }
  const legacyCatalog = { ...catalog, definitions: catalog.definitions.map((entry) => ({ ...entry, behaviors: undefined })) }
  assert.ok(loadMap(legacyMap, legacyCatalog).monsters.every(({ behavior }) => behavior.type === 'static'))
  assert.throws(() => loadMap(map, legacyCatalog), /\.behavior/)
  const withEast = (patch: Record<string, unknown>) => ({
    ...map, instances: map.instances.map((entry) => entry.id === east.id ? { ...entry, ...patch } : entry),
  })
  assert.throws(() => loadMap(withEast({ patrolPoints: [] }), catalog), /patrolPoints/)
  assert.throws(() => loadMap(withEast({ patrolPoints: [{ x: map.halfWidth, z: 0 }, { x: 0, z: 0 }] }), catalog), /patrolPoints\[0\]/)
  assert.throws(() => loadMap(withEast({ behavior: 'static' }), catalog), /patrolPoints/)
  const withWander = (patch: Record<string, unknown>) => ({
    ...catalog, definitions: catalog.definitions.map((entry) => entry.behaviors
      ? { ...entry, behaviors: { ...entry.behaviors, wander: { ...entry.behaviors.wander, ...patch } } } : entry),
  })
  assert.throws(() => loadMap(map, withWander({ decisionInterval: 0 })), /decisionInterval/)
  assert.throws(() => loadMap(map, withWander({ waitMax: 0 })), /waitMin\/waitMax/)
  assert.throws(() => loadMap(map, withWander({ radius: -1 })), /radius/)
  assert.throws(() => loadMap(map, withWander({ blocked: 'skip' })), /blocked/)
})
