import { hero } from '../config.ts'
import type { MapContent, Obstacle, Point } from '../content/schema.ts'

export type Motion = 'idle' | 'walk' | 'run'
export type MoveInput = Point & { walk: boolean }

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))

function blocked(obstacles: readonly Obstacle[], x: number, z: number): boolean {
  return obstacles.some((obstacle) => {
    if (obstacle.radius <= 0) return false
    const dx = obstacle.x - x
    const dz = obstacle.z - z
    return dx * dx + dz * dz < (obstacle.radius + hero.radius) ** 2
  })
}

export class PlayerMotion {
  readonly position: Point
  private readonly world: MapContent
  facing = Math.PI / 2
  motion: Motion = 'idle'

  constructor(world: MapContent) {
    this.world = world
    this.position = { ...world.spawn }
  }

  update(input: Readonly<MoveInput>, elapsed: number): void {
    const strength = Math.hypot(input.x, input.z)
    if (strength < 0.1) {
      this.motion = 'idle'
      return
    }

    const dt = Math.max(0, Math.min(elapsed, 0.05))
    const walk = input.walk || strength < 0.58
    const speed = walk ? hero.walkSpeed : hero.runSpeed
    const factor = speed * dt / Math.max(1, strength)
    const previousX = this.position.x
    const previousZ = this.position.z
    const nextX = clamp(previousX + input.x * factor, this.world.halfWidth - hero.radius)
    const nextZ = clamp(previousZ + input.z * factor, this.world.halfLength - hero.radius)

    // Resolve each axis so the hero can slide along an obstacle.
    if (!blocked(this.world.obstacles, nextX, previousZ)) this.position.x = nextX
    if (!blocked(this.world.obstacles, this.position.x, nextZ)) this.position.z = nextZ
    this.motion = this.position.x === previousX && this.position.z === previousZ ? 'idle' : walk ? 'walk' : 'run'
    const target = Math.atan2(input.x, input.z)
    const difference = target - this.facing
    this.facing += Math.atan2(Math.sin(difference), Math.cos(difference)) * -Math.expm1(-hero.turnSpeed * dt)
  }
}
