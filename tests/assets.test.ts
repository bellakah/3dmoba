import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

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

test('ships seven self-contained GLBs under the initial payload target', () => {
  const bytes = ['ranger', 'locomotion', 'pickaxe', 'mining', 'tree', 'fern', 'rock'].reduce((sum, file) => sum + readModel(file).bytes, 0)
  assert.ok(bytes < 20_000_000)
})

test('ranger has a pickaxe socket and all animation targets', () => {
  const ranger = readModel('ranger').json
  const locomotion = readModel('locomotion').json
  const mining = readModel('mining').json
  const pickaxe = readModel('pickaxe').json
  const joints = new Set(ranger.skins.flatMap((skin: { joints: number[] }) => skin.joints.map((index) => ranger.nodes[index].name)))
  assert.ok(joints.has('hand_r'))
  assert.deepEqual(locomotion.animations.map((clip: { name: string }) => clip.name), ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop'])
  assert.equal(mining.animations[0].name, 'TreeChopping_Loop')
  assert.equal(pickaxe.nodes[0].name, 'Pickaxe_Bronze')
  assert.equal(pickaxe.skins, undefined)
  for (const library of [locomotion, mining]) {
    for (const clip of library.animations) {
      assert.ok(clip.channels.length > 0)
      for (const { target } of clip.channels) {
        assert.equal(target.path, 'rotation')
        assert.ok(joints.has(library.nodes[target.node].name))
      }
    }
  }
})
