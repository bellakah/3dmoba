import { AnimationMixer, Bone, Group, Mesh, Quaternion, RingGeometry, MeshBasicMaterial, DoubleSide, SkinnedMesh } from 'three'
import { hero } from '../config.ts'
import type { Motion, PlayerMotion } from '../game/movement.ts'
import { type Assets, normalizeModel } from './assets.ts'

type Pose = Motion | 'attack'

export class HeroView {
  readonly root = new Group()
  private readonly mixer: AnimationMixer
  private readonly actions
  private playing: Pose = 'idle'

  constructor({ ranger, locomotion, sword, combat }: Assets) {
    const model = ranger.scene
    model.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true
        if (object instanceof SkinnedMesh) object.frustumCulled = false
      }
    })
    this.root.add(normalizeModel(model, 2.15, 'y'))
    const ring = new Mesh(
      new RingGeometry(0.52, 0.59, 36),
      new MeshBasicMaterial({ color: 0xf3cc7a, side: DoubleSide, transparent: true, opacity: 0.78 }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.055
    this.root.add(ring)

    const hand = model.getObjectByName('hand_r')
    if (!(hand instanceof Bone)) throw new Error('O modelo do herói precisa do osso hand_r.')
    this.sword = sword.scene
    this.sword.position.set(-0.04, 0.09, 0.015)
    this.sword.rotation.set(Math.PI / 2, 0, -0.16)
    this.sword.scale.setScalar(0.82)
    this.sword.visible = false
    this.sword.traverse((object) => { if (object instanceof Mesh) object.castShadow = true })
    hand.add(this.sword)

    this.mixer = new AnimationMixer(model)
    const action = (library: Assets['locomotion'], name: string) => {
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
      return this.mixer.clipAction(clip)
    }
    this.actions = {
      idle: action(locomotion, 'Idle_Loop'),
      walk: action(locomotion, 'Walk_Loop'),
      run: action(locomotion, 'Jog_Fwd_Loop'),
      attack: action(combat, 'Sword_Attack'),
    }
    this.actions.idle.play()
    this.mixer.update(0)
  }

  private readonly sword: Assets['sword']['scene']

  update(player: PlayerMotion, dt: number, attack?: { phase: number; facing: number }): void {
    this.root.position.set(player.position.x, 0.018, player.position.z)
    this.root.rotation.y = attack?.facing ?? player.facing
    const pose: Pose = attack ? 'attack' : player.motion
    this.sword.visible = pose === 'attack'
    if (this.playing !== pose) {
      const next = this.actions[pose]
      const previous = this.actions[this.playing]
      next.reset().play()
      previous.crossFadeTo(next, hero.animationFade, false)
      this.playing = pose
    }
    if (attack) {
      this.actions.attack.paused = true
      this.actions.attack.time = attack.phase * this.actions.attack.getClip().duration
    }
    this.mixer.update(dt)
  }

  dispose(): void {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
  }
}
