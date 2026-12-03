import { Box3, Mesh, Object3D, Texture, Vector3, type Material } from 'three'
import registry from '../content/monster-assets.json' with { type: 'json' }
import type { MonsterTarget } from '../content/schema.ts'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'

const names = ['ranger', 'locomotion', 'tree', 'fern', 'rock', 'training-dummy', 'sword', 'combat'] as const

export async function loadAssets(monsters: readonly MonsterTarget[], onProgress: (loaded: number, total: number) => void) {
  const loader = new GLTFLoader()
  let loaded = 0
  const files = new Set<string>(names)
  for (const { definition } of monsters) {
    const model = registry.models[definition.model]
    files.add(model.file)
    if (definition.animations.idle || definition.animations.walk || definition.animations.run) files.add(model.animationLibrary)
    if (definition.animations.attack) {
      files.add(model.attackLibrary)
      files.add(model.attackWeapon)
    }
    if (definition.animations.death) files.add(model.deathLibrary)
  }
  const pending = [...files].map(async (name) => {
    try {
      const asset = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/${name}.glb`)
      onProgress(++loaded, files.size)
      return [name, asset] as const
    } catch (cause) {
      throw new Error(`Falha ao carregar ${name}.glb.`, { cause })
    }
  })
  const results = await Promise.allSettled(pending)
  const failure = results.find((item) => item.status === 'rejected')
  if (failure) {
    for (const result of results) if (result.status === 'fulfilled') disposeObjects(result.value[1].scene)
    throw failure.reason
  }
  const all = new Map<string, GLTF>(await Promise.all(pending))
  const get = (name: string) => {
    const asset = all.get(name)
    if (!asset) throw new Error(`Modelo indisponível: ${name}.`)
    return asset
  }
  return {
    all, get, ranger: get('ranger'), locomotion: get('locomotion'), tree: get('tree'), fern: get('fern'),
    rock: get('rock'), dummy: get('training-dummy'), sword: get('sword'), combat: get('combat'),
  }
}

export type Assets = Awaited<ReturnType<typeof loadAssets>>

export function normalizeModel(model: Object3D, size: number, axis: 'y' | 'width'): Object3D {
  const bounds = new Box3().setFromObject(model)
  const dimensions = bounds.getSize(new Vector3())
  const scale = size / (axis === 'y' ? dimensions.y : Math.max(dimensions.x, dimensions.z))
  const center = bounds.getCenter(new Vector3())
  model.scale.multiplyScalar(scale)
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
  const group = new Object3D()
  group.add(model)
  return group
}

export function disposeObjects(...roots: Object3D[]): void {
  const geometries = new Set<Mesh['geometry']>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  for (const root of roots) root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    geometries.add(object.geometry)
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material)
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value)
      }
    }
  })
  for (const geometry of geometries) geometry.dispose()
  for (const material of materials) material.dispose()
  for (const texture of textures) {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) texture.image.close()
    texture.dispose()
  }
}
