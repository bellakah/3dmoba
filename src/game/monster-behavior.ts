import type { MapContent, MonsterBehavior, Obstacle, Point } from '../content/schema.ts'
import type { MonsterMotion } from './monster-motion.ts'

export type BehaviorState = 'idle' | 'waiting' | 'wandering' | 'patrolling' | 'defeated'

type Bounds = Pick<MapContent, 'halfWidth' | 'halfLength'>

export class MonsterBrain {
  private state: BehaviorState = 'idle'
  private remaining = 0
  private pointIndex = 0
  private retryPoint?: Readonly<Point>
  private manual = false
  private readonly motion: MonsterMotion
  private readonly behavior: MonsterBehavior
  private readonly bounds: Bounds
  private readonly random: () => number

  constructor(motion: MonsterMotion, behavior: MonsterBehavior, bounds: Bounds, random = Math.random) {
    this.motion = motion
    this.behavior = behavior
    this.bounds = bounds
    this.random = random
    this.wait()
  }

  get status(): BehaviorState { return this.state }
  get isManual(): boolean { return this.manual }

  setManual(manual: boolean): void {
    if (this.state === 'defeated' || this.manual === manual) return
    this.manual = manual
    this.motion.stop()
    this.retryPoint = undefined
    this.state = 'idle'
    if (!manual) this.wait()
  }

  defeat(): void {
    this.motion.stop()
    this.state = 'defeated'
    this.remaining = 0
    this.retryPoint = undefined
  }

  update(obstacles: readonly Obstacle[], dt: number): void {
    if (this.state === 'defeated' || dt <= 0) return
    if (this.manual) {
      this.motion.update(obstacles, dt)
      return
    }
    const behavior = this.behavior
    if (behavior.type === 'static') return
    if (this.state === 'waiting') {
      this.remaining -= dt
      if (this.remaining > 0) return
      const point = behavior.type === 'patrol' ? behavior.points[this.pointIndex]
        : this.retryPoint ?? this.wanderPoint(behavior.radius)
      if (this.motion.moveTo(point, 'walk', this.bounds)) {
        if (behavior.type === 'wander' && behavior.blocked === 'retry') this.retryPoint = this.motion.destination
        this.state = behavior.type === 'patrol' ? 'patrolling' : 'wandering'
      } else {
        this.wait()
      }
      return
    }
    const result = this.motion.update(obstacles, dt)
    if (!result) return
    if (result === 'arrived') this.retryPoint = undefined
    if (behavior.type === 'patrol' && (result === 'arrived' || behavior.blocked === 'skip')) {
      this.pointIndex = (this.pointIndex + 1) % behavior.points.length
    }
    this.wait()
  }

  private wait(): void {
    const behavior = this.behavior
    if (behavior.type === 'static') return
    const wait = behavior.waitMin + this.random() * (behavior.waitMax - behavior.waitMin)
    this.remaining = Math.max(wait, behavior.decisionInterval)
    this.state = 'waiting'
  }

  private wanderPoint(radius: number): Point {
    const angle = this.random() * Math.PI * 2
    const distance = Math.sqrt(this.random()) * radius
    return {
      x: this.motion.spawn.x + Math.cos(angle) * distance,
      z: this.motion.spawn.z + Math.sin(angle) * distance,
    }
  }
}
