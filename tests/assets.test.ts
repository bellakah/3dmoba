import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import registry from '../src/content/monster-assets.json' with { type: 'json' }

function readModel(name: string) {
  const bytes = readFileSync(new URL(`../public/assets/${name}.glb`, import.meta.url))
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const jsonEnd = 20 + bytes.readUInt32LE(12)
  const json = JSON.parse(bytes.toString('utf8', 20, jsonEnd))
  assert.equal(json.buffers[0].uri, undefined)
  for (const view of json.bufferViews) assert.ok((view.byteOffset ?? 0) + view.byteLength <= json.buffers[0].byteLength)
  for (const image of json.images ?? []) assert.ok(Number.isInteger(image.bufferView))
  return { bytes: bytes.length, json }
}

test('ships self-contained GLBs under the initial payload target', () => {
  const names = ['ranger', 'locomotion', 'pickaxe', 'mining', 'tree', 'fern', 'rock', 'training-dummy', 'sword', 'combat', 'monster-death']
  const bytes = names.reduce((sum, file) => sum + readModel(file).bytes, 0)
  assert.ok(bytes < 20_000_000)
})

test('Death01 binds to the monster rig and has only rotations and vertical pelvis translation', () => {
  const { file, deathLibrary, deathClips } = registry.models['wraith-ranger']
  const ranger = readModel(file).json
  const death = readModel(deathLibrary).json
  const joints = new Set(ranger.skins.flatMap((skin: { joints: number[] }) => skin.joints.map((index) => ranger.nodes[index].name)))
  assert.deepEqual(death.animations.map(({ name }: { name: string }) => name), deathClips)
  const bytes = readFileSync(new URL(`../public/assets/${deathLibrary}.glb`, import.meta.url))
  const binaryStart = 28 + bytes.readUInt32LE(12)
  const clip = death.animations[0]
  const translations = clip.channels.filter(({ target }: { target: { path: string } }) => target.path !== 'rotation')
  assert.equal(translations.length, 1)
  assert.equal(death.nodes[translations[0].target.node].name, 'pelvis')
  assert.equal(translations[0].target.path, 'translation')
  const accessor = death.accessors[clip.samplers[translations[0].sampler].output]
  const start = binaryStart + death.bufferViews[accessor.bufferView].byteOffset + accessor.byteOffset
  for (let frame = 0; frame < accessor.count; frame++) {
    assert.equal(bytes.readFloatLE(start + frame * 12), 0)
    assert.equal(bytes.readFloatLE(start + frame * 12 + 4), 0)
  }
  assert.ok(bytes.readFloatLE(start + (accessor.count - 1) * 12 + 8) < bytes.readFloatLE(start + 8))
  assert.ok(clip.channels.every(({ target }: { target: { node: number } }) => joints.has(death.nodes[target.node].name)))
})

test('ranger has a hand socket and compatible mining and combat animation targets', () => {
  const ranger = readModel('ranger').json
  const locomotion = readModel('locomotion').json
  const mining = readModel('mining').json
  const combat = readModel('combat').json
  const pickaxe = readModel('pickaxe').json
  const joints = new Set(ranger.skins.flatMap((skin: { joints: number[] }) => skin.joints.map((index) => ranger.nodes[index].name)))
  assert.ok(joints.has('hand_r'))
  assert.deepEqual(locomotion.animations.map((clip: { name: string }) => clip.name), ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop'])
  assert.equal(mining.animations[0].name, 'TreeChopping_Loop')
  assert.equal(pickaxe.nodes[0].name, 'Pickaxe_Bronze')
  assert.equal(pickaxe.skins, undefined)
  assert.equal(combat.animations[0].name, 'Sword_Attack')
  assert.equal(readModel('sword').json.nodes[0].name, 'Sword_Bronze')
  assert.equal(readModel('training-dummy').json.skins, undefined)
  for (const library of [locomotion, mining, combat]) {
    for (const clip of library.animations) {
      assert.ok(clip.channels.length > 0)
      for (const { target } of clip.channels) {
        assert.equal(target.path, 'rotation')
        assert.ok(joints.has(library.nodes[target.node].name))
      }
    }
  }
})

test('monster visual references exist and its rotation clips bind to the model rig', () => {
  for (const { file, animationLibrary, clips, attackLibrary, attackClips, attackWeapon } of Object.values(registry.models)) {
    const model = readModel(file).json
    const joints = new Set(model.skins.flatMap((skin: { joints: number[] }) => skin.joints.map((index) => model.nodes[index].name)))
    assert.ok(joints.has('hand_r'))
    assert.equal(readModel(attackWeapon).json.nodes[0].name, 'Sword_Bronze')
    const libraries = [[animationLibrary, clips], [attackLibrary, attackClips]] as const
    for (const [asset, names] of libraries) {
      const library = readModel(asset).json
      for (const name of names) {
        const clip = library.animations.find((item: { name: string }) => item.name === name)
        assert.ok(clip?.channels.length)
        for (const { target } of clip.channels) {
          assert.equal(target.path, 'rotation')
          assert.ok(joints.has(library.nodes[target.node].name))
        }
      }
    }
  }
})
