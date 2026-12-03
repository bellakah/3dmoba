import { AnimationMixer, DoubleSide, LoopOnce, SkinnedMesh, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Vector3, type AnimationAction } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import registry from '../content/monster-assets.json' with { type: 'json' }
import { mountSword, rotationClip } from './animation.ts'
import type { CombatTarget } from '../content/schema.ts'
import type { TargetState, CombatImpact } from '../game/combat.ts'
import type { MonsterBrain } from '../game/monster-behavior.ts'
import type { Motion } from '../game/movement.ts'
import { monsterRunMultiplier } from '../game/monster-motion.ts'
import { normalizeModel, type Assets } from './assets.ts'

export class TargetView {
  readonly root = new Group()
  readonly marker: Vector3
  private readonly model
  private readonly selection
  private readonly materials = new Set<MeshStandardMaterial>()
  private flash = 0
  private readonly mixer?: AnimationMixer
  private readonly actions: Partial<Record<Motion | 'attack' | 'death', AnimationAction>> = {}
  private readonly sword?: Group
  private activeAction?: AnimationAction
  private readonly isTraining: boolean
  private lifeCycleId = 1

  constructor(assets: Assets, target: CombatTarget) {
    const definition = target.definition
    this.isTraining = definition.kind === 'training'
    this.root.position.set(target.x, 0.018, target.z)
    this.root.rotation.y = target.yaw
    this.root.scale.setScalar(target.scale)
    this.marker = new Vector3(target.x, 2.5 * target.scale, target.z)
    const spec = definition.kind === 'monster' ? registry.models[definition.model] : undefined
    const model = spec ? clone(assets.get(spec.file).scene) : assets.dummy.scene
    if (spec && definition.kind === 'monster') {
      this.mixer = new AnimationMixer(model)
      for (const motion of ['idle', 'walk', 'run'] as const) {
        const clip = definition.animations[motion]
        if (!clip) continue
        const action = this.mixer.clipAction(rotationClip(model, assets.get(spec.animationLibrary), clip))
        if (motion !== 'idle') {
          const running = motion === 'run'
          const nominalSpeed = running ? 4 : 2.5
          action.setEffectiveTimeScale(definition.speed * (running ? monsterRunMultiplier : 1) / (nominalSpeed * target.scale))
        }
        this.actions[motion] = action
      }
      if (definition.animations.attack) {
        const clip = rotationClip(model, assets.get(spec.attackLibrary), definition.animations.attack)
        this.actions.attack = this.mixer.clipAction(clip)
      }
      if (definition.animations.death) {
        const clip = rotationClip(model, assets.get(spec.deathLibrary), definition.animations.death, true)
        const death = this.mixer.clipAction(clip).setLoop(LoopOnce, 1)
        death.clampWhenFinished = true
        this.actions.death = death
      }
      this.activeAction = this.actions.idle?.play()
    }
    this.model = normalizeModel(model, spec ? 2.15 : 1.92, 'y')
    this.model.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.castShadow = true
      object.receiveShadow = true
      if (object instanceof SkinnedMesh) object.frustumCulled = false
      if (spec) {
        const tint = (original: MeshStandardMaterial) => {
          const material = original.clone()
          material.color.set(spec.tint)
          return material
        }
        if (Array.isArray(object.material)) {
          object.material = object.material.map((material) => material instanceof MeshStandardMaterial ? tint(material) : material.clone())
        } else {
          object.material = object.material instanceof MeshStandardMaterial ? tint(object.material) : object.material.clone()
        }
      }
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material instanceof MeshStandardMaterial) this.materials.add(material)
      }
    })
    if (spec && this.actions.attack) {
      // The source sword may already be attached to Kael. Each instance owns a separate scene transform.
      this.sword = assets.get(spec.attackWeapon).scene.clone()
      mountSword(model, this.sword)
    }
    const radius = target.definition.radius
    this.selection = new Mesh(
      new RingGeometry(radius + 0.07, radius + 0.16, 40),
      new MeshBasicMaterial({ color: 0xffce79, side: DoubleSide }),
    )
    this.selection.rotation.x = -Math.PI / 2
    this.selection.position.y = 0.035
    this.selection.visible = false
    this.root.add(this.model, this.selection)
  }

  update(target: TargetState, selected: boolean, impact: CombatImpact | undefined, dt: number, brain?: MonsterBrain): void {
    this.selection.visible = selected
    this.root.position.x = this.marker.x = target.position.x
    this.root.position.z = this.marker.z = target.position.z
    if (target.movement) this.root.rotation.y = target.movement.facing
    this.root.visible = this.isTraining || target.health > 0 || !!brain?.corpseVisible
    if (!this.root.visible) return
    if (brain && this.lifeCycleId !== brain.lifeCycleId) {
      this.lifeCycleId = brain.lifeCycleId
      this.mixer?.stopAllAction()
      this.activeAction = undefined
      this.flash = 0
      this.model.rotation.z = 0
    }
    const attackPhase = brain?.attackPhase
    const deathPhase = brain?.deathPhase
    if (this.sword) this.sword.visible = target.health > 0 && attackPhase !== undefined
    if (target.health || deathPhase !== undefined) {
      const action = deathPhase !== undefined ? this.actions.death
        : attackPhase === undefined ? this.actions[target.movement?.motion ?? 'idle'] : this.actions.attack
      if (action !== this.activeAction) {
        this.activeAction?.fadeOut(0.16)
        action?.reset().fadeIn(0.16).play()
        this.activeAction = action
      }
      const phase = deathPhase ?? attackPhase
      if (action && phase !== undefined) {
        action.paused = true
        action.time = phase * action.getClip().duration
      }
      this.mixer?.update(dt)
    }
    this.flash = impact?.damage ? 0.18 : Math.max(0, this.flash - dt)
    const tilt = this.isTraining && target.health === 0 ? -1.42 : this.flash * -0.8
    if (deathPhase !== undefined && !this.actions.death) this.model.rotation.z = -1.42 * deathPhase
    else this.model.rotation.z += (tilt - this.model.rotation.z) * -Math.expm1(-16 * dt)
    for (const material of this.materials) {
      material.emissive.setHex(0xff9060)
      material.emissiveIntensity = this.flash * 4.5
    }
  }

  dispose(): void {
    if (!this.mixer) return
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
  }
}
