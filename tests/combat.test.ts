import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap } from '../src/content/schema.ts'
import { Combat, createCombatant, physicalDamage } from '../src/game/combat.ts'
import { PlayerMotion } from '../src/game/movement.ts'

const idle = { x: 0, z: 0, walk: false }
const world = loadMap(map, catalog)
const training = world.training!

test('resolves a configurable training placement and separates base and final attributes', () => {
  const modifiedMap = { ...map, instances: map.instances.map((entry) => (
    entry.id === map.training.targetId ? { ...entry, x: 1.5 } : entry
  )) }
  const loaded = loadMap(modifiedMap, catalog)
  assert.equal(loaded.training?.target.x, 1.5)
  assert.equal(loaded.training?.target, loaded.entities.find(({ id }) => id === map.training.targetId))
  assert.ok(loaded.obstacles.some(({ x, z }) => x === loaded.training!.target.x && z === loaded.training!.target.z))
  const player = createCombatant(training.player.attributes)
  player.final.maxHealth += 15
  assert.equal(player.base.maxHealth, 100)
  assert.equal(player.health, 100)
  assert.equal(physicalDamage(18, 6), 12)
  assert.equal(physicalDamage(4, 6), 1)
  assert.equal(physicalDamage(0, 6), 0)
})

test('rejects incompatible references and invalid combat attributes', () => {
  assert.throws(() => loadMap({ ...map, training: { ...map.training, targetId: map.miningTargetId } }, catalog), /boneco/)
  assert.throws(() => loadMap({ ...map, training: { ...map.training, playerDefinitionId: 'copper-vein' } }, catalog), /playerDefinitionId/)
  const definitions = catalog.definitions.map((entry) => entry.kind === 'fighter'
    ? { ...entry, attributes: { ...entry.attributes, attackInterval: 0.1 } } : entry)
  assert.throws(() => loadMap(map, { ...catalog, definitions }), /attackInterval/)
})

test('approaches the target, times impacts, defeats it once and resets it', () => {
  const player = new PlayerMotion(world)
  const fight = new Combat(training)
  fight.start()
  assert.equal(fight.active, false)
  fight.select()
  fight.start()
  for (let frame = 0; frame < 30 && fight.mode === 'approaching'; frame++) fight.update(player, idle, 0.05, 0.05)
  assert.equal(fight.mode, 'attacking')
  assert.ok(Math.hypot(player.position.x - training.target.x, player.position.z - training.target.z) <= training.player.attributes.attackRange)
  const impacts: Array<{ damage: number; defeated: boolean; tick: number }> = []
  for (let tick = 1; tick <= 180; tick++) {
    const impact = fight.update(player, idle, 0.05, 0.05)
    if (impact) impacts.push({ ...impact, tick })
  }
  assert.equal(impacts.length, 5)
  assert.ok(impacts.every(({ damage }) => damage === 12))
  assert.equal(impacts[0].tick, 14)
  assert.equal(impacts[1].tick - impacts[0].tick, 31)
  assert.equal(impacts.filter(({ defeated }) => defeated).length, 1)
  assert.equal(fight.mode, 'defeated')
  assert.equal(fight.target.health, 0)
  fight.resetTarget()
  assert.equal(fight.mode, 'idle')
  assert.equal(fight.target.health, 60)
})

test('manual movement cancels combat and collision prevents an obstructed approach', () => {
  const wall = { x: -2.6, z: 2.4, radius: 0.9 }
  const player = new PlayerMotion({ ...world, obstacles: [...world.obstacles, wall] })
  const fight = new Combat(training)
  fight.select()
  fight.start()
  for (let step = 0; step < 60 && fight.active; step++) assert.equal(fight.update(player, idle, 0.05, 0.05), undefined)
  assert.equal(fight.mode, 'blocked')
  assert.ok(Math.hypot(player.position.x - wall.x, player.position.z - wall.z) >= wall.radius)
  fight.start()
  fight.update(player, { x: -1, z: 0, walk: false }, 0.05, 0.05)
  assert.equal(fight.active, false)
  assert.equal(fight.target.health, 60)
  fight.deselect()
  assert.equal(fight.selected, false)
})

test('loads initial health and limits the last impact to the remaining health', () => {
  const definitions = catalog.definitions.map((entry) => entry.kind === 'training'
    ? { ...entry, initialHealth: 7 } : entry)
  const custom = loadMap(map, { ...catalog, definitions })
  const player = new PlayerMotion(custom)
  player.position.x = training.target.x
  player.position.z = training.target.z - 1.6
  const fight = new Combat(custom.training!)
  assert.equal(fight.target.health, 7)
  fight.select()
  fight.start()
  fight.update(player, idle, 0.05, 0.05)
  fight.update(player, idle, 0.05, 0.25)
  fight.update(player, idle, 0.05, 0.25)
  assert.deepEqual(fight.update(player, idle, 0.05, 0.25), { damage: 7, defeated: true })
  assert.equal(fight.target.health, 0)
})
