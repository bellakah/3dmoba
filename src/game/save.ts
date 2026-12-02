import type { MiningProgress } from './mining.ts'

const key = 'arcana-idle.save.v1'
type GetStorage = () => Pick<Storage, 'getItem' | 'setItem'>

export class LocalProgress {
  readonly progress: MiningProgress = { copper: 0, xp: 0 }
  available = true
  private readonly getStorage: GetStorage

  constructor(getStorage: GetStorage) {
    this.getStorage = getStorage
    let raw: string | null
    try {
      raw = this.getStorage().getItem(key)
    } catch {
      this.available = false
      return
    }
    if (!raw) return

    try {
      const saved = JSON.parse(raw)
      if (saved?.version !== 1) return
      for (const stat of ['copper', 'xp'] as const) {
        const value = saved[stat]
        if (Number.isSafeInteger(value) && value >= 0) this.progress[stat] = value
      }
    } catch {
      // A malformed record does not prevent a new session.
    }
  }

  write(progress: MiningProgress): void {
    try {
      this.getStorage().setItem(key, JSON.stringify({ version: 1, ...progress }))
      this.available = true
    } catch {
      this.available = false
    }
  }
}
