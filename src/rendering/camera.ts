import { PerspectiveCamera, Vector3 } from 'three'
import { cameraView } from '../config.ts'
import type { Point } from '../content/schema.ts'

export class VillageCamera {
  readonly object = new PerspectiveCamera(cameraView.fov, 1, 0.1, 140)
  private readonly target = new Vector3()
  private readonly focus = new Vector3()

  resize(width: number, height: number): void {
    this.object.aspect = width / height
    this.object.fov = this.object.aspect < 1 ? 54 : cameraView.fov
    this.object.updateProjectionMatrix()
  }

  update(player: Point, seconds: number, playing: boolean): void {
    if (playing) {
      this.target.set(player.x, 0, player.z - cameraView.lookAhead)
      this.focus.lerp(this.target, -Math.expm1(-cameraView.follow * seconds))
      const zoom = this.object.aspect < 1 ? 1.12 : 1
      this.object.position.set(this.focus.x, cameraView.height * zoom, this.focus.z + cameraView.distance * zoom)
    } else {
      this.focus.set(-4, 0, -2)
      this.object.position.set(14, 29, 25)
    }
    this.object.lookAt(this.focus)
  }
}
