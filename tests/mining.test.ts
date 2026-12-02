import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadAurora } from '../src/content/aurora.ts'
import { Mining } from '../src/game/mining.ts'
import { PlayerMotion } from '../src/game/movement.ts'
import { LocalProgress } from '../src/game/save.ts'

const idle = { x: 0, z: 0, walk: false }
const village = loadAurora()
const mining = village.miningTarget
const rules = mining.definition.rules

test('approaches the vein from the spawn and grants copper and XP per complete action', () => {
  const player = new PlayerMotion(village)
  const awards: object[] = []
  const activity = new Mining(mining, { copper: 0, xp: 0 }, (progress) => awards.push({ ...progress }))
  activity.start(player.position)
  for (let frame = 0; frame < 30 && activity.state(player.position).mode !== 'mining'; frame++) {
    activity.update(player, idle, 0.05, 0.05)
  }
  assert.equal(activity.state(player.position).mode, 'mining')
  assert.ok(Math.hypot(player.position.x - mining.x, player.position.z - mining.z) <= rules.workRange)
  for (let i = 0; i < 11; i++) activity.update(player, idle, 0.05, 0.25)
  assert.equal(awards.length, 0)
  assert.ok(activity.state(player.position).fraction > 0.9)
  activity.update(player, idle, 0.05, 0.25)
  assert.deepEqual(awards, [{ copper: 1, xp: 10 }])

  activity.update(player, idle, 0.05, 0.25)
  activity.stop()
  assert.equal(activity.state(player.position).fraction, 0)
  activity.start(player.position)
  activity.update(player, idle, 0.05, 0.05)
  activity.update(player, { x: -1, z: 0, walk: false }, 0.05, 0.05)
  assert.equal(activity.state(player.position).mode, 'idle')
  assert.equal(awards.length, 1)
})

test('rejects mining beyond the interaction range', () => {
  const player = new PlayerMotion(village)
  player.position.x = rules.selectRange + 1
  const activity = new Mining(mining, { copper: 0, xp: 0 }, () => assert.fail('No award expected'))
  activity.start(player.position)
  assert.equal(activity.state(player.position).mode, 'idle')
})

test('restores earned progress and tolerates unavailable or malformed storage', () => {
  const data = new Map<string, string>()
  const getStorage = () => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
  })
  new LocalProgress(getStorage).write({ copper: 3, xp: 30 })
  assert.deepEqual(new LocalProgress(getStorage).progress, { copper: 3, xp: 30 })
  const key = data.keys().next().value!
  data.set(key, '{broken')
  assert.deepEqual(new LocalProgress(getStorage).progress, { copper: 0, xp: 0 })

  const blocked = new LocalProgress(() => { throw new Error('Storage disabled') })
  assert.equal(blocked.available, false)
  blocked.write({ copper: 2, xp: 20 })
  assert.equal(blocked.available, false)
})
