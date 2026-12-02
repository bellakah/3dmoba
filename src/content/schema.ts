export type Point = { x: number; z: number }
export type Obstacle = Readonly<Point & { radius: number }>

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
type EntityDefinition = PropDefinition | MiningDefinition

export type MapEntity = Readonly<Point & {
  id: string
  yaw: number
  scale: number
  roof?: number
  definition: EntityDefinition
}>

export type MiningTarget = MapEntity & { definition: MiningDefinition }

export type MapContent = Readonly<{
  id: string
  halfWidth: number
  halfLength: number
  spawn: Readonly<Point>
  entities: readonly MapEntity[]
  obstacles: readonly Obstacle[]
  miningTarget: MiningTarget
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

function parseDefinition(value: unknown, field: string): EntityDefinition {
  const entry = record(value, field)
  const key = id(entry.id, `${field}.id`)
  const radius = finite(entry.radius, `${field}.radius`)
  if (radius < 0) invalid(`${field}.radius`)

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
  const definitions = new Map<string, EntityDefinition>()
  list(rawCatalog.definitions, 'catálogo.definitions').forEach((value, index) => {
    const definition = parseDefinition(value, `catálogo.definitions[${index}]`)
    if (definitions.has(definition.id)) invalid(`definição duplicada ${definition.id}`)
    definitions.set(definition.id, definition)
  })

  const mapId = id(map.id, 'mapa.id')
  const halfWidth = positive(map.halfWidth, 'mapa.halfWidth')
  const halfLength = positive(map.halfLength, 'mapa.halfLength')
  function position(data: Record<string, unknown>, field: string): Point {
    const x = finite(data.x, `${field}.x`)
    const z = finite(data.z, `${field}.z`)
    if (Math.abs(x) > halfWidth || Math.abs(z) > halfLength) invalid(`${field} fora dos limites`)
    return { x, z }
  }

  const spawn = position(record(map.spawn, 'mapa.spawn'), 'mapa.spawn')
  const targetId = id(map.miningTargetId, 'mapa.miningTargetId')
  const entities = new Map<string, MapEntity>()
  const obstacles: Obstacle[] = []
  let miningTarget: MiningTarget | undefined
  list(map.instances, 'mapa.instances').forEach((value, index) => {
    const field = `mapa.instances[${index}]`
    const entry = record(value, field)
    const key = id(entry.id, `${field}.id`)
    if (entities.has(key)) invalid(`instância duplicada ${key}`)
    const reference = id(entry.definitionId, `${field}.definitionId`)
    const definition = definitions.get(reference)
    if (!definition) invalid(`${field}.definitionId desconhecido (${reference})`)

    const scale = positive(entry.scale, `${field}.scale`)
    const yaw = finite(entry.yaw, `${field}.yaw`)
    const point = position(entry, field)
    const radius = finite(definition.radius * scale, `${field}.raio escalado`)
    const placement = { id: key, ...point, yaw, scale }
    let roof: number | undefined
    if (entry.roof !== undefined) {
      roof = finite(entry.roof, `${field}.roof`)
      if (definition.kind !== 'prop' || definition.visual !== 'house'
        || !Number.isInteger(roof) || roof < 0 || roof > 0xffffff) invalid(`${field}.roof`)
    }
    if (radius > 0) obstacles.push({ ...point, radius })
    if (definition.kind === 'mining') {
      if (key !== targetId || miningTarget) invalid('o mapa atual aceita um único alvo de mineração')
      if (radius >= definition.rules.workRange) invalid(`${field}.raio alcança a área de trabalho`)
      miningTarget = { ...placement, definition }
      entities.set(key, miningTarget)
    } else {
      entities.set(key, { ...placement, definition, roof })
    }
  })

  if (!miningTarget) invalid(`mapa.miningTargetId sem instância de mineração (${targetId})`)
  return { id: mapId, halfWidth, halfLength, spawn, entities: [...entities.values()], obstacles, miningTarget }
}
