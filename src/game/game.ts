import { Color, DirectionalLight, Fog, HemisphereLight, PCFShadowMap, Scene, WebGLRenderer } from 'three'
import { graphics, type Quality } from '../config.ts'
import type { Controls } from '../input/controls.ts'
import { createArena } from '../rendering/arena.ts'
import { disposeObjects, type Assets } from '../rendering/assets.ts'
import { ArenaCamera } from '../rendering/camera.ts'
import { HeroView } from '../rendering/hero.ts'
import { PlayerMotion } from './movement.ts'

export function startGame(
  surface: HTMLElement,
  controls: Controls,
  assets: Assets,
  initialQuality: Quality,
  report: (fps: number) => void,
  onContextLost: () => void,
) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.background = new Color(0x274d53)
  scene.fog = new Fog(0x274d53, 40, 94)
  const player = new PlayerMotion()
  let heroView: HeroView
  let stage: ReturnType<typeof createArena>
  try {
    heroView = new HeroView(assets)
    stage = createArena(assets)
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const camera = new ArenaCamera()
  const sunlight = new DirectionalLight(0xffe2ad, 2.15)
  sunlight.position.set(-22, 31, 16)
  sunlight.target.position.copy(stage.shadowTarget)
  sunlight.shadow.camera.left = -27
  sunlight.shadow.camera.right = 27
  sunlight.shadow.camera.top = 22
  sunlight.shadow.camera.bottom = -22
  sunlight.shadow.camera.far = 85
  sunlight.shadow.mapSize.set(1024, 1024)
  sunlight.shadow.normalBias = 0.07
  scene.add(sunlight, sunlight.target, new HemisphereLight(0xc6f0fa, 0x767650, 1.8))
  scene.add(stage.root, heroView.root)
  surface.append(renderer.domElement)

  let playing = false
  let lastTime = 0
  let totalTime = 0
  let sampledSeconds = 0
  let frames = 0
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
    const elapsed = lastTime ? (milliseconds - lastTime) / 1000 : 0
    const dt = Math.min(elapsed, 0.05)
    lastTime = milliseconds
    totalTime += dt
    sampledSeconds += elapsed
    frames++
    if (sampledSeconds >= 0.5) {
      report(Math.round(frames / sampledSeconds))
      sampledSeconds = 0
      frames = 0
    }
    if (playing) player.update(controls.read(), dt)
    heroView.update(player, dt)
    stage.update(totalTime)
    camera.update(player.position, dt, playing)
    renderer.render(scene, camera.object)
  })

  return {
    setQuality,
    play() {
      playing = true
      camera.update(player.position, 1, true)
    },
    dispose() {
      renderer.setAnimationLoop(null)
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
