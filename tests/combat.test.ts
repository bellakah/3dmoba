import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap } from '../src/content/schema.ts'
import { Combat, createCombatant, physicalDamage, playerCombatId } from '../src/game/combat.ts'
import { PlayerMotion } from '../src/game/movement.ts'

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

const near = { x: training.target.x, z: training.target.z - 1.6 }

test('requires selection and range without moving the player', () => {
  const player = new PlayerMotion(world)
  const spawn = { ...player.position }
  const fight = new Combat(training.player, [training.target])
  assert.equal(fight.attack(near), false)
  fight.select(training.target.id)
  assert.equal(fight.attack(player.position), false)
  assert.equal(fight.update(player.position, 30), undefined)
  assert.deepEqual(player.position, spawn)
  assert.equal(fight.target!.health, 60)
})

test('applies exactly one timed impact per press and respects the interval', () => {
  const fight = new Combat(training.player, [training.target])
  fight.select(training.target.id)
  assert.equal(fight.attack(near), true)
  assert.equal(fight.update(near, 0.6), undefined)
  assert.equal(fight.attack(near), false)
  assert.deepEqual(fight.update(near, 0.06), {
    attackerId: playerCombatId, targetId: training.target.id, damage: 12, damageType: 'physical', result: 'hit', defeated: false,
  })
  assert.ok(fight.attackPose!.phase > 0.42)
  assert.equal(fight.update(near, 0.88), undefined)
  assert.equal(fight.attack(near), false)
  assert.equal(fight.update(near, 15), undefined)
  assert.equal(fight.target!.health, 48)
  assert.equal(fight.attack(near), true)
})

test('cancels a pending impact on deselection and measures range again at impact', () => {
  const fight = new Combat(training.player, [training.target])
  fight.select(training.target.id)
  fight.attack(near)
  fight.deselect()
  fight.select(training.target.id)
  assert.equal(fight.attack(near), false)
  assert.equal(fight.update(near, 2), undefined)
  assert.equal(fight.attack(near), true)
  assert.equal(fight.update(world.spawn, 0.7), undefined)
  assert.equal(fight.update(near, 1), undefined)
  assert.equal(fight.target!.health, 60)
})

test('limits finishing damage, blocks defeated targets and allows reset', () => {
  const definitions = catalog.definitions.map((entry) => entry.kind === 'training'
    ? { ...entry, initialHealth: 7 } : entry)
  const fight = new Combat(training.player, [loadMap(map, { ...catalog, definitions }).training!.target])
  fight.select(training.target.id)
  assert.equal(fight.target!.health, 7)
  assert.equal(fight.attack(near), true)
  assert.deepEqual(fight.update(near, 2), {
    attackerId: playerCombatId, targetId: training.target.id, damage: 7, damageType: 'physical', result: 'hit', defeated: true,
  })
  assert.equal(fight.target!.health, 0)
  assert.equal(fight.attack(near), false)
  fight.resetTarget()
  assert.equal(fight.target!.health, 60)
  assert.equal(fight.attack(near), true)
})
