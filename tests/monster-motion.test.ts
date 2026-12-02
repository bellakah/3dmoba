import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadAurora } from '../src/content/aurora.ts'
import { Combat } from '../src/game/combat.ts'
import { MonsterMotion } from '../src/game/monster-motion.ts'
import { PlayerMotion } from '../src/game/movement.ts'

const world = loadAurora()
const [west, center] = world.monsters
const tick = (motion: MonsterMotion, count: number, obstacles = [motion.position]) => {
  for (let frame = 0; frame < count; frame++) motion.update(obstacles, 0.05)
}

test('commands move only the chosen instance with configured paces and smooth rotation', () => {
  const one = new MonsterMotion(west)
  const other = new MonsterMotion(center)
  const destination = { x: one.spawn.x + 2, z: one.spawn.z }
  assert.ok(one.moveTo(destination, 'walk', world))
  tick(one, 1)
  assert.equal(one.motion, 'walk')
  assert.ok(Math.abs(one.position.x - one.spawn.x - one.speed * 0.05) < 1e-10)
  assert.deepEqual(one.direction, { x: 1, z: 0 })
  assert.notEqual(one.facing, west.yaw)
  assert.notEqual(one.facing, Math.PI / 2)
  assert.deepEqual({ x: other.position.x, z: other.position.z }, other.spawn)
  assert.ok(one.moveTo(destination, 'run', world))
  const before = one.position.x
  tick(one, 1)
  assert.equal(one.motion, 'run')
  assert.ok(Math.abs(one.position.x - before - one.speed * 1.6 * 0.05) < 1e-10)
  tick(one, 20)
  assert.deepEqual({ x: one.position.x, z: one.position.z }, destination)
  assert.equal(one.motion, 'idle')
  assert.equal(one.destination, undefined)
})

test('clamps to map limits and respects manual stop', () => {
  const motion = new MonsterMotion(west)
  motion.moveTo({ x: Infinity, z: 0 }, 'run', world)
  assert.equal(motion.destination, undefined)
  motion.moveTo({ x: 50, z: west.z }, 'run', world)
  tick(motion, 5)
  motion.stop()
  const stopped = motion.position.x
  tick(motion, 20)
  assert.equal(motion.position.x, stopped)
  motion.moveTo({ x: 50, z: west.z }, 'run', world)
  tick(motion, 140)
  assert.equal(motion.position.x, world.halfWidth - motion.position.radius)
})

test('sweeps solid objects and shares live monster colliders with the player', () => {
  const fast = new MonsterMotion({ ...west, definition: { ...west.definition, speed: 300 } })
  fast.moveTo({ x: west.x + 9, z: west.z }, 'run', world)
  tick(fast, 1, [{ x: west.x + 2, z: west.z, radius: 0.2 }])
  assert.equal(fast.position.x, west.x)
  assert.equal(fast.destination, undefined)

  const motion = new MonsterMotion(west)
  const blockingMonster = new MonsterMotion(center)
  motion.moveTo({ x: center.x + 3, z: center.z }, 'run', world)
  tick(motion, 25, [motion.position, blockingMonster.position])
  assert.ok(center.x - motion.position.x >= motion.position.radius + blockingMonster.position.radius)
  assert.equal(motion.motion, 'idle')
  const player = new PlayerMotion({ ...world, obstacles: [motion.position] })
  motion.position.x = world.spawn.x + 1.1
  motion.position.z = world.spawn.z
  for (let frame = 0; frame < 12; frame++) player.update({ x: 1, z: 0, walk: false }, 0.05)
  assert.ok(player.position.x < motion.position.x - motion.position.radius)
})

test('requires the configured locomotion clip before accepting a command', () => {
  const motion = new MonsterMotion({ ...west, definition: { ...west.definition, animations: {} } })
  assert.equal(motion.moveTo({ x: west.x + 1, z: west.z }, 'walk', world), false)
  assert.equal(motion.motion, 'idle')
})

test('combat reads the moving position at contact and stops movement on defeat', () => {
  const combat = new Combat(world.fighter!, [west, center])
  combat.select(west.id)
  const target = combat.target!
  const moving = target.movement!
  const player = { x: west.x - 1.5, z: west.z }
  assert.ok(combat.attack(player))
  moving.moveTo({ x: west.x + 3, z: west.z }, 'run', world)
  tick(moving, 7)
  assert.equal(combat.update(player, 0.8), undefined)
  assert.equal(target.health, 36)
  combat.update(player, 1)
  target.health = 12
  const near = { x: moving.position.x - 1, z: moving.position.z }
  assert.ok(combat.attack(near))
  assert.equal(combat.update(near, 0.8)?.defeated, true)
  assert.equal(moving.motion, 'idle')
  assert.equal(moving.destination, undefined)
  assert.equal(combat.targets.get(center.id)?.health, 36)
})

