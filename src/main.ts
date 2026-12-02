import { version } from '../package.json'
import { hero, type Quality } from './config.ts'
import { loadAurora } from './content/aurora.ts'
import { Controls } from './input/controls.ts'
import { startGame } from './game/game.ts'
import type { Combat, CombatImpact } from './game/combat.ts'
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
const combatPanel = element('combat-panel')
const targetName = element('target-name')
const targetLevel = element('target-level')
const targetHealth = element<HTMLProgressElement>('target-health')
const targetHealthValue = element('target-health-value')
const trainingMarker = element<HTMLButtonElement>('training-marker')
const combatStatus = element('combat-status')
const combatAction = element<HTMLButtonElement>('combat-action')
const combatCancel = element<HTMLButtonElement>('combat-cancel')
const damageAnchor = element('damage-anchor')
const controls = new Controls(element('joystick'), element('thumb'), (command) => {
  if (command === 'attack') game?.attack()
  else game?.deselectTraining()
})
const playerHealth = element<HTMLProgressElement>('player-health')
const playerHealthValue = element('player-health-value')
const resetTraining = element('training-reset')
quality.value = matchMedia('(pointer: coarse)').matches ? 'low' : 'high'
let game: ReturnType<typeof startGame> | undefined
let fps = 0
let lastCombat = ''

element('version').textContent = `v${version}`
element('hero-name').textContent = hero.name

function setPlaying(playing: boolean): void {
  element('intro').hidden = playing
  element('hud').hidden = !playing
  element('play-controls').hidden = !playing
  app.classList.toggle('playing', playing)
}

function renderCombat(combat: Combat, point: { x: number; y: number; z: number }, inRange: boolean, impact?: CombatImpact): void {
  const { name, level } = combat.targetDefinition
  const { health, final: { maxHealth } } = combat.target
  const { health: ownHealth, final: { maxHealth: ownMax } } = combat.player
  const state = `${combat.selected}:${combat.recovering}:${inRange}:${health}:${maxHealth}:${ownHealth}:${ownMax}`
  if (lastCombat !== state) {
    lastCombat = state
    combatPanel.hidden = !combat.selected
    playerHealth.max = ownMax
    playerHealth.value = ownHealth
    playerHealthValue.textContent = `${ownHealth}/${ownMax}`
    trainingMarker.textContent = name
    trainingMarker.setAttribute('aria-pressed', String(combat.selected))
    targetName.textContent = name
    targetLevel.textContent = `Nv. ${level}`
    targetHealth.max = maxHealth
    targetHealth.value = health
    targetHealthValue.textContent = `${health}/${maxHealth}`
    combatStatus.textContent = health === 0 ? 'Alvo derrotado.'
      : combat.recovering ? 'Golpe em execução…'
      : inRange ? 'Alvo ao alcance.' : 'Aproxime-se para atacar.'
    combatAction.hidden = health === 0
    combatAction.disabled = !inRange || combat.recovering || ownHealth === 0
    resetTraining.hidden = health > 0
  }
  const offscreen = point.z > 1 || Math.abs(point.x) > 0.84 || Math.abs(point.y) > 0.89
  trainingMarker.hidden = offscreen || combat.selected
  damageAnchor.hidden = offscreen
  if (offscreen) {
    if (damageAnchor.childElementCount) damageAnchor.replaceChildren()
    return
  }
  const left = `${(point.x + 1) * 50}%`
  const top = `${(1 - point.y) * 50}%`
  trainingMarker.style.left = damageAnchor.style.left = left
  trainingMarker.style.top = damageAnchor.style.top = top
  if (impact) {
    const number = document.createElement('span')
    number.className = 'damage-number'
    number.textContent = impact.damage ? `−${impact.damage}` : '0'
    number.addEventListener('animationend', () => number.remove(), { once: true })
    damageAnchor.append(number)
  }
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
  status.textContent = 'Carregando a vila…'
  retry.hidden = true
  let assets: Awaited<ReturnType<typeof loadAssets>> | undefined
  try {
    const world = loadAurora()
    assets = await loadAssets((loaded, total) => {
      progress.max = total
      progress.value = loaded
      status.textContent = `Carregando modelos · ${loaded}/${total}`
    })
    lastCombat = ''
    game = startGame(element('surface'), controls, assets, world, quality.value as Quality, renderCombat, reportFps, () => {
      fail('A conexão com a GPU foi interrompida. Tente abrir a vila novamente.')
    })
    loading.hidden = true
    play.disabled = false
  } catch (error) {
    if (assets) for (const asset of Object.values(assets)) disposeObjects(asset.scene)
    console.error('Falha ao iniciar Destruição Arcana', error)
    fail('Não foi possível carregar a vila. Tente novamente.')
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
trainingMarker.addEventListener('click', () => {
  game?.selectTraining()
  app.focus()
})
combatCancel.addEventListener('click', () => {
  game?.deselectTraining()
  app.focus()
})
combatAction.addEventListener('click', () => {
  game?.attack()
  app.focus()
})
resetTraining.addEventListener('click', () => {
  game?.resetTraining()
  app.focus()
})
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
