import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bindings, combatKey } from '../src/input/bindings.ts'

test('Space sends only a fresh attack command and Escape cancels selection', () => {
  const press = { code: bindings.attack, repeat: false, ctrlKey: false, altKey: false, metaKey: false }
  assert.equal(combatKey(press), 'attack')
  assert.equal(combatKey({ ...press, repeat: true }), undefined)
  assert.equal(combatKey({ ...press, ctrlKey: true }), undefined)
  assert.equal(combatKey({ ...press, code: bindings.cancel }), 'cancel')
})
