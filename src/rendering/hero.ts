import { AnimationMixer, Bone, Group, Mesh, Quaternion, RingGeometry, MeshBasicMaterial, DoubleSide, SkinnedMesh } from 'three'
import { hero } from '../config.ts'
import type { Motion, PlayerMotion } from '../game/movement.ts'
import { type Assets, normalizeModel } from './assets.ts'

const clips = { idle: 'Idle_Loop', walk: 'Walk_Loop', run: 'Jog_Fwd_Loop' }

export class HeroView {
  readonly root = new Group()
  private readonly mixer: AnimationMixer
  private readonly actions
  private playing: Motion = 'idle'

  constructor({ ranger, sword, locomotion }: Assets) {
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
    sword.scene.position.set(-0.04, 0.09, 0.015)
    sword.scene.rotation.set(Math.PI / 2, 0, -0.16)
    sword.scene.scale.setScalar(0.82)
    hand.add(sword.scene)

    this.mixer = new AnimationMixer(model)
    const action = (motion: Motion) => {
      const source = locomotion.animations.find((clip) => clip.name === clips[motion])
      if (!source) throw new Error(`Animação ausente: ${clips[motion]}.`)
      const clip = source.clone()
      const frame = new Quaternion()
      const offset = new Quaternion()
      for (const track of clip.tracks) {
        const name = track.name.slice(0, track.name.lastIndexOf('.'))
        const from = locomotion.scene.getObjectByName(name)
        const to = model.getObjectByName(name)
        if (!from || !(to instanceof Bone)) throw new Error(`Rig incompatível no osso ${name}.`)
        offset.copy(to.quaternion).multiply(from.quaternion.clone().invert())
        for (let index = 0; index < track.values.length; index += 4) {
          frame.fromArray(track.values, index).premultiply(offset).normalize().toArray(track.values, index)
        }
      }
      return this.mixer.clipAction(clip)
    }
    this.actions = { idle: action('idle'), walk: action('walk'), run: action('run') }
    this.actions.idle.play()
    this.mixer.update(0)
  }

  update(player: PlayerMotion, dt: number): void {
    this.root.position.set(player.position.x, 0.018, player.position.z)
    this.root.rotation.y = player.facing
    if (this.playing !== player.motion) {
      const next = this.actions[player.motion]
      const previous = this.actions[this.playing]
      next.reset().play()
      previous.crossFadeTo(next, hero.animationFade, false)
      this.playing = player.motion
    }
    this.mixer.update(dt)
  }

  dispose(): void {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
  }
}
