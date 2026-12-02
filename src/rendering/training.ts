import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Vector3 } from 'three'
import type { TrainingTarget } from '../content/schema.ts'
import type { Combat, CombatImpact } from '../game/combat.ts'
import { normalizeModel, type Assets } from './assets.ts'

export class TrainingView {
  readonly root = new Group()
  readonly marker: Vector3
  private readonly model
  private readonly selection
  private readonly materials = new Set<MeshStandardMaterial>()
  private flash = 0

  constructor(dummy: Assets['dummy'], target: TrainingTarget) {
    this.root.position.set(target.x, 0.018, target.z)
    this.root.rotation.y = target.yaw
    this.root.scale.setScalar(target.scale)
    this.marker = new Vector3(target.x, 2.5 * target.scale, target.z)
    this.model = normalizeModel(dummy.scene, 1.92, 'y')
    this.model.traverse((object) => {
      if (!(object instanceof Mesh)) return
      object.castShadow = true
      object.receiveShadow = true
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material instanceof MeshStandardMaterial) this.materials.add(material)
      }
    })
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

  update(combat: Combat, impact: CombatImpact | undefined, dt: number): void {
    this.selection.visible = combat.selected
    this.flash = impact?.damage ? 0.18 : Math.max(0, this.flash - dt)
    const tilt = combat.target.health > 0 ? this.flash * -0.8 : -1.42
    this.model.rotation.z += (tilt - this.model.rotation.z) * -Math.expm1(-16 * dt)
    for (const material of this.materials) {
      material.emissive.setHex(0xff9060)
      material.emissiveIntensity = this.flash * 4.5
    }
  }
}
