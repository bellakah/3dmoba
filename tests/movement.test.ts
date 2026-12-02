import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hero } from '../src/config.ts'
import { loadAurora } from '../src/content/aurora.ts'
import { PlayerMotion } from '../src/game/movement.ts'

const village = loadAurora()

test('normalizes diagonal speed and keeps movement time-based', () => {
  const diagonal = new PlayerMotion(village)
  const straight = new PlayerMotion(village)
  for (let frame = 0; frame < 30; frame++) diagonal.update({ x: 1, z: 1, walk: false }, 1 / 60)
  for (let frame = 0; frame < 15; frame++) straight.update({ x: 1, z: 0, walk: false }, 1 / 30)
  const distance = Math.hypot(diagonal.position.x - village.spawn.x, diagonal.position.z - village.spawn.z)
  assert.ok(Math.abs(distance - (straight.position.x - village.spawn.x)) < 1e-9)
})

test('switches between idle, walking and running for keyboard and touch', () => {
  const player = new PlayerMotion(village)
  player.update({ x: 0.09, z: 0, walk: false }, 0.04)
  assert.equal(player.motion, 'idle')
  player.update({ x: 1, z: 0, walk: true }, 0.04)
  assert.equal(player.motion, 'walk')
  player.update({ x: 0.45, z: 0, walk: false }, 0.04)
  assert.equal(player.motion, 'walk')
  player.update({ x: 1, z: 0, walk: false }, 0.04)
  assert.equal(player.motion, 'run')
})

test('keeps the hero inside the village after a large number of updates', () => {
  const player = new PlayerMotion(village)
  player.position.x = -2
  for (let frame = 0; frame < 260; frame++) player.update({ x: 0, z: 1, walk: false }, 0.04)
  assert.equal(player.position.z, village.halfLength - hero.radius)
})

test('blocks movement into rocks, tree trunks, buildings and the copper vein', () => {
  for (const id of ['boulder-1', 'tree-1', 'cottage-square', 'trail-copper-vein']) {
    const entity = village.entities.find((entity) => entity.id === id)!
    const obstacle = village.obstacles.find(({ x, z }) => x === entity.x && z === entity.z)!
    const player = new PlayerMotion(village)
    player.position.x = obstacle.x - obstacle.radius - hero.radius - 0.03
    player.position.z = obstacle.z
    const startX = player.position.x
    player.update({ x: 1, z: 0, walk: false }, 0.8)
    assert.equal(player.position.x, startX)
    assert.equal(player.motion, 'idle')
  }
})
