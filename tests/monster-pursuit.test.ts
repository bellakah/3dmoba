import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap, type Obstacle, type Point } from '../src/content/schema.ts'
import { Combat } from '../src/game/combat.ts'
import { MonsterBrain, type PursuitTarget } from '../src/game/monster-behavior.ts'
import { MonsterMotion } from '../src/game/monster-motion.ts'

const world = loadMap(map, catalog)
const [west, center, east] = world.monsters
const range = east.definition.attributes.attackRange

function scenario(placement = east) {
  const motion = new MonsterMotion(placement)
  const brain = new MonsterBrain(motion, placement.behavior, world, () => 0, {
    hostility: placement.hostility, attackRange: range,
  })
  const hero: Point & { radius: number } = { x: placement.x - 3, z: placement.z, radius: 0.34 }
  const player: PursuitTarget = { id: 'kael', position: hero, radius: hero.radius }
  function frames(count: number, solids: Obstacle[] = [], targets: PursuitTarget[] = [player]) {
    for (let i = 0; i < count; i++) brain.update([hero, ...solids], 0.05, targets, solids)
  }
  return { brain, motion, hero, player, frames }
}

test('passive ignores both proximity and hits, neutral requires positive actual damage', () => {
  const passive = scenario(west)
  passive.brain.receiveHit(passive.player, 12)
  passive.frames(60)
  assert.equal(passive.brain.status, 'idle')
  assert.equal(passive.motion.position.x, west.x)

  const neutral = scenario(center)
  neutral.hero.x = center.x - 1.5
  neutral.brain.receiveHit(neutral.player, 0)
  neutral.frames(3)
  assert.equal(neutral.brain.status, 'waiting')
  const combat = new Combat(world.fighter!, [center])
  combat.select(center.id)
  assert.ok(combat.attack(neutral.hero))
  const impact = combat.update(neutral.hero, 0.8)!
  assert.equal(impact.damage, 12)
  neutral.brain.receiveHit(neutral.player, impact.damage)
  assert.equal(neutral.brain.status, 'chasing')
  neutral.frames(5)
  assert.equal(neutral.brain.status, 'in-range')
  assert.equal(combat.player.health, 100)
})

test('aggressive uses range and solid sight, runs to the moving target and stops safely', () => {
  const sim = scenario({ ...east, behavior: { type: 'static' } })
  sim.hero.x = east.x - 5
  sim.frames(6)
  assert.equal(sim.brain.status, 'idle')
  sim.hero.x = east.x - 3
  sim.frames(8, [{ x: east.x - 1.5, z: east.z, radius: 0.5 }])
  assert.equal(sim.brain.status, 'idle')
  sim.frames(5)
  assert.equal(sim.motion.motion, 'run')
  sim.hero.z += 1
  sim.frames(24)
  const stopped = { ...sim.motion.position }
  assert.equal(sim.brain.status, 'in-range')
  assert.ok(Math.hypot(stopped.x - sim.hero.x, stopped.z - sim.hero.z) <= range)
  assert.ok(Math.hypot(stopped.x - sim.hero.x, stopped.z - sim.hero.z) >= stopped.radius + sim.hero.radius)
  const before = sim.motion.facing
  sim.hero.z -= 0.15
  sim.frames(4)
  assert.deepEqual(sim.motion.position, stopped)
  assert.notEqual(sim.motion.facing, before)
  sim.hero.z += 2.8
  sim.frames(8)
  assert.equal(sim.brain.status, 'chasing')
})

test('leash and lost targets lead back to spawn and resume the patrol', () => {
  for (const lostTarget of [false, true]) {
    const sim = scenario()
    sim.frames(6)
    assert.equal(sim.brain.status, 'chasing')
    sim.hero.x = east.x - 10
    const candidates = lostTarget ? [] : [sim.player]
    sim.frames(1, [], candidates)
    assert.equal(sim.brain.status, 'returning')
    for (let i = 0; i < 50 && sim.brain.status === 'returning'; i++) sim.frames(1, [], candidates)
    assert.deepEqual(sim.motion.position, { ...sim.motion.spawn, radius: sim.motion.position.radius })
    assert.equal(sim.brain.status, 'waiting')
    sim.frames(14, [], candidates)
    assert.equal(sim.brain.status, 'patrolling')
  }
})

test('blocked pursuit gives up, return uses spaced collision-checked retries, and defeat ends all action', () => {
  const sim = scenario()
  sim.frames(5)
  const wall = { x: sim.motion.position.x - 0.75, z: east.z, radius: 0.25 }
  for (let i = 0; i < 45 && sim.brain.status !== 'returning'; i++) sim.frames(1, [wall])
  assert.equal(sim.brain.status, 'returning')
  const returnWall = { x: east.x, z: east.z, radius: 0.3 }
  sim.frames(8, [returnWall], [])
  assert.equal(sim.brain.status, 'returning')
  assert.notEqual(sim.motion.position.x, east.x)
  let attempts = 0
  const moveTo = sim.motion.moveTo.bind(sim.motion)
  sim.motion.moveTo = (...args) => { attempts++; return moveTo(...args) }
  sim.frames(20, [returnWall], [])
  assert.ok(attempts >= 1 && attempts <= 5)
  sim.brain.defeat()
  const stopped = { ...sim.motion.position }
  sim.frames(200, [], [])
  assert.deepEqual(sim.motion.position, stopped)
  assert.equal(sim.brain.status, 'defeated')
  assert.equal(sim.motion.destination, undefined)
})

test('in-range time counts toward the chase limit and older data defaults to passive', () => {
  const sim = scenario()
  sim.hero.x = east.x - 1.2
  sim.frames(1)
  assert.equal(sim.brain.status, 'in-range')
  for (let i = 0; i < 200 && sim.brain.status === 'in-range'; i++) sim.frames(1)
  assert.equal(sim.brain.status, 'returning')
  const legacy = { ...map, instances: map.instances.map((entry) => ({ ...entry, hostility: undefined })) }
  const noProfiles = { ...catalog, definitions: catalog.definitions.map((entry) => ({ ...entry, hostility: undefined })) }
  assert.ok(loadMap(legacy, noProfiles).monsters.every(({ hostility }) => hostility.type === 'passive'))
  assert.throws(() => loadMap(map, noProfiles), /hostility/)
  const changed = (field: string, value: unknown) => ({
    ...catalog,
    definitions: catalog.definitions.map((entry) => entry.hostility
      ? { ...entry, hostility: { ...entry.hostility, aggressive: { ...entry.hostility.aggressive, [field]: value } } } : entry),
  })
  for (const [field, value] of [['leashRadius', 1], ['detectionRadius', Infinity], ['updateInterval', 0],
    ['chaseTimeout', 0.1], ['blockTimeout', -1], ['returnPace', 'teleport']] as const) {
    assert.throws(() => loadMap(map, changed(field, value)), new RegExp(field))
  }
})
