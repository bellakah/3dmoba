export const bindings = {
  movement: {
    up: ['KeyW', 'ArrowUp'], left: ['KeyA', 'ArrowLeft'],
    down: ['KeyS', 'ArrowDown'], right: ['KeyD', 'ArrowRight'],
    walk: ['ShiftLeft', 'ShiftRight'],
  },
  attack: 'Space',
  cancel: 'Escape',
}

export function combatKey(event: Pick<KeyboardEvent, 'code' | 'repeat' | 'ctrlKey' | 'altKey' | 'metaKey'>) {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  if (event.code === bindings.attack) return 'attack'
  if (event.code === bindings.cancel) return 'cancel'
}
