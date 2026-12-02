import { version } from '../package.json'
import { hero, type Quality } from './config.ts'
import { Controls } from './input/controls.ts'
import { startGame } from './game/game.ts'
import { disposeObjects, loadAssets } from './rendering/assets.ts'
import './style.css'

function element<T extends HTMLElement>(id: string): T {
  const item = document.getElementById(id)
  if (!item) throw new Error(`Elemento ausente: ${id}.`)
  return item as T
}

const app = element('app')
const play = element<HTMLButtonElement>('play')
const retry = element<HTMLButtonElement>('retry')
const quality = element<HTMLSelectElement>('quality')
const fpsToggle = element<HTMLInputElement>('show-fps')
const fpsLabel = element<HTMLOutputElement>('fps')
const loading = element('loading')
const progress = element<HTMLProgressElement>('progress')
const status = element('status')
const controls = new Controls(element('joystick'), element('thumb'))
quality.value = matchMedia('(pointer: coarse)').matches ? 'low' : 'high'
let game: ReturnType<typeof startGame> | undefined
let fps = 0

element('version').textContent = `v${version}`
element('hero-name').textContent = hero.name
element('hero-title').textContent = hero.title
const health = element<HTMLMeterElement>('health')
health.min = 0
health.max = health.value = hero.health
element('health-value').textContent = `${hero.health} / ${hero.health}`

function setPlaying(playing: boolean): void {
  element('intro').hidden = playing
  element('hud').hidden = !playing
  element('play-controls').hidden = !playing
  app.classList.toggle('playing', playing)
}

function fail(message: string): void {
  game?.dispose()
  game = undefined
  controls.reset()
  setPlaying(false)
  progress.hidden = true
  loading.hidden = false
  retry.hidden = false
  play.disabled = true
  status.textContent = message
}

function reportFps(value: number): void {
  fps = value
  if (fpsToggle.checked) fpsLabel.value = `${fps} FPS`
}

async function initialize(): Promise<void> {
  loading.hidden = false
  progress.hidden = false
  progress.value = 0
  status.textContent = 'Carregando a arena…'
  retry.hidden = true
  let assets: Awaited<ReturnType<typeof loadAssets>> | undefined
  try {
    assets = await loadAssets((loaded, total) => {
      progress.max = total
      progress.value = loaded
      status.textContent = `Carregando modelos · ${loaded}/${total}`
    })
    game = startGame(element('surface'), controls, assets, quality.value as Quality, reportFps, () => {
      fail('A conexão com a GPU foi interrompida. Tente iniciar a arena novamente.')
    })
    loading.hidden = true
    play.disabled = false
  } catch (error) {
    if (assets) for (const asset of Object.values(assets)) disposeObjects(asset.scene)
    console.error('Falha ao iniciar Destruição Arcana', error)
    fail('Não foi possível abrir a arena. Confira se o navegador suporta WebGL 2 e tente novamente.')
  }
}

retry.addEventListener('click', () => void initialize())
play.addEventListener('click', () => {
  if (!game) return
  setPlaying(true)
  controls.reset()
  game.play()
  app.focus()
})
quality.addEventListener('change', () => game?.setQuality(quality.value as Quality))
fpsToggle.addEventListener('change', () => {
  fpsLabel.hidden = !fpsToggle.checked
  reportFps(fps)
})
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  game?.dispose()
  controls.dispose()
})
void initialize()
