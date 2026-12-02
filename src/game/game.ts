import { Color, DirectionalLight, Fog, HemisphereLight, PCFShadowMap, Scene, Vector3, WebGLRenderer } from 'three'
import { graphics, type Quality } from '../config.ts'
import type { MapContent } from '../content/schema.ts'
import type { Controls } from '../input/controls.ts'
import { createVillage } from '../rendering/village.ts'
import { disposeObjects, type Assets } from '../rendering/assets.ts'
import { VillageCamera } from '../rendering/camera.ts'
import { HeroView } from '../rendering/hero.ts'
import { PlayerMotion } from './movement.ts'
import { Mining, type MiningState } from './mining.ts'
import type { LocalProgress } from './save.ts'

export function startGame(
  surface: HTMLElement,
  controls: Controls,
  assets: Assets,
  world: MapContent,
  initialQuality: Quality,
  local: LocalProgress,
  renderHud: (state: MiningState, marker: Readonly<Vector3>, saved: boolean) => void,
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
  const marker = new Vector3()
  let heroView: HeroView
  let stage: ReturnType<typeof createVillage>
  try {
    heroView = new HeroView(assets, world.miningTarget.definition.rules.seconds)
    stage = createVillage(assets, world)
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
  surface.append(renderer.domElement)

  let playing = false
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
    if (playing && !document.hidden) mining.update(player, controls.read(), dt, activityTime)
    const state = mining.state(player.position)
    heroView.update(player, state.mode === 'mining' ? activityTime : dt, state.mode === 'mining')
    camera.update(player.position, dt, playing)
    renderer.render(scene, camera.object)
    if (playing) renderHud(state, marker.copy(stage.marker).project(camera.object), local.available)
  })

  return {
    setQuality,
    startMining() { if (playing) mining.start(player.position) },
    stopMining() { mining.stop() },
    play() {
      playing = true
      camera.update(player.position, 1, true)
    },
    dispose() {
      renderer.setAnimationLoop(null)
      document.removeEventListener('visibilitychange', resetClock)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.remove()
      heroView.dispose()
      disposeObjects(scene)
      stage.dispose()
      sunlight.shadow.dispose()
      renderer.dispose()
    },
  }
}
