import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap, type Point } from '../src/content/schema.ts'
import { Combat, playerCombatId } from '../src/game/combat.ts'

const world = loadMap(map, catalog)
const [west, center, east] = world.monsters
const near = (position: Point): Point => ({ x: position.x, z: position.z + 1 })

test('three placements share a definition and keep independent health', () => {
  assert.equal(world.monsters.length, 3)
  assert.equal(new Set(world.monsters.map(({ id }) => id)).size, 3)
  assert.equal(west.definition, center.definition)
  assert.equal(center.definition, east.definition)
  const combat = new Combat(world.fighter!, [world.training!.target, ...world.monsters])

  combat.select(west.id)
  assert.ok(combat.attack(near(west)))
  combat.select(center.id)
  assert.equal(combat.update(near(center), 2), undefined)
  assert.equal(combat.target?.health, 36)
  assert.equal(combat.targets.get(west.id)?.health, 36)

  for (let hit = 0; hit < 3; hit++) {
    assert.ok(combat.attack(near(center)))
    assert.deepEqual(combat.update(near(center), 2), {
      attackerId: playerCombatId, targetId: center.id, damage: 12, damageType: 'physical', result: 'hit', defeated: hit === 2,
    })
  }
  assert.equal(combat.attack(near(center)), false)
  combat.resetTarget()
  assert.equal(combat.target, undefined)
  combat.select(center.id)
  assert.equal(combat.target, undefined)
  assert.equal(combat.targets.get(center.id)?.health, 0)
  combat.select(east.id)
  assert.equal(combat.target?.health, 36)
  assert.equal(combat.targets.get(west.id)?.health, 36)
  assert.equal(combat.targets.get(world.training!.target.id)?.health, 60)
})

test('loading revised data changes position, collision radius, health and damage', () => {
  const definitions = catalog.definitions.map((entry) => entry.kind === 'monster'
    ? { ...entry, scale: 1.5, attributes: { ...entry.attributes, maxHealth: 45, physicalDefense: 2 } } : entry)
  const instances = map.instances.map((entry) => entry.id === west.id ? { ...entry, x: 3, scale: 2 } : entry)
  const loaded = loadMap({ ...map, instances }, { ...catalog, definitions })
  const moved = loaded.monsters[0]
  assert.equal(moved.x, 3)
  assert.equal(moved.scale, 3)
  assert.ok(loaded.obstacles.some(({ x, z, radius }) => x === 3 && z === moved.z && radius === 0.52 * 3))
  const combat = new Combat(loaded.fighter!, loaded.monsters)
  combat.select(moved.id)
  assert.equal(combat.target?.health, 45)
  assert.ok(combat.attack(near(moved)))
  assert.equal(combat.update(near(moved), 2)?.damage, 16)
  assert.equal(combat.target?.health, 29)
})

test('rejects invalid monster model, animation, speed and references', () => {
  const replace = (overrides: object) => ({ ...catalog, definitions: catalog.definitions.map((entry) => entry.kind === 'monster' ? { ...entry, ...overrides } : entry) })
  assert.throws(() => loadMap(map, replace({ model: 'missing' })), /\.model/)
  assert.throws(() => loadMap(map, replace({ animations: { idle: 'Unknown' } })), /animations\.idle/)
  assert.throws(() => loadMap(map, replace({ speed: 0 })), /\.speed/)
  assert.throws(() => loadMap({ ...map, instances: [...map.instances, map.instances[0]] }, catalog), /duplicada/)
  assert.throws(() => loadMap({ ...map, training: undefined, instances: map.instances.filter(({ id }) => id !== world.training!.target.id) }, catalog), /playerDefinitionId/)
})

