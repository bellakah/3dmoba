import type { Hostility, MapContent, MonsterBehavior, MonsterLifecycle, Obstacle, Point } from '../content/schema.ts'
import { hasClearSight, type MonsterMotion } from './monster-motion.ts'
import { crossesContact } from './combat.ts'

export type BehaviorState = 'idle' | 'waiting' | 'wandering' | 'patrolling' | 'chasing' | 'in-range' | 'windup' | 'recovery' | 'returning'
  | 'dying' | 'defeated' | 'waiting-respawn' | 'respawning'
export type PursuitTarget = Readonly<{ id: string; position: Readonly<Point>; radius: number }>
export type MonsterContact = Readonly<{ targetId: string; hit: boolean }>

type Bounds = Pick<MapContent, 'halfWidth' | 'halfLength'>
type Pursuit = Readonly<{ hostility: Hostility; attackRange: number; melee?: Readonly<{ interval: number; contact: number }> }>
type Hostile = Exclude<Hostility, { type: 'passive' }>

function distance(a: Readonly<Point>, b: Readonly<Point>): number {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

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
  private readonly pursuit?: Pursuit
  private targetId?: string
  private decision = 0
  private chaseTime = 0
  private blockedTime?: number
  private swing?: { elapsed: number; interval: number; contact: number }
  private readonly lifecycle?: MonsterLifecycle
  private deathTime = 0
  private nextSpawnCheck = 0
  private cycle = 1

  constructor(motion: MonsterMotion, behavior: MonsterBehavior, bounds: Bounds, random = Math.random, pursuit?: Pursuit, lifecycle?: MonsterLifecycle) {
    this.motion = motion
    this.behavior = behavior
    this.bounds = bounds
    this.random = random
    this.pursuit = pursuit
    this.lifecycle = lifecycle
    this.wait()
  }

  get status(): BehaviorState { return this.state }
  get isManual(): boolean { return this.manual }
  get lifeCycleId(): number { return this.cycle }
  private get inactive(): boolean {
    return this.state === 'dying' || this.state === 'defeated' || this.state === 'waiting-respawn'
  }
  get corpseVisible(): boolean {
    return this.inactive && (!this.lifecycle || this.deathTime < this.lifecycle.corpseSeconds)
  }
  get deathPhase(): number | undefined {
    if (this.corpseVisible && this.lifecycle) return Math.min(1, this.deathTime / this.lifecycle.deathSeconds)
  }
  get attackPhase(): number | undefined {
    if (this.swing) return this.swing.elapsed / this.swing.interval
  }

  setManual(manual: boolean): void {
    if (this.inactive || this.manual === manual) return
    this.manual = manual
    this.motion.stop()
    this.targetId = undefined
    this.swing = undefined
    this.decision = 0
    this.retryPoint = undefined
    this.state = 'idle'
    if (!manual) this.wait()
  }

  defeat(): boolean {
    if (this.inactive) return false
    this.motion.deactivate()
    this.state = this.lifecycle ? 'dying' : 'defeated'
    this.targetId = undefined
    this.swing = undefined
    this.remaining = 0
    this.retryPoint = undefined
    this.manual = false
    this.deathTime = 0
    this.nextSpawnCheck = this.lifecycle?.respawnSeconds ?? 0
    return true
  }

  advanceRespawn(dt: number, obstacles: readonly Obstacle[]): boolean {
    const lifecycle = this.lifecycle
    if (!lifecycle || !this.inactive || dt <= 0) return false
    if (lifecycle.respawnSeconds === null && !this.corpseVisible) return false
    this.deathTime += dt
    if (this.deathTime + 1e-9 >= lifecycle.deathSeconds) this.state = 'defeated'
    if (lifecycle.respawnSeconds === null || this.deathTime + 1e-9 < lifecycle.corpseSeconds) return false
    this.state = 'waiting-respawn'
    if (this.deathTime + 1e-9 < this.nextSpawnCheck) return false
    if (!this.motion.spawnIsClear(obstacles)) {
      this.nextSpawnCheck = this.deathTime + lifecycle.retrySeconds
      return false
    }
    this.motion.resetToSpawn()
    this.pointIndex = 0
    this.decision = 0
    this.chaseTime = 0
    this.blockedTime = undefined
    this.cycle++
    this.state = 'respawning'
    return true
  }

  receiveHit(source: PursuitTarget, damage: number): void {
    const rules = this.pursuit?.hostility
    if (damage <= 0 || rules?.type !== 'neutral' || !this.canAcquire()) return
    if (this.insideLeash(source, rules)) this.engage(source)
  }

  loseTarget(id: string): void {
    if (this.targetId !== id) return
    this.motion.stop()
    this.targetId = undefined
    this.swing = undefined
    this.state = 'returning'
    this.decision = 0
  }

  update(obstacles: readonly Obstacle[], dt: number, candidates: readonly PursuitTarget[] = [], sightSolids: readonly Obstacle[] = []): MonsterContact | undefined {
    if (this.inactive || dt <= 0) return
    if (this.state === 'respawning') {
      this.state = 'idle'
      this.wait()
      return
    }
    if (this.manual) {
      this.motion.update(obstacles, dt)
      return
    }
    const pursuit = this.pursuit
    if (pursuit && pursuit.hostility.type !== 'passive') {
      const result = this.updatePursuit(pursuit.hostility, pursuit.attackRange, pursuit.melee, obstacles, dt, candidates, sightSolids)
      if (result) return result === true ? undefined : result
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

  private canAcquire(): boolean {
    return !this.manual && !this.targetId && this.state !== 'returning' && this.state !== 'respawning' && !this.inactive
  }

  private insideLeash(target: PursuitTarget, rules: Hostile): boolean {
    const spawn = this.motion.spawn
    return distance(spawn, target.position) <= rules.leashRadius
      && distance(spawn, this.motion.position) <= rules.leashRadius
  }

  private engage(target: PursuitTarget): void {
    this.motion.stop()
    this.targetId = target.id
    this.state = 'chasing'
    this.chaseTime = 0
    this.blockedTime = undefined
    this.decision = 0
  }

  private updatePursuit(rules: Hostile, range: number, melee: Pursuit['melee'], obstacles: readonly Obstacle[], dt: number,
    candidates: readonly PursuitTarget[], solids: readonly Obstacle[]): boolean | MonsterContact {
    this.decision -= dt
    if (this.state === 'returning') {
      if (!this.motion.destination && this.decision <= 0) {
        this.decision = rules.updateInterval
        this.motion.moveTo(this.motion.spawn, rules.returnPace, this.bounds)
      }
      const result = this.motion.update(obstacles, dt)
      if (result) this.decision = rules.updateInterval
      if (result === 'arrived') {
        this.retryPoint = undefined
        this.state = 'idle'
        this.wait()
      }
      return true
    }

    if (this.canAcquire() && rules.type === 'aggressive' && this.decision <= 0) {
      this.decision = rules.updateInterval
      let nearest: PursuitTarget | undefined
      let radius = rules.detectionRadius
      for (const target of candidates) {
        const separation = distance(this.motion.position, target.position)
        if (separation <= radius && this.insideLeash(target, rules) && hasClearSight(this.motion.position, target.position, solids)) {
          nearest = target
          radius = separation
        }
      }
      if (nearest) this.engage(nearest)
    }
    if (!this.targetId) return false

    const target = candidates.find(({ id }) => id === this.targetId)
    const position = this.motion.position
    const separation = target ? distance(position, target.position) : Infinity
    const canHit = !!(target && melee && separation <= range && hasClearSight(position, target.position, solids))
    this.chaseTime = canHit ? 0 : this.chaseTime + dt
    if (this.blockedTime !== undefined) this.blockedTime += dt
    if (!target || !this.insideLeash(target, rules) || this.chaseTime >= rules.chaseTimeout
      || (this.blockedTime ?? 0) >= rules.blockTimeout) {
      this.loseTarget(this.targetId)
      return true
    }

    const swing = this.swing
    if (swing) {
      const previous = swing.elapsed
      swing.elapsed += dt
      const contact = crossesContact(previous, swing.elapsed, swing.interval, swing.contact)
      if (swing.elapsed >= swing.interval) {
        this.swing = undefined
        this.state = 'in-range'
      } else if (contact) {
        this.state = 'recovery'
      }
      return contact ? { targetId: target.id, hit: canHit } : true
    }
    if (separation <= range) {
      if (this.state === 'chasing') this.decision = rules.updateInterval
      this.state = 'in-range'
      this.motion.stop()
      this.motion.turnToward(target.position, dt)
      this.blockedTime = undefined
      if (melee && canHit) {
        this.swing = { elapsed: 0, ...melee }
        this.state = 'windup'
      }
      return true
    }
    if (this.decision <= 0) {
      this.state = 'chasing'
      this.decision = rules.updateInterval
      const stoppingDistance = Math.max(position.radius + target.radius + 0.01, range - 0.15)
      const advance = Math.max(0, 1 - stoppingDistance / separation)
      const destination = {
        x: position.x + (target.position.x - position.x) * advance,
        z: position.z + (target.position.z - position.z) * advance,
      }
      if (!this.motion.moveTo(destination, 'run', this.bounds)) this.motion.moveTo(destination, 'walk', this.bounds)
    }
    const result = this.motion.update(obstacles, dt)
    if (result) this.blockedTime ??= 0
    else if (this.motion.motion !== 'idle') this.blockedTime = undefined
    return true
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
