import { AnimationMixer, Bone, Group, Mesh, Quaternion, RingGeometry, MeshBasicMaterial, DoubleSide, SkinnedMesh } from 'three'
import { hero, mining as miningConfig } from '../config.ts'
import type { Motion, PlayerMotion } from '../game/movement.ts'
import { type Assets, normalizeModel } from './assets.ts'

type Pose = Motion | 'mine'

export class HeroView {
  readonly root = new Group()
  private readonly mixer: AnimationMixer
  private readonly actions
  private playing: Pose = 'idle'

  constructor({ ranger, pickaxe, locomotion, mining }: Assets) {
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
    this.tool = pickaxe.scene
    this.tool.position.set(-0.04, 0.04, 0.02)
    this.tool.rotation.set(Math.PI / 2, 0, -0.16)
    this.tool.scale.setScalar(1.12)
    this.tool.visible = false
    this.tool.traverse((object) => { if (object instanceof Mesh) object.castShadow = true })
    hand.add(this.tool)

    this.mixer = new AnimationMixer(model)
    const action = (library: Assets['mining'], name: string) => {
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
      mine: action(mining, 'TreeChopping_Loop').setDuration(miningConfig.seconds),
    }
    this.actions.idle.play()
    this.mixer.update(0)
  }

  private readonly tool: Assets['pickaxe']['scene']

  update(player: PlayerMotion, dt: number, mining: boolean): void {
    this.root.position.set(player.position.x, 0.018, player.position.z)
    this.root.rotation.y = player.facing
    const pose: Pose = mining ? 'mine' : player.motion
    this.tool.visible = mining
    if (this.playing !== pose) {
      const next = this.actions[pose]
      const previous = this.actions[this.playing]
      next.reset().play()
      previous.crossFadeTo(next, hero.animationFade, false)
      this.playing = pose
    }
    this.mixer.update(dt)
  }

  dispose(): void {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
  }
}
