import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap } from '../src/content/schema.ts'
import { Mining } from '../src/game/mining.ts'
import { PlayerMotion } from '../src/game/movement.ts'

test('loads Aurora placements and resolves a single mining target shared by the world', () => {
  const world = loadMap(map, catalog)
  assert.equal(world.id, 'aurora-village')
  assert.deepEqual(world.spawn, { x: -4, z: 1 })
  assert.equal(world.entities.length, 55)
  assert.equal(world.obstacles.length, 31)
  assert.equal(world.miningTarget, world.entities.find(({ id }) => id === 'trail-copper-vein'))
  assert.deepEqual(world.obstacles.find(({ x, z }) => x === 0 && z === -2.4), { x: 0, z: -2.4, radius: 1.05 })

  const trees = world.entities.filter(({ definition }) => definition.id === 'common-tree')
  assert.equal(trees.length, 16)
  assert.equal(trees[0].definition, trees[1].definition)
  assert.notEqual(trees[0].id, trees[1].id)
})

test('rejects unknown versions, duplicate IDs, missing references and invalid placements', () => {
  assert.throws(() => loadMap({ ...map, version: 2 }, catalog), /mapa.version/)
  assert.throws(() => loadMap(map, { ...catalog, version: 2 }), /catálogo.version/)
  assert.throws(() => loadMap(map, { ...catalog, definitions: [...catalog.definitions, catalog.definitions[0]] }), /definição duplicada/)
  assert.throws(() => loadMap({ ...map, instances: [...map.instances, map.instances[0]] }, catalog), /instância duplicada/)
  assert.throws(() => loadMap({ ...map, miningTargetId: 'unknown' }, catalog), /alvo de mineração/)
  const instances = [...map.instances]
  instances[0] = { ...instances[0], definitionId: 'unknown' }
  assert.throws(() => loadMap({ ...map, instances }, catalog), /definitionId desconhecido/)
  instances[0] = { ...map.instances[0], x: map.halfWidth + 1 }
  assert.throws(() => loadMap({ ...map, instances }, catalog), /fora dos limites/)
  instances[0] = { ...map.instances[0], scale: 0 }
  assert.throws(() => loadMap({ ...map, instances }, catalog), /scale/)
})

test('changes spawn, mining target, collider and rewards through content alone', () => {
  const world = loadMap({
    ...map, spawn: { x: 3, z: -2.4 },
    instances: map.instances.map((entity) => entity.id === map.miningTargetId ? { ...entity, x: 4, scale: 0.8 } : entity),
  }, {
    ...catalog,
    definitions: catalog.definitions.map((entry) => entry.kind === 'mining'
      ? { ...entry, rules: { ...entry.rules, seconds: 0.5, copper: 2, xp: 12, xpPerLevel: 12 } }
      : entry),
  })
  const player = new PlayerMotion(world)
  const progress = { copper: 0, xp: 0 }
  const activity = new Mining(world.miningTarget, progress, () => {})
  assert.deepEqual(player.position, { x: 3, z: -2.4 })
  assert.ok(world.obstacles.some(({ x, z, radius }) => x === 4 && z === -2.4 && radius === 1.05 * 0.8))
  assert.ok(!world.obstacles.some(({ x, z }) => x === 0 && z === -2.4))
  activity.start(player.position)
  const idle = { x: 0, z: 0, walk: false }
  activity.update(player, idle, 0.05, 0.05)
  activity.update(player, idle, 0.05, 0.25)
  assert.deepEqual(progress, { copper: 0, xp: 0 })
  activity.update(player, idle, 0.05, 0.25)
  assert.deepEqual(progress, { copper: 2, xp: 12 })
  assert.equal(activity.state(player.position).level, 2)
})
