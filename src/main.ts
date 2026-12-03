import type { Vector3 } from 'three'
import { version } from '../package.json'
import { hero, type Quality } from './config.ts'
import { loadAurora } from './content/aurora.ts'
import { Controls } from './input/controls.ts'
import { startGame } from './game/game.ts'
import { playerCombatId, type Combat, type CombatImpact } from './game/combat.ts'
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
const targetMarkers = element('target-markers')
const markerButtons = new Map<string, HTMLButtonElement>()
const combatStatus = element('combat-status')
const combatAction = element<HTMLButtonElement>('combat-action')
const combatCancel = element<HTMLButtonElement>('combat-cancel')
const damageAnchor = element('damage-anchor')
const playerDamageAnchor = element('player-damage-anchor')
const playerDefeat = element('player-defeat')
const controls = new Controls(element('joystick'), element('thumb'), (command) => {
  if (command === 'attack') game?.attack()
  else game?.deselectTarget()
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

function renderCombat(combat: Combat, markers: ReadonlyMap<string, Vector3>, inRange: boolean, impacts: readonly CombatImpact[]): void {
  const target = combat.target
  const selectedId = target?.placement.id
  const { health: ownHealth, final: { maxHealth: ownMax } } = combat.player
  const state = `${selectedId}:${combat.recovering}:${inRange}:${target?.health}:${target?.final.maxHealth}:${ownHealth}:${ownMax}`
  if (lastCombat !== state) {
    lastCombat = state
    combatPanel.hidden = !target
    playerHealth.max = ownMax
    playerHealth.value = ownHealth
    playerHealthValue.textContent = `${ownHealth}/${ownMax}`
    playerDefeat.hidden = ownHealth > 0
    app.classList.toggle('player-defeated', ownHealth === 0)
    if (target) {
      const { name, level, kind } = target.placement.definition
      const { health, final: { maxHealth } } = target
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
      resetTraining.hidden = health > 0 || kind !== 'training'
    }
  }

  for (const [id, point] of markers) {
    if (id === playerCombatId) continue
    let button = markerButtons.get(id)
    if (!button) {
      button = document.createElement('button')
      button.type = 'button'
      button.className = 'training-marker'
      button.textContent = combat.targets.get(id)?.placement.definition.name ?? ''
      button.addEventListener('click', () => {
        game?.selectTarget(id)
        app.focus()
      })
      markerButtons.set(id, button)
      targetMarkers.append(button)
    }
    button.hidden = id === selectedId || !combat.isSelectable(id) || !onScreen(point)
    if (!button.hidden) placeMarker(button, point)
  }
  const fatal = impacts.find((impact) => impact.attackerId === playerCombatId && impact.defeated)
  const damageId = selectedId ?? fatal?.targetId
    ?? (damageAnchor.childElementCount > 0 ? damageAnchor.dataset.target : undefined)
  const point = damageId ? markers.get(damageId) : undefined
  damageAnchor.hidden = !point || !onScreen(point)
  if (damageAnchor.dataset.target !== damageId || damageAnchor.hidden) {
    if (damageAnchor.childElementCount) damageAnchor.replaceChildren()
    damageAnchor.dataset.target = damageId ?? ''
  }
  if (!damageAnchor.hidden && point) placeMarker(damageAnchor, point)
  const playerPoint = markers.get(playerCombatId)
  playerDamageAnchor.hidden = !playerPoint || !onScreen(playerPoint)
  if (!playerDamageAnchor.hidden && playerPoint) placeMarker(playerDamageAnchor, playerPoint)
  let incomingIndex = 0
  for (const impact of impacts) {
    if (impact.result === 'miss') continue
    if (impact.targetId === playerCombatId && !playerDamageAnchor.hidden && impact.damage > 0) {
      showDamage(playerDamageAnchor, impact.damage, incomingIndex++ * 25)
    } else if (impact.targetId === damageId && !damageAnchor.hidden) {
      showDamage(damageAnchor, impact.damage)
    }
  }
}

function showDamage(anchor: HTMLElement, damage: number, offset = 0): void {
  const number = document.createElement('span')
  number.className = 'damage-number'
  number.textContent = damage ? `-${damage}` : '0'
  if (offset) number.style.marginLeft = `${offset}px`
  number.addEventListener('animationend', () => number.remove(), { once: true })
  anchor.append(number)
}

function onScreen(point: Vector3): boolean {
  return point.z <= 1 && Math.abs(point.x) <= 0.84 && Math.abs(point.y) <= 0.89
}

function placeMarker(element: HTMLElement, point: Vector3): void {
  element.style.left = `${(point.x + 1) * 50}%`
  element.style.top = `${(1 - point.y) * 50}%`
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
    assets = await loadAssets(world.monsters, (loaded, total) => {
      progress.max = total
      progress.value = loaded
      status.textContent = `Carregando modelos · ${loaded}/${total}`
    })
    lastCombat = ''
    markerButtons.clear()
    targetMarkers.replaceChildren()
    game = startGame(element('surface'), controls, assets, world, quality.value as Quality, renderCombat, reportFps, () => {
      fail('A conexão com a GPU foi interrompida. Tente abrir a vila novamente.')
    })
    loading.hidden = true
    play.disabled = false
  } catch (error) {
    if (assets) disposeObjects(...[...assets.all.values()].map((asset) => asset.scene))
    console.error('Falha ao iniciar Destruição Arcana', error)
    fail('Não foi possível carregar a vila. Tente novamente.')
  }
}

retry.addEventListener('click', () => void initialize())
element('restart-session').addEventListener('click', () => window.location.reload())
play.addEventListener('click', () => {
  if (!game) return
  setPlaying(true)
  controls.reset()
  game.play()
  app.focus()
})
quality.addEventListener('change', () => game?.setQuality(quality.value as Quality))
combatCancel.addEventListener('click', () => {
  game?.deselectTarget()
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
