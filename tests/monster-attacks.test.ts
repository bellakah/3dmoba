import assert from 'node:assert/strict'
import { test } from 'node:test'
import map from '../src/content/aurora.json' with { type: 'json' }
import catalog from '../src/content/entities.json' with { type: 'json' }
import { loadMap, type MonsterTarget, type Obstacle } from '../src/content/schema.ts'
import { Combat, playerCombatId } from '../src/game/combat.ts'
import { stepCombatFrame } from '../src/game/encounter.ts'
import { MonsterBrain } from '../src/game/monster-behavior.ts'
import { PlayerMotion } from '../src/game/movement.ts'

const world = loadMap(map, catalog)
const [passive, neutral, aggressive] = world.monsters
const idle = { x: 0, z: 0, walk: false }

function encounter(placements: MonsterTarget[] = [aggressive], health = 100) {
  const inArena = placements.map((placement, index): MonsterTarget => ({
    ...placement, behavior: { type: 'static' }, x: index === 0 ? 1.2 : -1.2, z: 0,
  }))
  const combat = new Combat({ ...world.fighter!, initialHealth: health }, inArena)
  const player = new PlayerMotion({ ...world, spawn: { x: 0, z: 0 }, obstacles: [] })
  const playerTarget = { id: playerCombatId, position: player.position, radius: 0.42 }
  const brains = new Map(inArena.map((placement) => {
    const target = combat.targets.get(placement.id)!
    return [placement.id, new MonsterBrain(target.movement!, placement.behavior, world, () => 0, {
      hostility: placement.hostility, attackRange: target.final.attackRange,
      melee: { interval: target.final.attackInterval, contact: placement.definition.attackContactPhase! },
    })]
  }))
  const sightSolids: Obstacle[] = []
  const state = { combat, player, playerTarget, brains, obstacles: sightSolids, sightSolids }
  const frames = (count: number, input = idle) => Array.from({ length: count }, () =>
    stepCombatFrame(state, input, 0.05, 0.05)).flat()
  return { combat, player, playerTarget, brains, sightSolids, frames }
}

test('aggressive enters windup, lands one physical impact at the configured phase and keeps fighting beyond chase timeout', () => {
  const sim = encounter()
  const brain = sim.brains.get(aggressive.id)!
  assert.deepEqual(sim.frames(1), [])
  assert.equal(brain.status, 'windup')
  assert.equal(brain.attackPhase, 0)
  assert.deepEqual(sim.frames(13), [])
  assert.deepEqual(sim.frames(1), [{
    attackerId: aggressive.id, targetId: playerCombatId, damage: 4, damageType: 'physical', result: 'hit', defeated: false,
  }])
  assert.equal(brain.status, 'recovery')
  assert.equal(sim.combat.player.health, 96)
  assert.deepEqual(sim.frames(30), [])
  assert.ok(sim.frames(165).filter(({ damage }) => damage === 4).length >= 5)
  assert.notEqual(brain.status, 'returning')
})

test('passive takes damage without attacking, neutral counters only after effective damage', () => {
  for (const placement of [passive, neutral]) {
    const sim = encounter([placement])
    assert.deepEqual(sim.frames(40), [])
    sim.brains.get(placement.id)!.receiveHit(sim.playerTarget, 0)
    assert.deepEqual(sim.frames(40), [])
    sim.combat.select(placement.id)
    assert.ok(sim.combat.attack(sim.player.position))
    const events = sim.frames(40)
    assert.equal(events[0].damage, 12)
    assert.equal(events[0].targetId, placement.id)
    assert.equal(sim.combat.player.health, placement === neutral ? 96 : 100)
  }
})

test('range and sight are rechecked at contact, and cover prevents a new attack', () => {
  for (const reason of ['range', 'cover']) {
    const sim = encounter()
    const origin = { ...sim.combat.targets.get(aggressive.id)!.position }
    sim.frames(5)
    if (reason === 'range') sim.player.position.x = -1
    else sim.sightSolids.push({ x: 0.6, z: 0, radius: 0.2 })
    const [miss] = sim.frames(20)
    assert.equal(miss.result, 'miss')
    assert.equal(miss.damage, 0)
    assert.deepEqual(sim.combat.targets.get(aggressive.id)!.position, origin)
    assert.equal(sim.combat.player.health, 100)
    if (reason === 'cover') assert.deepEqual(sim.frames(60), [])
  }
})

test('lethal manual hit cancels a hostile impact in the same frame', () => {
  const sim = encounter()
  sim.combat.targets.get(aggressive.id)!.health = 12
  sim.frames(1)
  sim.combat.select(aggressive.id)
  assert.ok(sim.combat.attack(sim.player.position))
  const impacts = sim.frames(20)
  assert.equal(impacts.length, 1)
  assert.equal(impacts[0].attackerId, playerCombatId)
  assert.equal(impacts[0].defeated, true)
  assert.equal(sim.combat.player.health, 100)
  assert.equal(sim.brains.get(aggressive.id)!.attackPhase, undefined)
})

test('simultaneous strikes are ordered, capped at remaining health, and defeat stops move, attack and aggro', () => {
  const second = { ...neutral, hostility: aggressive.hostility }
  const sim = encounter([aggressive, second], 6)
  sim.frames(8)
  sim.combat.select(aggressive.id)
  assert.ok(sim.combat.attack(sim.player.position))
  const hits = sim.frames(7)
  assert.deepEqual(hits.map(({ attackerId, damage }) => [attackerId, damage]), [[aggressive.id, 4], [second.id, 2]])
  assert.equal(hits.at(-1)?.defeated, true)
  assert.equal(sim.combat.player.health, 0)
  assert.equal(sim.combat.attackPose, undefined)
  assert.equal(sim.combat.attack(sim.player.position), false)
  assert.ok([...sim.brains.values()].every((brain) => brain.status === 'returning' && brain.attackPhase === undefined))
  assert.deepEqual(sim.frames(80, { ...idle, x: 1 }), [])
  assert.deepEqual(sim.player.position, { x: 0, z: 0 })
})

test('different intervals and contact phases run independently while defeated monsters stay stopped', () => {
  const second: MonsterTarget = { ...neutral, hostility: aggressive.hostility, definition: {
    ...neutral.definition, attackContactPhase: 0.25, attributes: { ...neutral.definition.attributes, attackInterval: 1.2 },
  } }
  const sim = encounter([aggressive, second])
  assert.deepEqual(sim.frames(8).map(({ attackerId }) => attackerId), [second.id])
  sim.combat.targets.get(second.id)!.health = 0
  sim.brains.get(second.id)!.defeat()
  assert.deepEqual(sim.frames(12).map(({ attackerId }) => attackerId), [aggressive.id])
})

test('attack requires a compatible registered clip paired with a finite contact fraction', () => {
  const revised = (patch: Record<string, unknown>) => ({ ...catalog, definitions: catalog.definitions.map((entry) =>
    entry.kind === 'monster' ? { ...entry, ...patch } : entry) })
  for (const phase of [0, 1, Infinity, undefined]) {
    assert.throws(() => loadMap(map, revised({ attackContactPhase: phase })), /attackContactPhase/)
  }
  const { attack, ...movement } = aggressive.definition.animations
  assert.throws(() => loadMap(map, revised({ animations: { ...movement, attack: 'Idle_Loop' } })), /animations.attack/)
  assert.equal(loadMap(map, revised({ animations: movement, attackContactPhase: undefined })).monsters[2].definition.attackContactPhase, undefined)
})
