import monsterAssets from './monster-assets.json' with { type: 'json' }

export type Point = { x: number; z: number }
export type Obstacle = Readonly<Point & { radius: number; monsterId?: string }>
export type MonsterLifecycle = Readonly<{
  deathSeconds: number
  corpseSeconds: number
  respawnSeconds: number | null
  retrySeconds: number
}>
type HostileType = 'neutral' | 'aggressive'
type HostilityRules = Readonly<{
  detectionRadius: number
  leashRadius: number
  updateInterval: number
  chaseTimeout: number
  blockTimeout: number
  returnPace: 'walk' | 'run'
}>
export type Hostility = Readonly<{ type: 'passive' }> | (HostilityRules & Readonly<{ type: HostileType }>)
type DecisionTiming = Readonly<{ waitMin: number; waitMax: number; decisionInterval: number }>
type WanderBehavior = DecisionTiming & Readonly<{ type: 'wander'; radius: number; blocked: 'retry' | 'resample' }>
type PatrolBehavior = DecisionTiming & Readonly<{ type: 'patrol'; blocked: 'retry' | 'skip' }>
export type MonsterBehavior =
  | Readonly<{ type: 'static' }>
  | WanderBehavior
  | (PatrolBehavior & Readonly<{ points: readonly Readonly<Point>[] }>)
export const minimumAttackInterval = 0.25

export type CombatAttributes = Readonly<{
  maxHealth: number
  physicalAttack: number
  physicalDefense: number
  attackRange: number
  attackInterval: number
}>

export type CombatProfile = Readonly<{ attributes: CombatAttributes; initialHealth: number }>
type FighterDefinition = CombatProfile & Readonly<{ id: string; kind: 'fighter' }>
type TrainingDefinition = Readonly<{
  id: string
  kind: 'training'
  radius: number
  name: string
  level: number
}> & CombatProfile

type MonsterDefinition = Readonly<{
  id: string
  kind: 'monster'
  name: string
  level: number
  radius: number
  scale: number
  speed: number
  model: keyof typeof monsterAssets.models
  animations: Readonly<Partial<Record<'idle' | 'walk' | 'run' | 'attack' | 'death', string>>>
  attackContactPhase?: number
  lifecycle?: MonsterLifecycle
  behaviors: Readonly<{ wander?: WanderBehavior; patrol?: PatrolBehavior }>
  hostility: Readonly<Partial<Record<HostileType, HostilityRules>>>
}> & CombatProfile

export type MiningRules = Readonly<{
  selectRange: number
  workRange: number
  seconds: number
  copper: number
  xp: number
  xpPerLevel: number
}>

const propVisuals = ['house', 'well', 'rock', 'tree', 'fern'] as const
type PropVisual = typeof propVisuals[number]
type PropDefinition = Readonly<{ id: string; kind: 'prop'; visual: PropVisual; radius: number }>
type MiningDefinition = Readonly<{ id: string; kind: 'mining'; radius: number; rules: MiningRules }>
type EntityDefinition = PropDefinition | MiningDefinition | TrainingDefinition | MonsterDefinition

export type MapEntity = Readonly<Point & {
  id: string
  yaw: number
  scale: number
  roof?: number
  definition: EntityDefinition
}>

export type MiningTarget = MapEntity & { definition: MiningDefinition }
export type TrainingTarget = MapEntity & { definition: TrainingDefinition }
export type MonsterTarget = MapEntity & { definition: MonsterDefinition; behavior: MonsterBehavior; hostility: Hostility }
export type CombatTarget = TrainingTarget | MonsterTarget
export type TrainingContent = Readonly<{ player: CombatProfile; target: TrainingTarget }>

export type MapContent = Readonly<{
  id: string
  halfWidth: number
  halfLength: number
  spawn: Readonly<Point>
  entities: readonly MapEntity[]
  obstacles: readonly Obstacle[]
  miningTarget: MiningTarget
  training?: TrainingContent
  fighter?: CombatProfile
  monsters: readonly MonsterTarget[]
}>

function invalid(field: string): never {
  throw new Error(`Conteúdo inválido: ${field}.`)
}

function record(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) invalid(field)
  return value as Record<string, unknown>
}

function versioned(value: unknown, field: string) {
  const data = record(value, field)
  if (data.version !== 1) invalid(`${field}.version`)
  return data
}

function list(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value)) invalid(field)
  return value
}

function id(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value)) invalid(field)
  return value
}

function finite(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) invalid(field)
  return value
}

function positive(value: unknown, field: string): number {
  const number = finite(value, field)
  if (number <= 0) invalid(field)
  return number
}

function positiveInteger(value: unknown, field: string): number {
  const number = positive(value, field)
  if (!Number.isSafeInteger(number)) invalid(field)
  return number
}

function nonnegativeInteger(value: unknown, field: string): number {
  const number = finite(value, field)
  if (!Number.isSafeInteger(number) || number < 0) invalid(field)
  return number
}

function parseAttributes(value: unknown, field: string): CombatAttributes {
  const data = record(value, field)
  const attackInterval = positive(data.attackInterval, `${field}.attackInterval`)
  if (attackInterval < minimumAttackInterval) invalid(`${field}.attackInterval abaixo de 0,25 s`)
  return {
    maxHealth: positiveInteger(data.maxHealth, `${field}.maxHealth`),
    physicalAttack: nonnegativeInteger(data.physicalAttack, `${field}.physicalAttack`),
    physicalDefense: nonnegativeInteger(data.physicalDefense, `${field}.physicalDefense`),
    attackRange: positive(data.attackRange, `${field}.attackRange`),
    attackInterval,
  }
}

function parseCombatProfile(entry: Record<string, unknown>, field: string): CombatProfile {
  const attributes = parseAttributes(entry.attributes, `${field}.attributes`)
  const initialHealth = entry.initialHealth === undefined ? attributes.maxHealth
    : nonnegativeInteger(entry.initialHealth, `${field}.initialHealth`)
  if (initialHealth > attributes.maxHealth) invalid(`${field}.initialHealth acima da vida máxima`)
  return { attributes, initialHealth }
}

function parseBehaviors(value: unknown, field: string): MonsterDefinition['behaviors'] {
  if (value === undefined) return {}
  const data = record(value, field)
  const behaviors: { wander?: WanderBehavior; patrol?: PatrolBehavior } = {}
  for (const [type, settings] of Object.entries(data)) {
    const path = `${field}.${type}`
    if (type !== 'wander' && type !== 'patrol') invalid(path)
    const entry = record(settings, path)
    const waitMin = finite(entry.waitMin, `${path}.waitMin`)
    const waitMax = finite(entry.waitMax, `${path}.waitMax`)
    if (waitMin < 0 || waitMax < waitMin) invalid(`${path}.waitMin/waitMax`)
    const timing = { waitMin, waitMax, decisionInterval: positive(entry.decisionInterval, `${path}.decisionInterval`) }
    const blocked = entry.blocked
    if (type === 'wander') {
      if (blocked !== 'retry' && blocked !== 'resample') invalid(`${path}.blocked`)
      behaviors.wander = { ...timing, type, blocked, radius: positive(entry.radius, `${path}.radius`) }
    } else {
      if (blocked !== 'retry' && blocked !== 'skip') invalid(`${path}.blocked`)
      behaviors.patrol = { ...timing, type, blocked }
    }
  }
  return behaviors
}

function parseHostility(value: unknown, field: string, clips: MonsterDefinition['animations']): MonsterDefinition['hostility'] {
  if (value === undefined) return {}
  const profiles: Partial<Record<HostileType, HostilityRules>> = {}
  for (const [type, settings] of Object.entries(record(value, field))) {
    const path = `${field}.${type}`
    if (type !== 'neutral' && type !== 'aggressive') invalid(path)
    const data = record(settings, path)
    const detectionRadius = positive(data.detectionRadius, `${path}.detectionRadius`)
    const leashRadius = positive(data.leashRadius, `${path}.leashRadius`)
    const updateInterval = positive(data.updateInterval, `${path}.updateInterval`)
    const chaseTimeout = positive(data.chaseTimeout, `${path}.chaseTimeout`)
    const blockTimeout = positive(data.blockTimeout, `${path}.blockTimeout`)
    const returnPace = data.returnPace
    if (detectionRadius > leashRadius) invalid(`${path}.leashRadius`)
    if (chaseTimeout < updateInterval) invalid(`${path}.chaseTimeout`)
    if (returnPace !== 'walk' && returnPace !== 'run') invalid(`${path}.returnPace`)
    if (!clips[returnPace]) invalid(`${path}.returnPace sem animação`)
    profiles[type] = { detectionRadius, leashRadius, updateInterval, chaseTimeout, blockTimeout, returnPace }
  }
  return profiles
}

function parseLifecycle(value: unknown, field: string): MonsterLifecycle | undefined {
  if (value === undefined) return
  const data = record(value, field)
  const deathSeconds = positive(data.deathSeconds, `${field}.deathSeconds`)
  const corpseSeconds = positive(data.corpseSeconds, `${field}.corpseSeconds`)
  const respawnSeconds = data.respawnSeconds === null ? null : positive(data.respawnSeconds, `${field}.respawnSeconds`)
  const retrySeconds = positive(data.retrySeconds, `${field}.retrySeconds`)
  if (corpseSeconds < deathSeconds) invalid(`${field}.corpseSeconds`)
  if (respawnSeconds !== null && respawnSeconds < corpseSeconds) invalid(`${field}.respawnSeconds`)
  return { deathSeconds, corpseSeconds, respawnSeconds, retrySeconds }
}

function parseDefinition(value: unknown, field: string): EntityDefinition | FighterDefinition {
  const entry = record(value, field)
  const key = id(entry.id, `${field}.id`)
  if (entry.kind === 'fighter') {
    return { id: key, kind: 'fighter', ...parseCombatProfile(entry, field) }
  }
  const radius = finite(entry.radius, `${field}.radius`)
  if (radius < 0) invalid(`${field}.radius`)

  if (entry.kind === 'training' || entry.kind === 'monster') {
    if (typeof entry.name !== 'string' || !entry.name.trim()) invalid(`${field}.name`)
    const profile = {
      id: key, radius, name: entry.name.trim(),
      level: positiveInteger(entry.level, `${field}.level`),
      ...parseCombatProfile(entry, field),
    }
    if (entry.kind === 'training') return { ...profile, kind: 'training' }
    if (typeof entry.model !== 'string' || !Object.hasOwn(monsterAssets.models, entry.model)) invalid(`${field}.model`)
    const animations = record(entry.animations, `${field}.animations`)
    const clips: Partial<Record<'idle' | 'walk' | 'run' | 'attack' | 'death', string>> = {}
    for (const [role, reference] of Object.entries(animations)) {
      if (role !== 'idle' && role !== 'walk' && role !== 'run' && role !== 'attack' && role !== 'death') invalid(`${field}.animations.${role}`)
      const asset = monsterAssets.models[entry.model as keyof typeof monsterAssets.models]
      const available = role === 'attack' ? asset.attackClips : role === 'death' ? asset.deathClips : asset.clips
      if (typeof reference !== 'string' || !available.some((clip) => clip === reference)) invalid(`${field}.animations.${role}`)
      clips[role] = reference
    }
    const behaviors = parseBehaviors(entry.behaviors, `${field}.behaviors`)
    if ((behaviors.wander || behaviors.patrol) && !clips.walk) invalid(`${field}.animations.walk`)
    const attackContactPhase = entry.attackContactPhase === undefined ? undefined
      : finite(entry.attackContactPhase, `${field}.attackContactPhase`)
    if (clips.attack ? attackContactPhase === undefined || attackContactPhase <= 0 || attackContactPhase >= 1
      : attackContactPhase !== undefined) invalid(`${field}.attackContactPhase`)
    return {
      ...profile, kind: 'monster', model: entry.model as keyof typeof monsterAssets.models,
      scale: positive(entry.scale, `${field}.scale`), speed: positive(entry.speed, `${field}.speed`),
      animations: clips, attackContactPhase, behaviors, hostility: parseHostility(entry.hostility, `${field}.hostility`, clips),
      lifecycle: parseLifecycle(entry.lifecycle, `${field}.lifecycle`),
    }
  }

  if (entry.kind === 'prop') {
    const visual = propVisuals.find((value) => value === entry.visual)
    if (!visual) invalid(`${field}.visual`)
    return { id: key, kind: 'prop', visual, radius }
  }

  if (entry.kind !== 'mining') invalid(`${field}.kind`)
  const rules = record(entry.rules, `${field}.rules`)
  const workRange = positive(rules.workRange, `${field}.rules.workRange`)
  const selectRange = positive(rules.selectRange, `${field}.rules.selectRange`)
  if (selectRange < workRange) invalid(`${field}.rules.selectRange abaixo do alcance de trabalho`)

  return {
    id: key, kind: 'mining', radius,
    rules: {
      workRange, selectRange,
      seconds: positive(rules.seconds, `${field}.rules.seconds`),
      copper: positiveInteger(rules.copper, `${field}.rules.copper`),
      xp: positiveInteger(rules.xp, `${field}.rules.xp`),
      xpPerLevel: positiveInteger(rules.xpPerLevel, `${field}.rules.xpPerLevel`),
    },
  }
}

export function loadMap(source: unknown, catalog: unknown): MapContent {
  const map = versioned(source, 'mapa')
  const rawCatalog = versioned(catalog, 'catálogo')
  const definitions = new Map<string, EntityDefinition | FighterDefinition>()
  list(rawCatalog.definitions, 'catálogo.definitions').forEach((value, index) => {
    const definition = parseDefinition(value, `catálogo.definitions[${index}]`)
    if (definitions.has(definition.id)) invalid(`definição duplicada ${definition.id}`)
    definitions.set(definition.id, definition)
  })

  const mapId = id(map.id, 'mapa.id')
  const halfWidth = positive(map.halfWidth, 'mapa.halfWidth')
  const halfLength = positive(map.halfLength, 'mapa.halfLength')
  function position(data: Record<string, unknown>, field: string, margin = 0): Point {
    const x = finite(data.x, `${field}.x`)
    const z = finite(data.z, `${field}.z`)
    if (Math.abs(x) > halfWidth - margin || Math.abs(z) > halfLength - margin) invalid(`${field} fora dos limites`)
    return { x, z }
  }

  function resolveBehavior(entry: Record<string, unknown>, definition: MonsterDefinition, radius: number, field: string): MonsterBehavior {
    const type = entry.behavior === undefined ? 'static' : entry.behavior
    if (type !== 'patrol' && entry.patrolPoints !== undefined) invalid(`${field}.patrolPoints`)
    if (type === 'static') return { type }
    if (type !== 'wander' && type !== 'patrol') invalid(`${field}.behavior`)
    position(entry, field, radius)
    if (type === 'wander' && definition.behaviors.wander) return definition.behaviors.wander
    if (type === 'patrol' && definition.behaviors.patrol) {
      const path = `${field}.patrolPoints`
      const points = list(entry.patrolPoints, path).map((value, index) => {
        const at = `${path}[${index}]`
        return position(record(value, at), at, radius)
      })
      const first = points[0]
      if (!first || !points.some(({ x, z }) => x !== first.x || z !== first.z)) invalid(path)
      return { ...definition.behaviors.patrol, points }
    }
    return invalid(`${field}.behavior`)
  }

  function resolveHostility(entry: Record<string, unknown>, definition: MonsterDefinition, radius: number, field: string): Hostility {
    const type = entry.hostility === undefined ? 'passive' : entry.hostility
    if (type === 'passive') return { type }
    if (type !== 'neutral' && type !== 'aggressive') invalid(`${field}.hostility`)
    const profile = definition.hostility[type]
    if (!profile) invalid(`${field}.hostility`)
    position(entry, field, radius)
    return { ...profile, type }
  }

  const spawn = position(record(map.spawn, 'mapa.spawn'), 'mapa.spawn')
  const targetId = id(map.miningTargetId, 'mapa.miningTargetId')
  const training = map.training === undefined ? undefined : record(map.training, 'mapa.training')
  const trainingId = training && id(training.targetId, 'mapa.training.targetId')
  const profileRef = map.playerDefinitionId ?? training?.playerDefinitionId
  const fighter = profileRef === undefined ? undefined : definitions.get(id(profileRef, 'mapa.playerDefinitionId'))
  if ((training || profileRef !== undefined) && fighter?.kind !== 'fighter') invalid('mapa.playerDefinitionId desconhecido ou incompatível')
  const entities = new Map<string, MapEntity>()
  const obstacles: Obstacle[] = []
  const monsters: MonsterTarget[] = []
  let miningTarget: MiningTarget | undefined
  let trainingTarget: TrainingTarget | undefined
  list(map.instances, 'mapa.instances').forEach((value, index) => {
    const field = `mapa.instances[${index}]`
    const entry = record(value, field)
    const key = id(entry.id, `${field}.id`)
    if (entities.has(key)) invalid(`instância duplicada ${key}`)
    const reference = id(entry.definitionId, `${field}.definitionId`)
    const definition = definitions.get(reference)
    if (!definition) invalid(`${field}.definitionId desconhecido (${reference})`)
    if (definition.kind === 'fighter') invalid(`${field}.definitionId é um perfil do jogador`)

    const scale = finite(positive(entry.scale, `${field}.scale`) * (definition.kind === 'monster' ? definition.scale : 1), `${field}.escala final`)
    const yaw = finite(entry.yaw, `${field}.yaw`)
    const point = position(entry, field)
    const radius = finite(definition.radius * scale, `${field}.raio escalado`)
    const placement = { id: key, ...point, yaw, scale }
    if (definition.kind !== 'monster' && (entry.behavior !== undefined || entry.patrolPoints !== undefined || entry.hostility !== undefined)) invalid(`${field}.behavior`)
    let roof: number | undefined
    if (entry.roof !== undefined) {
      roof = finite(entry.roof, `${field}.roof`)
      if (definition.kind !== 'prop' || definition.visual !== 'house'
        || !Number.isInteger(roof) || roof < 0 || roof > 0xffffff) invalid(`${field}.roof`)
    }
    if (radius > 0) obstacles.push(definition.kind === 'monster' ? { ...point, radius, monsterId: key } : { ...point, radius })
    if (definition.kind === 'mining') {
      if (key !== targetId || miningTarget) invalid('o mapa atual aceita um único alvo de mineração')
      if (radius >= definition.rules.workRange) invalid(`${field}.raio alcança a área de trabalho`)
      miningTarget = { ...placement, definition }
      entities.set(key, miningTarget)
    } else if (definition.kind === 'training') {
      if (key !== trainingId || trainingTarget) invalid('o mapa atual aceita um único boneco de treinamento')
      trainingTarget = { ...placement, definition }
      entities.set(key, trainingTarget)
    } else if (definition.kind === 'monster') {
      if (definition.lifecycle && definition.lifecycle.respawnSeconds !== null) position(entry, field, radius)
      const monster = {
        ...placement, definition,
        behavior: resolveBehavior(entry, definition, radius, field),
        hostility: resolveHostility(entry, definition, radius, field),
      }
      monsters.push(monster)
      entities.set(key, monster)
    } else {
      entities.set(key, { ...placement, definition, roof })
    }
  })

  if (!miningTarget) invalid(`mapa.miningTargetId sem instância de mineração (${targetId})`)
  if (trainingId && !trainingTarget) invalid('mapa.training.targetId sem instância de treinamento')
  if (monsters.length && !fighter) invalid('mapa.playerDefinitionId é necessário para monstros')
  return {
    monsters, fighter: fighter?.kind === 'fighter' ? fighter : undefined,
    id: mapId, halfWidth, halfLength, spawn, entities: [...entities.values()], obstacles, miningTarget,
    training: trainingTarget && fighter?.kind === 'fighter' ? { player: fighter, target: trainingTarget } : undefined,
  }
}
