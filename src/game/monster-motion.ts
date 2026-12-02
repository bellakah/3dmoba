import type { MapContent, MonsterTarget, Obstacle, Point } from '../content/schema.ts'

export type MonsterPace = 'walk' | 'run'
export type MonsterMotionResult = 'arrived' | 'blocked'
type Bounds = Pick<MapContent, 'halfWidth' | 'halfLength'>
export const monsterRunMultiplier = 1.6
const turnSpeed = 10

export class MonsterMotion {
  readonly spawn: Readonly<Point>
  readonly position: Point & { readonly radius: number }
  readonly direction: Point = { x: 0, z: 0 }
  readonly speed: number
  facing: number
  motion: MonsterPace | 'idle' = 'idle'
  destination?: Point
  private pace: MonsterPace = 'walk'
  private readonly animations: MonsterTarget['definition']['animations']

  constructor(target: Pick<MonsterTarget, 'x' | 'z' | 'yaw' | 'scale' | 'definition'>) {
    this.spawn = { x: target.x, z: target.z }
    this.position = { ...this.spawn, radius: target.definition.radius * target.scale }
    this.facing = target.yaw
    this.speed = target.definition.speed
    this.animations = target.definition.animations
  }

  moveTo(destination: Point, pace: MonsterPace, bounds: Bounds): boolean {
    const xLimit = bounds.halfWidth - this.position.radius
    const zLimit = bounds.halfLength - this.position.radius
    if (!this.animations[pace] || !Number.isFinite(destination.x) || !Number.isFinite(destination.z)
      || xLimit < 0 || zLimit < 0) return false
    this.destination = {
      x: Math.max(-xLimit, Math.min(xLimit, destination.x)),
      z: Math.max(-zLimit, Math.min(zLimit, destination.z)),
    }
    this.pace = pace
    return true
  }

  stop(): void {
    this.destination = undefined
    this.direction.x = this.direction.z = 0
    this.motion = 'idle'
  }

  update(obstacles: readonly Obstacle[], elapsed: number): MonsterMotionResult | undefined {
    if (!this.destination || elapsed <= 0) return
    const { x, z, radius } = this.position
    const dx = this.destination.x - x
    const dz = this.destination.z - z
    const distance = Math.hypot(dx, dz)
    if (distance === 0) {
      this.stop()
      return 'arrived'
    }

    const seconds = Math.min(elapsed, 0.05)
    const speed = this.speed * (this.pace === 'run' ? monsterRunMultiplier : 1)
    const step = Math.min(distance, speed * seconds)
    const nx = dx / distance
    const nz = dz / distance
    const blocked = obstacles.some((obstacle) => {
      if (obstacle === this.position) return false
      const ox = obstacle.x - x
      const oz = obstacle.z - z
      const clearance = radius + obstacle.radius
      const projection = ox * nx + oz * nz
      // Permit leaving an initial overlap, but never allow moving further into it.
      if (ox * ox + oz * oz < clearance ** 2 && projection <= 0) return false
      const nearest = Math.min(step, Math.max(0, projection))
      return (ox - nx * nearest) ** 2 + (oz - nz * nearest) ** 2 < clearance ** 2
    })
    if (blocked) {
      this.stop()
      return 'blocked'
    }

    const angle = Math.atan2(nx, nz) - this.facing
    this.facing += Math.atan2(Math.sin(angle), Math.cos(angle)) * -Math.expm1(-turnSpeed * seconds)
    if (step === distance) {
      this.position.x = this.destination.x
      this.position.z = this.destination.z
      this.stop()
      return 'arrived'
    } else {
      this.position.x += nx * step
      this.position.z += nz * step
      this.direction.x = nx
      this.direction.z = nz
      this.motion = this.pace
    }
  }
}

