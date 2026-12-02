import { Bone, Quaternion, type AnimationClip, type Object3D } from 'three'
import type { Assets } from './assets.ts'

export function rotationClip(model: Object3D, library: Assets['locomotion'], name: string): AnimationClip {
  const source = library.animations.find((clip) => clip.name === name)
  if (!source) throw new Error(`Animação ausente: ${name}.`)
  const clip = source.clone()
  const frame = new Quaternion()
  const offset = new Quaternion()
  for (const track of clip.tracks) {
    const name = track.name.slice(0, track.name.lastIndexOf('.'))
    const from = library.scene.getObjectByName(name)
    const to = model.getObjectByName(name)
    if (!from || !(to instanceof Bone)) throw new Error(`Rig incompatível no osso ${name}.`)
    offset.copy(to.quaternion).multiply(from.quaternion.clone().invert())
    for (let index = 0; index < track.values.length; index += 4) {
      frame.fromArray(track.values, index).premultiply(offset).normalize().toArray(track.values, index)
    }
  }
  return clip
}
