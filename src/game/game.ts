import { Color, DirectionalLight, Fog, HemisphereLight, PCFShadowMap, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, type Object3D } from 'three'
import { graphics, hero, type Quality } from '../config.ts'
import type { MapContent } from '../content/schema.ts'
import type { Controls } from '../input/controls.ts'
import { createVillage } from '../rendering/village.ts'
import { disposeObjects, type Assets } from '../rendering/assets.ts'
import { VillageCamera } from '../rendering/camera.ts'
import { HeroView } from '../rendering/hero.ts'
import { TargetView } from '../rendering/target.ts'
import { PlayerMotion } from './movement.ts'
import { Combat, playerCombatId, type CombatImpact } from './combat.ts'
import { MonsterBrain } from './monster-behavior.ts'
import { stepCombatFrame } from './encounter.ts'

export function startGame(
  surface: HTMLElement,
  controls: Controls,
  assets: Assets,
  world: MapContent,
  initialQuality: Quality,
  renderCombat: (combat: Combat, markers: ReadonlyMap<string, Vector3>, inRange: boolean, impacts: readonly CombatImpact[]) => void,
  report: (fps: number) => void,
  onContextLost: () => void,
) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.background = new Color(0xa8c1a1)
  scene.fog = new Fog(0xa8c1a1, 37, 77)
  const placements = world.training ? [world.training.target, ...world.monsters] : world.monsters
  const combat = world.fighter && new Combat(world.fighter, placements)
  const brains = new Map<string, MonsterBrain>()
  const movingTargets = world.monsters.flatMap((placement) => {
    const target = combat && combat.targets.get(placement.id)
    if (!target || !target.movement) return []
    const brain = new MonsterBrain(target.movement, placement.behavior, world, Math.random, {
      hostility: placement.hostility, attackRange: target.final.attackRange,
      melee: placement.definition.attackContactPhase === undefined ? undefined
        : { interval: target.final.attackInterval, contact: placement.definition.attackContactPhase },
    }, placement.definition.lifecycle)
    if (!target.health) brain.defeat()
    brains.set(placement.id, brain)
    return [target.movement]
  })
  const sightSolids = world.obstacles.filter((obstacle) => !obstacle.monsterId)
  const obstacles = [
    ...sightSolids,
    ...movingTargets.map(({ position }) => position),
  ]
  const player = new PlayerMotion({ ...world, obstacles })
  const pursuitTarget = { id: playerCombatId, position: player.position, radius: hero.radius }
  const monsterObstacles = [...obstacles, {
    get x() { return player.position.x },
    get z() { return player.position.z },
    radius: hero.radius,
  }]
  const encounter = combat && { combat, brains, player, playerTarget: pursuitTarget, obstacles: monsterObstacles, sightSolids }
  const markers = new Map<string, Vector3>()
  markers.set(playerCombatId, new Vector3())
  const views = new Map<string, TargetView>()
  let heroView: HeroView
  let stage: ReturnType<typeof createVillage>
  try {
    for (const target of placements) {
      const view = new TargetView(assets, target)
      view.root.userData.targetId = target.id
      views.set(target.id, view)
      markers.set(target.id, new Vector3())
    }
    heroView = new HeroView(assets)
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
  const targetRoots = [...views.values()].map((view) => view.root)
  for (const root of targetRoots) scene.add(root)
  surface.append(renderer.domElement)

  let playing = false
  let disposed = false
  let debug: ReturnType<typeof import('../dev/monster-controls.ts').mountMonsterControls> | undefined
  function selectTarget(id: string): void {
    if (!playing || !combat) return
    combat.select(id)
  }
  const raycaster = new Raycaster()
  const pointer = new Vector2()
  const pickTarget = (event: MouseEvent) => {
    if (!playing || !combat || event.button !== 0) return
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2)
    raycaster.setFromCamera(pointer, camera.object)
    const selectableRoots = targetRoots.filter((root) => combat.isSelectable(root.userData.targetId))
    let hit: Object3D | undefined = raycaster.intersectObjects(selectableRoots, true)[0]?.object
    while (hit && typeof hit.userData.targetId !== 'string') hit = hit.parent ?? undefined
    if (hit) selectTarget(hit.userData.targetId)
    renderer.domElement.parentElement?.closest<HTMLElement>('main')?.focus()
  }
  renderer.domElement.addEventListener('click', pickTarget)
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
    const combatTime = Math.min(elapsed, 0.25)
    const dt = Math.min(elapsed, 0.05)
    lastTime = milliseconds
    sampledSeconds += elapsed
    frames++
    if (sampledSeconds >= 0.5) {
      report(Math.round(frames / sampledSeconds))
      sampledSeconds = 0
      frames = 0
    }
    let impacts: readonly CombatImpact[] = []
    if (playing && !document.hidden) {
      const input = controls.read()
      if (encounter) impacts = stepCombatFrame(encounter, input, dt, combatTime)
      else player.update(input, dt)
      if (impacts.some((impact) => impact.targetId === playerCombatId && impact.defeated)) controls.reset()
    }
    const playerStrike = impacts.find((impact) => impact.attackerId === playerCombatId)
    if (import.meta.env.DEV) debug?.update()
    heroView.update(player, dt, combat?.attackPose)
    if (combat) {
      for (const [id, target] of combat.targets) {
        views.get(id)?.update(target, combat.target === target, playerStrike?.targetId === id ? playerStrike : undefined, dt, brains.get(id))
      }
    }
    camera.update(player.position, dt, playing)
    renderer.render(scene, camera.object)
    if (playing && combat) {
      for (const [id, view] of views) markers.get(id)?.copy(view.marker).project(camera.object)
      markers.get(playerCombatId)?.set(player.position.x, 2.15, player.position.z).project(camera.object)
      renderCombat(combat, markers, combat.inRange(player.position), impacts)
    }
  })

  return {
    setQuality,
    selectTarget,
    deselectTarget() { combat?.deselect() },
    attack() { if (playing && !document.hidden) combat?.attack(player.position) },
    resetTraining() { combat?.resetTarget() },
    play() {
      playing = true
      camera.update(player.position, 1, true)
      if (import.meta.env.DEV && combat && movingTargets.length) {
        const targets = combat.targets
        void import('../dev/monster-controls.ts').then(({ mountMonsterControls }) => {
          if (!disposed) debug = mountMonsterControls(surface.parentElement!, world, targets, brains)
        })
      }
    },
    dispose() {
      if (import.meta.env.DEV) {
        disposed = true
        debug?.dispose()
      }
      renderer.setAnimationLoop(null)
      document.removeEventListener('visibilitychange', resetClock)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      renderer.domElement.removeEventListener('click', pickTarget)
      renderer.domElement.remove()
      heroView.dispose()
      for (const view of views.values()) view.dispose()
      disposeObjects(scene, ...[...assets.all.values()].map((asset) => asset.scene))
      stage.dispose()
      sunlight.shadow.dispose()
      renderer.dispose()
    },
  }
}
