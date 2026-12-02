import type { MapContent } from '../content/schema.ts'
import type { TargetState } from '../game/combat.ts'
import type { MonsterBrain } from '../game/monster-behavior.ts'

export function mountMonsterControls(root: HTMLElement, world: MapContent, targets: ReadonlyMap<string, TargetState>, brains: ReadonlyMap<string, MonsterBrain>) {
  const panel = document.createElement('details')
  panel.style.cssText = 'position:absolute;z-index:4;top:64px;left:14px;padding:8px;background:#202523;color:#fff;border:1px solid #f0c879;border-radius:5px'
  panel.innerHTML = '<summary>Depuração de monstros</summary><p><label>Monstro <select></select></label></p>'
    + '<p><label>X <input type="number" step="any" style="width:5em"></label> '
    + '<label>Z <input type="number" step="any" style="width:5em"></label></p>'
    + '<p><button type="button" data-pace="walk">Caminhar</button> '
    + '<button type="button" data-pace="run">Correr</button> '
    + '<button type="button" data-pace="stop">Parar</button> '
    + '<button type="button" data-pace="auto">Retomar IA</button></p><output></output>'
  const select = panel.querySelector('select')!
  const [x, z] = panel.querySelectorAll('input')
  const output = panel.querySelector('output')!
  for (const [id, target] of targets) {
    if (target.movement) select.add(new Option(id, id))
  }
  function fillDestination(): void {
    const position = targets.get(select.value)?.position
    if (!position) return
    x.value = (position.x + 2).toFixed(2)
    z.value = position.z.toFixed(2)
  }
  select.addEventListener('change', fillDestination)
  fillDestination()
  for (const button of panel.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      const target = targets.get(select.value)
      const motion = target?.movement
      const brain = brains.get(select.value)
      if (!target?.health || !motion || !brain) return
      const pace = button.dataset.pace
      brain.setManual(pace !== 'auto')
      if (pace === 'stop') motion.stop()
      if (pace === 'walk' || pace === 'run') {
        motion.moveTo({ x: x.valueAsNumber, z: z.valueAsNumber }, pace, world)
      }
    })
  }
  root.append(panel)
  return {
    update() {
      if (!panel.open) return
      const target = targets.get(select.value)
      const brain = brains.get(select.value)
      if (!target?.movement || !brain) return
      const { motion, position, facing } = target.movement
      const state = brain.isManual && target.health ? 'manual' : brain.status
      const value = `${state} · ${motion} · X ${position.x.toFixed(2)} · Z ${position.z.toFixed(2)} · ${facing.toFixed(2)} rad`
      if (output.value !== value) output.value = value
    },
    dispose() { panel.remove() },
  }
}

