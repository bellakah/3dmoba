import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arena, hero, obstacles } from '../src/config.ts'
import { PlayerMotion } from '../src/game/movement.ts'

test('normalizes diagonal speed and keeps movement time-based', () => {
  const diagonal = new PlayerMotion()
  const straight = new PlayerMotion()
  for (let frame = 0; frame < 30; frame++) diagonal.update({ x: 1, z: 1, walk: false }, 1 / 60)
  for (let frame = 0; frame < 15; frame++) straight.update({ x: 1, z: 0, walk: false }, 1 / 30)
  const distance = Math.hypot(diagonal.position.x - arena.spawn.x, diagonal.position.z - arena.spawn.z)
  assert.ok(Math.abs(distance - (straight.position.x - arena.spawn.x)) < 1e-9)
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

test('keeps the hero inside the arena after a large number of updates', () => {
  const player = new PlayerMotion()
  for (let frame = 0; frame < 260; frame++) player.update({ x: 0, z: 1, walk: false }, 0.04)
  assert.equal(player.position.z, arena.halfLength - hero.radius)
})

test('blocks movement into rocks, tree trunks and crystal pedestals', () => {
  for (const obstacle of [arena.rocks[0], arena.trees[0], obstacles.at(-1)!]) {
    const player = new PlayerMotion()
    player.position.x = obstacle.x - obstacle.radius - hero.radius - 0.03
    player.position.z = obstacle.z
    const startX = player.position.x
    player.update({ x: 1, z: 0, walk: false }, 0.8)
    assert.equal(player.position.x, startX)
    assert.equal(player.motion, 'idle')
  }
})
