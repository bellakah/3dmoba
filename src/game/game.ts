import { Color, DirectionalLight, Fog, HemisphereLight, PCFShadowMap, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import { graphics, type Quality } from '../config.ts'
import type { MapContent } from '../content/schema.ts'
import type { Controls } from '../input/controls.ts'
import { createVillage } from '../rendering/village.ts'
import { disposeObjects, type Assets } from '../rendering/assets.ts'
import { VillageCamera } from '../rendering/camera.ts'
import { HeroView } from '../rendering/hero.ts'
import { TrainingView } from '../rendering/training.ts'
import { PlayerMotion } from './movement.ts'
import { Mining, type MiningState } from './mining.ts'
import { Combat, impactPhase, type CombatImpact } from './combat.ts'
import type { LocalProgress } from './save.ts'

export function startGame(
  surface: HTMLElement,
  controls: Controls,
  assets: Assets,
  world: MapContent,
  initialQuality: Quality,
  local: LocalProgress,
  renderHud: (state: MiningState, marker: Readonly<Vector3>, saved: boolean) => void,
  renderCombat: (combat: Combat, marker: Readonly<Vector3>, impact?: CombatImpact) => void,
  report: (fps: number) => void,
  onContextLost: () => void,
) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.background = new Color(0xa8c1a1)
  scene.fog = new Fog(0xa8c1a1, 37, 77)
  const player = new PlayerMotion(world)
  const mining = new Mining(world.miningTarget, local.progress, (progress) => local.write(progress))
  const combat = world.training && new Combat(world.training)
  const marker = new Vector3()
  let heroView: HeroView
  let stage: ReturnType<typeof createVillage>
  let training: TrainingView | undefined
  try {
    heroView = new HeroView(assets, world.miningTarget.definition.rules.seconds)
    stage = createVillage(assets, world)
    if (world.training) training = new TrainingView(assets.dummy, world.training.target)
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const camera = new VillageCamera()
  const sunlight = new DirectionalLight(0xffe2ad, 1.95)
  sunlight.position.set(-22, 31, 16)
  sunlight.target.position.copy(stage.shadowTarget)
  sunlight.shadow.camera.left = -27
  sunlight.shadow.camera.right = 27
  sunlight.shadow.camera.top = 22
  sunlight.shadow.camera.bottom = -22
  sunlight.shadow.camera.far = 85
  sunlight.shadow.mapSize.set(1024, 1024)
  sunlight.shadow.normalBias = 0.07
  scene.add(sunlight, sunlight.target, new HemisphereLight(0xdaedfa, 0x85926c, 1.65))
  scene.add(stage.root, heroView.root)
  if (training) scene.add(training.root)
  surface.append(renderer.domElement)

  let playing = false
  function selectTraining(): void {
    if (!playing || !combat) return
    mining.stop()
    combat.select()
  }
  const raycaster = new Raycaster()
  const pointer = new Vector2()
  const pickTraining = (event: MouseEvent) => {
    if (!playing || !training) return
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
    raycaster.setFromCamera(pointer, camera.object)
    if (raycaster.intersectObject(training.root, true).length) selectTraining()
  }
  renderer.domElement.addEventListener('click', pickTraining)
  let lastTime = 0
  let sampledSeconds = 0
  let frames = 0
  const resetClock = () => { lastTime = 0 }
  document.addEventListener('visibilitychange', resetClock)
  renderer.domElement.addEventListener('webglcontextlost', onContextLost)
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = surface
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.resize(width, height)
  }
  const setQuality = (quality: Quality) => {
    const profile = graphics[quality]
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, profile.pixelRatio))
    renderer.shadowMap.enabled = profile.shadows
    sunlight.castShadow = profile.shadows
    resize()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(surface)
  setQuality(initialQuality)
  renderer.setAnimationLoop((milliseconds) => {
    const elapsed = lastTime && !document.hidden ? (milliseconds - lastTime) / 1000 : 0
    const activityTime = Math.min(elapsed, 0.25)
    const dt = Math.min(elapsed, 0.05)
    lastTime = milliseconds
    sampledSeconds += elapsed
    frames++
    if (sampledSeconds >= 0.5) {
      report(Math.round(frames / sampledSeconds))
      sampledSeconds = 0
      frames = 0
    }
    let impact: CombatImpact | undefined
    if (playing && !document.hidden) {
      const input = controls.read()
      if (combat?.active) impact = combat.update(player, input, dt, activityTime)
      else mining.update(player, input, dt, activityTime)
    }
    const state = mining.state(player.position)
    const phase = impact?.defeated ? impactPhase : combat?.attackPhase
    heroView.update(player, state.mode === 'mining' ? activityTime : dt, state.mode === 'mining', phase)
    if (combat) training?.update(combat, impact, dt)
    camera.update(player.position, dt, playing)
    renderer.render(scene, camera.object)
    if (playing) renderHud(state, marker.copy(stage.marker).project(camera.object), local.available)
    if (playing && combat && training) renderCombat(combat, marker.copy(training.marker).project(camera.object), impact)
  })

  return {
    setQuality,
    startMining() {
      if (!playing || !mining.state(player.position).inRange) return
      combat?.deselect()
      mining.start(player.position)
    },
    stopMining() { mining.stop() },
    selectTraining,
    deselectTraining() { combat?.deselect() },
    useTrainingAction() {
      if (!playing || !combat?.selected) return
      if (combat.active) {
        combat.stop()
        return
      }
      if (!combat.target.health) {
        combat.resetTarget()
        return
      }
      mining.stop()
      combat.start()
    },
    play() {
      playing = true
      camera.update(player.position, 1, true)
    },
    dispose() {
      renderer.setAnimationLoop(null)
      document.removeEventListener('visibilitychange', resetClock)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('click', pickTraining)
      renderer.domElement.remove()
      heroView.dispose()
      disposeObjects(scene)
      stage.dispose()
      sunlight.shadow.dispose()
      renderer.dispose()
    },
  }
}
