import assert from 'node:assert/strict'
import { test } from 'node:test'
import { village, hero, mining } from '../src/config.ts'
import { PlayerMotion } from '../src/game/movement.ts'

test('normalizes diagonal speed and keeps movement time-based', () => {
  const diagonal = new PlayerMotion()
  const straight = new PlayerMotion()
  for (let frame = 0; frame < 30; frame++) diagonal.update({ x: 1, z: 1, walk: false }, 1 / 60)
  for (let frame = 0; frame < 15; frame++) straight.update({ x: 1, z: 0, walk: false }, 1 / 30)
  const distance = Math.hypot(diagonal.position.x - village.spawn.x, diagonal.position.z - village.spawn.z)
  assert.ok(Math.abs(distance - (straight.position.x - village.spawn.x)) < 1e-9)
})

test('switches between idle, walking and running for keyboard and touch', () => {
  const player = new PlayerMotion()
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
  const player = new PlayerMotion()
  player.position.x = -2
  for (let frame = 0; frame < 260; frame++) player.update({ x: 0, z: 1, walk: false }, 0.04)
  assert.equal(player.position.z, village.halfLength - hero.radius)
})

test('blocks movement into rocks, tree trunks, buildings and the copper vein', () => {
  for (const obstacle of [village.rocks[0], village.trees[0], village.houses[0], mining]) {
    const player = new PlayerMotion()
    player.position.x = obstacle.x - obstacle.radius - hero.radius - 0.03
    player.position.z = obstacle.z
    const startX = player.position.x
    player.update({ x: 1, z: 0, walk: false }, 0.8)
    assert.equal(player.position.x, startX)
    assert.equal(player.motion, 'idle')
  }
})
