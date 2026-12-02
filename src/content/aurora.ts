import map from './aurora.json' with { type: 'json' }
import catalog from './entities.json' with { type: 'json' }
import { loadMap } from './schema.ts'

export function loadAurora() {
  return loadMap(map, catalog)
}
