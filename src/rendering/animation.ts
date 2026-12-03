import { Bone, Mesh, Quaternion, type AnimationClip, type Object3D } from 'three'
import type { Assets } from './assets.ts'

export function mountSword(model: Object3D, sword: Object3D): void {
  const hand = model.getObjectByName('hand_r')
  if (!(hand instanceof Bone)) throw new Error('O rig precisa do osso hand_r para a espada.')
  sword.position.set(-0.04, 0.09, 0.015)
  sword.rotation.set(Math.PI / 2, 0, -0.16)
  sword.scale.setScalar(0.82)
  sword.visible = false
  sword.traverse((object) => { if (object instanceof Mesh) object.castShadow = true })
  hand.add(sword)
}

export function rotationClip(model: Object3D, library: Assets['locomotion'], name: string, verticalPelvis = false): AnimationClip {
  const source = library.animations.find((clip) => clip.name === name)
  if (!source) throw new Error(`Animação ausente: ${name}.`)
  const clip = source.clone()
  const frame = new Quaternion()
  const offset = new Quaternion()
  for (const track of clip.tracks) {
    const separator = track.name.lastIndexOf('.')
    const name = track.name.slice(0, separator)
    const from = library.scene.getObjectByName(name)
    const to = model.getObjectByName(name)
    if (!from || !(to instanceof Bone)) throw new Error(`Rig incompatível no osso ${name}.`)
    if (verticalPelvis && track.name === 'pelvis.position') {
      // The rig's root rotates the pelvis's local Z into world Y.
      const initialHeight = track.values[2]
      for (let index = 0; index < track.values.length; index += 3) {
        track.values[index] = to.position.x
        track.values[index + 1] = to.position.y
        track.values[index + 2] += to.position.z - initialHeight
      }
      continue
    }
    if (track.name.slice(separator + 1) !== 'quaternion') throw new Error(`Canal de animação incompatível: ${track.name}.`)
    offset.copy(to.quaternion).multiply(from.quaternion.clone().invert())
    for (let index = 0; index < track.values.length; index += 4) {
      frame.fromArray(track.values, index).premultiply(offset).normalize().toArray(track.values, index)
    }
  }
  return clip
}
