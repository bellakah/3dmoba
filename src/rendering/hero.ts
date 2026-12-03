import { AnimationMixer, Group, Mesh, RingGeometry, MeshBasicMaterial, DoubleSide, SkinnedMesh } from 'three'
import { mountSword, rotationClip } from './animation.ts'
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

    this.sword = sword.scene
    mountSword(model, this.sword)

    this.mixer = new AnimationMixer(model)
    const action = (library: Assets['locomotion'], name: string) => this.mixer.clipAction(rotationClip(model, library, name))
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
