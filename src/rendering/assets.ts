import { Box3, Mesh, Object3D, Texture, Vector3, type Material } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const names = ['ranger', 'locomotion', 'pickaxe', 'mining', 'tree', 'fern', 'rock', 'training-dummy', 'sword', 'combat'] as const

export async function loadAssets(onProgress: (loaded: number, total: number) => void) {
  const loader = new GLTFLoader()
  let loaded = 0
  const pending = names.map(async (name) => {
    try {
      const asset = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/${name}.glb`)
      onProgress(++loaded, names.length)
      return asset
    } catch (cause) {
      throw new Error(`Falha ao carregar ${name}.glb.`, { cause })
    }
  })
  const results = await Promise.allSettled(pending)
  const failure = results.find((item) => item.status === 'rejected')
  if (failure) {
    for (const result of results) if (result.status === 'fulfilled') disposeObjects(result.value.scene)
    throw failure.reason
  }
  const [ranger, locomotion, pickaxe, mining, tree, fern, rock, dummy, sword, combat] = await Promise.all(pending)
  return { ranger, locomotion, pickaxe, mining, tree, fern, rock, dummy, sword, combat }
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

export function disposeObjects(root: Object3D): void {
  const geometries = new Set<Mesh['geometry']>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  root.traverse((object) => {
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
